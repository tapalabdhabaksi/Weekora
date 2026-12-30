import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Cloud,
  CloudFog,
  CloudRain,
  CloudSun,
  Droplets,
  MapPin,
  Sun,
  Umbrella,
  Wind,
} from 'lucide-react';
import type { ItineraryStop } from '../../services/unplannedData';
import {
  buildDemoWeather,
  type DemoWeatherBundle,
} from '../../services/mockDiscoveryData';
import { getUpcomingWeekendDates } from '../../services/onboardingData';
import { AlertBanner, Badge, Button, Card } from '../ui';
import { SkeletonCard } from '../ui/motion';

export interface UnplannedStepWeatherProps {
  stops: ItineraryStop[];
  nextLabel?: string;
  submitting?: boolean;
  onBack: () => void;
  onNext: () => void;
}

function getWeatherIcon(condition: string, className = 'h-5 w-5'): React.ReactNode {
  const lower = condition.toLowerCase();
  if (lower.includes('rain') || lower.includes('shower') || lower.includes('drizzle')) {
    return <CloudRain className={`${className} text-sky-600`} />;
  }
  if (lower.includes('mist') || lower.includes('fog')) {
    return <CloudFog className={`${className} text-slate-500`} />;
  }
  if (lower.includes('partly') || lower.includes('breeze')) {
    return <CloudSun className={`${className} text-amber-500`} />;
  }
  if (lower.includes('cloud')) {
    return <Cloud className={`${className} text-slate-500`} />;
  }
  return <Sun className={`${className} text-amber-500`} />;
}

function formatShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function getPackingTip(temp: number, rainProbability: number): string {
  if (rainProbability >= 55) {
    return 'Pack a compact umbrella, waterproof jacket, and quick-dry footwear for showers.';
  }
  if (temp <= 16) {
    return 'Carry warm layers, a windproof jacket, and cozy woollens for cool mountain mornings.';
  }
  if (temp >= 28) {
    return 'Pack breathable cottons, sunglasses, sunscreen, and a reusable water bottle.';
  }
  return 'Pleasant weather expected — bring comfortable walking shoes and a light evening layer.';
}

