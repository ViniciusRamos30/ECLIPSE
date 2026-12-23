# ECLIPSE

RPG Idle de fantasia urbana sombria construído com Next.js 15, TypeScript, Tailwind CSS e HTML5 Canvas 2D.

## Funcionalidades incluídas (MVP)

- **Tela de título e criação do protagonista**: Escolha nome, classe inicial (6 classes), estilo visual e cor da vestimenta.
- **Combate automático em 2D**: Arena em Canvas com paralaxe, retratos, habilidades ativas/supremas, escudos, curas, invocações, hitstop, partículas, velocidades `1x` / `2x` / `3x`, pausa e áudio sintetizado via Web Audio API.
- **Simulação server-authoritative**: Rotas `POST /api/combat/simulate` e `POST /api/rifts/offline` (limite de armazenamento de 8h).
- **Conteúdo**: 6 classes, 12 caçadores, 15 inimigos, 3 chefes, 3 regiões, 10 Fendas, 30 habilidades e 30 equipamentos em 6 slots.
- **Sistemas**: Formação linha de frente/traseira, prioridades de IA por unidade, nível/ascensão/habilidades, forja de equipamentos, recrutamento com probabilidades transparentes e garantia progressiva, conversão de duplicatas em fragmentos, Organização, Guilda, Arena assíncrona e Chefe Mundial.
- **Persistência atual**: Progresso salvo localmente no navegador via `localStorage`, com dados iniciais pré-populados para o Hub multiplayer.

## Como executar localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

## Testes unitários

```bash
npx --yes tsx --test src/game/engine.test.ts
```

## Build de produção

```bash
npm run build
npm start
```
