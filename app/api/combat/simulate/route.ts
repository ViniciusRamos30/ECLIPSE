import { NextRequest, NextResponse } from 'next/server';
import { ARENA_OPPONENTS, getRiftById } from '@/src/game/content/data';
import { simulateCombat } from '@/src/game/simulation/engine';
import type { GameSaveState } from '@/src/types/game';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      save?: GameSaveState;
      riftId?: string;
      seed?: number;
      mode?: 'rift' | 'arena' | 'world_boss';
      opponentId?: string;
    };

    if (!body?.save || typeof body.save !== 'object' || !Array.isArray(body.save.formation)) {
      return NextResponse.json({ error: 'Estado da equipe inválido.' }, { status: 400 });
    }

    const mode = body.mode === 'arena' || body.mode === 'world_boss' ? body.mode : 'rift';
    const riftId = typeof body.riftId === 'string' && getRiftById(body.riftId) ? body.riftId : 'rift_1';
    const seed =
      typeof body.seed === 'number' && Number.isFinite(body.seed)
        ? Math.floor(body.seed)
        : Math.floor(Date.now() % 1_000_000);

    const arenaOpponent =
      mode === 'arena'
        ? ARENA_OPPONENTS.find((o) => o.id === body.opponentId) ?? ARENA_OPPONENTS[0]
        : undefined;

    const result = simulateCombat({
      save: body.save,
      riftId,
      seed,
      mode,
      arenaOpponent,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Falha ao simular combate no servidor.' }, { status: 500 });
  }
}
