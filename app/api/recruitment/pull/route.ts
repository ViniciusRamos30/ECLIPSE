import { NextRequest, NextResponse } from 'next/server';
import { newRequestId, toErrorResponse } from '@/src/game/service/errors';
import { runServerRecruitment } from '@/src/game/service/gameService';
import { runWithIdempotency, sanitizeIdempotencyKey } from '@/src/game/service/idempotency';
import { validateRecruitmentRequest } from '@/src/game/validation/schemas';
import { getAuthorityMode } from '@/src/lib/supabase/config';
import { createSupabaseAdminClient, tryVerifyBearerUser } from '@/src/lib/supabase/server';
import { tryRecordCloudRecruitment } from '@/src/game/service/cloudRepository';

export async function POST(req: NextRequest) {
  const requestId = newRequestId();
  try {
    const body = (await req.json()) as unknown;
    const input = validateRecruitmentRequest(body);
    const idempotencyKey = sanitizeIdempotencyKey(req.headers.get('idempotency-key'));
    const authority = getAuthorityMode();
    const auth = await tryVerifyBearerUser(req);

    const result = await runWithIdempotency({
      scope: auth ? `user:${auth.user.id}` : authority,
      key: idempotencyKey,
      endpoint: '/api/recruitment/pull',
      payload: input,
      execute: async () => {
        const out = runServerRecruitment(input);
        if (auth) {
          const admin = createSupabaseAdminClient();
          await tryRecordCloudRecruitment(
            admin,
            auth.user.id,
            out.pulls,
            out.seed,
            out.nextPityCounter
          );
        }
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
