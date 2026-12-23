import {
  ASSETS,
  getEnemyById,
  getEquipmentById,
  getHunterById,
  getRiftById,
  getSkillsForClass,
} from '@/src/game/content/data';
import {
  RULES_VERSION,
  WORLD_BOSS_ENCOUNTER_HP,
  computeUnitStats,
} from '@/src/game/formulas/stats';
import type {
  AIPriority,
  ArenaOpponent,
  CombatEvent,
  CombatSimulationResult,
  CombatUnitSnapshot,
  EnemyDef,
  GameSaveState,
  HunterClass,
  LinePosition,
  SkillDef,
} from '@/src/types/game';

/** Deterministic seeded PRNG (Mulberry32) so server and replay match strictly */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SimUnit extends CombatUnitSnapshot {
  actionTimer: number;
  cooldowns: Record<string, number>;
  armorBreakTimer: number;
  critBuffTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  burnDamage: number;
  burnSourceId?: string;
  burnSourceName?: string;
  skillLevel: number;
  skills: SkillDef[];
  passiveBonus: {
    critDmgBonus: number;
    energyResonance: boolean;
    summonBoost: boolean;
    harmonyAura: boolean;
  };
  enemySkill?: { name: string; multiplier: number; aoe: boolean };
}

function cloneSnapshot(u: SimUnit): CombatUnitSnapshot {
  return {
    uid: u.uid,
    defId: u.defId,
    name: u.name,
    team: u.team,
    line: u.line,
    slotIndex: u.slotIndex,
    hunterClass: u.hunterClass,
    archetype: u.archetype,
    weaponType: u.weaponType,
    accentColor: u.accentColor,
    secondaryColor: u.secondaryColor,
    portrait: u.portrait,
    isBoss: u.isBoss,
    isSummon: u.isSummon,
    maxHp: u.maxHp,
    hp: Math.round(u.hp),
    shield: Math.round(u.shield),
    energy: Math.round(u.energy),
    maxEnergy: u.maxEnergy,
    atk: u.atk,
    def: u.def,
    spd: u.spd,
    crit: u.crit,
    aiPriority: u.aiPriority,
    alive: u.alive,
  };
}

function snapshotMaps(allUnits: SimUnit[]) {
  const hpAfter: Record<string, number> = {};
  const shieldAfter: Record<string, number> = {};
  const energyAfter: Record<string, number> = {};
  for (const u of allUnits) {
    hpAfter[u.uid] = Math.max(0, Math.round(u.hp));
    shieldAfter[u.uid] = Math.max(0, Math.round(u.shield));
    energyAfter[u.uid] = Math.max(0, Math.round(u.energy));
  }
  return { hpAfter, shieldAfter, energyAfter };
}

