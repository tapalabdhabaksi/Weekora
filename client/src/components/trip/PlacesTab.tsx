import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bookmark,
  BookmarkCheck,
  Compass,
  ExternalLink,
  ImageOff,
  MapPin,
  Navigation,
  Route,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { SavedPlace, Trip, UserProfile } from '../../types';
import type { WorkspaceContext } from '../../services/workspaceAssistant';
import {
  searchPlaces,
  type DiscoveredPlace,
  type RouteSummary,
} from '../../services/apiClient';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
} from '../ui';
import {
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../ui/motion';

export interface PlacesTabProps {
  trip: Trip;
  currentUser: UserProfile;
  savedPlaces: SavedPlace[];
  onAddPlace: (place: Omit<SavedPlace, 'id' | 'createdAt'>) => Promise<void>;
  onRemovePlace: (placeId: string) => Promise<void>;
  workspaceContext?: WorkspaceContext;
}

const QUICK_DESTINATIONS = [
  'Darjeeling',
  'Gangtok',
  'Kalimpong',
  'Dooars',
  'Mirik',
  'Shillong',
] as const;

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

function PlaceThumbnail({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="h-40 w-full rounded-xl bg-gradient-to-br from-teal-50 via-[#F7F6F2] to-amber-50/70 border border-[#E7E5E0] flex flex-col items-center justify-center text-slate-400">
        <ImageOff className="h-6 w-6 mb-1 opacity-60" />
        <span className="text-[11px] font-medium">Destination Preview</span>
      </div>
    );
  }

  return (
    <div className="h-40 w-full overflow-hidden rounded-xl border border-[#E7E5E0] bg-slate-100">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}

export const PlacesTab: React.FC<PlacesTabProps> = ({
  trip,
  currentUser,
  savedPlaces,
  onAddPlace,
  onRemovePlace,
  workspaceContext,
}) => {
  const prefersReduced = useReducedMotion();

  const initialDest = workspaceContext?.destinations[0] || trip.destination;
  const initialOrigin = workspaceContext?.startingLocation || trip.startingPoint;

  const [placeQuery, setPlaceQuery] = useState(initialDest);
  const [originQuery, setOriginQuery] = useState(initialOrigin);
  const [places, setPlaces] = useState<DiscoveredPlace[]>([]);
  const [searchKey, setSearchKey] = useState(0);
  const [source, setSource] = useState<'google_maps' | 'demo' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMapPlace, setSelectedMapPlace] = useState<DiscoveredPlace | null>(null);
  const [savingPlaceName, setSavingPlaceName] = useState<string | null>(null);
  const [removingPlaceId, setRemovingPlaceId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const googleMapsEmbedKey = (
    import.meta.env.VITE_GOOGLE_MAPS_EMBED_KEY as string | undefined
  )?.trim();

  const savedPlaceNames = useMemo(
    () => new Set(savedPlaces.map((p) => normalizeName(p.name))),
    [savedPlaces]
  );

  useEffect(() => {
    setPlaceQuery(initialDest);
    setOriginQuery(initialOrigin);
  }, [trip.id, initialDest, initialOrigin]);

  const runSearch = useCallback(async (queryToUse: string, originToUse: string) => {
    if (!queryToUse.trim()) {
      setError('Enter a destination or area to explore places.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await searchPlaces(queryToUse, originToUse || undefined);
      setPlaces(data.places);
      setSearchKey((k) => k + 1);
      setSource(data.source);
      setNotice(data.notice ?? null);
      setRouteSummary(data.routeSummary ?? null);
      setSelectedMapPlace(data.places[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not search places.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runSearch(initialDest, initialOrigin);
  }, [trip.id, initialDest, initialOrigin, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(placeQuery, originQuery);
  };

  const handleQuickDestination = (dest: string) => {
    setPlaceQuery(dest);
    void runSearch(dest, originQuery);
  };

  const handleShortlist = async (place: DiscoveredPlace) => {
    if (savedPlaceNames.has(normalizeName(place.name))) return;
    setActionError(null);
    setSavingPlaceName(place.name);
    try {
      await onAddPlace({
        tripId: trip.id,
        name: place.name,
        address: place.address,
        category: place.category,
        rating: place.rating,
        reviewsCount: place.reviewsCount,
        description: place.description,
        imageUrl: place.imageUrl,
        distanceText: place.distanceText,
        durationText: place.durationText,
        notes: place.notes,
        source: place.source,
        lat: place.lat,
        lng: place.lng,
        addedBy: currentUser.id,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to shortlist place.');
    } finally {
      setSavingPlaceName(null);
    }
  };

  const handleRemove = async (placeId: string) => {
    setActionError(null);
    setRemovingPlaceId(placeId);
    try {
      await onRemovePlace(placeId);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to remove shortlisted place.'
      );
    } finally {
      setRemovingPlaceId(null);
    }
  };

  const activeMapTarget = selectedMapPlace?.name
    ? `${selectedMapPlace.name}, ${placeQuery || trip.destination}`
    : placeQuery || trip.destination;

  const externalGoogleMapsUrl = originQuery.trim()
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(originQuery.trim())}&destination=${encodeURIComponent(activeMapTarget)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeMapTarget)}`;

  const googleEmbedSrc = googleMapsEmbedKey
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(googleMapsEmbedKey)}&q=${encodeURIComponent(activeMapTarget)}`
    : null;

  const osmEmbedSrc = useMemo(() => {
    const lat = selectedMapPlace?.lat;
    const lng = selectedMapPlace?.lng;
    if (typeof lat !== 'number' || typeof lng !== 'number') return null;
    const delta = 0.045;
    const bbox = `${(lng - delta).toFixed(4)},${(lat - delta).toFixed(4)},${(lng + delta).toFixed(4)},${(lat + delta).toFixed(4)}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(4)},${lng.toFixed(4)}`;
  }, [selectedMapPlace]);

  return (
    <div className="space-y-6">
      {actionError && (
        <AlertBanner
          variant="danger"
          title="Could not update shortlist"
          onDismiss={() => setActionError(null)}
        >
          {actionError}
        </AlertBanner>
      )}

      {/* =================================================================== */}
      {/* Destination Search + Quick-Explore Chips                            */}
      {/* =================================================================== */}
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#0F5C5C]" />
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Place &amp; Destination Discovery
              </h2>
              {source && (
                <Badge variant={source === 'google_maps' ? 'success' : 'accent'}>
                  {source === 'google_maps' ? 'Google Maps' : 'Curated Demo Data'}
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Explore top weekend spots, inspect map pins &amp; travel distance, and shortlist places for your AI Trip Planner.
            </p>
          </div>
          {workspaceContext && workspaceContext.journeyType !== 'standard' && (
            <Badge variant={workspaceContext.journeyType === 'unplanned' ? 'accent' : 'primary'}>
              {workspaceContext.journeyType === 'planned'
                ? `Synced from Planned Onboarding (${workspaceContext.plannedOnboarding?.selectedPlaces.length ?? savedPlaces.length} places)`
                : `Synced from Unplanned Journey (${
                    Object.values(
                      workspaceContext.unplannedOnboarding?.selectedRestaurants ?? {}
                    ).flat().length
                  } restaurants · ${savedPlaces.length} places)`}
            </Badge>
          )}
        </div>

        {/* Multi-Stop Quick Switcher (when onboarding selected multiple destinations) */}
        {workspaceContext && workspaceContext.destinations.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-teal-200/70 bg-teal-50/40 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-[#0F5C5C] mr-1">
              Your Selected Stops:
            </span>
            {workspaceContext.destinations.map((stopName) => {
              const active =
                placeQuery.trim().toLowerCase() === stopName.toLowerCase();
              return (
                <motion.button
                  key={stopName}
                  type="button"
                  whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                  onClick={() => handleQuickDestination(stopName)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    active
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

        {/* Quick-Explore Destination Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Quick explore:
          </span>
          {QUICK_DESTINATIONS.map((dest) => {
            const active =
              placeQuery.trim().toLowerCase() === dest.toLowerCase();
            return (
              <motion.button
                key={dest}
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                onClick={() => handleQuickDestination(dest)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F5C5C] bg-[#0F5C5C] text-white shadow-xs'
                    : 'border-[#E2DFD7] bg-[#FAFAF8] text-slate-700 hover:bg-teal-50/50 hover:border-[#0D9488]/40'
                }`}
              >
                {dest}
              </motion.button>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-5">
            <Input
              label="Destination / Place"
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              placeholder="e.g., Darjeeling, Gangtok, Shillong"
              leftIcon={<MapPin className="h-4 w-4" />}
            />
          </div>
          <div className="md:col-span-4">
            <Input
              label="Starting Point (for distance)"
              value={originQuery}
              onChange={(e) => setOriginQuery(e.target.value)}
              placeholder="e.g., Siliguri / NJP, Kolkata"
              leftIcon={<Navigation className="h-4 w-4" />}
            />
          </div>
          <div className="md:col-span-3">
            <Button
              type="submit"
              className="w-full"
              loading={loading}
              leftIcon={<Search className="h-4 w-4" />}
            >
              Search Places
            </Button>
          </div>
        </form>

        {notice && <AlertBanner variant="info">{notice}</AlertBanner>}

        {error && (
          <AlertBanner variant="danger" title="Places search failed">
            {error}
          </AlertBanner>
        )}

        {/* Route Summary + Interactive Map */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 space-y-3 flex-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Route className="h-4 w-4 text-[#0F5C5C]" />
                Route &amp; Distance Summary
              </div>

              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">From</span>
                  <span className="font-medium text-slate-900 text-right">
                    {originQuery.trim() || 'Not specified'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">To</span>
                  <span className="font-medium text-slate-900 text-right">
                    {placeQuery.trim() || trip.destination}
                  </span>
                </div>
                {routeSummary ? (
                  <>
                    <div className="pt-2 mt-2 border-t border-[#E7E5E0] flex items-center justify-between gap-2">
                      <span className="text-slate-500">Est. Distance</span>
                      <Badge variant="primary">{routeSummary.distanceText}</Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Est. Drive Time</span>
                      <Badge variant="default">{routeSummary.durationText}</Badge>
                    </div>
                  </>
                ) : (
                  <p className="pt-2 text-xs text-slate-500">
                    Enter a starting point and search to view travel distance and estimated duration.
                  </p>
                )}
              </div>

              {selectedMapPlace && (
                <div className="pt-2 border-t border-[#E7E5E0] text-xs text-slate-600 space-y-1">
                  <p className="font-medium text-slate-800">
                    Focused Pin: {selectedMapPlace.name}
                  </p>
                  {typeof selectedMapPlace.lat === 'number' &&
                    typeof selectedMapPlace.lng === 'number' && (
                      <p className="text-slate-500">
                        Coords: {selectedMapPlace.lat.toFixed(4)}, {selectedMapPlace.lng.toFixed(4)}
                      </p>
                    )}
                </div>
              )}

              <a
                href={externalGoogleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2DFD7] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#0F5C5C]" />
                Open in Google Maps
              </a>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="relative h-64 sm:h-72 w-full overflow-hidden rounded-xl border border-[#E7E5E0] bg-slate-100">
              {googleEmbedSrc ? (
                <iframe
                  title={`Map of ${activeMapTarget}`}
                  src={googleEmbedSrc}
                  className="h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : osmEmbedSrc ? (
                <iframe
                  title={`Map preview of ${activeMapTarget}`}
                  src={osmEmbedSrc}
                  className="h-full w-full border-0"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center bg-[#FAFAF8]">
                  <MapPin className="h-8 w-8 text-[#0F5C5C] mb-2" />
                  <p className="text-sm font-semibold text-slate-900">
                    {activeMapTarget}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 max-w-sm">
                    Interactive map preview appears once places with coordinates load, or open directly in Google Maps.
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute top-2.5 left-2.5">
                <Badge variant="default" className="bg-white/90 backdrop-blur-xs shadow-xs">
                  {googleEmbedSrc ? 'Google Maps Embed' : 'Interactive Map View'}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Place Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <SkeletonCard key={i} lines={3} />
            ))}
          </div>
        ) : places.length === 0 ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="No places found"
            description="Try one of the quick-explore destinations above or search a nearby city."
          />
        ) : (
          <StaggerContainer
            key={`places-${searchKey}`}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
          >
            {places.map((place) => {
              const isShortlisted = savedPlaceNames.has(normalizeName(place.name));
              const isFocused = selectedMapPlace?.name === place.name;

              return (
                <StaggerItem key={`${place.name}-${place.address}`}>
                  <Card
                    interactive
                    padding="sm"
                    className={`group h-full flex flex-col justify-between gap-3 ${
                      isFocused ? 'border-[#0F5C5C]/60 bg-teal-50/20' : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <PlaceThumbnail src={place.imageUrl} alt={place.name} />

                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                            {place.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="line-clamp-1">{place.address}</span>
                          </p>
                        </div>

                        {typeof place.rating === 'number' && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-800 shrink-0">
                            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                            {place.rating.toFixed(1)}
                            {typeof place.reviewsCount === 'number' && place.reviewsCount > 0 && (
                              <span className="font-normal text-amber-700/80">
                                ({place.reviewsCount.toLocaleString()})
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="primary">{place.category}</Badge>
                        {place.distanceText && (
                          <Badge variant="default">{place.distanceText}</Badge>
                        )}
                        {place.durationText && (
                          <Badge variant="info">{place.durationText}</Badge>
                        )}
                      </div>

                      {(place.description || place.notes) && (
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                          {place.description || place.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#E7E5E0]">
                      <button
                        type="button"
                        onClick={() => setSelectedMapPlace(place)}
                        className="text-xs font-medium text-[#0F5C5C] hover:underline cursor-pointer"
                      >
                        {isFocused ? 'Focused on map' : 'Show on map'}
                      </button>

                      <motion.div whileTap={prefersReduced ? undefined : { scale: 0.92 }}>
                        <Button
                          size="sm"
                          variant={isShortlisted ? 'outline' : 'primary'}
                          disabled={isShortlisted}
                          loading={savingPlaceName === place.name}
                          onClick={() => void handleShortlist(place)}
                          leftIcon={
                            <AnimatePresence mode="wait" initial={false}>
                              {isShortlisted ? (
                                <motion.span
                                  key="saved"
                                  initial={prefersReduced ? undefined : { scale: 0.5, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.5, opacity: 0 }}
                                  transition={{ duration: 0.16 }}
                                  className="inline-flex"
                                >
                                  <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600" />
                                </motion.span>
                              ) : (
                                <motion.span
                                  key="unsaved"
                                  initial={prefersReduced ? undefined : { scale: 0.5, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.5, opacity: 0 }}
                                  transition={{ duration: 0.16 }}
                                  className="inline-flex"
                                >
                                  <Bookmark className="h-3.5 w-3.5" />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          }
                        >
                          {isShortlisted ? 'Shortlisted' : 'Shortlist Place'}
                        </Button>
                      </motion.div>
                    </div>
                  </Card>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
      </Card>

      {/* =================================================================== */}
      {/* Shortlisted Places Section                                          */}
      {/* =================================================================== */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-5 w-5 text-[#0F5C5C]" />
            <h3 className="text-base font-semibold text-slate-900 font-display">
              Shortlisted Places
            </h3>
            <Badge variant="primary">{savedPlaces.length}</Badge>
          </div>
          <p className="text-xs text-slate-500">
            Shortlisted attractions are automatically prioritized in your AI Trip Planner.
          </p>
        </div>

        {savedPlaces.length === 0 ? (
          <EmptyState
            className="py-8"
            title="No places shortlisted yet"
            description="Click Shortlist Place on any destination card above to save it for your group."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <AnimatePresence initial={false}>
              {savedPlaces.map((place) => (
                <motion.div
                  key={place.id}
                  layout={!prefersReduced}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -16, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] px-4 py-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {place.name}
                      </p>
                      <Badge variant="primary">{place.category}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 truncate">
                      {place.address}
                    </p>
                    {(place.distanceText || place.durationText) && (
                      <p className="mt-1 text-xs text-slate-600">
                        {[place.distanceText, place.durationText].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    loading={removingPlaceId === place.id}
                    onClick={() => void handleRemove(place.id)}
                    aria-label={`Remove ${place.name}`}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 shrink-0"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Remove
                  </Button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </Card>
    </div>
  );
};
