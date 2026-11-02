import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/helpers';

interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, hint, error, required, children, className }: FieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="flex items-center gap-1 text-sm font-semibold text-ink">
        {label}
        {required && <span className="text-danger">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs leading-relaxed text-muted">{hint}</p>}
      {error && (
        <p className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export function TextInput({ className, invalid, ...props }: TextInputProps) {
  return (
    <input
      className={cn('field-base', invalid && 'border-danger focus:border-danger', className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export function TextArea({ className, invalid, rows = 4, ...props }: TextAreaProps) {
  return (
    <textarea
      rows={rows}
      className={cn('field-base resize-y leading-relaxed', invalid && 'border-danger', className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export function Select({ className, children, invalid, ...props }: SelectProps) {
  return (
    <select className={cn('field-base cursor-pointer', className)} aria-invalid={invalid || undefined} {...props}>
      {children}
    </select>
  );
}

export function LabeledInput({
  label,
  hint,
  error,
  required,
  className,
  ...props
}: TextInputProps & { label: string; hint?: string; error?: string; required?: boolean }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} required={required} className={className}>
      <TextInput id={id} invalid={Boolean(error)} {...props} />
    </Field>
  );
}