export function buildAllyUnits(save: GameSaveState): SimUnit[] {
  const result: SimUnit[] = [];
  const seenUnitIds = new Set<string>();
  for (const slot of save.formation) {
    if (!slot.unitId || seenUnitIds.has(slot.unitId)) continue;
    const prog = save.units[slot.unitId];
    if (!prog || !prog.unlocked) continue;
    seenUnitIds.add(slot.unitId);

    const isProtag = slot.unitId === 'protagonist';
    const def = isProtag ? undefined : getHunterById(slot.unitId);
    const hunterClass: HunterClass = isProtag
      ? save.protagonist.primaryClass
      : def?.hunterClass ?? 'Guerreiro';
    const baseStats = computeUnitStats(
      prog,
      save.inventory,
      save.protagonist.primaryClass,
      save.organization.facilities.forja
    );
    // Apply class passive stat bonuses (GDD / ECLIPSE 1.1)
    const stats = { ...baseStats };
    if (hunterClass === 'Guerreiro' && slot.line === 'front') {
      stats.def = Math.round(stats.def * 1.12);
    }
    if (hunterClass === 'Assassino') {
      stats.crit = Math.min(95, stats.crit + 8);
    }
    if (hunterClass === 'Arqueiro') {
      stats.spd = Math.round(stats.spd + 10);
    }

    const classSkills = getSkillsForClass(hunterClass);

    const cloakAccentMap = {
      Dourado: '#D4AF37',
      Violeta: '#8B5CF6',
      Cobalto: '#38BDF8',
      Obsidiana: '#94A3B8',
    } as const;

    const weaponByClass: Record<HunterClass, SimUnit['weaponType']> = {
      Guerreiro: 'blade',
      Assassino: 'daggers',
      Mago: 'staff',
      Arqueiro: 'bow',
      Suporte: 'relic',
      Invocador: 'grimoire',
    };

    result.push({
      uid: slot.unitId,
      defId: slot.unitId,
      name: isProtag ? save.protagonist.name : def?.name ?? 'Caçador',
      team: 'ally',
      line: slot.line,
      slotIndex: slot.slotIndex,
      hunterClass,
      weaponType: isProtag ? weaponByClass[hunterClass] : def?.weaponType ?? 'blade',
      accentColor: isProtag ? cloakAccentMap[save.protagonist.cloakAccent] : def?.accentColor ?? '#D4AF37',
      secondaryColor: isProtag ? '#8B5CF6' : def?.secondaryColor ?? '#6366F1',
      portrait: isProtag ? ASSETS.portraitVanguard : def?.portrait,
      isBoss: false,
      maxHp: stats.hp,
      hp: stats.hp,
      shield: 0,
      energy: 25,
      maxEnergy: 100,
      atk: stats.atk,
      def: stats.def,
      spd: stats.spd,
      crit: stats.crit,
      aiPriority: prog.aiPriority,
      alive: true,
      actionTimer: Math.max(0.25, 1.35 - stats.spd / 220),
      cooldowns: {},
      armorBreakTimer: 0,
      critBuffTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      burnDamage: 0,
      skillLevel: prog.skillLevel,
      skills: classSkills,
      passiveBonus: {
        critDmgBonus: hunterClass === 'Assassino' ? 0.15 : 0,
        energyResonance: hunterClass === 'Mago',
        summonBoost: hunterClass === 'Invocador',
        harmonyAura: hunterClass === 'Suporte',
      },
    });
  }
  return result;
}

function buildEnemyWave(enemyIds: string[], waveIdx: number, scale = 1): SimUnit[] {
  return enemyIds.map((eid, i) => {
    const def: EnemyDef = getEnemyById(eid) ?? getEnemyById('e_rato')!;
    const line: LinePosition =
      def.archetype === 'arcano' || def.archetype === 'atirador' ? 'back' : 'front';
    const hp = Math.round(def.baseStats.hp * scale);
    const atk = Math.round(def.baseStats.atk * scale);
    const defense = Math.round(def.baseStats.def * scale);
    return {
      uid: `enemy_w${waveIdx}_${i}_${def.id}`,
      defId: def.id,
      name: def.name,
      team: 'enemy',
      line,
      slotIndex: i,
      archetype: def.archetype,
      accentColor: def.accentColor,
      isBoss: def.isBoss,
      maxHp: hp,
      hp,
      shield: 0,
      energy: 0,
      maxEnergy: 100,
      atk,
      def: defense,
      spd: def.baseStats.spd,
      crit: def.baseStats.crit,
      aiPriority: 'focus_threat',
      alive: true,
      actionTimer: 0.55 + i * 0.14 + Math.max(0.15, 0.9 - def.baseStats.spd / 220),
      cooldowns: {},
      armorBreakTimer: 0,
      critBuffTimer: 0,
      burnTimer: 0,
      burnTickTimer: 0,
      burnDamage: 0,
      skillLevel: 1,
      skills: [],
      passiveBonus: {
        critDmgBonus: 0,
        energyResonance: false,
        summonBoost: false,
        harmonyAura: false,
      },
      enemySkill: {
        name: def.skillName,
        multiplier: def.skillMultiplier,
        aoe: def.skillAoe,
      },
    };
  });
}

