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
  primary:
    'bg-[#0F3D3E] text-[#FAF8F4] border border-[#0B2E2F] hover:bg-[#0B2E2F] active:bg-[#072122] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(15,61,62,0.14)]',
  secondary:
    'bg-[#B45309] text-[#FAF8F4] border border-[#92400E] hover:bg-[#92400E] active:bg-[#78350F] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_1px_2px_rgba(180,83,9,0.14)]',
  outline:
    'bg-white text-[#18181B] border border-[#D8D1C5] hover:bg-[#F3EFE7] hover:border-[#C7BEB0] shadow-[0_1px_1px_rgba(24,24,27,0.02)]',
  ghost:
    'bg-transparent text-[#52525B] border border-transparent hover:bg-[#F3EFE7] hover:text-[#18181B]',
  danger:
    'bg-[#B91C1C] text-white border border-[#991B1B] hover:bg-[#991B1B] active:bg-[#7F1D1D] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
};

const buttonSizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[12.5px] tracking-[-0.01em] gap-1.5 rounded-lg',
  md: 'h-9.5 px-4 text-[13.5px] tracking-[-0.01em] gap-2 rounded-[10px]',
  lg: 'h-10.5 px-5 text-sm tracking-[-0.01em] gap-2 rounded-[10px]',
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
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-medium cursor-pointer transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D3E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F4] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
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
        'bg-white rounded-xl border border-[#E6E1D6] shadow-[0_1px_2px_rgba(24,24,27,0.03)]',
        hover &&
          'hover:border-[#CFC7B8] hover:shadow-[0_4px_14px_rgba(24,24,27,0.05)] transition-all duration-200',
        interactive &&
          'hover:-translate-y-[1px] hover:border-[#0F3D3E]/35 hover:shadow-[0_6px_18px_rgba(15,61,62,0.06)] transition-all duration-200 cursor-pointer',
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
          <label htmlFor={inputId} className="block text-[13px] font-medium text-[#27272A]">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#71717A]">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full h-9.5 rounded-[10px] border bg-white px-3.5 text-[13.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15 focus:border-[#0F3D3E] disabled:bg-[#F3EFE7] disabled:text-[#71717A]',
              leftIcon ? 'pl-9.5' : '',
              error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : 'border-[#DDD6C9]',
              className
            )}
            {...props}
          />
        </div>
        {error ? (
          <p className="text-xs text-rose-600">{error}</p>
        ) : hint ? (
          <p className="text-xs text-slate-500">{hint}</p>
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
          <label htmlFor={selectId} className="block text-sm font-medium text-slate-700">
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full h-10 rounded-xl border bg-white px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25 focus:border-[#0D9488] disabled:bg-slate-50 disabled:text-slate-500',
            error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : 'border-[#E2DFD7]',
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
          <p className="text-xs text-rose-600">{error}</p>
        ) : hint ? (
          <p className="text-xs text-slate-500">{hint}</p>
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
          <label htmlFor={textareaId} className="block text-sm font-medium text-slate-700">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          className={cn(
            'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25 focus:border-[#0D9488] disabled:bg-slate-50 disabled:text-slate-500',
            error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : 'border-[#E2DFD7]',
            className
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-rose-600">{error}</p>
        ) : hint ? (
          <p className="text-xs text-slate-500">{hint}</p>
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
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
              'w-full bg-white rounded-2xl border border-[#E7E5E0] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]',
              modalSizeClasses[size]
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {(title || description) && (
              <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#E7E5E0]">
                <div>
                  {title && (
                    <h2 className="text-lg font-semibold text-slate-900 font-display">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p className="mt-0.5 text-sm text-slate-500">{description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>

            {footer && (
              <div className="px-6 py-4 bg-[#FAFAF8] border-t border-[#E7E5E0] flex items-center justify-end gap-2.5">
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
  default: 'bg-[#F3EFE7] text-[#3F3F46] border-[#E6E1D6]',
  primary: 'bg-[#0F3D3E]/[0.07] text-[#0F3D3E] border-[#0F3D3E]/15',
  accent: 'bg-[#B45309]/[0.08] text-[#92400E] border-[#B45309]/20',
  success: 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80',
  warning: 'bg-amber-50/80 text-amber-800 border-amber-200/80',
  danger: 'bg-rose-50/80 text-rose-800 border-rose-200/80',
  info: 'bg-sky-50/80 text-sky-800 border-sky-200/80',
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
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-[0.01em]',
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
        'flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[#D8D4CA] bg-[#FAFAF8] px-6 py-12',
        className
      )}
    >
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-[#0F5C5C]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-slate-900 font-display">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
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
    <div className={cn('inline-flex items-center gap-2 text-slate-600', className)}>
      <Loader2 className={cn('animate-spin text-[#0F5C5C]', spinnerSizeClasses[size])} />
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
    container: 'bg-sky-50/90 border-sky-200 text-sky-900',
    icon: <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />,
  },
  success: {
    container: 'bg-emerald-50/90 border-emerald-200 text-emerald-900',
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />,
  },
  warning: {
    container: 'bg-amber-50/90 border-amber-200 text-amber-900',
    icon: <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />,
  },
  danger: {
    container: 'bg-rose-50/90 border-rose-200 text-rose-900',
    icon: <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />,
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
        'flex items-start gap-3 rounded-xl border px-4 py-3 text-sm',
        style.container,
        className
      )}
    >
      {style.icon}
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div className="text-sm opacity-90">{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="rounded-md p-1 opacity-70 hover:opacity-100 cursor-pointer"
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
  primary: 'bg-[#0F3D3E]',
  accent: 'bg-[#B45309]',
  success: 'bg-emerald-700',
  warning: 'bg-[#C27803]',
  danger: 'bg-[#B91C1C]',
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
        <div className="flex items-center justify-between text-[12px] font-medium text-[#52525B] tabular-nums">
          <span>{label}</span>
          {showValue && <span className="text-[#18181B]">{Math.round(percentage)}%</span>}
        </div>
      )}
      <div
        className={cn(
          'w-full overflow-hidden rounded-full bg-[#EAE5DC]',
          size === 'sm' ? 'h-1.5' : 'h-2'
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
