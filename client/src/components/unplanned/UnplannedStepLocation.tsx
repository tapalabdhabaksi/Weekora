import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { POPULAR_LOCATIONS } from '../../services/onboardingData';
import {
  INDIAN_CITIES,
  mapCoordinatesToMockLocation,
} from '../../services/unplannedData';
import { AlertBanner, Badge, Button, Card, Input } from '../ui';

export interface UnplannedStepLocationProps {
  startingLocation: string;
  locationSource: 'geolocation' | 'manual' | null;
  detectedCoords?: { lat: number; lng: number };
  onChange: (patch: {
    startingLocation: string;
    locationSource: 'geolocation' | 'manual' | null;
    detectedCoords?: { lat: number; lng: number };
  }) => void;
  onBack: () => void;
  onNext: () => void;
}

export const UnplannedStepLocation: React.FC<UnplannedStepLocationProps> = ({
  startingLocation,
  locationSource,
  detectedCoords,
  onChange,
  onBack,
  onNext,
}) => {
  const prefersReduced = useReducedMotion();
  const [detecting, setDetecting] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState(startingLocation);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [editingManual, setEditingManual] = useState(!startingLocation);
  const [error, setError] = useState<string | null>(null);

  const allSuggestions = useMemo(() => {
    const combined = [
      ...INDIAN_CITIES.map((c) => c.label),
      ...POPULAR_LOCATIONS,
    ];
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const loc of combined) {
      const key = loc.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(loc);
      }
    }
    return unique;
  }, []);

  const filteredSuggestions = useMemo(() => {
    const q = manualInput.trim().toLowerCase();
    return allSuggestions
      .filter((loc) => (q ? loc.toLowerCase().includes(q) : true))
      .slice(0, 7);
  }, [allSuggestions, manualInput]);

  const handleAllowLocation = () => {
    setError(null);
    setGeoMessage(null);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage(
        'Location detection is not supported by this browser. No worries — you can enter your starting city manually below.'
      );
      setEditingManual(true);
      return;
    }

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const mapped = mapCoordinatesToMockLocation(latitude, longitude);
        setManualInput(mapped.label);
        setEditingManual(false);
        setDetecting(false);
        onChange({
          startingLocation: mapped.label,
          locationSource: 'geolocation',
          detectedCoords: { lat: latitude, lng: longitude },
        });
      },
      (geoErr) => {
        setDetecting(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setGeoMessage(
            'Location permission was declined. You can retry anytime or enter your starting city manually below.'
          );
        } else {
          setGeoMessage(
            'Could not determine your current location right now. Try again or enter your starting city manually below.'
          );
        }
        setEditingManual(true);
      },
      { timeout: 8000, maximumAge: 60000 }
    );
  };

  const handleSelectManual = (loc: string) => {
    setManualInput(loc);
    setDropdownOpen(false);
    setEditingManual(false);
    setError(null);
    onChange({
      startingLocation: loc,
      locationSource: 'manual',
      detectedCoords: undefined,
    });
  };

  const handleManualInputChange = (val: string) => {
    setManualInput(val);
    setError(null);
    onChange({
      startingLocation: val,
      locationSource: val.trim() ? 'manual' : null,
      detectedCoords: undefined,
    });
  };

  const handleClear = () => {
    setManualInput('');
    setEditingManual(true);
    setGeoMessage(null);
    setError(null);
    onChange({
      startingLocation: '',
      locationSource: null,
      detectedCoords: undefined,
    });
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startingLocation.trim()) {
      setError('Please detect or enter your starting location to discover nearby destinations.');
      return;
    }
    setError(null);
    onNext();
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
          <Navigation className="h-4 w-4" />
          Step 5 • Starting Point
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Where Does Your Journey Begin?
        </h2>
        <p className="text-sm text-slate-500">
          Discover amazing places you can explore from where you are.
        </p>
      </div>

      {error && (
        <AlertBanner variant="danger" onDismiss={() => setError(null)}>
          {error}
        </AlertBanner>
      )}

      {geoMessage && (
        <AlertBanner variant="warning" onDismiss={() => setGeoMessage(null)}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{geoMessage}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleAllowLocation}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Retry location permission
            </Button>
          </div>
        </AlertBanner>
      )}

      <form onSubmit={handleContinue} className="space-y-5">
        {/* Two Side-by-Side Location Options */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Option A — Use My Current Location */}
          <div className="rounded-2xl border border-[#E7E5E0] bg-[#FAFAF8] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="primary">Option A</Badge>
                {locationSource === 'geolocation' && startingLocation && (
                  <Badge variant="success">Detected</Badge>
                )}
              </div>
              <h3 className="text-base font-semibold text-slate-900 font-display">
                Use My Current Location
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Automatically detect your nearest city using your browser&apos;s geolocation to calculate travel distances.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="primary"
                loading={detecting}
                onClick={handleAllowLocation}
                leftIcon={<LocateFixed className="h-4 w-4" />}
              >
                Allow Location Access
              </Button>
              {geoMessage && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleAllowLocation}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Retry
                </Button>
              )}
            </div>
          </div>

          {/* Option B — Enter Location Manually */}
          <div className="rounded-2xl border border-[#E7E5E0] bg-[#FAFAF8] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="accent">Option B</Badge>
                {locationSource === 'manual' && startingLocation && (
                  <Badge variant="info">Manual</Badge>
                )}
              </div>
              <h3 className="text-base font-semibold text-slate-900 font-display">
                Enter Location Manually
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Type any city, town, village, or starting hub and pick from suggestions or enter your own.
              </p>
            </div>

            <div className="relative">
              <Input
                value={manualInput}
                onFocus={() => {
                  setDropdownOpen(true);
                  setEditingManual(true);
                }}
                onBlur={() => setTimeout(() => setDropdownOpen(false), 160)}
                onChange={(e) => handleManualInputChange(e.target.value)}
                placeholder="City, town, or starting point (e.g., Siliguri, Kolkata)"
                leftIcon={<MapPin className="h-4 w-4" />}
                autoComplete="off"
              />
              {dropdownOpen && filteredSuggestions.length > 0 && (
                <div className="absolute z-20 mt-1.5 w-full rounded-xl border border-[#E7E5E0] bg-white shadow-lg overflow-hidden py-1">
                  {filteredSuggestions.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onMouseDown={() => handleSelectManual(loc)}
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
        </div>

        {/* Confirmed Location Summary Card */}
        {startingLocation.trim() && (
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-emerald-200 bg-emerald-50/45 p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Starting from: {startingLocation}
                  </p>
                  <Badge variant="success">
                    {locationSource === 'geolocation'
                      ? 'Auto-detected'
                      : 'Confirmed'}
                  </Badge>
                </div>
                {detectedCoords && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Mapped from browser coordinates ({detectedCoords.lat.toFixed(3)},{' '}
                    {detectedCoords.lng.toFixed(3)})
                  </p>
                )}
                <p className="mt-1 text-xs text-emerald-800 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  Location stays in your browser — never sent to any server.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!editingManual && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingManual(true)}
                  leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                >
                  Edit
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                leftIcon={<X className="h-3.5 w-3.5" />}
              >
                Clear
              </Button>
            </div>
          </motion.div>
        )}

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E7E5E0]">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Back
          </Button>
          <Button
            type="submit"
            size="lg"
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Discover Destinations
          </Button>
        </div>
      </form>
    </Card>
  );
};
