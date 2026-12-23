import type {
  ArenaOpponent,
  EnemyDef,
  EquipmentDef,
  HunterClass,
  HunterDef,
  RankTier,
  Rarity,
  RegionDef,
  RiftDef,
  SkillDef,
} from '@/src/types/game';

export const ASSETS = {
  titleBg: '/assets/images/title_bg_1797994184071.jpg',
  arenaCity: '/assets/images/arena_city_rift_1797994185497.jpg',
  arenaAbyss: '/assets/images/arena_abyss_sanctum_1797994186562.jpg',
  portraitVanguard: '/assets/images/hunter_vanguard_1797994187279.jpg',
  portraitMage: '/assets/images/hunter_mage_1797994188503.jpg',
  portraitAssassin: '/assets/images/hunter_assassin_1797994187288.jpg',
} as const;

export const CLASSES: {
  id: HunterClass;
  role: string;
  description: string;
  preferredLine: 'front' | 'back';
  accent: string;
}[] = [
  {
    id: 'Guerreiro',
    role: 'Vanguarda e resistência',
    description: 'Absorve impacto na linha de frente e protege aliados frágeis.',
    preferredLine: 'front',
    accent: '#D4AF37',
  },
  {
    id: 'Assassino',
    role: 'Dano concentrado',
    description: 'Elimina alvos de alto risco com ataques críticos velozes.',
    preferredLine: 'front',
    accent: '#A78BFA',
  },
  {
    id: 'Mago',
    role: 'Dano em área e controle',
    description: 'Canaliza Éter dimensional em feitiços de grande impacto.',
    preferredLine: 'back',
    accent: '#8B5CF6',
  },
  {
    id: 'Arqueiro',
    role: 'Precisão à distância',
    description: 'Disparos perfurantes consistentes da linha traseira.',
    preferredLine: 'back',
    accent: '#38BDF8',
  },
  {
    id: 'Suporte',
    role: 'Cura e barreiras',
    description: 'Sustenta a equipe com restauração de vida e escudos de Éter.',
    preferredLine: 'back',
    accent: '#34D399',
  },
  {
    id: 'Invocador',
    role: 'Criaturas auxiliares',
    description: 'Conjura espectros de Éter que pressionam e dividem o dano.',
    preferredLine: 'back',
    accent: '#C084FC',
  },
];

export const RARITY_ORDER: Rarity[] = [
  'Comum',
  'Incomum',
  'Raro',
  'Épico',
  'Lendário',
  'Mítico',
];

export const RANK_ORDER: RankTier[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];

export const RARITY_COLORS: Record<Rarity, { text: string; border: string; bg: string }> = {
  Comum: { text: '#CBD5E1', border: 'rgba(148,163,184,0.3)', bg: 'rgba(51,65,85,0.28)' },
  Incomum: { text: '#6EE7B7', border: 'rgba(52,211,153,0.35)', bg: 'rgba(6,95,70,0.22)' },
  Raro: { text: '#7DD3FC', border: 'rgba(56,189,248,0.4)', bg: 'rgba(12,74,110,0.28)' },
  Épico: { text: '#C4B5FD', border: 'rgba(139,92,246,0.5)', bg: 'rgba(76,29,149,0.28)' },
  Lendário: { text: '#FCD34D', border: 'rgba(212,175,55,0.65)', bg: 'rgba(120,53,15,0.28)' },
  Mítico: { text: '#F9A8D4', border: 'rgba(236,72,153,0.65)', bg: 'rgba(131,24,67,0.3)' },
};

export const RECRUIT_RATES: { rarity: Rarity; rate: number; fragmentsDup: number }[] = [
  { rarity: 'Mítico', rate: 1.5, fragmentsDup: 60 },
  { rarity: 'Lendário', rate: 6.5, fragmentsDup: 40 },
  { rarity: 'Épico', rate: 18.0, fragmentsDup: 25 },
  { rarity: 'Raro', rate: 34.0, fragmentsDup: 15 },
  { rarity: 'Incomum', rate: 25.0, fragmentsDup: 10 },
  { rarity: 'Comum', rate: 15.0, fragmentsDup: 6 },
];

