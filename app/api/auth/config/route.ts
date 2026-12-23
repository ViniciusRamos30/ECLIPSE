import { NextResponse } from 'next/server';
import { getPublicSupabaseConfig } from '@/src/lib/supabase/config';

export async function GET() {
  // Strictly public configuration only — NEVER expose SUPABASE_SERVICE_ROLE_KEY.
  return NextResponse.json(getPublicSupabaseConfig(), {
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}
