# Roadmap — ECLIPSE 1.1

- [x] **1.1.0 — Fundação e Estabilização:** `RULES_VERSION`, correções de combate (`burn`, passivas, desempate, summons, IA), rebalanceamento das Fendas 4–10 e Arena, validação rigorosa de save, camada de serviço/idempotência, rotas hardened, migrações SQL/RLS, docs e wiring de `awakening`/`xpPool`/`recruitHistory`/`evolutionLog`.
- [ ] **1.1.1 — Conexão Supabase Ativa:** configurar `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`, executar migrações `0001..0003` e ativar Auth JWT real.
- [ ] **1.1.2 — Persistência Autoritativa Completa:** mover `bootstrap`, combate, offline, energia e ledger para transações PostgreSQL com `SELECT ... FOR UPDATE`.
- [ ] **1.1.3 — Multiplayer Real (Guildas, Arena e Chefe Mundial):** ativar Realtime no HP global do Chefe Mundial e snapshots reais de defesa na Arena.
