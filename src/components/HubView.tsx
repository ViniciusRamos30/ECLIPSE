'use client';

import { Building2, Crown, Flame, Swords, Trophy, Users } from 'lucide-react';
import { ARENA_OPPONENTS, SEASON_LEADERBOARD } from '@/src/game/content/data';
import { formatCompactNumber } from '@/src/game/formulas/stats';
import type { GameSaveState } from '@/src/types/game';

interface HubViewProps {
  save: GameSaveState;
  squadPower: number;
  onUpgradeFacility: (key: 'treino' | 'forja' | 'arquivo') => void;
  onGuildContribute: () => void;
  onClaimGuildMission: (missionId: string) => void;
  onChallengeArena: (opponentId: string) => void;
  onAttackWorldBoss: () => void;
}

export function HubView({
  save,
  squadPower,
  onUpgradeFacility,
  onGuildContribute,
  onClaimGuildMission,
  onChallengeArena,
  onAttackWorldBoss,
}: HubViewProps) {
  const wbPct = Math.max(0, Math.min(100, (save.worldBoss.currentHp / save.worldBoss.maxHp) * 100));

  const facilities: {
    key: 'treino' | 'forja' | 'arquivo';
    name: string;
    effect: string;
  }[] = [
    { key: 'treino', name: 'Centro de Treino', effect: '+15% recompensas offline por nível' },
    { key: 'forja', name: 'Forja de Éter', effect: '+3% atributos da equipe por nível' },
    { key: 'arquivo', name: 'Arquivo Dimensional', effect: '+10 energia máxima por nível' },
  ];

  return (
    <div className="space-y-6">
      {/* World Boss Collective Event */}
      <section className="rounded-lg bg-[#0d1323] border border-pink-500/30 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-pink-300 font-medium">
              <Flame className="w-4 h-4 shrink-0" />
              <span>Evento Coletivo · {save.worldBoss.seasonLabel}</span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-slate-100">
              {save.worldBoss.name}
            </h2>
            <p className="text-xs text-slate-400">
              Sua contribuição:{' '}
              <span className="font-mono tabular-nums text-amber-300 font-semibold">
                {formatCompactNumber(save.worldBoss.playerContribution)}
              </span>
              {' · '}Tentativas hoje: {save.worldBoss.attemptsToday}/{save.worldBoss.maxAttempts}
            </p>
          </div>

          <button
            type="button"
            disabled={save.worldBoss.attemptsToday >= save.worldBoss.maxAttempts}
            onClick={onAttackWorldBoss}
            className="px-6 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-[#060912] text-sm font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            {save.worldBoss.attemptsToday >= save.worldBoss.maxAttempts
              ? 'Tentativas Esgotadas'
              : 'Enfrentar Chefe'}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono tabular-nums text-slate-300">
            <span>Vida Global</span>
            <span>
              {formatCompactNumber(save.worldBoss.currentHp)} / {formatCompactNumber(save.worldBoss.maxHp)} ({wbPct.toFixed(1)}%)
            </span>
          </div>
          <div className="h-3 rounded-full bg-[#060912] border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-600 via-pink-500 to-amber-400 transition-all duration-300"
              style={{ width: `${wbPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Split: Organization & Guild */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Organization */}
        <section className="rounded-lg bg-[#0d1323] border border-slate-800/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-400" />
              <h3 className="text-base font-semibold text-slate-100">
                Organização · Nível {save.organization.level}
              </h3>
            </div>
            <span className="font-mono tabular-nums text-xs text-slate-400">
              Rep. {save.organization.reputation}/{save.organization.nextLevelRep}
            </span>
          </div>

          <div className="space-y-2.5">
            {facilities.map((fac) => {
              const lvl = save.organization.facilities[fac.key];
              const cost = 350 * lvl;
              return (
                <div
                  key={fac.key}
                  className="p-3 rounded-md bg-[#080d1a] border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-100">
                      {fac.name} <span className="font-mono text-xs text-amber-300">Nv. {lvl}</span>
                    </div>
                    <div className="text-xs text-slate-400">{fac.effect}</div>
                  </div>
                  <button
                    type="button"
                    disabled={save.resources.gold < cost}
                    onClick={() => onUpgradeFacility(fac.key)}
                    className="px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 font-mono tabular-nums"
                  >
                    {cost} Ouro
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Guild */}
        <section className="rounded-lg bg-[#0d1323] border border-slate-800/80 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-violet-400" />
                <h3 className="text-base font-semibold text-slate-100">
                  {save.guild.name}
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                Nv. {save.guild.level} · {save.guild.members}/{save.guild.maxMembers} membros · #{save.guild.rankPosition} na Temporada {save.guild.season}
              </p>
            </div>
            <button
              type="button"
              disabled={save.resources.gold < 200}
              onClick={onGuildContribute}
              className="px-3.5 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-[#060912] text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              Contribuir (200)
            </button>
          </div>

          <div className="space-y-2">
            {save.guild.missions.map((m) => {
              const ready = m.progress >= m.target && !m.claimed;
              return (
                <div
                  key={m.id}
                  className="p-3 rounded-md bg-[#080d1a] border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-200 truncate">{m.title}</div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                      {Math.min(m.progress, m.target)}/{m.target} · {m.rewardEther} Éter
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onClaimGuildMission(m.id)}
                    className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                      m.claimed
                        ? 'bg-emerald-950/60 text-emerald-300'
                        : ready
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-[#060912]'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {m.claimed ? 'Resgatada' : ready ? 'Resgatar' : 'Em progresso'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Split: Asynchronous Arena & Seasonal Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-lg bg-[#0d1323] border border-slate-800/80 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-amber-400" />
              <h3 className="text-base font-semibold text-slate-100">Arena Assíncrona</h3>
            </div>
            <span className="font-mono tabular-nums text-xs text-amber-300">
              {save.arenaRating} pts · {save.arenaWins} vitórias
            </span>
          </div>

          <div className="space-y-2.5">
            {ARENA_OPPONENTS.map((opp) => (
              <div
                key={opp.id}
                className="p-3.5 rounded-md bg-[#080d1a] border border-slate-800 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-100">
                    {opp.commanderName}{' '}
                    <span className="text-xs font-normal text-slate-400">· {opp.guildName}</span>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                    Rank {opp.rank} · Poder {formatCompactNumber(opp.power)} (Seu: {formatCompactNumber(squadPower)}) · {opp.rating} pts
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChallengeArena(opp.id)}
                  className="px-4 py-2 rounded-md bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Desafiar
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-lg bg-[#0d1323] border border-slate-800/80 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-semibold text-slate-100">
              Ranking · Temporada {save.guild.season}
            </h3>
          </div>
          <div className="divide-y divide-slate-800/80">
            {SEASON_LEADERBOARD.map((row) => (
              <div key={row.pos} className="py-2.5 flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono tabular-nums text-slate-400 w-5">
                    {row.pos === 1 ? <Crown className="w-3.5 h-3.5 text-amber-400" /> : `${row.pos}.`}
                  </span>
                  <div className="min-w-0">
                    <div className="text-slate-100 font-medium truncate">{row.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{row.guild}</div>
                  </div>
                </div>
                <span className="font-mono tabular-nums text-amber-300 shrink-0">
                  {row.rating} · {row.rank}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