function selectEnemyTarget(actor: SimUnit, livingOpponents: SimUnit[], priority: AIPriority): SimUnit {
  if (livingOpponents.length === 1) return livingOpponents[0];
  // Front-line protection rule: ranged/assassins can bypass front line on focus_threat
  const frontLine = livingOpponents.filter((u) => u.line === 'front');
  const pool =
    frontLine.length > 0 &&
    priority !== 'focus_threat' &&
    actor.hunterClass !== 'Assassino' &&
    actor.hunterClass !== 'Arqueiro'
      ? frontLine
      : livingOpponents;

  if (priority === 'focus_threat') {
    return [...pool].sort((a, b) => b.atk - a.atk)[0];
  }
  if (priority === 'protect_ally') {
    return [...pool].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  }
  return pool[0];
}

function applyDamage(
  attacker: SimUnit,
  target: SimUnit,
  multiplier: number,
  rng: () => number
): { damage: number; isCrit: boolean; blocked: number } {
  const skillBoost = 1 + (attacker.skillLevel - 1) * 0.05;
  const resonanceBoost = attacker.passiveBonus.energyResonance
    ? 1 + (attacker.energy / attacker.maxEnergy) * 0.18
    : 1;
  const effectiveDef = target.armorBreakTimer > 0 ? target.def * 0.72 : target.def;
  const mitigation = 100 / (100 + effectiveDef * 1.15);
  const critChance = attacker.crit + (attacker.critBuffTimer > 0 ? 20 : 0);
  const isCrit = rng() * 100 < critChance;
  const variance = 0.92 + rng() * 0.16;

  let raw = attacker.atk * multiplier * skillBoost * resonanceBoost * mitigation * variance;
  if (isCrit) raw *= 1.55 + attacker.passiveBonus.critDmgBonus;
  const finalDmg = Math.max(8, Math.round(raw));

  let remaining = finalDmg;
  let blocked = 0;
  if (target.shield > 0) {
    blocked = Math.min(target.shield, remaining);
    target.shield -= blocked;
    remaining -= blocked;
  }
  target.hp = Math.max(0, target.hp - remaining);
  if (target.hp === 0) target.alive = false;
  target.energy = Math.min(target.maxEnergy, target.energy + 8);
  return { damage: finalDmg, isCrit, blocked };
}

function chooseAllyAction(actor: SimUnit, livingAllies: SimUnit[], livingEnemies: SimUnit[]): SkillDef {
  const supreme = actor.skills.find((s) => s.kind === 'supreme');
  const actives = actor.skills.filter((s) => s.kind === 'active');
  const basic = actor.skills.find((s) => s.kind === 'basic') ?? actor.skills[0];

  const lowestAllyRatio = Math.min(...livingAllies.map((a) => a.hp / a.maxHp));
  const readyActives = actives.filter((s) => (actor.cooldowns[s.id] ?? 0) <= 0);
  const hasBoss = livingEnemies.some((e) => e.isBoss);

  // Respect player AI priority: heal_low triggers < 78%; other roles only override in emergency (< 45%)
  if (actor.aiPriority === 'heal_low' || (actor.hunterClass === 'Suporte' && lowestAllyRatio < 0.45)) {
    const healOrShield = readyActives.find((s) => s.effect === 'heal' || s.effect === 'shield');
    if (healOrShield && lowestAllyRatio < 0.78) return healOrShield;
  }

  // Trigger supreme according to AI priority
  if (supreme && actor.energy >= supreme.energyCost) {
    const shouldCastSupreme =
      actor.aiPriority === 'supreme_ready' ||
      (actor.aiPriority === 'aoe_cluster' && (livingEnemies.length >= 2 || hasBoss)) ||
      (actor.aiPriority === 'heal_low' && lowestAllyRatio <= 0.75) ||
      (actor.aiPriority === 'protect_ally' && lowestAllyRatio <= 0.65) ||
      (actor.aiPriority === 'focus_threat' && (hasBoss || livingEnemies.length >= 1));

    if (shouldCastSupreme) {
      if (actor.hunterClass === 'Suporte' && lowestAllyRatio > 0.85 && actor.aiPriority === 'heal_low') {
        // Save support supreme until team actually needs healing
      } else {
        return supreme;
      }
    }
  }

  // Priority: AoE against multiple enemies
  if (actor.aiPriority === 'aoe_cluster' && livingEnemies.length >= 2) {
    const aoeSkill = readyActives.find((s) => s.targetType === 'aoe');
    if (aoeSkill) return aoeSkill;
  }

  // Priority: protect_ally favors shield/heal when someone drops below 70%
  if (actor.aiPriority === 'protect_ally' && lowestAllyRatio < 0.7) {
    const defensive = readyActives.find((s) => s.effect === 'shield' || s.effect === 'heal');
    if (defensive) return defensive;
  }

  // Any ready active skill
  if (readyActives.length > 0) {
    return readyActives[0];
  }

  return basic;
}

