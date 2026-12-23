export type HunterClass =
  | 'Guerreiro'
  | 'Assassino'
  | 'Mago'
  | 'Arqueiro'
  | 'Suporte'
  | 'Invocador';

export type Rarity =
  | 'Comum'
  | 'Incomum'
  | 'Raro'
  | 'Épico'
  | 'Lendário'
  | 'Mítico';

export type RankTier = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';

export type EquipmentSlot =
  | 'Arma'
  | 'Capacete'
  | 'Armadura'
  | 'Luvas'
  | 'Botas'
  | 'Acessório';

export type RiftCategory =
  | 'Comum'
  | 'Elite'
  | 'Especial'
  | 'Abissal'
  | 'Mundial';

export type LinePosition = 'front' | 'back';

export type AIPriority =
  | 'supreme_ready'
  | 'heal_low'
  | 'protect_ally'
  | 'aoe_cluster'
  | 'focus_threat';

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type WorkspaceTab =
  | 'battle'
  | 'rifts'
  | 'squad'
  | 'equipment'
  | 'recruit'
  | 'hub';

export type SkillKind = 'basic' | 'active' | 'supreme' | 'passive';

export interface SkillDef {
  id: string;
  name: string;
  kind: SkillKind;
  hunterClass: HunterClass;
  description: string;
  powerMultiplier: number; // multiplier on ATK (or heal scaling)
  cooldown: number; // seconds
  energyCost: number; // for supreme
  energyGain: number;
  targetType: 'single' | 'aoe' | 'ally_low' | 'all_allies' | 'summon';
  effect?: 'shield' | 'heal' | 'burn' | 'armor_break' | 'crit_buff' | 'summon';
  effectValue?: number;
}

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number; // percentage 0..100
  ether: number; // skill scaling bonus
}

export interface EquipmentDef {
  id: string;
  name: string;
  slot: EquipmentSlot;
  rarity: Rarity;
  baseStats: Partial<Stats>;
  description: string;
}

export interface OwnedEquipment {
  uid: string;
  defId: string;
  level: number;
  equippedBy?: string; // unitId
}

export interface HunterDef {
  id: string;
  name: string;
  title: string;
  hunterClass: HunterClass;
  rarity: Rarity;
  baseRank: RankTier;
  preferredLine: LinePosition;
  lore: string;
  portrait?: string; // generated asset path if available
  accentColor: string;
  secondaryColor: string;
  weaponType: 'blade' | 'daggers' | 'staff' | 'bow' | 'relic' | 'grimoire';
  baseStats: Stats;
  skillIds: string[]; // 6 skills: basic, active1, active2, supreme, passive1, passive2
}

export interface ProtagonistConfig {
  name: string;
  primaryClass: HunterClass;
  unlockedClasses: HunterClass[];
  hairStyle: 'Curto' | 'Longo' | 'Prateado' | 'Encapuzado';
  cloakAccent: 'Dourado' | 'Violeta' | 'Cobalto' | 'Obsidiana';
  created: boolean;
}

export interface UnitProgress {
  unitId: string; // 'protagonist' or hunter def id
  level: number;
  xp: number;
  ascension: number; // 0..5
  awakening: number; // 0..3
  rank: RankTier;
  skillLevel: number; // 1..10
  fragments: number;
  aiPriority: AIPriority;
  unlocked: boolean;
  equipped: Partial<Record<EquipmentSlot, string>>; // slot -> OwnedEquipment.uid
}

export interface FormationSlot {
  slotIndex: number; // 0..4
  line: LinePosition; // 0,1 = front; 2,3,4 = back
  unitId: string | null;
}

export interface EnemyDef {
  id: string;
  name: string;
  isBoss: boolean;
  archetype: 'bruto' | 'espreitador' | 'arcano' | 'atirador' | 'guardiao' | 'abissal';
  accentColor: string;
  baseStats: Stats;
  skillName: string;
  skillMultiplier: number;
  skillAoe: boolean;
}

export interface RegionDef {
  id: string;
  name: string;
  subtitle: string;
  arenaBg: string;
  chapter: number;
}

export interface RiftDef {
  id: string;
  name: string;
  regionId: string;
  chapter: number;
  category: RiftCategory;
  recommendedRank: RankTier;
  recommendedPower: number;
  energyCost: number; // 0 for free main/common
  waves: string[][]; // arrays of enemy ids per wave
  bossId?: string;
  modifiers: string[];
  rewards: {
    gold: number;
    ether: number;
    materials: number;
    xp: number;
    reputation: number;
    dropEquipmentIds: string[];
  };
  unlockAfterRiftId?: string;
}

