import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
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

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { className, invalid, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn('field-base', invalid && 'border-danger focus:border-danger', className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { className, invalid, rows = 4, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn('field-base resize-y leading-relaxed', invalid && 'border-danger', className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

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

export interface NumberInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'inputMode'> {
  value: string;
  onValueChange: (value: string) => void;
  invalid?: boolean;
  inputMode?: 'numeric' | 'decimal';
}

/**
 * A quantity field that keeps the raw text in state.
 *
 * `type="number"` silently rejects or rewrites Arabic/Persian digits and
 * intermediate values like "1." while the user is still typing. This input
 * stays a plain text field (with a numeric keyboard on mobile) and the value is
 * parsed with `parseNumericInput` only when the form is saved.
 *
 * `dir="ltr"` is deliberate: numbers are written left-to-right even inside an
 * RTL page. Without it the browser uses RTL bidi caret movement, where
 * ArrowLeft at the end of the number does nothing and ArrowRight moves
 * backwards, which makes mid-string editing feel broken.
 */
export function NumberInput({ value, onValueChange, className, invalid, inputMode = 'decimal', ...props }: NumberInputProps) {
  return (
    <input
      type="text"
      dir="ltr"
      inputMode={inputMode}
      value={value}
      onChange={(event) => onValueChange(event.target.value)}
      className={cn(
        'field-base text-end tabular-nums',
        invalid && 'border-danger focus:border-danger',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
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
