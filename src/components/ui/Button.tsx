import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/helpers';

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-[#fff8ef] hover:bg-brand-strong shadow-[0_10px_24px_-12px_rgba(112,69,46,.6)] dark:text-[#221a13] dark:shadow-none',
  secondary: 'bg-surface text-ink border border-line hover:border-caramel hover:bg-elevated',
  soft: 'bg-peach/60 text-brand hover:bg-peach dark:bg-elevated dark:text-brand dark:hover:bg-[#3a332b]',
  ghost: 'bg-transparent text-ink hover:bg-peach/50 dark:hover:bg-elevated',
  danger: 'bg-danger text-white hover:brightness-95',
  link: 'bg-transparent text-brand underline-offset-4 hover:underline px-0',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-xl gap-1.5',
  md: 'h-11 px-5 text-[0.95rem] rounded-2xl gap-2',
  lg: 'h-[52px] px-7 text-base rounded-2xl gap-2.5',
  icon: 'h-11 w-11 rounded-2xl justify-center',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  iconEnd?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading, icon, iconEnd, fullWidth, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex select-none items-center justify-center font-semibold transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        size === 'icon' ? SIZES.icon : SIZES[size],
        variant === 'link' && 'h-auto min-h-0',
        fullWidth && 'w-full',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-[1.15em] w-[1.15em] animate-spin" aria-hidden /> : icon}
      {children}
      {iconEnd}
    </button>
  );
});