export const UnplannedStepWeather: React.FC<UnplannedStepWeatherProps> = ({
  stops,
  nextLabel = 'View Personalized Travel Plan',
  submitting = false,
  onBack,
  onNext,
}) => {
  const [loading, setLoading] = useState(true);
  const [activeStopId, setActiveStopId] = useState<string>('all');

  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => setLoading(false), 250);
    return () => window.clearTimeout(timer);
  }, [stops]);

  const weatherByStop = useMemo(() => {
    const { startDate } = getUpcomingWeekendDates();
    const startMs = new Date(`${startDate}T00:00:00Z`).getTime();
    const map = new Map<string, DemoWeatherBundle>();

    let offsetDays = 0;
    for (const stop of stops) {
      const spanDays = Math.max(2, Math.min(5, stop.nights + 1));
      const stopStart = new Date(startMs + offsetDays * 86400000).toISOString().slice(0, 10);
      const stopEnd = new Date(startMs + (offsetDays + spanDays - 1) * 86400000)
        .toISOString()
        .slice(0, 10);
      map.set(stop.id, buildDemoWeather(stop.name, stopStart, stopEnd));
      offsetDays += Math.max(1, stop.nights);
    }
    return map;
  }, [stops]);

  const visibleStops = useMemo(() => {
    if (activeStopId === 'all') return stops;
    const match = stops.find((s) => s.id === activeStopId);
    return match ? [match] : stops;
  }, [stops, activeStopId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-semibold text-sky-800 uppercase tracking-wider">
          <CloudSun className="h-3.5 w-3.5" />
          STEP 10 • WEATHER PREVIEW
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Weather Outlook for Your Destinations
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl">
          Check the upcoming weekend conditions, rain alerts, and indoor backup ideas for each
          selected destination before finalizing your travel plan.
        </p>
      </div>

      {/* Illustrative Mock Weather Notice */}
      <AlertBanner variant="info" title="Illustrative Mock Weather Preview (API-Ready)">
        Forecasts below are generated client-side from Weekora’s regional climate model and are
        structured for seamless live OpenWeather API integration later.
      </AlertBanner>

      {/* Multi-Stop Switcher Pills */}
      {stops.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E7E5E0] bg-white p-2">
          <button
            type="button"
            onClick={() => setActiveStopId('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeStopId === 'all'
                ? 'bg-[#0F5C5C] text-white'
                : 'text-slate-600 hover:bg-[#FAFAF8]'
            }`}
          >
            All Destinations ({stops.length})
          </button>
          {stops.map((stop, idx) => (
            <button
              key={stop.id}
              type="button"
              onClick={() => setActiveStopId(stop.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                activeStopId === stop.id
                  ? 'bg-[#0F5C5C] text-white'
                  : 'text-slate-700 hover:bg-[#FAFAF8]'
              }`}
            >
              {idx + 1}. {stop.name}
            </button>
          ))}
        </div>
      )}

      {/* Weather Cards */}
      {loading ? (
        <div className="space-y-4">
          {stops.slice(0, 2).map((s) => (
            <SkeletonCard key={s.id} lines={4} />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {visibleStops.map((stop) => {
            const bundle = weatherByStop.get(stop.id);
            if (!bundle) return null;
            const { current, forecast, alerts, indoorAlternatives } = bundle;
            const highRainAlert =
              alerts.length > 0 ||
              current.rainProbability >= 60 ||
              forecast.some((d) => d.rainProbability >= 60);

            return (
              <Card key={stop.id} className="space-y-5">
                {/* Current Conditions Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ECE9E1]">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sky-50 border border-sky-100">
                      {getWeatherIcon(current.condition, 'h-7 w-7')}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-bold text-slate-900 font-display">
                          {stop.name}
                        </h3>
                        <Badge variant="info">{current.condition}</Badge>
                      </div>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3 text-[#0F5C5C]" />
                        {stop.location} • {current.description}
                      </p>
                    </div>
                  </div>

                  {/* Current Metrics */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-3.5 py-2 text-center">
                      <p className="text-xl font-bold text-slate-900 font-display">
                        {current.temp}°C
                      </p>
                      <p className="text-[10px] text-slate-500">Current</p>
                    </div>
                    <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-3 py-2 text-xs text-slate-700 space-y-1">
                      <p className="flex items-center gap-1.5">
                        <Droplets className="h-3.5 w-3.5 text-sky-600" />
                        Humidity: <strong>{current.humidity}%</strong>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Wind className="h-3.5 w-3.5 text-slate-500" />
                        Wind: <strong>{current.windSpeed} km/h</strong>
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-3 py-2 text-center">
                      <p className="text-sm font-bold text-sky-700 flex items-center justify-center gap-1">
                        <Umbrella className="h-3.5 w-3.5" />
                        {current.rainProbability}%
                      </p>
                      <p className="text-[10px] text-slate-500">Rain Chance</p>
                    </div>
                  </div>
                </div>

                {/* High Rain Alert Banner */}
                {highRainAlert && (
                  <AlertBanner variant="warning" title={`Weather Alert for ${stop.name}`}>
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        {alerts[0] ??
                          'Elevated chance of showers during your stay — pack rain gear and keep indoor stops handy.'}
                      </span>
                    </div>
                  </AlertBanner>
                )}

                {/* Multi-Day Weekend Forecast Strip */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                    Multi-Day Forecast
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {forecast.map((day) => (
                      <div
                        key={day.date}
                        className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3 flex flex-col justify-between gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-700">
                            {formatShortDate(day.date)}
                          </span>
                          {getWeatherIcon(day.condition, 'h-4 w-4')}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {day.tempMax}°{' '}
                            <span className="text-xs font-normal text-slate-500">
                              / {day.tempMin}°C
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-600 truncate mt-0.5">
                            {day.condition}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-[#E7E5E0]">
                          <span>Rain {day.rainProbability}%</span>
                          <span>{day.windSpeed} km/h</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Indoor Alternatives & Packing Tips */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="rounded-xl border border-teal-200/70 bg-teal-50/35 p-3.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0F5C5C] mb-1.5">
                      Indoor Alternatives in {stop.name}
                    </p>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {indoorAlternatives.slice(0, 4).map((place) => (
                        <li key={place}>• {place}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-amber-200/70 bg-amber-50/35 p-3.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-900 mb-1.5">
                      Smart Packing Tip
                    </p>
                    <p className="text-xs text-amber-950/85 leading-relaxed">
                      {getPackingTip(current.temp, current.rainProbability)}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Footer Navigation */}
      <div className="pt-4 border-t border-[#E7E5E0] flex items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back
        </Button>
        <Button
          onClick={onNext}
          loading={submitting}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          {nextLabel}
        </Button>
      </div>
    </div>
  );
};
