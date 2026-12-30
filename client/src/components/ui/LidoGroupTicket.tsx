import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { Heart, Sparkles, User, UserPlus, Users } from 'lucide-react';
import type { OnboardingGroupType } from '../../services/onboardingData';

export interface LidoGroupOption {
  type: OnboardingGroupType;
  shortLabel: string;
  description: string;
  defaultAdults: number;
  defaultChildren: number;
  stubNumber: number;
}

export const LIDO_GROUP_OPTIONS: LidoGroupOption[] = [
  {
    type: 'Solo',
    shortLabel: 'Solo',
    description: 'Just you',
    defaultAdults: 1,
    defaultChildren: 0,
    stubNumber: 1,
  },
  {
    type: 'Couple',
    shortLabel: 'Couple',
    description: '2 adults',
    defaultAdults: 2,
    defaultChildren: 0,
    stubNumber: 2,
  },
  {
    type: 'Family',
    shortLabel: 'Family',
    description: 'Adults + kids',
    defaultAdults: 2,
    defaultChildren: 2,
    stubNumber: 3,
  },
  {
    type: 'Friends',
    shortLabel: 'Friends',
    description: 'Weekend squad',
    defaultAdults: 4,
    defaultChildren: 0,
    stubNumber: 4,
  },
  {
    type: 'Custom Group',
    shortLabel: 'Custom',
    description: 'Any size',
    defaultAdults: 5,
    defaultChildren: 0,
    stubNumber: 5,
  },
];

export interface LidoGroupTicketProps {
  selectedType: OnboardingGroupType;
  adults: number;
  childrenCount: number;
  onSelect: (option: LidoGroupOption) => void;
}

function getGroupIcon(type: OnboardingGroupType): React.ReactNode {
  switch (type) {
    case 'Solo':
      return <User className="h-3.5 w-3.5" />;
    case 'Couple':
      return <Heart className="h-3.5 w-3.5" />;
    case 'Family':
      return <Users className="h-3.5 w-3.5" />;
    case 'Friends':
      return <Sparkles className="h-3.5 w-3.5" />;
    case 'Custom Group':
      return <UserPlus className="h-3.5 w-3.5" />;
  }
}

/**
 * Progressive 5-step tonal ramp inspired by Scrolltide Lido's tear-off stubs,
 * mapped to Weekora's Glass Theme warm-sand & forest-green tokens.
 */
const STUB_TONES: Array<{
  bg: string;
  ink: string;
  subInk: string;
  hoverBg: string;
}> = [
  {
    bg: 'color-mix(in srgb, var(--gw-accent) 8%, var(--gw-surface))',
    ink: 'var(--gw-ink)',
    subInk: 'var(--gw-muted)',
    hoverBg: 'color-mix(in srgb, var(--gw-accent) 14%, var(--gw-surface))',
  },
  {
    bg: 'color-mix(in srgb, var(--gw-accent) 18%, var(--gw-surface))',
    ink: 'var(--gw-ink)',
    subInk: 'var(--gw-muted)',
    hoverBg: 'color-mix(in srgb, var(--gw-accent) 24%, var(--gw-surface))',
  },
  {
    bg: 'color-mix(in srgb, var(--gw-accent) 34%, var(--gw-surface))',
    ink: 'var(--gw-ink)',
    subInk: 'var(--gw-ink)',
    hoverBg: 'color-mix(in srgb, var(--gw-accent) 42%, var(--gw-surface))',
  },
  {
    bg: 'color-mix(in srgb, var(--gw-accent) 62%, var(--gw-surface))',
    ink: 'var(--gw-accent-ink)',
    subInk: 'color-mix(in srgb, var(--gw-accent-ink) 84%, transparent)',
    hoverBg: 'color-mix(in srgb, var(--gw-accent) 70%, var(--gw-surface))',
  },
  {
    bg: 'var(--gw-accent)',
    ink: 'var(--gw-accent-ink)',
    subInk: 'color-mix(in srgb, var(--gw-accent-ink) 86%, transparent)',
    hoverBg: 'var(--gw-accent-bright)',
  },
];

const PERFORATION_HOLES = Array.from({ length: 13 }, (_, idx) => idx);

