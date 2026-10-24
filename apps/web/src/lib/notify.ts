import { toast } from 'sonner';
import { ApiError, errorMessage } from '@/api/errors';
import type { ValidationIssue } from '@/api/errors';

/** Forma yuborishdagi xato: maydon xatolarini joylaydi va toast ko'rsatadi */
export function handleFormError(e: unknown, setServerErrors?: (issues: ValidationIssue[]) => void) {
  if (e instanceof ApiError && e.issues.length && setServerErrors) setServerErrors(e.issues);
  toast.error(errorMessage(e));
}
