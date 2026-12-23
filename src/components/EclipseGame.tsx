'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Globe2,
  Pause,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  ARENA_OPPONENTS,
  ASSETS,
  RIFTS,
  getEquipmentById,
  getRegionById,
  getRiftById,
} from '@/src/game/content/data';
import {
  ENERGY_REGEN_SECONDS,
  computeSquadPower,
  formatCompactNumber,
  getAscensionCost,
  getEnhanceCost,
  getLevelUpCost,
  getNextRank,
  calculateOfflineRewards,
} from '@/src/game/formulas/stats';
import { executeRecruitmentPulls, type RecruitPullResult } from '@/src/game/formulas/recruit';
import { simulateCombat } from '@/src/game/simulation/engine';
import {
  clearSaveState,
  createInitialSaveState,
  loadSaveState,
  persistSaveState,
} from '@/src/game/storage/save';
import { sound } from '@/src/game/audio/synth';
import { TitleScreen } from '@/src/components/TitleScreen';
import { CreationModal } from '@/src/components/CreationModal';
import { BattleCanvas } from '@/src/components/BattleCanvas';
import { RiftsView } from '@/src/components/RiftsView';
import { SquadView } from '@/src/components/SquadView';
import { EquipmentView } from '@/src/components/EquipmentView';
import { RecruitmentView } from '@/src/components/RecruitmentView';
import { HubView } from '@/src/components/HubView';
import { OutcomeModal } from '@/src/components/OutcomeModal';
import type {
  AIPriority,
  CombatSimulationResult,
  GameSaveState,
  GameScreenState,
  HunterClass,
  ProtagonistConfig,
  WorkspaceTab,
} from '@/src/types/game';

const NAV_TABS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'battle', label: 'Batalha', icon: Swords },
  { id: 'rifts', label: 'Fendas', icon: Compass },
  { id: 'squad', label: 'Equipe', icon: Shield },
  { id: 'equipment', label: 'Itens', icon: Wrench },
  { id: 'recruit', label: 'Recrutar', icon: Sparkles },
  { id: 'hub', label: 'Hub', icon: Globe2 },
];

