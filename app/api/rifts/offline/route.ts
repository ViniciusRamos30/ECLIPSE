import { NextRequest, NextResponse } from 'next/server';
import { getRiftById } from '@/src/game/content/data';
import { calculateOfflineRewards } from '@/src/game/formulas/stats';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      lastClaimAt?: number;
      highestRiftId?: string;
      trainingLevel?: number;
    };

    const serverNow = Date.now();
    const lastClaimAt =
      typeof body.lastClaimAt === 'number' && Number.isFinite(body.lastClaimAt)
        ? Math.min(serverNow, Math.max(0, body.lastClaimAt))
        : serverNow;

    const elapsedSeconds = Math.max(0, Math.floor((serverNow - lastClaimAt) / 1000));
    const highestRiftId =
      typeof body.highestRiftId === 'string' && getRiftById(body.highestRiftId)
        ? body.highestRiftId
        : 'rift_1';
    const trainingLevel =
      typeof body.trainingLevel === 'number' && Number.isFinite(body.trainingLevel)
        ? Math.max(1, Math.min(20, Math.floor(body.trainingLevel)))
        : 1;

    const rewards = calculateOfflineRewards({
      elapsedSeconds,
      highestRiftId,
      trainingLevel,
    });

    return NextResponse.json({
      serverNow,
      ...rewards,
    });
  } catch {
    return NextResponse.json({ error: 'Falha ao calcular progresso offline.' }, { status: 500 });
  }
}
