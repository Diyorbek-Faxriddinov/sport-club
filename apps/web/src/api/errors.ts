import type { ConflictPayload } from '@sportklub/shared';

export interface ValidationIssue {
  path: (string | number)[];
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }

  get issues(): ValidationIssue[] {
    const d = this.data as { issues?: ValidationIssue[] } | undefined;
    return d?.issues ?? [];
  }

  get conflict(): ConflictPayload | null {
    const d = this.data as Partial<ConflictPayload> | undefined;
    return this.status === 409 && d?.conflict ? (d as ConflictPayload) : null;
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof TypeError) return "Server bilan aloqa yo'q. Internetni tekshiring.";
  if (e instanceof Error) return e.message;
  return "Noma'lum xato";
}
