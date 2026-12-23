import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RULES_VERSION,
  calculateOfflineRewards,
  computeEnergyRegen,
  computeSquadPower,
  computeUnitStats,
  getEnhanceCost,
  getHighestClearedRiftId,
  MAX_OFFLINE_SECONDS,
  WORLD_BOSS_ENCOUNTER_HP,
} from './formulas/stats';
import { executeRecruitmentPulls, getRecruitOddsSummary } from './formulas/recruit';
import { simulateCombat } from './simulation/engine';
import { createInitialSaveState, validateAndMigrateSaveState } from './storage/save';
import { clearIdempotencyStore, runWithIdempotency } from './service/idempotency';
import {
  runServerCombatSimulation,
  runServerOfflineClaim,
} from './service/gameService';
import {
  ARENA_OPPONENTS,
  ENEMIES,
  EQUIPMENT_CATALOG,
  HUNTERS,
  REGIONS,
  RIFTS,
  SKILLS,
} from './content/data';

test('MVP catalog satisfies GDD section 15 counts and monotonic rift curve', () => {
  assert.equal(HUNTERS.length, 12);
  assert.equal(ENEMIES.filter((e) => !e.isBoss).length, 15);
  assert.equal(ENEMIES.filter((e) => e.isBoss).length, 3);
  assert.equal(REGIONS.length, 3);
  assert.equal(RIFTS.length, 10);
  assert.equal(SKILLS.length, 30);
  assert.equal(EQUIPMENT_CATALOG.length, 30);

  for (let i = 1; i < RIFTS.length; i++) {
    assert.ok(
      RIFTS[i].recommendedPower > RIFTS[i - 1].recommendedPower,
      `Expected ${RIFTS[i].id} power > ${RIFTS[i - 1].id} power`
    );
  }
  for (let i = 1; i < ARENA_OPPONENTS.length; i++) {
    assert.ok(ARENA_OPPONENTS[i].power > ARENA_OPPONENTS[i - 1].power);
  }
});

test('squad power increases when unit levels up, awakens, or equips weapon', () => {
  const save = createInitialSaveState(1_700_000_000_000);
  const basePower = computeSquadPower(save);

  const upgraded = structuredClone(save);
  upgraded.units.protagonist.level += 3;
  assert.ok(computeSquadPower(upgraded) > basePower, 'Leveling up should increase squad power');

  const awakened = structuredClone(save);
  awakened.units.protagonist.awakening = 1;
  assert.ok(computeSquadPower(awakened) > basePower, 'Awakening should increase squad power');

  const statsBefore = computeUnitStats(save.units.h_lyra, save.inventory, 'Guerreiro', 1);
  const equipped = structuredClone(save);
  equipped.units.h_lyra.equipped.Arma = 'eq_uid_starter_staff';
  const statsAfter = computeUnitStats(equipped.units.h_lyra, equipped.inventory, 'Guerreiro', 1);
  assert.ok(statsAfter.atk > statsBefore.atk, 'Equipping weapon should boost ATK');

  assert.ok(getEnhanceCost(5, 5).gold < getEnhanceCost(5, 1).gold, 'Forge level should discount enhancement');
});

test('combat simulation is deterministic, versioned, and executes burn DOT', () => {
  const save = createInitialSaveState(1_700_000_000_000);
  const runA = simulateCombat({ save, riftId: 'rift_1', seed: 424242 });
  const runB = simulateCombat({ save, riftId: 'rift_1', seed: 424242 });

  assert.equal(runA.rulesVersion, RULES_VERSION);
  assert.equal(runA.victory, runB.victory);
  assert.equal(runA.totalDamageDealt, runB.totalDamageDealt);
  assert.equal(runA.events.length, runB.events.length);
  assert.equal(runA.victory, true, 'Starter squad should defeat first rift');
  assert.ok(runA.duration >= 6 && runA.duration <= 60, `Expected 6..60s duration, got ${runA.duration}s`);
  assert.ok(runA.events.some((e) => e.type === 'supreme' || e.type === 'skill'));
  assert.equal(runA.events[runA.events.length - 1].type, 'victory');

  // Verify burn DOT events occur when Mage casts Fenda Astral on longer fights
  const bossRun = simulateCombat({ save, riftId: 'rift_10', seed: 77777, mode: 'world_boss' });
  assert.equal(bossRun.waveEnemies[0][0].maxHp, WORLD_BOSS_ENCOUNTER_HP);
  assert.ok(
    bossRun.events.some((e) => e.skillName === 'Queimadura Etérea'),
    'Burn DOT should deal real ticks and emit combat events'
  );
});

