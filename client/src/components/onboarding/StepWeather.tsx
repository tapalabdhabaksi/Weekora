import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Sun,
  Wind,
} from 'lucide-react';
import {
  getWeatherPreviewForDestination,
  type OnboardingWeatherPreview,
} from '../../services/onboardingData';
import { AlertBanner, Badge, Button, Card } from '../ui';
import { AnimatedCounter, SkeletonCard } from '../ui/motion';

export interface StepWeatherProps {
  destination: string;
  weatherPreview: OnboardingWeatherPreview | null;
  onWeatherLoaded: (preview: OnboardingWeatherPreview) => void;
  onBack: () => void;
  onNext: () => void;
}

function WeatherHeroIcon({
  condition,
  iconCode,
}: {
  condition: string;
  iconCode?: string;
}) {
  const lower = condition.toLowerCase();
  const code = iconCode ?? '';

  if (lower.includes('thunder') || code.startsWith('11')) {
    return <CloudLightning className="h-14 w-14 text-amber-500" />;
  }
  if (
    lower.includes('rain') ||
    lower.includes('drizzle') ||
    code.startsWith('09') ||
    code.startsWith('10')
  ) {
    return <CloudRain className="h-14 w-14 text-sky-600" />;
  }
  if (lower.includes('snow') || code.startsWith('13')) {
    return <CloudSnow className="h-14 w-14 text-cyan-500" />;
  }
  if (lower.includes('partly') || lower.includes('few') || code.startsWith('02')) {
    return <CloudSun className="h-14 w-14 text-amber-500" />;
  }
  if (
    lower.includes('cloud') ||
    lower.includes('mist') ||
    code.startsWith('03') ||
    code.startsWith('04')
  ) {
    return <Cloud className="h-14 w-14 text-slate-500" />;
  }
  return <Sun className="h-14 w-14 text-amber-500" />;
}

export const StepWeather: React.FC<StepWeatherProps> = ({
  destination,
  weatherPreview,
  onWeatherLoaded,
  onBack,
  onNext,
}) => {
  const prefersReduced = useReducedMotion();
  const [loading, setLoading] = useState(
    !weatherPreview ||
      weatherPreview.destination.toLowerCase() !== destination.trim().toLowerCase()
  );

  useEffect(() => {
    const cleanDest = destination.trim() || 'Darjeeling';
    if (
      weatherPreview &&
      weatherPreview.destination.toLowerCase() === cleanDest.toLowerCase()
    ) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void getWeatherPreviewForDestination(cleanDest).then((preview) => {
      if (!cancelled) {
        onWeatherLoaded(preview);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [destination, weatherPreview, onWeatherLoaded]);

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
          <CloudSun className="h-4 w-4" />
          Step 5 of 6 • Weather Outlook
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Weather preview for {destination || 'your destination'}
        </h2>
        <p className="text-sm text-slate-500">
          Here&apos;s what to expect so your group packs smart for the weekend.
        </p>
      </div>

      {loading || !weatherPreview ? (
        <SkeletonCard lines={4} />
      ) : (
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="space-y-4"
        >
          <div className="rounded-2xl border border-[#E7E5E0] bg-gradient-to-br from-[#FAFAF8] via-white to-teal-50/45 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white border border-[#E7E5E0] shadow-xs shrink-0">
                <WeatherHeroIcon
                  condition={weatherPreview.condition}
                  iconCode={weatherPreview.icon}
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
                    {weatherPreview.destination}
                  </span>
                  <Badge variant="accent">Mock Weather Preview (API-ready)</Badge>
                </div>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span className="text-4xl font-bold text-slate-900 font-display">
                    <AnimatedCounter
                      value={weatherPreview.temperature}
                      suffix="°C"
                    />
                  </span>
                  <span className="text-base font-semibold text-slate-700 capitalize">
                    {weatherPreview.condition}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-0.5">
                  {weatherPreview.description}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 shrink-0">
              <div className="rounded-xl border border-[#E7E5E0] bg-white px-4 py-3 text-center">
                <Droplets className="h-4 w-4 text-sky-600 mx-auto mb-1" />
                <p className="text-xs text-slate-500">Humidity</p>
                <p className="text-base font-bold text-slate-900">
                  {weatherPreview.humidity}%
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E5E0] bg-white px-4 py-3 text-center">
                <Wind className="h-4 w-4 text-slate-500 mx-auto mb-1" />
                <p className="text-xs text-slate-500">Wind Speed</p>
                <p className="text-base font-bold text-slate-900">
                  {weatherPreview.windSpeed} km/h
                </p>
              </div>
            </div>
          </div>

          <AlertBanner variant="info">
            Mock Weather Preview (API-ready): Powered by Weekora&apos;s destination weather simulator. You can inspect multi-day forecasts and indoor rainy-day backup plans anytime inside your Trip Weather tab.
          </AlertBanner>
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
          type="button"
          size="lg"
          onClick={onNext}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Next: Review Trip
        </Button>
      </div>
    </Card>
  );
};
