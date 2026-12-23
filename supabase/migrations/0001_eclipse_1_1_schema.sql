-- ECLIPSE 1.1 — Schema Oficial (PostgreSQL / Supabase)
-- Separação rigorosa entre catálogo global somente leitura (catalog_*)
-- e estado persistente por jogador protegido por RLS.

create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. CATÁLOGO GLOBAL (somente leitura para clientes autenticados)
-- =============================================================================

create table if not exists public.catalog_hunters (
  id text primary key,
  name text not null,
  title text not null,
  hunter_class text not null check (hunter_class in ('Guerreiro','Assassino','Mago','Arqueiro','Suporte','Invocador')),
  rarity text not null check (rarity in ('Comum','Incomum','Raro','Épico','Lendário','Mítico')),
  base_rank text not null check (base_rank in ('F','E','D','C','B','A','S','SS')),
  preferred_line text not null check (preferred_line in ('front','back')),
  base_stats jsonb not null,
  rules_version text not null default '1.1.0',
  updated_at timestamptz not null default now()
);

create table if not exists public.catalog_skills (
  id text primary key,
  name text not null,
  kind text not null check (kind in ('basic','active','supreme','passive')),
  hunter_class text not null check (hunter_class in ('Guerreiro','Assassino','Mago','Arqueiro','Suporte','Invocador')),
  power_multiplier numeric not null default 0,
  cooldown numeric not null default 0,
  energy_cost int not null default 0,
  energy_gain int not null default 0,
  target_type text not null,
  effect text null,
  effect_value numeric null,
  rules_version text not null default '1.1.0'
);

create table if not exists public.catalog_equipment (
  id text primary key,
  name text not null,
  slot text not null check (slot in ('Arma','Capacete','Armadura','Luvas','Botas','Acessório')),
  rarity text not null check (rarity in ('Comum','Incomum','Raro','Épico','Lendário','Mítico')),
  base_stats jsonb not null,
  rules_version text not null default '1.1.0'
);

create table if not exists public.catalog_rifts (
  id text primary key,
  name text not null,
  region_id text not null,
  chapter int not null check (chapter >= 1),
  category text not null check (category in ('Comum','Elite','Especial','Abissal','Mundial')),
  recommended_rank text not null check (recommended_rank in ('F','E','D','C','B','A','S','SS')),
  recommended_power int not null check (recommended_power > 0),
  energy_cost int not null default 0 check (energy_cost >= 0),
  waves jsonb not null,
  boss_id text null,
  rewards jsonb not null,
  unlock_after_rift_id text null references public.catalog_rifts(id),
  sort_order int not null default 0,
  rules_version text not null default '1.1.0'
);

create table if not exists public.world_boss_seasons (
  id text primary key,
  name text not null,
  title text not null,
  max_hp bigint not null check (max_hp > 0),
  current_hp bigint not null check (current_hp >= 0 and current_hp <= max_hp),
  max_daily_attempts int not null default 3 check (max_daily_attempts between 1 and 10),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  active boolean not null default true
);

-- =============================================================================
-- 2. PERFIL, PROGRESSO E PROTAGONISTA
-- =============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null default 'player' check (role in ('player','moderator','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_profiles_display_name_ci
  on public.profiles (lower(display_name));

create table if not exists public.player_progress (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  org_level int not null default 1 check (org_level >= 1),
  reputation bigint not null default 0 check (reputation >= 0),
  next_level_rep bigint not null default 180 check (next_level_rep >= 100),
  facility_treino int not null default 1 check (facility_treino between 1 and 20),
  facility_forja int not null default 1 check (facility_forja between 1 and 20),
  facility_arquivo int not null default 1 check (facility_arquivo between 1 and 20),
  highest_rift_id text not null default 'rift_1' references public.catalog_rifts(id),
  active_rift_id text not null default 'rift_1' references public.catalog_rifts(id),
  arena_rating int not null default 1120 check (arena_rating >= 0),
  arena_wins int not null default 0 check (arena_wins >= 0),
  last_offline_claim_at timestamptz not null default now(),
  rules_version text not null default '1.1.0',
  updated_at timestamptz not null default now()
);

create table if not exists public.protagonists (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 24),
  primary_class text not null check (primary_class in ('Guerreiro','Assassino','Mago','Arqueiro','Suporte','Invocador')),
  unlocked_classes text[] not null default array['Guerreiro']::text[],
  hair_style text not null check (hair_style in ('Curto','Longo','Prateado','Encapuzado')),
  cloak_accent text not null check (cloak_accent in ('Dourado','Violeta','Cobalto','Obsidiana')),
  created boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (primary_class = any(unlocked_classes))
);

-- =============================================================================
-- 3. CAÇADORES, PROGRESSÃO E INVENTÁRIO
-- =============================================================================

create table if not exists public.player_hunters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  hunter_def_id text not null, -- 'protagonist' ou catalog_hunters.id
  unlocked boolean not null default false,
  fragments int not null default 0 check (fragments >= 0),
  ai_priority text not null default 'supreme_ready'
    check (ai_priority in ('supreme_ready','heal_low','protect_ally','aoe_cluster','focus_threat')),
  acquired_at timestamptz not null default now(),
  unique (user_id, hunter_def_id)
);

