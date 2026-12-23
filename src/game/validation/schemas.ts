import { ARENA_OPPONENTS, getRiftById } from '@/src/game/content/data';
import { GameServiceError } from '@/src/game/service/errors';
import { validateAndMigrateSaveState } from '@/src/game/storage/save';
import type { GameSaveState } from '@/src/types/game';

export type CombatMode = 'rift' | 'arena' | 'world_boss';

export interface ValidatedCombatInput {
  save: GameSaveState;
  mode: CombatMode;
  riftId: string;
  opponentId?: string;
  seed?: number;
}

export function validateCombatRequest(body: unknown): ValidatedCombatInput {
  if (!body || typeof body !== 'object') {
    throw new GameServiceError('INVALID_PAYLOAD', 400, 'Corpo da requisição inválido.');
  }
  const b = body as Record<string, unknown>;
  const safeSave = validateAndMigrateSaveState(b.save);
  if (!safeSave) {
    throw new GameServiceError('INVALID_PAYLOAD', 400, 'Estado da equipe inválido ou incompatível.');
  }

  const rawMode = b.mode;
  const mode: CombatMode =
    rawMode === 'arena' || rawMode === 'world_boss' || rawMode === 'rift' ? rawMode : 'rift';

  const rawRiftId = typeof b.riftId === 'string' ? b.riftId : 'rift_1';
  const rift = getRiftById(rawRiftId);
  if (!rift) {
    throw new GameServiceError('NOT_FOUND', 404, 'Fenda dimensional não encontrada.', {
      riftId: rawRiftId,
    });
  }

  let opponentId: string | undefined;
  if (mode === 'arena') {
    const rawOpp = typeof b.opponentId === 'string' ? b.opponentId : ARENA_OPPONENTS[0].id;
    const found = ARENA_OPPONENTS.find((o) => o.id === rawOpp);
    if (!found) {
      throw new GameServiceError('NOT_FOUND', 404, 'Oponente da Arena não encontrado.', {
        opponentId: rawOpp,
      });
    }
    opponentId = found.id;
  }

  const seed =
    typeof b.seed === 'number' && Number.isFinite(b.seed) && b.seed >= 0
      ? Math.floor(b.seed) % 2_147_483_647
      : undefined;

  return { save: safeSave, mode, riftId: rift.id, opponentId, seed };
}

export interface ValidatedOfflineInput {
  lastClaimAt: number;
  highestRiftId: string;
  clearedRiftIds?: string[];
  trainingLevel: number;
}

export function validateOfflineRequest(body: unknown, serverNow = Date.now()): ValidatedOfflineInput {
  if (!body || typeof body !== 'object') {
    throw new GameServiceError('INVALID_PAYLOAD', 400, 'Corpo da requisição inválido.');
  }
  const b = body as Record<string, unknown>;
  const lastClaimAt =
    typeof b.lastClaimAt === 'number' && Number.isFinite(b.lastClaimAt)
      ? Math.min(serverNow, Math.max(0, Math.floor(b.lastClaimAt)))
      : serverNow;

  const rawRift = typeof b.highestRiftId === 'string' ? b.highestRiftId : 'rift_1';
  const highestRiftId = getRiftById(rawRift)?.id ?? 'rift_1';

  const clearedRiftIds = Array.isArray(b.clearedRiftIds)
    ? b.clearedRiftIds.filter((id): id is string => typeof id === 'string' && Boolean(getRiftById(id)))
    : undefined;

  const trainingLevel =
    typeof b.trainingLevel === 'number' && Number.isFinite(b.trainingLevel)
      ? Math.max(1, Math.min(20, Math.floor(b.trainingLevel)))
      : 1;

  return { lastClaimAt, highestRiftId, clearedRiftIds, trainingLevel };
}

export interface ValidatedRecruitmentInput {
  count: 1 | 10;
  pityCounter: number;
  unlockedIds: string[];
}

export function validateRecruitmentRequest(body: unknown): ValidatedRecruitmentInput {
  if (!body || typeof body !== 'object') {
    throw new GameServiceError('INVALID_PAYLOAD', 400, 'Corpo da requisição inválido.');
  }
  const b = body as Record<string, unknown>;
  if (b.count !== 1 && b.count !== 10) {
    throw new GameServiceError('INVALID_PAYLOAD', 400, 'Quantidade de invocações deve ser 1 ou 10.');
  }
  const pityCounter =
    typeof b.pityCounter === 'number' && Number.isFinite(b.pityCounter)
      ? Math.max(0, Math.min(29, Math.floor(b.pityCounter)))
      : 0;
  const unlockedIds = Array.isArray(b.unlockedIds)
    ? Array.from(new Set(b.unlockedIds.filter((id): id is string => typeof id === 'string')))
    : [];
  return { count: b.count, pityCounter, unlockedIds };
}