export interface CombatUnitSnapshot {
  uid: string;
  defId: string;
  name: string;
  team: 'ally' | 'enemy';
  line: LinePosition;
  slotIndex: number;
  hunterClass?: HunterClass;
  archetype?: EnemyDef['archetype'];
  weaponType?: HunterDef['weaponType'];
  accentColor: string;
  secondaryColor?: string;
  portrait?: string;
  isBoss: boolean;
  isSummon?: boolean;
  maxHp: number;
  hp: number;
  shield: number;
  energy: number;
  maxEnergy: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  aiPriority: AIPriority;
  alive: boolean;
}

export type CombatEventType =
  | 'wave_start'
  | 'attack'
  | 'skill'
  | 'supreme'
  | 'heal'
  | 'shield'
  | 'summon'
  | 'ko'
  | 'victory'
  | 'defeat';

export interface CombatEvent {
  seq: number;
  time: number; // seconds
  wave: number;
  type: CombatEventType;
  actorId?: string;
  actorName?: string;
  targetIds: string[];
  skillName?: string;
  amount?: number;
  isCrit?: boolean;
  note: string;
  hpAfter?: Record<string, number>;
  shieldAfter?: Record<string, number>;
  energyAfter?: Record<string, number>;
  summonUnit?: CombatUnitSnapshot;
}

export interface CombatSimulationResult {
  rulesVersion: string;
  seed: number;
  riftId: string;
  riftName: string;
  mode: 'rift' | 'arena' | 'world_boss';
  opponentId?: string;
  victory: boolean;
  duration: number;
  wavesCleared: number;
  totalWaves: number;
  totalDamageDealt: number;
  totalHealingDone: number;
  mvpUnitName: string;
  initialAllies: CombatUnitSnapshot[];
  waveEnemies: CombatUnitSnapshot[][];
  events: CombatEvent[];
  rewards: {
    gold: number;
    ether: number;
    materials: number;
    xp: number;
    reputation: number;
    droppedItem?: EquipmentDef;
  };
}

export interface ArenaOpponent {
  id: string;
  commanderName: string;
  guildName: string;
  rank: RankTier;
  rating: number;
  power: number;
  formation: { unitId: string; line: LinePosition; level: number; rank: RankTier }[];
}

export interface GuildMission {
  id: string;
  title: string;
  progress: number;
  target: number;
  rewardEther: number;
  rewardReputation: number;
  claimed: boolean;
}

export interface GuildState {
  name: string;
  emblem: string;
  season: number;
  level: number;
  xp: number;
  members: number;
  maxMembers: number;
  contribution: number;
  rankPosition: number;
  missions: GuildMission[];
}

export interface WorldBossState {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  currentHp: number;
  playerContribution: number;
  attemptsToday: number;
  maxAttempts: number;
  seasonLabel: string;
}

export interface Resources {
  gold: number;
  ether: number;
  materials: number;
  fragments: number;
  tickets: number;
  xpPool?: number;
}

export interface EnergyState {
  current: number;
  max: number;
  lastUpdatedAt: number;
}

export interface OrganizationState {
  level: number;
  reputation: number;
  nextLevelRep: number;
  facilities: {
    treino: number; // XP & gold offline boost
    forja: number; // enhance discount / stat boost
    arquivo: number; // rift rewards & energy max
  };
}

export interface RecruitHistoryEntry {
  id: string;
  hunterId: string;
  name: string;
  rarity: Rarity;
  isDuplicate: boolean;
  fragmentsGained: number;
  timestamp: number;
}

export interface GameSaveState {
  version: number;
  protagonist: ProtagonistConfig;
  resources: Resources;
  energy: EnergyState;
  organization: OrganizationState;
  units: Record<string, UnitProgress>;
  formation: FormationSlot[];
  inventory: OwnedEquipment[];
  clearedRiftIds: string[];
  activeRiftId: string;
  arenaRating: number;
  arenaWins: number;
  guild: GuildState;
  worldBoss: WorldBossState;
  pityCounter: number; // guaranteed Epic+ at 10, Legendary+ at 30
  totalSummons: number;
  recruitHistory: RecruitHistoryEntry[];
  evolutionLog: { id: string; text: string; timestamp: number }[];
  lastOfflineClaimAt: number;
  autoAdvance: boolean;
  playbackSpeed: 1 | 2 | 3;
  muted: boolean;
  savedAt: number;
}