// 30 Skills (MVP GDD Section 15)
export const SKILLS: SkillDef[] = [
  // Guerreiro (5)
  { id: 'sk_gue_basic', name: 'Corte de Aço', kind: 'basic', hunterClass: 'Guerreiro', description: 'Golpe firme com lâmina etérea.', powerMultiplier: 1.0, cooldown: 0, energyCost: 0, energyGain: 18, targetType: 'single' },
  { id: 'sk_gue_a1', name: 'Bastião Dourado', kind: 'active', hunterClass: 'Guerreiro', description: 'Ergue escudo de Éter sobre o aliado mais ferido.', powerMultiplier: 0.9, cooldown: 6, energyCost: 0, energyGain: 22, targetType: 'ally_low', effect: 'shield', effectValue: 1.6 },
  { id: 'sk_gue_a2', name: 'Quebra-Guarda', kind: 'active', hunterClass: 'Guerreiro', description: 'Golpe pesado que reduz a defesa do inimigo.', powerMultiplier: 1.55, cooldown: 5, energyCost: 0, energyGain: 24, targetType: 'single', effect: 'armor_break', effectValue: 0.25 },
  { id: 'sk_gue_sup', name: 'Sentença do Eclipse', kind: 'supreme', hunterClass: 'Guerreiro', description: 'Impacto devastador em área com lâmina solar sombria.', powerMultiplier: 2.35, cooldown: 0, energyCost: 100, energyGain: 0, targetType: 'aoe', effect: 'shield', effectValue: 0.9 },
  { id: 'sk_gue_pas', name: 'Postura Inabalável', kind: 'passive', hunterClass: 'Guerreiro', description: 'Aumenta a resistência física da linha de frente.', powerMultiplier: 0, cooldown: 0, energyCost: 0, energyGain: 0, targetType: 'single' },
  // Assassino (5)
  { id: 'sk_ass_basic', name: 'Fio Oculto', kind: 'basic', hunterClass: 'Assassino', description: 'Estocada rápida de alta precisão.', powerMultiplier: 1.05, cooldown: 0, energyCost: 0, energyGain: 20, targetType: 'single' },
  { id: 'sk_ass_a1', name: 'Passo de Sombra', kind: 'active', hunterClass: 'Assassino', description: 'Atravessa a guarda atingindo o alvo mais ameaçador.', powerMultiplier: 1.9, cooldown: 5.5, energyCost: 0, energyGain: 24, targetType: 'single', effect: 'crit_buff', effectValue: 20 },
  { id: 'sk_ass_a2', name: 'Lâmina Sangrenta', kind: 'active', hunterClass: 'Assassino', description: 'Corte profundo que perfura armadura.', powerMultiplier: 1.65, cooldown: 6.5, energyCost: 0, energyGain: 22, targetType: 'single', effect: 'armor_break', effectValue: 0.3 },
  { id: 'sk_ass_sup', name: 'Dança da Penumbra', kind: 'supreme', hunterClass: 'Assassino', description: 'Rajada letal de golpes críticos sobre o inimigo mais forte.', powerMultiplier: 3.15, cooldown: 0, energyCost: 100, energyGain: 0, targetType: 'single' },
  { id: 'sk_ass_pas', name: 'Instinto Letal', kind: 'passive', hunterClass: 'Assassino', description: 'Amplia a chance e o dano de golpes críticos.', powerMultiplier: 0, cooldown: 0, energyCost: 0, energyGain: 0, targetType: 'single' },
  // Mago (5)
  { id: 'sk_mag_basic', name: 'Centelha de Éter', kind: 'basic', hunterClass: 'Mago', description: 'Projétil concentrado de energia dimensional.', powerMultiplier: 1.0, cooldown: 0, energyCost: 0, energyGain: 20, targetType: 'single' },
  { id: 'sk_mag_a1', name: 'Fenda Astral', kind: 'active', hunterClass: 'Mago', description: 'Explosão arcana que atinge múltiplos inimigos.', powerMultiplier: 1.35, cooldown: 6, energyCost: 0, energyGain: 26, targetType: 'aoe', effect: 'burn', effectValue: 0.15 },
  { id: 'sk_mag_a2', name: 'Ruptura Rúnica', kind: 'active', hunterClass: 'Mago', description: 'Foco mágico contra a maior ameaça da Fenda.', powerMultiplier: 1.95, cooldown: 6.5, energyCost: 0, energyGain: 25, targetType: 'single', effect: 'armor_break', effectValue: 0.2 },
  { id: 'sk_mag_sup', name: 'Colapso Dimensional', kind: 'supreme', hunterClass: 'Mago', description: 'Abre uma mini-Fenda que dilacera todos os inimigos.', powerMultiplier: 2.55, cooldown: 0, energyCost: 100, energyGain: 0, targetType: 'aoe' },
  { id: 'sk_mag_pas', name: 'Ressonância Violeta', kind: 'passive', hunterClass: 'Mago', description: 'Eleva o poder mágico conforme a energia acumula.', powerMultiplier: 0, cooldown: 0, energyCost: 0, energyGain: 0, targetType: 'single' },
  // Arqueiro (5)
  { id: 'sk_arq_basic', name: 'Flecha Etérea', kind: 'basic', hunterClass: 'Arqueiro', description: 'Disparo veloz com ponta energizada.', powerMultiplier: 1.05, cooldown: 0, energyCost: 0, energyGain: 20, targetType: 'single' },
  { id: 'sk_arq_a1', name: 'Chuva de Estilhaços', kind: 'active', hunterClass: 'Arqueiro', description: 'Saraivada precisa sobre toda a formação inimiga.', powerMultiplier: 1.25, cooldown: 5.5, energyCost: 0, energyGain: 24, targetType: 'aoe' },
  { id: 'sk_arq_a2', name: 'Tiro Perfurante', kind: 'active', hunterClass: 'Arqueiro', description: 'Disparo focado capaz de romper barreiras.', powerMultiplier: 2.0, cooldown: 6, energyCost: 0, energyGain: 24, targetType: 'single', effect: 'armor_break', effectValue: 0.25 },
  { id: 'sk_arq_sup', name: 'Flecha da Aurora Negra', kind: 'supreme', hunterClass: 'Arqueiro', description: 'Disparo colossal que atravessa todos os alvos.', powerMultiplier: 2.6, cooldown: 0, energyCost: 100, energyGain: 0, targetType: 'aoe' },
  { id: 'sk_arq_pas', name: 'Olho de Vigia', kind: 'passive', hunterClass: 'Arqueiro', description: 'Aumenta a cadência e a precisão à distância.', powerMultiplier: 0, cooldown: 0, energyCost: 0, energyGain: 0, targetType: 'single' },
  // Suporte (5)
  { id: 'sk_sup_basic', name: 'Pulso Vital', kind: 'basic', hunterClass: 'Suporte', description: 'Disparo suave de Éter purificado.', powerMultiplier: 0.9, cooldown: 0, energyCost: 0, energyGain: 22, targetType: 'single' },
  { id: 'sk_sup_a1', name: 'Sutura Etérea', kind: 'active', hunterClass: 'Suporte', description: 'Restaura intensamente a vida do aliado mais ferido.', powerMultiplier: 2.1, cooldown: 5.5, energyCost: 0, energyGain: 26, targetType: 'ally_low', effect: 'heal', effectValue: 2.1 },
  { id: 'sk_sup_a2', name: 'Véu Protetor', kind: 'active', hunterClass: 'Suporte', description: 'Envolve a equipe inteira em escudo dimensional.', powerMultiplier: 1.15, cooldown: 7, energyCost: 0, energyGain: 24, targetType: 'all_allies', effect: 'shield', effectValue: 1.15 },
  { id: 'sk_sup_sup', name: 'Graça do Primeiro Alvor', kind: 'supreme', hunterClass: 'Suporte', description: 'Cura maciça e barreira para todos os aliados.', powerMultiplier: 2.25, cooldown: 0, energyCost: 100, energyGain: 0, targetType: 'all_allies', effect: 'heal', effectValue: 2.25 },
  { id: 'sk_sup_pas', name: 'Harmonia do Éter', kind: 'passive', hunterClass: 'Suporte', description: 'Acelera a recuperação de energia dos aliados.', powerMultiplier: 0, cooldown: 0, energyCost: 0, energyGain: 0, targetType: 'all_allies' },
  // Invocador (5)
  { id: 'sk_inv_basic', name: 'Orbe Espectral', kind: 'basic', hunterClass: 'Invocador', description: 'Orbe sombrio conjurado pelo grimório.', powerMultiplier: 0.98, cooldown: 0, energyCost: 0, energyGain: 20, targetType: 'single' },
  { id: 'sk_inv_a1', name: 'Chamar Espectro', kind: 'active', hunterClass: 'Invocador', description: 'Invoca um lacaio de Éter para auxiliar no combate.', powerMultiplier: 1.1, cooldown: 9, energyCost: 0, energyGain: 25, targetType: 'summon', effect: 'summon', effectValue: 1 },
  { id: 'sk_inv_a2', name: 'Vínculo Abissal', kind: 'active', hunterClass: 'Invocador', description: 'Drena energia inimiga causando dano em área.', powerMultiplier: 1.3, cooldown: 6.5, energyCost: 0, energyGain: 24, targetType: 'aoe' },
  { id: 'sk_inv_sup', name: 'Legião do Vazio', kind: 'supreme', hunterClass: 'Invocador', description: 'Libera ondas espectrais devastadoras e reforça invocações.', powerMultiplier: 2.4, cooldown: 0, energyCost: 100, energyGain: 0, targetType: 'aoe', effect: 'summon', effectValue: 1 },
  { id: 'sk_inv_pas', name: 'Pacto Dimensional', kind: 'passive', hunterClass: 'Invocador', description: 'Fortalece o ataque dos espectros conjurados.', powerMultiplier: 0, cooldown: 0, energyCost: 0, energyGain: 0, targetType: 'single' },
];

