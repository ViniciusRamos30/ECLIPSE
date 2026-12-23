import { randomInt, randomUUID } from 'node:crypto';
import { ARENA_OPPONENTS, getRiftById } from '@/src/game/content/data';
import {
  RULES_VERSION,
  calculateOfflineRewards,
  getHighestClearedRiftId,
} from '@/src/game/formulas/stats';
import {
  RECRUIT_PITY_CONFIG,
  executeRecruitmentPulls,
} from '@/src/game/formulas/recruit';
import { simulateCombat } from '@/src/game/simulation/engine';
import { GameServiceError } from '@/src/game/service/errors';
import type { ValidatedCombatInput, ValidatedOfflineInput, ValidatedRecruitmentInput } from '@/src/game/validation/schemas';

export function generateServerSeed(): number {
  return randomInt(1, 2_147_483_647);
}

export function runServerCombatSimulation(input: ValidatedCombatInput) {
  const rift = getRiftById(input.riftId);
  if (!rift) {
    throw new GameServiceError('NOT_FOUND', 404, 'Fenda não encontrada.');
  }

  // Enforce prerequisite rift unlock on rift mode
  if (
    input.mode === 'rift' &&
    rift.unlockAfterRiftId &&
    !input.save.clearedRiftIds.includes(rift.unlockAfterRiftId)
  ) {
    throw new GameServiceError(
      'RIFT_LOCKED',
      422,
      'Conclua a Fenda anterior para desbloquear este desafio.',
      { requiredRiftId: rift.unlockAfterRiftId }
    );
  }

  // Enforce energy cost check on rift mode
  if (input.mode === 'rift' && input.save.energy.current < rift.energyCost) {
    throw new GameServiceError(
      'INSUFFICIENT_ENERGY',
      422,
      'Energia insuficiente para iniciar esta Fenda.',
      { required: rift.energyCost, available: input.save.energy.current }
    );
  }

  // Enforce daily attempt limit on world boss
  if (
    input.mode === 'world_boss' &&
    input.save.worldBoss.attemptsToday >= input.save.worldBoss.maxAttempts
  ) {
    throw new GameServiceError(
      'LIMIT_REACHED',
      409,
      'Limite diário de tentativas contra o Chefe Mundial atingido.'
    );
  }

  const arenaOpponent =
    input.mode === 'arena'
      ? ARENA_OPPONENTS.find((o) => o.id === input.opponentId) ?? ARENA_OPPONENTS[0]
      : undefined;

  const seed = input.seed ?? generateServerSeed();
  const simulation = simulateCombat({
    save: input.save,
    riftId: rift.id,
    seed,
    mode: input.mode,
    arenaOpponent,
  });

  return {
    combatRecordId: `cmb_${randomUUID().replace(/-/g, '').slice(0, 16)}`,
    rulesVersion: RULES_VERSION,
    simulation,
  };
}

export function runServerOfflineClaim(input: ValidatedOfflineInput, serverNow = Date.now()) {
  const effectiveHighest = input.clearedRiftIds
    ? getHighestClearedRiftId(input.clearedRiftIds, input.highestRiftId)
    : input.highestRiftId;

  const elapsedSeconds = Math.max(0, Math.floor((serverNow - input.lastClaimAt) / 1000));
  const rewards = calculateOfflineRewards({
    elapsedSeconds,
    highestRiftId: effectiveHighest,
    trainingLevel: input.trainingLevel,
  });

  return {
    serverNow,
    rulesVersion: RULES_VERSION,
    highestRiftId: effectiveHighest,
    ...rewards,
  };
}

export function runServerRecruitment(input: ValidatedRecruitmentInput) {
  const seed = generateServerSeed();
  const { pulls, nextPityCounter } = executeRecruitmentPulls({
    count: input.count,
    seed,
    pityCounter: input.pityCounter,
    unlockedIds: input.unlockedIds,
  });

  const bonusSharedFragments = pulls.reduce(
    (sum, p) => sum + (p.isDuplicate ? Math.round(p.fragmentsGained * RECRUIT_PITY_CONFIG.sharedFragmentBonusRatio) : 0),
    0
  );

  return {
    rulesVersion: RULES_VERSION,
    seed,
    pulls,
    nextPityCounter,
    bonusSharedFragments,
  };
}
