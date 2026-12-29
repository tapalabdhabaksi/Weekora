import React, { useMemo, useState } from 'react';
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

const NOTE_VALUE = 500;
const NOTE_IMAGE_SRC = '/images/inr-500-note.jpg';

const FAN_SLOTS = [
  { id: 'left', rotate: -9, offsetX: -30, offsetY: 6, zIndex: 11 },
  { id: 'center', rotate: 0, offsetX: 0, offsetY: 0, zIndex: 13 },
  { id: 'right', rotate: 9, offsetX: 30, offsetY: 6, zIndex: 12 },
] as const;

const QUICK_BUNDLES: readonly { count: Multiplier; label: string; amount: number }[] = [
  { count: 1, label: '1 note', amount: 500 },
  { count: 2, label: '2 notes', amount: 1000 },
  { count: 5, label: '5 notes', amount: 2500 },
  { count: 10, label: '10 notes', amount: 5000 },
];

interface FlyingNote {
  id: number;
  amount: number;
}

/**
 * Real Indian ₹500 banknote photo framed cleanly edge-to-edge
 * with white photo margins cropped via scale + overflow-hidden.
 */
const FiveHundredNoteCard: React.FC<{
  mini?: boolean;
}> = ({ mini = false }) => {
  return (
    <div
      className={`relative overflow-hidden select-none bg-[#D9D5C9] ring-1 ring-black/15 ${
        mini
          ? 'w-14 h-7 rounded-[4px] shadow-xs'
          : 'w-[164px] sm:w-[184px] h-[76px] sm:h-[86px] rounded-[6px] shadow-[0_8px_18px_rgba(0,0,0,0.28)]'
      }`}
    >
      <img
        src={NOTE_IMAGE_SRC}
        alt="Indian ₹500 Banknote"
        draggable={false}
        className="w-full h-full object-cover object-[50%_47%] scale-[1.26] pointer-events-none"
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
  subtitle = 'Tap a ₹500 note to slip it into your trip wallet, or zip the bag closed',
  compact = false,
}) => {
  const prefersReduced = useReducedMotion();
  const [multiplier, setMultiplier] = useState<Multiplier>(2);
  const [isZipOpen, setIsZipOpen] = useState(true);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const [flyingNotes, setFlyingNotes] = useState<FlyingNote[]>([]);

  const noteSummary = useMemo(() => {
    const safeBudget = Math.max(0, Math.floor(totalBudget));
    const count500 = Math.floor(safeBudget / NOTE_VALUE);
    const remainder = safeBudget % NOTE_VALUE;
    return { count500, remainder };
  }, [totalBudget]);

  const handleAddAmount = (delta: number) => {
    onBudgetChange(Math.max(0, Math.round(totalBudget + delta)));
    setIsZipOpen(true);

    if (!prefersReduced) {
      const id = Date.now() + Math.random();
      setFlyingNotes((prev) => [...prev.slice(-4), { id, amount: delta }]);
      window.setTimeout(() => {
        setFlyingNotes((prev) => prev.filter((item) => item.id !== id));
      }, 650);
    }
  };

  const handleRemoveAmount = (delta: number) => {
    onBudgetChange(Math.max(0, Math.round(totalBudget - delta)));
  };

  const handleReset = () => {
    onBudgetChange(0);
  };

  const activeAddAmount = NOTE_VALUE * multiplier;

  return (
    <div
      className="rounded-2xl border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-surface,#FAFAF8)] p-4 sm:p-5 space-y-4 shadow-xs"
      data-testid="indian-rupee-budget-stack"
    >
      {/* Header row: Title + Multiplier toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
            <Sparkles className="h-3.5 w-3.5" />
            INR Cash Wallet
          </div>
          <p className="text-xs text-[var(--gw-text-muted,#64748B)] mt-0.5">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-full border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-surface-elevated,#FFFFFF)] p-0.5"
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
                    ? 'bg-[#0F5C5C] text-white shadow-xs'
                    : 'text-[var(--gw-text-muted,#64748B)] hover:text-[var(--gw-text,#0F172A)]'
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
              className="inline-flex items-center justify-center h-7 w-7 rounded-full border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-surface-elevated,#FFFFFF)] text-[var(--gw-text-muted,#64748B)] hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Zippered Leather Wallet + Clipped Pocket Slot for Real ₹500 Notes */}
      <div className="relative flex flex-col items-center pt-2 pb-2">
        {/*
          Pocket slot clip region (z-10, overflow-hidden):
          Sits directly above the leather wallet's front pocket (z-20).
          When isZipOpen is false, notes translate deeply down (y: 128) behind
          the front leather pocket and get clipped cleanly at the zipper line.
        */}
        <div
          className={`relative z-10 w-full max-w-[320px] overflow-hidden flex items-end justify-center ${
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
            {FAN_SLOTS.map((slot, idx) => {
              const isHovered = isZipOpen && hoveredSlot === slot.id;
              return (
                <motion.button
                  key={slot.id}
                  type="button"
                  disabled={!isZipOpen}
                  onClick={() => handleAddAmount(activeAddAmount)}
                  onMouseEnter={() => setHoveredSlot(slot.id)}
                  onMouseLeave={() => setHoveredSlot(null)}
                  onFocus={() => setHoveredSlot(slot.id)}
                  onBlur={() => setHoveredSlot(null)}
                  aria-label={`Add ₹500 note (×${multiplier} = ₹${activeAddAmount.toLocaleString('en-IN')})`}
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
                          y: !isZipOpen ? 128 : isHovered ? slot.offsetY - 14 : slot.offsetY,
                          scale: !isZipOpen ? 0.9 : isHovered ? 1.05 : 1,
                          opacity: isZipOpen ? 1 : 0,
                        }
                  }
                  whileTap={prefersReduced || !isZipOpen ? undefined : { scale: 0.96, y: 12 }}
                  transition={{
                    type: 'spring',
                    stiffness: 320,
                    damping: 26,
                  }}
                  style={{
                    zIndex: isHovered ? 25 : slot.zIndex,
                    marginLeft: idx === 0 ? 0 : -118,
                  }}
                  className={`relative focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-[6px] ${
                    isZipOpen ? 'cursor-pointer' : 'pointer-events-none'
                  }`}
                >
                  <FiveHundredNoteCard />
                  {/* Hover/focus quick-add pill */}
                  <span
                    className={`pointer-events-none absolute -top-2.5 right-2 rounded-full bg-[#0F5C5C] text-white text-[10px] font-bold px-2 py-0.5 shadow-sm transition-opacity ${
                      isHovered ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    +₹{activeAddAmount.toLocaleString('en-IN')}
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
          className="relative z-20 w-full max-w-[320px] rounded-[24px] px-5 pt-4 pb-6 shadow-xl select-none"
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
              animate={{ x: isZipOpen ? 232 : 8 }}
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
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E6D5A7]/75">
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
            <p className="mt-1 text-[11px] text-[#CDE4DA]/80">
              {noteSummary.count500 > 0
                ? `${noteSummary.count500} × ₹500 ${noteSummary.count500 === 1 ? 'note' : 'notes'} ${isZipOpen ? 'ready' : 'tucked safely inside'}`
                : isZipOpen
                  ? 'Tap any ₹500 note above to start stacking'
                  : 'Tap the brass zipper to open wallet'}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Quick-Tap ₹500 Bundle Action Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {QUICK_BUNDLES.map((bundle) => (
          <button
            key={bundle.count}
            type="button"
            onClick={() => handleAddAmount(bundle.amount)}
            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-surface-elevated,#FFFFFF)] px-2.5 py-2 text-left hover:border-[#0F5C5C]/45 hover:bg-teal-50/30 transition-colors cursor-pointer"
          >
            <FiveHundredNoteCard mini />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[var(--gw-text,#0F172A)] truncate">
                +₹{bundle.amount.toLocaleString('en-IN')}
              </p>
              <p className="text-[10px] text-[var(--gw-text-muted,#64748B)] truncate">
                {bundle.label}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Collapsible "Inside your wallet" ₹500 Stack Breakdown */}
      <div className="border-t border-[var(--gw-border,#E7E5E0)] pt-3">
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          aria-expanded={showBreakdown}
          className="flex w-full items-center justify-between text-xs font-semibold text-[var(--gw-text,#0F172A)] cursor-pointer"
        >
          <span>
            Inside your wallet ({noteSummary.count500} × ₹500{' '}
            {noteSummary.count500 === 1 ? 'note' : 'notes'})
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--gw-text-muted,#64748B)] transition-transform ${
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
              <div className="mt-2.5 divide-y divide-[var(--gw-border,#E7E5E0)] rounded-xl border border-[var(--gw-border,#E7E5E0)] bg-[var(--gw-surface-elevated,#FFFFFF)]">
                <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FiveHundredNoteCard mini />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--gw-text,#0F172A)]">
                        ₹500 Banknote
                      </p>
                      <p className="text-[11px] text-[var(--gw-text-muted,#64748B)] truncate">
                        Reserve Bank of India • {noteSummary.count500}{' '}
                        {noteSummary.count500 === 1 ? 'note' : 'notes'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--gw-text,#0F172A)] tabular-nums">
                      ₹{(noteSummary.count500 * NOTE_VALUE).toLocaleString('en-IN')}
                    </span>
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleRemoveAmount(activeAddAmount)}
                        disabled={totalBudget < NOTE_VALUE}
                        aria-label={`Remove ₹${activeAddAmount}`}
                        className="h-6 w-6 inline-flex items-center justify-center rounded-md border border-[var(--gw-border,#E7E5E0)] text-[var(--gw-text-muted,#64748B)] hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddAmount(activeAddAmount)}
                        aria-label={`Add ₹${activeAddAmount}`}
                        className="h-6 w-6 inline-flex items-center justify-center rounded-md border border-[var(--gw-border,#E7E5E0)] text-[var(--gw-text-muted,#64748B)] hover:text-[#0F5C5C] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {noteSummary.remainder > 0 && (
                  <div className="flex items-center justify-between gap-3 px-3 py-2 text-[11px] text-[var(--gw-text-muted,#64748B)]">
                    <span>Loose change / custom remainder</span>
                    <span className="font-semibold text-[var(--gw-text,#0F172A)] tabular-nums">
                      ₹{noteSummary.remainder.toLocaleString('en-IN')}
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
