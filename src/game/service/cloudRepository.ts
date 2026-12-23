import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getEquipmentById, getHunterById } from '@/src/game/content/data';
import { computeEnergyRegen, ENERGY_REGEN_SECONDS } from '@/src/game/formulas/stats';
import { createInitialSaveState } from '@/src/game/storage/save';
import { GameServiceError } from '@/src/game/service/errors';
import { isSchemaMissingError } from '@/src/lib/supabase/server';
import type {
  CombatSimulationResult,
  EquipmentSlot,
  GameSaveState,
  HunterClass,
  OwnedEquipment,
  ProtagonistConfig,
  RankTier,
  UnitProgress,
} from '@/src/types/game';
import type { RecruitPullResult } from '@/src/game/formulas/recruit';
import { getEffectiveRulesVersion } from '@/src/lib/supabase/config';

export interface CloudProfile {
  id: string;
  displayName: string;
  email: string | null;
  role: string;
}

export interface CloudBootstrapResult {
  serverNow: number;
  rulesVersion: string;
  isNewAccount: boolean;
  profile: CloudProfile;
  save: GameSaveState;
}

function handleDbError(error: { code?: string; message?: string } | null, context: string): never {
  if (isSchemaMissingError(error)) {
    throw new GameServiceError(
      'SCHEMA_NOT_READY',
      503,
      'As tabelas do ECLIPSE 1.1 ainda não foram criadas no Supabase. Execute os arquivos SQL em supabase/migrations/ (0001 a 0004) no SQL Editor.'
    );
  }
  throw new GameServiceError('INTERNAL_ERROR', 500, `Falha ao acessar banco de dados (${context}).`);
}

function sanitizeDisplayName(raw: string | undefined | null, fallbackEmail: string | null): string {
  const candidate = (raw ?? fallbackEmail?.split('@')[0] ?? 'Comandante')
    .replace(/[^a-zA-Z0-9À-ÿ _-]/g, '')
    .trim();
  if (candidate.length >= 2) return candidate.slice(0, 24);
  return 'Comandante';
}

