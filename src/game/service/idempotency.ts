import { createHash } from 'node:crypto';
import { GameServiceError } from '@/src/game/service/errors';

interface IdempotencyEntry {
  requestHash: string;
  status: 'processing' | 'completed' | 'failed';
  httpStatus?: number;
  responseBody?: unknown;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ENTRIES = 2000;
const store = new Map<string, IdempotencyEntry>();

export function hashRequestBody(payload: unknown): string {
  return createHash('sha256').update(JSON.stringify(payload ?? {})).digest('hex');
}

function pruneExpired(now: number) {
  if (store.size < MAX_ENTRIES) return;
  for (const [k, v] of store.entries()) {
    if (v.expiresAt <= now) store.delete(k);
  }
}

export function sanitizeIdempotencyKey(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.length < 8 || trimmed.length > 128) return null;
  if (!/^[a-zA-Z0-9._:-]+$/.test(trimmed)) return null;
  return trimmed;
}

export async function runWithIdempotency<T>(params: {
  scope: string;
  key: string | null;
  endpoint: string;
  payload: unknown;
  ttlMs?: number;
  execute: () => Promise<{ status: number; body: T }>;
}): Promise<{ status: number; body: T; replayed: boolean }> {
  const { scope, key, endpoint, payload, execute } = params;
  if (!key) {
    const out = await execute();
    return { ...out, replayed: false };
  }

  const now = Date.now();
  pruneExpired(now);

  const compositeKey = `${scope}:${endpoint}:${key}`;
  const requestHash = hashRequestBody(payload);
  const existing = store.get(compositeKey);

  if (existing && existing.expiresAt > now) {
    if (existing.requestHash !== requestHash) {
      throw new GameServiceError(
        'IDEMPOTENCY_PAYLOAD_MISMATCH',
        422,
        'Chave de idempotência já utilizada com dados diferentes.'
      );
    }
    if (existing.status === 'processing') {
      throw new GameServiceError(
        'IDEMPOTENCY_CONFLICT',
        409,
        'Operação já está em processamento.'
      );
    }
    if (existing.status === 'completed' && existing.responseBody !== undefined) {
      return {
        status: existing.httpStatus ?? 200,
        body: existing.responseBody as T,
        replayed: true,
      };
    }
  }

  const expiresAt = now + (params.ttlMs ?? DEFAULT_TTL_MS);
  store.set(compositeKey, { requestHash, status: 'processing', expiresAt });

  try {
    const out = await execute();
    store.set(compositeKey, {
      requestHash,
      status: 'completed',
      httpStatus: out.status,
      responseBody: out.body,
      expiresAt,
    });
    return { ...out, replayed: false };
  } catch (err) {
    store.set(compositeKey, { requestHash, status: 'failed', expiresAt: now + 15_000 });
    throw err;
  }
}

export function clearIdempotencyStore() {
  store.clear();
}