export function getSkillsForClass(hunterClass: HunterClass): SkillDef[] {
  return SKILLS.filter((s) => s.hunterClass === hunterClass);
}

// 12 Hunters (MVP GDD Section 15) — 2 per class across rarities and ranks
export const HUNTERS: HunterDef[] = [
  {
    id: 'h_kaelen',
    name: 'Elena Varga',
    title: 'Lâmina da Vanguarda',
    hunterClass: 'Guerreiro',
    rarity: 'Épico',
    baseRank: 'B',
    preferredLine: 'front',
    lore: 'Ex-capitã da força de contenção metropolitana, despertou durante o incidente da Ponte Norte.',
    portrait: ASSETS.portraitVanguard,
    accentColor: '#D4AF37',
    secondaryColor: '#7C3AED',
    weaponType: 'blade',
    baseStats: { hp: 1480, atk: 122, def: 96, spd: 98, crit: 12, ether: 105 },
    skillIds: ['sk_gue_basic', 'sk_gue_a1', 'sk_gue_a2', 'sk_gue_sup', 'sk_gue_pas', 'sk_gue_pas'],
  },
  {
    id: 'h_lyra',
    name: 'Lyra Solen',
    title: 'Tecelã de Fendas',
    hunterClass: 'Mago',
    rarity: 'Lendário',
    baseRank: 'A',
    preferredLine: 'back',
    lore: 'Estudiosa de geometria dimensional capaz de dobrar o Éter bruto em sigilos destrutivos.',
    portrait: ASSETS.portraitMage,
    accentColor: '#8B5CF6',
    secondaryColor: '#D4AF37',
    weaponType: 'staff',
    baseStats: { hp: 960, atk: 178, def: 58, spd: 108, crit: 18, ether: 145 },
    skillIds: ['sk_mag_basic', 'sk_mag_a1', 'sk_mag_a2', 'sk_mag_sup', 'sk_mag_pas', 'sk_mag_pas'],
  },
  {
    id: 'h_kael',
    name: 'Kael Noctis',
    title: 'Ceifador de Sombras',
    hunterClass: 'Assassino',
    rarity: 'Épico',
    baseRank: 'B',
    preferredLine: 'front',
    lore: 'Opera nos distritos abandonados, eliminando anomalias de alto risco antes que alcancem a superfície.',
    portrait: ASSETS.portraitAssassin,
    accentColor: '#A78BFA',
    secondaryColor: '#F59E0B',
    weaponType: 'daggers',
    baseStats: { hp: 1080, atk: 164, def: 64, spd: 128, crit: 28, ether: 110 },
    skillIds: ['sk_ass_basic', 'sk_ass_a1', 'sk_ass_a2', 'sk_ass_sup', 'sk_ass_pas', 'sk_ass_pas'],
  },
  {
    id: 'h_serena',
    name: 'Serena Alves',
    title: 'Vigia do Alvor',
    hunterClass: 'Suporte',
    rarity: 'Raro',
    baseRank: 'C',
    preferredLine: 'back',
    lore: 'Paramédica desperta cuja aura estabiliza ferimentos causados por exposição excessiva ao Éter.',
    accentColor: '#34D399',
    secondaryColor: '#D4AF37',
    weaponType: 'relic',
    baseStats: { hp: 1120, atk: 114, def: 72, spd: 106, crit: 10, ether: 132 },
    skillIds: ['sk_sup_basic', 'sk_sup_a1', 'sk_sup_a2', 'sk_sup_sup', 'sk_sup_pas', 'sk_sup_pas'],
  },
  {
    id: 'h_ren',
    name: 'Ren Taka',
    title: 'Sentinela de Ferro',
    hunterClass: 'Guerreiro',
    rarity: 'Comum',
    baseRank: 'E',
    preferredLine: 'front',
    lore: 'Recruta dedicado da Associação, conhecido por sua disciplina impecável na linha de frente.',
    accentColor: '#94A3B8',
    secondaryColor: '#D4AF37',
    weaponType: 'blade',
    baseStats: { hp: 1260, atk: 96, def: 82, spd: 92, crit: 8, ether: 85 },
    skillIds: ['sk_gue_basic', 'sk_gue_a1', 'sk_gue_a2', 'sk_gue_sup', 'sk_gue_pas', 'sk_gue_pas'],
  },
  {
    id: 'h_iris',
    name: 'Iris Vale',
    title: 'Atiradora do Crepúsculo',
    hunterClass: 'Arqueiro',
    rarity: 'Raro',
    baseRank: 'C',
    preferredLine: 'back',
    lore: 'Atiradora de elite que molda flechas de Éter puro para perfurar carapaças dimensionais.',
    accentColor: '#38BDF8',
    secondaryColor: '#8B5CF6',
    weaponType: 'bow',
    baseStats: { hp: 980, atk: 142, def: 58, spd: 118, crit: 22, ether: 100 },
    skillIds: ['sk_arq_basic', 'sk_arq_a1', 'sk_arq_a2', 'sk_arq_sup', 'sk_arq_pas', 'sk_arq_pas'],
  },
  {
    id: 'h_orion',
    name: 'Orion Kest',
    title: 'Arauto dos Espectros',
    hunterClass: 'Invocador',
    rarity: 'Épico',
    baseRank: 'B',
    preferredLine: 'back',
    lore: 'Cartógrafo de fendas abissais capaz de selar e conjurar ecos de entidades derrotadas.',
    accentColor: '#C084FC',
    secondaryColor: '#38BDF8',
    weaponType: 'grimoire',
    baseStats: { hp: 1020, atk: 146, def: 62, spd: 104, crit: 14, ether: 138 },
    skillIds: ['sk_inv_basic', 'sk_inv_a1', 'sk_inv_a2', 'sk_inv_sup', 'sk_inv_pas', 'sk_inv_pas'],
  },
  {
    id: 'h_mira',
    name: 'Mira Ferraz',
    title: 'Lança Sombria',
    hunterClass: 'Assassino',
    rarity: 'Incomum',
    baseRank: 'D',
    preferredLine: 'front',
    lore: 'Mensageira urbana transformada em batedora após sobreviver a uma Fenda comum isolada.',
    accentColor: '#6EE7B7',
    secondaryColor: '#6366F1',
    weaponType: 'daggers',
    baseStats: { hp: 940, atk: 134, def: 54, spd: 120, crit: 20, ether: 90 },
    skillIds: ['sk_ass_basic', 'sk_ass_a1', 'sk_ass_a2', 'sk_ass_sup', 'sk_ass_pas', 'sk_ass_pas'],
  },
  {
    id: 'h_valen',
    name: 'Valen Cruz',
    title: 'Arco do Eclipse',
    hunterClass: 'Arqueiro',
    rarity: 'Lendário',
    baseRank: 'S',
    preferredLine: 'back',
    lore: 'Um dos poucos caçadores capazes de abater monstros de elite com um único disparo canalizado.',
    accentColor: '#F59E0B',
    secondaryColor: '#38BDF8',
    weaponType: 'bow',
    baseStats: { hp: 1100, atk: 192, def: 68, spd: 126, crit: 30, ether: 128 },
    skillIds: ['sk_arq_basic', 'sk_arq_a1', 'sk_arq_a2', 'sk_arq_sup', 'sk_arq_pas', 'sk_arq_pas'],
  },
  {
    id: 'h_nyx',
    name: 'Nyx Morana',
    title: 'Oráculo do Vazio',
    hunterClass: 'Invocador',
    rarity: 'Mítico',
    baseRank: 'SS',
    preferredLine: 'back',
    lore: 'Soberana silenciosa das catacumbas de Éter; sua presença curva a realidade ao redor da equipe.',
    accentColor: '#EC4899',
    secondaryColor: '#8B5CF6',
    weaponType: 'grimoire',
    baseStats: { hp: 1240, atk: 214, def: 82, spd: 116, crit: 24, ether: 168 },
    skillIds: ['sk_inv_basic', 'sk_inv_a1', 'sk_inv_a2', 'sk_inv_sup', 'sk_inv_pas', 'sk_inv_pas'],
  },
  {
    id: 'h_dante',
    name: 'Dante Rold',
    title: 'Clérigo de Obsidiana',
    hunterClass: 'Suporte',
    rarity: 'Incomum',
    baseRank: 'D',
    preferredLine: 'back',
    lore: 'Especialista em selos de contenção e primeiros socorros em expedições prolongadas.',
    accentColor: '#34D399',
    secondaryColor: '#94A3B8',
    weaponType: 'relic',
    baseStats: { hp: 1020, atk: 98, def: 64, spd: 100, crit: 9, ether: 112 },
    skillIds: ['sk_sup_basic', 'sk_sup_a1', 'sk_sup_a2', 'sk_sup_sup', 'sk_sup_pas', 'sk_sup_pas'],
  },
  {
    id: 'h_sara',
    name: 'Sora Hayashi',
    title: 'Chama Violeta',
    hunterClass: 'Mago',
    rarity: 'Raro',
    baseRank: 'C',
    preferredLine: 'back',
    lore: 'Prodígio da academia da Associação, domina rajadas rúnicas de médio alcance.',
    accentColor: '#818CF8',
    secondaryColor: '#C084FC',
    weaponType: 'staff',
    baseStats: { hp: 890, atk: 146, def: 52, spd: 104, crit: 16, ether: 124 },
    skillIds: ['sk_mag_basic', 'sk_mag_a1', 'sk_mag_a2', 'sk_mag_sup', 'sk_mag_pas', 'sk_mag_pas'],
  },
];

