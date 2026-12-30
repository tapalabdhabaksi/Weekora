import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Minus, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { formatOnboardingCurrency, type OnboardingCurrency } from '../../services/onboardingData';

export interface IndianRupeeBudgetStackProps {
  /** Current total trip budget in the active currency (typically INR) */
  totalBudget: number;
  /** Called whenever the user adds/removes notes or clears the wallet */
  onBudgetChange: (nextBudget: number) => void;
  /** Active currency code; INR notes always operate in Indian Rupees */
  currency?: OnboardingCurrency;
  /** Optional subtitle shown in the wallet header */
  subtitle?: string;
  /** Optional compact mode */
  compact?: boolean;
}

type Multiplier = 1 | 2 | 5 | 10;
type NoteDenomination = 50 | 100 | 200 | 500;

interface NoteConfig {
  value: NoteDenomination;
  label: string;
  imageSrc: string;
  bgColor: string;
  objectPosition: string;
  scaleClass: string;
}

const NOTE_CONFIGS: readonly NoteConfig[] = [
  {
    value: 50,
    label: '₹50',
    imageSrc: '/images/inr-50-note.jpg',
    bgColor: '#76C7CA',
    objectPosition: 'object-center',
    scaleClass: 'scale-[1.08]',
  },
  {
    value: 100,
    label: '₹100',
    imageSrc: '/images/inr-100-note.jpg',
    bgColor: '#B8A5D1',
    objectPosition: 'object-center',
    scaleClass: 'scale-[1.08]',
  },
  {
    value: 200,
    label: '₹200',
    imageSrc: '/images/inr-200-note.jpg',
    bgColor: '#E5A85C',
    objectPosition: 'object-center',
    scaleClass: 'scale-[1.08]',
  },
  {
    value: 500,
    label: '₹500',
    imageSrc: '/images/inr-500-note.jpg',
    bgColor: '#D9D5C9',
    objectPosition: 'object-[50%_47%]',
    scaleClass: 'scale-[1.26]',
  },
] as const;

const NOTE_CONFIG_BY_VALUE: Record<NoteDenomination, NoteConfig> = {
  50: NOTE_CONFIGS[0],
  100: NOTE_CONFIGS[1],
  200: NOTE_CONFIGS[2],
  500: NOTE_CONFIGS[3],
};

const FAN_LAYOUTS = [
  { id: 'slot-0', rotate: -13, offsetX: -48, offsetY: 10, zIndex: 11 },
  { id: 'slot-1', rotate: -4, offsetX: -16, offsetY: 2, zIndex: 13 },
  { id: 'slot-2', rotate: 4, offsetX: 16, offsetY: 2, zIndex: 14 },
  { id: 'slot-3', rotate: 13, offsetX: 48, offsetY: 10, zIndex: 12 },
] as const;

interface FlyingNote {
  id: number;
  amount: number;
  denomination: NoteDenomination;
}

type DenominationCounts = Record<NoteDenomination, number>;

function computeGreedyBreakdown(amount: number): {
  counts: DenominationCounts;
  remainder: number;
} {
  let left = Math.max(0, Math.floor(amount));
  const c500 = Math.floor(left / 500);
  left %= 500;
  const c200 = Math.floor(left / 200);
  left %= 200;
  const c100 = Math.floor(left / 100);
  left %= 100;
  const c50 = Math.floor(left / 50);
  left %= 50;

  return {
    counts: { 50: c50, 100: c100, 200: c200, 500: c500 },
    remainder: left,
  };
}

function sumCounts(counts: DenominationCounts): number {
  return (
    counts[50] * 50 +
    counts[100] * 100 +
    counts[200] * 200 +
    counts[500] * 500
  );
}

/**
 * Real Indian ₹50, ₹100, ₹200, and ₹500 banknote photo framed cleanly edge-to-edge.
 */
