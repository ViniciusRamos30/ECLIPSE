'use client';

import { useEffect, useRef, useState } from 'react';
import { FastForward, Pause, Play, RotateCcw } from 'lucide-react';
import { ASSETS } from '@/src/game/content/data';
import { sound } from '@/src/game/audio/synth';
import type {
  CombatEvent,
  CombatSimulationResult,
  CombatUnitSnapshot,
} from '@/src/types/game';

interface BattleCanvasProps {
  simulation: CombatSimulationResult | null;
  arenaBg: string;
  playbackSpeed: 1 | 2 | 3;
  isGlobalPaused: boolean;
  onSpeedChange: (s: 1 | 2 | 3) => void;
  onReplayComplete: (sim: CombatSimulationResult) => void;
  onRestartBattle: () => void;
  onTogglePause: () => void;
}

interface VisualUnit {
  snap: CombatUnitSnapshot;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  hp: number;
  ghostHp: number;
  shield: number;
  energy: number;
  hitFlash: number;
  lungeT: number;
  lungeTargetX: number;
  lungeTargetY: number;
  koAlpha: number;
  scaleX: number;
  scaleY: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface BeamFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
  aoe?: boolean;
}

const PARTICLE_POOL_SIZE = 180;

export function BattleCanvas({
  simulation,
  arenaBg,
  playbackSpeed,
  isGlobalPaused,
  onSpeedChange,
  onReplayComplete,
  onRestartBattle,
  onTogglePause,
}: BattleCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [replayPaused, setReplayPaused] = useState(false);
  const [recentEvents, setRecentEvents] = useState<CombatEvent[]>([]);
  const [waveLabel, setWaveLabel] = useState('Onda 1/1');
  const [supremeBanner, setSupremeBanner] = useState<{ actor: string; skill: string } | null>(null);

  // Refs decoupled from React 60Hz loop
  const speedRef = useRef<number>(playbackSpeed);
  const pausedRef = useRef<boolean>(isGlobalPaused || replayPaused);
  const onCompleteRef = useRef(onReplayComplete);
  const simRef = useRef(simulation);

  useEffect(() => {
    speedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    pausedRef.current = isGlobalPaused || replayPaused;
  }, [isGlobalPaused, replayPaused]);

  useEffect(() => {
    onCompleteRef.current = onReplayComplete;
  }, [onReplayComplete]);

  useEffect(() => {
    simRef.current = simulation;
  }, [simulation]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Load arena background & key character portraits
    const bgImg = new Image();
    bgImg.crossOrigin = 'anonymous';
    bgImg.src = arenaBg || ASSETS.arenaCity;

    const portraitCache: Record<string, HTMLImageElement> = {};
    const preloadPortrait = (url?: string) => {
      if (!url || portraitCache[url]) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      portraitCache[url] = img;
    };

    // ResizeObserver for crisp DPR rendering
    let width = container.clientWidth || 960;
    let height = container.clientHeight || 420;
    const resize = () => {
      width = Math.max(320, container.clientWidth || 960);
      height = Math.max(280, container.clientHeight || 420);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layoutUnits();
    };

    // Visual pools
    const particles: Particle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      color: '#D4AF37',
    }));
    let pCursor = 0;

    const spawnParticles = (x: number, y: number, color: string, count: number, speed = 150) => {
      for (let i = 0; i < count; i++) {
        const p = particles[pCursor];
        pCursor = (pCursor + 1) % PARTICLE_POOL_SIZE;
        const angle = Math.random() * Math.PI * 2;
        const spd = speed * (0.3 + Math.random() * 0.8);
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * spd;
        p.vy = Math.sin(angle) * spd - 35;
        p.life = 0;
        p.maxLife = 0.3 + Math.random() * 0.45;
        p.size = 2 + Math.random() * 3.5;
        p.color = color;
      }
    };

    // Ambient embers
    const embers = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 2,
      vy: 0.018 + Math.random() * 0.03,
      vx: (Math.random() - 0.5) * 0.01,
      hue: Math.random() > 0.45 ? '#D4AF37' : '#A78BFA',
      alpha: 0.25 + Math.random() * 0.45,
    }));

    const floaters: FloatingText[] = [];
    const beams: BeamFx[] = [];
    let units: Record<string, VisualUnit> = {};
    let currentWave = 0;
    let simTime = 0;
    let eventIdx = 0;
    let completed = false;
    let hitstop = 0;
    let trauma = 0;
    let bannerTimer = 0;
    let ambientTime = 0;

    const layoutUnits = () => {
      const groundTop = height * 0.63;
      const groundBottom = height * 0.86;
      const allies = Object.values(units).filter((u) => u.snap.team === 'ally');
      const enemies = Object.values(units).filter((u) => u.snap.team === 'enemy');

      const allyFront = allies.filter((u) => u.snap.line === 'front');
      const allyBack = allies.filter((u) => u.snap.line === 'back');

      allyFront.forEach((u, i) => {
        const t = allyFront.length === 1 ? 0.5 : i / (allyFront.length - 1);
        u.baseX = width * 0.31 + (i % 2) * 18;
        u.baseY = groundTop + t * (groundBottom - groundTop);
      });
      allyBack.forEach((u, i) => {
        const t = allyBack.length === 1 ? 0.5 : i / (allyBack.length - 1);
        u.baseX = width * 0.14 + (i % 2) * 26;
        u.baseY = groundTop - 8 + t * (groundBottom - groundTop + 14);
      });

      const enFront = enemies.filter((u) => u.snap.line === 'front');
      const enBack = enemies.filter((u) => u.snap.line === 'back');
      enFront.forEach((u, i) => {
        const t = enFront.length === 1 ? 0.5 : i / (enFront.length - 1);
        u.baseX = width * (u.snap.isBoss ? 0.72 : 0.69) - (i % 2) * 18;
        u.baseY = groundTop + t * (groundBottom - groundTop);
      });
      enBack.forEach((u, i) => {
        const t = enBack.length === 1 ? 0.5 : i / (enBack.length - 1);
        u.baseX = width * 0.84 - (i % 2) * 20;
        u.baseY = groundTop - 8 + t * (groundBottom - groundTop + 14);
      });

      for (const u of Object.values(units)) {
        if (u.lungeT <= 0) {
          u.x = u.baseX;
          u.y = u.baseY;
        }
      }
    };

    const loadWave = (sim: CombatSimulationResult, waveIndex: number, keepAllies = true) => {
      const next: Record<string, VisualUnit> = {};
      if (keepAllies) {
        for (const u of Object.values(units)) {
          if (u.snap.team === 'ally') next[u.snap.uid] = u;
        }
      } else {
        for (const a of sim.initialAllies) {
          preloadPortrait(a.portrait);
          next[a.uid] = {
            snap: a,
            baseX: width * 0.2,
            baseY: height * 0.72,
            x: width * 0.2,
            y: height * 0.72,
            hp: a.maxHp,
            ghostHp: a.maxHp,
            shield: 0,
            energy: a.energy,
            hitFlash: 0,
            lungeT: 0,
            lungeTargetX: 0,
            lungeTargetY: 0,
            koAlpha: 1,
            scaleX: 1,
            scaleY: 1,
          };
        }
      }
      const waveList = sim.waveEnemies[waveIndex] ?? [];
      for (const e of waveList) {
        preloadPortrait(e.portrait);
        next[e.uid] = {
          snap: e,
          baseX: width * 0.75,
          baseY: height * 0.72,
          x: width * 0.75,
          y: height * 0.72,
          hp: e.maxHp,
          ghostHp: e.maxHp,
          shield: 0,
          energy: 0,
          hitFlash: 0,
          lungeT: 0,
          lungeTargetX: 0,
          lungeTargetY: 0,
          koAlpha: 1,
          scaleX: 1,
          scaleY: 1,
        };
      }
      units = next;
      layoutUnits();
    };

    const initSim = simRef.current;
    if (initSim) {
      loadWave(initSim, 0, false);
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const applyEvent = (ev: CombatEvent, sim: CombatSimulationResult) => {
      if (ev.type === 'wave_start') {
        currentWave = ev.wave;
        setWaveLabel(`Onda ${ev.wave + 1}/${sim.totalWaves}`);
        if (ev.wave > 0) loadWave(sim, ev.wave, true);
      }

      if (ev.type === 'summon' && ev.summonUnit) {
        units[ev.summonUnit.uid] = {
          snap: ev.summonUnit,
          baseX: width * 0.37,
          baseY: height * 0.74,
          x: width * 0.37,
          y: height * 0.74,
          hp: ev.summonUnit.maxHp,
          ghostHp: ev.summonUnit.maxHp,
          shield: 0,
          energy: 0,
          hitFlash: 0.14,
          lungeT: 0,
          lungeTargetX: 0,
          lungeTargetY: 0,
          koAlpha: 1,
          scaleX: 1.25,
          scaleY: 0.8,
        };
        layoutUnits();
        spawnParticles(width * 0.37, height * 0.74, '#C084FC', 22, 180);
        sound.playSkill();
      }

      // Sync HP/shield/energy from server-official event snapshot
      if (ev.hpAfter) {
        for (const [uid, hpVal] of Object.entries(ev.hpAfter)) {
          if (units[uid]) units[uid].hp = hpVal;
        }
      }
      if (ev.shieldAfter) {
        for (const [uid, shVal] of Object.entries(ev.shieldAfter)) {
          if (units[uid]) units[uid].shield = shVal;
        }
      }
      if (ev.energyAfter) {
        for (const [uid, enVal] of Object.entries(ev.energyAfter)) {
          if (units[uid]) units[uid].energy = enVal;
        }
      }

      const actor = ev.actorId ? units[ev.actorId] : undefined;
      if (actor && (ev.type === 'attack' || ev.type === 'skill' || ev.type === 'supreme')) {
        const primaryTarget = ev.targetIds[0] ? units[ev.targetIds[0]] : undefined;
        if (primaryTarget) {
          actor.lungeT = 0.28;
          actor.lungeTargetX = primaryTarget.baseX;
          actor.lungeTargetY = primaryTarget.baseY;
          actor.scaleX = 1.18;
          actor.scaleY = 0.88;
        }
      }

      if (ev.type === 'supreme') {
        setSupremeBanner({ actor: ev.actorName ?? 'Caçador', skill: ev.skillName ?? 'Suprema' });
        bannerTimer = 1.15;
        hitstop = 0.055;
        trauma = Math.min(1, trauma + 0.52);
        sound.playSupreme();
      } else if (ev.type === 'heal' || ev.type === 'shield') {
        sound.playHeal();
      } else if (ev.type === 'skill') {
        sound.playSkill();
      } else if (ev.type === 'attack') {
        sound.playHit(Boolean(ev.isCrit));
      } else if (ev.type === 'ko') {
        hitstop = 0.038;
        trauma = Math.min(1, trauma + 0.35);
      } else if (ev.type === 'victory') {
        sound.playVictory();
      } else if (ev.type === 'defeat') {
        sound.playDefeat();
      }

      // Beams, flashes & staggered floating combat numbers
      const pushFloater = (baseX: number, baseY: number, vy: number, text: string, color: string, maxLife: number, scale: number) => {
        const nearbyCount = floaters.filter(
          (f) => Math.abs(f.x - baseX) < 42 && Math.abs(f.y - baseY) < 26
        ).length;
        floaters.push({
          x: baseX + (nearbyCount % 2 === 0 ? -1 : 1) * (nearbyCount * 14),
          y: baseY - nearbyCount * 18,
          vy,
          text,
          color,
          life: 0,
          maxLife,
          scale,
        });
      };

      if (ev.amount && ev.amount > 0) {
        ev.targetIds.forEach((tid) => {
          const target = units[tid];
          if (!target) return;
          if (ev.type === 'heal') {
            spawnParticles(target.x, target.y - 30, '#34D399', 14, 100);
            pushFloater(
              target.x,
              target.y - 74,
              -52,
              `+${Math.round(ev.amount! / Math.max(1, ev.targetIds.length))}`,
              '#6EE7B7',
              1.05,
              1.0
            );
          } else if (ev.type === 'shield') {
            spawnParticles(target.x, target.y - 28, '#38BDF8', 12, 95);
            pushFloater(
              target.x,
              target.y - 72,
              -42,
              `Escudo +${Math.round(ev.amount! / Math.max(1, ev.targetIds.length))}`,
              '#7DD3FC',
              1.0,
              0.82
            );
          } else {
            target.hitFlash = 0.12;
            target.scaleX = 0.86;
            target.scaleY = 1.14;
            const dmgShare = Math.round(ev.amount! / Math.max(1, ev.targetIds.length));
            if (actor) {
              beams.push({
                x1: actor.x,
                y1: actor.y - 34,
                x2: target.x,
                y2: target.y - 34,
                color: ev.type === 'supreme' ? '#F5D061' : actor.snap.accentColor,
                life: 0,
                maxLife: ev.type === 'supreme' ? 0.38 : 0.22,
                width: ev.type === 'supreme' ? 6.5 : ev.type === 'skill' ? 3.5 : 2.2,
                aoe: ev.targetIds.length > 1,
              });
            }
            spawnParticles(
              target.x,
              target.y - 32,
              ev.isCrit ? '#F5D061' : actor?.snap.accentColor ?? '#A78BFA',
              ev.type === 'supreme' ? 26 : ev.isCrit ? 18 : 9,
              ev.type === 'supreme' ? 240 : 150
            );
            if (ev.isCrit) trauma = Math.min(1, trauma + 0.24);
            pushFloater(
              target.x,
              target.y - 76,
              ev.isCrit ? -76 : -54,
              `${dmgShare}${ev.isCrit ? '!' : ''}`,
              ev.type === 'supreme' ? '#FCD34D' : ev.isCrit ? '#F59E0B' : target.snap.team === 'ally' ? '#FCA5A5' : '#F8FAFC',
              ev.isCrit ? 1.1 : 0.9,
              ev.type === 'supreme' ? 1.38 : ev.isCrit ? 1.24 : 1.0
            );
          }
        });
      }

      if (ev.type !== 'attack') {
        setRecentEvents((prev) => [ev, ...prev].slice(0, 4));
      }
    };

    const drawUnit = (u: VisualUnit, t: number) => {
      const isAlly = u.snap.team === 'ally';
      const dir = isAlly ? 1 : -1;
      const sway = Math.sin(t * 2.6 + u.snap.slotIndex * 1.4);
      const bob = u.hp > 0 ? sway * 2.6 : 0;
      const drawX = u.x;
      const drawY = u.y + bob;
      const r = u.snap.isBoss ? 36 : u.snap.isSummon ? 20 : 26;

      ctx.save();
      ctx.globalAlpha = Math.max(0, u.koAlpha);
      ctx.translate(drawX, drawY);
      ctx.scale(u.scaleX, u.scaleY);

      // Soft atmospheric ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.beginPath();
      ctx.ellipse(0, 5, r * 1.18, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eclipse floor aura sigil (gold halo when Supreme ready!)
      const supReady = u.energy >= 100 && isAlly;
      ctx.strokeStyle = supReady ? '#D4AF37' : u.snap.accentColor;
      ctx.globalAlpha = Math.max(0, u.koAlpha * (supReady ? 0.9 : 0.42));
      ctx.lineWidth = supReady ? 2.4 : 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 5, r * (supReady ? 1.35 : 1.22), 10, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Back aura glow for heroes and bosses
      if (u.hitFlash <= 0 && (supReady || u.snap.isBoss)) {
        const g = ctx.createRadialGradient(0, -r * 1.35, 6, 0, -r * 1.35, r * 1.9);
        g.addColorStop(0, supReady ? 'rgba(212,175,55,0.28)' : 'rgba(236,72,153,0.28)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, -r * 1.35, r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = Math.max(0, u.koAlpha);

      // Boss / Abyssal shadowy wings or spires behind body
      if (!isAlly && (u.snap.isBoss || u.snap.archetype === 'abissal' || u.snap.archetype === 'arcano')) {
        ctx.fillStyle = u.hitFlash > 0 ? '#FFFFFF' : 'rgba(30, 12, 48, 0.85)';
        ctx.strokeStyle = u.snap.accentColor;
        ctx.lineWidth = 1.4;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * r * 0.25, -r * 1.55);
          ctx.quadraticCurveTo(side * r * 1.45, -r * 2.55 + sway * 4, side * r * 1.65, -r * 1.0);
          ctx.quadraticCurveTo(side * r * 0.95, -r * 1.15, side * r * 0.35, -r * 0.85);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Flowing sculpted cloak / mantle with wind sway
      const capeGrad = ctx.createLinearGradient(0, -r * 1.75, 0, 4);
      if (u.hitFlash > 0) {
        capeGrad.addColorStop(0, '#FFFFFF');
        capeGrad.addColorStop(1, '#FFFFFF');
      } else if (isAlly) {
        capeGrad.addColorStop(0, '#16203A');
        capeGrad.addColorStop(0.55, '#0B1120');
        capeGrad.addColorStop(1, '#060912');
      } else {
        capeGrad.addColorStop(0, '#2B113F');
        capeGrad.addColorStop(1, '#0A0612');
      }
      ctx.fillStyle = capeGrad;
      ctx.strokeStyle = u.hitFlash > 0 ? '#FFFFFF' : u.snap.accentColor;
      ctx.lineWidth = u.snap.isBoss ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 1.62);
      ctx.quadraticCurveTo(-r * 0.95 - dir * sway * 4, -r * 0.65, -r * 0.88 - dir * 5, 3);
      ctx.lineTo(r * 0.72, 3);
      ctx.quadraticCurveTo(r * 0.78, -r * 0.75, r * 0.54, -r * 1.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner armored cuirass / shoulder pauldrons
      if (u.hitFlash <= 0) {
        ctx.fillStyle = isAlly ? '#1E293B' : '#241432';
        ctx.beginPath();
        ctx.moveTo(-r * 0.42, -r * 1.56);
        ctx.lineTo(r * 0.42, -r * 1.56);
        ctx.lineTo(r * 0.32, -r * 0.5);
        ctx.lineTo(0, -r * 0.32);
        ctx.lineTo(-r * 0.32, -r * 0.5);
        ctx.closePath();
        ctx.fill();

        // Gold / accent chevron sash & pauldrons
        ctx.fillStyle = u.snap.accentColor;
        ctx.globalAlpha = Math.max(0, u.koAlpha * 0.88);
        ctx.beginPath();
        ctx.ellipse(-r * 0.48, -r * 1.52, r * 0.22, r * 0.14, -0.35, 0, Math.PI * 2);
        ctx.ellipse(r * 0.48, -r * 1.52, r * 0.22, r * 0.14, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-r * 0.36, -r * 1.05, r * 0.72, 2.5);
        ctx.globalAlpha = Math.max(0, u.koAlpha);
      }

      // Detailed distinct weapons by class/archetype
      ctx.save();
      ctx.strokeStyle = u.snap.accentColor;
      ctx.fillStyle = u.snap.accentColor;
      const wx = dir * r * 0.62;
      const wy = -r * 1.1;
      if (isAlly) {
        if (u.snap.weaponType === 'staff') {
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(wx, 2);
          ctx.lineTo(wx + dir * 10, -r * 2.15);
          ctx.stroke();
          // Floating arcane crystal ring
          ctx.beginPath();
          ctx.arc(wx + dir * 10, -r * 2.25, 6.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#F5D061';
          ctx.beginPath();
          ctx.arc(wx + dir * 10, -r * 2.25, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (u.snap.weaponType === 'bow') {
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(wx, wy, r * 0.62, -Math.PI * 0.42, Math.PI * 0.42, false);
          ctx.stroke();
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(wx + 2, wy - r * 0.56);
          ctx.lineTo(wx + 2, wy + r * 0.56);
          ctx.stroke();
        } else if (u.snap.weaponType === 'daggers') {
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(wx - 4, wy + 4);
          ctx.lineTo(wx + dir * 20, wy - 14);
          ctx.moveTo(-wx, wy + 8);
          ctx.lineTo(-wx + dir * 14, wy - 8);
          ctx.stroke();
        } else if (u.snap.weaponType === 'grimoire' || u.snap.weaponType === 'relic') {
          const orbY = wy - 10 + Math.sin(t * 4) * 3.5;
          ctx.fillStyle = u.snap.accentColor;
          ctx.beginPath();
          ctx.moveTo(wx + dir * 10, orbY - 8);
          ctx.lineTo(wx + dir * 17, orbY);
          ctx.lineTo(wx + dir * 10, orbY + 8);
          ctx.lineTo(wx + dir * 3, orbY);
          ctx.closePath();
          ctx.fill();
        } else {
          // Broad ether blade with crossguard
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(wx, wy + 6);
          ctx.lineTo(wx + dir * r * 1.15, wy - r * 0.9);
          ctx.stroke();
          ctx.strokeStyle = '#F8FAFC';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(wx, wy + 6);
          ctx.lineTo(wx + dir * r * 1.12, wy - r * 0.86);
          ctx.stroke();
          ctx.strokeStyle = '#D4AF37';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(wx - dir * 5, wy);
          ctx.lineTo(wx + dir * 9, wy + 12);
          ctx.stroke();
        }
      } else {
        // Enemy jagged rift claw / spear
        ctx.lineWidth = u.snap.isBoss ? 3.8 : 2.4;
        ctx.beginPath();
        ctx.moveTo(wx, wy + 6);
        ctx.lineTo(wx + dir * r * 1.05, wy - r * 0.72);
        ctx.lineTo(wx + dir * r * 0.78, wy - r * 0.2);
        ctx.stroke();
      }
      ctx.restore();

      // Head / high-res portrait medallion
      const headY = -r * 2.12;
      const headR = r * 0.72;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, headY, headR, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = u.hitFlash > 0 ? '#FFFFFF' : '#0B1120';
      ctx.fill();

      const img = u.snap.portrait ? portraitCache[u.snap.portrait] : undefined;
      if (img && img.complete && img.naturalWidth > 0 && u.hitFlash <= 0) {
        ctx.clip();
        ctx.drawImage(img, -headR, headY - headR, headR * 2, headR * 2);
      } else if (u.hitFlash <= 0) {
        if (!isAlly) {
          // Menacing glowing enemy visor eyes inside dark hood
          ctx.fillStyle = u.snap.isBoss ? '#FCD34D' : u.snap.accentColor;
          ctx.beginPath();
          ctx.ellipse(-headR * 0.3, headY - 2, 3.8, 1.8, 0.25, 0, Math.PI * 2);
          ctx.ellipse(headR * 0.3, headY - 2, 3.8, 1.8, -0.25, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = u.snap.accentColor;
          ctx.font = `700 ${Math.round(headR * 0.85)}px var(--font-cinzel), Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(u.snap.name.slice(0, 1).toUpperCase(), 0, headY + 1);
        }
      }
      ctx.restore();

      // Boss crown crest
      if (u.snap.isBoss && u.hitFlash <= 0) {
        ctx.fillStyle = '#D4AF37';
        ctx.beginPath();
        ctx.moveTo(-14, headY - headR - 1);
        ctx.lineTo(-9, headY - headR - 12);
        ctx.lineTo(0, headY - headR - 5);
        ctx.lineTo(9, headY - headR - 12);
        ctx.lineTo(14, headY - headR - 1);
        ctx.closePath();
        ctx.fill();
      }

      // Outer head medallion ring
      ctx.strokeStyle = u.snap.isBoss ? '#D4AF37' : u.snap.accentColor;
      ctx.lineWidth = u.snap.isBoss ? 2.8 : 1.9;
      ctx.beginPath();
      ctx.arc(0, headY, headR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      // Health + ghost damage + shield + energy bars above unit
      if (u.hp > 0 || u.koAlpha > 0.15) {
        const barW = u.snap.isBoss ? 98 : 56;
        const barH = u.snap.isBoss ? 6 : 5;
        const bx = drawX - barW / 2;
        const by = drawY - r * 2.12 - headR - (u.snap.isBoss ? 26 : 16);

        // Unit name (short) for bosses
        if (u.snap.isBoss) {
          ctx.fillStyle = '#FCD34D';
          ctx.font = '600 10px var(--font-jakarta), sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(u.snap.name, drawX, by - 5);
        }

        // Bar frame
        ctx.fillStyle = 'rgba(6,9,18,0.88)';
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + (isAlly ? 5 : 2));

        // Ghost trailing HP bar
        const ghostRatio = Math.max(0, Math.min(1, u.ghostHp / u.snap.maxHp));
        ctx.fillStyle = 'rgba(248,113,113,0.65)';
        ctx.fillRect(bx, by, barW * ghostRatio, barH);

        // Actual HP bar
        const hpRatio = Math.max(0, Math.min(1, u.hp / u.snap.maxHp));
        ctx.fillStyle = isAlly ? '#10B981' : u.snap.isBoss ? '#EC4899' : '#E11D48';
        ctx.fillRect(bx, by, barW * hpRatio, barH);

        // Shield overlay
        if (u.shield > 0) {
          const shRatio = Math.max(0, Math.min(1, u.shield / u.snap.maxHp));
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(bx, by, barW * shRatio, 2);
        }

        // Energy bar for allies
        if (isAlly) {
          const enRatio = Math.max(0, Math.min(1, u.energy / u.snap.maxEnergy));
          ctx.fillStyle = enRatio >= 1 ? '#FCD34D' : '#8B5CF6';
          ctx.fillRect(bx, by + barH + 1, barW * enRatio, 2.5);
        }
      }
    };

    let rafId = 0;
    let lastTs = performance.now();

    const loop = (ts: number) => {
      rafId = requestAnimationFrame(loop);
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(rawDt, 0.05);
      ambientTime += dt;

      // Decay screen shake & banners in real dt even during hitstop
      trauma = Math.max(0, trauma - dt * 2.4);
      if (bannerTimer > 0) {
        bannerTimer -= dt;
        if (bannerTimer <= 0) setSupremeBanner(null);
      }

      if (hitstop > 0) {
        hitstop -= dt;
      } else if (!pausedRef.current && simRef.current && !completed) {
        const simDt = dt * speedRef.current;
        simTime += simDt;
        const sim = simRef.current;

        while (eventIdx < sim.events.length && sim.events[eventIdx].time <= simTime) {
          applyEvent(sim.events[eventIdx], sim);
          eventIdx++;
        }

        if (eventIdx >= sim.events.length && simTime >= sim.duration + 0.55) {
          completed = true;
          onCompleteRef.current(sim);
        }
      }

      // Animate unit springs
      for (const u of Object.values(units)) {
        u.ghostHp += (u.hp - u.ghostHp) * Math.min(1, dt * 4.5);
        u.scaleX += (1 - u.scaleX) * Math.min(1, dt * 11);
        u.scaleY += (1 - u.scaleY) * Math.min(1, dt * 11);
        if (u.hitFlash > 0) u.hitFlash -= dt;
        if (u.hp <= 0) {
          u.koAlpha = Math.max(0, u.koAlpha - dt * 2.1);
        }
        if (u.lungeT > 0) {
          u.lungeT -= dt;
          const p = Math.sin(Math.min(1, u.lungeT / 0.28) * Math.PI);
          u.x = u.baseX + (u.lungeTargetX - u.baseX) * 0.28 * p;
          u.y = u.baseY + (u.lungeTargetY - u.baseY) * 0.28 * p;
        } else {
          u.x = u.baseX;
          u.y = u.baseY;
        }
      }

      // Shake transform
      const shake = trauma * trauma * 10;
      const sx = (Math.random() * 2 - 1) * shake;
      const sy = (Math.random() * 2 - 1) * shake;

      ctx.save();
      ctx.clearRect(0, 0, width, height);
      ctx.translate(sx, sy);

      // Draw Arena Background with subtle parallax breathing
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        const imgAspect = bgImg.naturalWidth / bgImg.naturalHeight;
        const canAspect = width / height;
        let dw = width + 24;
        let dh = height + 24;
        let dx = -12 + Math.sin(ambientTime * 0.25) * 8;
        let dy = -12;
        if (canAspect > imgAspect) {
          dh = dw / imgAspect;
          dy = (height - dh) * 0.52;
        } else {
          dw = dh * imgAspect;
          dx = (width - dw) * 0.5 + Math.sin(ambientTime * 0.25) * 8;
        }
        ctx.drawImage(bgImg, dx, dy, dw, dh);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#090f20');
        grad.addColorStop(1, '#18102d');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Atmospheric grounding gradient
      const floorGrad = ctx.createLinearGradient(0, height * 0.45, 0, height);
      floorGrad.addColorStop(0, 'rgba(6,9,18,0.08)');
      floorGrad.addColorStop(1, 'rgba(6,9,18,0.68)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 0, width, height);

      // Ambient floating embers
      for (const e of embers) {
        e.y -= e.vy * dt;
        e.x += e.vx * dt;
        if (e.y < -0.05) {
          e.y = 1.05;
          e.x = Math.random();
        }
        ctx.globalAlpha = e.alpha;
        ctx.fillStyle = e.hue;
        ctx.beginPath();
        ctx.arc(e.x * width, e.y * height, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Sort units back-to-front by Y depth
      const sorted = Object.values(units).sort((a, b) => a.y - b.y);
      for (const u of sorted) {
        drawUnit(u, ambientTime);
      }

      // Attack beams & AoE rings
      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          beams.splice(i, 1);
          continue;
        }
        const a = 1 - b.life / b.maxLife;
        ctx.save();
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        if (b.aoe) {
          ctx.beginPath();
          ctx.arc(b.x2, b.y2, 22 + (1 - a) * 42, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Pooled particles
      for (const p of particles) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 190 * dt;
        const a = 1 - p.life / p.maxLife;
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating damage / heal numbers
      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          floaters.splice(i, 1);
          continue;
        }
        f.y += f.vy * dt;
        f.vy *= 0.94;
        const a = 1 - Math.pow(f.life / f.maxLife, 1.8);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = `700 ${Math.round(16 * f.scale)}px var(--font-mono), monospace`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(6,9,18,0.92)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [simulation, arenaBg]);

  return (
    <div className="space-y-3">
      {/* Isolated Battle Viewport */}
      <div
        ref={containerRef}
        className="relative w-full h-[360px] sm:h-[430px] lg:h-[470px] rounded-lg overflow-hidden border border-slate-800/80 bg-[#070b15]"
      >
        <canvas
          ref={canvasRef}
          data-testid="battle-canvas"
          className="block w-full h-full"
        />

        {/* Non-blocking corner overlay */}
        <div className="pointer-events-none fixed-none absolute inset-0 flex flex-col justify-between p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="bg-[#060912]/80 px-3 py-1.5 rounded-md border border-slate-700/50">
              <div className="text-[11px] text-amber-300 font-medium leading-none">
                {simulation?.riftName ?? 'Preparando Fenda'}
              </div>
              <div className="text-[11px] text-slate-300 font-mono tabular-nums mt-1">
                {waveLabel}
              </div>
            </div>

            {replayPaused && (
              <div className="bg-[#060912]/85 px-3 py-1.5 rounded-md border border-amber-400/50 text-xs font-medium text-amber-200">
                Pausado
              </div>
            )}
          </div>

          {/* Supreme skill cast banner */}
          {supremeBanner && (
            <div className="self-center mb-3 px-5 py-2 rounded-md bg-[#090d1b]/90 border border-amber-400/70 text-center">
              <div className="text-[10px] tracking-widest text-amber-300 font-medium">
                {supremeBanner.actor}
              </div>
              <div className="font-display text-base sm:text-lg font-semibold text-slate-100">
                {supremeBanner.skill}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tactical Playback Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-[#0d1323] border border-slate-800/80">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setReplayPaused((p) => !p);
              sound.playClick();
            }}
            aria-label={replayPaused ? 'Retomar batalha' : 'Pausar batalha'}
            className="px-3 py-1.5 rounded-md bg-[#141c31] hover:bg-[#1e2945] border border-slate-700/70 text-slate-100 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {replayPaused ? <Play className="w-3.5 h-3.5 text-amber-300" /> : <Pause className="w-3.5 h-3.5 text-slate-300" />}
            <span>{replayPaused ? 'Retomar' : 'Pausar'}</span>
          </button>

          <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#070b14] border border-slate-800">
            {([1, 2, 3] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => {
                  onSpeedChange(spd);
                  sound.playClick();
                }}
                className={`px-2.5 py-1 rounded text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  playbackSpeed === spd
                    ? 'bg-[#D4AF37] text-[#060912]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onRestartBattle();
            }}
            className="px-3 py-1.5 rounded-md bg-[#141c31] hover:bg-[#1e2945] border border-slate-700/70 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Recomeçar</span>
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            className="hidden sm:flex px-2.5 py-1.5 rounded-md text-xs text-slate-400 hover:text-slate-200 items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>
        </div>

        {/* Live concise battle event feed */}
        <div className="flex-1 min-w-[200px] flex items-center justify-end gap-3 overflow-hidden">
          {recentEvents[0] ? (
            <span className="text-xs text-slate-300 truncate">
              {recentEvents[0].note}
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              Combate automático em andamento
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
