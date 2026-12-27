import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  Compass,
  MapPin,
  Navigation,
} from 'lucide-react';
import { POPULAR_LOCATIONS } from '../../services/onboardingData';
import { AlertBanner, Button, Card, Input } from '../ui';

export interface StepRouteProps {
  startingPlace: string;
  destination: string;
  startDate: string;
  endDate: string;
  onChange: (updates: {
    startingPlace?: string;
    destination?: string;
    startDate?: string;
    endDate?: string;
  }) => void;
  onNext: () => void;
}

export const StepRoute: React.FC<StepRouteProps> = ({
  startingPlace,
  destination,
  startDate,
  endDate,
  onChange,
  onNext,
}) => {
  const prefersReduced = useReducedMotion();
  const [startFocused, setStartFocused] = useState(false);
  const [destFocused, setDestFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startSuggestions = useMemo(() => {
    const q = startingPlace.trim().toLowerCase();
    return POPULAR_LOCATIONS.filter((loc) =>
      q ? loc.toLowerCase().includes(q) : true
    ).slice(0, 6);
  }, [startingPlace]);

  const destSuggestions = useMemo(() => {
    const q = destination.trim().toLowerCase();
    return POPULAR_LOCATIONS.filter((loc) =>
      q ? loc.toLowerCase().includes(q) : true
    ).slice(0, 6);
  }, [destination]);

  const handleSwap = () => {
    onChange({
      startingPlace: destination,
      destination: startingPlace,
    });
    setError(null);
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startingPlace.trim()) {
      setError('Please enter your starting place.');
      return;
    }
    if (!destination.trim()) {
      setError('Please enter your destination.');
      return;
    }
    if (
      startingPlace.trim().toLowerCase() === destination.trim().toLowerCase()
    ) {
      setError('Starting place and destination should be different.');
      return;
    }
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      setError('End date must be on or after the start date.');
      return;
    }
    setError(null);
    onNext();
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
          <Compass className="h-4 w-4" />
          Step 1 of 6 • Route &amp; Dates
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Where do you want to travel?
        </h2>
        <p className="text-sm text-slate-500">
          Pick your starting city and weekend destination. We&apos;ll tailor places, stays, and weather around your route.
        </p>
      </div>

      {error && (
        <AlertBanner variant="danger" onDismiss={() => setError(null)}>
          {error}
        </AlertBanner>
      )}

      <form onSubmit={handleContinue} className="space-y-5">
        {/* Starting Place + Swap + Destination */}
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-start">
          {/* Starting Place */}
          <div className="md:col-span-5 relative">
            <Input
              label="Starting Place"
              value={startingPlace}
              onFocus={() => setStartFocused(true)}
              onBlur={() => setTimeout(() => setStartFocused(false), 150)}
              onChange={(e) => {
                onChange({ startingPlace: e.target.value });
                setError(null);
              }}
              placeholder="e.g., Siliguri, Kolkata, Bengaluru"
              leftIcon={<Navigation className="h-4 w-4" />}
              autoComplete="off"
            />
            {startFocused && startSuggestions.length > 0 && (
              <div className="absolute z-20 mt-1.5 w-full rounded-xl border border-[#E7E5E0] bg-white shadow-lg overflow-hidden py-1">
                {startSuggestions.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onMouseDown={() => {
                      onChange({ startingPlace: loc });
                      setStartFocused(false);
                      setError(null);
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-teal-50/70 hover:text-[#0F5C5C] flex items-center gap-2 cursor-pointer"
                  >
                    <Navigation className="h-3.5 w-3.5 text-slate-400" />
                    <span>{loc}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Swap Button */}
          <div className="md:col-span-1 flex justify-center md:pt-7">
            <motion.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.9, rotate: 180 }}
              transition={{ duration: 0.2 }}
              onClick={handleSwap}
              title="Swap starting place and destination"
              aria-label="Swap starting place and destination"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2DFD7] bg-[#FAFAF8] text-slate-600 hover:border-[#0F5C5C] hover:text-[#0F5C5C] hover:bg-teal-50/50 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </motion.button>
          </div>

          {/* Destination */}
          <div className="md:col-span-5 relative">
            <Input
              label="Destination"
              value={destination}
              onFocus={() => setDestFocused(true)}
              onBlur={() => setTimeout(() => setDestFocused(false), 150)}
              onChange={(e) => {
                onChange({ destination: e.target.value });
                setError(null);
              }}
              placeholder="e.g., Darjeeling, Gangtok, Shillong"
              leftIcon={<MapPin className="h-4 w-4" />}
              autoComplete="off"
            />
            {destFocused && destSuggestions.length > 0 && (
              <div className="absolute z-20 mt-1.5 w-full rounded-xl border border-[#E7E5E0] bg-white shadow-lg overflow-hidden py-1">
                {destSuggestions.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onMouseDown={() => {
                      onChange({ destination: loc });
                      setDestFocused(false);
                      setError(null);
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-teal-50/70 hover:text-[#0F5C5C] flex items-center gap-2 cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#0F5C5C]" />
                    <span>{loc}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Destination Chips */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500">
            Popular weekend picks:
          </p>
          <div className="flex flex-wrap gap-2">
            {['Darjeeling', 'Gangtok', 'Kalimpong', 'Shillong', 'Coorg', 'Goa', 'Manali', 'Jaipur'].map(
              (city) => {
                const active =
                  destination.trim().toLowerCase() === city.toLowerCase();
                return (
                  <motion.button
                    key={city}
                    type="button"
                    whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                    onClick={() => {
                      onChange({ destination: city });
                      setError(null);
                    }}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0F5C5C] bg-[#0F5C5C] text-white'
                        : 'border-[#E2DFD7] bg-[#FAFAF8] text-slate-700 hover:bg-teal-50/60'
                    }`}
                  >
                    {city}
                  </motion.button>
                );
              }
            )}
          </div>
        </div>

        {/* Optional Weekend Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
          <Input
            label="Weekend Start Date (optional)"
            type="date"
            value={startDate}
            onChange={(e) => {
              onChange({ startDate: e.target.value });
              setError(null);
            }}
            leftIcon={<Calendar className="h-4 w-4" />}
          />
          <Input
            label="Weekend End Date (optional)"
            type="date"
            value={endDate}
            onChange={(e) => {
              onChange({ endDate: e.target.value });
              setError(null);
            }}
            leftIcon={<Calendar className="h-4 w-4" />}
          />
        </div>

        <div className="flex justify-end pt-2 border-t border-[#E7E5E0]">
          <Button
            type="submit"
            size="lg"
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Next: Budget
          </Button>
        </div>
      </form>
    </Card>
  );
};
