import { RULES_VERSION } from '@/src/game/formulas/stats';

export interface SupabaseEnvStatus {
  configured: boolean;
  hasPublicUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
}

export interface PublicSupabaseConfig {
  configured: boolean;
  url: string | null;
  anonKey: string | null;
  rulesVersion: string;
}

export function getEffectiveRulesVersion(): string {
  return process.env.ECLIPSE_RULES_VERSION?.trim() || RULES_VERSION;
}

export function getSupabaseEnvStatus(): SupabaseEnvStatus {
  const hasPublicUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim());
  const hasAnonKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim());
  const hasServiceRoleKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  return {
    configured: hasPublicUrl && hasAnonKey && hasServiceRoleKey,
    hasPublicUrl,
    hasAnonKey,
    hasServiceRoleKey,
  };
}

export function getPublicSupabaseConfig(): PublicSupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || null;
  return {
    configured: Boolean(url && anonKey),
    url,
    anonKey,
    rulesVersion: getEffectiveRulesVersion(),
  };
}

export function getAuthorityMode(): 'supabase' | 'local_preview' {
  return getSupabaseEnvStatus().configured ? 'supabase' : 'local_preview';
}