export function EclipseGame() {
  const [hydrated, setHydrated] = useState(false);
  const [hasExistingSave, setHasExistingSave] = useState(false);
  const [screen, setScreen] = useState<GameScreenState>('title');
  const [showCreation, setShowCreation] = useState(false);
  const [tab, setTab] = useState<WorkspaceTab>('battle');
  const [save, setSave] = useState<GameSaveState>(() => createInitialSaveState());

  const [simulation, setSimulation] = useState<CombatSimulationResult | null>(null);
  const [outcome, setOutcome] = useState<CombatSimulationResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastPulls, setLastPulls] = useState<RecruitPullResult[]>([]);
  const [claimingOffline, setClaimingOffline] = useState(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 3200);
  }, []);

  // Load save on client mount & check ?autostart=1
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const existing = loadSaveState();
      const params = new URLSearchParams(window.location.search);
      const autoStart = params.get('autostart') === '1';

      if (existing) {
        setSave(existing);
        setHasExistingSave(true);
        sound.setMuted(existing.muted);
        if (autoStart) {
          setScreen('playing');
        }
      } else if (autoStart) {
        const fresh = createInitialSaveState();
        fresh.protagonist.created = true;
        setSave(fresh);
        setScreen('playing');
      }
      setHydrated(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Persist save state cleanly on updates
  useEffect(() => {
    if (!hydrated) return;
    persistSaveState(save);
    sound.setMuted(save.muted);
  }, [save, hydrated]);

  // Periodic timer for energy regen & offline elapsed clock
  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      setSave((prev) => {
        const elapsed = Math.floor((now - prev.energy.lastUpdatedAt) / 1000);
        if (elapsed >= ENERGY_REGEN_SECONDS && prev.energy.current < prev.energy.max) {
          const gained = Math.floor(elapsed / ENERGY_REGEN_SECONDS);
          return {
            ...prev,
            energy: {
              ...prev.energy,
              current: Math.min(prev.energy.max, prev.energy.current + gained),
              lastUpdatedAt: prev.energy.lastUpdatedAt + gained * ENERGY_REGEN_SECONDS * 1000,
            },
          };
        }
        return prev;
      });
    }, 10000);
    return () => clearInterval(id);
  }, []);

  const launchSimulation = useCallback(
    async (params: {
      stateSnapshot: GameSaveState;
      riftId: string;
      mode?: 'rift' | 'arena' | 'world_boss';
      opponentId?: string;
    }) => {
      const seed = Math.floor(Date.now() % 1_000_000) + Math.floor(Math.random() * 1000);
      try {
        const res = await fetch('/api/combat/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            save: params.stateSnapshot,
            riftId: params.riftId,
            seed,
            mode: params.mode ?? 'rift',
            opponentId: params.opponentId,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as CombatSimulationResult;
          setSimulation(data);
          return;
        }
      } catch {
        // Fallback to local deterministic engine if route is unreachable
      }
      const opp =
        params.mode === 'arena'
          ? ARENA_OPPONENTS.find((o) => o.id === params.opponentId) ?? ARENA_OPPONENTS[0]
          : undefined;
      const local = simulateCombat({
        save: params.stateSnapshot,
        riftId: params.riftId,
        seed,
        mode: params.mode ?? 'rift',
        arenaOpponent: opp,
      });
      setSimulation(local);
    },
    []
  );

  // Start initial battle when entering playing state
  useEffect(() => {
    if (screen === 'playing' && !showCreation && !simulation && hydrated) {
      const id = setTimeout(() => {
        void launchSimulation({ stateSnapshot: save, riftId: save.activeRiftId });
      }, 0);
      return () => clearTimeout(id);
    }
  }, [screen, showCreation, simulation, hydrated, save, launchSimulation]);

  // Global keyboard shortcuts during play
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen === 'title' || showCreation) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'p') {
        e.preventDefault();
        if (outcome) {
          setOutcome(null);
          setScreen('playing');
        } else {
          setScreen((prev) => (prev === 'paused' ? 'playing' : 'paused'));
        }
      } else if (k === 'm') {
        setSave((prev) => ({ ...prev, muted: !prev.muted }));
      } else if (k === '1' || k === '2' || k === '3') {
        setSave((prev) => ({ ...prev, playbackSpeed: Number(k) as 1 | 2 | 3 }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, showCreation, outcome]);

  const squadPower = useMemo(() => computeSquadPower(save), [save]);
  const activeRift = getRiftById(save.activeRiftId) ?? RIFTS[0];
  const activeRegion = getRegionById(activeRift.regionId);
  const arenaBg = activeRegion?.arenaBg ?? ASSETS.arenaCity;

  const offlinePendingSeconds = Math.max(0, Math.floor((nowTick - save.lastOfflineClaimAt) / 1000));

  const handleStartFromTitle = useCallback(
    (mode: 'new' | 'continue') => {
      sound.playClick();
      setOutcome(null);
      if (mode === 'new') {
        clearSaveState();
        const fresh = createInitialSaveState();
        setSave(fresh);
        setSimulation(null);
        setLastPulls([]);
        setShowCreation(true);
        setScreen('playing');
      } else {
        setShowCreation(!save.protagonist.created);
        setScreen('playing');
        setTab('battle');
      }
    },
    [save.protagonist.created]
  );

  const handleConfirmCreation = useCallback(
    (config: ProtagonistConfig) => {
      sound.playSummon();
      const updated: GameSaveState = {
        ...save,
        protagonist: config,
      };
      setSave(updated);
      setHasExistingSave(true);
      setShowCreation(false);
      setTab('battle');
      void launchSimulation({ stateSnapshot: updated, riftId: updated.activeRiftId });
    },
    [save, launchSimulation]
  );

  const applyOrgRep = (org: GameSaveState['organization'], addRep: number) => {
    let rep = org.reputation + addRep;
    let level = org.level;
    let nextRep = org.nextLevelRep;
    while (rep >= nextRep) {
      rep -= nextRep;
      level += 1;
      nextRep = Math.round(nextRep * 1.35);
    }
    return { ...org, level, reputation: rep, nextLevelRep: nextRep };
  };

  const handleReplayComplete = useCallback((sim: CombatSimulationResult) => {
    setSave((prev) => {
      const nextInventory = [...prev.inventory];
      if (sim.rewards.droppedItem) {
        nextInventory.push({
          uid: `eq_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          defId: sim.rewards.droppedItem.id,
          level: 1,
        });
      }

      const clearedSet = new Set(prev.clearedRiftIds);
      if (sim.mode === 'rift' && sim.victory) clearedSet.add(sim.riftId);

      // Update guild missions
      const missions = prev.guild.missions.map((m) => {
        if (m.id === 'gm_1' && sim.mode === 'rift' && sim.victory) {
          return { ...m, progress: Math.min(m.target, m.progress + 1) };
        }
        if (m.id === 'gm_3' && sim.mode === 'world_boss') {
          return { ...m, progress: Math.min(m.target, m.progress + 1) };
        }
        return m;
      });

      const wb =
        sim.mode === 'world_boss'
          ? {
              ...prev.worldBoss,
              currentHp: Math.max(0, prev.worldBoss.currentHp - sim.totalDamageDealt),
              playerContribution: prev.worldBoss.playerContribution + sim.totalDamageDealt,
              attemptsToday: prev.worldBoss.attemptsToday + 1,
            }
          : prev.worldBoss;

      return {
        ...prev,
        resources: {
          ...prev.resources,
          gold: prev.resources.gold + sim.rewards.gold,
          ether: prev.resources.ether + sim.rewards.ether,
          materials: prev.resources.materials + sim.rewards.materials,
        },
        organization: applyOrgRep(prev.organization, sim.rewards.reputation),
        inventory: nextInventory,
        clearedRiftIds: Array.from(clearedSet),
        arenaRating:
          sim.mode === 'arena'
            ? prev.arenaRating + (sim.victory ? 28 : -8)
            : prev.arenaRating,
        arenaWins:
          sim.mode === 'arena' && sim.victory ? prev.arenaWins + 1 : prev.arenaWins,
        guild: { ...prev.guild, missions },
        worldBoss: wb,
      };
    });

    setOutcome(sim);
    setScreen('gameover');
  }, []);

  const handleEnterRift = useCallback(
    (riftId: string) => {
      const rift = getRiftById(riftId);
      if (!rift) return;
      if (save.energy.current < rift.energyCost) {
        showNotice('Energia insuficiente para esta Fenda.');
        return;
      }
      sound.playClick();
      const updated: GameSaveState = {
        ...save,
        activeRiftId: riftId,
        energy: { ...save.energy, current: save.energy.current - rift.energyCost },
      };
      setSave(updated);
      setOutcome(null);
      setScreen('playing');
      setTab('battle');
      void launchSimulation({ stateSnapshot: updated, riftId });
    },
    [save, launchSimulation, showNotice]
  );

  const handleClaimOffline = useCallback(async () => {
    setClaimingOffline(true);
    sound.playHeal();
    const highestRiftId = save.clearedRiftIds[save.clearedRiftIds.length - 1] ?? save.activeRiftId;
    try {
      const res = await fetch('/api/rifts/offline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lastClaimAt: save.lastOfflineClaimAt,
          highestRiftId,
          trainingLevel: save.organization.facilities.treino,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          serverNow: number;
          gold: number;
          ether: number;
          materials: number;
          xp: number;
        };
        setSave((prev) => ({
          ...prev,
          resources: {
            ...prev.resources,
            gold: prev.resources.gold + data.gold,
            ether: prev.resources.ether + data.ether,
            materials: prev.resources.materials + data.materials,
          },
          lastOfflineClaimAt: data.serverNow,
        }));
        setNowTick(data.serverNow);
        showNotice(`Offline resgatado: +${data.gold} Ouro · +${data.ether} Éter · +${data.materials} Materiais`);
        setClaimingOffline(false);
        return;
      }
    } catch {
      // Fallback
    }
    const calc = calculateOfflineRewards({
      elapsedSeconds: offlinePendingSeconds,
      highestRiftId,
      trainingLevel: save.organization.facilities.treino,
    });
    const now = Date.now();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        gold: prev.resources.gold + calc.gold,
        ether: prev.resources.ether + calc.ether,
        materials: prev.resources.materials + calc.materials,
      },
      lastOfflineClaimAt: now,
    }));
    setNowTick(now);
    showNotice(`Offline resgatado: +${calc.gold} Ouro · +${calc.ether} Éter`);
    setClaimingOffline(false);
  }, [save, offlinePendingSeconds, showNotice]);

  // Squad handlers
  const handleAssignUnit = (slotIndex: number, unitId: string) => {
    sound.playClick();
    setSave((prev) => {
      const next = prev.formation.map((s) => ({ ...s }));
      const existingSlot = next.find((s) => s.unitId === unitId);
      const targetSlot = next[slotIndex];
      if (!targetSlot) return prev;
      if (existingSlot && existingSlot.slotIndex !== slotIndex) {
        existingSlot.unitId = targetSlot.unitId;
      }
      targetSlot.unitId = unitId;
      return { ...prev, formation: next };
    });
    showNotice('Formação atualizada.');
  };

  const handleChangeAiPriority = (unitId: string, priority: AIPriority) => {
    sound.playClick();
    setSave((prev) => ({
      ...prev,
      units: {
        ...prev.units,
        [unitId]: { ...prev.units[unitId], aiPriority: priority },
      },
    }));
  };

  const handleLevelUp = (unitId: string) => {
    const prog = save.units[unitId];
    if (!prog) return;
    const cost = getLevelUpCost(prog.level);
    if (save.resources.gold < cost.gold) return;
    sound.playClick();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, gold: prev.resources.gold - cost.gold },
      units: {
        ...prev.units,
        [unitId]: { ...prev.units[unitId], level: prev.units[unitId].level + 1 },
      },
    }));
  };

  const handleAscend = (unitId: string) => {
    const prog = save.units[unitId];
    if (!prog) return;
    const nextRank = getNextRank(prog.rank);
    if (!nextRank) return;
    const cost = getAscensionCost(prog.ascension);
    if (
      save.resources.ether < cost.ether ||
      save.resources.gold < cost.gold ||
      save.resources.fragments + prog.fragments < cost.fragments
    ) {
      return;
    }
    sound.playSummon();
    setSave((prev) => {
      const u = prev.units[unitId];
      const fromUnit = Math.min(u.fragments, cost.fragments);
      const fromShared = cost.fragments - fromUnit;
      return {
        ...prev,
        resources: {
          ...prev.resources,
          gold: prev.resources.gold - cost.gold,
          ether: prev.resources.ether - cost.ether,
          fragments: prev.resources.fragments - fromShared,
        },
        units: {
          ...prev.units,
          [unitId]: {
            ...u,
            ascension: u.ascension + 1,
            rank: nextRank,
            fragments: u.fragments - fromUnit,
          },
        },
      };
    });
    showNotice(`Ascensão concluída · Novo Rank ${nextRank}!`);
  };

  const handleSkillUpgrade = (unitId: string) => {
    const prog = save.units[unitId];
    if (!prog || prog.skillLevel >= 10) return;
    const cost = 120 * prog.skillLevel;
    if (save.resources.gold < cost) return;
    sound.playSkill();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, gold: prev.resources.gold - cost },
      units: {
        ...prev.units,
        [unitId]: { ...prev.units[unitId], skillLevel: prev.units[unitId].skillLevel + 1 },
      },
    }));
  };

  const handleSwitchProtagonistClass = (cls: HunterClass) => {
    const unlocked = save.protagonist.unlockedClasses.includes(cls);
    if (unlocked) {
      sound.playClick();
      setSave((prev) => ({
        ...prev,
        protagonist: { ...prev.protagonist, primaryClass: cls },
      }));
      showNotice(`Classe ativa: ${cls}`);
      return;
    }
    if (save.resources.ether < 120) {
      showNotice('São necessários 120 de Éter para desbloquear esta especialização.');
      return;
    }
    sound.playSummon();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, ether: prev.resources.ether - 120 },
      protagonist: {
        ...prev.protagonist,
        primaryClass: cls,
        unlockedClasses: [...prev.protagonist.unlockedClasses, cls],
      },
    }));
    showNotice(`Especialização desbloqueada: ${cls}!`);
  };

  const handleUnlockByFragments = (hunterId: string) => {
    const prog = save.units[hunterId];
    if (!prog || prog.unlocked || prog.fragments < 30) return;
    sound.playSummon();
    setSave((prev) => ({
      ...prev,
      units: {
        ...prev.units,
        [hunterId]: {
          ...prev.units[hunterId],
          unlocked: true,
          fragments: prev.units[hunterId].fragments - 30,
        },
      },
    }));
    showNotice('Caçador recrutado por fragmentos!');
  };

  const handleEquipItem = (unitId: string, itemUid: string) => {
    const item = save.inventory.find((i) => i.uid === itemUid);
    if (!item) return;
    const def = getEquipmentById(item.defId);
    if (!def) return;
    sound.playClick();
    setSave((prev) => {
      const nextUnits = { ...prev.units };
      const nextInv = prev.inventory.map((it) => {
        if (it.uid === itemUid) return { ...it, equippedBy: unitId };
        if (it.equippedBy === unitId) {
          const otherDef = getEquipmentById(it.defId);
          if (otherDef?.slot === def.slot) return { ...it, equippedBy: undefined };
        }
        return it;
      });
      if (item.equippedBy && nextUnits[item.equippedBy]) {
        const oldEq = { ...nextUnits[item.equippedBy].equipped };
        delete oldEq[def.slot];
        nextUnits[item.equippedBy] = { ...nextUnits[item.equippedBy], equipped: oldEq };
      }
      nextUnits[unitId] = {
        ...nextUnits[unitId],
        equipped: { ...nextUnits[unitId].equipped, [def.slot]: itemUid },
      };
      return { ...prev, units: nextUnits, inventory: nextInv };
    });
    showNotice(`${def.name} equipado.`);
  };

  const handleEnhanceItem = (itemUid: string) => {
    const item = save.inventory.find((i) => i.uid === itemUid);
    if (!item) return;
    const cost = getEnhanceCost(item.level);
    if (save.resources.gold < cost.gold || save.resources.materials < cost.materials) return;
    sound.playClick();
    setSave((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        gold: prev.resources.gold - cost.gold,
        materials: prev.resources.materials - cost.materials,
      },
      inventory: prev.inventory.map((it) =>
        it.uid === itemUid ? { ...it, level: it.level + 1 } : it
      ),
    }));
  };

  const handleRecruit = (count: 1 | 10) => {
    const etherCost = count === 1 ? 120 : 1080;
    const useTickets = save.resources.tickets >= count;
    if (!useTickets && save.resources.ether < etherCost) return;

    const unlockedIds = Object.values(save.units)
      .filter((u) => u.unlocked)
      .map((u) => u.unitId);

    const { pulls, nextPityCounter } = executeRecruitmentPulls({
      count,
      seed: Math.floor(Date.now() % 1_000_000) + save.totalSummons * 17,
      pityCounter: save.pityCounter,
      unlockedIds,
    });

    sound.playSummon();
    setLastPulls(pulls);

    setSave((prev) => {
      const nextUnits = { ...prev.units };
      let sharedFragments = prev.resources.fragments;
      for (const p of pulls) {
        const cur = nextUnits[p.hunter.id];
        if (!cur) continue;
        if (p.isDuplicate) {
          nextUnits[p.hunter.id] = { ...cur, fragments: cur.fragments + p.fragmentsGained };
          sharedFragments += Math.round(p.fragmentsGained * 0.25);
        } else {
          nextUnits[p.hunter.id] = { ...cur, unlocked: true };
        }
      }
      return {
        ...prev,
        resources: {
          ...prev.resources,
          tickets: useTickets ? prev.resources.tickets - count : prev.resources.tickets,
          ether: useTickets ? prev.resources.ether : prev.resources.ether - etherCost,
          fragments: sharedFragments,
        },
        units: nextUnits,
        pityCounter: nextPityCounter,
        totalSummons: prev.totalSummons + count,
      };
    });
  };

  const handleUpgradeFacility = (key: 'treino' | 'forja' | 'arquivo') => {
    const lvl = save.organization.facilities[key];
    const cost = 350 * lvl;
    if (save.resources.gold < cost) return;
    sound.playClick();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, gold: prev.resources.gold - cost },
      organization: {
        ...prev.organization,
        facilities: { ...prev.organization.facilities, [key]: lvl + 1 },
      },
      energy:
        key === 'arquivo'
          ? { ...prev.energy, max: prev.energy.max + 10, current: prev.energy.current + 10 }
          : prev.energy,
    }));
    showNotice('Instalação aprimorada!');
  };

  const handleGuildContribute = () => {
    if (save.resources.gold < 200) return;
    sound.playClick();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, gold: prev.resources.gold - 200 },
      guild: {
        ...prev.guild,
        xp: prev.guild.xp + 40,
        contribution: prev.guild.contribution + 40,
        missions: prev.guild.missions.map((m) =>
          m.id === 'gm_2' ? { ...m, progress: Math.min(m.target, m.progress + 1) } : m
        ),
      },
    }));
    showNotice('Contribuição registrada na guilda!');
  };

  const handleClaimGuildMission = (missionId: string) => {
    const m = save.guild.missions.find((x) => x.id === missionId);
    if (!m || m.claimed || m.progress < m.target) return;
    sound.playHeal();
    setSave((prev) => ({
      ...prev,
      resources: { ...prev.resources, ether: prev.resources.ether + m.rewardEther },
      organization: applyOrgRep(prev.organization, m.rewardReputation),
      guild: {
        ...prev.guild,
        missions: prev.guild.missions.map((x) =>
          x.id === missionId ? { ...x, claimed: true } : x
        ),
      },
    }));
    showNotice(`Missão resgatada: +${m.rewardEther} Éter!`);
  };

  const handleChallengeArena = (opponentId: string) => {
    sound.playClick();
    setOutcome(null);
    setScreen('playing');
    setTab('battle');
    void launchSimulation({
      stateSnapshot: save,
      riftId: save.activeRiftId,
      mode: 'arena',
      opponentId,
    });
  };

  const handleAttackWorldBoss = () => {
    if (save.worldBoss.attemptsToday >= save.worldBoss.maxAttempts) return;
    sound.playSupreme();
    setOutcome(null);
    setScreen('playing');
    setTab('battle');
    void launchSimulation({
      stateSnapshot: save,
      riftId: 'rift_10',
      mode: 'world_boss',
    });
  };

  const nextRiftDef = useMemo(() => {
    const idx = RIFTS.findIndex((r) => r.id === save.activeRiftId);
    if (idx < 0 || idx + 1 >= RIFTS.length) return undefined;
    return RIFTS[idx + 1];
  }, [save.activeRiftId]);

  if (!hydrated) {
    return <div className="min-h-screen bg-[#060912]" />;
  }

  if (screen === 'title') {
    return (
      <TitleScreen
        hasExistingSave={hasExistingSave}
        muted={save.muted}
        onStart={handleStartFromTitle}
        onToggleMute={() => setSave((prev) => ({ ...prev, muted: !prev.muted }))}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#060912] text-slate-100 flex flex-col">
      {/* Slim Game Shell Top Resource HUD */}
      <header className="sticky top-0 z-30 bg-[#070c18]/95 border-b border-slate-800/80 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3">
        {/* Wordmark + Org level */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setTab('battle')}
            className="font-display text-lg font-bold tracking-[0.18em] text-amber-300 cursor-pointer whitespace-nowrap"
          >
            ECLIPSE
          </button>
          <span className="hidden md:inline text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
            Org. Nv.{save.organization.level} · Poder {formatCompactNumber(squadPower)}
          </span>
        </div>

        {/* Live Resource Readouts (unboxed, tabular-nums) */}
        <div className="flex items-center gap-3 sm:gap-5 text-xs font-mono tabular-nums overflow-x-auto no-scrollbar">
          <div className="whitespace-nowrap">
            <span className="text-slate-400 mr-1">Ouro</span>
            <span className="text-amber-300 font-semibold">{formatCompactNumber(save.resources.gold)}</span>
          </div>
          <div className="whitespace-nowrap">
            <span className="text-slate-400 mr-1">Éter</span>
            <span className="text-violet-300 font-semibold">{formatCompactNumber(save.resources.ether)}</span>
          </div>
          <div className="hidden sm:block whitespace-nowrap">
            <span className="text-slate-400 mr-1">Mat.</span>
            <span className="text-sky-300 font-semibold">{formatCompactNumber(save.resources.materials)}</span>
          </div>
          <div className="flex items-center gap-1 whitespace-nowrap">
            <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-emerald-300 font-semibold">
              {save.energy.current}/{save.energy.max}
            </span>
          </div>
        </div>

        {/* Utility Icons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setSave((prev) => ({ ...prev, muted: !prev.muted }));
            }}
            aria-label={save.muted ? 'Ativar som' : 'Silenciar som'}
            className="w-8 h-8 rounded-md bg-[#11182c] border border-slate-700/70 flex items-center justify-center text-slate-300 hover:text-amber-300 cursor-pointer"
          >
            {save.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setScreen((prev) => (prev === 'paused' ? 'playing' : 'paused'));
            }}
            aria-label="Pausar jogo"
            className="w-8 h-8 rounded-md bg-[#11182c] border border-slate-700/70 flex items-center justify-center text-slate-300 hover:text-amber-300 cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-3 sm:px-6 py-4 sm:py-5 pb-24">
        {/* Inline ephemeral notice */}
        {notice && (
          <div className="mb-3 px-4 py-2 rounded-md bg-violet-950/75 border border-violet-400/50 text-xs text-slate-100">
            {notice}
          </div>
        )}

        {tab === 'battle' && (
          <div className="space-y-4">
            <BattleCanvas
              key={simulation ? `${simulation.seed}_${simulation.riftId}_${simulation.mode}` : 'idle'}
              simulation={simulation}
              arenaBg={arenaBg}
              playbackSpeed={save.playbackSpeed}
              isGlobalPaused={screen !== 'playing' || showCreation}
              onSpeedChange={(s) => setSave((prev) => ({ ...prev, playbackSpeed: s }))}
              onReplayComplete={handleReplayComplete}
              onRestartBattle={() => {
                setOutcome(null);
                setScreen('playing');
                void launchSimulation({ stateSnapshot: save, riftId: save.activeRiftId });
              }}
              onTogglePause={() => setScreen('paused')}
            />

            {/* Quick Active Rift Summary & Tactical Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-lg bg-[#0d1323] border border-slate-800/80 p-4 flex flex-col justify-between gap-2">
                <div className="text-xs text-slate-400">Fenda Selecionada</div>
                <div className="text-sm font-semibold text-slate-100">{activeRift.name}</div>
                <div className="text-xs font-mono tabular-nums text-slate-400">
                  {activeRegion?.name} · Rank {activeRift.recommendedRank}
                </div>
              </div>

              <div className="rounded-lg bg-[#0d1323] border border-slate-800/80 p-4 flex flex-col justify-between gap-2">
                <div className="text-xs text-slate-400">Equipe Ativa (Poder Total)</div>
                <div className="font-mono tabular-nums text-lg font-semibold text-amber-300">
                  {formatCompactNumber(squadPower)}
                </div>
                <div className="text-xs text-slate-400">
                  Comandante: {save.protagonist.name} ({save.protagonist.primaryClass})
                </div>
              </div>

              <div className="rounded-lg bg-[#0d1323] border border-slate-800/80 p-4 flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">Exploração</div>
                  <div className="text-xs text-slate-300">
                    {save.clearedRiftIds.length}/{RIFTS.length} concluídas
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('rifts')}
                  className="px-4 py-2 rounded-md bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Trocar Fenda
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'rifts' && (
          <RiftsView
            save={save}
            squadPower={squadPower}
            offlinePendingSeconds={offlinePendingSeconds}
            claimingOffline={claimingOffline}
            onEnterRift={handleEnterRift}
            onClaimOffline={() => void handleClaimOffline()}
          />
        )}

        {tab === 'squad' && (
          <SquadView
            save={save}
            onAssignUnit={handleAssignUnit}
            onChangeAiPriority={handleChangeAiPriority}
            onLevelUp={handleLevelUp}
            onAscend={handleAscend}
            onSkillUpgrade={handleSkillUpgrade}
            onSwitchProtagonistClass={handleSwitchProtagonistClass}
            onUnlockByFragments={handleUnlockByFragments}
          />
        )}

        {tab === 'equipment' && (
          <EquipmentView
            save={save}
            onEquipItem={handleEquipItem}
            onEnhanceItem={handleEnhanceItem}
          />
        )}

        {tab === 'recruit' && (
          <RecruitmentView
            save={save}
            lastPulls={lastPulls}
            onRecruit={handleRecruit}
            onUnlockByFragments={handleUnlockByFragments}
          />
        )}

        {tab === 'hub' && (
          <HubView
            save={save}
            squadPower={squadPower}
            onUpgradeFacility={handleUpgradeFacility}
            onGuildContribute={handleGuildContribute}
            onClaimGuildMission={handleClaimGuildMission}
            onChallengeArena={handleChallengeArena}
            onAttackWorldBoss={handleAttackWorldBoss}
          />
        )}
      </main>

      {/* Bottom Unified RPG Perimeter Dock */}
      <nav
        aria-label="Menu principal do jogo"
        className="fixed inset-x-0 bottom-0 z-30 bg-[#070c18]/95 border-t border-slate-800/80 px-2 py-1.5"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-6 gap-1">
          {NAV_TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setTab(id);
                  if (id !== 'battle' && outcome) {
                    setOutcome(null);
                    setScreen('playing');
                  }
                }}
                className={`py-2 px-1 rounded-md flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-violet-950/60 text-[#E5C14D] border border-[#D4AF37]/45'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Protagonist Creation Modal */}
      {showCreation && (
        <CreationModal initial={save.protagonist} onConfirm={handleConfirmCreation} />
      )}

      {/* Pause Modal */}
      {screen === 'paused' && !showCreation && (
        <OutcomeModal
          mode="paused"
          onResume={() => setScreen('playing')}
          onRetry={() => {
            setOutcome(null);
            setScreen('playing');
            void launchSimulation({ stateSnapshot: save, riftId: save.activeRiftId });
          }}
          onReturnTitle={() => {
            setOutcome(null);
            setScreen('title');
          }}
        />
      )}

      {/* Victory / Defeat Modal */}
      {screen === 'gameover' && tab === 'battle' && outcome && (
        <OutcomeModal
          mode="result"
          result={outcome}
          hasNextRift={outcome.mode === 'rift' && Boolean(nextRiftDef)}
          onResume={() => {
            setOutcome(null);
            setScreen('playing');
          }}
          onRetry={() => {
            setOutcome(null);
            setScreen('playing');
            setTab('battle');
            void launchSimulation({
              stateSnapshot: save,
              riftId: save.activeRiftId,
              mode: outcome.mode,
            });
          }}
          onNextRift={() => {
            if (!nextRiftDef) return;
            handleEnterRift(nextRiftDef.id);
          }}
          onReturnTitle={() => {
            setOutcome(null);
            setScreen('title');
          }}
        />
      )}
    </div>
  );
}