// 15 Enemies + 3 Bosses (MVP GDD Section 15)
export const ENEMIES: EnemyDef[] = [
  { id: 'e_rato', name: 'Espectro de Beco', isBoss: false, archetype: 'espreitador', accentColor: '#6366F1', baseStats: { hp: 2200, atk: 120, def: 62, spd: 96, crit: 8, ether: 50 }, skillName: 'Investida Fria', skillMultiplier: 1.25, skillAoe: false },
  { id: 'e_lodo', name: 'Coágulo de Éter', isBoss: false, archetype: 'bruto', accentColor: '#7C3AED', baseStats: { hp: 2950, atk: 112, def: 78, spd: 78, crit: 5, ether: 60 }, skillName: 'Pulso Denso', skillMultiplier: 1.15, skillAoe: true },
  { id: 'e_caes', name: 'Cão da Fenda', isBoss: false, archetype: 'espreitador', accentColor: '#9333EA', baseStats: { hp: 2550, atk: 148, def: 68, spd: 112, crit: 12, ether: 60 }, skillName: 'Mordida Etérea', skillMultiplier: 1.35, skillAoe: false },
  { id: 'e_sentinela', name: 'Sentinela Quebrada', isBoss: false, archetype: 'guardiao', accentColor: '#64748B', baseStats: { hp: 3750, atk: 138, def: 96, spd: 80, crit: 6, ether: 70 }, skillName: 'Escudo de Ruína', skillMultiplier: 1.25, skillAoe: false },
  { id: 'e_atirador', name: 'Arbalesteiro Sombrio', isBoss: false, archetype: 'atirador', accentColor: '#38BDF8', baseStats: { hp: 2680, atk: 175, def: 68, spd: 108, crit: 14, ether: 75 }, skillName: 'Virola Abissal', skillMultiplier: 1.4, skillAoe: false },
  { id: 'e_acólito', name: 'Acólito da Penumbra', isBoss: false, archetype: 'arcano', accentColor: '#A855F7', baseStats: { hp: 2880, atk: 186, def: 72, spd: 100, crit: 12, ether: 95 }, skillName: 'Chama Oculta', skillMultiplier: 1.2, skillAoe: true },
  { id: 'e_colosso', name: 'Golem de Asfalto', isBoss: false, archetype: 'bruto', accentColor: '#94A3B8', baseStats: { hp: 4650, atk: 178, def: 118, spd: 74, crit: 8, ether: 80 }, skillName: 'Tremor Urbano', skillMultiplier: 1.25, skillAoe: true },
  { id: 'e_vulto', name: 'Vulto Retalhador', isBoss: false, archetype: 'espreitador', accentColor: '#C084FC', baseStats: { hp: 3320, atk: 218, def: 82, spd: 122, crit: 20, ether: 90 }, skillName: 'Corte Duplo', skillMultiplier: 1.45, skillAoe: false },
  { id: 'e_arquimago', name: 'Conjurador do Véu', isBoss: false, archetype: 'arcano', accentColor: '#8B5CF6', baseStats: { hp: 3650, atk: 238, def: 88, spd: 106, crit: 16, ether: 115 }, skillName: 'Tempestade Rúnica', skillMultiplier: 1.25, skillAoe: true },
  { id: 'e_cavaleiro', name: 'Cavaleiro de Cinzas', isBoss: false, archetype: 'guardiao', accentColor: '#D4AF37', baseStats: { hp: 5400, atk: 224, def: 128, spd: 88, crit: 12, ether: 95 }, skillName: 'Alabarda Nebular', skillMultiplier: 1.4, skillAoe: false },
  { id: 'e_franco', name: 'Caçador Corrompido', isBoss: false, archetype: 'atirador', accentColor: '#F59E0B', baseStats: { hp: 3980, atk: 262, def: 92, spd: 118, crit: 22, ether: 110 }, skillName: 'Disparo de Eclipse', skillMultiplier: 1.5, skillAoe: false },
  { id: 'e_sereia', name: 'Eco Astral', isBoss: false, archetype: 'arcano', accentColor: '#EC4899', baseStats: { hp: 4250, atk: 274, def: 98, spd: 112, crit: 18, ether: 130 }, skillName: 'Dissonância', skillMultiplier: 1.3, skillAoe: true },
  { id: 'e_titã', name: 'Guardião de Obsidiana', isBoss: false, archetype: 'guardiao', accentColor: '#7C3AED', baseStats: { hp: 6950, atk: 268, def: 152, spd: 82, crit: 12, ether: 120 }, skillName: 'Muralha do Vazio', skillMultiplier: 1.3, skillAoe: true },
  { id: 'e_serafim', name: 'Serafim Partido', isBoss: false, archetype: 'abissal', accentColor: '#F472B6', baseStats: { hp: 5820, atk: 318, def: 128, spd: 116, crit: 22, ether: 145 }, skillName: 'Juízo Sombrio', skillMultiplier: 1.45, skillAoe: true },
  { id: 'e_devorador', name: 'Devorador de Éter', isBoss: false, archetype: 'abissal', accentColor: '#A78BFA', baseStats: { hp: 6420, atk: 332, def: 138, spd: 108, crit: 20, ether: 155 }, skillName: 'Fissura Voraz', skillMultiplier: 1.4, skillAoe: true },
  // 3 Bosses
  { id: 'boss_arauto', name: 'Arauto da Ponte Quebrada', isBoss: true, archetype: 'guardiao', accentColor: '#D4AF37', baseStats: { hp: 9800, atk: 286, def: 138, spd: 96, crit: 16, ether: 120 }, skillName: 'Ruptura da Metrópole', skillMultiplier: 1.55, skillAoe: true },
  { id: 'boss_regente', name: 'Regente da Catedral Vazia', isBoss: true, archetype: 'arcano', accentColor: '#8B5CF6', baseStats: { hp: 15400, atk: 368, def: 172, spd: 108, crit: 22, ether: 165 }, skillName: 'Eclipse Profundo', skillMultiplier: 1.65, skillAoe: true },
  { id: 'boss_arconte', name: 'Arconte do Primeiro Eclipse', isBoss: true, archetype: 'abissal', accentColor: '#EC4899', baseStats: { hp: 24500, atk: 448, def: 210, spd: 114, crit: 24, ether: 210 }, skillName: 'Colapso da Realidade', skillMultiplier: 1.75, skillAoe: true },
];

