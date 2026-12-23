# Combate e Regras Determinísticas — ECLIPSE 1.1.0

- **Versão de regras:** `RULES_VERSION = "1.1.0"` (incluída em todo `CombatSimulationResult`).
- **PRNG:** Mulberry32 alimentado por seed gerada no servidor via `crypto.randomInt`.
- **Desempate de turnos:** velocidade decrescente (`b.spd - a.spd`), seguido por ordenação léxica estável de `uid` (`a.uid.localeCompare(b.uid)`).
- **Queimadura (`burn`):** aplica dano periódico real a cada `1.0s` enquanto ativa, creditando o dano ao causador e emitindo evento de `ko` se eliminar o alvo.
- **Passivas de classe (`kind: 'passive'`):**
  - *Guerreiro (Postura Inabalável):* +12% DEF na linha de frente.
  - *Assassino (Instinto Letal):* +8% CRIT e +15% dano crítico adicional.
  - *Mago (Ressonância Violeta):* até +18% dano escalado com energia atual.
  - *Arqueiro (Olho de Vigia):* +10 VEL.
  - *Suporte (Harmonia do Éter):* +3 energia por ação aliada enquanto vivo.
  - *Invocador (Pacto Dimensional):* +25% HP e ATQ em espectros conjurados.
- **Invocações:** limite de 2 simultâneas com `slotIndex` distinto (`5+`).
- **Chefe Mundial:** encontro com `WORLD_BOSS_ENCOUNTER_HP = 120_000` por tentativa; o dano registrado abate do HP global da temporada.
