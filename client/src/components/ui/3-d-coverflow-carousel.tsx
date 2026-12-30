import React, { useCallback, useEffect, useRef, useState } from 'react';

/* -------------------------------------------------------------------------- */
/* Inline SVG Icons                                                           */
/* -------------------------------------------------------------------------- */

const ChevronLeftIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const ChevronRightIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const ArrowRightIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Types & Default Culinary Showcase Items                                    */
/* -------------------------------------------------------------------------- */

export interface CarouselItem {
  id?: string | number;
  tag: string;
  titleLine1: string;
  titleLine2: string;
  desc: string;
  img: string;
  ctaText?: string;
}

export interface CoverFlowCarouselProps {
  items?: CarouselItem[];
  sectionLabel?: string;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  onCtaClick?: (item: CarouselItem, index: number) => void;
  className?: string;
}

export const defaultDishes: CarouselItem[] = [
  {
    id: 'default-dish-1',
    tag: '#ChefSpecial',
    titleLine1: 'Himalayan Steamed Momos',
    titleLine2: '– Artisan Dumplings',
    desc: 'Hand-folded delicate dumplings served piping hot with fire-roasted tomato and timur chili chutney.',
    img: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=900&q=80',
    ctaText: 'Explore Dish',
  },
  {
    id: 'default-dish-2',
    tag: '#LocalFavorite',
    titleLine1: 'Traditional Thukpa Bowl',
    titleLine2: '– Slow-Simmered Broth',
    desc: 'Aromatic mountain noodle soup layered with hand-pulled noodles, crisp greens, and warming spices.',
    img: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
    ctaText: 'Explore Dish',
  },
  {
    id: 'default-dish-3',
    tag: '#HeritageBakery',
    titleLine1: 'Colonial Bakery Platter',
    titleLine2: '– First-Flush Tea Pairing',
    desc: 'Flaky wood-fired pastries and artisanal cakes paired with freshly brewed estate Darjeeling tea.',
    img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
    ctaText: 'Explore Dish',
  },
  {
    id: 'default-dish-4',
    tag: '#RegionalThali',
    titleLine1: 'Sikkimese Feast Thali',
    titleLine2: '– Authentic Mountain Flavors',
    desc: 'A curated tasting platter featuring slow-cooked local curries, fermented greens, and fragrant rice.',
    img: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
    ctaText: 'Explore Dish',
  },
  {
    id: 'default-dish-5',
    tag: '#StreetClassic',
    titleLine1: 'Chargrilled Skewers',
    titleLine2: '– Evening Market Grill',
    desc: 'Smoky spice-rubbed skewers seared over glowing charcoal and finished with citrus and fresh herbs.',
    img: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
    ctaText: 'Explore Dish',
  },
];

/* -------------------------------------------------------------------------- */
/* Container-Responsive 3D CoverFlow Carousel Component                       */
/* -------------------------------------------------------------------------- */