const CurrencyNoteCard: React.FC<{
  denomination: NoteDenomination;
  mini?: boolean;
}> = ({ denomination, mini = false }) => {
  const cfg = NOTE_CONFIG_BY_VALUE[denomination];
  return (
    <div
      style={{ backgroundColor: cfg.bgColor }}
      className={`relative overflow-hidden select-none ring-1 ring-black/15 shrink-0 ${
        mini
          ? 'w-14 h-7 rounded-[4px] shadow-xs'
          : 'w-[144px] sm:w-[162px] h-[68px] sm:h-[76px] rounded-[6px] shadow-[0_8px_18px_rgba(0,0,0,0.28)]'
      }`}
    >
      <img
        src={cfg.imageSrc}
        alt={`Indian ${cfg.label} Banknote`}
        draggable={false}
        className={`w-full h-full object-cover ${cfg.objectPosition} ${cfg.scaleClass} pointer-events-none`}
      />
      {/* Subtle paper sheen highlight */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(125deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0.08) 100%)',
        }}
      />
    </div>
  );
};

export const IndianRupeeBudgetStack: React.FC<IndianRupeeBudgetStackProps> = ({
  totalBudget,
  onBudgetChange,
  currency = 'INR',
  subtitle = 'Tap a ₹50, ₹100, ₹200, or ₹500 note to slip it into your trip wallet, or zip the bag closed',
  compact = false,
}) => {
  const prefersReduced = useReducedMotion();
  const [multiplier, setMultiplier] = useState<Multiplier>(2);
  const [isZipOpen, setIsZipOpen] = useState(true);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const [flyingNotes, setFlyingNotes] = useState<FlyingNote[]>([]);

  // Track exact denomination counts when user taps notes directly,
  // and stay seamlessly synced if totalBudget is changed externally (e.g. input/preset).
  const initialBreakdown = useMemo(
    () => computeGreedyBreakdown(totalBudget),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [counts, setCounts] = useState<DenominationCounts>(
    initialBreakdown.counts
  );
  const [remainder, setRemainder] = useState<number>(initialBreakdown.remainder);
  const lastTrackedTotalRef = useRef<number>(Math.max(0, Math.floor(totalBudget)));

  useEffect(() => {
    const safeBudget = Math.max(0, Math.floor(totalBudget));
    if (safeBudget !== lastTrackedTotalRef.current) {
      const next = computeGreedyBreakdown(safeBudget);
      setCounts(next.counts);
      setRemainder(next.remainder);
      lastTrackedTotalRef.current = safeBudget;
    }
  }, [totalBudget]);

  const totalNotesCount =
    counts[50] + counts[100] + counts[200] + counts[500];

  // Determine which 4 notes peek out of the fanned wallet pocket:
  // Always shows all 4 denominations (₹50, ₹100, ₹200, ₹500) so the user can tap any note,
  // ordered with active denominations present in the wallet highlighted.
  const fanNotes: NoteDenomination[] = useMemo(() => {
    const present = ([50, 100, 200, 500] as const).filter((d) => counts[d] > 0);
    if (present.length === 0 || present.length === 4) {
      return [50, 100, 200, 500];
    }
    const missing = ([50, 100, 200, 500] as const).filter((d) => counts[d] === 0);
    // Keep all 4 denominations accessible in the fan while placing active notes in the center slots
    const ordered = [...present, ...missing];
    return [ordered[1], ordered[0], ordered[2], ordered[3]] as NoteDenomination[];
  }, [counts]);

  const handleAddDenomination = (
    denomination: NoteDenomination,
    noteCount: number = multiplier
  ) => {
    const delta = denomination * noteCount;
    const nextCounts: DenominationCounts = {
      ...counts,
      [denomination]: counts[denomination] + noteCount,
    };
    const nextTotal = sumCounts(nextCounts) + remainder;
    lastTrackedTotalRef.current = nextTotal;
    setCounts(nextCounts);
    onBudgetChange(nextTotal);
    setIsZipOpen(true);

    if (!prefersReduced) {
      const id = Date.now() + Math.random();
      setFlyingNotes((prev) => [
        ...prev.slice(-4),
        { id, amount: delta, denomination },
      ]);
      window.setTimeout(() => {
        setFlyingNotes((prev) => prev.filter((item) => item.id !== id));
      }, 650);
    }
  };

  const handleRemoveDenomination = (
    denomination: NoteDenomination,
    noteCount: number = multiplier
  ) => {
    if (counts[denomination] > 0) {
      const removable = Math.min(counts[denomination], noteCount);
      const nextCounts: DenominationCounts = {
        ...counts,
        [denomination]: counts[denomination] - removable,
      };
      const nextTotal = sumCounts(nextCounts) + remainder;
      lastTrackedTotalRef.current = nextTotal;
      setCounts(nextCounts);
      onBudgetChange(nextTotal);
      return;
    }

    // Fallback: subtract from total budget and recompute cleanly
    const nextTotal = Math.max(0, Math.round(totalBudget - denomination * noteCount));
    const next = computeGreedyBreakdown(nextTotal);
    lastTrackedTotalRef.current = nextTotal;
    setCounts(next.counts);
    setRemainder(next.remainder);
    onBudgetChange(nextTotal);
  };

  const handleReset = () => {
    lastTrackedTotalRef.current = 0;
    setCounts({ 50: 0, 100: 0, 200: 0, 500: 0 });
    setRemainder(0);
    onBudgetChange(0);
  };

  const walletSubtitleText = useMemo(() => {
    if (totalNotesCount === 0) {
      return isZipOpen
        ? 'Tap any ₹50, ₹100, ₹200, or ₹500 note above to start stacking'
        : 'Tap the brass zipper to open wallet';
    }
    const parts = ([500, 200, 100, 50] as const)
      .filter((d) => counts[d] > 0)
      .map((d) => `${counts[d]}×₹${d}`);
    return `${parts.join(' · ')} ${isZipOpen ? 'ready' : 'tucked inside'}`;
  }, [counts, totalNotesCount, isZipOpen]);

  return (
    <div
      className="rounded-2xl border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-input-bg,#FAFAF8)] p-4 sm:p-5 space-y-4 shadow-xs"
      data-testid="indian-rupee-budget-stack"
    >
      {/* Header row: Title + Multiplier toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--gw-accent,#0F5C5C)]">
            <Sparkles className="h-3.5 w-3.5" />
            INR Cash Wallet
          </div>
          <p className="text-xs text-[var(--gw-muted,#64748B)] mt-0.5">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-full border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-surface,#FFFFFF)] p-0.5"
            role="group"
            aria-label="Note bundle multiplier"
          >
            {([1, 2, 5, 10] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMultiplier(m)}
                aria-pressed={multiplier === m}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  multiplier === m
                    ? 'bg-[var(--gw-accent,#0F5C5C)] text-[var(--gw-accent-ink,#FFFFFF)] shadow-xs'
                    : 'text-[var(--gw-muted,#64748B)] hover:text-[var(--gw-ink,#0F172A)]'
                }`}
              >
                ×{m}
              </button>
            ))}
          </div>

          {totalBudget > 0 && (
            <button
              type="button"
              onClick={handleReset}
              aria-label="Clear wallet budget"
              title="Clear wallet"
              className="inline-flex items-center justify-center h-7 w-7 rounded-full border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-surface,#FFFFFF)] text-[var(--gw-muted,#64748B)] hover:text-rose-600 hover:border-rose-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Zippered Leather Wallet + Clipped Pocket Slot for Real ₹50/₹100/₹200/₹500 Notes */}
      <div className="relative flex flex-col items-center pt-2 pb-2">
        <div
          className={`relative z-10 w-full max-w-[340px] overflow-hidden flex items-end justify-center ${
            compact ? 'h-[104px]' : 'h-[116px] sm:h-[124px]'
          } -mb-6`}
        >
          {/* Subtle inner dark pocket lining visible behind fanned notes */}
          <div
            className={`pointer-events-none absolute inset-x-4 bottom-0 h-5 rounded-t-xl bg-[#07261C] transition-opacity duration-200 ${
              isZipOpen ? 'opacity-90' : 'opacity-0'
            }`}
          />

          <div className="relative flex items-end justify-center w-full pb-2">
            {FAN_LAYOUTS.map((slot, idx) => {
              const denom = fanNotes[idx];
              const delta = denom * multiplier;
              const isHovered = isZipOpen && hoveredSlot === slot.id;
              return (
                <motion.button
                  key={`${slot.id}-${denom}`}
                  type="button"
                  disabled={!isZipOpen}
                  onClick={() => handleAddDenomination(denom)}
                  onMouseEnter={() => setHoveredSlot(slot.id)}
                  onMouseLeave={() => setHoveredSlot(null)}
                  onFocus={() => setHoveredSlot(slot.id)}
                  onBlur={() => setHoveredSlot(null)}
                  aria-label={`Add ₹${denom} note (×${multiplier} = ₹${delta.toLocaleString('en-IN')})`}
                  initial={false}
                  animate={
                    prefersReduced
                      ? {
                          y: isZipOpen ? slot.offsetY : 128,
                          opacity: isZipOpen ? 1 : 0,
                        }
                      : {
                          rotate: isZipOpen ? slot.rotate : 0,
                          x: isZipOpen ? slot.offsetX : 0,
                          y: !isZipOpen
                            ? 128
                            : isHovered
                              ? slot.offsetY - 14
                              : slot.offsetY,
                          scale: !isZipOpen ? 0.9 : isHovered ? 1.06 : 1,
                          opacity: isZipOpen ? 1 : 0,
                        }
                  }
                  whileTap={
                    prefersReduced || !isZipOpen
                      ? undefined
                      : { scale: 0.96, y: 12 }
                  }
                  transition={{
                    type: 'spring',
                    stiffness: 320,
                    damping: 26,
                  }}
                  style={{
                    zIndex: isHovered ? 25 : slot.zIndex,
                    marginLeft: idx === 0 ? 0 : -110,
                  }}
                  className={`relative focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-[6px] ${
                    isZipOpen ? 'cursor-pointer' : 'pointer-events-none'
                  }`}
                >
                  <CurrencyNoteCard denomination={denom} />
                  {/* Hover/focus quick-add pill */}
                  <span
                    className={`pointer-events-none absolute -top-2.5 right-2 rounded-full bg-[#0F5C5C] text-white text-[10px] font-bold px-2 py-0.5 shadow-sm transition-opacity ${
                      isHovered ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    +₹{delta.toLocaleString('en-IN')}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Flying note drop feedback */}
        <div className="pointer-events-none absolute inset-x-0 top-10 flex justify-center z-40">
          <AnimatePresence>
            {flyingNotes.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: -10, scale: 0.85 }}
                animate={{ opacity: 1, y: 42, scale: 1 }}
                exit={{ opacity: 0, y: 64, scale: 0.7 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className="absolute rounded-full bg-[#D4AF37] text-[#113A2E] text-xs font-extrabold px-2.5 py-0.5 shadow-md"
              >
                +₹{item.amount.toLocaleString('en-IN')}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Stitched Forest-Green Leather Zip Wallet (Front Pocket z-20) */}
        <motion.div
          layout={!prefersReduced}
          className="relative z-20 w-full max-w-[340px] rounded-[24px] px-5 pt-4 pb-6 shadow-xl select-none"
          style={{
            background:
              'radial-gradient(120% 100% at 50% 0%, #1C6B52 0%, #124E3B 58%, #0C382A 100%)',
            boxShadow:
              '0 18px 34px -14px rgba(12, 56, 42, 0.55), inset 0 1px 1px rgba(255,255,255,0.22)',
          }}
        >
          {/* Dashed leather perimeter stitching */}
          <div
            className="pointer-events-none absolute inset-[6px] rounded-[19px]"
            style={{
              border: '1.5px dashed rgba(212, 175, 55, 0.28)',
            }}
          />

          {/* Interactive Brass Zipper Track */}
          <button
            type="button"
            onClick={() => setIsZipOpen((v) => !v)}
            aria-label={isZipOpen ? 'Zip wallet closed' : 'Unzip wallet to fan notes'}
            aria-expanded={isZipOpen}
            className="relative flex items-center w-full h-5 cursor-pointer group focus:outline-none"
          >
            {/* Zipper teeth */}
            <div
              className="w-full h-2 rounded-full overflow-hidden"
              style={{
                background:
                  'repeating-linear-gradient(90deg, #C9A24B 0px, #C9A24B 3px, #1B2B24 3px, #1B2B24 6px)',
                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.65)',
              }}
            />
            {/* Sliding brass pull tab */}
            <motion.span
              animate={{ x: isZipOpen ? 252 : 8 }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 280, damping: 24 }
              }
              className="absolute left-0 top-1/2 -translate-y-1/2 flex flex-col items-center"
            >
              <span className="h-3.5 w-3.5 rounded-sm bg-gradient-to-b from-[#F2D583] to-[#A67C2E] border border-[#6E4F16] shadow-sm" />
              <span className="h-3.5 w-2 -mt-0.5 rounded-b-full bg-gradient-to-b from-[#E5C167] to-[#9E7428] border border-[#6E4F16] shadow-sm" />
            </motion.span>
          </button>

          {/* Embossed Gold Foil Budget Total */}
          <div className="mt-5 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E6D5A7]/80">
              Trip Wallet Balance
            </p>
            <p
              className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight font-display"
              style={{
                background:
                  'linear-gradient(180deg, #FFF3C4 0%, #E5C167 52%, #B68932 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.45))',
              }}
            >
              {formatOnboardingCurrency(Math.max(0, totalBudget), currency)}
            </p>
            <p className="mt-1 text-[11px] text-[#E2F2EB]/90">
              {walletSubtitleText}
            </p>
          </div>
        </motion.div>
      </div>

      {/* 4 Denomination Quick-Tap Buttons (₹50, ₹100, ₹200, ₹500) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {NOTE_CONFIGS.map((note) => {
          const addAmount = note.value * multiplier;
          return (
            <motion.button
              key={note.value}
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.96 }}
              onClick={() => handleAddDenomination(note.value)}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-surface,#FFFFFF)] px-2.5 py-2 text-left hover:border-[var(--gw-accent,#0F5C5C)]/60 transition-colors cursor-pointer"
            >
              <CurrencyNoteCard denomination={note.value} mini />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[var(--gw-ink,#0F172A)] truncate">
                  +₹{addAmount.toLocaleString('en-IN')}
                </p>
                <p className="text-[10px] font-medium text-[var(--gw-muted,#64748B)] truncate">
                  {multiplier} {multiplier === 1 ? 'note' : 'notes'}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Collapsible "Inside your wallet" Multi-Denomination Breakdown */}
      <div className="border-t border-[var(--gw-border,#E7E5E0)] pt-3">
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          aria-expanded={showBreakdown}
          className="flex w-full items-center justify-between text-xs font-semibold text-[var(--gw-ink,#0F172A)] hover:text-[var(--gw-accent,#0F5C5C)] transition-colors cursor-pointer"
        >
          <span>
            Inside your wallet ({totalNotesCount}{' '}
            {totalNotesCount === 1 ? 'note' : 'notes'} across ₹50 · ₹100 · ₹200 · ₹500)
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--gw-muted,#64748B)] transition-transform ${
              showBreakdown ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showBreakdown && (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-2.5 divide-y divide-[var(--gw-border,#E7E5E0)] rounded-xl border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-surface,#FFFFFF)]">
                {([...NOTE_CONFIGS].reverse()).map((note) => {
                  const noteCount = counts[note.value];
                  const delta = note.value * multiplier;
                  return (
                    <div
                      key={note.value}
                      className="flex items-center justify-between gap-3 px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CurrencyNoteCard denomination={note.value} mini />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--gw-ink,#0F172A)]">
                            {note.label} Banknote
                          </p>
                          <p className="text-[11px] text-[var(--gw-muted,#64748B)] truncate">
                            Reserve Bank of India • {noteCount}{' '}
                            {noteCount === 1 ? 'note' : 'notes'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[var(--gw-ink,#0F172A)] tabular-nums">
                          ₹{(noteCount * note.value).toLocaleString('en-IN')}
                        </span>
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleRemoveDenomination(note.value)}
                            disabled={totalBudget < note.value && noteCount === 0}
                            aria-label={`Remove ₹${delta}`}
                            className="h-6 w-6 inline-flex items-center justify-center rounded-md border border-[var(--gw-border,#E7E5E0)] text-[var(--gw-muted,#64748B)] hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddDenomination(note.value)}
                            aria-label={`Add ₹${delta}`}
                            className="h-6 w-6 inline-flex items-center justify-center rounded-md border border-[var(--gw-border,#E7E5E0)] text-[var(--gw-muted,#64748B)] hover:text-[var(--gw-accent,#0F5C5C)] cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {remainder > 0 && (
                  <div className="flex items-center justify-between gap-3 px-3 py-2 text-[11px] text-[var(--gw-muted,#64748B)]">
                    <span>Loose change / custom remainder</span>
                    <span className="font-semibold text-[var(--gw-ink,#0F172A)] tabular-nums">
                      ₹{remainder.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
