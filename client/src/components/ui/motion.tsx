import React, { useEffect, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'framer-motion';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/* -------------------------------------------------------------------------- */
/* PageTransition                                                             */
/* -------------------------------------------------------------------------- */

export interface PageTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  children,
  className,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={
        prefersReduced
          ? { opacity: 1 }
          : { opacity: 0, y: 12, filter: 'blur(4px)' }
      }
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={
        prefersReduced
          ? { opacity: 1 }
          : { opacity: 0, y: -8, filter: 'blur(3px)' }
      }
      transition={
        prefersReduced
          ? { duration: 0 }
          : { duration: 0.42, ease: EASE_OUT_EXPO }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* StaggerContainer & StaggerItem                                             */
/* -------------------------------------------------------------------------- */

export interface StaggerContainerProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
  delayChildren?: number;
}

export const StaggerContainer: React.FC<StaggerContainerProps> = ({
  children,
  className,
  staggerDelay = 0.06,
  delayChildren = 0.02,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? 'visible' : 'hidden'}
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: prefersReduced
            ? { duration: 0 }
            : {
                staggerChildren: staggerDelay,
                delayChildren,
              },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerItem: React.FC<StaggerItemProps> = ({
  children,
  className,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: prefersReduced
          ? { opacity: 1, y: 0, filter: 'blur(0px)' }
          : { opacity: 0, y: 12, filter: 'blur(4px)' },
        visible: {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          transition: prefersReduced
            ? { duration: 0 }
            : { duration: 0.42, ease: EASE_OUT_EXPO },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* TabPanelMotion                                                             */
/* -------------------------------------------------------------------------- */

export interface TabPanelMotionProps {
  tabKey: string;
  children: React.ReactNode;
  className?: string;
}

export const TabPanelMotion: React.FC<TabPanelMotionProps> = ({
  tabKey,
  children,
  className,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={tabKey}
        initial={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 0, y: 10, filter: 'blur(4px)' }
        }
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 0, y: -6, filter: 'blur(3px)' }
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: 0.34, ease: EASE_OUT_EXPO }
        }
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

/* -------------------------------------------------------------------------- */
/* ScrollReveal                                                               */
/* -------------------------------------------------------------------------- */

export interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className,
  delay = 0,
  y = 14,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={
        prefersReduced
          ? { opacity: 1, y: 0, filter: 'blur(0px)' }
          : { opacity: 0, y, filter: 'blur(4px)' }
      }
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.15 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : { duration: 0.42, delay, ease: EASE_OUT_EXPO }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* -------------------------------------------------------------------------- */
/* AnimatedCounter                                                            */
/* -------------------------------------------------------------------------- */

export interface AnimatedCounterProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatter?: (val: number) => string;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  duration = 0.65,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatter,
  className,
}) => {
  const prefersReduced = useReducedMotion();
  const safeValue = Number.isFinite(value) ? value : 0;
  const motionVal = useMotionValue(prefersReduced ? safeValue : 0);
  const [displayValue, setDisplayValue] = useState<number>(
    prefersReduced ? safeValue : 0
  );

  useEffect(() => {
    if (prefersReduced) {
      motionVal.set(safeValue);
      setDisplayValue(safeValue);
      return;
    }

    const controls = animate(motionVal, safeValue, {
      duration,
      ease: EASE_OUT_EXPO,
      onUpdate: (latest) => setDisplayValue(latest),
    });

    return () => controls.stop();
  }, [safeValue, duration, prefersReduced, motionVal]);

  const formatted = formatter
    ? formatter(displayValue)
    : `${prefix}${displayValue.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}${suffix}`;

  return <span className={className}>{formatted}</span>;
};

/* -------------------------------------------------------------------------- */
/* SkeletonCard                                                               */
/* -------------------------------------------------------------------------- */

export interface SkeletonCardProps {
  lines?: number;
  showHeader?: boolean;
  className?: string;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  lines = 3,
  showHeader = true,
  className = '',
}) => {
  return (
    <div
      className={`rounded-[20px] border border-white/10 bg-white/[0.06] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] p-5 space-y-3 ${className}`}
      aria-hidden="true"
    >
      {showHeader && (
        <div className="flex items-center justify-between gap-3">
          <div className="h-5 w-1/3 rounded-lg animate-shimmer" />
          <div className="h-5 w-16 rounded-full animate-shimmer" />
        </div>
      )}
      <div className="space-y-2.5 pt-1">
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className="h-3.5 rounded-md animate-shimmer"
            style={{ width: idx === lines - 1 ? '62%' : '100%' }}
          />
        ))}
      </div>
    </div>
  );
};
