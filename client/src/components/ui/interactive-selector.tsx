import React, { useEffect, useMemo, useState } from 'react';
import { Check, Sparkles, Star } from 'lucide-react';

export interface InteractiveSelectorOption {
  id: string;
  title: string;
  description: string;
  image: string;
  icon?: React.ReactNode;
  badge?: string;
  priceLabel?: string;
  rating?: number;
  selected?: boolean;
  onSelect?: () => void;
}

export interface InteractiveSelectorProps {
  options: InteractiveSelectorOption[];
  heading?: string;
  subtitle?: string;
  className?: string;
}

export const InteractiveSelector: React.FC<InteractiveSelectorProps> = ({
  options,
  heading,
  subtitle,
  className = '',
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [animatedOptions, setAnimatedOptions] = useState<number[]>([]);

  const optionsKey = useMemo(() => options.map((o) => o.id).join('|'), [options]);

  // Clamp activeIndex & replay staggered entrance cleanly when options change
  useEffect(() => {
    setActiveIndex((prev) => {
      if (options.length === 0) return 0;
      return prev >= options.length ? 0 : prev;
    });
    setAnimatedOptions([]);

    const timers: number[] = [];
    options.forEach((_, i) => {
      const id = window.setTimeout(() => {
        setAnimatedOptions((prev) => (prev.includes(i) ? prev : [...prev, i]));
      }, 180 * i);
      timers.push(id);
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [optionsKey, options.length]);

  if (options.length === 0) return null;

  const safeActiveIndex = Math.min(activeIndex, options.length - 1);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[20px] bg-[#141414] text-white p-4 sm:p-6 ${className}`}
    >
      <style>{`
        @keyframes weekoraFadeSlideUp {
          0% { opacity: 0; transform: translateY(-10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .weekora-is-fade {
          animation: weekoraFadeSlideUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* Optional Header */}
      {(heading || subtitle) && (
        <div className="mb-4 text-center weekora-is-fade">
          {heading && (
            <h4 className="text-lg sm:text-xl font-bold tracking-tight text-white font-display">
              {heading}
            </h4>
          )}
          {subtitle && (
            <p className="mt-1 text-xs sm:text-sm text-stone-300 max-w-xl mx-auto">
              {subtitle}
            </p>
          )}
        </div>
      )}

      {/* Tall 400px Flush Horizontal Accordion Stage */}
      <div
        className="options flex w-full items-stretch overflow-hidden rounded-xl"
        style={{ height: '400px', gap: 0 }}
      >
        {options.map((option, index) => {
          const isActive = safeActiveIndex === index;
          const isRevealed = animatedOptions.includes(index);

          return (
            <div
              key={option.id}
              role="button"
              tabIndex={0}
              aria-expanded={isActive}
              aria-label={`Expand ${option.title}`}
              onClick={() => setActiveIndex(index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveIndex(index);
                }
              }}
              style={{
                height: '100%',
                flex: isActive ? '7 1 0%' : '1 1 0%',
                minWidth: '58px',
                borderRadius: 0,
                border: isActive
                  ? option.selected
                    ? '2px solid #34d399'
                    : '2px solid #ffffff'
                  : '2px solid #292929',
                backgroundImage: `url(${option.image})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                opacity: isRevealed ? 1 : 0,
                transform: isRevealed ? 'translateX(0px)' : 'translateX(-40px)',
                boxShadow: isActive
                  ? '0 20px 60px rgba(0, 0, 0, 0.55)'
                  : '0 10px 30px rgba(0, 0, 0, 0.35)',
                zIndex: isActive ? 10 : 1,
                transition:
                  'flex 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 600ms ease, transform 600ms cubic-bezier(0.22, 1, 0.36, 1), border-color 300ms ease',
              }}
              className="option relative overflow-hidden cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c5a880]"
            >
              {/* Subtle dimming on collapsed panels for crisp contrast */}
              <div
                className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.25)',
                  opacity: isActive ? 0 : 1,
                }}
              />

              {/* Bottom Dark Gradient Scrim (150px tall) */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0"
                style={{
                  height: '150px',
                  background:
                    'linear-gradient(to top, rgba(0, 0, 0, 0.88), rgba(0, 0, 0, 0.42) 55%, transparent)',
                }}
              />

              {/* Top Bar (Active Panel Only — 200+ px above bottom label) */}
              {isActive && (
                <div
                  style={{
                    position: 'absolute',
                    top: '16px',
                    left: '16px',
                    right: '16px',
                    zIndex: 20,
                  }}
                  className="flex items-center justify-between gap-2"
                >
                  {option.badge ? (
                    <span className="rounded-full border border-white/25 bg-black/60 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white">
                      {option.badge}
                    </span>
                  ) : (
                    <span />
                  )}

                  {(option.priceLabel || option.rating !== undefined) && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/65 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white">
                      {option.priceLabel && (
                        <span className="text-amber-300 font-bold">{option.priceLabel}</span>
                      )}
                      {option.rating !== undefined && (
                        <span className="inline-flex items-center gap-1 text-amber-200">
                          <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                          {option.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Bottom Label Bar */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '18px',
                  left: '14px',
                  right: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: isActive ? 'flex-start' : 'center',
                  gap: isActive ? '12px' : '0px',
                  zIndex: 20,
                }}
              >
                {/* Circular 44x44px Frosted Icon Badge */}
                <div
                  style={{ width: '44px', height: '44px', flexShrink: 0 }}
                  className={`flex items-center justify-center rounded-full border backdrop-blur-md transition-colors duration-300 ${
                    option.selected
                      ? 'border-emerald-400/80 bg-emerald-600/85 text-white'
                      : 'border-white/25 bg-black/65 text-white'
                  }`}
                >
                  {option.icon ?? <Sparkles className="h-5 w-5" />}
                </div>

                {/* Sliding Title + 1-Line Description (Expanded Panel Only) */}
                {isActive && (
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="font-bold text-lg text-white truncate font-display leading-tight">
                      {option.title}
                    </div>
                    <div className="text-sm text-gray-200 truncate mt-0.5">
                      {option.description}
                    </div>
                  </div>
                )}

                {/* Interactive Select Stay Pill Button (Expanded Panel Only) */}
                {isActive && option.onSelect && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      option.onSelect?.();
                    }}
                    style={{ flexShrink: 0, pointerEvents: 'auto' }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                      option.selected
                        ? 'border-emerald-400 bg-emerald-500 text-white shadow-md'
                        : 'border-white/85 bg-white text-slate-900 hover:bg-amber-50'
                    }`}
                  >
                    {option.selected ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Selected</span>
                      </>
                    ) : (
                      <span>Select Stay</span>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default InteractiveSelector;
