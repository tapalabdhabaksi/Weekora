import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* Exact Reference Types                                                      */
/* -------------------------------------------------------------------------- */

export type PictureFrameStyle = 'black' | 'oak' | 'white';

export interface PictureRailItem {
  id: string;
  title: string;
  artist?: string;
  year?: string;
  image: string;
  aspect?: number;
  frame?: PictureFrameStyle;
  mat?: boolean;
  drop?: number;
  tag?: string;
  details?: string[];
  selected?: boolean;
  onSelect?: () => void;
  selectLabel?: string;
  selectedLabel?: string;
}

export interface PictureRailGalleryLabels {
  front?: string;
  back?: string;
  close?: string;
  open?: string;
}

export interface PictureRailGalleryProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'children'> {
  items: PictureRailItem[];
  eyebrow?: React.ReactNode;
  heading?: React.ReactNode;
  caption?: React.ReactNode;
  action?: React.ReactNode;
  autoplay?: boolean;
  interval?: number;
  active?: number | null;
  onActiveChange?: (index: number | null) => void;
  onOpenChange?: (item: PictureRailItem | null) => void;
  labels?: PictureRailGalleryLabels;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Exact Reference Layout & Physics Constants                                 */
/* -------------------------------------------------------------------------- */

const EDGE = 36;
const RAIL_MIN_UNIT = 165;
const RAIL_MAX_UNIT = 158;
const CAROUSEL_MAX_UNIT = 158;
const GAP = 0.3;
const BREATH = 0.1;
const MARGIN = 0.05;
const SUPERSAMPLE = 2;
const NEIGHBOUR_KICK = 0.34;

const DEFAULT_LABELS: Required<PictureRailGalleryLabels> = {
  front: 'Front',
  back: 'Back',
  close: 'Close',
  open: 'Open',
};

const THEME_BRIDGE: React.CSSProperties = {
  '--color-background': 'var(--gw-panel)',
  '--color-foreground': 'var(--gw-ink)',
  '--color-card': 'var(--gw-surface-strong)',
  '--color-card-foreground': 'var(--gw-ink)',
  '--color-muted': 'var(--gw-input-bg)',
  '--color-muted-foreground': 'var(--gw-muted)',
  '--color-border': 'var(--gw-border)',
  '--color-ring': 'var(--gw-accent)',
  '--color-chart-2': 'var(--gw-accent)',
} as React.CSSProperties;

/* -------------------------------------------------------------------------- */
/* Physics Engine (Sim)                                                       */
/* -------------------------------------------------------------------------- */

interface FrameMetrics {
  width: number;
  height: number;
  dropPx: number;
  left: number;
  centerX: number;
  frameStyle: PictureFrameStyle;
  hasMat: boolean;
  matPx: number;
  restTilt: number;
}

interface SimBody {
  angle: number;
  vel: number;
  restTilt: number;
  dropPx: number;
  halfW: number;
  height: number;
  centerX: number;
}

function restTiltFor(id: string, index: number): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const norm = ((h >>> 0) % 1000) / 1000;
  return (norm - 0.5) * 1.15 + (index % 2 === 0 ? 0.16 : -0.16);
}

function reach(body: SimBody): { left: number; right: number } {
  const rad = (body.angle * Math.PI) / 180;
  const sinA = Math.sin(rad);
  const cosA = Math.cos(rad);
  const bottomY = body.dropPx + body.height;
  const x1 = body.centerX - body.halfW * cosA - bottomY * sinA;
  const x2 = body.centerX + body.halfW * cosA - bottomY * sinA;
  const x3 = body.centerX - body.halfW * cosA - body.dropPx * sinA;
  const x4 = body.centerX + body.halfW * cosA - body.dropPx * sinA;
  return {
    left: Math.min(x1, x2, x3, x4),
    right: Math.max(x1, x2, x3, x4),
  };
}

class Sim {
  bodies: SimBody[] = [];
  trackX = 0;
  vTrackX = 0;
  targetTrackX = 0;
  trackInitialized = false;
  dragging = false;

  sync(metrics: FrameMetrics[]): void {
    this.bodies = metrics.map((m, idx) => {
      const prev = this.bodies[idx];
      return {
        angle: prev ? prev.angle : m.restTilt,
        vel: prev ? prev.vel : 0,
        restTilt: m.restTilt,
        dropPx: m.dropPx,
        halfW: m.width / 2,
        height: m.height,
        centerX: m.centerX,
      };
    });
  }

  setTrackTarget(target: number, snap = false): void {
    this.targetTrackX = target;
    if (snap || !this.trackInitialized) {
      this.trackX = target;
      this.vTrackX = 0;
      this.trackInitialized = true;
    }
  }

  dragTrackTo(nextX: number, deltaX: number): void {
    this.dragging = true;
    this.trackX = nextX;
    this.targetTrackX = nextX;
    this.vTrackX = deltaX * 45;
    if (Math.abs(deltaX) > 0.5) {
      const impulse = Math.max(-5.5, Math.min(5.5, deltaX * 0.24));
      for (let i = 0; i < this.bodies.length; i++) {
        this.bodies[i].vel = Math.max(
          -24,
          Math.min(24, this.bodies[i].vel + impulse)
        );
      }
    }
  }

  releaseDrag(): void {
    this.dragging = false;
  }

  kick(index: number, impulse: number): void {
    const b = this.bodies[index];
    if (!b) return;
    b.vel = Math.max(-28, Math.min(28, b.vel + impulse));
    if (index > 0) {
      this.bodies[index - 1].vel += impulse * NEIGHBOUR_KICK * 0.5;
    }
    if (index < this.bodies.length - 1) {
      this.bodies[index + 1].vel += impulse * NEIGHBOUR_KICK * 0.5;
    }
  }

  brushAll(impulse: number): void {
    for (let i = 0; i < this.bodies.length; i++) {
      const wave = Math.sin(i * 0.85 + 0.5) * 0.35 + 1;
      this.bodies[i].vel = Math.max(
        -22,
        Math.min(22, this.bodies[i].vel + impulse * wave)
      );
    }
  }

