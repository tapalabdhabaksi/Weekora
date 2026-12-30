import React, { useEffect, useState } from 'react';
import {
  Compass,
  Flame,
  Mountain,
  Sparkles,
  Sunrise,
  Tent,
  Waves,
} from 'lucide-react';
import { useReducedMotion } from 'framer-motion';

export interface SelectorExperience {
  title: string;
  description: string;
  budgetHint: string;
  location: string;
  image: string;
  icon: React.ReactNode;
}

const EXPERIENCE_OPTIONS: SelectorExperience[] = [
  {
    title: 'Highland Glamping',
    description: 'Cozy mountain tents under Himalayan stars',
    budgetHint: '₹2,400 / night',
    location: 'Darjeeling Ridge',
    image:
      'https://cdn.21st.dev/assets/mirror/31/31ee902b46038d690f949a8be82c4b5673d554eac7456974c04950d78b4efe3d.jpg',
    icon: <Tent className="w-5 h-5 text-[#FAF7F2]" />,
  },
  {
    title: 'Campfire Feast',
    description: 'Wood-fired dinners & late-night crew stories',
    budgetHint: '₹950 / person',
    location: 'Coorg Estates',
    image:
      'https://cdn.21st.dev/assets/mirror/3b/3b6c78ba5a375a240a6452b7c68a889228d52aba6e18e355b77f04472e4e0e76.jpg',
    icon: <Flame className="w-5 h-5 text-[#FAF7F2]" />,
  },
  {
    title: 'Lakeside Retreat',
    description: 'Quiet turquoise docks & sunrise kayak rides',
    budgetHint: '₹1,800 / night',
    location: 'Shillong Umiam',
    image:
      'https://cdn.21st.dev/assets/mirror/97/97103cb7b8ac5adbbd3e64c7410560b04a83b056daa580ee1b0353f774ec8d3d.jpg',
    icon: <Waves className="w-5 h-5 text-[#FAF7F2]" />,
  },
  {
    title: 'Mountain Spa',
    description: 'Open-air cedar sauna & misty valley soak',
    budgetHint: '₹3,200 / night',
    location: 'Gangtok Crest',
    image:
      'https://cdn.21st.dev/assets/mirror/9f/9fff1299ab7c6ec1a4b42e57e2ec6853fee03efe144bb054a494ec9c1e145d23.jpg',
    icon: <Sparkles className="w-5 h-5 text-[#FAF7F2]" />,
  },
  {
    title: 'Guided Ridge Trek',
    description: 'Expert-led alpine trails & hidden viewpoints',
    budgetHint: '₹1,200 / person',
    location: 'Manali Solang',
    image:
      'https://cdn.21st.dev/assets/mirror/9f/9f4d6686c3ee21321e110920cfd3b8109d15f61ab2972dfafdeb1f1b1099c568.jpg',
    icon: <Mountain className="w-5 h-5 text-[#FAF7F2]" />,
  },
  {
    title: 'Dawn Overlook',
    description: '05:30 AM cloud-sea sunrise & hot estate chai',
    budgetHint: '₹650 / person',
    location: 'Tiger Hill',
    image:
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1400&q=85',
    icon: <Sunrise className="w-5 h-5 text-[#FAF7F2]" />,
  },
  {
    title: 'Coastal Cove Camp',
    description: 'Golden-hour cliff walks & secluded beach shacks',
    budgetHint: '₹1,500 / night',
    location: 'Gokarna Coast',
    image:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=85',
    icon: <Compass className="w-5 h-5 text-[#FAF7F2]" />,
  },
];

