import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { z } from 'zod';

/** API xatosi: { error, ...data } ko'rinishida qaytadi (docs/API.md) */
export class HttpError extends Error {
  readonly status: number;
  readonly data?: Record<string, unknown>;

  constructor(status: number, message: string, data?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export const notFound = (what: string) => new HttpError(404, `${what} topilmadi`);

/** Bitta maydonga bog'langan xato (frontend uni shu maydon ostida ko'rsatadi) */
export const fieldError = (status: number, message: string, path: string, fieldMessage = message) =>
  new HttpError(status, message, { issues: [{ path: [path], message: fieldMessage }] });

export function validate<T>(schema: z.ZodType<T>, input: unknown): T {
  const r = schema.safeParse(input ?? {});
  if (!r.success) {
    const issues = r.error.issues.map((i) => ({ path: i.path.map((p) => (typeof p === 'symbol' ? String(p) : p)), message: i.message }));
    throw new HttpError(422, issues[0]?.message ?? "Ma'lumotlar noto'g'ri", { issues });
  }
  return r.data;
}

/** URL'dagi :id ni butun songa aylantiradi */
export function idParam(value: string | string[] | undefined): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(404, 'Yozuv topilmadi');
  return n;
}

const MYSQL_ERRORS: Record<string, [number, string]> = {
  ER_DUP_ENTRY: [409, 'Bunday yozuv allaqachon mavjud'],
  ER_ROW_IS_REFERENCED: [409, "Bog'liq yozuvlar mavjud — o'chirib bo'lmaydi"],
  ER_ROW_IS_REFERENCED_2: [409, "Bog'liq yozuvlar mavjud — o'chirib bo'lmaydi"],
  ER_NO_REFERENCED_ROW_2: [422, "Bog'langan yozuv topilmadi"],
  ER_CHECK_CONSTRAINT_VIOLATED: [422, "Ma'lumotlar cheklovga mos emas"],
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, ...err.data });
    return;
  }
  const e = err as { type?: string; code?: string; cause?: { code?: string } };
  if (e?.type === 'entity.parse.failed') {
    res.status(400).json({ error: "So'rov tanasi noto'g'ri JSON" });
    return;
  }
  if (e?.type === 'entity.too.large') {
    res.status(413).json({ error: "So'rov hajmi juda katta" });
    return;
  }
  const mapped = MYSQL_ERRORS[e?.code ?? e?.cause?.code ?? ''];
  if (mapped) {
    res.status(mapped[0]).json({ error: mapped[1] });
    return;
  }
  console.error('[api] kutilmagan xato:', err);
  res.status(500).json({ error: 'Server xatosi. Keyinroq urinib ko‘ring.' });
};

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Endpoint topilmadi' });
};
