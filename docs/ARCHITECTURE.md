# Arquitetura — ECLIPSE 1.1

A stack **Next.js 15 + React 19 + TypeScript + Tailwind CSS + HTML5 Canvas 2D** foi preservada integralmente (sem migração para Vite).

## Camadas
1. **Cliente (`src/components/*`, `src/game/audio/synth.ts`)**
   - Interface, navegação, animações e reprodução fiel do combate via Canvas 2D.
   - Não decide resultados oficiais quando o backend Supabase está ativo.
2. **Camada de Domínio / Game Service (`src/game/service/*`, `src/game/validation/*`, `src/game/simulation/*`, `src/game/formulas/*`)**
   - Motor determinístico (`simulateCombat`, `rulesVersion = "1.1.0"`).
   - Validação de payload em tempo de execução (`src/game/validation/schemas.ts`).
   - Guarda de idempotência (`src/game/service/idempotency.ts`) e erros estruturados (`src/game/service/errors.ts`).
3. **Rotas API (`app/api/*`)**
   - `GET /api/health` — status da versão de regras e modo de autoridade (`supabase` ou `local_preview`).
   - `POST /api/combat/start` (e alias `POST /api/combat/simulate`) — simulação determinística com `Idempotency-Key`, CSPRNG e validação de requisitos.
   - `POST /api/rifts/offline/claim` (e alias `POST /api/rifts/offline`) — resgate offline com teto de 8h e maior fenda concluída real.
   - `POST /api/recruitment/pull` — recrutamento com CSPRNG, pity auditável e bônus documentado de fragmentos compartilhados.
4. **Supabase / PostgreSQL (`supabase/migrations/*`)**
   - Schema oficial (`0001_eclipse_1_1_schema.sql`), RLS restritiva (`0002_eclipse_1_1_rls.sql`) e seed idempotente (`0003_eclipse_1_1_seed.sql`).
