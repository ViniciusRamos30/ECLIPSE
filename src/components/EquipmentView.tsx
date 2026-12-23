'use client';

import { useState } from 'react';
import { Hammer, ShieldCheck } from 'lucide-react';
import {
  HUNTERS,
  RARITY_COLORS,
  getEquipmentById,
  getHunterById,
} from '@/src/game/content/data';
import {
  MAX_EQUIPMENT_LEVEL,
  computeEquipmentStats,
  getEnhanceCost,
} from '@/src/game/formulas/stats';
import type { EquipmentSlot, GameSaveState } from '@/src/types/game';

interface EquipmentViewProps {
  save: GameSaveState;
  onEquipItem: (unitId: string, itemUid: string) => void;
  onEnhanceItem: (itemUid: string) => void;
}

const SLOTS: EquipmentSlot[] = [
  'Arma',
  'Capacete',
  'Armadura',
  'Luvas',
  'Botas',
  'Acessório',
];

export function EquipmentView({
  save,
  onEquipItem,
  onEnhanceItem,
}: EquipmentViewProps) {
  const unlockedUnits = ['protagonist', ...HUNTERS.map((h) => h.id)].filter(
    (uid) => save.units[uid]?.unlocked
  );

  const [selectedUnitId, setSelectedUnitId] = useState<string>('protagonist');
  const [slotFilter, setSlotFilter] = useState<'Todos' | EquipmentSlot>('Todos');

  const unitProg = save.units[selectedUnitId];
  const getUnitName = (uid: string) =>
    uid === 'protagonist' ? save.protagonist.name : getHunterById(uid)?.name ?? uid;

  const filteredItems = save.inventory.filter((item) => {
    const def = getEquipmentById(item.defId);
    if (!def) return false;
    return slotFilter === 'Todos' || def.slot === slotFilter;
  });

  const formatStats = (stats: Partial<Record<string, number>>) =>
    Object.entries(stats)
      .filter(([, v]) => typeof v === 'number' && v > 0)
      .map(([k, v]) => {
        const label =
          k === 'hp' ? 'HP' : k === 'atk' ? 'ATQ' : k === 'def' ? 'DEF' : k === 'spd' ? 'VEL' : k === 'crit' ? 'CRIT' : 'ÉTER';
        return `${label} +${v}${k === 'crit' ? '%' : ''}`;
      })
      .join(' · ');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-100">
            Equipamentos e Forja
          </h2>
          <p className="text-xs text-slate-400">
            6 slots por unidade · {save.inventory.length} itens no inventário
          </p>
        </div>

        <select
          aria-label="Selecionar caçador para equipar"
          value={selectedUnitId}
          onChange={(e) => setSelectedUnitId(e.target.value)}
          className="px-3.5 py-2 rounded-md bg-[#0d1323] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
        >
          {unlockedUnits.map((uid) => (
            <option key={uid} value={uid}>
              {getUnitName(uid)} (Nv. {save.units[uid].level})
            </option>
          ))}
        </select>
      </div>

      {/* 6 Equipped Slots for Selected Unit */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {SLOTS.map((slot) => {
          const equippedUid = unitProg?.equipped[slot];
          const item = equippedUid ? save.inventory.find((i) => i.uid === equippedUid) : undefined;
          const def = item ? getEquipmentById(item.defId) : undefined;
          const rc = def ? RARITY_COLORS[def.rarity] : undefined;
          const bonus = item ? computeEquipmentStats(item) : undefined;

          return (
            <button
              key={slot}
              type="button"
              onClick={() => setSlotFilter(slotFilter === slot ? 'Todos' : slot)}
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                slotFilter === slot
                  ? 'bg-[#16203a] border-amber-400/70'
                  : 'bg-[#0d1323] border-slate-800/90 hover:border-slate-600'
              }`}
            >
              <div className="text-[11px] text-slate-400">{slot}</div>
              {def && item && bonus ? (
                <div className="mt-1.5 space-y-1">
                  <div className="text-xs font-medium truncate" style={{ color: rc?.text }}>
                    {def.name}
                  </div>
                  <div className="font-mono tabular-nums text-[10px] text-slate-300">
                    +{item.level} · {formatStats(bonus)}
                  </div>
                </div>
              ) : (
                <div className="mt-2 text-xs text-slate-500">Vazio</div>
              )}
            </button>
          );
        })}
      </div>

      {/* Inventory Filter + Items List */}
      <div className="rounded-lg bg-[#0d1323] border border-slate-800/80 p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['Todos', ...SLOTS] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSlotFilter(s)}
              className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                slotFilter === s
                  ? 'bg-violet-600 text-white'
                  : 'bg-[#080d1a] text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredItems.map((item) => {
            const def = getEquipmentById(item.defId);
            if (!def) return null;
            const rc = RARITY_COLORS[def.rarity];
            const bonus = computeEquipmentStats(item);
            const enh = getEnhanceCost(item.level, save.organization.facilities.forja);
            const isMaxLvl = item.level >= MAX_EQUIPMENT_LEVEL;
            const equippedByMe = item.equippedBy === selectedUnitId;

            return (
              <div
                key={item.uid}
                className="p-3.5 rounded-md bg-[#080d1a] border border-slate-800/90 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold" style={{ color: rc.text }}>
                      {def.name} +{item.level}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {def.slot} · {def.rarity}
                    </span>
                  </div>
                  <p className="text-xs font-mono tabular-nums text-slate-200">
                    {formatStats(bonus)}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {def.description}
                    {item.equippedBy && (
                      <span className="text-amber-300"> · Em uso por {getUnitName(item.equippedBy)}</span>
                    )}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/70">
                  <button
                    type="button"
                    disabled={
                      isMaxLvl ||
                      save.resources.gold < enh.gold ||
                      save.resources.materials < enh.materials
                    }
                    onClick={() => onEnhanceItem(item.uid)}
                    className="px-3 py-1.5 rounded bg-[#141c31] hover:bg-[#1e2a4a] disabled:opacity-45 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Hammer className="w-3.5 h-3.5 text-amber-300" />
                    <span className="font-mono tabular-nums">
                      {isMaxLvl ? `Nv. Máx (${MAX_EQUIPMENT_LEVEL})` : `+${enh.gold} Ouro / ${enh.materials} Mat.`}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={equippedByMe}
                    onClick={() => onEquipItem(selectedUnitId, item.uid)}
                    className="px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 disabled:bg-emerald-950/60 disabled:text-emerald-300 text-white text-xs font-medium flex items-center gap-1 cursor-pointer disabled:cursor-default"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{equippedByMe ? 'Equipado' : 'Equipar'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
