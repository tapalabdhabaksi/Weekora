import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bookmark,
  BookmarkCheck,
  Building2,
  Hotel,
  ImageOff,
  MapPin,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { SavedHotel, Trip, UserProfile } from '../../types';
import type { WorkspaceContext } from '../../services/workspaceAssistant';
import {
  searchHotels,
  type DiscoveredHotel,
} from '../../services/apiClient';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
} from '../ui';
import {
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../ui/motion';

export interface HotelsTabProps {
  trip: Trip;
  currentUser: UserProfile;
  membersCount: number;
  savedHotels: SavedHotel[];
  onAddHotel: (hotel: Omit<SavedHotel, 'id' | 'createdAt'>) => Promise<void>;
  onRemoveHotel: (hotelId: string) => Promise<void>;
  workspaceContext?: WorkspaceContext;
}

const FACILITY_OPTIONS = [
  'Wi-Fi',
  'Parking',
  'Breakfast',
  'Mountain View',
  'Restaurant',
  'Pool',
] as const;

const MIN_RATING_OPTIONS = [
  { value: '', label: 'Any rating' },
  { value: '3.5', label: '3.5+ stars' },
  { value: '4.0', label: '4.0+ stars' },
  { value: '4.5', label: '4.5+ stars' },
];

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || 'INR'} ${amount.toLocaleString()}`;
  }
}

function HotelThumbnail({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="h-40 w-full rounded-xl bg-gradient-to-br from-amber-50/70 via-[#F7F6F2] to-teal-50/70 border border-[#E7E5E0] flex flex-col items-center justify-center text-slate-400">
        <ImageOff className="h-6 w-6 mb-1 opacity-60" />
        <span className="text-[11px] font-medium">Stay Preview</span>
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

export const HotelsTab: React.FC<HotelsTabProps> = ({
  trip,
  currentUser,
  membersCount,
  savedHotels,
  onAddHotel,
  onRemoveHotel,
  workspaceContext,
}) => {
  const prefersReduced = useReducedMotion();

  const initialDest = workspaceContext?.destinations[0] || trip.destination;
  const effectiveMembers = workspaceContext?.travelersCount || membersCount || 2;
  const defaultRooms = Math.max(1, Math.ceil(effectiveMembers / 2));

  const [destination, setDestination] = useState(initialDest);
  const [checkIn, setCheckIn] = useState(trip.startDate);
  const [checkOut, setCheckOut] = useState(trip.endDate);
  const [members, setMembers] = useState(String(Math.max(1, effectiveMembers)));
  const [rooms, setRooms] = useState(String(defaultRooms));
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);

  const [hotels, setHotels] = useState<DiscoveredHotel[]>([]);
  const [searchKey, setSearchKey] = useState(0);
  const [source, setSource] = useState<'hotel_api' | 'demo' | null>(null);
  const [isIndicative, setIsIndicative] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingHotelName, setSavingHotelName] = useState<string | null>(null);
  const [removingHotelId, setRemovingHotelId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const savedHotelNames = useMemo(
    () => new Set(savedHotels.map((h) => normalizeName(h.name))),
    [savedHotels]
  );

  useEffect(() => {
    setDestination(initialDest);
    setCheckIn(trip.startDate);
    setCheckOut(trip.endDate);
    setMembers(String(Math.max(1, effectiveMembers)));
    setRooms(String(Math.max(1, Math.ceil(effectiveMembers / 2))));
  }, [trip.id, initialDest, trip.startDate, trip.endDate, effectiveMembers]);

  const toggleFacility = (facility: string) => {
    setSelectedFacilities((prev) =>
      prev.includes(facility)
        ? prev.filter((item) => item !== facility)
        : [...prev, facility]
    );
  };

  const runSearch = useCallback(
    async (opts: {
      dest: string;
      ci: string;
      co: string;
      mem: string;
      rm: string;
      maxP: string;
      minR: string;
      facs: string[];
    }) => {
      if (!opts.dest.trim()) {
        setError('Please enter a destination to search hotels.');
        return;
      }

      const parsedMax = opts.maxP.trim() ? Number(opts.maxP) : undefined;
      const parsedMinR = opts.minR.trim() ? Number(opts.minR) : undefined;
      const parsedMembers = Number(opts.mem) || 2;
      const parsedRooms = Number(opts.rm) || 1;

      setLoading(true);
      setError(null);
      try {
        const data = await searchHotels({
          destination: opts.dest,
          checkIn: opts.ci || undefined,
          checkOut: opts.co || undefined,
          members: parsedMembers,
          rooms: parsedRooms,
          maxPrice:
            typeof parsedMax === 'number' && Number.isFinite(parsedMax) && parsedMax > 0
              ? parsedMax
              : undefined,
          minRating:
            typeof parsedMinR === 'number' && Number.isFinite(parsedMinR) && parsedMinR > 0
              ? parsedMinR
              : undefined,
          facilities: opts.facs.length > 0 ? opts.facs : undefined,
        });

        setHotels(data.hotels);
        setSearchKey((k) => k + 1);
        setSource(data.source);
        setIsIndicative(Boolean(data.isIndicative || data.source === 'demo'));
        setNotice(data.notice ?? null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not search hotels.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void runSearch({
      dest: initialDest,
      ci: trip.startDate,
      co: trip.endDate,
      mem: String(Math.max(1, effectiveMembers)),
      rm: String(Math.max(1, Math.ceil(effectiveMembers / 2))),
      maxP: '',
      minR: '',
      facs: [],
    });
  }, [trip.id, initialDest, trip.startDate, trip.endDate, effectiveMembers, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch({
      dest: destination,
      ci: checkIn,
      co: checkOut,
      mem: members,
      rm: rooms,
      maxP: maxPrice,
      minR: minRating,
      facs: selectedFacilities,
    });
  };

  const handleShortlist = async (hotel: DiscoveredHotel) => {
    if (savedHotelNames.has(normalizeName(hotel.name))) return;
    setActionError(null);
    setSavingHotelName(hotel.name);
    try {
      await onAddHotel({
        tripId: trip.id,
        name: hotel.name,
        address: hotel.address,
        pricePerNight: hotel.pricePerNight,
        currency: hotel.currency || trip.currency || 'INR',
        rating: hotel.rating,
        availability: hotel.availability,
        amenities: hotel.amenities,
        imageUrl: hotel.imageUrl,
        distanceFromCenter: hotel.distanceFromCenter,
        isIndicative: hotel.isIndicative ?? hotel.source === 'demo',
        source: hotel.source,
        addedBy: currentUser.id,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to shortlist hotel.');
    } finally {
      setSavingHotelName(null);
    }
  };

  const handleRemove = async (hotelId: string) => {
    setActionError(null);
    setRemovingHotelId(hotelId);
    try {
      await onRemoveHotel(hotelId);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to remove shortlisted hotel.'
      );
    } finally {
      setRemovingHotelId(null);
    }
  };

  return (
    <div className="space-y-6">
      {actionError && (
        <AlertBanner
          variant="danger"
          title="Could not update hotel shortlist"
          onDismiss={() => setActionError(null)}
        >
          {actionError}
        </AlertBanner>
      )}

      {/* =================================================================== */}
      {/* Hotel Search & Filter Panel                                         */}
      {/* =================================================================== */}
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Hotel className="h-5 w-5 text-[#0F5C5C]" />
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Hotel &amp; Stay Discovery
              </h2>
              {source && (
                <Badge variant={source === 'hotel_api' ? 'success' : 'accent'}>
                  {source === 'hotel_api' ? 'Live Hotel API' : 'Indicative Demo'}
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Filter stays by dates, group size, rooms, nightly budget, rating, and essential facilities.
            </p>
          </div>
          {workspaceContext && workspaceContext.journeyType !== 'standard' && (
            <div className="flex flex-wrap items-center gap-2">
              {workspaceContext.unplannedOnboarding && (
                <Badge variant="primary" className="capitalize">
                  {workspaceContext.unplannedOnboarding.budgetTier} Budget Tier
                </Badge>
              )}
              <Badge variant="accent">
                {workspaceContext.unplannedOnboarding
                  ? `${
                      Object.values(
                        workspaceContext.unplannedOnboarding.selectedHotels
                      ).filter(Boolean).length
                    } selected${
                      Object.values(
                        workspaceContext.unplannedOnboarding.skippedHotels
                      ).filter(Boolean).length > 0
                        ? ` · ${
                            Object.values(
                              workspaceContext.unplannedOnboarding.skippedHotels
                            ).filter(Boolean).length
                          } skipped`
                        : ''
                    }`
                  : `${savedHotels.length} stay${savedHotels.length === 1 ? '' : 's'} from onboarding`}
              </Badge>
            </div>
          )}
        </div>

        {/* Multi-Stop Quick Switcher */}
        {workspaceContext && workspaceContext.destinations.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-teal-200/70 bg-teal-50/40 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-[#0F5C5C] mr-1">
              Your Selected Stops:
            </span>
            {workspaceContext.destinations.map((stopName) => {
              const active =
                destination.trim().toLowerCase() === stopName.toLowerCase();
              return (
                <motion.button
                  key={stopName}
                  type="button"
                  whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                  onClick={() => {
                    setDestination(stopName);
                    void runSearch({
                      dest: stopName,
                      ci: checkIn,
                      co: checkOut,
                      mem: members,
                      rm: rooms,
                      maxP: maxPrice,
                      minR: minRating,
                      facs: selectedFacilities,
                    });
                  }}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-4">
              <Input
                label="Destination"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g., Darjeeling, Gangtok"
                leftIcon={<Building2 className="h-4 w-4" />}
              />
            </div>
            <div className="lg:col-span-2">
              <Input
                label="Check-in"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
              />
            </div>
            <div className="lg:col-span-2">
              <Input
                label="Check-out"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
              />
            </div>
            <div className="lg:col-span-2">
              <Input
                label="Members"
                type="number"
                min={1}
                max={30}
                value={members}
                onChange={(e) => setMembers(e.target.value)}
              />
            </div>
            <div className="lg:col-span-2">
              <Input
                label="Rooms"
                type="number"
                min={1}
                max={15}
                value={rooms}
                onChange={(e) => setRooms(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-4">
              <Input
                label={`Max Budget (${trip.currency || 'INR'} / night)`}
                type="number"
                min={0}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="e.g., 3500"
              />
            </div>
            <div className="lg:col-span-4">
              <Select
                label="Minimum Rating"
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                options={MIN_RATING_OPTIONS}
              />
            </div>
            <div className="lg:col-span-4">
              <Button
                type="submit"
                className="w-full"
                loading={loading}
                leftIcon={<Search className="h-4 w-4" />}
              >
                Search Hotels
              </Button>
            </div>
          </div>

          {/* Facilities Filter Chips */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-600">
              Facilities
            </span>
            <div className="flex flex-wrap gap-2">
              {FACILITY_OPTIONS.map((facility) => {
                const active = selectedFacilities.includes(facility);
                return (
                  <motion.button
                    key={facility}
                    type="button"
                    whileTap={prefersReduced ? undefined : { scale: 0.94 }}
                    onClick={() => toggleFacility(facility)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0F5C5C] bg-[#0F5C5C] text-white'
                        : 'border-[#E2DFD7] bg-white text-slate-700 hover:bg-[#F7F6F2]'
                    }`}
                  >
                    {facility}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </form>

        {/* Indicative Pricing Disclaimer */}
        {isIndicative && (
          <AlertBanner variant="warning" title="Indicative Pricing Notice">
            {notice ||
              'Showing indicative nightly rates and demo hotel inventory. Connect a live Hotel API key in server configuration for real-time room availability and live booking rates.'}
          </AlertBanner>
        )}

        {!isIndicative && notice && (
          <AlertBanner variant="info">{notice}</AlertBanner>
        )}

        {error && (
          <AlertBanner variant="danger" title="Hotel search failed">
            {error}
          </AlertBanner>
        )}

        {/* Hotel Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <SkeletonCard key={i} lines={3} />
            ))}
          </div>
        ) : hotels.length === 0 ? (
          <EmptyState
            icon={<Hotel className="h-6 w-6" />}
            title="No hotels matched your filters"
            description="Try raising your max budget per night, lowering the minimum rating, or clearing facility filters."
          />
        ) : (
          <StaggerContainer
            key={`hotels-${searchKey}`}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
          >
            {hotels.map((hotel) => {
              const isShortlisted = savedHotelNames.has(normalizeName(hotel.name));
              const showIndicative = Boolean(
                hotel.isIndicative ?? hotel.source === 'demo'
              );

              return (
                <StaggerItem key={`${hotel.name}-${hotel.address}`}>
                  <Card
                    interactive
                    padding="sm"
                    className="group h-full flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-3">
                      <HotelThumbnail src={hotel.imageUrl} alt={hotel.name} />

                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                            {hotel.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="line-clamp-1">{hotel.address}</span>
                          </p>
                          {hotel.distanceFromCenter && (
                            <p className="mt-0.5 text-[11px] font-medium text-[#0F5C5C]">
                              {hotel.distanceFromCenter}
                            </p>
                          )}
                        </div>

                        {typeof hotel.rating === 'number' && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-800 shrink-0">
                            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                            {hotel.rating.toFixed(1)}/5
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-base font-bold text-slate-900">
                            {formatCurrency(
                              hotel.pricePerNight,
                              hotel.currency || trip.currency
                            )}
                          </span>
                          <span className="text-xs text-slate-500"> / night</span>
                        </div>
                        {showIndicative ? (
                          <Badge variant="warning">Indicative Price</Badge>
                        ) : (
                          <Badge variant="success">{hotel.availability}</Badge>
                        )}
                      </div>

                      {hotel.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {hotel.amenities.slice(0, 6).map((amenity) => (
                            <span
                              key={amenity}
                              className="inline-flex items-center rounded-md bg-[#F7F6F2] border border-[#E7E5E0] px-2 py-0.5 text-[11px] text-slate-600"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#E7E5E0]">
                      <span className="text-[11px] text-slate-500 truncate">
                        {hotel.availability}
                      </span>

                      <motion.div whileTap={prefersReduced ? undefined : { scale: 0.92 }}>
                        <Button
                          size="sm"
                          variant={isShortlisted ? 'outline' : 'primary'}
                          disabled={isShortlisted}
                          loading={savingHotelName === hotel.name}
                          onClick={() => void handleShortlist(hotel)}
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
                          {isShortlisted ? 'Shortlisted' : 'Shortlist Hotel'}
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
      {/* Shortlisted Hotels Section                                          */}
      {/* =================================================================== */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-5 w-5 text-[#D97706]" />
            <h3 className="text-base font-semibold text-slate-900 font-display">
              Shortlisted Hotels
            </h3>
            <Badge variant="accent">{savedHotels.length}</Badge>
          </div>
          <p className="text-xs text-slate-500">
            Shortlisted stays are referenced when generating your AI itinerary.
          </p>
        </div>

        {savedHotels.length === 0 ? (
          <EmptyState
            className="py-8"
            title="No hotels shortlisted yet"
            description="Click Shortlist Hotel on any stay above to compare options with your group."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <AnimatePresence initial={false}>
              {savedHotels.map((hotel) => (
                <motion.div
                  key={hotel.id}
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
                        {hotel.name}
                      </p>
                      <Badge variant="accent">
                        {formatCurrency(
                          hotel.pricePerNight,
                          hotel.currency || trip.currency
                        )}
                        /night
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 truncate">
                      {hotel.address}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {hotel.distanceFromCenter ? `${hotel.distanceFromCenter} • ` : ''}
                      {typeof hotel.rating === 'number'
                        ? `★ ${hotel.rating.toFixed(1)}/5`
                        : hotel.availability}
                    </p>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    loading={removingHotelId === hotel.id}
                    onClick={() => void handleRemove(hotel.id)}
                    aria-label={`Remove ${hotel.name}`}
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
