import { NextRequest, NextResponse } from 'next/server';
import { newRequestId, toErrorResponse } from '@/src/game/service/errors';
import { runServerOfflineClaim } from '@/src/game/service/gameService';
import { runWithIdempotency, sanitizeIdempotencyKey } from '@/src/game/service/idempotency';
import { validateOfflineRequest } from '@/src/game/validation/schemas';
import { getAuthorityMode } from '@/src/lib/supabase/config';

export async function POST(req: NextRequest) {
  const requestId = newRequestId();
  try {
    const body = (await req.json()) as unknown;
    const input = validateOfflineRequest(body);
    const idempotencyKey = sanitizeIdempotencyKey(req.headers.get('idempotency-key'));
    const authority = getAuthorityMode();

    const result = await runWithIdempotency({
      scope: authority,
      key: idempotencyKey,
      endpoint: '/api/rifts/offline/claim',
      payload: {
        lastClaimAt: input.lastClaimAt,
        highestRiftId: input.highestRiftId,
        clearedRiftIds: input.clearedRiftIds ?? [],
        trainingLevel: input.trainingLevel,
      },
      execute: async () => {
        const out = runServerOfflineClaim(input);
        return { status: 200, body: { ...out, authority, requestId } };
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
