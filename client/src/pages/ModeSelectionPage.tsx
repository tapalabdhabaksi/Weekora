import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  MapPinned,
  Sparkles,
} from 'lucide-react';
import { Badge, Button } from '../components/ui';
import { StaggerContainer, StaggerItem } from '../components/ui/motion';
import { GlassControls } from '../context/GlassThemeContext';
import { setOnboardingCompleted } from '../services/onboardingData';

const PLANNED_FEATURES = [
  'Travel destination',
  'Starting location',
  'Budget planning',
  'Travel members',
  'Places and hotels selection',
] as const;

const UNPLANNED_FEATURES = [
  'Destination discovery',
  'Budget-based travel suggestions',
  'Adventure and travel interests',
  'Nearby destination recommendations',
  'Personalized itinerary',
  'Hotels and restaurants',
] as const;

const PLANNED_FLOW = ['Route', 'Budget', 'Members', 'Explore', 'Weather', 'Go'] as const;
const UNPLANNED_FLOW = ['Budget', 'Interests', 'Location', 'AI Match', 'Stops', 'Go'] as const;

type ModeId = 'planned' | 'unplanned';

interface InteractiveModeCardProps {
  mode: ModeId;
  hoveredCard: ModeId | null;
  onHoverChange: (mode: ModeId | null) => void;
  cardRef: React.RefObject<HTMLDivElement | null>;
  accent: 'teal' | 'amber';
  className: string;
  children: React.ReactNode;
}

