'use client';

import { useState } from 'react';
import { ArrowUpCircle, Shield, Sparkles, UserCheck } from 'lucide-react';
import {
  ASSETS,
  CLASSES,
  HUNTERS,
  RARITY_COLORS,
  getHunterById,
  getSkillsForClass,
} from '@/src/game/content/data';
import {
  MAX_AWAKENING,
  MAX_HUNTER_LEVEL,
  MAX_SKILL_LEVEL,
  computePowerFromStats,
  computeUnitStats,
  formatCompactNumber,
  getAscensionCost,
  getAwakeningCost,
  getLevelUpCost,
  getNextRank,
  getSkillUpgradeCost,
} from '@/src/game/formulas/stats';
import { ClassIcon, HunterPortrait } from '@/src/components/ClassEmblem';
import type {
  AIPriority,
  GameSaveState,
  HunterClass,
} from '@/src/types/game';

interface SquadViewProps {
  save: GameSaveState;
  onAssignUnit: (slotIndex: number, unitId: string) => void;
  onChangeAiPriority: (unitId: string, priority: AIPriority) => void;
  onLevelUp: (unitId: string) => void;
  onAscend: (unitId: string) => void;
  onAwaken: (unitId: string) => void;
  onSkillUpgrade: (unitId: string) => void;
  onSwitchProtagonistClass: (cls: HunterClass) => void;
  onUnlockByFragments: (hunterId: string) => void;
}

const AI_OPTIONS: { id: AIPriority; label: string }[] = [
  { id: 'supreme_ready', label: 'Suprema ao carregar' },
  { id: 'heal_low', label: 'Curar aliados < 75% HP' },
  { id: 'protect_ally', label: 'Focar alvo mais ferido' },
  { id: 'aoe_cluster', label: 'Área contra vários' },
  { id: 'focus_threat', label: 'Priorizar maior ameaça' },
];

