'use client';

import { useEffect } from 'react';
import { Cloud, Volume2, VolumeX } from 'lucide-react';
import { ASSETS } from '@/src/game/content/data';
import { EclipseLogoSvg } from '@/src/components/ClassEmblem';

interface TitleScreenProps {
  hasExistingSave: boolean;
  muted: boolean;
  cloudDisplayName?: string | null;
  onStart: (mode: 'new' | 'continue') => void;
  onToggleMute: () => void;
  onOpenAuth?: () => void;
}

export function TitleScreen({
  hasExistingSave,
  muted,
  cloudDisplayName,
  onStart,
  onToggleMute,
  onOpenAuth,
}: TitleScreenProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart(hasExistingSave ? 'continue' : 'new');
      } else if (e.key.toLowerCase() === 'm') {
        onToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasExistingSave, onStart, onToggleMute]);

  return (
    <main className="relative w-full min-h-screen overflow-hidden bg-[#060912] flex flex-col justify-between select-none">
      {/* Illustrated Key-Art Backdrop */}
      <img
        src={ASSETS.titleBg}
        alt="Fenda dimensional aberta sobre uma metrópole noturna"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Left negative-space scrim for WCAG AA typography readability */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,9,18,0.92) 0%, rgba(6,9,18,0.72) 42%, rgba(6,9,18,0.18) 76%, rgba(6,9,18,0.45) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-40 pointer-events-none"
        style={{
          background: 'linear-gradient(0deg, rgba(6,9,18,0.92) 0%, rgba(6,9,18,0) 100%)',
        }}
      />

      {/* Minimal top-right utility controls */}
      <div className="relative z-10 flex justify-end items-center gap-2 p-6">
        {onOpenAuth && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAuth();
            }}
            className="h-10 px-3.5 rounded-md flex items-center gap-2 bg-[#0d1323]/80 border border-slate-700/60 text-xs font-medium text-slate-200 hover:border-amber-400/60 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <Cloud className={`w-3.5 h-3.5 ${cloudDisplayName ? 'text-emerald-400' : 'text-amber-300'}`} />
            <span>{cloudDisplayName ? cloudDisplayName : 'Entrar'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="w-10 h-10 rounded-md flex items-center justify-center bg-[#0d1323]/80 border border-slate-700/60 text-slate-200 hover:border-amber-400/60 hover:text-amber-300 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Asymmetric Left Third Lockup + Start Actions */}
      <div className="relative z-10 flex-1 flex items-center px-8 sm:px-14 lg:px-20">
        <div className="max-w-lg w-full space-y-8">
          <EclipseLogoSvg className="w-72 sm:w-96 h-auto" />

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart(hasExistingSave ? 'continue' : 'new');
              }}
              className="px-9 py-3.5 rounded-md bg-[#D4AF37] hover:bg-[#E5C14D] text-[#060912] font-semibold tracking-wider text-sm transition-all active:scale-[0.98] shadow-[0_0_28px_rgba(212,175,55,0.28)] cursor-pointer whitespace-nowrap"
            >
              {hasExistingSave ? 'Continuar Jornada' : 'Começar'}
            </button>

            {hasExistingSave && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart('new');
                }}
                className="px-6 py-3.5 rounded-md bg-[#0e1526]/85 hover:bg-[#17213a] text-slate-200 border border-slate-600/60 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Novo Despertar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Single Flat Control-Hint Line */}
      <footer className="relative z-10 px-8 sm:px-14 lg:px-20 pb-7">
        <p className="text-xs text-slate-400 tracking-wide">
          Enter ou Espaço Iniciar · Esc Pausa · M Som · 1 / 2 / 3 Velocidade de batalha
        </p>
      </footer>
    </main>
  );
}