export async function provisionInitialCloudAccount(
  admin: SupabaseClient,
  user: User,
  nowMs = Date.now()
): Promise<CloudBootstrapResult> {
  const rulesVersion = getEffectiveRulesVersion();
  const base = createInitialSaveState(nowMs);
  const baseName = sanitizeDisplayName(
    typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : undefined,
    user.email ?? null
  );
  // Append short user id suffix if default name could collide
  const uniqueName = `${baseName.slice(0, 18)}_${user.id.slice(0, 4)}`;

  const { error: profErr } = await admin.from('profiles').insert({
    id: user.id,
    display_name: uniqueName,
    role: 'player',
  });
  if (profErr && profErr.code !== '23505') handleDbError(profErr, 'profiles.insert');

  const { error: progErr } = await admin.from('player_progress').upsert({
    user_id: user.id,
    org_level: base.organization.level,
    reputation: base.organization.reputation,
    next_level_rep: base.organization.nextLevelRep,
    facility_treino: base.organization.facilities.treino,
    facility_forja: base.organization.facilities.forja,
    facility_arquivo: base.organization.facilities.arquivo,
    highest_rift_id: 'rift_1',
    active_rift_id: base.activeRiftId,
    arena_rating: base.arenaRating,
    arena_wins: base.arenaWins,
    last_offline_claim_at: new Date(base.lastOfflineClaimAt).toISOString(),
    rules_version: rulesVersion,
  });
  if (progErr) handleDbError(progErr, 'player_progress.upsert');

  const { error: protErr } = await admin.from('protagonists').upsert({
    user_id: user.id,
    name: base.protagonist.name,
    primary_class: base.protagonist.primaryClass,
    unlocked_classes: base.protagonist.unlockedClasses,
    hair_style: base.protagonist.hairStyle,
    cloak_accent: base.protagonist.cloakAccent,
    created: false,
  });
  if (protErr) handleDbError(protErr, 'protagonists.upsert');

  const { error: resErr } = await admin.from('player_resources').upsert({
    user_id: user.id,
    gold: base.resources.gold,
    ether: base.resources.ether,
    materials: base.resources.materials,
    fragments: base.resources.fragments,
    tickets: base.resources.tickets,
    xp_pool: base.resources.xpPool ?? 0,
  });
  if (resErr) handleDbError(resErr, 'player_resources.upsert');

  const { error: engErr } = await admin.from('player_energy').upsert({
    user_id: user.id,
    current: base.energy.current,
    max_energy: base.energy.max,
    regen_seconds: ENERGY_REGEN_SECONDS,
    last_updated_at: new Date(nowMs).toISOString(),
  });
  if (engErr) handleDbError(engErr, 'player_energy.upsert');

  const { error: invErr } = await admin.from('player_inventory').upsert({
    user_id: user.id,
    max_slots: 200,
    used_slots: base.inventory.length,
  });
  if (invErr) handleDbError(invErr, 'player_inventory.upsert');

  const hunterEntries = Object.values(base.units);
  const { data: insertedHunters, error: huntErr } = await admin
    .from('player_hunters')
    .upsert(
      hunterEntries.map((u) => ({
        user_id: user.id,
        hunter_def_id: u.unitId,
        unlocked: u.unlocked,
        fragments: u.fragments,
        ai_priority: u.aiPriority,
      })),
      { onConflict: 'user_id,hunter_def_id' }
    )
    .select('id, hunter_def_id');
  if (huntErr) handleDbError(huntErr, 'player_hunters.upsert');

  const hunterUuidByDef = new Map<string, string>();
  for (const row of insertedHunters ?? []) {
    hunterUuidByDef.set(row.hunter_def_id as string, row.id as string);
  }

  const slotByUnit = new Map<string, { slotIndex: number; line: string }>();
  for (const s of base.formation) {
    if (s.unitId) slotByUnit.set(s.unitId, { slotIndex: s.slotIndex, line: s.line });
  }

  const progressionRows = hunterEntries
    .map((u) => {
      const uuid = hunterUuidByDef.get(u.unitId);
      if (!uuid) return null;
      const slot = slotByUnit.get(u.unitId);
      return {
        player_hunter_id: uuid,
        user_id: user.id,
        level: u.level,
        xp: u.xp,
        ascension: u.ascension,
        awakening: u.awakening,
        rank_tier: u.rank,
        skill_level: u.skillLevel,
        formation_slot: slot ? slot.slotIndex : null,
        formation_line: slot ? slot.line : null,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  if (progressionRows.length > 0) {
    const { error: hProgErr } = await admin.from('hunter_progression').upsert(progressionRows);
    if (hProgErr) handleDbError(hProgErr, 'hunter_progression.upsert');
  }

  // Starter equipment instances (only if inventory is currently empty for user)
  const { count: eqCount } = await admin
    .from('equipment_instances')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id);

  if ((eqCount ?? 0) === 0) {
    const eqRows = base.inventory
      .map((item) => {
        const def = getEquipmentById(item.defId);
        if (!def) return null;
        return {
          user_id: user.id,
          def_id: item.defId,
          slot: def.slot,
          level: item.level,
          equipped_hunter_id: item.equippedBy ? hunterUuidByDef.get(item.equippedBy) ?? null : null,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (eqRows.length > 0) {
      const { error: eqErr } = await admin.from('equipment_instances').insert(eqRows);
      if (eqErr) handleDbError(eqErr, 'equipment_instances.insert');
    }
  }

  await admin.from('recruitment_pity').upsert({
    user_id: user.id,
    banner_id: 'standard',
    pity_counter: 0,
    total_summons: 0,
  });

  await admin.from('transactions').insert({
    user_id: user.id,
    tx_type: 'credit',
    currency: 'gold',
    delta: base.resources.gold,
    balance_after: base.resources.gold,
    source_type: 'account_init',
    metadata: { rulesVersion },
  });

  return loadCloudBootstrap(admin, user, true, nowMs);
}

export async function loadCloudBootstrap(
  admin: SupabaseClient,
  user: User,
  isNewAccount = false,
  nowMs = Date.now()
): Promise<CloudBootstrapResult> {
  const { data: profile, error: profErr } = await admin
    .from('profiles')
    .select('id, display_name, role')
    .eq('id', user.id)
    .maybeSingle();

  if (profErr) handleDbError(profErr, 'profiles.select');
  if (!profile) {
    return provisionInitialCloudAccount(admin, user, nowMs);
  }

  const [progRes, protRes, resRes, engRes, huntersRes, hProgRes, eqRes, riftRes, pityRes, histRes] =
    await Promise.all([
      admin.from('player_progress').select('*').eq('user_id', user.id).maybeSingle(),
      admin.from('protagonists').select('*').eq('user_id', user.id).maybeSingle(),
      admin.from('player_resources').select('*').eq('user_id', user.id).maybeSingle(),
      admin.from('player_energy').select('*').eq('user_id', user.id).maybeSingle(),
      admin.from('player_hunters').select('*').eq('user_id', user.id),
      admin.from('hunter_progression').select('*').eq('user_id', user.id),
      admin.from('equipment_instances').select('*').eq('user_id', user.id),
      admin.from('rift_progress').select('rift_id, cleared').eq('user_id', user.id).eq('cleared', true),
      admin.from('recruitment_pity').select('*').eq('user_id', user.id).eq('banner_id', 'standard').maybeSingle(),
      admin
        .from('recruitment_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

  if (progRes.error) handleDbError(progRes.error, 'player_progress.select');
  if (protRes.error) handleDbError(protRes.error, 'protagonists.select');
  if (resRes.error) handleDbError(resRes.error, 'player_resources.select');
  if (engRes.error) handleDbError(engRes.error, 'player_energy.select');
  if (huntersRes.error) handleDbError(huntersRes.error, 'player_hunters.select');
  if (hProgRes.error) handleDbError(hProgRes.error, 'hunter_progression.select');
  if (eqRes.error) handleDbError(eqRes.error, 'equipment_instances.select');
  if (riftRes.error) handleDbError(riftRes.error, 'rift_progress.select');
  if (pityRes.error) handleDbError(pityRes.error, 'recruitment_pity.select');
  if (histRes.error) handleDbError(histRes.error, 'recruitment_history.select');

  const base = createInitialSaveState(nowMs);
  const rawEnergy = engRes.data;
  const regen = rawEnergy
    ? computeEnergyRegen(
        {
          current: Number(rawEnergy.current),
          max: Number(rawEnergy.max_energy),
          lastUpdatedAt: Date.parse(rawEnergy.last_updated_at),
        },
        nowMs,
        Number(rawEnergy.regen_seconds ?? ENERGY_REGEN_SECONDS)
      )
    : { current: base.energy.current, max: base.energy.max, lastUpdatedAt: nowMs, gained: 0 };

  if (regen.gained > 0) {
    await admin
      .from('player_energy')
      .update({
        current: regen.current,
        last_updated_at: new Date(regen.lastUpdatedAt).toISOString(),
      })
      .eq('user_id', user.id);
  }

  const defByUuid = new Map<string, string>();
  const units: Record<string, UnitProgress> = { ...base.units };
  const progByHunterUuid = new Map<string, (typeof hProgRes.data extends Array<infer T> | null ? T : never)>();
  for (const hp of hProgRes.data ?? []) {
    progByHunterUuid.set(hp.player_hunter_id as string, hp);
  }

  const formation = base.formation.map((s) => ({ ...s, unitId: null as string | null }));

  for (const h of huntersRes.data ?? []) {
    const defId = h.hunter_def_id as string;
    const uuid = h.id as string;
    defByUuid.set(uuid, defId);
    const hp = progByHunterUuid.get(uuid);
    units[defId] = {
      unitId: defId,
      level: Number(hp?.level ?? base.units[defId]?.level ?? 1),
      xp: Number(hp?.xp ?? 0),
      ascension: Number(hp?.ascension ?? 0),
      awakening: Number(hp?.awakening ?? 0),
      rank: (hp?.rank_tier as RankTier) ?? base.units[defId]?.rank ?? 'E',
      skillLevel: Number(hp?.skill_level ?? 1),
      fragments: Number(h.fragments ?? 0),
      aiPriority: h.ai_priority ?? base.units[defId]?.aiPriority ?? 'supreme_ready',
      unlocked: Boolean(h.unlocked),
      equipped: {},
    };
    if (hp && typeof hp.formation_slot === 'number' && hp.formation_slot >= 0 && hp.formation_slot <= 4) {
      formation[hp.formation_slot].unitId = defId;
    }
  }

  if (!formation.some((s) => s.unitId)) {
    formation[0].unitId = 'protagonist';
  }

  const inventory: OwnedEquipment[] = (eqRes.data ?? []).map((eq) => {
    const equippedDefId = eq.equipped_hunter_id ? defByUuid.get(eq.equipped_hunter_id as string) : undefined;
    const slot = eq.slot as EquipmentSlot;
    if (equippedDefId && units[equippedDefId]) {
      units[equippedDefId].equipped[slot] = eq.id as string;
    }
    return {
      uid: eq.id as string,
      defId: eq.def_id as string,
      level: Number(eq.level ?? 1),
      equippedBy: equippedDefId,
    };
  });

  const recruitHistory = (histRes.data ?? []).map((row) => ({
    id: row.id as string,
    hunterId: row.hunter_def_id as string,
    name: getHunterById(row.hunter_def_id as string)?.name ?? (row.hunter_def_id as string),
    rarity: row.rarity,
    isDuplicate: Boolean(row.is_duplicate),
    fragmentsGained: Number(row.fragments_gained ?? 0),
    timestamp: Date.parse(row.created_at),
  }));

  const save: GameSaveState = {
    ...base,
    protagonist: protRes.data
      ? {
          name: protRes.data.name as string,
          primaryClass: protRes.data.primary_class as HunterClass,
          unlockedClasses: (protRes.data.unlocked_classes as HunterClass[]) ?? ['Guerreiro'],
          hairStyle: protRes.data.hair_style as ProtagonistConfig['hairStyle'],
          cloakAccent: protRes.data.cloak_accent as ProtagonistConfig['cloakAccent'],
          created: Boolean(protRes.data.created),
        }
      : base.protagonist,
    resources: resRes.data
      ? {
          gold: Number(resRes.data.gold ?? 0),
          ether: Number(resRes.data.ether ?? 0),
          materials: Number(resRes.data.materials ?? 0),
          fragments: Number(resRes.data.fragments ?? 0),
          tickets: Number(resRes.data.tickets ?? 0),
          xpPool: Number(resRes.data.xp_pool ?? 0),
        }
      : base.resources,
    energy: {
      current: regen.current,
      max: regen.max,
      lastUpdatedAt: regen.lastUpdatedAt,
    },
    organization: progRes.data
      ? {
          level: Number(progRes.data.org_level ?? 1),
          reputation: Number(progRes.data.reputation ?? 0),
          nextLevelRep: Number(progRes.data.next_level_rep ?? 180),
          facilities: {
            treino: Number(progRes.data.facility_treino ?? 1),
            forja: Number(progRes.data.facility_forja ?? 1),
            arquivo: Number(progRes.data.facility_arquivo ?? 1),
          },
        }
      : base.organization,
    units,
    formation,
    inventory,
    clearedRiftIds: (riftRes.data ?? []).map((r) => r.rift_id as string),
    activeRiftId: (progRes.data?.active_rift_id as string) ?? 'rift_1',
    arenaRating: Number(progRes.data?.arena_rating ?? 1120),
    arenaWins: Number(progRes.data?.arena_wins ?? 0),
    pityCounter: Number(pityRes.data?.pity_counter ?? 0),
    totalSummons: Number(pityRes.data?.total_summons ?? 0),
    recruitHistory,
    lastOfflineClaimAt: progRes.data?.last_offline_claim_at
      ? Date.parse(progRes.data.last_offline_claim_at)
      : base.lastOfflineClaimAt,
    savedAt: nowMs,
  };

  return {
    serverNow: nowMs,
    rulesVersion: getEffectiveRulesVersion(),
    isNewAccount,
    profile: {
      id: profile.id as string,
      displayName: profile.display_name as string,
      email: user.email ?? null,
      role: profile.role as string,
    },
    save,
  };
}

export async function persistCloudProtagonistCreation(
  admin: SupabaseClient,
  userId: string,
  config: ProtagonistConfig
): Promise<ProtagonistConfig> {
  const { data: existing, error: selErr } = await admin
    .from('protagonists')
    .select('created')
    .eq('user_id', userId)
    .maybeSingle();

  if (selErr) handleDbError(selErr, 'protagonists.select');
  if (existing?.created) {
    throw new GameServiceError('LIMIT_REACHED', 409, 'O protagonista já foi criado nesta conta.');
  }

  const safeName = config.name.replace(/[^a-zA-Z0-9À-ÿ _-]/g, '').trim().slice(0, 24);
  if (safeName.length < 2) {
    throw new GameServiceError('INVALID_PAYLOAD', 400, 'Nome do protagonista deve ter entre 2 e 24 caracteres.');
  }

  const next: ProtagonistConfig = {
    name: safeName,
    primaryClass: config.primaryClass,
    unlockedClasses: [config.primaryClass],
    hairStyle: config.hairStyle,
    cloakAccent: config.cloakAccent,
    created: true,
  };

  const { error: updErr } = await admin
    .from('protagonists')
    .update({
      name: next.name,
      primary_class: next.primaryClass,
      unlocked_classes: next.unlockedClasses,
      hair_style: next.hairStyle,
      cloak_accent: next.cloakAccent,
      created: true,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId);

  if (updErr) handleDbError(updErr, 'protagonists.update');
  return next;
}

export async function tryRecordCloudCombat(
  admin: SupabaseClient,
  userId: string,
  idempotencyKey: string,
  simulation: CombatSimulationResult
): Promise<void> {
  try {
    await admin.from('combat_records').insert({
      user_id: userId,
      mode: simulation.mode,
      rift_id: simulation.mode === 'rift' ? simulation.riftId : null,
      opponent_id: simulation.opponentId ?? null,
      seed: simulation.seed,
      rules_version: simulation.rulesVersion,
      victory: simulation.victory,
      duration_ms: Math.round(simulation.duration * 1000),
      waves_cleared: simulation.wavesCleared,
      total_waves: simulation.totalWaves,
      total_damage: Math.round(simulation.totalDamageDealt),
      total_healing: Math.round(simulation.totalHealingDone),
      mvp_unit_name: simulation.mvpUnitName,
      input_snapshot: { allies: simulation.initialAllies },
      replay_payload: { events: simulation.events },
      rewards: simulation.rewards,
      idempotency_key: idempotencyKey,
    });
  } catch {
    // Non-fatal in Stage 1.1.1 before full Stage 1.1.2 RPC cutover
  }
}

export async function tryRecordCloudRecruitment(
  admin: SupabaseClient,
  userId: string,
  pulls: RecruitPullResult[],
  seed: number,
  nextPityCounter: number
): Promise<void> {
  try {
    const rows = pulls.map((p, idx) => ({
      user_id: userId,
      banner_id: 'standard',
      hunter_def_id: p.hunter.id,
      rarity: p.hunter.rarity,
      is_duplicate: p.isDuplicate,
      is_pity: p.isPity,
      fragments_gained: p.fragmentsGained,
      shared_fragments_gained: p.isDuplicate ? Math.round(p.fragmentsGained * 0.25) : 0,
      seed,
      pull_index: idx,
    }));
    await admin.from('recruitment_history').insert(rows);
    await admin
      .from('recruitment_pity')
      .update({ pity_counter: nextPityCounter, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('banner_id', 'standard');
  } catch {
    // Non-fatal in Stage 1.1.1 before full Stage 1.1.2 RPC cutover
  }
}
