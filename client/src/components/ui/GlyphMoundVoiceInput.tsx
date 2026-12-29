import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Square, RotateCcw } from 'lucide-react';

export type GlyphMoundVariant = 'glyph' | 'dots';

type EnginePhase = 'idle' | 'listening' | 'thinking' | 'done' | 'clearing';

export interface GlyphMoundVoiceInputProps {
  variant?: GlyphMoundVariant;
  phrase?: string;
  placeholder?: string;
  listeningLabel?: string;
  autoPlay?: boolean;
  height?: number | 'auto' | string;
  className?: string;
  onTranscript?: (transcript: string) => void;
}

interface StreamParticle {
  id: number;
  char: string;
  t: number;
  speed: number;
  p0x: number;
  p0y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  p3x: number;
  p3y: number;
  size: number;
  alpha: number;
}

const GLYPH_POOL = '.,:;+*=#%@·°×~^';
const DEFAULT_PHRASE =
  'Plan a 2-night Darjeeling weekend for 5\u00a0friends under ₹35,000, with Tiger\u00a0Hill sunrise and auto-split expenses.';

function cubicBezier(
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
): number {
  const inv = 1 - t;
  return (
    inv * inv * inv * p0 +
    3 * inv * inv * t * p1 +
    3 * inv * t * t * p2 +
    t * t * t * p3
  );
}