export function SquadView({
  save,
  onAssignUnit,
  onChangeAiPriority,
  onLevelUp,
  onAscend,
  onAwaken,
  onSkillUpgrade,
  onSwitchProtagonistClass,
  onUnlockByFragments,
}: SquadViewProps) {
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('protagonist');
  const [classFilter, setClassFilter] = useState<'Todas' | HunterClass>('Todas');

  const getUnitDisplay = (uid: string) => {
    if (uid === 'protagonist') {
      return {
        id: 'protagonist',
        name: save.protagonist.name,
        title: `Comandante · ${save.protagonist.primaryClass}`,
        hunterClass: save.protagonist.primaryClass,
        rarity: 'Lendário' as const,
        portrait: ASSETS.portraitVanguard,
        accentColor: '#D4AF37',
        lore: 'Indivíduo desperto e comandante da organização de caçadores.',
      };
    }
    const h = getHunterById(uid)!;
    return {
      id: h.id,
      name: h.name,
      title: h.title,
      hunterClass: h.hunterClass,
      rarity: h.rarity,
      portrait: h.portrait,
      accentColor: h.accentColor,
      lore: h.lore,
    };
  };

  const selectedProg = save.units[selectedUnitId];
  const selectedMeta = getUnitDisplay(selectedUnitId);
  const selectedStats = selectedProg
    ? computeUnitStats(
        selectedProg,
        save.inventory,
        save.protagonist.primaryClass,
        save.organization.facilities.forja
      )
    : null;
  const selectedPower = selectedStats && selectedProg ? computePowerFromStats(selectedStats, selectedProg.skillLevel) : 0;
  const lvlCost = selectedProg ? getLevelUpCost(selectedProg.level) : { gold: 0, xp: 0 };
  const ascCost = selectedProg ? getAscensionCost(selectedProg.ascension) : { ether: 0, fragments: 0, gold: 0 };
  const awkCost = selectedProg ? getAwakeningCost(selectedProg.awakening) : { ether: 0, fragments: 0, gold: 0 };
  const skillCost = selectedProg ? getSkillUpgradeCost(selectedProg.skillLevel).gold : 120;
  const nextRank = selectedProg ? getNextRank(selectedProg.rank) : null;
  const skills = getSkillsForClass(selectedMeta.hunterClass);

  const roster = ['protagonist', ...HUNTERS.map((h) => h.id)].filter((uid) => {
    if (classFilter === 'Todas') return true;
    return getUnitDisplay(uid).hunterClass === classFilter;
  });

  const frontSlots = save.formation.filter((s) => s.line === 'front');
  const backSlots = save.formation.filter((s) => s.line === 'back');

  return (
    <div className="space-y-6">
      {/* Formation Board */}
      <section className="rounded-lg bg-[#0d1323] border border-slate-800/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-100">
              Formação de Equipe (5 Unidades)
            </h2>
            <p className="text-xs text-slate-400">
              Selecione uma posição e escolha um caçador abaixo para reorganizar linha de frente e retaguarda.
            </p>
          </div>
          <span className="text-xs text-amber-300">
            Slot selecionado: #{selectedSlot + 1} ({save.formation[selectedSlot]?.line === 'front' ? 'Linha de Frente' : 'Retaguarda'})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Front Line */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>Linha de Frente (Proteção e Engajamento)</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {frontSlots.map((slot) => {
                const meta = slot.unitId ? getUnitDisplay(slot.unitId) : null;
                const prog = slot.unitId ? save.units[slot.unitId] : null;
                const isActive = selectedSlot === slot.slotIndex;
                return (
                  <button
                    key={slot.slotIndex}
                    type="button"
                    onClick={() => {
                      setSelectedSlot(slot.slotIndex);
                      if (slot.unitId) setSelectedUnitId(slot.unitId);
                    }}
                    className={`p-3 rounded-md border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-violet-950/45 border-amber-400/80'
                        : 'bg-[#080d1a] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {meta && prog ? (
                      <>
                        <HunterPortrait
                          name={meta.name}
                          hunterClass={meta.hunterClass}
                          rarity={meta.rarity}
                          accentColor={meta.accentColor}
                          portrait={meta.portrait}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-100 truncate">{meta.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                            Nv. {prog.level} · Rank {prog.rank}
                          </div>
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-slate-500">Slot vazio</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Back Line */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              <span>Linha Traseira (Alcance e Suporte)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {backSlots.map((slot) => {
                const meta = slot.unitId ? getUnitDisplay(slot.unitId) : null;
                const prog = slot.unitId ? save.units[slot.unitId] : null;
                const isActive = selectedSlot === slot.slotIndex;
                return (
                  <button
                    key={slot.slotIndex}
                    type="button"
                    onClick={() => {
                      setSelectedSlot(slot.slotIndex);
                      if (slot.unitId) setSelectedUnitId(slot.unitId);
                    }}
                    className={`p-2.5 rounded-md border text-left flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-violet-950/45 border-amber-400/80'
                        : 'bg-[#080d1a] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {meta && prog ? (
                      <>
                        <HunterPortrait
                          name={meta.name}
                          hunterClass={meta.hunterClass}
                          rarity={meta.rarity}
                          accentColor={meta.accentColor}
                          portrait={meta.portrait}
                          size="sm"
                        />
                        <div className="text-xs font-medium text-slate-100 truncate max-w-full">
                          {meta.name.split(' ')[0]}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                          Nv.{prog.level} · {prog.rank}
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-slate-500">Vazio</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Roster List + Unit Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Roster */}
        <div className="lg:col-span-7 rounded-lg bg-[#0d1323] border border-slate-800/80 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-200">
              Caçadores ({Object.values(save.units).filter((u) => u.unlocked).length}/{HUNTERS.length + 1})
            </h3>
            <div className="flex flex-wrap gap-1">
              {(['Todas', ...CLASSES.map((c) => c.id)] as const).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassFilter(cls)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    classFilter === cls
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-slate-200 bg-[#080d1a]'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
            {roster.map((uid) => {
              const meta = getUnitDisplay(uid);
              const prog = save.units[uid];
              const rc = RARITY_COLORS[meta.rarity];
              const inFormation = save.formation.some((s) => s.unitId === uid);
              const isSelected = selectedUnitId === uid;
              return (
                <button
                  key={uid}
                  type="button"
                  onClick={() => setSelectedUnitId(uid)}
                  className={`p-3 rounded-md border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#151e38] border-amber-400/70'
                      : 'bg-[#080d1a] border-slate-800/90 hover:border-slate-600'
                  } ${!prog.unlocked ? 'opacity-70' : ''}`}
                >
                  <HunterPortrait
                    name={meta.name}
                    hunterClass={meta.hunterClass}
                    rarity={meta.rarity}
                    accentColor={meta.accentColor}
                    portrait={meta.portrait}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-100 truncate">
                        {meta.name}
                      </span>
                      <span className="font-mono text-xs font-semibold text-amber-300 shrink-0">
                        {prog.rank}
                      </span>
                    </div>
                    <div className="text-[11px] flex items-center gap-1.5 mt-0.5 text-slate-400">
                      <span style={{ color: rc.text }}>{meta.rarity}</span>
                      <span aria-hidden="true">·</span>
                      <span>{meta.hunterClass}</span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums mt-1 flex items-center justify-between">
                      <span className="text-slate-300">
                        {prog.unlocked ? `Nv. ${prog.level}` : `${prog.fragments}/30 frag.`}
                      </span>
                      {inFormation && <span className="text-emerald-400">Em equipe</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Unit Detail & Evolution */}
        {selectedProg && selectedStats && (
          <div className="lg:col-span-5 rounded-lg bg-[#0d1323] border border-slate-800/80 p-5 space-y-5">
            <div className="flex items-start gap-4">
              <HunterPortrait
                name={selectedMeta.name}
                hunterClass={selectedMeta.hunterClass}
                rarity={selectedMeta.rarity}
                accentColor={selectedMeta.accentColor}
                portrait={selectedMeta.portrait}
                size="lg"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-xs flex items-center gap-1.5 text-slate-400">
                  <ClassIcon hunterClass={selectedMeta.hunterClass} className="w-3.5 h-3.5 text-amber-300" />
                  <span>{selectedMeta.hunterClass}</span>
                  <span aria-hidden="true">·</span>
                  <span>Rank {selectedProg.rank}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-100 leading-tight">
                  {selectedMeta.name}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{selectedMeta.lore}</p>
                <div className="pt-1 font-mono tabular-nums text-xs text-amber-300 font-semibold">
                  Poder: {formatCompactNumber(selectedPower)}
                  {selectedProg.ascension > 0 && ` · Ascensão +${selectedProg.ascension}`}
                  {selectedProg.awakening > 0 && ` · Despertar ★${selectedProg.awakening}`}
                </div>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-2 text-xs border-y border-slate-800/80 py-3">
              <div><span className="text-slate-400 block">Vida</span><span className="font-mono tabular-nums text-slate-100 font-semibold">{selectedStats.hp}</span></div>
              <div><span className="text-slate-400 block">Ataque</span><span className="font-mono tabular-nums text-slate-100 font-semibold">{selectedStats.atk}</span></div>
              <div><span className="text-slate-400 block">Defesa</span><span className="font-mono tabular-nums text-slate-100 font-semibold">{selectedStats.def}</span></div>
              <div><span className="text-slate-400 block">Velocidade</span><span className="font-mono tabular-nums text-slate-100 font-semibold">{selectedStats.spd}</span></div>
              <div><span className="text-slate-400 block">Crítico</span><span className="font-mono tabular-nums text-slate-100 font-semibold">{selectedStats.crit}%</span></div>
              <div><span className="text-slate-400 block">Éter</span><span className="font-mono tabular-nums text-slate-100 font-semibold">{selectedStats.ether}</span></div>
            </div>

            {selectedProg.unlocked ? (
              <>
                {/* Assign & Evolution Actions */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onAssignUnit(selectedSlot, selectedUnitId)}
                    className="w-full px-3 py-2 rounded-md bg-[#16203a] hover:bg-[#1f2d52] border border-slate-700 text-xs font-medium text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-amber-300" />
                    <span>Colocar no Slot #{selectedSlot + 1}</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={selectedProg.level >= MAX_HUNTER_LEVEL || save.resources.gold < lvlCost.gold}
                      onClick={() => onLevelUp(selectedUnitId)}
                      className="px-3 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-[#060912] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      <span>
                        {selectedProg.level >= MAX_HUNTER_LEVEL ? 'Nv. Máx' : `Nv. +1 (${lvlCost.gold})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        selectedProg.awakening >= MAX_AWAKENING ||
                        save.resources.ether < awkCost.ether ||
                        save.resources.gold < awkCost.gold ||
                        save.resources.fragments + selectedProg.fragments < awkCost.fragments
                      }
                      onClick={() => onAwaken(selectedUnitId)}
                      className="px-3 py-2 rounded-md bg-fuchsia-600/85 hover:bg-fuchsia-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-medium cursor-pointer disabled:cursor-not-allowed"
                    >
                      {selectedProg.awakening >= MAX_AWAKENING
                        ? 'Despertar (Máx)'
                        : `Despertar ★${selectedProg.awakening + 1} · ${awkCost.ether} Éter`}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={
                        !nextRank ||
                        save.resources.ether < ascCost.ether ||
                        save.resources.gold < ascCost.gold ||
                        save.resources.fragments + selectedProg.fragments < ascCost.fragments
                      }
                      onClick={() => onAscend(selectedUnitId)}
                      className="px-3 py-2 rounded-md bg-violet-600/90 hover:bg-violet-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-medium cursor-pointer disabled:cursor-not-allowed"
                    >
                      Ascender {nextRank ? `→ ${nextRank}` : '(Máx)'} · {ascCost.ether} Éter
                    </button>

                    <button
                      type="button"
                      disabled={selectedProg.skillLevel >= MAX_SKILL_LEVEL || save.resources.gold < skillCost}
                      onClick={() => onSkillUpgrade(selectedUnitId)}
                      className="px-3 py-2 rounded-md bg-[#16203a] hover:bg-[#1f2d52] disabled:bg-slate-800 disabled:text-slate-500 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Habilidade Nv.{selectedProg.skillLevel}→+1 ({skillCost})
                    </button>
                  </div>

                  <div className="text-[11px] font-mono tabular-nums text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span>Frag. da unidade: {selectedProg.fragments} · Globais: {save.resources.fragments}</span>
                    <span>XP Acumulado: {formatCompactNumber(save.resources.xpPool ?? 0)}</span>
                  </div>
                </div>

                {/* Combat AI Priority Selector */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="ai-priority"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Prioridade de Combate (IA)
                  </label>
                  <select
                    id="ai-priority"
                    value={selectedProg.aiPriority}
                    onChange={(e) =>
                      onChangeAiPriority(selectedUnitId, e.target.value as AIPriority)
                    }
                    className="w-full px-3 py-2 rounded-md bg-[#080d1a] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                  >
                    {AI_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Protagonist Hybrid Class Specialization */}
                {selectedUnitId === 'protagonist' && (
                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="text-xs font-medium text-amber-300">
                      Especializações do Protagonista (120 Éter para desbloquear)
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {CLASSES.map((c) => {
                        const unlockedCls = save.protagonist.unlockedClasses.includes(c.id);
                        const activeCls = save.protagonist.primaryClass === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onSwitchProtagonistClass(c.id)}
                            className={`px-2 py-1.5 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                              activeCls
                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                : unlockedCls
                                ? 'bg-[#080d1a] border-slate-700 text-slate-200 hover:border-slate-500'
                                : 'bg-[#080d1a] border-slate-800 text-slate-400 hover:border-violet-400'
                            }`}
                          >
                            {c.id}{unlockedCls ? '' : ' *'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Skills summary (includes active passive) */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                  <div className="text-xs font-medium text-slate-300">Habilidades da Classe</div>
                  <div className="space-y-1.5">
                    {skills.slice(0, 5).map((sk) => (
                      <div key={sk.id} className="text-xs flex items-baseline justify-between gap-2">
                        <span
                          className={
                            sk.kind === 'supreme'
                              ? 'text-amber-300 font-medium shrink-0'
                              : sk.kind === 'passive'
                              ? 'text-emerald-300 font-medium shrink-0'
                              : 'text-slate-200 shrink-0'
                          }
                        >
                          {sk.name}
                          {sk.kind === 'passive' ? ' (Passiva)' : ''}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate">{sk.description}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3 pt-2">
                <p className="text-xs text-slate-400">
                  Fragmentos obtidos: <span className="font-mono text-amber-300">{selectedProg.fragments}/30</span>
                </p>
                <button
                  type="button"
                  disabled={selectedProg.fragments < 30}
                  onClick={() => onUnlockByFragments(selectedUnitId)}
                  className="w-full py-2.5 rounded-md bg-violet-600 hover:bg-violet-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                >
                  Recrutar por Fragmentos (30)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
