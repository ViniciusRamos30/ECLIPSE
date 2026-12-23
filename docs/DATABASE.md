# Banco de Dados — ECLIPSE 1.1 (Supabase / PostgreSQL)

## Ordem de execução das migrações
Execute os arquivos no **SQL Editor** do Supabase nesta ordem:

1. `supabase/migrations/0001_eclipse_1_1_schema.sql` — cria os catálogos globais e as 18 tabelas principais + tabelas de temporada do Chefe Mundial.
2. `supabase/migrations/0002_eclipse_1_1_rls.sql` — habilita RLS em todas as tabelas, cria a função auxiliar `public.is_guild_member(uuid)` (`SECURITY DEFINER`) para evitar recursão em `guild_members` e bloqueia escritas diretas pelo cliente.
3. `supabase/migrations/0003_eclipse_1_1_seed.sql` — popula `catalog_rifts` (10 Fendas) e `world_boss_seasons` (Temporada 4).
4. `supabase/migrations/0004_eclipse_1_1_catalog_seed.sql` — popula `catalog_hunters` (12 caçadores), `catalog_skills` (30 habilidades) e `catalog_equipment` (30 equipamentos) exigidos pelas FKs de `equipment_instances` e `recruitment_history`.

## Modelo de segurança
- **Leitura:** o papel `authenticated` lê apenas os próprios registros (`auth.uid() = user_id`), os catálogos globais e membros da mesma guilda.
- **Escrita:** operações econômicas e de progressão são executadas exclusivamente no backend via `service_role` (ou RPC `SECURITY DEFINER`), sempre validadas por JWT Bearer e registradas em `transactions`.
