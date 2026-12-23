import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';

export type GameErrorCode =
  | 'INVALID_PAYLOAD'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'IDEMPOTENCY_CONFLICT'
  | 'IDEMPOTENCY_PAYLOAD_MISMATCH'
  | 'RIFT_LOCKED'
  | 'INSUFFICIENT_RESOURCES'
  | 'INSUFFICIENT_ENERGY'
  | 'LIMIT_REACHED'
  | 'RATE_LIMITED'
  | 'BACKEND_NOT_CONFIGURED'
  | 'SCHEMA_NOT_READY'
  | 'INTERNAL_ERROR';

export class GameServiceError extends Error {
  readonly code: GameErrorCode;
  readonly httpStatus: number;
  readonly details?: Record<string, unknown>;

  constructor(
    code: GameErrorCode,
    httpStatus: number,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'GameServiceError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
  }
}

export function newRequestId(): string {
  return `req_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

export function toErrorResponse(err: unknown, requestId = newRequestId()) {
  if (err instanceof GameServiceError) {
    return NextResponse.json(
      {
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
          requestId,
        },
      },
      { status: err.httpStatus }
    );
  }

  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Erro interno ao processar a solicitação.',
        requestId,
      },
    },
    { status: 500 }
  );
}