  pendulum(body: SimBody, dt: number, railAccelX: number): void {
    const effectiveLen = Math.max(95, body.dropPx + body.height * 0.55);
    const omega2 = 5200 / effectiveLen;
    const damping = 2.4;
    const displacement = body.angle - body.restTilt;
    // Couple horizontal rail acceleration directly into pendulum angular acceleration
    const coupledAccel = Math.max(
      -210,
      Math.min(210, -(railAccelX / effectiveLen) * (180 / Math.PI) * 0.068)
    );
    const accel = -omega2 * displacement - damping * body.vel + coupledAccel;
    body.vel += accel * dt;
    body.angle += body.vel * dt;
    if (body.angle > 18) {
      body.angle = 18;
      body.vel *= -0.35;
    } else if (body.angle < -18) {
      body.angle = -18;
      body.vel *= -0.35;
    }
  }

  resolveContacts(): void {
    const restitution = 0.58;
    for (let i = 0; i < this.bodies.length - 1; i++) {
      const left = this.bodies[i];
      const right = this.bodies[i + 1];
      const rL = reach(left);
      const rR = reach(right);
      const overlap = rL.right - rR.left + 3;
      if (overlap > 0) {
        const leverL = Math.max(90, left.dropPx + left.height);
        const leverR = Math.max(90, right.dropPx + right.height);
        const corrDegL = ((overlap * 0.5) / leverL) * (180 / Math.PI);
        const corrDegR = ((overlap * 0.5) / leverR) * (180 / Math.PI);
        left.angle += corrDegL;
        right.angle -= corrDegR;

        const relVel = right.vel - left.vel;
        if (relVel > 0) {
          const j = relVel * (0.5 + restitution * 0.5);
          left.vel += j * 0.72;
          right.vel -= j * 0.72;
        }
      }
    }
  }

  step(dt: number): boolean {
    const clampedDt = Math.min(0.032, Math.max(0.004, dt));

    // Unified damped-spring rail horizontal tracking
    let railAccelX = 0;
    let trackActive = false;
    if (!this.dragging) {
      const stiffness = 85;
      const damping = 16;
      const dispX = this.targetTrackX - this.trackX;
      railAccelX = stiffness * dispX - damping * this.vTrackX;
      this.vTrackX += railAccelX * clampedDt;
      this.trackX += this.vTrackX * clampedDt;
      if (Math.abs(dispX) > 0.2 || Math.abs(this.vTrackX) > 0.4) {
        trackActive = true;
      } else {
        this.trackX = this.targetTrackX;
        this.vTrackX = 0;
      }
    }

    for (let i = 0; i < this.bodies.length; i++) {
      this.pendulum(this.bodies[i], clampedDt, railAccelX);
    }
    this.resolveContacts();

    let pendulumActive = false;
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      if (Math.abs(b.angle - b.restTilt) > 0.03 || Math.abs(b.vel) > 0.04) {
        pendulumActive = true;
      } else {
        b.angle = b.restTilt;
        b.vel = 0;
      }
    }
    return trackActive || pendulumActive;
  }
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/* -------------------------------------------------------------------------- */
/* Hardware & Frame Craft Subcomponents                                       */
/* -------------------------------------------------------------------------- */

const Hook: React.FC = () => (
  <div
    aria-hidden="true"
    className="relative z-20 flex flex-col items-center pointer-events-none"
    style={{ marginTop: -7 }}
  >
    <div
      className="h-3.5 w-3 rounded-t-full border border-[#f5e3b3]/60"
      style={{
        background: 'linear-gradient(135deg, #f5e2ad 0%, #c99f54 55%, #7a5923 100%)',
        boxShadow: '0 2px 4px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.55)',
      }}
    />
    <div
      className="-mt-1 h-2.5 w-2.5 rounded-full border-[1.5px] border-[#d9b36c]"
      style={{
        background: 'radial-gradient(circle at 35% 35%, #f6e6ba, #8e692c)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.45)',
      }}
    />
  </div>
);

const Fixture: React.FC<{ active: boolean }> = ({ active }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute left-1/2 -translate-x-1/2 flex flex-col items-center z-20"
    style={{ top: -18 }}
  >
    <div
      className="h-2 w-1.5 rounded-t-sm"
      style={{
        background: 'linear-gradient(90deg, #7d5d28, #e6c67c, #7d5d28)',
      }}
    />
    <div
      className="h-2.5 w-14 rounded-full border border-[#f4e0a8]/45 transition-opacity duration-300"
      style={{
        background: 'linear-gradient(180deg, #e7c982 0%, #a57d38 65%, #65481a 100%)',
        boxShadow: active
          ? '0 4px 14px rgba(245, 200, 110, 0.55), inset 0 1px 0 rgba(255,255,255,0.5)'
          : '0 2px 6px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.4)',
      }}
    />
    <div
      className="h-[2px] w-10 rounded-full transition-opacity duration-300"
      style={{
        background: 'linear-gradient(90deg, transparent, #fff1c2, transparent)',
        opacity: active ? 0.95 : 0.45,
      }}
    />
  </div>
);

const MOULDING_PALETTE: Record<
  PictureFrameStyle,
  { top: string; right: string; bottom: string; left: string; grain?: boolean }
> = {
  black: {
    top: 'linear-gradient(180deg, #2d302f 0%, #171918 100%)',
    right: 'linear-gradient(270deg, #0b0c0c 0%, #1d1f1e 100%)',
    bottom: 'linear-gradient(0deg, #080909 0%, #191b1a 100%)',
    left: 'linear-gradient(90deg, #262827 0%, #131514 100%)',
  },
  oak: {
    top: 'linear-gradient(180deg, #c69a67 0%, #9b7040 100%)',
    right: 'linear-gradient(270deg, #745028 0%, #986d3e 100%)',
    bottom: 'linear-gradient(0deg, #64431f 0%, #8b6234 100%)',
    left: 'linear-gradient(90deg, #bb8f5c 0%, #8f6537 100%)',
    grain: true,
  },
  white: {
    top: 'linear-gradient(180deg, #ffffff 0%, #ede8df 100%)',
    right: 'linear-gradient(270deg, #d6cfc2 0%, #ebe6dc 100%)',
    bottom: 'linear-gradient(0deg, #cbc3b5 0%, #e5dfd4 100%)',
    left: 'linear-gradient(90deg, #faf7f2 0%, #e4ded3 100%)',
  },
};

