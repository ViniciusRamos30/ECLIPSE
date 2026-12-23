'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface BrowserAuthConfig {
  configured: boolean;
  url: string | null;
  anonKey: string | null;
  rulesVersion: string;
}

let browserClient: SupabaseClient | null = null;
let cachedConfig: BrowserAuthConfig | null = null;

export async function fetchBrowserAuthConfig(): Promise<BrowserAuthConfig> {
  if (cachedConfig) return cachedConfig;
  const res = await fetch('/api/auth/config', { cache: 'no-store' });
  if (!res.ok) {
    return { configured: false, url: null, anonKey: null, rulesVersion: '1.1.0' };
  }
  const data = (await res.json()) as BrowserAuthConfig;
  cachedConfig = data;
  return data;
}

export async function getSupabaseBrowserClient(): Promise<SupabaseClient | null> {
  if (browserClient) return browserClient;
  const config = await fetchBrowserAuthConfig();
  if (!config.configured || !config.url || !config.anonKey) {
    return null;
  }
  browserClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return browserClient;
}