const InteractiveModeCard: React.FC<InteractiveModeCardProps> = ({
  mode,
  hoveredCard,
  onHoverChange,
  cardRef,
  accent,
  className,
  children,
}) => {
  const prefersReduced = useReducedMotion();
  const isHovered = hoveredCard === mode;
  const isSiblingHovered = hoveredCard !== null && hoveredCard !== mode;

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);

  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 24, mass: 0.6 });
  const smoothSpotX = useSpring(spotX, { stiffness: 300, damping: 30 });
  const smoothSpotY = useSpring(spotY, { stiffness: 300, damping: 30 });

  const spotlightColor =
    accent === 'amber'
      ? 'color-mix(in srgb, var(--gw-accent) 18%, transparent)'
      : 'color-mix(in srgb, var(--gw-accent-bright) 18%, transparent)';

  const spotlightBackground = useMotionTemplate`radial-gradient(360px circle at ${smoothSpotX}% ${smoothSpotY}%, ${spotlightColor}, transparent 72%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawRotateY.set((px - 0.5) * 8); // ±4deg
    rawRotateX.set((0.5 - py) * 8); // ±4deg
    spotX.set(px * 100);
    spotY.set(py * 100);
  };

  const handleMouseLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
    onHoverChange(null);
  };

  return (
    <div style={{ perspective: 1100 }} className="flex flex-1">
      <motion.div
        ref={cardRef}
        tabIndex={0}
        onMouseEnter={() => onHoverChange(mode)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onFocus={() => onHoverChange(mode)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            onHoverChange(null);
          }
        }}
        style={
          prefersReduced
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
        }
        animate={
          prefersReduced
            ? { opacity: 1 }
            : {
                y: isHovered ? -6 : 0,
                scale: isSiblingHovered ? 0.99 : 1,
                opacity: isSiblingHovered ? 0.88 : 1,
              }
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : { type: 'spring', stiffness: 320, damping: 26 }
        }
        className={`relative flex-1 flex flex-col justify-between gw-glass rounded-[22px] overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[var(--gw-accent)] focus-visible:ring-offset-2 transition-[border-color,box-shadow] duration-200 ${className}`}
      >
        {/* Radial hover spotlight overlay */}
        {!prefersReduced && (
          <motion.div
            aria-hidden="true"
            style={{ background: spotlightBackground }}
            animate={{ opacity: isHovered ? 1 : 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 z-0"
          />
        )}

        <div className="relative z-10 flex-1 flex flex-col justify-between">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

interface FlowPreviewStripProps {
  steps: readonly string[];
  active: boolean;
  accent: 'teal' | 'amber';
}

const FlowPreviewStrip: React.FC<FlowPreviewStripProps> = ({ steps, active, accent }) => {
  const prefersReduced = useReducedMotion();
  const dotBg = accent === 'amber' ? 'bg-[var(--gw-accent)]' : 'bg-[var(--gw-accent-bright)]';

  return (
    <div
      className={`rounded-xl border px-3 py-2.5 transition-colors duration-200 ${
        active
          ? 'bg-[var(--gw-input-bg)] border-[var(--gw-accent)]/40'
          : 'bg-[var(--gw-input-bg)] border-[var(--gw-border)]'
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5 text-[11px] font-medium text-[var(--gw-muted)]">
        {steps.map((label, idx) => (
          <React.Fragment key={label}>
            <motion.span
              animate={
                prefersReduced
                  ? undefined
                  : active
                    ? { y: [0, -1.5, 0], opacity: 1 }
                    : { y: 0, opacity: 0.92 }
              }
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : {
                      duration: 0.45,
                      delay: active ? idx * 0.055 : 0,
                      ease: 'easeOut',
                    }
              }
              className={`inline-flex items-center gap-1 transition-colors ${
                active ? 'text-[var(--gw-accent)] font-semibold' : 'text-[var(--gw-ink)]'
              }`}
            >
              <motion.span
                animate={
                  prefersReduced
                    ? undefined
                    : active
                      ? { scale: [1, 1.45, 1], opacity: [0.7, 1, 0.7] }
                      : { scale: 1, opacity: 0.65 }
                }
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : {
                        duration: 1.4,
                        delay: idx * 0.14,
                        repeat: active ? Infinity : 0,
                        ease: 'easeInOut',
                      }
                }
                className={`h-1.5 w-1.5 rounded-full ${dotBg}`}
              />
              {label}
            </motion.span>
            {idx < steps.length - 1 && (
              <span className="text-[var(--gw-subtle)] select-none" aria-hidden="true">
                →
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export const ModeSelectionPage: React.FC = () => {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [hoveredCard, setHoveredCard] = useState<ModeId | null>(null);
  const plannedRef = useRef<HTMLDivElement | null>(null);
  const unplannedRef = useRef<HTMLDivElement | null>(null);

  // Cursor-following ambient spotlight across the hero canvas
  const mouseX = useMotionValue(50);
  const mouseY = useMotionValue(35);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 26 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 26 });
  const pageSpotlight = useMotionTemplate`radial-gradient(620px circle at ${smoothX}% ${smoothY}%, rgba(59, 130, 246, 0.14), rgba(124, 58, 237, 0.09) 40%, transparent 72%)`;

  const handlePageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouseX.set(((e.clientX - rect.left) / rect.width) * 100);
    mouseY.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  // Keyboard Left / Right arrow navigation between the two cards
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        unplannedRef.current?.focus();
        setHoveredCard('unplanned');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        plannedRef.current?.focus();
        setHoveredCard('planned');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleGoDashboard = () => {
    setOnboardingCompleted(true);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div
      onMouseMove={handlePageMouseMove}
      className="min-h-screen bg-transparent text-[var(--gw-ink)] relative overflow-hidden flex flex-col"
    >
      {/* Interactive Ambient Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Cursor-following spotlight */}
        {!prefersReduced && (
          <motion.div
            style={{ background: pageSpotlight }}
            className="absolute inset-0"
          />
        )}

        {/* Subtle animated SVG curved travel-route dotted path */}
        <svg
          className="absolute inset-x-0 top-24 w-full h-[380px] opacity-35"
          viewBox="0 0 1200 380"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            id="weekora-route-path"
            d="M -40 280 C 210 120, 440 340, 650 180 C 830 45, 1020 220, 1240 90"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="2"
            strokeDasharray="6 8"
          />
          {!prefersReduced && (
            <>
              <motion.path
                d="M -40 280 C 210 120, 440 340, 650 180 C 830 45, 1020 220, 1240 90"
                stroke="currentColor"
                strokeOpacity="0.38"
                strokeWidth="2"
                strokeDasharray="6 8"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2.2, ease: 'easeOut' }}
              />
              <circle r="5" fill="currentColor" opacity="0.75">
                <animateMotion
                  dur="14s"
                  repeatCount="indefinite"
                  path="M -40 280 C 210 120, 440 340, 650 180 C 830 45, 1020 220, 1240 90"
                />
              </circle>
            </>
          )}
        </svg>
      </div>

      {/* Floating Glass Top Header */}
      <div className="relative z-30 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4">
        <header className="gw-glass rounded-[20px] h-[62px] px-4 sm:px-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 group cursor-default">
            <motion.div
              whileHover={prefersReduced ? undefined : { rotate: 180 }}
              transition={{ type: 'spring', stiffness: 240, damping: 16 }}
              className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--gw-accent)] text-[var(--gw-accent-ink)] shadow-xs"
            >
              <Compass className="h-5 w-5" />
            </motion.div>
            <div>
              <span className="block text-base font-bold tracking-tight font-display text-[var(--gw-ink)] leading-none">
                Weekora
              </span>
              <span className="text-[11px] font-medium text-[var(--gw-muted)]">
                Weekend Planner
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <GlassControls />
            <motion.button
              type="button"
              onClick={handleGoDashboard}
              whileHover={prefersReduced ? undefined : { x: 2 }}
              whileTap={prefersReduced ? undefined : { scale: 0.97 }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium text-[var(--gw-ink)] hover:bg-[var(--gw-input-bg)] cursor-pointer"
            >
              <span className="hidden sm:inline">Skip to Dashboard</span>
              <span className="sm:hidden">Skip</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </header>
      </div>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-10 sm:py-14">
        <div className="w-full max-w-5xl space-y-9">
          {/* Hero Heading */}
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced
                ? { duration: 0 }
                : { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
            }
            className="text-center max-w-2xl mx-auto space-y-3"
          >
            {/* Shimmering AI-Powered Pill Badge */}
            <div className="inline-flex relative overflow-hidden rounded-full">
              <Badge variant="primary" className="relative px-3.5 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                AI-Powered Travel Planning
              </Badge>
              {!prefersReduced && (
                <motion.span
                  aria-hidden="true"
                  initial={{ x: '-120%' }}
                  animate={{ x: '220%' }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    repeatDelay: 3.2,
                    ease: 'easeInOut',
                  }}
                  className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/60 to-transparent"
                />
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--gw-ink)] font-display leading-tight">
              What&apos;s Your Travel Plan?
            </h1>

            <p className="text-base sm:text-lg text-[var(--gw-muted)]">
              Let&apos;s make your next journey unforgettable.
            </p>
          </motion.div>

          {/* Two Interactive Mode Selection Cards */}
          <StaggerContainer
            className="grid md:grid-cols-2 gap-6 items-stretch"
            staggerDelay={0.09}
            delayChildren={0.08}
          >
            {/* Option A — Planned Trip */}
            <StaggerItem className="flex">
              <InteractiveModeCard
                mode="planned"
                hoveredCard={hoveredCard}
                onHoverChange={setHoveredCard}
                cardRef={plannedRef}
                accent="teal"
                className={`p-6 sm:p-8 ${
                  hoveredCard === 'planned'
                    ? 'border-[var(--gw-accent)]/55 shadow-xl'
                    : 'border-[var(--gw-border)]'
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <motion.div
                      animate={
                        prefersReduced
                          ? undefined
                          : hoveredCard === 'planned'
                            ? { scale: 1.08, rotate: -4 }
                            : { scale: 1, rotate: 0 }
                      }
                      transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--gw-input-bg)] border border-[var(--gw-border)] text-[var(--gw-accent)]"
                    >
                      <MapPinned className="h-6 w-6" />
                    </motion.div>
                    <Badge variant="primary">Guided Organizer</Badge>
                  </div>

                  <div>
                    <h2 className="text-2xl font-bold text-[var(--gw-ink)] font-display">
                      My Trip Is Planned
                    </h2>
                    <p className="mt-2 text-sm text-[var(--gw-muted)] leading-relaxed">
                      I already know where I want to go. Help me organize my journey, manage my
                      budget, and build my itinerary.
                    </p>
                  </div>

                  {/* Interactive Flow Preview Strip */}
                  <FlowPreviewStrip
                    steps={PLANNED_FLOW}
                    active={hoveredCard === 'planned'}
                    accent="teal"
                  />

                  <div className="pt-2 border-t border-[var(--gw-border)] space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gw-subtle)]">
                      What you&apos;ll organize
                    </p>
                    <ul className="space-y-2.5">
                      {PLANNED_FEATURES.map((item, idx) => (
                        <motion.li
                          key={item}
                          animate={
                            prefersReduced
                              ? undefined
                              : hoveredCard === 'planned'
                                ? { x: 3 }
                                : { x: 0 }
                          }
                          transition={{
                            duration: 0.2,
                            delay: hoveredCard === 'planned' ? idx * 0.03 : 0,
                          }}
                          className="flex items-center gap-2.5 text-sm font-medium text-[var(--gw-ink)]"
                        >
                          <motion.span
                            animate={
                              prefersReduced
                                ? undefined
                                : hoveredCard === 'planned'
                                  ? { scale: [1, 1.2, 1] }
                                  : { scale: 1 }
                            }
                            transition={{
                              duration: 0.3,
                              delay: hoveredCard === 'planned' ? idx * 0.045 : 0,
                            }}
                            className="shrink-0"
                          >
                            <CheckCircle2 className="h-4 w-4 text-[var(--gw-accent)]" />
                          </motion.span>
                          <span>{item}</span>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-auto pt-7">
                  <motion.div whileTap={prefersReduced ? undefined : { scale: 0.98 }}>
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => navigate('/onboarding')}
                      rightIcon={
                        <motion.span
                          animate={
                            prefersReduced
                              ? undefined
                              : hoveredCard === 'planned'
                                ? { x: 4 }
                                : { x: 0 }
                          }
                          transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                          className="inline-flex"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </motion.span>
                      }
                      className="w-full"
                    >
                      Plan My Trip
                    </Button>
                  </motion.div>
                </div>
              </InteractiveModeCard>
            </StaggerItem>

            {/* Option B — Unplanned Trip */}
            <StaggerItem className="flex">
              <InteractiveModeCard
                mode="unplanned"
                hoveredCard={hoveredCard}
                onHoverChange={setHoveredCard}
                cardRef={unplannedRef}
                accent="amber"
                className={`p-6 sm:p-8 ${
                  hoveredCard === 'unplanned'
                    ? 'border-[var(--gw-accent)]/60 shadow-xl ring-1 ring-[var(--gw-accent)]/25'
                    : 'border-[var(--gw-border)] ring-1 ring-[var(--gw-accent)]/10'
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <motion.div
                      animate={
                        prefersReduced
                          ? undefined
                          : hoveredCard === 'unplanned'
                            ? { scale: 1.08, rotate: 6 }
                            : { scale: 1, rotate: 0 }
                      }
                      transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--gw-accent)] text-[var(--gw-accent-ink)] shadow-sm"
                    >
                      <Sparkles className="h-6 w-6" />
                    </motion.div>
                    <Badge variant="accent">
                      <Sparkles className="h-3 w-3" />
                      AI Discovery Mode
                    </Badge>
                  </div>

                  <div>
                    <h2 className="text-2xl font-bold text-[var(--gw-ink)] font-display">
                      I Haven&apos;t Planned Yet
                    </h2>
                    <p className="mt-2 text-sm text-[var(--gw-muted)] leading-relaxed">
                      I have a budget and a sense of adventure. Help me discover amazing
                      destinations and build my perfect trip.
                    </p>
                  </div>

                  {/* Interactive Flow Preview Strip */}
                  <FlowPreviewStrip
                    steps={UNPLANNED_FLOW}
                    active={hoveredCard === 'unplanned'}
                    accent="amber"
                  />

                  <div className="pt-2 border-t border-[var(--gw-border)] space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gw-subtle)]">
                      What AI Discovery unlocks
                    </p>
                    <ul className="space-y-2.5">
                      {UNPLANNED_FEATURES.map((item, idx) => (
                        <motion.li
                          key={item}
                          animate={
                            prefersReduced
                              ? undefined
                              : hoveredCard === 'unplanned'
                                ? { x: 3 }
                                : { x: 0 }
                          }
                          transition={{
                            duration: 0.2,
                            delay: hoveredCard === 'unplanned' ? idx * 0.03 : 0,
                          }}
                          className="flex items-center gap-2.5 text-sm font-medium text-[var(--gw-ink)]"
                        >
                          <motion.span
                            animate={
                              prefersReduced
                                ? undefined
                                : hoveredCard === 'unplanned'
                                  ? { scale: [1, 1.2, 1] }
                                  : { scale: 1 }
                            }
                            transition={{
                              duration: 0.3,
                              delay: hoveredCard === 'unplanned' ? idx * 0.045 : 0,
                            }}
                            className="shrink-0"
                          >
                            <CheckCircle2 className="h-4 w-4 text-[var(--gw-accent)]" />
                          </motion.span>
                          <span>{item}</span>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-auto pt-7">
                  <motion.div whileTap={prefersReduced ? undefined : { scale: 0.98 }}>
                    <Button
                      size="lg"
                      onClick={() => navigate('/unplanned-onboarding')}
                      rightIcon={
                        <motion.span
                          animate={
                            prefersReduced
                              ? undefined
                              : hoveredCard === 'unplanned'
                                ? { x: 4 }
                                : { x: 0 }
                          }
                          transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                          className="inline-flex"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </motion.span>
                      }
                      className="w-full"
                    >
                      Discover My Trip
                    </Button>
                  </motion.div>
                </div>
              </InteractiveModeCard>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </main>
    </div>
  );
};
