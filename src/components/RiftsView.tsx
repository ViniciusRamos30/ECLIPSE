'use client';

import { useState } from 'react';
import { Clock, Lock, Skull, Zap } from 'lucide-react';
import { REGIONS, RIFTS, getRegionById } from '@/src/game/content/data';
import { formatCompactNumber, formatDurationPt } from '@/src/game/formulas/stats';
import type { GameSaveState, RiftCategory } from '@/src/types/game';

interface RiftsViewProps {
  save: GameSaveState;
  squadPower: number;
  offlinePendingSeconds: number;
  claimingOffline: boolean;
  onEnterRift: (riftId: string) => void;
  onClaimOffline: () => void;
}

const CATEGORIES: ('Todas' | RiftCategory)[] = [
  'Todas',
  'Comum',
  'Elite',
  'Especial',
  'Abissal',
  'Mundial',
];

export function RiftsView({
  save,
  squadPower,
  offlinePendingSeconds,
  claimingOffline,
  onEnterRift,
  onClaimOffline,
}: RiftsViewProps) {
  const [filterCat, setFilterCat] = useState<'Todas' | RiftCategory>('Todas');

  const filtered = RIFTS.filter((r) => filterCat === 'Todas' || r.category === filterCat);

  const isUnlocked = (unlockAfterId?: string) => {
    if (!unlockAfterId) return true;
    return save.clearedRiftIds.includes(unlockAfterId);
  };

  return (
    <div className="space-y-6">
      {/* Offline Progress Claim Banner */}
      <div className="rounded-lg bg-[#0d1323] border border-amber-500/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-300 text-sm font-semibold">
            <Clock className="w-4 h-4 shrink-0" />
            <span>Progresso Offline da Organização</span>
          </div>
          <p className="text-xs text-slate-400">
            Tempo acumulado:{' '}
            <span className="font-mono tabular-nums text-slate-200">
              {formatDurationPt(Math.min(offlinePendingSeconds, 8 * 3600))}
            </span>
            {' · '}Limite máximo de armazenamento: 8h (validado no servidor)
          </p>
        </div>

        <button
          type="button"
          disabled={claimingOffline || offlinePendingSeconds < 30}
          onClick={onClaimOffline}
          className="px-5 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-[#060912] text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          {claimingOffline ? 'Calculando...' : 'Resgatar Recompensas'}
        </button>
      </div>

      {/* Category Filter Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-100">
            Mapa de Fendas
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {save.clearedRiftIds.length}/{RIFTS.length} Fendas conquistadas · {REGIONS.length} regiões ativas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-[#0a0f1d] border border-slate-800/80">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filterCat === cat
                  ? 'bg-violet-600/80 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Rift Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((rift) => {
          const region = getRegionById(rift.regionId);
          const unlocked = isUnlocked(rift.unlockAfterRiftId);
          const cleared = save.clearedRiftIds.includes(rift.id);
          const active = save.activeRiftId === rift.id;
          const canAffordEnergy = save.energy.current >= rift.energyCost;
          const recommendedStrong = squadPower >= rift.recommendedPower * 0.82;

          return (
            <div
              key={rift.id}
              className={`rounded-lg border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                active
                  ? 'bg-[#121a30] border-amber-400/60'
                  : unlocked
                  ? 'bg-[#0d1323] border-slate-800/90 hover:border-violet-500/45'
                  : 'bg-[#090d18] border-slate-800/50 opacity-70'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <span>{region?.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className={rift.category === 'Mundial' ? 'text-pink-300' : rift.category === 'Abissal' ? 'text-violet-300' : rift.category === 'Elite' ? 'text-amber-300' : 'text-slate-300'}>
                        {rift.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Rank {rift.recommendedRank}</span>
                      {cleared && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400">Concluída</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-100 mt-1 flex items-center gap-2">
                      {rift.bossId && <Skull className="w-4 h-4 text-amber-400 shrink-0" />}
                      <span>{rift.name}</span>
                    </h3>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-slate-400">Poder Rec.</div>
                    <div
                      className={`font-mono tabular-nums text-sm font-semibold ${
                        recommendedStrong ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {formatCompactNumber(rift.recommendedPower)}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{rift.waves.length} ondas</span>
                  <span aria-hidden="true">·</span>
                  <span>{rift.modifiers.join(', ')}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
                <div className="text-xs font-mono tabular-nums text-slate-300 flex items-center gap-2.5 flex-wrap">
                  <span className="text-amber-300">{formatCompactNumber(rift.rewards.gold)} Ouro</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-violet-300">{rift.rewards.ether} Éter</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-sky-300">{rift.rewards.materials} Mat.</span>
                </div>

                <button
                  type="button"
                  disabled={!unlocked || !canAffordEnergy}
                  onClick={() => onEnterRift(rift.id)}
                  className={`px-4 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                    !unlocked
                      ? 'bg-slate-800 text-slate-500'
                      : !canAffordEnergy
                      ? 'bg-slate-800 text-rose-300'
                      : active
                      ? 'bg-amber-500 hover:bg-amber-400 text-[#060912]'
                      : 'bg-violet-600 hover:bg-violet-500 text-white'
                  }`}
                >
                  {!unlocked ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Bloqueada</span>
                    </>
                  ) : (
                    <>
                      {rift.energyCost > 0 && <Zap className="w-3.5 h-3.5" />}
                      <span>
                        {rift.energyCost > 0 ? `Entrar (${rift.energyCost})` : active ? 'Batalhar Novamente' : 'Entrar na Fenda'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
