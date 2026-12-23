import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOfflineRewards,
  computeSquadPower,
  computeUnitStats,
  MAX_OFFLINE_SECONDS,
} from './formulas/stats';
import { executeRecruitmentPulls } from './formulas/recruit';
import { simulateCombat } from './simulation/engine';
import { createInitialSaveState } from './storage/save';
import {
  ENEMIES,
  EQUIPMENT_CATALOG,
  HUNTERS,
  REGIONS,
  RIFTS,
  SKILLS,
} from './content/data';

test('MVP catalog satisfies GDD section 15 counts', () => {
  assert.equal(HUNTERS.length, 12);
  assert.equal(ENEMIES.filter((e) => !e.isBoss).length, 15);
  assert.equal(ENEMIES.filter((e) => e.isBoss).length, 3);
  assert.equal(REGIONS.length, 3);
  assert.equal(RIFTS.length, 10);
  assert.equal(SKILLS.length, 30);
  assert.equal(EQUIPMENT_CATALOG.length, 30);
});

test('squad power increases when unit levels up or equips weapon', () => {
  const save = createInitialSaveState(1_700_000_000_000);
  const basePower = computeSquadPower(save);

  const upgraded = structuredClone(save);
  upgraded.units.protagonist.level += 3;
  const leveledPower = computeSquadPower(upgraded);
  assert.ok(leveledPower > basePower, 'Leveling up should increase squad power');

  const statsBefore = computeUnitStats(save.units.h_lyra, save.inventory, 'Guerreiro', 1);
  const equipped = structuredClone(save);
  equipped.units.h_lyra.equipped.Arma = 'eq_uid_starter_staff';
  const statsAfter = computeUnitStats(equipped.units.h_lyra, equipped.inventory, 'Guerreiro', 1);
  assert.ok(statsAfter.atk > statsBefore.atk, 'Equipping weapon should boost ATK');
});

test('combat simulation is deterministic for the same seed and emits victory', () => {
  const save = createInitialSaveState(1_700_000_000_000);
  const runA = simulateCombat({ save, riftId: 'rift_1', seed: 424242 });
  const runB = simulateCombat({ save, riftId: 'rift_1', seed: 424242 });

  assert.equal(runA.victory, runB.victory);
  assert.equal(runA.totalDamageDealt, runB.totalDamageDealt);
  assert.equal(runA.events.length, runB.events.length);
  assert.equal(runA.victory, true, 'Starter squad should defeat first rift');
  assert.ok(runA.duration >= 6 && runA.duration <= 60, `Expected 6..60s duration, got ${runA.duration}s`);
  assert.ok(runA.events.some((e) => e.type === 'supreme' || e.type === 'skill'));
  assert.equal(runA.events[runA.events.length - 1].type, 'victory');
});

test('offline reward calculation clamps elapsed time to 8h cap', () => {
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

  const boosted = calculateOfflineRewards({
    elapsedSeconds: 7200,
    highestRiftId: 'rift_1',
    trainingLevel: 4,
  });
  assert.ok(boosted.gold > twoHours.gold, 'Training facility should boost offline rewards');
});

test('recruitment respects pity guarantee and converts duplicates into fragments', () => {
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
