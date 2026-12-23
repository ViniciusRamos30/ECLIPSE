import {
  RANK_ORDER,
  RARITY_ORDER,
  RIFTS,
  getEquipmentById,
  getHunterById,
  getRiftById,
} from '@/src/game/content/data';
import type {
  GameSaveState,
  HunterClass,
  OwnedEquipment,
  RankTier,
  Rarity,
  Stats,
  UnitProgress,
} from '@/src/types/game';

export const RULES_VERSION = '1.1.0';
export const MAX_OFFLINE_SECONDS = 8 * 60 * 60; // 8 hours cap (GDD 7.3)
export const ENERGY_REGEN_SECONDS = 180; // 1 energy every 3 minutes (provisional; GDD 1.1 evaluates 360s)
export const MAX_EQUIPMENT_LEVEL = 20;
export const MAX_FACILITY_LEVEL = 20;
export const MAX_HUNTER_LEVEL = 200;
export const MAX_AWAKENING = 3;
export const MAX_ASCENSION = 5;
export const MAX_SKILL_LEVEL = 10;
export const WORLD_BOSS_ENCOUNTER_HP = 120_000;

export function getRarityMultiplier(rarity: Rarity): number {
  const idx = RARITY_ORDER.indexOf(rarity);
  return 1 + Math.max(0, idx) * 0.1;
}

export function getRankMultiplier(rank: RankTier): number {
  const idx = RANK_ORDER.indexOf(rank);
  return 1 + Math.max(0, idx) * 0.08;
}

export function getNextRank(rank: RankTier): RankTier | null {
  const idx = RANK_ORDER.indexOf(rank);
  if (idx < 0 || idx >= RANK_ORDER.length - 1) return null;
  return RANK_ORDER[idx + 1];
}

export function getProtagonistBaseStats(primaryClass: HunterClass): Stats {
  switch (primaryClass) {
    case 'Guerreiro':
      return { hp: 1460, atk: 132, def: 96, spd: 102, crit: 14, ether: 112 };
    case 'Assassino':
      return { hp: 1140, atk: 168, def: 68, spd: 128, crit: 26, ether: 114 };
    case 'Mago':
      return { hp: 1020, atk: 174, def: 60, spd: 108, crit: 18, ether: 142 };
    case 'Arqueiro':
      return { hp: 1060, atk: 158, def: 64, spd: 120, crit: 24, ether: 116 };
    case 'Suporte':
      return { hp: 1200, atk: 122, def: 78, spd: 108, crit: 12, ether: 138 };
    case 'Invocador':
      return { hp: 1100, atk: 152, def: 66, spd: 106, crit: 16, ether: 140 };
  }
}

export function computeEquipmentStats(item: OwnedEquipment): Partial<Stats> {
  const def = getEquipmentById(item.defId);
  if (!def) return {};
  const mult = 1 + (item.level - 1) * 0.16;
  const out: Partial<Stats> = {};
  (Object.keys(def.baseStats) as (keyof Stats)[]).forEach((k) => {
    const val = def.baseStats[k];
    if (typeof val === 'number') {
      out[k] = k === 'crit' ? Math.round(val + (item.level - 1) * 0.6) : Math.round(val * mult);
    }
  });
  return out;
}

export function computeUnitStats(
  unitProgress: UnitProgress,
  inventory: OwnedEquipment[],
  protagonistClass: HunterClass = 'Guerreiro',
  orgForgeLevel = 1
): Stats {
  const isProtagonist = unitProgress.unitId === 'protagonist';
  const def = isProtagonist ? undefined : getHunterById(unitProgress.unitId);
  const base = isProtagonist
    ? getProtagonistBaseStats(protagonistClass)
    : def?.baseStats ?? { hp: 900, atk: 100, def: 50, spd: 100, crit: 10, ether: 90 };

  const rarityMult = isProtagonist ? 1.25 : getRarityMultiplier(def?.rarity ?? 'Comum');
  const rankMult = getRankMultiplier(unitProgress.rank);
  const levelScale = 1 + (unitProgress.level - 1) * 0.095;
  const ascendScale = 1 + unitProgress.ascension * 0.14;
  const awakenScale = 1 + unitProgress.awakening * 0.16;
  const forgeBonus = 1 + Math.max(0, orgForgeLevel - 1) * 0.03;

  const mult = rarityMult * rankMult * levelScale * ascendScale * awakenScale * forgeBonus;

  const stats: Stats = {
    hp: Math.round(base.hp * mult),
    atk: Math.round(base.atk * mult),
    def: Math.round(base.def * mult),
    spd: Math.round(base.spd + (unitProgress.level - 1) * 0.7 + unitProgress.awakening * 4),
    crit: Math.min(85, Math.round(base.crit + unitProgress.awakening * 3 + unitProgress.ascension * 1.5)),
    ether: Math.round(base.ether * (1 + (unitProgress.level - 1) * 0.04 + unitProgress.awakening * 0.1)),
  };

  Object.values(unitProgress.equipped).forEach((uid) => {
    if (!uid) return;
    const eq = inventory.find((i) => i.uid === uid);
    if (!eq) return;
    const bonus = computeEquipmentStats(eq);
    stats.hp += bonus.hp ?? 0;
    stats.atk += bonus.atk ?? 0;
    stats.def += bonus.def ?? 0;
    stats.spd += bonus.spd ?? 0;
    stats.crit = Math.min(90, stats.crit + (bonus.crit ?? 0));
    stats.ether += bonus.ether ?? 0;
  });

  return stats;
}

