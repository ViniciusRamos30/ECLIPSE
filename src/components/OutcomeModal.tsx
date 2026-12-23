'use client';

import { ShieldAlert, Trophy } from 'lucide-react';
import { formatCompactNumber } from '@/src/game/formulas/stats';
import type { CombatSimulationResult } from '@/src/types/game';

interface OutcomeModalProps {
  mode: 'paused' | 'result';
  result?: CombatSimulationResult | null;
  hasNextRift?: boolean;
  onResume: () => void;
  onRetry: () => void;
  onNextRift?: () => void;
  onReturnTitle: () => void;
}

export function OutcomeModal({
  mode,
  result,
  hasNextRift,
  onResume,
  onRetry,
  onNextRift,
  onReturnTitle,
}: OutcomeModalProps) {
  if (mode === 'paused') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060912]/80">
        <div className="w-full max-w-sm rounded-lg bg-[#0d1323] border border-slate-700/80 p-6 space-y-5 shadow-2xl">
          <div className="text-center space-y-1">
            <h2 className="font-display text-2xl font-semibold text-slate-100">Jogo Pausado</h2>
            <p className="text-xs text-slate-400">Seu progresso é salvo automaticamente.</p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#060912] text-sm font-semibold cursor-pointer"
            >
              Continuar
            </button>
            <button
              type="button"
              onClick={onRetry}
              className="w-full py-2.5 rounded-md bg-[#16203a] hover:bg-[#1f2d52] border border-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
            >
              Reiniciar Batalha
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2.5 rounded-md text-slate-400 hover:text-slate-200 text-sm font-medium cursor-pointer"
            >
              Voltar ao Título
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!result) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060912]/82">
      <div
        className={`w-full max-w-md rounded-lg bg-[#0d1323] border p-6 space-y-5 shadow-2xl ${
          result.victory ? 'border-amber-400/50' : 'border-rose-500/40'
        }`}
      >
        <div className="flex flex-col items-center text-center space-y-2">
          {result.victory ? (
            <Trophy className="w-10 h-10 text-amber-400" />
          ) : (
            <ShieldAlert className="w-10 h-10 text-rose-400" />
          )}
          <h2 className="font-display text-2xl font-semibold text-slate-100">
            {result.victory ? 'Vitória' : 'Derrota'}
          </h2>
          <p className="text-xs text-slate-400">{result.riftName}</p>
        </div>

        {/* Stat tiles */}
        <div className="grid grid-cols-3 gap-2.5 text-center border-y border-slate-800 py-3.5">
          <div>
            <div className="text-[11px] text-slate-400">Dano Total</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-slate-100">
              {formatCompactNumber(result.totalDamageDealt)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Duração</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-slate-100">
              {result.duration.toFixed(1)}s
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Destaque</div>
            <div className="text-xs font-semibold text-amber-300 truncate px-1">
              {result.mvpUnitName}
            </div>
          </div>
        </div>

        {/* Rewards */}
        <div className="space-y-2 text-xs">
          <div className="text-slate-400 font-medium">Recompensas Obtidas</div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-slate-200">
            <span className="text-amber-300">+{formatCompactNumber(result.rewards.gold)} Ouro</span>
            {result.rewards.ether > 0 && (
              <span className="text-violet-300">+{result.rewards.ether} Éter</span>
            )}
            <span className="text-sky-300">+{result.rewards.materials} Materiais</span>
            <span className="text-emerald-300">+{result.rewards.reputation} Reputação</span>
          </div>
          {result.rewards.droppedItem && (
            <p className="text-amber-200 pt-1">
              Equipamento obtido: {result.rewards.droppedItem.name} ({result.rewards.droppedItem.rarity})
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            onClick={onRetry}
            data-start={result.victory && hasNextRift ? undefined : 'true'}
            className="flex-1 py-2.5 rounded-md bg-[#16203a] hover:bg-[#1f2d52] border border-slate-700 text-slate-100 text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            {result.victory ? 'Repetir' : 'Tentar Novamente'}
          </button>

          {result.victory && hasNextRift && onNextRift && (
            <button
              type="button"
              data-start="true"
              onClick={onNextRift}
              className="flex-1 py-2.5 rounded-md bg-[#D4AF37] hover:bg-[#E5C14D] text-[#060912] text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Próxima Fenda
            </button>
          )}

          {result.victory && !hasNextRift && (
            <button
              type="button"
              onClick={onResume}
              className="flex-1 py-2.5 rounded-md bg-[#D4AF37] hover:bg-[#E5C14D] text-[#060912] text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Continuar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