export function simulateCombat(params: {
  save: GameSaveState;
  riftId: string;
  seed: number;
  mode?: 'rift' | 'arena' | 'world_boss';
  arenaOpponent?: ArenaOpponent;
}): CombatSimulationResult {
  const { save, riftId, seed, mode = 'rift', arenaOpponent } = params;
  const rng = createRng(seed);
  const allies = buildAllyUnits(save);

  const rift = getRiftById(riftId) ?? getRiftById('rift_1')!;
  let waves: SimUnit[][] = [];
  let title = rift.name;

  if (mode === 'arena' && arenaOpponent) {
    title = `Arena · ${arenaOpponent.commanderName}`;
    const oppUnits: SimUnit[] = arenaOpponent.formation.map((f, idx) => {
      const def = getHunterById(f.unitId)!;
      const mult = 1 + (f.level - 1) * 0.085;
      const maxHp = Math.round(def.baseStats.hp * mult * 1.15);
      return {
        uid: `arena_${idx}_${def.id}`,
        defId: def.id,
        name: def.name,
        team: 'enemy',
        line: f.line,
        slotIndex: idx,
        hunterClass: def.hunterClass,
        archetype: f.line === 'front' ? 'guardiao' : 'arcano',
        accentColor: def.accentColor,
        portrait: def.portrait,
        isBoss: false,
        maxHp,
        hp: maxHp,
        shield: 0,
        energy: 20,
        maxEnergy: 100,
        atk: Math.round(def.baseStats.atk * mult * 0.92),
        def: Math.round(def.baseStats.def * mult),
        spd: def.baseStats.spd,
        crit: def.baseStats.crit,
        aiPriority: 'focus_threat',
        alive: true,
        actionTimer: 0.45 + idx * 0.14,
        cooldowns: {},
        armorBreakTimer: 0,
        critBuffTimer: 0,
        burnTimer: 0,
        burnTickTimer: 0,
        burnDamage: 0,
        skillLevel: Math.max(1, Math.min(5, Math.floor(f.level / 5))),
        skills: getSkillsForClass(def.hunterClass),
        passiveBonus: {
          critDmgBonus: def.hunterClass === 'Assassino' ? 0.15 : 0,
          energyResonance: def.hunterClass === 'Mago',
          summonBoost: def.hunterClass === 'Invocador',
          harmonyAura: def.hunterClass === 'Suporte',
        },
        enemySkill: {
          name: getSkillsForClass(def.hunterClass)[1]?.name ?? 'Golpe Tático',
          multiplier: 1.45,
          aoe: def.hunterClass === 'Mago' || def.hunterClass === 'Arqueiro',
        },
      };
    });
    waves = [oppUnits];
  } else if (mode === 'world_boss') {
    title = `Chefe Mundial · ${save.worldBoss.name}`;
    const boss = buildEnemyWave(['boss_arconte'], 0, 1.35);
    boss[0].maxHp = WORLD_BOSS_ENCOUNTER_HP;
    boss[0].hp = WORLD_BOSS_ENCOUNTER_HP;
    waves = [boss];
  } else {
    waves = rift.waves.map((w, idx) => buildEnemyWave(w, idx, 1));
  }

  const initialAllies = allies.map(cloneSnapshot);
  const waveEnemies = waves.map((w) => w.map(cloneSnapshot));

  const events: CombatEvent[] = [];
  const damageByUnit: Record<string, number> = {};
  let totalDamageDealt = 0;
  let totalHealingDone = 0;
  let seq = 0;
  let currentTime = 0;
  let waveIdx = 0;
  let summonsCount = 0;

  const emit = (ev: Omit<CombatEvent, 'seq' | 'time' | 'wave'>) => {
    const activeAll = [...allies, ...(waves[waveIdx] ?? [])];
    events.push({
      ...ev,
      seq: seq++,
      time: Number(currentTime.toFixed(2)),
      wave: waveIdx,
      ...snapshotMaps(activeAll),
    });
  };

  emit({
    type: 'wave_start',
    targetIds: waves[0]?.map((e) => e.uid) ?? [],
    note: mode === 'world_boss' ? 'Chefe Mundial surgiu!' : `Onda 1/${waves.length} iniciada`,
  });

  const stepDt = 0.1;
  const maxDuration = mode === 'world_boss' ? 42 : 75;
  let victory = false;

  while (currentTime < maxDuration) {
    currentTime += stepDt;
    const currentWave = waves[waveIdx];
    const livingAllies = allies.filter((u) => u.alive);
    const livingEnemies = currentWave.filter((u) => u.alive);

    if (livingAllies.length === 0) {
      victory = false;
      emit({
        type: 'defeat',
        targetIds: [],
        note: 'Equipe derrotada na Fenda.',
      });
      break;
    }

    if (livingEnemies.length === 0) {
      if (waveIdx + 1 < waves.length) {
        waveIdx++;
        // Small between-wave recovery
        for (const a of livingAllies) {
          a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.12));
          a.energy = Math.min(a.maxEnergy, a.energy + 12);
        }
        emit({
          type: 'wave_start',
          targetIds: waves[waveIdx].map((e) => e.uid),
          note: `Onda ${waveIdx + 1}/${waves.length} iniciada`,
        });
        continue;
      } else {
        victory = true;
        emit({
          type: 'victory',
          targetIds: [],
          note: 'Fenda concluída com sucesso!',
        });
        break;
      }
    }

    // Tick timers & burn DOT (deals real damage every 1.0s)
    const activeActors = [...livingAllies, ...livingEnemies];
    const hasSupportHarmony = livingAllies.some((a) => a.passiveBonus.harmonyAura);
    for (const u of activeActors) {
      u.actionTimer -= stepDt;
      if (u.armorBreakTimer > 0) u.armorBreakTimer -= stepDt;
      if (u.critBuffTimer > 0) u.critBuffTimer -= stepDt;
      if (u.burnTimer > 0 && u.alive) {
        u.burnTimer = Math.max(0, u.burnTimer - stepDt);
        u.burnTickTimer -= stepDt;
        if (u.burnTickTimer <= 0 && u.burnDamage > 0) {
          u.burnTickTimer = 1.0;
          const dotDmg = Math.max(12, Math.round(u.burnDamage));
          let rem = dotDmg;
          if (u.shield > 0) {
            const blk = Math.min(u.shield, rem);
            u.shield -= blk;
            rem -= blk;
          }
          u.hp = Math.max(0, u.hp - rem);
          if (u.hp === 0) u.alive = false;
          if (u.burnSourceId && u.team === 'enemy') {
            damageByUnit[u.burnSourceId] = (damageByUnit[u.burnSourceId] ?? 0) + dotDmg;
            totalDamageDealt += dotDmg;
          }
          emit({
            type: 'skill',
            actorId: u.burnSourceId,
            actorName: u.burnSourceName ?? 'Queimadura',
            targetIds: [u.uid],
            skillName: 'Queimadura Etérea',
            amount: dotDmg,
            note: `${u.name} sofreu ${dotDmg} de queimadura`,
          });
          if (!u.alive) {
            emit({
              type: 'ko',
              actorId: u.burnSourceId,
              actorName: u.name,
              targetIds: [u.uid],
              note: `${u.name} sucumbiu à queimadura`,
            });
          }
        }
      }
      for (const sid of Object.keys(u.cooldowns)) {
        if (u.cooldowns[sid] > 0) u.cooldowns[sid] = Math.max(0, u.cooldowns[sid] - stepDt);
      }
    }

    // Sort actors ready to act by speed desc with stable uid tie-breaker
    const ready = activeActors
      .filter((u) => u.alive && u.actionTimer <= 0)
      .sort((a, b) => b.spd - a.spd || a.uid.localeCompare(b.uid));

    for (const actor of ready) {
      if (!actor.alive) continue;
      const alliesNow = allies.filter((u) => u.alive);
      const enemiesNow = currentWave.filter((u) => u.alive);
      if (alliesNow.length === 0 || enemiesNow.length === 0) break;

      // Reset action timer based on speed
      actor.actionTimer = Math.max(0.75, 1.85 - actor.spd / 165);

      if (actor.team === 'ally') {
        const skill = chooseAllyAction(actor, alliesNow, enemiesNow);
        const harmonyBonus = hasSupportHarmony && !actor.isSummon ? 3 : 0;
        if (skill.kind === 'supreme') {
          actor.energy = 0;
        } else {
          actor.energy = Math.min(actor.maxEnergy, actor.energy + skill.energyGain + harmonyBonus);
        }
        if (skill.cooldown > 0) actor.cooldowns[skill.id] = skill.cooldown;

        if (skill.targetType === 'ally_low' || skill.targetType === 'all_allies') {
          const targets =
            skill.targetType === 'all_allies'
              ? alliesNow
              : [[...alliesNow].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]];

          let totalAmt = 0;
          for (const t of targets) {
            if (skill.effect === 'heal') {
              const healAmt = Math.round(actor.atk * (skill.effectValue ?? 1.5) * (1 + (actor.skillLevel - 1) * 0.06));
              t.hp = Math.min(t.maxHp, t.hp + healAmt);
              totalAmt += healAmt;
              totalHealingDone += healAmt;
            } else {
              const shieldAmt = Math.round(actor.atk * (skill.effectValue ?? 1.2) * (1 + (actor.skillLevel - 1) * 0.05));
              t.shield = Math.min(t.maxHp, t.shield + shieldAmt);
              totalAmt += shieldAmt;
            }
          }
          emit({
            type: skill.kind === 'supreme' ? 'supreme' : skill.effect === 'heal' ? 'heal' : 'shield',
            actorId: actor.uid,
            actorName: actor.name,
            targetIds: targets.map((t) => t.uid),
            skillName: skill.name,
            amount: totalAmt,
            note: `${actor.name} usou ${skill.name}`,
          });
        } else if (skill.targetType === 'summon' && allies.filter((a) => a.isSummon && a.alive).length < 2) {
          summonsCount++;
          const summonUid = `summon_${summonsCount}`;
          const summonMult = actor.passiveBonus.summonBoost ? 1.25 : 1;
          const summonHp = Math.round(actor.maxHp * 0.55 * summonMult);
          const summonUnit: SimUnit = {
            uid: summonUid,
            defId: 'summon_wraith',
            name: 'Espectro de Éter',
            team: 'ally',
            line: 'front',
            slotIndex: 4 + summonsCount,
            hunterClass: 'Assassino',
            weaponType: 'daggers',
            accentColor: '#C084FC',
            secondaryColor: '#38BDF8',
            isBoss: false,
            isSummon: true,
            maxHp: summonHp,
            hp: summonHp,
            shield: 0,
            energy: 0,
            maxEnergy: 100,
            atk: Math.round(actor.atk * 0.72 * summonMult),
            def: Math.round(actor.def * 0.65),
            spd: 118,
            crit: 15,
            aiPriority: 'focus_threat',
            alive: true,
            actionTimer: 0.7,
            cooldowns: {},
            armorBreakTimer: 0,
            critBuffTimer: 0,
            burnTimer: 0,
            burnTickTimer: 0,
            burnDamage: 0,
            skillLevel: 1,
            skills: getSkillsForClass('Assassino').slice(0, 1),
            passiveBonus: {
              critDmgBonus: 0,
              energyResonance: false,
              summonBoost: false,
              harmonyAura: false,
            },
          };
          allies.push(summonUnit);
          emit({
            type: 'summon',
            actorId: actor.uid,
            actorName: actor.name,
            targetIds: [summonUid],
            skillName: skill.name,
            summonUnit: cloneSnapshot(summonUnit),
            note: `${actor.name} conjurou Espectro de Éter`,
          });
        } else {
          // Offensive attack / skill / supreme
          const targets =
            skill.targetType === 'aoe'
              ? enemiesNow
              : [selectEnemyTarget(actor, enemiesNow, actor.aiPriority)];

          let sumDmg = 0;
          let anyCrit = false;
          const koList: SimUnit[] = [];

          for (const t of targets) {
            const res = applyDamage(actor, t, skill.powerMultiplier, rng);
            sumDmg += res.damage;
            anyCrit = anyCrit || res.isCrit;
            if (skill.effect === 'armor_break') t.armorBreakTimer = 4.5;
            if (skill.effect === 'burn') {
              t.burnTimer = 4.0;
              t.burnTickTimer = 1.0;
              t.burnDamage = Math.max(t.burnDamage, Math.round(actor.atk * (skill.effectValue ?? 0.22)));
              t.burnSourceId = actor.uid;
              t.burnSourceName = actor.name;
            }
            if (skill.effect === 'crit_buff') actor.critBuffTimer = 4.5;
            if (!t.alive) koList.push(t);
          }

          damageByUnit[actor.uid] = (damageByUnit[actor.uid] ?? 0) + sumDmg;
          totalDamageDealt += sumDmg;

          emit({
            type: skill.kind === 'supreme' ? 'supreme' : skill.kind === 'active' ? 'skill' : 'attack',
            actorId: actor.uid,
            actorName: actor.name,
            targetIds: targets.map((t) => t.uid),
            skillName: skill.name,
            amount: sumDmg,
            isCrit: anyCrit,
            note: `${actor.name} · ${skill.name} (${sumDmg}${anyCrit ? '!' : ''})`,
          });

          for (const dead of koList) {
            emit({
              type: 'ko',
              actorId: actor.uid,
              actorName: dead.name,
              targetIds: [dead.uid],
              note: `${dead.name} foi eliminado`,
            });
          }
        }
      } else {
        // Enemy turn
        const useSkill = actor.enemySkill && actor.energy >= 60;
        if (useSkill) {
          actor.energy = 0;
        } else {
          actor.energy = Math.min(100, actor.energy + 25);
        }

        const targets =
          useSkill && actor.enemySkill?.aoe
            ? alliesNow
            : [selectEnemyTarget(actor, alliesNow, actor.archetype === 'espreitador' ? 'focus_threat' : 'protect_ally')];

        let sumDmg = 0;
        let anyCrit = false;
        const koList: SimUnit[] = [];

        for (const t of targets) {
          const mult = useSkill ? actor.enemySkill!.multiplier : 1.0;
          const res = applyDamage(actor, t, mult, rng);
          sumDmg += res.damage;
          anyCrit = anyCrit || res.isCrit;
          if (!t.alive) koList.push(t);
        }

        emit({
          type: useSkill ? 'skill' : 'attack',
          actorId: actor.uid,
          actorName: actor.name,
          targetIds: targets.map((t) => t.uid),
          skillName: useSkill ? actor.enemySkill!.name : 'Ataque',
          amount: sumDmg,
          isCrit: anyCrit,
          note: `${actor.name} · ${useSkill ? actor.enemySkill!.name : 'Ataque'} (${sumDmg})`,
        });

        for (const dead of koList) {
          emit({
            type: 'ko',
            actorId: actor.uid,
            actorName: dead.name,
            targetIds: [dead.uid],
            note: `${dead.name} caiu em combate`,
          });
        }
      }
    }
  }

  // World Boss always completes after duration and records damage dealt
  if (mode === 'world_boss' && currentTime >= maxDuration) {
    victory = true;
    emit({
      type: 'victory',
      targetIds: [],
      note: `Tempo encerrado · ${totalDamageDealt.toLocaleString('pt-BR')} de dano registrado!`,
    });
  } else if (currentTime >= maxDuration && !events.some((e) => e.type === 'victory' || e.type === 'defeat')) {
    victory = false;
    emit({
      type: 'defeat',
      targetIds: [],
      note: 'Tempo limite da Fenda esgotado.',
    });
  }

  // Find MVP
  let mvpUnitName = allies[0]?.name ?? 'Comandante';
  let topDmg = -1;
  for (const a of initialAllies) {
    const d = damageByUnit[a.uid] ?? 0;
    if (d > topDmg) {
      topDmg = d;
      mvpUnitName = a.name;
    }
  }

  // Compute server-validated rewards
  let rewards: CombatSimulationResult['rewards'] = {
    gold: 0,
    ether: 0,
    materials: 0,
    xp: 0,
    reputation: 0,
  };

  if (mode === 'arena') {
    rewards = victory
      ? { gold: 320, ether: 90, materials: 20, xp: 200, reputation: 45 }
      : { gold: 80, ether: 20, materials: 6, xp: 75, reputation: 10 };
  } else if (mode === 'world_boss') {
    rewards = {
      gold: Math.round(280 + totalDamageDealt * 0.08),
      ether: Math.round(65 + totalDamageDealt * 0.015),
      materials: Math.round(18 + totalDamageDealt * 0.008),
      xp: Math.round(220 + totalDamageDealt * 0.05),
      reputation: Math.round(50 + totalDamageDealt * 0.01),
    };
  } else if (victory) {
    const dropRoll = rng();
    const dropPool = rift.rewards.dropEquipmentIds;
    const droppedItem =
      dropPool.length > 0 && dropRoll < 0.72
        ? getEquipmentById(dropPool[Math.floor(rng() * dropPool.length)])
        : undefined;
    rewards = {
      gold: rift.rewards.gold,
      ether: rift.rewards.ether,
      materials: rift.rewards.materials,
      xp: rift.rewards.xp,
      reputation: rift.rewards.reputation,
      droppedItem,
    };
  } else {
    // Consolation resources on defeat for smooth idle feel
    rewards = {
      gold: Math.round(rift.rewards.gold * 0.18),
      ether: 0,
      materials: Math.round(rift.rewards.materials * 0.15),
      xp: Math.round(rift.rewards.xp * 0.2),
      reputation: 5,
    };
  }

  return {
    rulesVersion: RULES_VERSION,
    seed,
    riftId,
    riftName: title,
    mode,
    opponentId: mode === 'arena' ? arenaOpponent?.id : undefined,
    victory,
    duration: Number(currentTime.toFixed(1)),
    wavesCleared: victory ? waves.length : waveIdx,
    totalWaves: waves.length,
    totalDamageDealt,
    totalHealingDone,
    mvpUnitName,
    initialAllies,
    waveEnemies,
    events,
    rewards,
  };
}