export function computePowerFromStats(stats: Stats, skillLevel = 1): number {
  const skillFactor = 1 + (skillLevel - 1) * 0.04;
  return Math.round(
    (stats.hp * 0.32 + stats.atk * 3.1 + stats.def * 2.1 + stats.spd * 1.8 + stats.crit * 8 + stats.ether * 1.6) *
      skillFactor
  );
}

export function computeSquadPower(save: GameSaveState): number {
  let total = 0;
  for (const slot of save.formation) {
    if (!slot.unitId) continue;
    const progress = save.units[slot.unitId];
    if (!progress) continue;
    const stats = computeUnitStats(
      progress,
      save.inventory,
      save.protagonist.primaryClass,
      save.organization.facilities.forja
    );
    total += computePowerFromStats(stats, progress.skillLevel);
  }
  return Math.round(total);
}

export function getLevelUpCost(level: number): { gold: number; xp: number } {
  return {
    gold: Math.round(90 + level * 55 + Math.pow(level, 1.35) * 18),
    xp: Math.round(80 + level * 45),
  };
}

export function getAscensionCost(ascension: number): { ether: number; fragments: number; gold: number } {
  return {
    ether: Math.round(60 * (ascension + 1)),
    fragments: Math.round(15 * (ascension + 1)),
    gold: Math.round(350 * (ascension + 1)),
  };
}

export function getAwakeningCost(awakening: number): { ether: number; fragments: number; gold: number } {
  return {
    ether: Math.round(120 * (awakening + 1)),
    fragments: Math.round(25 * (awakening + 1)),
    gold: Math.round(650 * (awakening + 1)),
  };
}

export function getSkillUpgradeCost(skillLevel: number): { gold: number } {
  return { gold: Math.round(120 * skillLevel) };
}

export function getEnhanceCost(level: number, forgeLevel = 1): { gold: number; materials: number } {
  const discount = Math.max(0.7, 1 - Math.max(0, forgeLevel - 1) * 0.02);
  return {
    gold: Math.round((75 + level * 60) * discount),
    materials: Math.round((6 + level * 5) * discount),
  };
}

export function getHighestClearedRiftId(clearedRiftIds: string[], fallback = 'rift_1'): string {
  if (!Array.isArray(clearedRiftIds) || clearedRiftIds.length === 0) {
    return getRiftById(fallback)?.id ?? 'rift_1';
  }
  let bestIdx = -1;
  let bestId = getRiftById(fallback)?.id ?? 'rift_1';
  for (const id of clearedRiftIds) {
    const idx = RIFTS.findIndex((r) => r.id === id);
    if (idx > bestIdx) {
      bestIdx = idx;
      bestId = RIFTS[idx].id;
    }
  }
  return bestId;
}

export function computeEnergyRegen(
  energy: { current: number; max: number; lastUpdatedAt: number },
  nowMs: number,
  regenSeconds = ENERGY_REGEN_SECONDS
): { current: number; max: number; lastUpdatedAt: number; gained: number } {
  const safeMax = Math.max(60, Math.floor(energy.max));
  const safeCurrent = Math.max(0, Math.min(safeMax, Math.floor(energy.current)));
  const lastUpdatedAt = Number.isFinite(energy.lastUpdatedAt)
    ? Math.min(nowMs, Math.max(0, energy.lastUpdatedAt))
    : nowMs;

  if (safeCurrent >= safeMax) {
    return { current: safeCurrent, max: safeMax, lastUpdatedAt: nowMs, gained: 0 };
  }
  const elapsedSeconds = Math.max(0, Math.floor((nowMs - lastUpdatedAt) / 1000));
  const possible = Math.floor(elapsedSeconds / regenSeconds);
  if (possible <= 0) {
    return { current: safeCurrent, max: safeMax, lastUpdatedAt, gained: 0 };
  }
  const gained = Math.min(safeMax - safeCurrent, possible);
  const nextCurrent = safeCurrent + gained;
  const nextUpdatedAt =
    nextCurrent >= safeMax ? nowMs : lastUpdatedAt + gained * regenSeconds * 1000;
  return { current: nextCurrent, max: safeMax, lastUpdatedAt: nextUpdatedAt, gained };
}

export function calculateOfflineRewards(params: {
  elapsedSeconds: number;
  highestRiftId: string;
  trainingLevel: number;
}): {
  clampedSeconds: number;
  gold: number;
  ether: number;
  materials: number;
  xp: number;
} {
  const clampedSeconds = Math.max(0, Math.min(MAX_OFFLINE_SECONDS, Math.floor(params.elapsedSeconds)));
  const minutes = clampedSeconds / 60;
  const rift = getRiftById(params.highestRiftId) ?? getRiftById('rift_1')!;
  const facilityBonus = 1 + Math.max(0, params.trainingLevel - 1) * 0.15;

  // Earn roughly 15% of rift rewards per minute idle, scaled by training facility
  const rate = 0.18 * facilityBonus;
  return {
    clampedSeconds,
    gold: Math.round(minutes * rift.rewards.gold * rate),
    ether: Math.round(minutes * rift.rewards.ether * rate * 0.6),
    materials: Math.round(minutes * rift.rewards.materials * rate * 0.7),
    xp: Math.round(minutes * rift.rewards.xp * rate),
  };
}

export function formatDurationPt(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

export function formatCompactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.round(n).toLocaleString('pt-BR');
}