const Moulding: React.FC<{ style: PictureFrameStyle; thickness?: number }> = ({
  style,
  thickness = 9,
}) => {
  const pal = MOULDING_PALETTE[style];
  const t = `${thickness}px`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[2px] overflow-hidden"
    >
      <div
        className="absolute inset-x-0 top-0"
        style={{
          height: t,
          background: pal.top,
          clipPath: `polygon(0 0, 100% 0, calc(100% - ${t}) 100%, ${t} 100%)`,
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0"
        style={{
          height: t,
          background: pal.bottom,
          clipPath: `polygon(${t} 0, calc(100% - ${t}) 0, 100% 100%, 0 100%)`,
        }}
      />
      <div
        className="absolute inset-y-0 left-0"
        style={{
          width: t,
          background: pal.left,
          clipPath: `polygon(0 0, 100% ${t}, 100% calc(100% - ${t}), 0 100%)`,
        }}
      />
      <div
        className="absolute inset-y-0 right-0"
        style={{
          width: t,
          background: pal.right,
          clipPath: `polygon(0 ${t}, 100% 0, 100% 100%, 0 calc(100% - ${t}))`,
        }}
      />
      {pal.grain && (
        <div
          className="absolute inset-0 opacity-25 mix-blend-multiply"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent 0px, transparent 3px, rgba(70,40,12,0.22) 3px, rgba(70,40,12,0.22) 4px)',
          }}
        />
      )}
      <div
        className="absolute"
        style={{
          inset: t,
          boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.42), 0 0 0 1px rgba(0,0,0,0.18)',
        }}
      />
    </div>
  );
};

interface FrameArtProps {
  item: PictureRailItem;
  frameStyle: PictureFrameStyle;
  hasMat: boolean;
  matPx: number;
  thickness?: number;
  isHighlighted: boolean;
  isDimmed: boolean;
  glareShift?: number;
  highRes?: boolean;
}