create index if not exists idx_player_hunters_user_unlocked
  on public.player_hunters (user_id, unlocked);

create table if not exists public.hunter_progression (
  player_hunter_id uuid primary key references public.player_hunters(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  level int not null default 1 check (level between 1 and 200),
  xp bigint not null default 0 check (xp >= 0),
  ascension int not null default 0 check (ascension between 0 and 5),
  awakening int not null default 0 check (awakening between 0 and 3),
  rank_tier text not null default 'E' check (rank_tier in ('F','E','D','C','B','A','S','SS')),
  skill_level int not null default 1 check (skill_level between 1 and 10),
  formation_slot int null check (formation_slot is null or formation_slot between 0 and 4),
  formation_line text null check (formation_line is null or formation_line in ('front','back')),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_unique_formation_slot
  on public.hunter_progression (user_id, formation_slot)
  where formation_slot is not null;

create table if not exists public.player_inventory (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  max_slots int not null default 200 check (max_slots >= 50),
  used_slots int not null default 0 check (used_slots >= 0 and used_slots <= max_slots),
  updated_at timestamptz not null default now()
);

create table if not exists public.equipment_instances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.player_inventory(user_id) on delete cascade,
  def_id text not null references public.catalog_equipment(id),
  slot text not null check (slot in ('Arma','Capacete','Armadura','Luvas','Botas','Acessório')),
  level int not null default 1 check (level between 1 and 20),
  substats jsonb not null default '{}'::jsonb,
  equipped_hunter_id uuid null references public.player_hunters(id) on delete set null,
  locked boolean not null default false,
  acquired_at timestamptz not null default now()
);

create unique index if not exists idx_unique_equipped_slot
  on public.equipment_instances (equipped_hunter_id, slot)
  where equipped_hunter_id is not null;

create index if not exists idx_equipment_user_slot
  on public.equipment_instances (user_id, slot);

-- =============================================================================
-- 4. RECURSOS, ENERGIA, FENDAS E COMBATE
-- =============================================================================

create table if not exists public.player_resources (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  gold bigint not null default 0 check (gold >= 0),
  ether bigint not null default 0 check (ether >= 0),
  materials bigint not null default 0 check (materials >= 0),
  fragments bigint not null default 0 check (fragments >= 0),
  tickets int not null default 0 check (tickets >= 0),
  xp_pool bigint not null default 0 check (xp_pool >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.player_energy (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current int not null default 90 check (current >= 0),
  max_energy int not null default 100 check (max_energy >= 60),
  regen_seconds int not null default 180 check (regen_seconds >= 60),
  last_updated_at timestamptz not null default now(),
  check (current <= max_energy)
);

create table if not exists public.rift_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  rift_id text not null references public.catalog_rifts(id),
  cleared boolean not null default false,
  clear_count int not null default 0 check (clear_count >= 0),
  best_time_ms int null check (best_time_ms is null or best_time_ms > 0),
  first_cleared_at timestamptz null,
  last_cleared_at timestamptz null,
  primary key (user_id, rift_id)
);

create index if not exists idx_rift_progress_user_cleared
  on public.rift_progress (user_id, cleared);

create table if not exists public.combat_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('rift','arena','world_boss')),
  rift_id text null references public.catalog_rifts(id),
  opponent_id text null,
  seed bigint not null,
  rules_version text not null,
  victory boolean not null,
  duration_ms int not null check (duration_ms >= 0),
  waves_cleared int not null check (waves_cleared >= 0),
  total_waves int not null check (total_waves >= 1),
  total_damage bigint not null check (total_damage >= 0),
  total_healing bigint not null check (total_healing >= 0),
  mvp_unit_name text not null,
  input_snapshot jsonb not null,
  replay_payload jsonb not null,
  rewards jsonb not null,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index if not exists idx_combat_records_user_time
  on public.combat_records (user_id, created_at desc);

create table if not exists public.world_boss_attempts (
  id uuid primary key default gen_random_uuid(),
  season_id text not null references public.world_boss_seasons(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  attempt_date date not null default ((now() at time zone 'utc')::date),
  damage_dealt bigint not null check (damage_dealt >= 0),
  combat_record_id uuid not null references public.combat_records(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_wb_attempts_user_day
  on public.world_boss_attempts (season_id, user_id, attempt_date);

-- =============================================================================
-- 5. RECRUTAMENTO, GUILDAS, LEDGER E IDEMPOTÊNCIA
-- =============================================================================

create table if not exists public.recruitment_pity (
  user_id uuid not null references public.profiles(id) on delete cascade,
  banner_id text not null default 'standard',
  pity_counter int not null default 0 check (pity_counter between 0 and 29),
  total_summons int not null default 0 check (total_summons >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, banner_id)
);

create table if not exists public.recruitment_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  banner_id text not null default 'standard',
  hunter_def_id text not null references public.catalog_hunters(id),
  rarity text not null check (rarity in ('Comum','Incomum','Raro','Épico','Lendário','Mítico')),
  is_duplicate boolean not null,
  is_pity boolean not null,
  fragments_gained int not null default 0 check (fragments_gained >= 0),
  shared_fragments_gained int not null default 0 check (shared_fragments_gained >= 0),
  seed bigint not null,
  pull_index int not null check (pull_index >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_recruitment_history_user_time
  on public.recruitment_history (user_id, created_at desc);

create table if not exists public.guilds (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 3 and 32),
  emblem text not null default 'Eclipse Dourado',
  leader_id uuid not null references public.profiles(id),
  season int not null default 1 check (season >= 1),
  level int not null default 1 check (level >= 1),
  xp bigint not null default 0 check (xp >= 0),
  max_members int not null default 30 check (max_members between 5 and 100),
  total_contribution bigint not null default 0 check (total_contribution >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.guild_members (
  guild_id uuid not null references public.guilds(id) on delete cascade,
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('leader','officer','member')),
  contribution bigint not null default 0 check (contribution >= 0),
  joined_at timestamptz not null default now(),
  primary key (guild_id, user_id)
);

create table if not exists public.guild_contributions (
  id uuid primary key default gen_random_uuid(),
  guild_id uuid not null references public.guilds(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  resource_type text not null check (resource_type in ('gold','ether','materials')),
  amount bigint not null check (amount > 0),
  contribution_points int not null check (contribution_points > 0),
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index if not exists idx_guild_contributions_guild_time
  on public.guild_contributions (guild_id, created_at desc);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tx_type text not null,
  currency text not null check (currency in ('gold','ether','materials','fragments','tickets','xp_pool','energy')),
  delta bigint not null,
  balance_after bigint not null check (balance_after >= 0),
  source_type text not null,
  source_id text null,
  idempotency_key text null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_time
  on public.transactions (user_id, created_at desc);

create index if not exists idx_transactions_source
  on public.transactions (source_type, source_id);

create table if not exists public.idempotency_keys (
  user_id uuid not null references public.profiles(id) on delete cascade,
  key text not null,
  endpoint text not null,
  request_hash text not null,
  status text not null check (status in ('processing','completed','failed')),
  response_status int null,
  response_body jsonb null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  primary key (user_id, key, endpoint)
);

create index if not exists idx_idempotency_expires
  on public.idempotency_keys (expires_at);
