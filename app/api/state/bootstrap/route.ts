import { NextResponse } from 'next/server';
import { newRequestId, toErrorResponse } from '@/src/game/service/errors';
import { loadCloudBootstrap } from '@/src/game/service/cloudRepository';
import { createSupabaseAdminClient, verifyBearerUser } from '@/src/lib/supabase/server';

export async function GET(req: Request) {
  const requestId = newRequestId();
  try {
    const { user } = await verifyBearerUser(req);
    const admin = createSupabaseAdminClient();
    const result = await loadCloudBootstrap(admin, user);
    return NextResponse.json(
      { ...result, requestId },
      { headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId } }
    );
  } catch (err) {
    return toErrorResponse(err, requestId);
  }
}
