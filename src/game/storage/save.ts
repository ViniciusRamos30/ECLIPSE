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

export function loadSaveState(): GameSaveState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameSaveState;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) return null;
    return parsed;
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