export const InteractiveSelector: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [animatedOptions, setAnimatedOptions] = useState<number[]>(() =>
    prefersReduced ? EXPERIENCE_OPTIONS.map((_, idx) => idx) : []
  );

  useEffect(() => {
    if (prefersReduced) {
      setAnimatedOptions(EXPERIENCE_OPTIONS.map((_, idx) => idx));
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    EXPERIENCE_OPTIONS.forEach((_, i) => {
      const timer = setTimeout(() => {
        setAnimatedOptions((prev) => (prev.includes(i) ? prev : [...prev, i]));
      }, 130 * i);
      timers.push(timer);
    });

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [prefersReduced]);

  const handleOptionClick = (index: number) => {
    if (index !== activeIndex) {
      setActiveIndex(index);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto">
      {/* Horizontal Accordion on md+, vertical expandable stack on mobile */}
      <div
        role="tablist"
        aria-label="Weekend experiences selector"
        className="flex flex-col md:flex-row w-full md:h-[430px] items-stretch overflow-hidden rounded-[6px] border border-white/15 bg-[#0A0C0B]/80 shadow-[0_28px_80px_rgba(0,0,0,0.72)]"
      >
        {EXPERIENCE_OPTIONS.map((option, index) => {
          const isActive = activeIndex === index;
          const isRevealed = animatedOptions.includes(index);

          return (
            <button
              key={option.title}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`${option.title} — ${option.description}`}
              onClick={() => handleOptionClick(index)}
              className="group relative flex flex-col justify-end overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B869] focus-visible:ring-inset"
              style={{
                backgroundImage: `url('${option.image}')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backfaceVisibility: 'hidden',
                opacity: isRevealed ? 1 : 0,
                transform: isRevealed ? 'translateX(0)' : 'translateX(-48px)',
                minWidth: '64px',
                minHeight: isActive ? '260px' : '72px',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: isActive ? 'rgba(250, 247, 242, 0.72)' : 'rgba(255, 255, 255, 0.08)',
                cursor: 'pointer',
                backgroundColor: '#121614',
                boxShadow: isActive
                  ? '0 20px 60px rgba(0, 0, 0, 0.55)'
                  : '0 10px 30px rgba(0, 0, 0, 0.30)',
                flex: isActive ? '7 1 0%' : '1 1 0%',
                zIndex: isActive ? 10 : 1,
                transitionProperty: 'flex-grow, flex-basis, min-height, opacity, transform, border-color, box-shadow',
                transitionDuration: prefersReduced ? '10ms' : '650ms',
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                willChange: 'flex-grow, transform, opacity',
              }}
            >
              {/* Dark bottom vignette for legible typography */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 pointer-events-none transition-all duration-700 ease-out"
                style={{
                  height: isActive ? '210px' : '120px',
                  background: isActive
                    ? 'linear-gradient(to top, rgba(6, 9, 8, 0.92) 0%, rgba(6, 9, 8, 0.55) 55%, rgba(6, 9, 8, 0) 100%)'
                    : 'linear-gradient(to top, rgba(6, 9, 8, 0.78) 0%, rgba(6, 9, 8, 0.15) 100%)',
                }}
              />

              {/* Top-right subtle location & budget telemetry pill when expanded */}
              <div
                className="absolute top-4 right-4 z-10 pointer-events-none transition-all duration-500 ease-out"
                style={{
                  opacity: isActive ? 1 : 0,
                  transform: isActive ? 'translateY(0)' : 'translateY(-10px)',
                }}
              >
                <span className="inline-flex items-center gap-2 rounded-full bg-[#0A0C0B]/75 backdrop-blur-md border border-white/15 px-3 py-1 font-mono-telemetry text-[10px] text-[#FAF7F2]">
                  <span>{option.location.toUpperCase()}</span>
                  <span className="text-[#E5B869]">· {option.budgetHint}</span>
                </span>
              </div>

              {/* Bottom Icon + Editorial Title & Description */}
              <div className="relative z-10 flex items-center justify-start px-4 pb-5 pt-3 gap-3.5 w-full pointer-events-none">
                <div
                  className={`min-w-[44px] w-[44px] h-[44px] flex items-center justify-center rounded-full backdrop-blur-md border flex-shrink-0 transition-all duration-300 ${
                    isActive
                      ? 'bg-[#0A0C0B]/85 border-[#E5B869]/70 shadow-[0_4px_20px_rgba(0,0,0,0.45)]'
                      : 'bg-[#0A0C0B]/70 border-white/20 group-hover:border-white/45'
                  }`}
                >
                  {option.icon}
                </div>

                <div className="overflow-hidden min-w-0">
                  <div
                    className="font-editorial text-2xl sm:text-[1.75rem] leading-tight text-[#FAF7F2] whitespace-nowrap transition-all duration-500 ease-out"
                    style={{
                      opacity: isActive ? 1 : 0,
                      transform: isActive ? 'translateX(0)' : 'translateX(22px)',
                    }}
                  >
                    {option.title}
                  </div>
                  <div
                    className="text-xs sm:text-sm text-[#F5F2EB]/80 whitespace-nowrap truncate transition-all duration-500 ease-out"
                    style={{
                      opacity: isActive ? 1 : 0,
                      transform: isActive ? 'translateX(0)' : 'translateX(22px)',
                    }}
                  >
                    {option.description}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default InteractiveSelector;
