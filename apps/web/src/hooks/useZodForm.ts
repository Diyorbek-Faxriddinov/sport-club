import { useCallback, useState, type ChangeEvent, type FormEvent } from 'react';
import type { z } from 'zod';

type Errors<T> = Partial<Record<keyof T & string, string>>;

/**
 * Yengil forma holati + zod validatsiyasi.
 * `values` — inputlardagi xom qiymatlar (asosan satrlar), `submit` — sxemadan o'tgan toza ma'lumot.
 */
export function useZodForm<T extends Record<string, unknown>, Out>(schema: z.ZodType<Out>, initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Errors<T>>({});

  const set = useCallback(<K extends keyof T & string>(key: K, value: T[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  }, []);

  const patch = useCallback((p: Partial<T>) => setValues((v) => ({ ...v, ...p })), []);

  /** Oddiy input/select/textarea uchun prop'lar */
  const field = <K extends keyof T & string>(key: K) => ({
    name: key,
    value: (values[key] ?? '') as string,
    invalid: !!errors[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(key, e.target.value as T[K]),
  });

  const validate = (): Out | null => {
    const r = schema.safeParse(values);
    if (r.success) return r.data;
    const next: Errors<T> = {};
    for (const issue of r.error.issues) {
      const k = String(issue.path[0] ?? '') as keyof T & string;
      if (k && !next[k]) next[k] = issue.message;
    }
    setErrors(next);
    return null;
  };

  const submit = (fn: (data: Out) => unknown) => (e?: FormEvent) => {
    e?.preventDefault();
    const data = validate();
    if (data !== null) void fn(data);
  };

  const reset = useCallback((next: T) => {
    setValues(next);
    setErrors({});
  }, []);

  /** Server qaytargan 422 xatolarini maydonlarga joylash */
  const setServerErrors = (issues: { path: (string | number)[]; message: string }[]) => {
    const next: Errors<T> = {};
    for (const i of issues) {
      const k = String(i.path[0] ?? '') as keyof T & string;
      if (k) next[k] = i.message;
    }
    setErrors(next);
  };

  return { values, errors, set, patch, field, submit, reset, setErrors, setServerErrors };
}
