import { HUNTERS, RECRUIT_RATES } from '@/src/game/content/data';
import { createRng } from '@/src/game/simulation/engine';
import type { HunterDef, Rarity } from '@/src/types/game';

export interface RecruitPullResult {
  hunter: HunterDef;
  isDuplicate: boolean;
  fragmentsGained: number;
  isPity: boolean;
}

export function rollRarity(rng: () => number, pityCounter: number): { rarity: Rarity; isPity: boolean } {
  // Pity guarantees Legendary+ on pull 30, Epic+ on every 10th pull
  if (pityCounter >= 29) {
    return { rarity: rng() < 0.16 ? 'Mítico' : 'Lendário', isPity: true };
  }
  if ((pityCounter + 1) % 10 === 0) {
    const r = rng() * 100;
    if (r < 5) return { rarity: 'Mítico', isPity: true };
    if (r < 28) return { rarity: 'Lendário', isPity: true };
    return { rarity: 'Épico', isPity: true };
  }

  const roll = rng() * 100;
  let acc = 0;
  for (const row of RECRUIT_RATES) {
    acc += row.rate;
    if (roll <= acc) return { rarity: row.rarity, isPity: false };
  }
  return { rarity: 'Comum', isPity: false };
}

export const RECRUIT_PITY_CONFIG = {
  softPityInterval: 10,
  softPityRates: { Mítico: 5, Lendário: 23, Épico: 72 },
  hardPityPull: 30,
  hardPityRates: { Mítico: 16, Lendário: 84 },
  sharedFragmentBonusRatio: 0.25,
} as const;

export function getRecruitOddsSummary() {
  return {
    baseRates: RECRUIT_RATES,
    pity: RECRUIT_PITY_CONFIG,
  };
}

export function executeRecruitmentPulls(params: {
  count: 1 | 10;
  seed: number;
  pityCounter: number;
  unlockedIds: string[];
}): {
  pulls: RecruitPullResult[];
  nextPityCounter: number;
} {
  const rng = createRng(params.seed);
  const unlockedSet = new Set(params.unlockedIds);
  let pity = Math.max(0, Math.min(29, Math.floor(params.pityCounter)));
  const pulls: RecruitPullResult[] = [];

  for (let i = 0; i < params.count; i++) {
    const { rarity, isPity } = rollRarity(rng, pity);
    const pool = HUNTERS.filter((h) => h.rarity === rarity);
    const hunter = pool[Math.floor(rng() * pool.length)] ?? HUNTERS[0];
    const isDuplicate = unlockedSet.has(hunter.id);
    const rateDef = RECRUIT_RATES.find((r) => r.rarity === hunter.rarity);
    const fragmentsGained = isDuplicate ? rateDef?.fragmentsDup ?? 10 : 0;

    if (!isDuplicate) unlockedSet.add(hunter.id);
    if (hunter.rarity === 'Lendário' || hunter.rarity === 'Mítico') {
      pity = 0;
    } else {
      pity += 1;
    }

    pulls.push({
      hunter,
      isDuplicate,
      fragmentsGained,
      isPity,
    });
  }

  return { pulls, nextPityCounter: pity };
}
