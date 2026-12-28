import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Home,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Umbrella,
  Wind,
} from 'lucide-react';
import type { Trip, WeatherForecast } from '../../types';
import type { WorkspaceContext } from '../../services/workspaceAssistant';
import {
  fetchWeather,
  type CurrentWeather,
} from '../../services/apiClient';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  ProgressBar,
} from '../ui';
import {
  AnimatedCounter,
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../ui/motion';

export interface WeatherTabProps {
  trip: Trip;
  workspaceContext?: WorkspaceContext;
}

const QUICK_WEATHER_CITIES = [
  'Darjeeling',
  'Gangtok',
  'Kalimpong',
  'Dooars',
  'Mirik',
  'Shillong',
] as const;

function formatShortDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function WeatherConditionIcon({
  condition,
  iconCode,
  size = 'md',
}: {
  condition: string;
  iconCode?: string;
  size?: 'md' | 'lg';
}) {
  const cls = size === 'lg' ? 'h-12 w-12' : 'h-7 w-7';
  const lower = condition.toLowerCase();
  const code = iconCode ?? '';

  if (lower.includes('thunder') || code.startsWith('11')) {
    return <CloudLightning className={`${cls} text-amber-500`} />;
  }
  if (
    lower.includes('rain') ||
    lower.includes('drizzle') ||
    code.startsWith('09') ||
    code.startsWith('10')
  ) {
    return <CloudRain className={`${cls} text-sky-600`} />;
  }
  if (lower.includes('snow') || code.startsWith('13')) {
    return <CloudSnow className={`${cls} text-cyan-500`} />;
  }
  if (lower.includes('partly') || lower.includes('few') || code.startsWith('02')) {
    return <CloudSun className={`${cls} text-amber-500`} />;
  }
  if (
    lower.includes('cloud') ||
    lower.includes('mist') ||
    code.startsWith('03') ||
    code.startsWith('04')
  ) {
    return <Cloud className={`${cls} text-slate-500`} />;
  }
  return <Sun className={`${cls} text-amber-500`} />;
}

function getPackingHint(day: WeatherForecast): string {
  const rain = day.rainProbability ?? 0;
  if (rain >= 60) {
    return 'High chance of rain — pack a waterproof jacket, compact umbrella, and grip footwear.';
  }
  if (day.tempMin <= 12) {
    return 'Chilly mountain air — bring layered thermals, a warm fleece, and a windcheater.';
  }
  if (day.tempMax >= 30) {
    return 'Warm daytime sun — carry sunscreen, sunglasses, breathable fabrics, and water.';
  }
  return 'Pleasant outdoor weather — light layers and comfortable walking shoes are ideal.';
}

export const WeatherTab: React.FC<WeatherTabProps> = ({
  trip,
  workspaceContext,
}) => {
  const prefersReduced = useReducedMotion();

  const initialCity = workspaceContext?.destinations[0] || trip.destination;

  const [cityQuery, setCityQuery] = useState(initialCity);
  const [activeCity, setActiveCity] = useState(initialCity);
  const [current, setCurrent] = useState<CurrentWeather | null>(null);
  const [forecast, setForecast] = useState<WeatherForecast[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<string[]>([]);
  const [indoorAlternatives, setIndoorAlternatives] = useState<string[]>([]);
  const [source, setSource] = useState<'openweather' | 'demo' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCityQuery(initialCity);
    setActiveCity(initialCity);
  }, [trip.id, initialCity]);

  const loadWeather = useCallback(
    async (dest: string) => {
      if (!dest.trim()) {
        setError('Enter a destination to check weather.');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await fetchWeather(dest, trip.startDate, trip.endDate);
        const days = data.forecast ?? data.forecasts ?? [];
        setActiveCity(data.destination || dest);
        setCurrent(data.current ?? null);
        setForecast(days);
        setSelectedDate(days[0]?.date ?? null);
        setAlerts(data.alerts ?? []);
        setIndoorAlternatives(data.indoorAlternatives ?? []);
        setSource(data.source);
        setNotice(data.notice ?? null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Could not load weather forecast.'
        );
      } finally {
        setLoading(false);
      }
    },
    [trip.startDate, trip.endDate]
  );

  useEffect(() => {
    void loadWeather(initialCity);
  }, [trip.id, initialCity, loadWeather]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadWeather(cityQuery);
  };

  const handleQuickCity = (city: string) => {
    setCityQuery(city);
    void loadWeather(city);
  };

  const selectedDay = useMemo(() => {
    if (forecast.length === 0) return null;
    return forecast.find((d) => d.date === selectedDate) ?? forecast[0];
  }, [forecast, selectedDate]);

  const hasRainAlert = useMemo(
    () =>
      alerts.length > 0 ||
      forecast.some((d) => (d.rainProbability ?? 0) >= 60) ||
      (current?.rainProbability ?? 0) >= 60,
    [alerts, forecast, current]
  );

  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* Destination Search & Quick Switcher                                 */}
      {/* =================================================================== */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CloudSun className="h-5 w-5 text-[#0F5C5C]" />
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Weather Information &amp; Rain Readiness
              </h2>
              {source && (
                <Badge variant={source === 'openweather' ? 'success' : 'accent'}>
                  {source === 'openweather' ? 'OpenWeather Live' : 'Demo Forecast'}
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Check live conditions, weekend rain probability, alerts, and indoor backup ideas for {trip.startDate} – {trip.endDate}.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            loading={loading}
            onClick={() => void loadWeather(activeCity)}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        </div>

        {/* Multi-Stop Selected Destinations Quick Switcher */}
        {workspaceContext && workspaceContext.destinations.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-teal-200/70 bg-teal-50/40 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-[#0F5C5C] mr-1">
              Your Selected Destinations:
            </span>
            {workspaceContext.destinations.map((stopName) => {
              const isCurrent =
                activeCity.trim().toLowerCase() === stopName.toLowerCase();
              return (
                <motion.button
                  key={stopName}
                  type="button"
                  whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                  onClick={() => handleQuickCity(stopName)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    isCurrent
                      ? 'border-[#0F5C5C] bg-[#0F5C5C] text-white shadow-xs'
                      : 'border-teal-200 bg-white text-[#0F5C5C] hover:bg-teal-50'
                  }`}
                >
                  {stopName}
                </motion.button>
              );
            })}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-9">
            <Input
              label="Check Destination Weather"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="e.g., Darjeeling, Gangtok, Shillong"
              leftIcon={<MapPin className="h-4 w-4" />}
            />
          </div>
          <div className="sm:col-span-3">
            <Button
              type="submit"
              className="w-full"
              loading={loading}
              leftIcon={<Search className="h-4 w-4" />}
            >
              Check Weather
            </Button>
          </div>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Quick check:
          </span>
          {QUICK_WEATHER_CITIES.map((city) => {
            const isCurrent =
              activeCity.trim().toLowerCase() === city.toLowerCase();
            return (
              <motion.button
                key={city}
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                onClick={() => handleQuickCity(city)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#0F5C5C] bg-[#0F5C5C] text-white'
                    : 'border-[#E2DFD7] bg-[#FAFAF8] text-slate-700 hover:bg-teal-50/50'
                }`}
              >
                {city}
              </motion.button>
            );
          })}
        </div>

        {notice && <AlertBanner variant="info">{notice}</AlertBanner>}

        {error && (
          <AlertBanner variant="danger" title="Weather unavailable">
            {error}
          </AlertBanner>
        )}
      </Card>

      {/* =================================================================== */}
      {/* Weather Alerts Banner                                               */}
      {/* =================================================================== */}
      <AnimatePresence>
        {!loading && alerts.length > 0 && (
          <motion.div
            key="weather-alerts"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <AlertBanner variant="warning" title="Weather Alert for Your Trip">
              <ul className="space-y-1 mt-1">
                {alerts.map((alertText, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-700" />
                    <span>{alertText}</span>
                  </li>
                ))}
              </ul>
            </AlertBanner>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =================================================================== */}
      {/* Current Weather Hero Card                                           */}
      {/* =================================================================== */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </div>
      ) : (
        <>
          {current && (
            <Card
              padding="lg"
              className="bg-gradient-to-br from-[#FAFAF8] via-white to-teal-50/40"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white border border-[#E7E5E0] shadow-xs shrink-0">
                    <WeatherConditionIcon
                      condition={current.condition}
                      size="lg"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
                      Current Conditions • {activeCity}
                    </p>
                    <div className="flex items-baseline gap-2.5 mt-0.5">
                      <span className="text-4xl font-bold text-slate-900 font-display">
                        <AnimatedCounter value={current.temp} suffix="°C" />
                      </span>
                      <span className="text-base font-medium text-slate-700 capitalize">
                        {current.condition}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 capitalize mt-0.5">
                      {current.description}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                  <div className="rounded-xl border border-[#E7E5E0] bg-white px-3.5 py-2.5 text-center">
                    <Droplets className="h-4 w-4 text-sky-600 mx-auto mb-1" />
                    <p className="text-xs text-slate-500">Humidity</p>
                    <p className="text-sm font-bold text-slate-900">
                      {current.humidity}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E5E0] bg-white px-3.5 py-2.5 text-center">
                    <Wind className="h-4 w-4 text-slate-500 mx-auto mb-1" />
                    <p className="text-xs text-slate-500">Wind</p>
                    <p className="text-sm font-bold text-slate-900">
                      {current.windSpeed} km/h
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E5E0] bg-white px-3.5 py-2.5 text-center">
                    <Umbrella className="h-4 w-4 text-[#0F5C5C] mx-auto mb-1" />
                    <p className="text-xs text-slate-500">Rain Chance</p>
                    <p className="text-sm font-bold text-slate-900">
                      {current.rainProbability}%
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* =============================================================== */}
          {/* Weekend Forecast Interactive Day Cards                          */}
          {/* =============================================================== */}
          <Card padding="lg" className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 font-display">
                Weekend Forecast
              </h3>
              <p className="text-xs text-slate-500">
                Select any day to inspect rain probability and packing guidance.
              </p>
            </div>

            {forecast.length === 0 ? (
              <EmptyState
                icon={<CloudSun className="h-6 w-6" />}
                title="No forecast available"
                description="Try refreshing or searching a major nearby town."
              />
            ) : (
              <div className="space-y-3">
                <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {forecast.map((day) => {
                    const isSelected = selectedDay?.date === day.date;
                    const rainPct = day.rainProbability ?? 0;

                    return (
                      <StaggerItem key={day.date}>
                        <button
                          type="button"
                          onClick={() => setSelectedDate(day.date)}
                          className="relative w-full text-left rounded-xl p-4 flex flex-col justify-between gap-3 bg-[#FAFAF8] border border-[#E7E5E0] hover:border-[#0D9488]/40 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
                        >
                          {isSelected && (
                            <motion.div
                              layoutId="selectedWeatherTabDay"
                              transition={
                                prefersReduced
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 420, damping: 32 }
                              }
                              className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#0F5C5C] bg-teal-50/35"
                            />
                          )}

                          <div className="relative z-10 flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-slate-900">
                                {formatShortDate(day.date)}
                              </p>
                              <p className="text-xs text-slate-500 capitalize">
                                {day.condition}
                              </p>
                            </div>
                            <WeatherConditionIcon
                              condition={day.condition}
                              iconCode={day.icon}
                            />
                          </div>

                          <div className="relative z-10">
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-xl font-bold text-slate-900">
                                {day.tempMax}°C
                              </span>
                              <span className="text-xs text-slate-500">
                                / {day.tempMin}°C
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                              {day.description}
                            </p>
                          </div>

                          <div className="relative z-10 space-y-2 pt-2 border-t border-[#E7E5E0]">
                            <ProgressBar
                              value={rainPct}
                              max={100}
                              size="sm"
                              variant={
                                rainPct >= 60
                                  ? 'warning'
                                  : rainPct >= 30
                                    ? 'primary'
                                    : 'success'
                              }
                              label="Rain probability"
                              showValue
                            />
                            <div className="flex items-center justify-between text-[11px] text-slate-600">
                              <span className="inline-flex items-center gap-1">
                                <Droplets className="h-3 w-3 text-sky-600" />
                                {day.humidity}%
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Wind className="h-3 w-3 text-slate-500" />
                                {day.windSpeed} km/h
                              </span>
                            </div>
                          </div>
                        </button>
                      </StaggerItem>
                    );
                  })}
                </StaggerContainer>

                <AnimatePresence mode="wait">
                  {selectedDay && (
                    <motion.div
                      key={selectedDay.date}
                      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="rounded-xl border border-teal-200/80 bg-teal-50/40 px-4 py-3 flex flex-wrap items-center gap-2 text-xs text-slate-700"
                    >
                      <Sparkles className="h-4 w-4 text-[#0F5C5C] shrink-0" />
                      <strong className="text-[#0F5C5C]">
                        {formatShortDate(selectedDay.date)} Guidance:
                      </strong>
                      <span>{getPackingHint(selectedDay)}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </Card>

          {/* =============================================================== */}
          {/* Indoor Alternative Suggestions Panel                            */}
          {/* =============================================================== */}
          {indoorAlternatives.length > 0 && (
            <Card
              padding="lg"
              className={`space-y-4 ${
                hasRainAlert ? 'border-amber-300 bg-amber-50/25' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Home className="h-5 w-5 text-[#0F5C5C]" />
                  <h3 className="text-base font-semibold text-slate-900 font-display">
                    Indoor Alternative Suggestions for {activeCity}
                  </h3>
                </div>
                {hasRainAlert && (
                  <Badge variant="warning">Recommended for Rainy Hours</Badge>
                )}
              </div>
              <p className="text-xs text-slate-600">
                Keep these covered, weather-proof stops handy if showers or fog roll in during your weekend.
              </p>

              <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {indoorAlternatives.map((idea, idx) => (
                  <StaggerItem key={idx}>
                    <div className="rounded-xl border border-[#E7E5E0] bg-white px-4 py-3 flex items-start gap-2.5 h-full">
                      <Umbrella className="h-4 w-4 text-[#0F5C5C] mt-0.5 shrink-0" />
                      <span className="text-sm font-medium text-slate-800">
                        {idea}
                      </span>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