export const GlyphMoundVoiceInput: React.FC<GlyphMoundVoiceInputProps> = ({
  variant = 'glyph',
  phrase = DEFAULT_PHRASE,
  placeholder = 'Tap the mic and describe your weekend…',
  listeningLabel = 'Listening to your trip…',
  autoPlay = false,
  height = 'auto',
  className = '',
  onTranscript,
}) => {
  const words = useMemo(
    () => phrase.trim().split(/\s+/).filter(Boolean),
    [phrase],
  );

  const [phase, setPhase] = useState<EnginePhase>('idle');
  const [revealedCount, setRevealedCount] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<EnginePhase>(phase);
  const variantRef = useRef<GlyphMoundVariant>(variant);
  const particlesRef = useRef<StreamParticle[]>([]);
  const nextParticleIdRef = useRef<number>(1);
  const timersRef = useRef<number[]>([]);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    variantRef.current = variant;
  }, [variant]);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const spawnWordParticles = useCallback((word: string) => {
    const canvas = canvasRef.current;
    const width = canvas ? canvas.clientWidth || 360 : 360;
    const h = canvas ? canvas.clientHeight || 140 : 140;
    const count = Math.min(Math.max(word.length, 3), 7);

    for (let i = 0; i < count; i++) {
      const spreadX = (Math.random() - 0.5) * width * 0.36;
      const p0x = width * 0.5 + spreadX;
      const p0y = h * 0.72 - Math.random() * 16;
      const p1x = p0x + (Math.random() - 0.5) * 90;
      const p1y = h * 0.42;
      const p2x = width * 0.5 + (Math.random() - 0.5) * width * 0.55;
      const p2y = h * 0.16;
      const p3x = width * 0.5 + (Math.random() - 0.5) * width * 0.62;
      const p3y = 6 + Math.random() * 10;

      const ch =
        word[i % word.length] ||
        GLYPH_POOL[Math.floor(Math.random() * GLYPH_POOL.length)];

      particlesRef.current.push({
        id: nextParticleIdRef.current++,
        char: ch,
        t: 0,
        speed: 0.022 + Math.random() * 0.016,
        p0x,
        p0y,
        p1x,
        p1y,
        p2x,
        p2y,
        p3x,
        p3y,
        size: 10 + Math.random() * 2.5,
        alpha: 0.85 + Math.random() * 0.15,
      });
    }
  }, []);

  const startListening = useCallback(() => {
    clearAllTimers();
    setRevealedCount(0);
    setPhase('listening');

    const baseDelay = 340;
    const stepMs = 155;

    words.forEach((word, index) => {
      scheduleTimer(() => {
        spawnWordParticles(word);
        setRevealedCount(index + 1);
      }, baseDelay + index * stepMs);
    });

    const totalStreamMs = baseDelay + words.length * stepMs + 280;
    scheduleTimer(() => {
      setPhase('thinking');
      scheduleTimer(() => {
        setPhase('done');
        onTranscriptRef.current?.(words.join(' '));
      }, 650);
    }, totalStreamMs);
  }, [clearAllTimers, scheduleTimer, spawnWordParticles, words]);

  const stopListening = useCallback(() => {
    clearAllTimers();
    setPhase('thinking');
    scheduleTimer(() => {
      setRevealedCount((prev) => (prev === 0 ? words.length : prev));
      setPhase('done');
      onTranscriptRef.current?.(words.join(' '));
    }, 450);
  }, [clearAllTimers, scheduleTimer, words]);

  const clearAndRestart = useCallback(() => {
    clearAllTimers();
    setPhase('clearing');
    scheduleTimer(() => {
      setRevealedCount(0);
      startListening();
    }, 340);
  }, [clearAllTimers, scheduleTimer, startListening]);

  const handlePrimaryAction = useCallback(() => {
    if (phase === 'listening') {
      stopListening();
    } else if (phase === 'done') {
      clearAndRestart();
    } else if (phase === 'idle') {
      startListening();
    }
  }, [phase, stopListening, clearAndRestart, startListening]);

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setTimeout(() => {
      startListening();
    }, 650);
    return () => {
      window.clearTimeout(id);
    };
  }, [autoPlay, startListening]);

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  // Shimmering monospace glyph / dot mound + Bezier-streaming particle canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let startTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(rect.width, 1);
      const h = Math.max(rect.height, 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const render = (now: number) => {
      const t = (now - startTime) * 0.001;
      const w = canvas.clientWidth || 360;
      const h = canvas.clientHeight || 136;

      ctx.clearRect(0, 0, w, h);

      const currentPhase = phaseRef.current;
      const currentVariant = variantRef.current;

      const energy =
        currentPhase === 'listening'
          ? 1.0
          : currentPhase === 'thinking'
            ? 0.72
            : currentPhase === 'clearing'
              ? 0.35
              : 0.28;

      const cols = Math.floor(w / 11);
      const rows = Math.floor(h / 12);
      const cellW = w / Math.max(cols, 1);
      const cellH = h / Math.max(rows, 1);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let c = 0; c < cols; c++) {
        const nx = (c + 0.5) / cols; // 0..1
        const dx = (nx - 0.5) * 2; // -1..1
        const gaussian = Math.exp(-dx * dx * 3.1);

        const wave1 = Math.sin(nx * 10.5 - t * (2.2 + energy * 2.8));
        const wave2 = Math.cos(nx * 17.0 + t * (1.6 + energy * 2.1));
        const moundHeight =
          gaussian *
          (0.32 + energy * 0.44 + (wave1 * 0.11 + wave2 * 0.07) * energy);

        const maxRow = Math.floor(moundHeight * rows);

        for (let r = 0; r < maxRow; r++) {
          const ny = r / Math.max(maxRow, 1); // 0 at bottom, 1 at crest
          const x = (c + 0.5) * cellW;
          const y = h - (r + 0.55) * cellH;

          const shimmer =
            0.5 +
            0.5 *
              Math.sin(
                c * 0.7 + r * 1.15 - t * (2.4 + energy * 3.2),
              );

          const crestBoost = Math.pow(ny, 1.35);
          const alpha =
            Math.min(
              0.95,
              (0.14 + crestBoost * 0.55 + shimmer * 0.24) *
                (0.55 + energy * 0.55) *
                (0.45 + gaussian * 0.55),
            );

          if (alpha < 0.04) continue;

          if (currentVariant === 'dots') {
            const radius = 1.05 + crestBoost * 1.35 + shimmer * 0.55;
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const glyphIdx =
              Math.abs(
                Math.floor(
                  (c * 3 + r * 5 + Math.floor(t * (4 + energy * 6))) %
                    GLYPH_POOL.length,
                ),
              ) % GLYPH_POOL.length;
            const ch = GLYPH_POOL[glyphIdx];
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.fillText(ch, x, y);
          }
        }
      }

      // Bezier-streaming particles peeling off the mound toward transcript
      const remaining: StreamParticle[] = [];
      for (const p of particlesRef.current) {
        p.t += p.speed;
        if (p.t >= 1) continue;

        const x = cubicBezier(p.t, p.p0x, p.p1x, p.p2x, p.p3x);
        const y = cubicBezier(p.t, p.p0y, p.p1y, p.p2y, p.p3y);
        const fade = Math.sin(p.t * Math.PI);
        const a = p.alpha * fade;

        if (currentVariant === 'dots') {
          ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.8 + fade * 1.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.font = `${p.size.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
          ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
          ctx.fillText(p.char, x, y);
        }

        remaining.push(p);
      }
      particlesRef.current = remaining;

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const outerStyle: React.CSSProperties =
    height === 'auto'
      ? {}
      : {
          height: typeof height === 'number' ? `${height}px` : height,
        };

  const statusText =
    phase === 'listening'
      ? listeningLabel
      : phase === 'thinking'
        ? 'Shaping your weekend…'
        : phase === 'done'
          ? 'Ready to plan'
          : phase === 'clearing'
            ? 'Clearing…'
            : 'Voice prompt';

  return (
    <div
      style={outerStyle}
      className={`w-full flex items-center justify-center ${className}`}
    >
      <div className="relative w-full max-w-xl rounded-2xl bg-[#0b0b0b]/90 backdrop-blur-md ring-1 ring-white/15 shadow-[0_28px_72px_rgba(0,0,0,0.62)] overflow-hidden text-left">
        {/* Top subtle telemetry bar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                phase === 'listening'
                  ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)] animate-pulse'
                  : phase === 'thinking'
                    ? 'bg-amber-300 animate-pulse'
                    : phase === 'done'
                      ? 'bg-white/85'
                      : 'bg-white/35'
              }`}
            />
            <span className="font-mono-telemetry text-[10px] tracking-[0.14em] uppercase text-white/65">
              {statusText}
            </span>
          </div>
          <span className="font-mono-telemetry text-[10px] tracking-[0.14em] uppercase text-white/40">
            {variant === 'dots' ? 'DOTS' : 'GLYPH'}
          </span>
        </div>

        {/* Transcript area */}
        <div className="px-5 pt-5 pb-3 min-h-[104px] flex items-center">
          {revealedCount === 0 && phase !== 'clearing' ? (
            <p className="text-sm sm:text-base text-white/45 leading-relaxed">
              {placeholder}
            </p>
          ) : (
            <p
              className={`text-sm sm:text-[17px] leading-relaxed text-[#FAF7F2] font-normal transition-all duration-300 ${
                phase === 'clearing' ? 'opacity-0 blur-sm' : 'opacity-100 blur-0'
              }`}
            >
              {words.slice(0, revealedCount).map((word, idx) => (
                <span
                  key={`${idx}-${word}`}
                  className="inline-block mr-[0.32em] transition-all duration-500 ease-out"
                  style={{
                    animation: 'glyphWordResolve 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                  }}
                >
                  {word}
                </span>
              ))}
              {phase === 'listening' && (
                <span
                  aria-hidden="true"
                  className="inline-block w-1.5 h-4 align-middle bg-white/75 ml-0.5 animate-pulse"
                />
              )}
            </p>
          )}
        </div>

        {/* Shimmering glyph mound canvas + mic control */}
        <div className="relative h-[132px] w-full">
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="block w-full h-full"
          />

          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center">
            <button
              type="button"
              onClick={handlePrimaryAction}
              aria-label={
                phase === 'listening'
                  ? 'Stop listening'
                  : phase === 'done'
                    ? 'Replay voice prompt'
                    : 'Start voice prompt'
              }
              className={`group inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-mono-telemetry tracking-[0.12em] uppercase transition-all cursor-pointer ring-1 ${
                phase === 'listening'
                  ? 'bg-white text-[#0b0b0b] ring-white shadow-[0_0_24px_rgba(255,255,255,0.45)]'
                  : 'bg-[#141414]/90 text-[#FAF7F2] ring-white/25 hover:bg-white hover:text-[#0b0b0b]'
              }`}
            >
              {phase === 'listening' ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </>
              ) : phase === 'done' ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  <span>Speak</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes glyphWordResolve {
          0% {
            opacity: 0;
            filter: blur(8px);
            transform: translateY(6px);
          }
          100% {
            opacity: 1;
            filter: blur(0px);
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};
