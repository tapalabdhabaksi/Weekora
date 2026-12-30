import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Moon, RotateCcw, Settings2, Sun, X } from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* Types, Defaults & Presets                                                  */
/* -------------------------------------------------------------------------- */

export interface GlassSettings {
  blur: number;       // px (4..40)
  opacity: number;    // 0.08..0.85
  saturation: number; // 0.8..2.0
  tint: string;       // hex color
  edge: number;       // 0..1
}

export type GlassThemeMode = 'light' | 'dark';

export const DEFAULT_GLASS_SETTINGS: GlassSettings = {
  blur: 22,
  opacity: 0.3,
  saturation: 1.2,
  tint: '#0B1715',
  edge: 0.6,
};

export const GLASS_PRESETS: Record<'Clear' | 'Frosted' | 'Solid', GlassSettings> = {
  Clear: {
    blur: 12,
    opacity: 0.16,
    saturation: 1.15,
    tint: '#121614',
    edge: 0.78,
  },
  Frosted: {
    blur: 22,
    opacity: 0.3,
    saturation: 1.2,
    tint: '#0B1715',
    edge: 0.6,
  },
  Solid: {
    blur: 28,
    opacity: 0.72,
    saturation: 1.05,
    tint: '#0E1210',
    edge: 0.42,
  },
};

const GLASS_SETTINGS_STORAGE_KEY = 'weekora_glass_settings_v2';
const GLASS_THEME_STORAGE_KEY = 'weekora_glass_theme_v2';

const SCENIC_BACKDROP_URL =
  'https://cdn.21st.dev/assets/mirror/4a/4a0ed73b8ab76bd427aa70ab124329127f3df27cc7f31223a832ed7d28b3dda4.jpg';

/* -------------------------------------------------------------------------- */
/* Context                                                                    */
/* -------------------------------------------------------------------------- */

export interface GlassThemeContextValue {
  glass: GlassSettings;
  theme: GlassThemeMode;
  setGlass: React.Dispatch<React.SetStateAction<GlassSettings>>;
  updateGlass: <K extends keyof GlassSettings>(key: K, value: GlassSettings[K]) => void;
  applyPreset: (presetName: keyof typeof GLASS_PRESETS) => void;
  resetGlass: () => void;
  setTheme: (mode: GlassThemeMode) => void;
  toggleTheme: (event?: React.MouseEvent<HTMLButtonElement>) => void;
}

const GlassThemeContext = createContext<GlassThemeContextValue | null>(null);

