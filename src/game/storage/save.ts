import { HUNTERS } from '@/src/game/content/data';
import type { GameSaveState, UnitProgress } from '@/src/types/game';

const STORAGE_KEY = 'eclipse_rpg_save_v1';

export function createInitialSaveState(now = Date.now()): GameSaveState {
  const units: Record<string, UnitProgress> = {
    protagonist: {
      unitId: 'protagonist',
      level: 5,
      xp: 0,
      ascension: 0,
      awakening: 0,
      rank: 'D',
      skillLevel: 1,
      fragments: 0,
      aiPriority: 'supreme_ready',
      unlocked: true,
      equipped: { Arma: 'eq_uid_starter_weapon' },
    },
  };

  const starterIds = new Set(['h_kaelen', 'h_lyra', 'h_kael', 'h_serena']);

  for (const h of HUNTERS) {
    const unlocked = starterIds.has(h.id);
    units[h.id] = {
      unitId: h.id,
      level: unlocked ? 4 : 1,
      xp: 0,
      ascension: 0,
      awakening: 0,
      rank: h.baseRank,
      skillLevel: 1,
      fragments: unlocked ? 5 : h.id === 'h_iris' ? 12 : 0,
      aiPriority:
        h.hunterClass === 'Suporte'
          ? 'heal_low'
          : h.hunterClass === 'Mago'
          ? 'aoe_cluster'
          : h.hunterClass === 'Assassino'
          ? 'focus_threat'
          : 'supreme_ready',
      unlocked,
      equipped: h.id === 'h_kaelen' ? { Armadura: 'eq_uid_starter_armor' } : {},
    };
  }

  return {
    version: 1,
    protagonist: {
      name: 'Vanguard',
      primaryClass: 'Guerreiro',
      unlockedClasses: ['Guerreiro'],
      hairStyle: 'Curto',
      cloakAccent: 'Dourado',
      created: false,
    },
    resources: {
      gold: 1650,
      ether: 480,
      materials: 65,
      fragments: 30,
      tickets: 5,
      xpPool: 0,
    },
    energy: {
      current: 90,
      max: 100,
      lastUpdatedAt: now,
    },
    organization: {
      level: 1,
      reputation: 40,
      nextLevelRep: 180,
      facilities: {
        treino: 1,
        forja: 1,
        arquivo: 1,
      },
    },
    units,
    formation: [
      { slotIndex: 0, line: 'front', unitId: 'protagonist' },
      { slotIndex: 1, line: 'front', unitId: 'h_kaelen' },
      { slotIndex: 2, line: 'back', unitId: 'h_lyra' },
      { slotIndex: 3, line: 'back', unitId: 'h_kael' },
      { slotIndex: 4, line: 'back', unitId: 'h_serena' },
    ],
    inventory: [
      { uid: 'eq_uid_starter_weapon', defId: 'eq_arm_2', level: 1, equippedBy: 'protagonist' },
      { uid: 'eq_uid_starter_armor', defId: 'eq_ard_2', level: 1, equippedBy: 'h_kaelen' },
      { uid: 'eq_uid_starter_staff', defId: 'eq_arm_3', level: 1 },
      { uid: 'eq_uid_starter_boots', defId: 'eq_bot_2', level: 1 },
      { uid: 'eq_uid_starter_ring', defId: 'eq_ace_2', level: 1 },
    ],
    clearedRiftIds: [],
    activeRiftId: 'rift_1',
    arenaRating: 1120,
    arenaWins: 0,
    guild: {
      name: 'Ordem da Vigília',
      emblem: 'Eclipse Dourado',
      season: 4,
      level: 3,
      xp: 340,
      members: 18,
      maxMembers: 30,
      contribution: 220,
      rankPosition: 14,
      missions: [
        {
          id: 'gm_1',
          title: 'Concluir 3 Fendas dimensionais',
          progress: 1,
          target: 3,
          rewardEther: 120,
          rewardReputation: 80,
          claimed: false,
        },
        {
          id: 'gm_2',
          title: 'Contribuir 2 vezes com a guilda',
          progress: 0,
          target: 2,
          rewardEther: 90,
          rewardReputation: 60,
          claimed: false,
        },
        {
          id: 'gm_3',
          title: 'Enfrentar o Chefe Mundial',
          progress: 0,
          target: 1,
          rewardEther: 180,
          rewardReputation: 120,
          claimed: false,
        },
      ],
    },
    worldBoss: {
      id: 'wb_arconte',
      name: 'Arconte do Primeiro Eclipse',
      title: 'Entidade Dimensional · Temporada 4',
      maxHp: 5_000_000,
      currentHp: 3_420_000,
      playerContribution: 0,
      attemptsToday: 0,
      maxAttempts: 3,
      seasonLabel: 'Temporada 4',
    },
    pityCounter: 0,
    totalSummons: 0,
    recruitHistory: [],
    evolutionLog: [
      {
        id: 'log_init',
        text: 'Despertar registrado pela Associação de Caçadores.',
        timestamp: now,
      },
    ],
    // Seed 28 minutes of offline progression so players can test claim immediately on first visit!
    lastOfflineClaimAt: now - 28 * 60 * 1000,
    autoAdvance: true,
    playbackSpeed: 1,
    muted: false,
    savedAt: now,
  };
}

function toNonNegInt(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.floor(value));
}

