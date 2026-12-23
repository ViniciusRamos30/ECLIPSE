-- ECLIPSE 1.1 — Políticas Row Level Security (RLS)
-- Regra de ouro: clientes autenticados têm apenas SELECT nos próprios registros
-- e catálogos. Todas as escritas econômicas e de progressão ocorrem via
-- Game Service (service_role) ou RPC transacional auditada.

-- Catálogos (somente leitura)
alter table public.catalog_hunters enable row level security;
alter table public.catalog_skills enable row level security;
alter table public.catalog_equipment enable row level security;
alter table public.catalog_rifts enable row level security;
alter table public.world_boss_seasons enable row level security;

create policy "catalog_hunters_read" on public.catalog_hunters for select to authenticated using (true);
create policy "catalog_skills_read" on public.catalog_skills for select to authenticated using (true);
create policy "catalog_equipment_read" on public.catalog_equipment for select to authenticated using (true);
create policy "catalog_rifts_read" on public.catalog_rifts for select to authenticated using (true);
create policy "world_boss_seasons_read" on public.world_boss_seasons for select to authenticated using (true);

-- Perfil e estado do jogador
alter table public.profiles enable row level security;
alter table public.player_progress enable row level security;
alter table public.protagonists enable row level security;
alter table public.player_hunters enable row level security;
alter table public.hunter_progression enable row level security;
alter table public.player_inventory enable row level security;
alter table public.equipment_instances enable row level security;
alter table public.player_resources enable row level security;
alter table public.player_energy enable row level security;
alter table public.rift_progress enable row level security;
alter table public.combat_records enable row level security;
alter table public.world_boss_attempts enable row level security;
alter table public.recruitment_pity enable row level security;
alter table public.recruitment_history enable row level security;
alter table public.transactions enable row level security;
alter table public.idempotency_keys enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

create policy "player_progress_select_own" on public.player_progress
  for select to authenticated using (auth.uid() = user_id);

create policy "protagonists_select_own" on public.protagonists
  for select to authenticated using (auth.uid() = user_id);

create policy "player_hunters_select_own" on public.player_hunters
  for select to authenticated using (auth.uid() = user_id);

create policy "hunter_progression_select_own" on public.hunter_progression
  for select to authenticated using (auth.uid() = user_id);

create policy "player_inventory_select_own" on public.player_inventory
  for select to authenticated using (auth.uid() = user_id);

create policy "equipment_instances_select_own" on public.equipment_instances
  for select to authenticated using (auth.uid() = user_id);

create policy "player_resources_select_own" on public.player_resources
  for select to authenticated using (auth.uid() = user_id);

create policy "player_energy_select_own" on public.player_energy
  for select to authenticated using (auth.uid() = user_id);

create policy "rift_progress_select_own" on public.rift_progress
  for select to authenticated using (auth.uid() = user_id);

create policy "combat_records_select_own" on public.combat_records
  for select to authenticated using (auth.uid() = user_id);

create policy "world_boss_attempts_select_own" on public.world_boss_attempts
  for select to authenticated using (auth.uid() = user_id);

create policy "recruitment_pity_select_own" on public.recruitment_pity
  for select to authenticated using (auth.uid() = user_id);

create policy "recruitment_history_select_own" on public.recruitment_history
  for select to authenticated using (auth.uid() = user_id);

create policy "transactions_select_own" on public.transactions
  for select to authenticated using (auth.uid() = user_id);

create policy "idempotency_keys_select_own" on public.idempotency_keys
  for select to authenticated using (auth.uid() = user_id);

-- Guildas (leitura escopada)
alter table public.guilds enable row level security;
alter table public.guild_members enable row level security;
alter table public.guild_contributions enable row level security;

create policy "guilds_select_all_auth" on public.guilds
  for select to authenticated using (true);

-- Função auxiliar SECURITY DEFINER para evitar recursão infinita (42P17) em RLS
create or replace function public.is_guild_member(p_guild_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.guild_members gm
    where gm.guild_id = p_guild_id
      and gm.user_id = auth.uid()
  );
$$;

revoke all on function public.is_guild_member(uuid) from public;
grant execute on function public.is_guild_member(uuid) to authenticated;

drop policy if exists "guild_members_select_same_guild" on public.guild_members;
create policy "guild_members_select_same_guild" on public.guild_members
  for select to authenticated using (
    user_id = auth.uid() or public.is_guild_member(guild_id)
  );

drop policy if exists "guild_contributions_select_same_guild" on public.guild_contributions;
create policy "guild_contributions_select_same_guild" on public.guild_contributions
  for select to authenticated using (
    user_id = auth.uid() or public.is_guild_member(guild_id)
  );