function readStoredGlass(): GlassSettings {
  try {
    const raw = window.localStorage.getItem(GLASS_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_GLASS_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GlassSettings>;
    return {
      blur: typeof parsed.blur === 'number' ? parsed.blur : DEFAULT_GLASS_SETTINGS.blur,
      opacity: typeof parsed.opacity === 'number' ? parsed.opacity : DEFAULT_GLASS_SETTINGS.opacity,
      saturation:
        typeof parsed.saturation === 'number'
          ? parsed.saturation
          : DEFAULT_GLASS_SETTINGS.saturation,
      tint: typeof parsed.tint === 'string' && parsed.tint ? parsed.tint : DEFAULT_GLASS_SETTINGS.tint,
      edge: typeof parsed.edge === 'number' ? parsed.edge : DEFAULT_GLASS_SETTINGS.edge,
    };
  } catch {
    return DEFAULT_GLASS_SETTINGS;
  }
}

function readStoredTheme(): GlassThemeMode {
  try {
    const raw = window.localStorage.getItem(GLASS_THEME_STORAGE_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function syncDocumentGlassTokens(glass: GlassSettings, theme: GlassThemeMode): void {
  const root = document.documentElement;
  root.style.setProperty('--gw-blur', `${glass.blur}px`);
  root.style.setProperty('--gw-opacity', String(glass.opacity));
  root.style.setProperty('--gw-saturation', String(glass.saturation));
  root.style.setProperty('--gw-edge', String(glass.edge));
  root.style.setProperty('--gw-tint', glass.tint);
  root.setAttribute('data-gw-theme', theme);
}

export const GlassThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [glass, setGlass] = useState<GlassSettings>(() => readStoredGlass());
  const [theme, setThemeState] = useState<GlassThemeMode>(() => readStoredTheme());
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    syncDocumentGlassTokens(glass, theme);
    try {
      window.localStorage.setItem(GLASS_SETTINGS_STORAGE_KEY, JSON.stringify(glass));
      window.localStorage.setItem(GLASS_THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [glass, theme]);

  const updateGlass = useCallback(
    <K extends keyof GlassSettings>(key: K, value: GlassSettings[K]) => {
      setGlass((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const applyPreset = useCallback((presetName: keyof typeof GLASS_PRESETS) => {
    setGlass({ ...GLASS_PRESETS[presetName] });
  }, []);

  const resetGlass = useCallback(() => {
    setGlass({ ...DEFAULT_GLASS_SETTINGS });
  }, []);

  const setTheme = useCallback((mode: GlassThemeMode) => {
    setThemeState(mode);
  }, []);

  const toggleTheme = useCallback(
    (event?: React.MouseEvent<HTMLButtonElement>) => {
      const next: GlassThemeMode = theme === 'light' ? 'dark' : 'light';
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const docWithVT = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (docWithVT.startViewTransition && !prefersReduced) {
        const rect = event?.currentTarget?.getBoundingClientRect();
        const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
        const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );

        const transition = docWithVT.startViewTransition(() => {
          document.documentElement.setAttribute('data-gw-theme', next);
          flushSync(() => setThemeState(next));
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 580,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {
            // Ignore interrupted view transitions
          });
        return;
      }

      if (!prefersReduced) {
        document.documentElement.classList.add('gw-theme-transitioning');
        if (fallbackTimerRef.current !== null) {
          window.clearTimeout(fallbackTimerRef.current);
        }
        fallbackTimerRef.current = window.setTimeout(() => {
          document.documentElement.classList.remove('gw-theme-transitioning');
          fallbackTimerRef.current = null;
        }, 520);
      }

      setThemeState(next);
    },
    [theme]
  );

  const value = useMemo<GlassThemeContextValue>(
    () => ({
      glass,
      theme,
      setGlass,
      updateGlass,
      applyPreset,
      resetGlass,
      setTheme,
      toggleTheme,
    }),
    [glass, theme, updateGlass, applyPreset, resetGlass, setTheme, toggleTheme]
  );

  return <GlassThemeContext.Provider value={value}>{children}</GlassThemeContext.Provider>;
};

export function useGlassTheme(): GlassThemeContextValue {
  const ctx = useContext(GlassThemeContext);
  if (!ctx) {
    throw new Error('useGlassTheme must be used inside a GlassThemeProvider');
  }
  return ctx;
}

/* -------------------------------------------------------------------------- */
/* GlassBackdrop                                                              */
/* -------------------------------------------------------------------------- */

export const GlassBackdrop: React.FC = () => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      aria-hidden="true"
    >
      {!imgFailed ? (
        <img
          src={SCENIC_BACKDROP_URL}
          alt=""
          onError={() => setImgFailed(true)}
          className="animate-backdrop-drift h-full w-full object-cover scale-[1.03] select-none will-change-transform"
        />
      ) : (
        <div className="gw-fallback-backdrop animate-backdrop-drift h-full w-full" />
      )}
      <div className="gw-room-shade absolute inset-0" />
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* GlassControls                                                              */
/* -------------------------------------------------------------------------- */

export interface GlassControlsProps {
  className?: string;
  compact?: boolean;
}

export const GlassControls: React.FC<GlassControlsProps> = ({
  className = '',
  compact = false,
}) => {
  const { glass, theme, updateGlass, applyPreset, resetGlass, toggleTheme } = useGlassTheme();
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  const activePreset = (Object.keys(GLASS_PRESETS) as Array<keyof typeof GLASS_PRESETS>).find(
    (name) => {
      const p = GLASS_PRESETS[name];
      return (
        Math.abs(p.blur - glass.blur) < 0.5 &&
        Math.abs(p.opacity - glass.opacity) < 0.02 &&
        Math.abs(p.saturation - glass.saturation) < 0.05 &&
        Math.abs(p.edge - glass.edge) < 0.05
      );
    }
  );

  return (
    <div ref={containerRef} className={`relative inline-flex items-center gap-2 ${className}`}>
      <motion.button
        type="button"
        whileTap={prefersReduced ? undefined : { scale: 0.96 }}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Adjust glass material"
        className="glass-pill inline-flex h-9 items-center gap-1.5 px-3 text-xs font-medium text-[var(--gw-ink)] hover:brightness-105 cursor-pointer"
      >
        <Settings2
          className={`h-3.5 w-3.5 text-[var(--gw-accent)] transition-transform duration-300 ${
            open ? 'rotate-45' : ''
          }`}
        />
        {!compact && <span>Adjust glass</span>}
      </motion.button>

      <motion.button
        type="button"
        whileTap={prefersReduced ? undefined : { scale: 0.9 }}
        onClick={(e) => {
          setPulseKey((k) => k + 1);
          toggleTheme(e);
        }}
        aria-label={theme === 'light' ? 'Switch to dark glass mode' : 'Switch to light glass mode'}
        title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        className="glass-pill relative inline-flex h-9 w-9 items-center justify-center text-[var(--gw-ink)] hover:brightness-105 cursor-pointer overflow-visible"
      >
        {!prefersReduced && pulseKey > 0 && (
          <motion.span
            key={`halo-${pulseKey}`}
            initial={{ scale: 0.65, opacity: 0.7 }}
            animate={{ scale: 1.85, opacity: 0 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-none absolute inset-0 rounded-full border-2 ${
              theme === 'dark' ? 'border-emerald-300/75' : 'border-amber-400/80'
            }`}
          />
        )}
        <AnimatePresence mode="wait" initial={false}>
          {theme === 'light' ? (
            <motion.span
              key="moon"
              initial={prefersReduced ? { opacity: 1 } : { rotate: -60, scale: 0.55, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { rotate: 60, scale: 0.55, opacity: 0 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 24 }
              }
              className="inline-flex items-center justify-center"
            >
              <Moon className="h-4 w-4 text-[var(--gw-accent)]" />
            </motion.span>
          ) : (
            <motion.span
              key="sun"
              initial={prefersReduced ? { opacity: 1 } : { rotate: -60, scale: 0.55, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { rotate: 60, scale: 0.55, opacity: 0 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 24 }
              }
              className="inline-flex items-center justify-center"
            >
              <Sun className="h-4 w-4 text-[var(--gw-accent)]" />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Glass material controls"
            initial={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.94, y: -8, filter: 'blur(4px)' }
            }
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.95, y: -6, filter: 'blur(3px)' }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: 'spring', stiffness: 420, damping: 30 }
            }
            className="gw-material glass-popover origin-top-right absolute right-0 top-11 z-50 w-80 max-w-[calc(100vw-2rem)] p-4 text-[var(--gw-ink)]"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--gw-border)]">
              <div>
                <p className="text-sm font-semibold font-display text-[var(--gw-ink)]">
                  Glass Material
                </p>
                <p className="text-[11px] text-[var(--gw-muted)]">
                  Live surface controls across Weekora
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close glass controls"
                className="rounded-lg p-1 text-[var(--gw-muted)] hover:bg-black/5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live Preview */}
            <div className="mt-3 rounded-2xl p-3 gw-glass">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--gw-ink)]">Live Preview</span>
                <span className="text-[11px] text-[var(--gw-muted)]">
                  {glass.blur}px · {Math.round(glass.opacity * 100)}%
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--gw-muted)]">
                Adjust sliders below to tune frost, clarity, and warm edge lighting.
              </p>
            </div>

            {/* Presets */}
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {(Object.keys(GLASS_PRESETS) as Array<keyof typeof GLASS_PRESETS>).map((name) => {
                const isSelected = activePreset === name;
                return (
                  <motion.button
                    key={name}
                    type="button"
                    whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                    onClick={() => applyPreset(name)}
                    className={`rounded-xl px-2.5 py-1.5 text-xs font-medium border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[var(--gw-accent)] text-[var(--gw-accent-ink)] border-transparent shadow-sm ring-2 ring-[var(--gw-accent)]/25'
                        : 'border-[var(--gw-border)] text-[var(--gw-ink)] hover:border-[var(--gw-accent)]/50 hover:bg-[var(--gw-input-bg)]'
                    }`}
                  >
                    {name}
                  </motion.button>
                );
              })}
            </div>

            {/* Range Sliders */}
            <div className="mt-4 space-y-3 text-xs">
              <label className="block space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--gw-ink)]">Blur</span>
                  <span className="tabular-nums text-[var(--gw-muted)]">{glass.blur}px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={40}
                  step={1}
                  value={glass.blur}
                  onChange={(e) => updateGlass('blur', Number(e.target.value))}
                  className="w-full accent-[var(--gw-accent)] cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--gw-ink)]">Opacity</span>
                  <span className="tabular-nums text-[var(--gw-muted)]">
                    {Math.round(glass.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.08}
                  max={0.85}
                  step={0.02}
                  value={glass.opacity}
                  onChange={(e) => updateGlass('opacity', Number(e.target.value))}
                  className="w-full accent-[var(--gw-accent)] cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--gw-ink)]">Saturation</span>
                  <span className="tabular-nums text-[var(--gw-muted)]">
                    {glass.saturation.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={2.0}
                  step={0.05}
                  value={glass.saturation}
                  onChange={(e) => updateGlass('saturation', Number(e.target.value))}
                  className="w-full accent-[var(--gw-accent)] cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[var(--gw-ink)]">Edge light</span>
                  <span className="tabular-nums text-[var(--gw-muted)]">
                    {Math.round(glass.edge * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={glass.edge}
                  onChange={(e) => updateGlass('edge', Number(e.target.value))}
                  className="w-full accent-[var(--gw-accent)] cursor-pointer"
                />
              </label>

              {/* Tint Picker */}
              <div className="flex items-center justify-between pt-1">
                <span className="font-medium text-[var(--gw-ink)]">Glass tint</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] uppercase text-[var(--gw-muted)]">
                    {glass.tint}
                  </span>
                  <input
                    type="color"
                    aria-label="Glass tint color"
                    value={glass.tint}
                    onChange={(e) => updateGlass('tint', e.target.value)}
                    className="h-7 w-9 rounded-lg border border-[var(--gw-border)] bg-transparent p-0.5 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Reset Footer */}
            <div className="mt-4 pt-3 border-t border-[var(--gw-border)] flex items-center justify-between">
              <span className="text-[11px] text-[var(--gw-muted)]">
                Mode: {theme === 'light' ? 'Light Glass' : 'Dark Glass'}
              </span>
              <motion.button
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                onClick={resetGlass}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--gw-ink)] border border-[var(--gw-border)] hover:border-[var(--gw-accent)]/50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset appearance
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