const FrameArt: React.FC<FrameArtProps> = ({
  item,
  frameStyle,
  hasMat,
  matPx,
  thickness = 9,
  isHighlighted,
  isDimmed,
  glareShift = 0,
  highRes = false,
}) => (
  <div
    className="relative w-full h-full rounded-[2px] overflow-hidden select-none transition-shadow duration-300"
    style={{
      padding: thickness,
      boxShadow: isHighlighted
        ? '0 26px 52px -10px rgba(0,0,0,0.68), 0 10px 22px rgba(217,179,108,0.16), 0 6px 14px rgba(0,0,0,0.34)'
        : '0 14px 28px -8px rgba(0,0,0,0.44), 0 4px 10px rgba(0,0,0,0.22)',
    }}
  >
    <Moulding style={frameStyle} thickness={thickness} />

    <div
      className="relative w-full h-full"
      style={{
        padding: hasMat ? matPx : 0,
        backgroundColor: hasMat ? '#f7f3eb' : '#151817',
        boxShadow: hasMat ? 'inset 0 1px 4px rgba(24,21,18,0.18)' : undefined,
      }}
    >
      <div
        className="relative w-full h-full overflow-hidden bg-[#151817]"
        style={{
          boxShadow: hasMat
            ? 'inset 0 1px 2px rgba(0,0,0,0.35), 0 0 0 1.5px #e6dfd2, 0 0 0 2px rgba(24,21,18,0.12)'
            : 'inset 0 1px 2px rgba(0,0,0,0.35)',
        }}
      >
        <img
          src={item.image}
          alt={item.title}
          draggable={false}
          loading={highRes ? 'eager' : 'lazy'}
          decoding="async"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${SUPERSAMPLE > 1 ? 1.008 : 1})`,
          }}
        />

        {/* Warm golden lamp wash cone bloom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-400"
          style={{
            background:
              'radial-gradient(92% 72% at 50% 0%, rgba(255, 226, 158, 0.42) 0%, rgba(217, 179, 108, 0.16) 50%, transparent 80%)',
            opacity: isHighlighted ? 1 : 0.35,
          }}
        />

        {/* Pointer-tracked diagonal glass glare sweep */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `linear-gradient(${118 + glareShift * 18}deg, transparent ${18 + glareShift * 10}%, rgba(255,255,255,0.22) ${44 + glareShift * 10}%, rgba(255,255,255,0.04) ${56 + glareShift * 10}%, transparent ${78 + glareShift * 10}%)`,
            opacity: isHighlighted ? 1 : 0.45,
          }}
        />
      </div>
    </div>

    {/* Neighbor dim veil */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-300"
      style={{ opacity: isDimmed ? 0.22 : 0 }}
    />
  </div>
);

const FrameBack: React.FC<{
  item: PictureRailItem;
  frameStyle: PictureFrameStyle;
  plateNumber: number;
}> = ({ item, frameStyle, plateNumber }) => (
  <div
    className="relative w-full h-full rounded-[3px] overflow-hidden select-none flex flex-col justify-between p-5 sm:p-7"
    style={{
      backgroundColor: '#b99b72',
      backgroundImage:
        'radial-gradient(circle at 20% 20%, rgba(255,244,224,0.22), transparent 60%), repeating-linear-gradient(45deg, rgba(84,56,24,0.04) 0px, rgba(84,56,24,0.04) 2px, transparent 2px, transparent 6px)',
      boxShadow:
        'inset 0 0 0 11px #9c7d54, inset 0 0 0 13px rgba(58,38,16,0.25), 0 26px 56px rgba(0,0,0,0.52)',
    }}
  >
    {/* Tape border */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-2 border-[6px] border-[#d6c29e]/55"
    />

    {/* Rubber corner bumpers */}
    {[
      'top-3 left-3',
      'top-3 right-3',
      'bottom-3 left-3',
      'bottom-3 right-3',
    ].map((pos) => (
      <span
        key={pos}
        aria-hidden="true"
        className={`pointer-events-none absolute ${pos} h-3 w-3 rounded-full bg-[#24201c] shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_1px_2px_rgba(0,0,0,0.45)]`}
      />
    ))}

    {/* Twin D-rings & braided hanging wire */}
    <div
      aria-hidden="true"
      className="relative w-full h-14 flex items-center justify-between px-4 pointer-events-none"
    >
      <div className="h-4 w-4 rounded-full border-2 border-[#d4ae62] bg-[#5c4520]/40 shadow-xs" />
      <svg
        className="absolute inset-x-6 top-2 w-[calc(100%-3rem)] h-12 overflow-visible"
        viewBox="0 0 200 48"
        preserveAspectRatio="none"
      >
        <path
          d="M 0 18 Q 100 -8 200 18"
          fill="none"
          stroke="#5e5243"
          strokeWidth="2.2"
          strokeDasharray="3 2"
        />
        <path
          d="M 0 18 Q 100 -8 200 18"
          fill="none"
          stroke="rgba(255,245,220,0.35)"
          strokeWidth="0.9"
        />
      </svg>
      <div className="h-4 w-4 rounded-full border-2 border-[#d4ae62] bg-[#5c4520]/40 shadow-xs" />
    </div>

    {/* Archival Gallery Label Card */}
    <div className="relative mx-auto w-full max-w-md rounded-[3px] bg-[#faf6ee] text-[#1c1916] p-5 sm:p-6 shadow-[0_6px_18px_rgba(32,20,8,0.28)] border border-[#d8cebe]">
      <div className="flex items-center justify-between border-b border-[#1c1916]/15 pb-2.5">
        <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#5e564c]">
          Gallery Label
        </span>
        <span className="text-[10px] font-mono text-[#5e564c]">
          NO. {String(plateNumber).padStart(3, '0')}
        </span>
      </div>

      <div className="mt-3.5 space-y-1">
        {item.tag && (
          <span className="inline-block rounded-full bg-[#0f5c5c]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0f5c5c]">
            {item.tag}
          </span>
        )}
        <h4 className="text-lg sm:text-xl font-bold font-display text-[#181512]">
          {item.title}
        </h4>
        {(item.artist || item.year) && (
          <p className="text-xs text-[#544d45]">
            {[item.artist, item.year].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>

      {item.details && item.details.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-xs sm:text-sm text-[#38332d]">
          {item.details.map((line, i) => (
            <li key={i} className="flex items-start gap-2 leading-relaxed">
              <span className="mt-1.5 h-1 w-1 rounded-full bg-[#8f6537] shrink-0" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 pt-3 border-t border-[#1c1916]/12 flex items-end justify-between gap-4">
        <div className="text-[10px] font-mono uppercase tracking-wider text-[#6e665c]">
          <div>Frame: {frameStyle}</div>
          <div>Archival Mount</div>
        </div>

        {/* Handwritten signature SVG */}
        <svg
          width="86"
          height="28"
          viewBox="0 0 110 34"
          fill="none"
          aria-hidden="true"
          className="text-[#2b2621]/75 shrink-0"
        >
          <path
            d="M6 25 C 14 8, 22 26, 29 14 C 35 6, 40 24, 48 15 C 55 9, 60 22, 70 16 C 78 12, 84 20, 102 14"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M18 28 C 44 24, 72 25, 96 22"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
      </div>
    </div>

    <div className="h-3" />
  </div>
);

/* -------------------------------------------------------------------------- */
/* Portaled Detail Dialog                                                     */
/* -------------------------------------------------------------------------- */

interface DetailProps {
  items: PictureRailItem[];
  index: number;
  originRect: DOMRect | null;
  labels: Required<PictureRailGalleryLabels>;
  prefersReduced: boolean;
  onSelectIndex: (nextIndex: number) => void;
  onClose: (returnedIndex: number) => void;
}

const Detail: React.FC<DetailProps> = ({
  items,
  index,
  originRect,
  labels,
  prefersReduced,
  onSelectIndex,
  onClose,
}) => {
  const item = items[index];
  const figureRef = useRef<HTMLDivElement>(null);
  const [rotY, setRotY] = useState(0);
  const [isDraggingSpin, setIsDraggingSpin] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, startRot: 0 });

  const showingBack = Math.abs((((rotY % 360) + 360) % 360) - 180) < 90;

  useEffect(() => {
    setRotY(0);
  }, [index]);

  useLayoutEffect(() => {
    const el = figureRef.current;
    if (!el || !originRect || prefersReduced || typeof el.animate !== 'function') {
      return;
    }
    const targetRect = el.getBoundingClientRect();
    const dx =
      originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2);
    const dy =
      originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2);
    const sx = Math.max(0.25, originRect.width / Math.max(1, targetRect.width));
    const sy = Math.max(0.25, originRect.height / Math.max(1, targetRect.height));

    el.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
          opacity: 0.72,
        },
        {
          transform: 'translate(0px, 0px) scale(1, 1)',
          opacity: 1,
        },
      ],
      {
        duration: 440,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }
    );
  }, [originRect, prefersReduced]);

  const handleDismiss = useCallback(() => {
    if (isClosing) return;
    const el = figureRef.current;
    if (!el || !originRect || prefersReduced || typeof el.animate !== 'function') {
      onClose(index);
      return;
    }
    setIsClosing(true);
    const targetRect = el.getBoundingClientRect();
    const dx =
      originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2);
    const dy =
      originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2);
    const sx = Math.max(0.25, originRect.width / Math.max(1, targetRect.width));
    const sy = Math.max(0.25, originRect.height / Math.max(1, targetRect.height));

    const anim = el.animate(
      [
        { transform: 'translate(0px, 0px) scale(1, 1)', opacity: 1 },
        {
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
          opacity: 0.25,
        },
      ],
      {
        duration: 320,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards',
      }
    );
    anim.onfinish = () => onClose(index);
  }, [index, isClosing, onClose, originRect, prefersReduced]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleDismiss();
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        onSelectIndex((index + 1) % items.length);
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        onSelectIndex((index - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDismiss, index, items.length, onSelectIndex]);

  const handleSpinDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    dragRef.current = { active: true, startX: e.clientX, startRot: rotY };
    setIsDraggingSpin(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleSpinMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    setRotY(dragRef.current.startRot + dx * 0.6);
  };

  const handleSpinUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDraggingSpin(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const snapped = Math.round(rotY / 180) * 180;
    setRotY(snapped);
  };

  if (!item) return null;

  const frameStyle: PictureFrameStyle = item.frame ?? 'oak';
  const hasMat = item.mat !== false;
  const aspect = item.aspect ?? 4 / 3;
  const stageWidth = aspect >= 1 ? 'min(90vw, 560px)' : 'min(84vw, 420px)';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={handleDismiss}
      style={THEME_BRIDGE}
      className="fixed inset-0 z-[120] flex items-center justify-center bg-card/95 text-card-foreground p-4 sm:p-6 backdrop-blur-xl transition-opacity duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ opacity: isClosing ? 0.4 : 1 }}
        className="relative w-full max-w-2xl flex flex-col items-center gap-4 transition-opacity"
      >
        {/* Front / Back animated underline tabs + Close */}
        <div className="w-full flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-5 border-b border-border pb-1">
            {(['front', 'back'] as const).map((side) => {
              const activeTab = side === 'front' ? !showingBack : showingBack;
              return (
                <button
                  key={side}
                  type="button"
                  onClick={() => setRotY(side === 'front' ? 0 : 180)}
                  className={`relative pb-1.5 text-xs font-semibold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    activeTab
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {side === 'front' ? labels.front : labels.back}
                  <span
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-chart-2 transition-all duration-300"
                    style={{
                      transform: activeTab ? 'scaleX(1)' : 'scaleX(0)',
                      opacity: activeTab ? 1 : 0,
                    }}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label={labels.close}
            className="glass-pill inline-flex h-9 w-9 items-center justify-center text-foreground hover:brightness-110 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3D Perspective Stage */}
        <div
          ref={figureRef}
          style={{
            width: stageWidth,
            aspectRatio: `${aspect}`,
            perspective: '1600px',
          }}
          onPointerDown={handleSpinDown}
          onPointerMove={handleSpinMove}
          onPointerUp={handleSpinUp}
          onPointerCancel={handleSpinUp}
          className={`relative touch-none ${
            isDraggingSpin ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            className="relative w-full h-full"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateY(${rotY}deg)`,
              transition:
                isDraggingSpin || prefersReduced
                  ? 'none'
                  : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
            >
              <FrameArt
                item={item}
                frameStyle={frameStyle}
                hasMat={hasMat}
                matPx={18}
                thickness={12}
                isHighlighted
                isDimmed={false}
                highRes
              />
            </div>

            <div
              className="absolute inset-0"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            >
              <FrameBack
                item={item}
                frameStyle={frameStyle}
                plateNumber={index + 1}
              />
            </div>
          </div>
        </div>

        {/* Bottom Caption & Controls */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <p className="truncate text-sm sm:text-base font-bold font-display text-foreground">
              {item.title}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {[item.artist, item.year, item.tag].filter(Boolean).join(' · ') ||
                'Drag horizontally to spin 3D'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {item.onSelect && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  item.onSelect?.();
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-95 cursor-pointer ${
                  item.selected
                    ? 'border-transparent bg-[var(--gw-accent)] text-[var(--gw-accent-ink)] shadow-sm'
                    : 'glass-pill text-foreground hover:border-[var(--gw-accent)]/60 hover:brightness-110'
                }`}
              >
                {item.selected
                  ? (item.selectedLabel ?? '✓ Selected')
                  : (item.selectLabel ?? 'Select')}
              </button>
            )}

            {items.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-muted-foreground">
                  {index + 1} / {items.length}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectIndex((index - 1 + items.length) % items.length)}
                  aria-label="Previous"
                  className="glass-pill inline-flex h-8 w-8 items-center justify-center text-foreground hover:brightness-110 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectIndex((index + 1) % items.length)}
                  aria-label="Next"
                  className="glass-pill inline-flex h-8 w-8 items-center justify-center text-foreground hover:brightness-110 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

/* -------------------------------------------------------------------------- */
/* Main PictureRailGallery Component                                          */
/* -------------------------------------------------------------------------- */

export function PictureRailGallery({
  items,
  eyebrow,
  heading,
  caption,
  action,
  autoplay = false,
  interval = 2800,
  active: controlledActive,
  onActiveChange,
  onOpenChange,
  labels: customLabels,
  className = '',
  ...rest
}: PictureRailGalleryProps) {
  const labels = useMemo(
    () => ({ ...DEFAULT_LABELS, ...customLabels }),
    [customLabels]
  );
  const prefersReduced = usePrefersReducedMotion();

  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<Sim>(new Sim());
  const pivotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const frameButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [stageWidth, setStageWidth] = useState(680);
  const [uncontrolledActive, setUncontrolledActive] = useState<number | null>(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoverTilt, setHoverTilt] = useState<{ rx: number; ry: number; glare: number }>({
    rx: 0,
    ry: 0,
    glare: 0,
  });
  const [isDraggingRail, setIsDraggingRail] = useState(false);
  const [openState, setOpenState] = useState<{
    index: number;
    rect: DOMRect | null;
  } | null>(null);

  const rawActive =
    controlledActive !== undefined ? controlledActive : uncontrolledActive;
  const activeIndex =
    rawActive !== null && items.length > 0
      ? Math.max(0, Math.min(items.length - 1, rawActive))
      : null;

  const setActiveIndex = useCallback(
    (next: number | null) => {
      if (items.length === 0) return;
      const wrapped =
        next === null ? null : ((next % items.length) + items.length) % items.length;
      if (controlledActive === undefined) {
        setUncontrolledActive(wrapped);
      }
      onActiveChange?.(wrapped);
    },
    [controlledActive, items.length, onActiveChange]
  );

  // Measure container width
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setStageWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute Rail vs Carousel geometry using exact constants
  const { isCarousel, unit, metrics, stageHeight } = useMemo(() => {
    const count = items.length;
    if (count === 0) {
      return {
        isCarousel: false,
        unit: RAIL_MIN_UNIT,
        metrics: [] as FrameMetrics[],
        stageHeight: 260,
      };
    }

    const totalAspectWeight = items.reduce(
      (sum, it) => sum + Math.sqrt(it.aspect ?? 1.15),
      0
    );
    const totalGapWeight = Math.max(0, count - 1) * GAP + BREATH * 2;
    const avail = Math.max(220, stageWidth - EDGE * 2);
    const fitUnit = avail / Math.max(1, totalAspectWeight + totalGapWeight);

    const useCarousel = fitUnit < RAIL_MIN_UNIT;
    const computedUnit = useCarousel
      ? Math.max(118, Math.min(CAROUSEL_MAX_UNIT, stageWidth * 0.27))
      : Math.min(RAIL_MAX_UNIT, Math.max(RAIL_MIN_UNIT, fitUnit));

    const gapPx = computedUnit * GAP;
    const rawSizes = items.map((it) => {
      const aspect = it.aspect ?? 1.15;
      const w = Math.round(computedUnit * Math.sqrt(aspect));
      const h = Math.round(w / aspect);
      return { w, h };
    });

    const totalRowWidth =
      rawSizes.reduce((s, r) => s + r.w, 0) + Math.max(0, count - 1) * gapPx;
    let cursorX = useCarousel
      ? EDGE
      : Math.max(EDGE, (stageWidth - totalRowWidth) / 2);

    const hasSelectActions = items.some((it) => Boolean(it.onSelect));
    let maxBottom = 0;
    const built: FrameMetrics[] = items.map((it, idx) => {
      const { w, h } = rawSizes[idx];
      const dropRatio = it.drop ?? (idx % 2 === 0 ? 0.04 : 0.1);
      const dropPx = Math.round(30 + (dropRatio + MARGIN) * computedUnit * 1.15);
      const left = Math.round(cursorX);
      const centerX = left + w / 2;
      cursorX += w + gapPx;

      const hasMat = it.mat !== false;
      const matPx = hasMat ? Math.max(9, Math.round(Math.min(w, h) * 0.1)) : 0;
      const bottom = dropPx + h + (hasSelectActions ? 82 : 48);
      if (bottom > maxBottom) maxBottom = bottom;

      return {
        width: w,
        height: h,
        dropPx,
        left,
        centerX,
        frameStyle:
          it.frame ?? (idx % 3 === 0 ? 'black' : idx % 3 === 1 ? 'oak' : 'white'),
        hasMat,
        matPx,
        restTilt: restTiltFor(it.id, idx),
      };
    });

    return {
      isCarousel: useCarousel,
      unit: computedUnit,
      metrics: built,
      stageHeight: Math.max(280, maxBottom + 18),
    };
  }, [items, stageWidth]);

  const displayIdx = activeIndex ?? 0;
  const focusedIdx = displayIdx;
  const activeMetrics = metrics[displayIdx];
  const targetTrackX =
    isCarousel && activeMetrics
      ? Math.round(stageWidth / 2 - activeMetrics.centerX)
      : 0;

  const activeIndexRef = useRef<number>(displayIdx);
  activeIndexRef.current = displayIdx;
  const itemsLengthRef = useRef<number>(items.length);
  itemsLengthRef.current = items.length;
  const setActiveIndexRef = useRef(setActiveIndex);
  setActiveIndexRef.current = setActiveIndex;
  const autoplayPausedRef = useRef<boolean>(false);
  autoplayPausedRef.current =
    openState !== null || hoveredIdx !== null || isDraggingRail;

  // Apply imperative DOM transforms cleanly (never overwritten by JSX style props)
  const applyTransforms = useCallback(() => {
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${simRef.current.trackX.toFixed(2)}px, 0, 0)`;
    }
    for (let i = 0; i < simRef.current.bodies.length; i++) {
      const b = simRef.current.bodies[i];
      const el = pivotRefs.current[i];
      if (el && b) {
        el.style.transform = `rotate(${prefersReduced ? 0 : b.angle.toFixed(3)}deg)`;
      }
    }
  }, [prefersReduced]);

  // Unified 60/120fps spring-coupled rail & pendulum animation loop
  const startLoop = useCallback(() => {
    if (prefersReduced) {
      simRef.current.trackX = simRef.current.targetTrackX;
      simRef.current.vTrackX = 0;
      applyTransforms();
      return;
    }
    if (rafRef.current !== null) return;
    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;
      const running = simRef.current.step(dt);
      applyTransforms();

      if (running) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [prefersReduced, applyTransforms]);

  // Sync physics bodies & initial light rail brush once per geometry change
  const hasBrushedRef = useRef(false);
  useLayoutEffect(() => {
    simRef.current.sync(metrics);
    if (!hasBrushedRef.current && metrics.length > 0) {
      hasBrushedRef.current = true;
      simRef.current.setTrackTarget(targetTrackX, true);
      if (!prefersReduced) {
        simRef.current.brushAll(3.4);
      }
    }
    applyTransforms();
    if (!prefersReduced && metrics.length > 0) {
      startLoop();
    }
  }, [metrics, prefersReduced, applyTransforms, startLoop, targetTrackX]);

  // Drive track target smoothly through the unified spring loop whenever targetTrackX changes
  useEffect(() => {
    if (simRef.current.dragging) return;
    const prevTarget = simRef.current.targetTrackX;
    simRef.current.setTrackTarget(targetTrackX, prefersReduced);
    if (prefersReduced) {
      applyTransforms();
      return;
    }
    if (Math.abs(targetTrackX - prevTarget) > 0.5) {
      const dir = targetTrackX < prevTarget ? -1 : 1;
      simRef.current.brushAll(dir * 2.2);
    }
    startLoop();
  }, [targetTrackX, prefersReduced, applyTransforms, startLoop]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  // Stable Autoplay timer: never torn down on parent re-renders or index changes
  useEffect(() => {
    if (!autoplay) return;
    const id = window.setInterval(() => {
      if (autoplayPausedRef.current || itemsLengthRef.current <= 1) return;
      const nextIdx = (activeIndexRef.current + 1) % itemsLengthRef.current;
      setActiveIndexRef.current(nextIdx);
    }, Math.max(1200, interval));
    return () => window.clearInterval(id);
  }, [autoplay, interval]);

  const handleOpenFrame = (idx: number) => {
    const btn = frameButtonRefs.current[idx];
    const rect = btn ? btn.getBoundingClientRect() : null;
    setActiveIndex(idx);
    setOpenState({ index: idx, rect });
    onOpenChange?.(items[idx] ?? null);
  };

  const handleCloseDetail = useCallback(
    (returnedIndex: number) => {
      setOpenState(null);
      onOpenChange?.(null);
      if (!prefersReduced) {
        simRef.current.kick(returnedIndex, returnedIndex % 2 === 0 ? 7.5 : -7.5);
        startLoop();
      }
    },
    [onOpenChange, prefersReduced, startLoop]
  );

  // Drag & swipe support coupled directly into Sim.trackX
  const swipeRef = useRef({
    active: false,
    startX: 0,
    startTrackX: 0,
    lastX: 0,
    moved: false,
  });
  const handleCarouselDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isCarousel) return;
    if ((e.target as HTMLElement).closest('button')) return;
    swipeRef.current = {
      active: true,
      startX: e.clientX,
      startTrackX: simRef.current.trackX,
      lastX: e.clientX,
      moved: false,
    };
    setIsDraggingRail(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const handleCarouselMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isCarousel || !swipeRef.current.active) return;
    const dx = e.clientX - swipeRef.current.startX;
    const delta = e.clientX - swipeRef.current.lastX;
    if (Math.abs(dx) > 4) swipeRef.current.moved = true;
    const nextTrackX = swipeRef.current.startTrackX + dx;
    simRef.current.dragTrackTo(nextTrackX, delta);
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${nextTrackX.toFixed(2)}px, 0, 0)`;
    }
    if (!prefersReduced) startLoop();
    swipeRef.current.lastX = e.clientX;
  };
  const handleCarouselUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isCarousel || !swipeRef.current.active) return;
    const dx = e.clientX - swipeRef.current.startX;
    swipeRef.current.active = false;
    simRef.current.releaseDrag();
    setIsDraggingRail(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (Math.abs(dx) > 36) {
      const dir = dx < 0 ? 1 : -1;
      const base = activeIndex ?? 0;
      const nextIdx = (base + dir + items.length) % items.length;
      setActiveIndex(nextIdx);
    } else {
      simRef.current.setTrackTarget(targetTrackX, prefersReduced);
      if (!prefersReduced) startLoop();
    }
  };

  if (items.length === 0) return null;

  const activeItem = items[displayIdx];

  return (
    <section
      {...rest}
      style={{ ...THEME_BRIDGE, ...rest.style }}
      className={`relative max-w-[740px] mx-auto overflow-hidden bg-background text-foreground px-5 py-6 sm:px-7 sm:py-7 ${className}`}
    >
      {/* Wall wash overhead gallery spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-75"
        style={{
          background:
            'radial-gradient(68% 95% at 50% 0%, rgba(217, 179, 108, 0.14) 0%, rgba(45, 212, 191, 0.04) 50%, transparent 82%)',
        }}
      />

      {/* Header Row */}
      {(eyebrow || heading || caption || action) && (
        <div className="relative z-10 mb-5 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 space-y-1">
            {eyebrow && (
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {eyebrow}
              </div>
            )}
            {heading && (
              <h2 className="text-lg sm:text-xl font-bold font-display text-foreground tracking-tight">
                {heading}
              </h2>
            )}
            {caption && (
              <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
                {caption}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}

      {/* Hanging Wall Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleCarouselDown}
        onPointerMove={handleCarouselMove}
        onPointerUp={handleCarouselUp}
        onPointerCancel={handleCarouselUp}
        className={`relative z-10 w-full overflow-hidden select-none ${
          isCarousel ? (isDraggingRail ? 'cursor-grabbing' : 'cursor-grab') : ''
        }`}
        style={{ height: stageHeight }}
      >
        {/* Brushed Brass Picture Rail */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-3 h-2 rounded-full z-10"
          style={{
            background:
              'linear-gradient(180deg, #f3dfa8 0%, #c99f54 48%, #7a5923 100%)',
            boxShadow:
              '0 3px 10px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.45)',
          }}
        />

        {/* Spring-Coupled Sliding Track of Hanging Frames (transform owned imperatively by raf) */}
        <div
          ref={trackRef}
          className="relative w-full h-full"
          style={{
            willChange: isCarousel ? 'transform' : undefined,
          }}
        >
          {items.map((item, idx) => {
            const m = metrics[idx];
            if (!m) return null;

            const isHighlighted = focusedIdx === idx;
            const isDimmed = focusedIdx !== null && focusedIdx !== idx;
            const isHovered = hoveredIdx === idx;
            const depthScale = prefersReduced
              ? 1
              : isHighlighted
                ? 1.06
                : isCarousel
                  ? 0.94
                  : 0.98;
            const depthOpacity = isHighlighted ? 1 : isCarousel ? 0.82 : 0.92;

            return (
              <div
                key={item.id}
                className="absolute top-3"
                style={{
                  left: m.left,
                  width: m.width,
                  zIndex: isHighlighted ? 15 : 5,
                }}
              >
                <Hook />

                <div
                  ref={(el) => {
                    pivotRefs.current[idx] = el;
                  }}
                  style={{
                    transformOrigin: 'top center',
                    willChange: 'transform',
                  }}
                  onPointerEnter={() => {
                    setHoveredIdx(idx);
                    if (!prefersReduced) {
                      simRef.current.kick(idx, idx % 2 === 0 ? 4.6 : -4.6);
                      startLoop();
                    }
                  }}
                  onPointerMove={(e) => {
                    if (prefersReduced) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
                    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
                    setHoverTilt({
                      rx: Number((-ny * 10).toFixed(2)),
                      ry: Number((nx * 12).toFixed(2)),
                      glare: Number((nx * 1.4).toFixed(2)),
                    });
                  }}
                  onPointerLeave={() => {
                    setHoveredIdx((prev) => (prev === idx ? null : prev));
                    setHoverTilt({ rx: 0, ry: 0, glare: 0 });
                  }}
                >
                  <svg
                    aria-hidden="true"
                    width={m.width}
                    height={m.dropPx}
                    viewBox={`0 0 ${m.width} ${m.dropPx}`}
                    className="block overflow-visible pointer-events-none"
                  >
                    <line
                      x1={m.width / 2}
                      y1={0}
                      x2={Math.max(12, m.width * 0.16)}
                      y2={m.dropPx}
                      stroke="rgba(217, 179, 108, 0.52)"
                      strokeWidth="1.1"
                    />
                    <line
                      x1={m.width / 2}
                      y1={0}
                      x2={Math.min(m.width - 12, m.width * 0.84)}
                      y2={m.dropPx}
                      stroke="rgba(217, 179, 108, 0.52)"
                      strokeWidth="1.1"
                    />
                  </svg>

                  {/* Active Wall Wash Halo + Depth Scale + Pointer-Tracked 3D Tilt */}
                  <div
                    className="relative"
                    style={{
                      width: m.width,
                      height: m.height,
                      perspective: '900px',
                      opacity: depthOpacity,
                      transform: `scale(${depthScale})`,
                      transition: prefersReduced
                        ? 'none'
                        : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 360ms ease',
                    }}
                  >
                    {/* Soft golden wall wash glow behind active print */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-4 rounded-xl transition-opacity duration-400"
                      style={{
                        background:
                          'radial-gradient(68% 68% at 50% 42%, rgba(217, 179, 108, 0.22) 0%, transparent 72%)',
                        opacity: isHighlighted ? 1 : 0,
                      }}
                    />

                    <Fixture active={isHighlighted} />

                    <button
                      ref={(el) => {
                        frameButtonRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => handleOpenFrame(idx)}
                      aria-label={`${labels.open}: ${item.title}`}
                      style={{
                        transform:
                          isHovered && !prefersReduced
                            ? `rotateX(${hoverTilt.rx}deg) rotateY(${hoverTilt.ry}deg)`
                            : 'rotateX(0deg) rotateY(0deg)',
                        transition:
                          isHovered && !prefersReduced
                            ? 'transform 120ms ease-out'
                            : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
                        transformStyle: 'preserve-3d',
                      }}
                      className="block w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-[2px]"
                    >
                      <FrameArt
                        item={item}
                        frameStyle={m.frameStyle}
                        hasMat={m.hasMat}
                        matPx={m.matPx}
                        thickness={unit < 105 ? 7 : 9}
                        isHighlighted={isHighlighted}
                        isDimmed={isDimmed}
                        glareShift={isHovered ? hoverTilt.glare : 0}
                      />
                    </button>
                  </div>

                  <div
                    className="mt-3 text-center px-1 transition-opacity duration-300"
                    style={{ opacity: isHighlighted ? 1 : 0.72 }}
                  >
                    <p className="truncate text-xs font-semibold text-foreground font-display">
                      {item.title}
                    </p>
                    {(item.artist || item.tag) && (
                      <p className="truncate text-[10px] text-muted-foreground">
                        {item.tag ?? item.artist}
                      </p>
                    )}
                    {item.onSelect && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          item.onSelect?.();
                        }}
                        className={`mt-1.5 inline-flex items-center justify-center rounded-full border px-3 py-1 text-[11px] font-semibold transition-all duration-150 active:scale-95 cursor-pointer ${
                          item.selected
                            ? 'border-transparent bg-[var(--gw-accent)] text-[var(--gw-accent-ink)] shadow-sm'
                            : 'glass-pill text-foreground hover:border-[var(--gw-accent)]/60 hover:brightness-110'
                        }`}
                      >
                        {item.selected
                          ? (item.selectedLabel ?? '✓ Selected')
                          : (item.selectLabel ?? 'Select')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sliding Rail Controls & Smooth Expanding Pill Indicators */}
      {isCarousel && items.length > 1 && (
        <div className="relative z-10 mt-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              const nextIdx = (displayIdx - 1 + items.length) % items.length;
              setActiveIndex(nextIdx);
            }}
            aria-label="Previous"
            className="glass-pill inline-flex h-8 w-8 items-center justify-center text-foreground transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {items.map((it, idx) => (
              <button
                key={it.id}
                type="button"
                aria-label={it.title}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                  idx === displayIdx
                    ? 'w-6 bg-chart-2 shadow-[0_0_8px_var(--gw-accent)]'
                    : 'w-1.5 bg-current/25 hover:bg-current/50'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              const nextIdx = (displayIdx + 1) % items.length;
              setActiveIndex(nextIdx);
            }}
            aria-label="Next"
            className="glass-pill inline-flex h-8 w-8 items-center justify-center text-foreground transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Active Frame Caption Strip (Smooth Fade + Slight TranslateY) */}
      {activeItem && (
        <div
          key={activeItem.id}
          className="relative z-10 mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground"
          style={
            prefersReduced
              ? undefined
              : {
                  animation: 'gwCaptionReveal 320ms cubic-bezier(0.22, 1, 0.36, 1) both',
                }
          }
        >
          <span className="truncate">
            <strong className="text-foreground font-medium">{activeItem.title}</strong>
            {activeItem.artist ? ` — ${activeItem.artist}` : ''}
          </span>
          <span className="shrink-0 text-[11px] opacity-80">
            Hover to tilt · Click any frame to lift &amp; inspect 3D
          </span>
        </div>
      )}

      <style>{`
        @keyframes gwCaptionReveal {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Portaled 3D Flip Detail Dialog */}
      {openState !== null && (
        <Detail
          items={items}
          index={openState.index}
          originRect={openState.rect}
          labels={labels}
          prefersReduced={prefersReduced}
          onSelectIndex={(nextIdx) => {
            setActiveIndex(nextIdx);
            const btn = frameButtonRefs.current[nextIdx];
            setOpenState({
              index: nextIdx,
              rect: btn ? btn.getBoundingClientRect() : openState.rect,
            });
            onOpenChange?.(items[nextIdx] ?? null);
          }}
          onClose={handleCloseDetail}
        />
      )}
    </section>
  );
}

export default PictureRailGallery;
