import { NextResponse } from 'next/server';
import { GameServiceError, newRequestId, toErrorResponse } from '@/src/game/service/errors';
import { persistCloudProtagonistCreation } from '@/src/game/service/cloudRepository';
import { createSupabaseAdminClient, verifyBearerUser } from '@/src/lib/supabase/server';
import type { HunterClass, ProtagonistConfig } from '@/src/types/game';

const VALID_CLASSES: HunterClass[] = ['Guerreiro', 'Assassino', 'Mago', 'Arqueiro', 'Suporte', 'Invocador'];
const VALID_HAIR = ['Curto', 'Longo', 'Prateado', 'Encapuzado'] as const;
const VALID_CLOAK = ['Dourado', 'Violeta', 'Cobalto', 'Obsidiana'] as const;

export async function POST(req: Request) {
  const requestId = newRequestId();
  try {
    const { user } = await verifyBearerUser(req);
    const body = (await req.json()) as Partial<ProtagonistConfig>;
    if (!body || typeof body !== 'object' || typeof body.name !== 'string') {
      throw new GameServiceError('INVALID_PAYLOAD', 400, 'Dados do protagonista inválidos.');
    }
    if (!body.primaryClass || !VALID_CLASSES.includes(body.primaryClass)) {
      throw new GameServiceError('INVALID_PAYLOAD', 400, 'Classe inválida.');
    }
    const hairStyle = VALID_HAIR.includes(body.hairStyle as (typeof VALID_HAIR)[number])
      ? (body.hairStyle as ProtagonistConfig['hairStyle'])
      : 'Curto';
    const cloakAccent = VALID_CLOAK.includes(body.cloakAccent as (typeof VALID_CLOAK)[number])
      ? (body.cloakAccent as ProtagonistConfig['cloakAccent'])
      : 'Dourado';

    const admin = createSupabaseAdminClient();
    const protagonist = await persistCloudProtagonistCreation(admin, user.id, {
      name: body.name,
      primaryClass: body.primaryClass,
      unlockedClasses: [body.primaryClass],
      hairStyle,
      cloakAccent,
      created: true,
    });

    return NextResponse.json({ protagonist, requestId }, { headers: { 'X-Request-Id': requestId } });
  } catch (err) {
    return toErrorResponse(err, requestId);
  }
}
