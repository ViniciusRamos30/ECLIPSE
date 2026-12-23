'use client';

import { Sparkles } from 'lucide-react';
import {
  HUNTERS,
  RARITY_COLORS,
  RECRUIT_RATES,
} from '@/src/game/content/data';
import { HunterPortrait } from '@/src/components/ClassEmblem';
import type { GameSaveState } from '@/src/types/game';
import { RECRUIT_PITY_CONFIG, type RecruitPullResult } from '@/src/game/formulas/recruit';

interface RecruitmentViewProps {
  save: GameSaveState;
  lastPulls: RecruitPullResult[];
  onRecruit: (count: 1 | 10) => void;
  onUnlockByFragments: (hunterId: string) => void;
}

const SINGLE_ETHER_COST = 120;
const TEN_ETHER_COST = 1080;

export function RecruitmentView({
  save,
  lastPulls,
  onRecruit,
  onUnlockByFragments,
}: RecruitmentViewProps) {
  const canSingle = save.resources.tickets >= 1 || save.resources.ether >= SINGLE_ETHER_COST;
  const canTen = save.resources.tickets >= 10 || save.resources.ether >= TEN_ETHER_COST;
  const pityToEpic = 10 - (save.pityCounter % 10);
  const pityToLeg = Math.max(1, 30 - save.pityCounter);

  const lockedWithFragments = HUNTERS.filter((h) => !save.units[h.id]?.unlocked);

  return (
    <div className="space-y-6">
      {/* Banner Header */}
      <section className="rounded-lg bg-[#0d1323] border border-violet-500/30 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="text-xs text-amber-300 font-medium">
            Associação de Caçadores · Recrutamento Oficial
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-100">
            Convocação do Eclipse
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Probabilidades transparentes e garantia progressiva. Duplicatas são convertidas automaticamente em fragmentos de evolução.
          </p>
          <div className="text-xs font-mono tabular-nums text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
            <span>Épico+ garantido em {pityToEpic}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-amber-300">Lendário+ garantido em {pityToLeg}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>Convites: {save.resources.tickets}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={!canSingle}
            onClick={() => onRecruit(1)}
            className="px-5 py-3 rounded-md bg-[#16203a] hover:bg-[#1f2d52] disabled:opacity-45 border border-slate-600/80 text-slate-100 text-sm font-medium flex flex-col items-center cursor-pointer disabled:cursor-not-allowed min-w-[138px]"
          >
            <span>Recrutar 1x</span>
            <span className="text-[11px] font-mono text-amber-300 mt-0.5">
              {save.resources.tickets >= 1 ? '1 Convite' : `${SINGLE_ETHER_COST} Éter`}
            </span>
          </button>

          <button
            type="button"
            disabled={!canTen}
            onClick={() => onRecruit(10)}
            className="px-6 py-3 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-[#060912] text-sm font-semibold flex flex-col items-center cursor-pointer disabled:cursor-not-allowed min-w-[152px]"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Recrutar 10x</span>
            </span>
            <span className="text-[11px] font-mono mt-0.5 opacity-85">
              {save.resources.tickets >= 10 ? '10 Convites' : `${TEN_ETHER_COST} Éter`}
            </span>
          </button>
        </div>
      </section>

      {/* Latest Pull Results */}
      {lastPulls.length > 0 && (
        <section className="rounded-lg bg-[#0d1323] border border-amber-500/25 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-amber-300">
            Resultado da Convocação ({lastPulls.length})
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {lastPulls.map((pull, idx) => {
              const rc = RARITY_COLORS[pull.hunter.rarity];
              return (
                <div
                  key={`${pull.hunter.id}_${idx}`}
                  className="rounded-md p-3 border flex flex-col items-center text-center gap-2 bg-[#080d1a]"
                  style={{ borderColor: rc.border }}
                >
                  <HunterPortrait
                    name={pull.hunter.name}
                    hunterClass={pull.hunter.hunterClass}
                    rarity={pull.hunter.rarity}
                    accentColor={pull.hunter.accentColor}
                    portrait={pull.hunter.portrait}
                    size="md"
                  />
                  <div className="min-w-0 w-full">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {pull.hunter.name}
                    </div>
                    <div className="text-[11px]" style={{ color: rc.text }}>
                      {pull.hunter.rarity} · {pull.hunter.baseRank}
                    </div>
                    <div className="text-[10px] font-mono mt-1 text-slate-400">
                      {pull.isDuplicate
                        ? `Duplicata · +${pull.fragmentsGained} frag.`
                        : 'Novo Despertar'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Split: Transparent Odds Table + Fragment Guaranteed Path */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-lg bg-[#0d1323] border border-slate-800/80 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-200">
            Tabela de Probabilidades
          </h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-slate-800">
                <th className="text-left py-2 font-medium">Raridade</th>
                <th className="text-right py-2 font-medium">Chance</th>
                <th className="text-right py-2 font-medium">Frag. Duplicata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {RECRUIT_RATES.map((row) => (
                <tr key={row.rarity}>
                  <td className="py-2.5 font-medium" style={{ color: RARITY_COLORS[row.rarity].text }}>
                    {row.rarity}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-slate-200">
                    {row.rate.toFixed(1)}%
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-slate-400">
                    +{row.fragmentsDup}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pt-2 border-t border-slate-800/70 text-[11px] text-slate-400 space-y-1">
            <div>
              <span className="text-violet-300 font-medium">10º pull:</span>{' '}
              Mítico {RECRUIT_PITY_CONFIG.softPityRates.Mítico}% · Lendário {RECRUIT_PITY_CONFIG.softPityRates.Lendário}% · Épico {RECRUIT_PITY_CONFIG.softPityRates.Épico}%
            </div>
            <div>
              <span className="text-amber-300 font-medium">30º pull (reset):</span>{' '}
              Mítico {RECRUIT_PITY_CONFIG.hardPityRates.Mítico}% · Lendário {RECRUIT_PITY_CONFIG.hardPityRates.Lendário}%
            </div>
            <div>
              Duplicatas concedem +{Math.round(RECRUIT_PITY_CONFIG.sharedFragmentBonusRatio * 100)}% em fragmentos globais.
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-lg bg-[#0d1323] border border-slate-800/80 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-200">
            Recrutamento Garantido por Fragmentos
          </h3>
          {lockedWithFragments.length === 0 ? (
            <p className="text-xs text-emerald-400 py-4">
              Todos os caçadores do catálogo inicial já foram recrutados!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[280px] overflow-y-auto pr-1">
              {lockedWithFragments.map((h) => {
                const frag = save.units[h.id]?.fragments ?? 0;
                const rc = RARITY_COLORS[h.rarity];
                return (
                  <div
                    key={h.id}
                    className="p-3 rounded-md bg-[#080d1a] border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {h.name}
                      </div>
                      <div className="text-[11px]" style={{ color: rc.text }}>
                        {h.rarity} · {h.hunterClass}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                        {frag}/30 fragmentos
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={frag < 30}
                      onClick={() => onUnlockByFragments(h.id)}
                      className="px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                    >
                      Recrutar
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Recruitment History */}
      {save.recruitHistory.length > 0 && (
        <section className="rounded-lg bg-[#0d1323] border border-slate-800/80 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-200">
            Histórico Recente ({save.recruitHistory.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[200px] overflow-y-auto pr-1 text-xs">
            {save.recruitHistory.slice(0, 18).map((entry) => (
              <div
                key={entry.id}
                className="px-3 py-2 rounded bg-[#080d1a] border border-slate-800/80 flex items-center justify-between gap-2"
              >
                <span className="text-slate-100 truncate">{entry.name}</span>
                <span className="font-mono text-[11px] shrink-0" style={{ color: RARITY_COLORS[entry.rarity].text }}>
                  {entry.rarity}
                  {entry.isDuplicate ? ` +${entry.fragmentsGained}f` : ''}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
