import { NextResponse } from 'next/server';
import {
  getAuthorityMode,
  getEffectiveRulesVersion,
  getSupabaseEnvStatus,
} from '@/src/lib/supabase/config';

export async function GET() {
  const env = getSupabaseEnvStatus();
  return NextResponse.json({
    ok: true,
    rulesVersion: getEffectiveRulesVersion(),
    authority: getAuthorityMode(),
    supabaseConfigured: env.configured,
    serverNow: Date.now(),
  });
}