export const LidoGroupTicket: React.FC<LidoGroupTicketProps> = ({
  selectedType,
  adults,
  childrenCount,
  onSelect,
}) => {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const selectedIndex = Math.max(
    0,
    LIDO_GROUP_OPTIONS.findIndex((opt) => opt.type === selectedType),
  );
  const activeOption = LIDO_GROUP_OPTIONS[selectedIndex] ?? LIDO_GROUP_OPTIONS[0];
  const totalTravelers = Math.max(1, adults) + Math.max(0, childrenCount);

  // Subtle 3D paper-tilt physics on pointer move across the ticket stage
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [4, -4]), {
    stiffness: 220,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-4.5, 4.5]), {
    stiffness: 220,
    damping: 26,
  });

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handleStageMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    setHoveredIdx(null);
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleStageMouseMove}
      onMouseLeave={handleStageMouseLeave}
      className="relative rounded-2xl border p-4 sm:p-6 overflow-hidden select-none"
      style={{
        borderColor: 'var(--gw-border)',
        background:
          'radial-gradient(circle at 20% 20%, color-mix(in srgb, var(--gw-accent) 10%, transparent), transparent 60%), color-mix(in srgb, var(--gw-bg) 52%, var(--gw-surface))',
        perspective: '1100px',
      }}
    >
      {/* Subtle helper caption */}
      <div className="mb-3 flex items-center justify-between gap-2 text-[11px] font-medium" style={{ color: 'var(--gw-subtle)' }}>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ background: 'var(--gw-accent)' }}
          />
          Tear or click a perforated stub to switch travel group
        </span>
        <span className="hidden sm:inline font-mono opacity-80">
          PASS #{String(selectedIndex + 1).padStart(2, '0')} / 05
        </span>
      </div>

      {/* 3D Lido Tear-Off Ticket */}
      <motion.div
        style={
          prefersReduced
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        className="mx-auto flex w-full max-w-3xl flex-col md:flex-row items-stretch"
      >
        {/* Left Main Pass Card */}
        <div
          className="relative z-10 flex w-full md:w-[44%] shrink-0 flex-col justify-between rounded-t-2xl md:rounded-l-2xl md:rounded-tr-none p-4 sm:p-5 transition-colors"
          style={{
            background: 'var(--gw-surface)',
            border: '1px solid var(--gw-border)',
            boxShadow: '0 14px 32px -12px var(--gw-shadow)',
          }}
        >
          {/* Top Scenic / Water-Ripple Banner */}
          <div
            className="relative h-24 sm:h-28 w-full overflow-hidden rounded-xl p-3.5 flex flex-col justify-between"
            style={{
              background:
                'linear-gradient(135deg, color-mix(in srgb, var(--gw-accent) 88%, #0f2419) 0%, color-mix(in srgb, var(--gw-accent-bright) 78%, #1d4d3c) 55%, color-mix(in srgb, var(--gw-accent) 60%, var(--gw-tint)) 100%)',
            }}
          >
            {/* Organic wave / caustic SVG overlay */}
            <svg
              aria-hidden="true"
              viewBox="0 0 320 120"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
            >
              <path
                d="M0,48 C55,22 105,74 165,46 C225,18 270,68 320,40 L320,120 L0,120 Z"
                fill="rgba(255,255,255,0.22)"
              />
              <path
                d="M0,74 C70,52 125,96 195,70 C250,50 290,82 320,68 L320,120 L0,120 Z"
                fill="rgba(255,255,255,0.16)"
              />
              <path
                d="M0,26 C80,44 140,8 215,32 C265,48 295,22 320,28"
                fill="none"
                stroke="rgba(255,255,255,0.38)"
                strokeWidth="2.5"
              />
            </svg>

            <div className="relative z-10 flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm"
                style={{
                  background: 'rgba(255, 255, 255, 0.18)',
                  color: 'var(--gw-accent-ink)',
                }}
              >
                {getGroupIcon(activeOption.type)}
                Weekora Pass
              </span>
              <span
                className="text-[10px] font-mono uppercase tracking-wider opacity-85"
                style={{ color: 'var(--gw-accent-ink)' }}
              >
                {activeOption.description}
              </span>
            </div>

            <motion.div
              key={activeOption.type}
              initial={prefersReduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className="relative z-10"
            >
              <p
                className="text-xl sm:text-2xl font-bold tracking-tight font-display leading-none"
                style={{ color: 'var(--gw-accent-ink)' }}
              >
                {activeOption.type}
              </p>
            </motion.div>
          </div>

          {/* Bottom Ticket Metadata */}
          <div className="mt-4 flex items-end justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <motion.span
                key={totalTravelers}
                initial={prefersReduced ? false : { scale: 0.85, opacity: 0.5 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="text-3xl sm:text-4xl font-light tracking-tight font-display leading-none"
                style={{ color: 'var(--gw-ink)' }}
              >
                {totalTravelers}
              </motion.span>
              <span className="text-xs font-medium" style={{ color: 'var(--gw-muted)' }}>
                {totalTravelers === 1 ? 'traveler' : 'travelers'}
              </span>
            </div>

            <div className="text-right leading-tight">
              <p className="text-[11px] font-semibold" style={{ color: 'var(--gw-ink)' }}>
                {adults} {adults === 1 ? 'Adult' : 'Adults'}
                {childrenCount > 0 ? ` · ${childrenCount} ${childrenCount === 1 ? 'Kid' : 'Kids'}` : ''}
              </p>
              <p className="text-[10px]" style={{ color: 'var(--gw-subtle)' }}>
                Active group pass
              </p>
            </div>
          </div>
        </div>

        {/* Right 5 Perforated Tear-Off Stubs */}
        <div
          role="radiogroup"
          aria-label="Select travel group type"
          className="relative flex flex-1 items-stretch"
        >
          {LIDO_GROUP_OPTIONS.map((opt, idx) => {
            const isSelected = idx === selectedIndex;
            const isTorn = idx > selectedIndex;
            const isHovered = hoveredIdx === idx;
            const isDragging = draggingIdx === idx;
            const isLast = idx === LIDO_GROUP_OPTIONS.length - 1;
            const tone = STUB_TONES[idx] ?? STUB_TONES[0];

            // Paper physics transform: torn stubs peel & settle slightly detached; hovered stubs bend along the perforation crease
            const tornOffset = isTorn ? idx - selectedIndex : 0;
            const targetAnimate = prefersReduced
              ? {
                  opacity: isTorn ? 0.55 : 1,
                }
              : isTorn
                ? {
                    x: 8 + tornOffset * 3,
                    y: 7 + tornOffset * 4,
                    rotateZ: 2.5 + tornOffset * 1.4,
                    rotateY: -10,
                    opacity: 0.68,
                    scale: 0.985,
                  }
                : isHovered
                  ? {
                      x: 0,
                      y: -4,
                      rotateZ: -1.4,
                      rotateY: -14,
                      opacity: 1,
                      scale: 1.01,
                    }
                  : {
                      x: 0,
                      y: 0,
                      rotateZ: 0,
                      rotateY: 0,
                      opacity: 1,
                      scale: 1,
                    };

            return (
              <motion.button
                key={opt.type}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={`${opt.type} — ${opt.description}`}
                onClick={() => onSelect(opt)}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
                drag={prefersReduced ? false : 'y'}
                dragConstraints={{ top: 0, bottom: 38 }}
                dragElastic={0.28}
                dragSnapToOrigin
                onDragStart={() => setDraggingIdx(idx)}
                onDragEnd={(_, info) => {
                  setDraggingIdx(null);
                  if (info.offset.y > 18 || Math.abs(info.velocity.y) > 220) {
                    onSelect(opt);
                  }
                }}
                animate={targetAnimate}
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                transition={{
                  type: 'spring',
                  stiffness: 320,
                  damping: 24,
                  mass: 0.85,
                }}
                className={`group relative flex flex-1 min-h-[124px] md:min-h-[188px] flex-col items-center justify-between py-4 px-1.5 sm:px-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
                  isLast ? 'rounded-br-2xl md:rounded-r-2xl' : ''
                } ${idx === 0 ? 'rounded-bl-2xl md:rounded-bl-none' : ''}`}
                style={{
                  transformOrigin: 'left center',
                  background: isHovered || isDragging ? tone.hoverBg : tone.bg,
                  color: tone.ink,
                  borderTop: '1px solid var(--gw-border)',
                  borderBottom: '1px solid var(--gw-border)',
                  borderRight: isLast ? '1px solid var(--gw-border)' : 'none',
                  boxShadow: isTorn
                    ? '4px 12px 20px -8px var(--gw-shadow)'
                    : isSelected
                      ? '0 10px 24px -10px var(--gw-shadow)'
                      : '0 6px 16px -10px var(--gw-shadow)',
                  zIndex: isHovered || isDragging ? 25 : isSelected ? 15 : 10 - idx,
                }}
              >
                {/* Perforated tear-line holes along left edge */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-2 bottom-2 flex flex-col justify-between -translate-x-1/2"
                >
                  {PERFORATION_HOLES.map((hole) => (
                    <span
                      key={hole}
                      className="block h-1.5 w-1.5 rounded-full"
                      style={{
                        background: 'var(--gw-bg)',
                        boxShadow: 'inset 0 1px 1px rgba(0,0,0,0.16)',
                      }}
                    />
                  ))}
                </span>

                {/* Active indicator dot */}
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full transition-opacity ${
                    isSelected ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{ background: tone.ink }}
                />

                {/* Large Lido Stub Number */}
                <span className="text-2xl sm:text-3xl font-light tracking-tight font-display leading-none">
                  {opt.stubNumber}
                </span>

                {/* Bottom Stub Label */}
                <div className="flex flex-col items-center gap-0.5 text-center">
                  <span className="text-[11px] sm:text-xs font-semibold tracking-tight leading-tight">
                    {opt.shortLabel}
                  </span>
                  <span
                    className="hidden sm:block text-[9px] leading-tight opacity-80"
                    style={{ color: tone.subInk }}
                  >
                    {isTorn ? 're-attach' : opt.defaultAdults + opt.defaultChildren + 'p'}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
