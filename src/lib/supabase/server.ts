import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { GameServiceError } from '@/src/game/service/errors';
import { getSupabaseEnvStatus } from '@/src/lib/supabase/config';

let adminSingleton: SupabaseClient | null = null;

export function createSupabaseAdminClient(): SupabaseClient {
  const status = getSupabaseEnvStatus();
  if (!status.configured) {
    throw new GameServiceError(
      'BACKEND_NOT_CONFIGURED',
      503,
      'Integração com Supabase não está configurada neste ambiente.'
    );
  }
  if (!adminSingleton) {
    adminSingleton = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
      process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }
    );
  }
  return adminSingleton;
}

export function createSupabaseUserClient(accessToken: string): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) {
    throw new GameServiceError(
      'BACKEND_NOT_CONFIGURED',
      503,
      'Credenciais públicas do Supabase não configuradas.'
    );
  }
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

export function extractBearerToken(req: Request): string | null {
  const auth = req.headers.get('authorization');
  if (!auth) return null;
  const [scheme, token] = auth.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token?.trim()) return null;
  return token.trim();
}

export async function verifyBearerUser(req: Request): Promise<{ user: User; token: string }> {
  const token = extractBearerToken(req);
  if (!token) {
    throw new GameServiceError('UNAUTHORIZED', 401, 'Autenticação necessária para esta operação.');
  }
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) {
    throw new GameServiceError('UNAUTHORIZED', 401, 'Sessão inválida ou expirada. Faça login novamente.');
  }
  return { user: data.user, token };
}

export async function tryVerifyBearerUser(req: Request): Promise<{ user: User; token: string } | null> {
  const token = extractBearerToken(req);
  if (!token || !getSupabaseEnvStatus().configured) return null;
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  return { user: data.user, token };
}

export function isSchemaMissingError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    Boolean(err.message && /does not exist|schema cache/i.test(err.message))
  );
}