export const CoverFlowCarousel: React.FC<CoverFlowCarouselProps> = ({
  items = defaultDishes,
  sectionLabel = 'SIGNATURE CULINARY HIGHLIGHTS',
  autoPlay = true,
  autoPlayInterval = 4500,
  onCtaClick,
  className = '',
}) => {
  const safeItems = items.length > 0 ? items : defaultDishes;
  const containerRef = useRef<HTMLElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(760);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const pointerStartX = useRef<number | null>(null);
  const swipedRef = useRef<boolean>(false);

  // Measure outer section width via ResizeObserver so card sizes & fan offsets never clip
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setContainerWidth(Math.round(w));
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = entry.contentRect.width;
          if (w > 0) setContainerWidth(Math.round(w));
        }
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Safely reset index when switching destination stops / item counts
  useEffect(() => {
    setCurrentIndex(0);
  }, [safeItems.length]);

  const clampedIndex = Math.min(currentIndex, Math.max(0, safeItems.length - 1));
  const activeItem = safeItems[clampedIndex] ?? safeItems[0];

  const goToSlide = useCallback(
    (index: number) => {
      if (safeItems.length === 0) return;
      setCurrentIndex(((index % safeItems.length) + safeItems.length) % safeItems.length);
    },
    [safeItems.length]
  );

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % safeItems.length);
  }, [safeItems.length]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + safeItems.length) % safeItems.length);
  }, [safeItems.length]);

  // Autoplay paused on hover
  useEffect(() => {
    if (!autoPlay || isPaused || safeItems.length <= 1) return;
    const timer = window.setInterval(handleNext, autoPlayInterval);
    return () => window.clearInterval(timer);
  }, [autoPlay, isPaused, autoPlayInterval, handleNext, safeItems.length]);

  // Keyboard ArrowLeft / ArrowRight navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev]);

  // Non-capturing pointer swipe handlers (allows normal child onClick when |diff| <= 45)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerStartX.current = e.clientX;
    swipedRef.current = false;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const diff = pointerStartX.current - e.clientX;
    pointerStartX.current = null;
    if (Math.abs(diff) > 45) {
      swipedRef.current = true;
      if (diff > 0) handleNext();
      else handlePrev();
    }
  };

  // Dynamic container-proportional sizing
  const cardWidth = Math.min(275, Math.max(210, Math.round(containerWidth * 0.38)));
  const cardHeight = Math.round(cardWidth * 1.32);
  const stageHeight = cardHeight + 24;

  const getCardPosition = (index: number) => {
    const total = safeItems.length;
    let offset = index - clampedIndex;
    if (offset > total / 2) offset -= total;
    if (offset < -total / 2) offset += total;

    const absOffset = Math.abs(offset);
    const isCenter = absOffset === 0;
    const isVisible =
      absOffset === 0 ||
      absOffset === 1 ||
      (absOffset === 2 && containerWidth >= 560);

    let transform: string;
    let opacity: number;
    let zIndex: number;

    if (absOffset === 0) {
      transform = 'perspective(1400px) translateX(0px) scale(1) rotateY(0deg)';
      opacity = 1;
      zIndex = 30;
    } else if (absOffset === 1) {
      const sign = offset > 0 ? 1 : -1;
      const shiftX = Math.round(cardWidth * 0.72) * sign;
      transform = `perspective(1400px) translateX(${shiftX}px) scale(0.84) rotateY(${-sign * 22}deg)`;
      opacity = 0.74;
      zIndex = 20;
    } else if (absOffset === 2) {
      const sign = offset > 0 ? 1 : -1;
      const shiftX = Math.round(cardWidth * 1.24) * sign;
      transform = `perspective(1400px) translateX(${shiftX}px) scale(0.68) rotateY(${-sign * 34}deg)`;
      opacity = containerWidth < 560 ? 0 : 0.42;
      zIndex = 10;
    } else {
      const sign = offset > 0 ? 1 : -1;
      const shiftX = Math.round(cardWidth * 1.65) * sign;
      transform = `perspective(1400px) translateX(${shiftX}px) scale(0.55) rotateY(${-sign * 42}deg)`;
      opacity = 0;
      zIndex = 0;
    }

    return { isCenter, isVisible, transform, opacity, zIndex };
  };

  return (
    <section
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-[#0e0c0a] text-white select-none py-7 px-3 sm:px-6 ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label={sectionLabel}
    >
      {/* Ambient Blurred Background */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center scale-110 blur-2xl opacity-35 transition-all duration-700"
        style={{ backgroundImage: `url(${activeItem.img})` }}
        aria-hidden="true"
      />

      {/* Dark Vignette Overlay */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(14,12,10,0.28) 0%, rgba(14,12,10,0.88) 74%, rgba(10,9,8,0.97) 100%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* Top Eyebrow */}
        <div className="flex flex-col items-center text-center mb-4">
          <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c5a880]">
            {sectionLabel}
          </span>
          <div className="mt-2 h-[1.5px] w-12 bg-gradient-to-r from-transparent via-[#c5a880] to-transparent" />
        </div>

        {/* 3D Stage */}
        <div
          className="relative w-full flex items-center justify-center"
          style={{ height: `${stageHeight}px` }}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
        >
          {/* Prev Glass Arrow */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            aria-label="Previous dish"
            style={{ left: '12px', top: '50%', transform: 'translateY(-50%)', zIndex: 50 }}
            className="absolute flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-[#c5a880] backdrop-blur-md shadow-lg transition-all duration-200 hover:scale-110 hover:border-[#c5a880]/70 hover:bg-black/75 active:scale-95 cursor-pointer"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </button>

          {/* 5-Card Fan (perspective per card guarantees crisp zIndex hit-testing) */}
          <div className="relative w-full h-full flex items-center justify-center">
            {safeItems.map((item, idx) => {
              const { isCenter, isVisible, transform, opacity, zIndex } = getCardPosition(idx);
              const ctaLabel = item.ctaText || 'Select Restaurant';
              const isSelectedCta =
                ctaLabel.includes('✓') || ctaLabel.toLowerCase().includes('selected');

              return (
                <div
                  key={item.id ?? `${item.titleLine1}-${idx}`}
                  role={isVisible && !isCenter ? 'button' : undefined}
                  tabIndex={isVisible && !isCenter ? 0 : -1}
                  aria-label={
                    isVisible && !isCenter ? `Focus ${item.titleLine1}` : undefined
                  }
                  onClick={(e) => {
                    if (swipedRef.current) {
                      swipedRef.current = false;
                      return;
                    }
                    if (!isCenter && isVisible) {
                      e.stopPropagation();
                      goToSlide(idx);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (!isCenter && isVisible && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      goToSlide(idx);
                    }
                  }}
                  style={{
                    width: `${cardWidth}px`,
                    height: `${cardHeight}px`,
                    transform,
                    opacity,
                    zIndex,
                    pointerEvents: isVisible ? 'auto' : 'none',
                    cursor: isCenter ? 'default' : 'pointer',
                    transition:
                      'transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms ease, filter 250ms ease, border-color 250ms ease',
                  }}
                  className={`absolute rounded-2xl overflow-hidden border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c5a880] ${
                    isCenter
                      ? 'border-[#c5a880]/75 shadow-[0_24px_56px_rgba(0,0,0,0.75)]'
                      : 'border-white/15 shadow-[0_14px_32px_rgba(0,0,0,0.55)] hover:brightness-110 hover:border-[#c5a880]/60'
                  }`}
                >
                  {/* Full-bleed Food / Restaurant Image */}
                  <img
                    src={item.img}
                    alt={item.titleLine1}
                    loading="lazy"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />

                  {/* Bottom Dark Gradient Vignette (stronger on center, light on sides) */}
                  <div
                    className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                    style={{
                      opacity: isCenter ? 1 : 0.35,
                      background:
                        'linear-gradient(to top, rgba(10,9,8,0.95) 0%, rgba(10,9,8,0.72) 42%, rgba(10,9,8,0.18) 72%, rgba(10,9,8,0.08) 100%)',
                    }}
                  />

                  {/* Top-Right #tag Pill (center card only) */}
                  <span
                    style={{
                      opacity: isCenter ? 1 : 0,
                      transition: 'opacity 350ms ease',
                    }}
                    className="pointer-events-none absolute top-3 right-3 rounded-full border border-[#c5a880]/55 bg-black/60 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#c5a880]"
                  >
                    {item.tag}
                  </span>

                  {/* Center-Only Text Overlay & Interactive CTA */}
                  <div
                    style={{
                      opacity: isCenter ? 1 : 0,
                      transform: isCenter ? 'translateY(0px)' : 'translateY(14px)',
                      pointerEvents: isCenter ? 'auto' : 'none',
                      transition:
                        'opacity 400ms ease, transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="absolute inset-x-0 bottom-0 p-4 flex flex-col items-start text-left"
                  >
                    <h4 className="text-sm sm:text-[15px] font-extrabold uppercase tracking-wide text-white leading-tight line-clamp-1 font-display">
                      {item.titleLine1}
                    </h4>
                    <p className="text-[11px] font-medium text-[#c5a880] leading-snug line-clamp-1 mt-0.5">
                      {item.titleLine2}
                    </p>

                    <div className="my-2 h-[1.5px] w-10 bg-[#c5a880]/80 rounded-full" />

                    <p className="text-[11px] text-stone-200/90 leading-relaxed line-clamp-2 min-h-[30px]">
                      {item.desc}
                    </p>

                    <button
                      type="button"
                      tabIndex={isCenter ? 0 : -1}
                      onClick={(e) => {
                        e.stopPropagation();
                        onCtaClick?.(item, idx);
                      }}
                      className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tracking-wide transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                        isSelectedCta
                          ? 'border-[#c5a880] bg-[#c5a880] text-[#0e0c0a] shadow-sm'
                          : 'border-[#c5a880]/85 bg-[#c5a880]/15 text-[#f5e7d0] hover:bg-[#c5a880] hover:text-[#0e0c0a]'
                      }`}
                    >
                      <span>{ctaLabel}</span>
                      {!isSelectedCta && <ArrowRightIcon className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Next Glass Arrow */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            aria-label="Next dish"
            style={{ right: '12px', top: '50%', transform: 'translateY(-50%)', zIndex: 50 }}
            className="absolute flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-[#c5a880] backdrop-blur-md shadow-lg transition-all duration-200 hover:scale-110 hover:border-[#c5a880]/70 hover:bg-black/75 active:scale-95 cursor-pointer"
          >
            <ChevronRightIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Animated Gold Pagination Dots + Subtle Hover Pause Indicator */}
        <div className="mt-4 flex flex-col items-center gap-1.5">
          <div className="flex items-center justify-center gap-2">
            {safeItems.map((item, idx) => {
              const active = idx === clampedIndex;
              return (
                <button
                  key={item.id ?? idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={`View slide ${idx + 1}: ${item.titleLine1}`}
                  style={{ width: active ? '28px' : '8px' }}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    active ? 'bg-[#c5a880]' : 'bg-white/25 hover:bg-white/50'
                  }`}
                />
              );
            })}
          </div>
          {autoPlay && safeItems.length > 1 && (
            <span className="text-[10px] tracking-wider uppercase text-stone-400/80">
              {isPaused ? 'Paused on hover' : 'Auto-playing · Click any side card or swipe'}
            </span>
          )}
        </div>
      </div>
    </section>
  );
};

export default CoverFlowCarousel;