test('arena simulation preserves opponentId and respects formation deduplication', () => {
  const save = createInitialSaveState(1_700_000_000_000);
  save.formation[1].unitId = 'protagonist'; // duplicate should be deduped
  const res = simulateCombat({
    save,
    riftId: 'rift_1',
    seed: 10101,
    mode: 'arena',
    arenaOpponent: ARENA_OPPONENTS[1],
  });
  assert.equal(res.opponentId, 'opp_2');
  assert.equal(
    res.initialAllies.filter((a) => a.uid === 'protagonist').length,
    1,
    'Duplicate formation unit must be deduplicated'
  );
});

test('offline reward clamps time and selects highest rift tier by index', () => {
  const twoHours = calculateOfflineRewards({
    elapsedSeconds: 7200,
    highestRiftId: 'rift_1',
    trainingLevel: 1,
  });
  const twentyHours = calculateOfflineRewards({
    elapsedSeconds: 72000,
    highestRiftId: 'rift_1',
    trainingLevel: 1,
  });
  assert.equal(twentyHours.clampedSeconds, MAX_OFFLINE_SECONDS);
  assert.ok(twentyHours.gold > twoHours.gold);

  // Out-of-order cleared list must still resolve rift_5, not rift_2
  const highest = getHighestClearedRiftId(['rift_5', 'rift_1', 'rift_2']);
  assert.equal(highest, 'rift_5');

  const claim = runServerOfflineClaim({
    lastClaimAt: 1_700_000_000_000 - 3600 * 1000,
    highestRiftId: 'rift_1',
    clearedRiftIds: ['rift_5', 'rift_2'],
    trainingLevel: 2,
  }, 1_700_000_000_000);
  assert.equal(claim.highestRiftId, 'rift_5');
});

test('energy lazy regen and save sanitizer clamp invalid values safely', () => {
  const now = 1_700_000_000_000;
  const regen = computeEnergyRegen(
    { current: 50, max: 100, lastUpdatedAt: now - 540 * 1000 },
    now,
    180
  );
  assert.equal(regen.gained, 3);
  assert.equal(regen.current, 53);

  const sanitized = validateAndMigrateSaveState({
    version: 1,
    resources: { gold: -500, ether: NaN, materials: 12.9, fragments: -1, tickets: 2 },
    pityCounter: 99,
    formation: [
      { slotIndex: 0, line: 'front', unitId: 'protagonist' },
      { slotIndex: 1, line: 'front', unitId: 'protagonist' },
    ],
  }, now);
  assert.ok(sanitized);
  assert.equal(sanitized.resources.gold, 0);
  assert.equal(sanitized.resources.materials, 12);
  assert.equal(sanitized.pityCounter, 29);
  assert.equal(sanitized.formation.filter((s) => s.unitId === 'protagonist').length, 1);
});

