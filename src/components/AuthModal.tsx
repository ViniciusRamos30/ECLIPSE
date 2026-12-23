'use client';

import { useState } from 'react';
import { Cloud, CloudOff, Loader2, LogOut, ShieldCheck, X } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/src/lib/supabase/client';
import type { CloudProfile } from '@/src/game/service/cloudRepository';

interface AuthModalProps {
  profile: CloudProfile | null;
  schemaNotReady: boolean;
  syncing: boolean;
  onClose: () => void;
  onSyncSession: (accessToken: string) => Promise<void>;
  onSignedOut: () => void;
}

function mapSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar (ou desative confirmação em Authentication > Providers no Supabase).';
  }
  if (lower.includes('user already registered')) {
    return 'Este e-mail já está cadastrado. Tente entrar na conta.';
  }
  if (lower.includes('password should be at least')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
  }
  return 'Não foi possível concluir a autenticação. Verifique seus dados e tente novamente.';
}

export function AuthModal({
  profile,
  schemaNotReady,
  syncing,
  onClose,
  onSyncSession,
  onSignedOut,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      const client = await getSupabaseBrowserClient();
      if (!client) {
        setError('Serviço de autenticação indisponível neste ambiente. Continue no modo local.');
        return;
      }

      if (mode === 'login') {
        const { data, error: authErr } = await client.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (authErr || !data.session?.access_token) {
          setError(mapSupabaseAuthError(authErr?.message ?? ''));
          return;
        }
        await onSyncSession(data.session.access_token);
        onClose();
      } else {
        const safeName = displayName.replace(/[^a-zA-Z0-9À-ÿ _-]/g, '').trim().slice(0, 24);
        const { data, error: authErr } = await client.auth.signUp({
          email: trimmedEmail,
          password,
          options: safeName ? { data: { display_name: safeName } } : undefined,
        });
        if (authErr) {
          setError(mapSupabaseAuthError(authErr.message));
          return;
        }
        if (data.session?.access_token) {
          await onSyncSession(data.session.access_token);
          onClose();
        } else {
          setInfo('Conta criada! Verifique seu e-mail para confirmar o cadastro e depois entre.');
          setMode('login');
        }
      }
    } catch {
      setError('Falha de conexão com o servidor de autenticação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const client = await getSupabaseBrowserClient();
      if (client) {
        await client.auth.signOut();
      }
      onSignedOut();
      onClose();
    } catch {
      setError('Não foi possível encerrar a sessão agora.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-[#0d1323] border border-[#D4AF37]/35 shadow-[0_0_50px_rgba(6,9,18,0.85)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80 bg-[#090e1c]">
          <div className="flex items-center gap-2.5">
            {profile ? (
              <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <h2 id="auth-modal-title" className="font-display text-base font-semibold tracking-wider text-slate-100">
              {profile ? 'Conta na Nuvem' : 'Sincronizar Progresso'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de conta"
            className="w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {schemaNotReady && (
            <div className="rounded-lg bg-amber-950/50 border border-amber-400/40 p-3 text-xs text-amber-200 leading-relaxed">
              As tabelas do banco ainda não foram inicializadas no Supabase. Execute os arquivos SQL{' '}
              <span className="font-mono">0001</span> a <span className="font-mono">0004</span> em{' '}
              <span className="font-mono">supabase/migrations/</span> no SQL Editor para ativar o save em nuvem.
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-rose-950/55 border border-rose-400/40 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {info && (
            <div className="rounded-lg bg-emerald-950/55 border border-emerald-400/40 p-3 text-xs text-emerald-200">
              {info}
            </div>
          )}

          {profile ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-[#090e1c] border border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-amber-300 truncate">{profile.displayName}</span>
                  <span className="flex items-center gap-1 text-[11px] text-emerald-300 shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Conectado
                  </span>
                </div>
                {profile.email && <p className="text-xs text-slate-400 truncate">{profile.email}</p>}
                <p className="text-[11px] text-slate-500 pt-1">
                  Sessão autenticada via servidor. Combates e recrutamentos são registrados na nuvem quando as tabelas estão ativas.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-md bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Continuar Jogando
                </button>
                <button
                  type="button"
                  disabled={submitting || syncing}
                  onClick={() => void handleSignOut()}
                  className="px-4 py-2.5 rounded-md bg-slate-800 hover:bg-rose-950/80 border border-slate-700 hover:border-rose-500/40 text-slate-200 hover:text-rose-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
                  Sair
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-400 leading-relaxed">
                Entre ou crie uma conta para vincular seu progresso ao Supabase. Você também pode continuar jogando normalmente no modo local.
              </p>

              {/* Mode toggle */}
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#090e1c] p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#D4AF37] text-[#060912]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[#D4AF37] text-[#060912]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Criar Conta
                </button>
              </div>

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                {mode === 'signup' && (
                  <div className="space-y-1">
                    <label htmlFor="auth-display-name" className="text-[11px] text-slate-400">
                      Nome de Comandante (opcional)
                    </label>
                    <input
                      id="auth-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={24}
                      placeholder="Ex.: Kaelen"
                      className="w-full rounded-md bg-[#090e1c] border border-slate-700 focus:border-[#D4AF37] focus:outline-none px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="auth-email" className="text-[11px] text-slate-400">
                    E-mail
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="w-full rounded-md bg-[#090e1c] border border-slate-700 focus:border-[#D4AF37] focus:outline-none px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="auth-password" className="text-[11px] text-slate-400">
                    Senha
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full rounded-md bg-[#090e1c] border border-slate-700 focus:border-[#D4AF37] focus:outline-none px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || syncing}
                  className="w-full mt-1 py-2.5 rounded-md bg-[#D4AF37] hover:bg-[#E5C14D] text-[#060912] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {(submitting || syncing) && <Loader2 className="w-4 h-4 animate-spin" />}
                  {mode === 'login' ? 'Entrar e Sincronizar' : 'Criar Conta na Nuvem'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