// 30 Equipments across 6 slots (MVP GDD Section 15)
export const EQUIPMENT_CATALOG: EquipmentDef[] = [
  // Arma (5)
  { id: 'eq_arm_1', name: 'Lâmina da Associação', slot: 'Arma', rarity: 'Comum', baseStats: { atk: 28 }, description: 'Espada padrão forjada para contenção urbana.' },
  { id: 'eq_arm_2', name: 'Adagas de Grafite', slot: 'Arma', rarity: 'Incomum', baseStats: { atk: 42, crit: 4 }, description: 'Lâminas leves de resposta rápida.' },
  { id: 'eq_arm_3', name: 'Cajado de Éter Azul', slot: 'Arma', rarity: 'Raro', baseStats: { atk: 68, ether: 18 }, description: 'Amplifica descargas dimensionais.' },
  { id: 'eq_arm_4', name: 'Lança Crepuscular', slot: 'Arma', rarity: 'Épico', baseStats: { atk: 106, crit: 8, spd: 6 }, description: 'Forjada com fragmentos de uma Fenda de elite.' },
  { id: 'eq_arm_5', name: 'Soberana do Eclipse', slot: 'Arma', rarity: 'Lendário', baseStats: { atk: 158, crit: 12, ether: 28 }, description: 'Relíquia banhada pela coroa do Primeiro Eclipse.' },
  // Capacete (5)
  { id: 'eq_cap_1', name: 'Visor Tático', slot: 'Capacete', rarity: 'Comum', baseStats: { hp: 140, def: 12 }, description: 'Proteção básica com filtro de Éter.' },
  { id: 'eq_cap_2', name: 'Capuz do Batedor', slot: 'Capacete', rarity: 'Incomum', baseStats: { hp: 210, def: 18, spd: 4 }, description: 'Tecido reforçado para incursões noturnas.' },
  { id: 'eq_cap_3', name: 'Máscara de Obsidiana', slot: 'Capacete', rarity: 'Raro', baseStats: { hp: 310, def: 28, crit: 5 }, description: 'Oculta a assinatura energética do portador.' },
  { id: 'eq_cap_4', name: 'Coroa Violeta', slot: 'Capacete', rarity: 'Épico', baseStats: { hp: 460, def: 40, ether: 20 }, description: 'Tiara rúnica estabilizadora.' },
  { id: 'eq_cap_5', name: 'Diadema do Primeiro Alvor', slot: 'Capacete', rarity: 'Lendário', baseStats: { hp: 690, def: 58, crit: 8, ether: 24 }, description: 'Amplifica a percepção de ameaças dimensionais.' },
  // Armadura (5)
  { id: 'eq_ard_1', name: 'Sobretudo Reforçado', slot: 'Armadura', rarity: 'Comum', baseStats: { hp: 220, def: 20 }, description: 'Casaco urbano revestido com liga leve.' },
  { id: 'eq_ard_2', name: 'Colete da Vigília', slot: 'Armadura', rarity: 'Incomum', baseStats: { hp: 340, def: 32 }, description: 'Equipamento de patrulha das zonas de risco.' },
  { id: 'eq_ard_3', name: 'Couraça Dimensional', slot: 'Armadura', rarity: 'Raro', baseStats: { hp: 520, def: 48, ether: 10 }, description: 'Dispersa impactos de Éter concentrado.' },
  { id: 'eq_ard_4', name: 'Manto de Obsidiana', slot: 'Armadura', rarity: 'Épico', baseStats: { hp: 780, def: 68, atk: 24 }, description: 'Veste dos caçadores veteranos da cúpula.' },
  { id: 'eq_ard_5', name: 'Égide do Eclipse', slot: 'Armadura', rarity: 'Lendário', baseStats: { hp: 1180, def: 96, ether: 26 }, description: 'Armadura indestrutível tecida no abismo.' },
  // Luvas (5)
  { id: 'eq_luv_1', name: 'Luvas de Contenção', slot: 'Luvas', rarity: 'Comum', baseStats: { atk: 14, def: 8 }, description: 'Aderência segura para armas etéreas.' },
  { id: 'eq_luv_2', name: 'Braçadeiras de Aço', slot: 'Luvas', rarity: 'Incomum', baseStats: { atk: 24, def: 14 }, description: 'Aumentam a estabilidade nos golpes.' },
  { id: 'eq_luv_3', name: 'Manoplas Rúnicas', slot: 'Luvas', rarity: 'Raro', baseStats: { atk: 38, crit: 5 }, description: 'Selos internos elevam a força do impacto.' },
  { id: 'eq_luv_4', name: 'Garras da Penumbra', slot: 'Luvas', rarity: 'Épico', baseStats: { atk: 62, crit: 9, spd: 5 }, description: 'Rápidas e letais em curta distância.' },
  { id: 'eq_luv_5', name: 'Punhos de Éter Puro', slot: 'Luvas', rarity: 'Lendário', baseStats: { atk: 92, crit: 12, ether: 22 }, description: 'Canalizam energia diretamente no alvo.' },
  // Botas (5)
  { id: 'eq_bot_1', name: 'Botas Urbanas', slot: 'Botas', rarity: 'Comum', baseStats: { hp: 90, spd: 6 }, description: 'Calçado firme para terreno irregular.' },
  { id: 'eq_bot_2', name: 'Grevas da Ponte', slot: 'Botas', rarity: 'Incomum', baseStats: { hp: 140, spd: 10, def: 10 }, description: 'Absorvem choques ao avançar na vanguarda.' },
  { id: 'eq_bot_3', name: 'Passos de Neblina', slot: 'Botas', rarity: 'Raro', baseStats: { hp: 210, spd: 15, crit: 4 }, description: 'Reduzem o peso corporal no combate.' },
  { id: 'eq_bot_4', name: 'Sapatos do Vazio', slot: 'Botas', rarity: 'Épico', baseStats: { hp: 310, spd: 22, atk: 22 }, description: 'Permitem deslocamento quase instantâneo.' },
  { id: 'eq_bot_5', name: 'Trilhas do Eclipse', slot: 'Botas', rarity: 'Lendário', baseStats: { hp: 460, spd: 30, crit: 8 }, description: 'Ecoam a velocidade da luz curva.' },
  // Acessório (5)
  { id: 'eq_ace_1', name: 'Pingente de Cristal', slot: 'Acessório', rarity: 'Comum', baseStats: { ether: 14, hp: 60 }, description: 'Pequeno condensador de Éter.' },
  { id: 'eq_ace_2', name: 'Selo de Ferro', slot: 'Acessório', rarity: 'Incomum', baseStats: { atk: 18, hp: 110, def: 10 }, description: 'Insígnia de reconhecimento da Associação.' },
  { id: 'eq_ace_3', name: 'Anel de Quartzo Violeta', slot: 'Acessório', rarity: 'Raro', baseStats: { ether: 28, crit: 6, atk: 20 }, description: 'Estabiliza feitiços sob pressão.' },
  { id: 'eq_ace_4', name: 'Relógio Quebrado', slot: 'Acessório', rarity: 'Épico', baseStats: { spd: 14, ether: 36, crit: 8 }, description: 'Parado no minuto exato do Primeiro Eclipse.' },
  { id: 'eq_ace_5', name: 'Coração da Fenda', slot: 'Acessório', rarity: 'Mítico', baseStats: { atk: 68, hp: 520, ether: 55, crit: 12 }, description: 'Núcleo dimensional raríssimo de poder colossal.' },
];

