import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  X,
} from 'lucide-react';

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/* -------------------------------------------------------------------------- */
/* Button                                                                     */
/* -------------------------------------------------------------------------- */

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const buttonVariantClasses: Record<ButtonVariant, string> = {
  primary: 'glass-btn-primary font-semibold',
  secondary:
    'bg-[var(--gw-input-bg)] text-[var(--gw-ink)] border border-[var(--gw-border)] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] hover:brightness-105 hover:border-[var(--gw-accent)]/45',
  outline:
    'bg-transparent text-[var(--gw-ink)] border border-[var(--gw-border)] backdrop-blur-md hover:border-[var(--gw-accent)] hover:bg-[var(--gw-input-bg)]',
  ghost:
    'bg-transparent text-[var(--gw-muted)] border border-transparent hover:bg-[var(--gw-input-bg)] hover:text-[var(--gw-ink)]',
  danger:
    'bg-rose-600/85 text-white border border-rose-400/40 backdrop-blur-md hover:bg-rose-600 shadow-xs',
};

const buttonSizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-xl',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      disabled,
      className,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        data-solid-dark={variant === 'primary' || variant === 'danger' ? 'true' : undefined}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-medium cursor-pointer transition-all duration-150 hover:-translate-y-[0.5px] active:scale-[0.975] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gw-accent)] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:scale-100',
          buttonVariantClasses[variant],
          buttonSizeClasses[size],
          className
        )}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
        {children}
        {!loading && rightIcon}
      </button>
    );
  }
);
Button.displayName = 'Button';

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  interactive?: boolean;
}

const cardPaddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  hover = false,
  interactive = false,
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'gw-glass text-[var(--gw-ink)]',
        hover && 'gw-glass-interactive',
        interactive && 'gw-glass-interactive cursor-pointer',
        cardPaddingClasses[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Input                                                                      */
/* -------------------------------------------------------------------------- */

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, className, id, ...props }, ref) => {
    const inputId = id ?? (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-[var(--gw-ink)]">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[var(--gw-subtle)]">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full h-10 rounded-xl border bg-[var(--gw-input-bg)] backdrop-blur-md px-3.5 text-sm text-[var(--gw-ink)] placeholder:text-[var(--gw-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--gw-accent)]/35 focus:border-[var(--gw-accent)] disabled:opacity-55',
              leftIcon ? 'pl-10' : '',
              error
                ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
                : 'border-[var(--gw-border)]',
              className
            )}
            {...props}
          />
        </div>
        {error ? (
          <p className="text-xs font-medium text-[var(--gw-badge-danger-ink)]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[var(--gw-muted)]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = 'Input';

/* -------------------------------------------------------------------------- */
/* Select                                                                     */
/* -------------------------------------------------------------------------- */

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options?: SelectOption[];
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, options, className, id, children, ...props }, ref) => {
    const selectId = id ?? (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={selectId} className="block text-sm font-medium text-[var(--gw-ink)]">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full h-10 rounded-xl border bg-[var(--gw-input-bg)] backdrop-blur-md px-3.5 text-sm text-[var(--gw-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--gw-accent)]/35 focus:border-[var(--gw-accent)] disabled:opacity-55',
            error
              ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
              : 'border-[var(--gw-border)]',
            className
          )}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        {error ? (
          <p className="text-xs font-medium text-[var(--gw-badge-danger-ink)]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[var(--gw-muted)]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Select.displayName = 'Select';

/* -------------------------------------------------------------------------- */
/* Textarea                                                                   */
/* -------------------------------------------------------------------------- */

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, id, rows = 3, ...props }, ref) => {
    const textareaId =
      id ?? (label ? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={textareaId} className="block text-sm font-medium text-[var(--gw-ink)]">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          className={cn(
            'w-full rounded-xl border bg-[var(--gw-input-bg)] backdrop-blur-md px-3.5 py-2.5 text-sm text-[var(--gw-ink)] placeholder:text-[var(--gw-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--gw-accent)]/35 focus:border-[var(--gw-accent)] disabled:opacity-55',
            error
              ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
              : 'border-[var(--gw-border)]',
            className
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs font-medium text-[var(--gw-badge-danger-ink)]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[var(--gw-muted)]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

/* -------------------------------------------------------------------------- */
/* Modal                                                                      */
/* -------------------------------------------------------------------------- */

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const modalSizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
}) => {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
          transition={prefersReduced ? { duration: 0 } : { duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-md"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={
              prefersReduced
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.95, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 8 }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: 'spring', stiffness: 360, damping: 28 }
            }
            className={cn(
              'w-full glass-popover overflow-hidden flex flex-col max-h-[90vh] text-[var(--gw-ink)]',
              modalSizeClasses[size]
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {(title || description) && (
              <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--gw-border)]">
                <div>
                  {title && (
                    <h2 className="text-lg font-semibold text-[var(--gw-ink)] font-display">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="mt-0.5 text-sm text-[var(--gw-muted)]">{description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="rounded-xl p-1.5 text-[var(--gw-muted)] hover:bg-[var(--gw-input-bg)] hover:text-[var(--gw-ink)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>

            {footer && (
              <div className="px-6 py-4 bg-[var(--gw-input-bg)] border-t border-[var(--gw-border)] flex items-center justify-end gap-2.5">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* -------------------------------------------------------------------------- */
/* Badge                                                                      */
/* -------------------------------------------------------------------------- */

export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const badgeVariantClasses: Record<BadgeVariant, string> = {
  default: 'bg-[var(--gw-account-surface)] text-[var(--gw-ink)] border-[var(--gw-border)]',
  primary: 'bg-[var(--gw-accent)]/16 text-[var(--gw-accent)] border-[var(--gw-accent)]/35',
  accent:
    'bg-[var(--gw-badge-warning-bg)] text-[var(--gw-badge-warning-ink)] border-[var(--gw-badge-warning-border)]',
  success:
    'bg-[var(--gw-badge-success-bg)] text-[var(--gw-badge-success-ink)] border-[var(--gw-badge-success-border)]',
  warning:
    'bg-[var(--gw-badge-warning-bg)] text-[var(--gw-badge-warning-ink)] border-[var(--gw-badge-warning-border)]',
  danger:
    'bg-[var(--gw-badge-danger-bg)] text-[var(--gw-badge-danger-ink)] border-[var(--gw-badge-danger-border)]',
  info:
    'bg-[var(--gw-badge-info-bg)] text-[var(--gw-badge-info-ink)] border-[var(--gw-badge-info-border)]',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  className,
  children,
  ...props
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-md',
        badgeVariantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* EmptyState                                                                 */
/* -------------------------------------------------------------------------- */

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        'gw-glass flex flex-col items-center justify-center text-center border-dashed px-6 py-12',
        className
      )}
    >
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--gw-accent)]/15 border border-[var(--gw-accent)]/30 text-[var(--gw-accent)]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--gw-ink)] font-display">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-[var(--gw-muted)]">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Spinner                                                                    */
/* -------------------------------------------------------------------------- */

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

const spinnerSizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'md',
  label,
  className,
}) => {
  return (
    <div className={cn('inline-flex items-center gap-2 text-[var(--gw-muted)]', className)}>
      <Loader2 className={cn('animate-spin text-[var(--gw-accent)]', spinnerSizeClasses[size])} />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* AlertBanner                                                                */
/* -------------------------------------------------------------------------- */

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertBannerProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const alertStyles: Record<AlertVariant, { container: string; icon: React.ReactNode }> = {
  info: {
    container:
      'bg-[var(--gw-badge-info-bg)] border-[var(--gw-badge-info-border)] text-[var(--gw-ink)] backdrop-blur-xl',
    icon: <Info className="h-4 w-4 text-[var(--gw-badge-info-ink)] shrink-0 mt-0.5" />,
  },
  success: {
    container:
      'bg-[var(--gw-badge-success-bg)] border-[var(--gw-badge-success-border)] text-[var(--gw-ink)] backdrop-blur-xl',
    icon: <CheckCircle2 className="h-4 w-4 text-[var(--gw-badge-success-ink)] shrink-0 mt-0.5" />,
  },
  warning: {
    container:
      'bg-[var(--gw-badge-warning-bg)] border-[var(--gw-badge-warning-border)] text-[var(--gw-ink)] backdrop-blur-xl',
    icon: <AlertTriangle className="h-4 w-4 text-[var(--gw-badge-warning-ink)] shrink-0 mt-0.5" />,
  },
  danger: {
    container:
      'bg-[var(--gw-badge-danger-bg)] border-[var(--gw-badge-danger-border)] text-[var(--gw-ink)] backdrop-blur-xl',
    icon: <AlertCircle className="h-4 w-4 text-[var(--gw-badge-danger-ink)] shrink-0 mt-0.5" />,
  },
};

export const AlertBanner: React.FC<AlertBannerProps> = ({
  variant = 'info',
  title,
  children,
  onDismiss,
  className,
}) => {
  const style = alertStyles[variant];
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm',
        style.container,
        className
      )}
    >
      {style.icon}
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold mb-0.5 text-[var(--gw-ink)]">{title}</p>}
        <div className="text-sm text-[var(--gw-muted)]">{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="rounded-lg p-1 opacity-75 hover:opacity-100 hover:bg-black/5 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* ProgressBar                                                                */
/* -------------------------------------------------------------------------- */

export type ProgressVariant = 'primary' | 'accent' | 'success' | 'warning' | 'danger';

export interface ProgressBarProps {
  value: number; // 0 to 100
  max?: number;
  variant?: ProgressVariant;
  label?: string;
  showValue?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const progressBarColors: Record<ProgressVariant, string> = {
  primary: 'bg-[var(--gw-accent)]',
  accent: 'bg-amber-600',
  success: 'bg-emerald-600',
  warning: 'bg-amber-500',
  danger: 'bg-rose-600',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  variant = 'primary',
  label,
  showValue = false,
  size = 'md',
  className,
}) => {
  const prefersReduced = useReducedMotion();
  const percentage = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={cn('w-full space-y-1.5', className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between text-xs font-medium text-[var(--gw-muted)]">
          <span>{label}</span>
          {showValue && <span>{Math.round(percentage)}%</span>}
        </div>
      )}
      <div
        className={cn(
          'w-full overflow-hidden rounded-full bg-[var(--gw-border)]',
          size === 'sm' ? 'h-1.5' : 'h-2.5'
        )}
      >
        <motion.div
          className={cn('h-full rounded-full', progressBarColors[variant])}
          initial={prefersReduced ? { width: `${percentage}%` } : { width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { type: 'spring', stiffness: 120, damping: 20 }
          }
        />
      </div>
    </div>
  );
};
