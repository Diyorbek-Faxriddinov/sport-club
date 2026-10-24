import { AnimatePresence, motion } from 'motion/react';
import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Input, Select, Textarea, type InputProps, type SelectProps, type TextareaProps } from './Input';

interface FieldProps {
  label?: ReactNode;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  htmlFor?: string;
  children: ReactNode;
}

export function Field({ label, error, hint, required, className, htmlFor, children }: FieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-ink/90">
          {label}
          {required && <span className="ml-0.5 text-brand-500">*</span>}
        </label>
      )}
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p
            key="error"
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="text-xs font-medium text-rose-500"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <p key="hint" className="text-xs text-subtle">
            {hint}
          </p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

type Common = Omit<FieldProps, 'children' | 'htmlFor'>;

export function TextField({ label, error, hint, required, className, ...props }: Common & InputProps) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id}>
      <Input id={id} invalid={!!error} {...props} />
    </Field>
  );
}

export function SelectField({ label, error, hint, required, className, children, ...props }: Common & SelectProps) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id}>
      <Select id={id} invalid={!!error} {...props}>
        {children}
      </Select>
    </Field>
  );
}

export function TextareaField({ label, error, hint, required, className, ...props }: Common & TextareaProps) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id}>
      <Textarea id={id} invalid={!!error} {...props} />
    </Field>
  );
}