// 3 Regions (MVP GDD Section 15)
export const REGIONS: RegionDef[] = [
  {
    id: 'reg_metropole',
    name: 'Distrito da Ponte Norte',
    subtitle: 'Fendas urbanas iniciais tomadas por neblina e Éter instável.',
    arenaBg: ASSETS.arenaCity,
    chapter: 1,
  },
  {
    id: 'reg_subterraneo',
    name: 'Estações Submersas',
    subtitle: 'Túneis modernos corrompidos por anomalias de elite.',
    arenaBg: ASSETS.arenaCity,
    chapter: 2,
  },
  {
    id: 'reg_catedral',
    name: 'Catedral do Abismo',
    subtitle: 'Dimensão fraturada onde ecoa a origem do Primeiro Eclipse.',
    arenaBg: ASSETS.arenaAbyss,
    chapter: 3,
  },
];

// 10 Rifts (MVP GDD Section 15)
export const RIFTS: RiftDef[] = [
  {
    id: 'rift_1',
    name: '1-1 · Beco das Sombras',
    regionId: 'reg_metropole',
    chapter: 1,
    category: 'Comum',
    recommendedRank: 'E',
    recommendedPower: 11500,
    energyCost: 0,
    waves: [['e_rato', 'e_rato'], ['e_rato', 'e_lodo', 'e_rato']],
    modifiers: ['Exploração livre'],
    rewards: { gold: 180, ether: 45, materials: 12, xp: 140, reputation: 25, dropEquipmentIds: ['eq_arm_1', 'eq_cap_1', 'eq_bot_1'] },
  },
  {
    id: 'rift_2',
    name: '1-2 · Viaduto Fraturado',
    regionId: 'reg_metropole',
    chapter: 1,
    category: 'Comum',
    recommendedRank: 'D',
    recommendedPower: 14800,
    energyCost: 0,
    waves: [['e_caes', 'e_lodo', 'e_rato'], ['e_sentinela', 'e_caes', 'e_atirador']],
    modifiers: ['Fenda urbana estável'],
    rewards: { gold: 240, ether: 60, materials: 16, xp: 190, reputation: 35, dropEquipmentIds: ['eq_arm_2', 'eq_ard_1', 'eq_ace_1'] },
    unlockAfterRiftId: 'rift_1',
  },
  {
    id: 'rift_3',
    name: '1-3 · Ponte Quebrada',
    regionId: 'reg_metropole',
    chapter: 1,
    category: 'Elite',
    recommendedRank: 'C',
    recommendedPower: 18500,
    energyCost: 0,
    waves: [['e_sentinela', 'e_acólito', 'e_atirador'], ['e_sentinela', 'boss_arauto']],
    bossId: 'boss_arauto',
    modifiers: ['Chefe de capítulo'],
    rewards: { gold: 420, ether: 110, materials: 28, xp: 310, reputation: 60, dropEquipmentIds: ['eq_arm_3', 'eq_ard_2', 'eq_luv_2'] },
    unlockAfterRiftId: 'rift_2',
  },
  {
    id: 'rift_4',
    name: '2-1 · Plataforma Sete',
    regionId: 'reg_subterraneo',
    chapter: 2,
    category: 'Comum',
    recommendedRank: 'C',
    recommendedPower: 21500,
    energyCost: 0,
    waves: [['e_colosso', 'e_vulto'], ['e_colosso', 'e_acólito', 'e_vulto']],
    modifiers: ['Exploração livre'],
    rewards: { gold: 480, ether: 90, materials: 34, xp: 360, reputation: 65, dropEquipmentIds: ['eq_cap_2', 'eq_bot_2', 'eq_ace_2'] },
    unlockAfterRiftId: 'rift_3',
  },
  {
    id: 'rift_5',
    name: '2-2 · Túnel de Ressonância',
    regionId: 'reg_subterraneo',
    chapter: 2,
    category: 'Especial',
    recommendedRank: 'B',
    recommendedPower: 25800,
    energyCost: 12,
    waves: [['e_arquimago', 'e_vulto', 'e_atirador'], ['e_cavaleiro', 'e_arquimago', 'e_franco']],
    modifiers: ['Alta densidade de materiais', 'Custo de energia'],
    rewards: { gold: 720, ether: 145, materials: 65, xp: 480, reputation: 85, dropEquipmentIds: ['eq_arm_3', 'eq_ard_3', 'eq_luv_3'] },
    unlockAfterRiftId: 'rift_3',
  },
  {
    id: 'rift_6',
    name: '2-3 · Arquivo Inundado',
    regionId: 'reg_subterraneo',
    chapter: 2,
    category: 'Elite',
    recommendedRank: 'B',
    recommendedPower: 31000,
    energyCost: 0,
    waves: [['e_cavaleiro', 'e_sereia', 'e_franco'], ['e_titã', 'e_sereia', 'e_arquimago']],
    modifiers: ['Éter denso: +15% poder inimigo'],
    rewards: { gold: 860, ether: 170, materials: 58, xp: 560, reputation: 100, dropEquipmentIds: ['eq_cap_3', 'eq_bot_3', 'eq_ace_3'] },
    unlockAfterRiftId: 'rift_4',
  },
  {
    id: 'rift_7',
    name: '3-1 · Átrio de Obsidiana',
    regionId: 'reg_catedral',
    chapter: 3,
    category: 'Comum',
    recommendedRank: 'A',
    recommendedPower: 37500,
    energyCost: 0,
    waves: [['e_titã', 'e_sereia'], ['e_cavaleiro', 'e_serafim', 'e_franco']],
    modifiers: ['Exploração livre'],
    rewards: { gold: 1040, ether: 210, materials: 72, xp: 710, reputation: 120, dropEquipmentIds: ['eq_arm_4', 'eq_ard_4', 'eq_luv_4'] },
    unlockAfterRiftId: 'rift_6',
  },
  {
    id: 'rift_8',
    name: '3-2 · Nave da Catedral Vazia',
    regionId: 'reg_catedral',
    chapter: 3,
    category: 'Especial',
    recommendedRank: 'A',
    recommendedPower: 45000,
    energyCost: 15,
    waves: [['e_serafim', 'e_devorador'], ['e_titã', 'boss_regente']],
    bossId: 'boss_regente',
    modifiers: ['Chefe dimensional', 'Chance épica elevada'],
    rewards: { gold: 1450, ether: 320, materials: 110, xp: 940, reputation: 170, dropEquipmentIds: ['eq_cap_4', 'eq_bot_4', 'eq_ace_4'] },
    unlockAfterRiftId: 'rift_7',
  },
  {
    id: 'rift_9',
    name: 'Fenda Abissal · Trono Partido',
    regionId: 'reg_catedral',
    chapter: 3,
    category: 'Abissal',
    recommendedRank: 'S',
    recommendedPower: 54000,
    energyCost: 20,
    waves: [['e_devorador', 'e_serafim', 'e_sereia'], ['e_titã', 'e_devorador', 'boss_regente']],
    bossId: 'boss_regente',
    modifiers: ['Desafio abissal', 'Recompensas lendárias'],
    rewards: { gold: 2100, ether: 450, materials: 165, xp: 1280, reputation: 240, dropEquipmentIds: ['eq_arm_5', 'eq_ard_5', 'eq_luv_5'] },
    unlockAfterRiftId: 'rift_8',
  },
  {
    id: 'rift_10',
    name: 'Fenda Mundial · Primeiro Eclipse',
    regionId: 'reg_catedral',
    chapter: 3,
    category: 'Mundial',
    recommendedRank: 'SS',
    recommendedPower: 66000,
    energyCost: 25,
    waves: [['e_titã', 'e_serafim', 'e_devorador'], ['e_serafim', 'boss_arconte']],
    bossId: 'boss_arconte',
    modifiers: ['Evento máximo', 'Relíquia mítica'],
    rewards: { gold: 3200, ether: 720, materials: 240, xp: 1900, reputation: 400, dropEquipmentIds: ['eq_ace_5', 'eq_arm_5', 'eq_cap_5'] },
    unlockAfterRiftId: 'rift_8',
  },
];

