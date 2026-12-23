'use client';

import { useState } from 'react';
import { CLASSES } from '@/src/game/content/data';
import { ClassIcon } from '@/src/components/ClassEmblem';
import type { HunterClass, ProtagonistConfig } from '@/src/types/game';

interface CreationModalProps {
  initial: ProtagonistConfig;
  onConfirm: (config: ProtagonistConfig) => void;
}

const HAIR_OPTIONS: ProtagonistConfig['hairStyle'][] = [
  'Curto',
  'Longo',
  'Prateado',
  'Encapuzado',
];

const CLOAK_OPTIONS: { id: ProtagonistConfig['cloakAccent']; color: string }[] = [
  { id: 'Dourado', color: '#D4AF37' },
  { id: 'Violeta', color: '#8B5CF6' },
  { id: 'Cobalto', color: '#38BDF8' },
  { id: 'Obsidiana', color: '#94A3B8' },
];

export function CreationModal({ initial, onConfirm }: CreationModalProps) {
  const [name, setName] = useState(initial.name || 'Vanguard');
  const [primaryClass, setPrimaryClass] = useState<HunterClass>(initial.primaryClass);
  const [hairStyle, setHairStyle] = useState<ProtagonistConfig['hairStyle']>(initial.hairStyle);
  const [cloakAccent, setCloakAccent] = useState<ProtagonistConfig['cloakAccent']>(initial.cloakAccent);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < 2) {
      setError('Digite um nome com pelo menos 2 caracteres.');
      return;
    }
    setError('');
    onConfirm({
      name: cleaned.slice(0, 18),
      primaryClass,
      unlockedClasses: [primaryClass],
      hairStyle,
      cloakAccent,
      created: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060912]/90">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-lg bg-[#0d1323] border border-amber-500/30 shadow-2xl p-6 sm:p-8 space-y-6 max-h-[92vh] overflow-y-auto"
      >
        <div className="space-y-1.5 border-b border-slate-800 pb-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-amber-300 tracking-wide">
            Despertar do Comandante
          </h2>
          <p className="text-sm text-slate-400">
            Personalize seu protagonista. Outras especializações poderão ser desbloqueadas depois.
          </p>
        </div>

        {/* Name */}
        <div className="space-y-2">
          <label htmlFor="protag-name" className="block text-sm font-medium text-slate-200">
            Nome do Protagonista
          </label>
          <input
            id="protag-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            maxLength={18}
            placeholder="Ex.: Kael, Aurora..."
            className="w-full px-4 py-2.5 rounded-md bg-[#060912] border border-slate-700 text-slate-100 focus:outline-none focus:border-amber-400 text-sm"
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}
        </div>

        {/* Starting Class */}
        <div className="space-y-2.5">
          <span className="block text-sm font-medium text-slate-200">Classe Inicial</span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {CLASSES.map((c) => {
              const active = primaryClass === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setPrimaryClass(c.id)}
                  className={`p-3 rounded-md text-left border transition-colors cursor-pointer ${
                    active
                      ? 'bg-violet-950/50 border-amber-400/80 text-slate-100'
                      : 'bg-[#090f1d] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium text-sm">
                    <span style={{ color: c.accent }}>
                      <ClassIcon hunterClass={c.id} className="w-4 h-4" />
                    </span>
                    <span>{c.id}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">{c.role}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Appearance (cosmetic only per GDD 3.2) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-200">Estilo Visual</span>
            <div className="grid grid-cols-2 gap-2">
              {HAIR_OPTIONS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHairStyle(h)}
                  className={`px-3 py-2 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    hairStyle === h
                      ? 'bg-slate-800 border-amber-400/70 text-amber-200'
                      : 'bg-[#090f1d] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-200">Cor da Vestimenta</span>
            <div className="grid grid-cols-2 gap-2">
              {CLOAK_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCloakAccent(c.id)}
                  className={`px-3 py-2 rounded-md text-xs font-medium border flex items-center gap-2 transition-colors cursor-pointer ${
                    cloakAccent === c.id
                      ? 'bg-slate-800 border-amber-400/70 text-amber-200'
                      : 'bg-[#090f1d] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: c.color }}
                    aria-hidden="true"
                  />
                  <span>{c.id}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
          <span className="text-xs text-slate-500 mr-auto">
            A aparência não altera atributos de combate.
          </span>
          <button
            type="submit"
            className="px-7 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#060912] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Confirmar e Entrar
          </button>
        </div>
      </form>
    </div>
  );
}