test('game service blocks locked rifts and idempotency replays cached responses', async () => {
  clearIdempotencyStore();
  const save = createInitialSaveState(1_700_000_000_000);
  assert.throws(() =>
    runServerCombatSimulation({ save, mode: 'rift', riftId: 'rift_5' })
  );

  let runs = 0;
  const first = await runWithIdempotency({
    scope: 'local_preview',
    key: 'test_key_001',
    endpoint: '/api/combat/start',
    payload: { riftId: 'rift_1' },
    execute: async () => {
      runs += 1;
      return { status: 200, body: { ok: true, runs } };
    },
  });
  const second = await runWithIdempotency({
    scope: 'local_preview',
    key: 'test_key_001',
    endpoint: '/api/combat/start',
    payload: { riftId: 'rift_1' },
    execute: async () => {
      runs += 1;
      return { status: 200, body: { ok: true, runs } };
    },
  });
  assert.equal(runs, 1);
  assert.equal(first.replayed, false);
  assert.equal(second.replayed, true);

  await assert.rejects(() =>
    runWithIdempotency({
      scope: 'local_preview',
      key: 'test_key_001',
      endpoint: '/api/combat/start',
      payload: { riftId: 'rift_2' },
      execute: async () => ({ status: 200, body: { ok: true } }),
    })
  );
});

test('recruitment respects pity guarantee, odds metadata, and duplicate conversion', () => {
  const odds = getRecruitOddsSummary();
  assert.equal(odds.pity.hardPityPull, 30);
  assert.equal(odds.pity.sharedFragmentBonusRatio, 0.25);

  const res = executeRecruitmentPulls({
    count: 10,
    seed: 99911,
    pityCounter: 29,
    unlockedIds: ['h_kaelen', 'h_lyra', 'h_kael', 'h_serena'],
  });
  assert.equal(res.pulls.length, 10);
  const firstPullRarity = res.pulls[0].hunter.rarity;
  assert.ok(
    firstPullRarity === 'Lendário' || firstPullRarity === 'Mítico',
    '30th pity pull must guarantee Legendary or Mythic'
  );

  const dupPull = executeRecruitmentPulls({
    count: 10,
    seed: 12345,
    pityCounter: 0,
    unlockedIds: HUNTERS.map((h) => h.id),
  });
  assert.ok(dupPull.pulls.every((p) => p.isDuplicate && p.fragmentsGained > 0));
});

test('supabase config never exposes secret key and auth helpers parse Bearer tokens safely', async () => {
  const { getEffectiveRulesVersion, getPublicSupabaseConfig } = await import('../lib/supabase/config');
  const { extractBearerToken, isSchemaMissingError } = await import('../lib/supabase/server');

  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const prevSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const prevVer = process.env.ECLIPSE_RULES_VERSION;

  try {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'sb_publishable_test_key';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_super_sensitive_do_not_expose';
    process.env.ECLIPSE_RULES_VERSION = '1.1.0';

    const pub = getPublicSupabaseConfig();
    assert.equal(pub.configured, true);
    assert.equal(pub.url, 'https://example.supabase.co');
    assert.equal(pub.anonKey, 'sb_publishable_test_key');
    assert.equal(getEffectiveRulesVersion(), '1.1.0');
    assert.equal(JSON.stringify(pub).includes('sb_secret_super_sensitive_do_not_expose'), false);

    const reqValid = new Request('http://localhost:3000/api/state/bootstrap', {
      headers: { Authorization: 'Bearer tok_abc123' },
    });
    assert.equal(extractBearerToken(reqValid), 'tok_abc123');

    const reqBad = new Request('http://localhost:3000/api/state/bootstrap', {
      headers: { Authorization: 'Basic dXNlcjpwYXNz' },
    });
    assert.equal(extractBearerToken(reqBad), null);

    assert.equal(isSchemaMissingError({ code: '42P01' }), true);
    assert.equal(isSchemaMissingError({ code: 'PGRST205' }), true);
    assert.equal(isSchemaMissingError({ message: 'relation "public.profiles" does not exist' }), true);
    assert.equal(isSchemaMissingError({ code: '23505', message: 'duplicate key value' }), false);
  } finally {
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevAnon === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon;
    if (prevSecret === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevSecret;
    if (prevVer === undefined) delete process.env.ECLIPSE_RULES_VERSION;
    else process.env.ECLIPSE_RULES_VERSION = prevVer;
  }
});