export const ARENA_OPPONENTS: ArenaOpponent[] = [
  {
    id: 'opp_1',
    commanderName: 'Marcos Viera',
    guildName: 'Corvos do Alvor',
    rank: 'C',
    rating: 1180,
    power: 12800,
    formation: [
      { unitId: 'h_ren', line: 'front', level: 8, rank: 'D' },
      { unitId: 'h_mira', line: 'front', level: 9, rank: 'D' },
      { unitId: 'h_iris', line: 'back', level: 9, rank: 'C' },
      { unitId: 'h_dante', line: 'back', level: 8, rank: 'D' },
    ],
  },
  {
    id: 'opp_2',
    commanderName: 'Camila Rangel',
    guildName: 'Ordem da Penumbra',
    rank: 'B',
    rating: 1360,
    power: 16900,
    formation: [
      { unitId: 'h_kaelen', line: 'front', level: 14, rank: 'B' },
      { unitId: 'h_kael', line: 'front', level: 13, rank: 'B' },
      { unitId: 'h_sara', line: 'back', level: 14, rank: 'C' },
      { unitId: 'h_serena', line: 'back', level: 13, rank: 'C' },
    ],
  },
  {
    id: 'opp_3',
    commanderName: 'Rafael Kurosawa',
    guildName: 'Vanguarda do Eclipse',
    rank: 'S',
    rating: 1620,
    power: 24500,
    formation: [
      { unitId: 'h_kaelen', line: 'front', level: 22, rank: 'A' },
      { unitId: 'h_kael', line: 'front', level: 22, rank: 'S' },
      { unitId: 'h_lyra', line: 'back', level: 23, rank: 'S' },
      { unitId: 'h_valen', line: 'back', level: 21, rank: 'S' },
      { unitId: 'h_nyx', line: 'back', level: 20, rank: 'S' },
    ],
  },
];

