import { NextRequest, NextResponse } from 'next/server';
import { newRequestId, toErrorResponse } from '@/src/game/service/errors';
import { runServerCombatSimulation } from '@/src/game/service/gameService';
import { runWithIdempotency, sanitizeIdempotencyKey } from '@/src/game/service/idempotency';
import { validateCombatRequest } from '@/src/game/validation/schemas';
import { getAuthorityMode } from '@/src/lib/supabase/config';

export async function POST(req: NextRequest) {
  const requestId = newRequestId();
  try {
    const body = (await req.json()) as unknown;
    const input = validateCombatRequest(body);
    const idempotencyKey = sanitizeIdempotencyKey(req.headers.get('idempotency-key'));
    const authority = getAuthorityMode();

    const result = await runWithIdempotency({
      scope: authority,
      key: idempotencyKey,
      endpoint: '/api/combat/simulate',
      payload: {
        mode: input.mode,
        riftId: input.riftId,
        opponentId: input.opponentId,
        seed: input.seed ?? null,
      },
      execute: async () => {
        const out = runServerCombatSimulation(input);
        return { status: 200, body: out.simulation };
      },
    });

    return NextResponse.json(result.body, {
      status: result.status,
      headers: {
        'X-Request-Id': requestId,
        'X-Idempotency-Replayed': result.replayed ? '1' : '0',
      },
    });
  } catch (err) {
    return toErrorResponse(err, requestId);
  }
}