export function validateAndMigrateSaveState(raw: unknown, now = Date.now()): GameSaveState | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<GameSaveState>;
  if (parsed.version !== 1) return null;

  const base = createInitialSaveState(now);
  const res = parsed.resources;
  const org = parsed.organization;
  const eng = parsed.energy;

  const mergedUnits = { ...base.units };
  if (parsed.units && typeof parsed.units === 'object') {
    for (const [id, u] of Object.entries(parsed.units)) {
      if (!u || typeof u !== 'object' || !(id in base.units)) continue;
      mergedUnits[id] = {
        ...base.units[id],
        ...u,
        unitId: id,
        level: Math.max(1, Math.min(200, toNonNegInt(u.level, base.units[id].level))),
        xp: toNonNegInt(u.xp, 0),
        ascension: Math.max(0, Math.min(5, toNonNegInt(u.ascension, 0))),
        awakening: Math.max(0, Math.min(3, toNonNegInt(u.awakening, 0))),
        skillLevel: Math.max(1, Math.min(10, toNonNegInt(u.skillLevel, 1))),
        fragments: toNonNegInt(u.fragments, 0),
        unlocked: id === 'protagonist' ? true : Boolean(u.unlocked),
        equipped: u.equipped && typeof u.equipped === 'object' ? { ...u.equipped } : {},
      };
    }
  }

  // Deduplicate formation slots and guarantee valid line assignments
  const seen = new Set<string>();
  const rawFormation = Array.isArray(parsed.formation) ? parsed.formation : base.formation;
  const formation = base.formation.map((defSlot, idx) => {
    const candidate = rawFormation[idx];
    const uid = candidate && typeof candidate.unitId === 'string' ? candidate.unitId : defSlot.unitId;
    if (uid && !seen.has(uid) && mergedUnits[uid]?.unlocked) {
      seen.add(uid);
      return { slotIndex: idx, line: defSlot.line, unitId: uid };
    }
    return { slotIndex: idx, line: defSlot.line, unitId: null };
  });
  if (!formation.some((s) => s.unitId)) {
    formation[0].unitId = 'protagonist';
  }

  const inventory = Array.isArray(parsed.inventory)
    ? parsed.inventory
        .filter((it) => it && typeof it.uid === 'string' && typeof it.defId === 'string')
        .map((it) => ({
          ...it,
          level: Math.max(1, Math.min(20, toNonNegInt(it.level, 1))),
        }))
    : base.inventory;

  const clearedRiftIds = Array.isArray(parsed.clearedRiftIds)
    ? Array.from(new Set(parsed.clearedRiftIds.filter((id): id is string => typeof id === 'string')))
    : [];

  return {
    ...base,
    ...parsed,
    version: 1,
    protagonist: {
      ...base.protagonist,
      ...(parsed.protagonist ?? {}),
      unlockedClasses:
        Array.isArray(parsed.protagonist?.unlockedClasses) && parsed.protagonist.unlockedClasses.length > 0
          ? Array.from(new Set(parsed.protagonist.unlockedClasses))
          : base.protagonist.unlockedClasses,
    },
    resources: {
      gold: toNonNegInt(res?.gold, base.resources.gold),
      ether: toNonNegInt(res?.ether, base.resources.ether),
      materials: toNonNegInt(res?.materials, base.resources.materials),
      fragments: toNonNegInt(res?.fragments, base.resources.fragments),
      tickets: toNonNegInt(res?.tickets, base.resources.tickets),
      xpPool: toNonNegInt(res?.xpPool, 0),
    },
    energy: {
      current: Math.max(0, Math.min(Math.max(60, toNonNegInt(eng?.max, 100)), toNonNegInt(eng?.current, 90))),
      max: Math.max(60, toNonNegInt(eng?.max, 100)),
      lastUpdatedAt: Number.isFinite(eng?.lastUpdatedAt) ? Math.min(now, Math.max(0, Number(eng!.lastUpdatedAt))) : now,
    },
    organization: {
      level: Math.max(1, toNonNegInt(org?.level, 1)),
      reputation: toNonNegInt(org?.reputation, 0),
      nextLevelRep: Math.max(100, toNonNegInt(org?.nextLevelRep, 180)),
      facilities: {
        treino: Math.max(1, Math.min(20, toNonNegInt(org?.facilities?.treino, 1))),
        forja: Math.max(1, Math.min(20, toNonNegInt(org?.facilities?.forja, 1))),
        arquivo: Math.max(1, Math.min(20, toNonNegInt(org?.facilities?.arquivo, 1))),
      },
    },
    units: mergedUnits,
    formation,
    inventory,
    clearedRiftIds,
    pityCounter: Math.max(0, Math.min(29, toNonNegInt(parsed.pityCounter, 0))),
    totalSummons: toNonNegInt(parsed.totalSummons, 0),
    recruitHistory: Array.isArray(parsed.recruitHistory) ? parsed.recruitHistory.slice(0, 60) : [],
    evolutionLog: Array.isArray(parsed.evolutionLog) ? parsed.evolutionLog.slice(0, 40) : base.evolutionLog,
    lastOfflineClaimAt: Number.isFinite(parsed.lastOfflineClaimAt)
      ? Math.min(now, Math.max(0, Number(parsed.lastOfflineClaimAt)))
      : base.lastOfflineClaimAt,
    playbackSpeed:
      parsed.playbackSpeed === 2 || parsed.playbackSpeed === 3 ? parsed.playbackSpeed : 1,
    muted: Boolean(parsed.muted),
    autoAdvance: parsed.autoAdvance !== false,
    savedAt: Number.isFinite(parsed.savedAt) ? Number(parsed.savedAt) : now,
  };
}

export function loadSaveState(): GameSaveState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return validateAndMigrateSaveState(parsed);
  } catch {
    return null;
  }
}

export function persistSaveState(state: GameSaveState) {
  if (typeof window === 'undefined') return;
  try {
    const payload: GameSaveState = { ...state, savedAt: Date.now() };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function clearSaveState() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