export const SEASON_LEADERBOARD = [
  { pos: 1, name: 'Rafael Kurosawa', guild: 'Vanguarda do Eclipse', rating: 1840, rank: 'SS' as RankTier },
  { pos: 2, name: 'Beatriz Monteiro', guild: 'Luar Cinzento', rating: 1715, rank: 'S' as RankTier },
  { pos: 3, name: 'Henrique Salles', guild: 'Ordem da Penumbra', rating: 1620, rank: 'S' as RankTier },
  { pos: 4, name: 'Camila Rangel', guild: 'Ordem da Penumbra', rating: 1495, rank: 'A' as RankTier },
  { pos: 5, name: 'Marcos Viera', guild: 'Corvos do Alvor', rating: 1310, rank: 'B' as RankTier },
];

export function getHunterById(id: string): HunterDef | undefined {
  return HUNTERS.find((h) => h.id === id);
}

export function getEnemyById(id: string): EnemyDef | undefined {
  return ENEMIES.find((e) => e.id === id);
}

export function getRiftById(id: string): RiftDef | undefined {
  return RIFTS.find((r) => r.id === id);
}

export function getRegionById(id: string): RegionDef | undefined {
  return REGIONS.find((r) => r.id === id);
}

export function getEquipmentById(id: string): EquipmentDef | undefined {
  return EQUIPMENT_CATALOG.find((e) => e.id === id);
}
