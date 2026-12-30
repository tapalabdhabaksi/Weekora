import React from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CloudSun,
  Compass,
  Heart,
  Hotel,
  LayoutDashboard,
  MapPin,
  Route,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import {
  formatOnboardingCurrency,
  ONBOARDING_BUDGET_CATEGORY_META,
  type OnboardingState,
} from '../../services/onboardingData';
import { Badge, Button, Card } from '../ui';
import { AnimatedCounter } from '../ui/motion';

export interface StepReviewProps {
  state: OnboardingState;
  submitting?: boolean;
  onBack: () => void;
  onFinish: () => void;
}

export const StepReview: React.FC<StepReviewProps> = ({
  state,
  submitting = false,
  onBack,
  onFinish,
}) => {
  const totalTravelers = Math.max(1, state.adults) + Math.max(0, state.children);
  const selectedHotels = state.selectedItems.filter((i) => i.isHotel);
  const selectedAttractions = state.selectedItems.filter((i) => !i.isHotel);
  const stopHotels = Object.values(state.selectedHotelsByStop ?? {}).filter(
    (h): h is NonNullable<typeof h> => Boolean(h)
  );
  const stopRestaurants = Object.values(state.selectedRestaurantsByStop ?? {}).flat();
  const interests = state.interests ?? [];
  const travelMethods = state.travelMethods ?? [];

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          Step 11 of 11 • Ready to Plan
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Review your weekend trip summary
        </h2>
        <p className="text-sm text-slate-500">
          Everything looks great! Head into your Weekora Dashboard to manage budgets, itineraries, expenses, and PDF reports.
        </p>
      </div>

      {/* Top Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#0F5C5C]" />
            Route
          </p>
          <p className="text-sm font-bold text-slate-900">
            {state.startingPlace} → {state.destination}
          </p>
          {state.startDate && state.endDate && (
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {state.startDate} to {state.endDate}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Wallet className="h-3.5 w-3.5 text-[#0F5C5C]" />
            Total Budget
          </p>
          <p className="text-lg font-bold text-slate-900 font-display">
            <AnimatedCounter
              value={state.budget.totalBudget}
              formatter={(v) =>
                formatOnboardingCurrency(v, state.budget.currency)
              }
            />
          </p>
          <p className="text-xs text-slate-500">
            ~
            {formatOnboardingCurrency(
              state.budget.totalBudget / totalTravelers,
              state.budget.currency
            )}{' '}
            / traveler
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-[#0F5C5C]" />
            Travelers
          </p>
          <p className="text-sm font-bold text-slate-900">
            {totalTravelers} {totalTravelers === 1 ? 'Traveler' : 'Travelers'} ({state.groupType})
          </p>
          <p className="text-xs text-slate-500">
            {state.adults} {state.adults === 1 ? 'adult' : 'adults'}
            {state.children > 0
              ? `, ${state.children} ${state.children === 1 ? 'child' : 'children'}`
              : ''}
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 space-y-1">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <CloudSun className="h-3.5 w-3.5 text-[#D97706]" />
            Weather Preview
          </p>
          {state.weatherPreview ? (
            <>
              <p className="text-sm font-bold text-slate-900">
                {state.weatherPreview.temperature}°C • {state.weatherPreview.condition}
              </p>
              <p className="text-xs text-slate-500">
                Humidity {state.weatherPreview.humidity}% • Wind {state.weatherPreview.windSpeed} km/h
              </p>
            </>
          ) : (
            <p className="text-xs text-slate-500">Not loaded</p>
          )}
        </div>
      </div>

      {/* Category-Wise Budget Breakdown */}
      <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Wallet className="h-4 w-4 text-[#0F5C5C]" />
          Category-Wise Budget Breakdown
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {ONBOARDING_BUDGET_CATEGORY_META.map((cat) => (
            <div
              key={cat.key}
              className="rounded-lg border border-[#E7E5E0] bg-[#FAFAF8] px-3 py-2"
            >
              <p className="text-[11px] text-slate-500 truncate">{cat.label}</p>
              <p className="text-sm font-semibold text-slate-900">
                {formatOnboardingCurrency(
                  state.budget.categories[cat.key],
                  state.budget.currency
                )}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Interests & Preferred Transport (if populated) */}
      {(interests.length > 0 || travelMethods.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {interests.length > 0 && (
            <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Heart className="h-4 w-4 text-[#0F5C5C]" />
                Travel Interests ({interests.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {interests.map((interest) => (
                  <Badge key={interest} variant="primary">
                    {interest}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {travelMethods.length > 0 && (
            <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Route className="h-4 w-4 text-[#0F5C5C]" />
                Preferred Transport ({travelMethods.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {travelMethods.map((method) => (
                  <Badge key={method} variant="default">
                    {method}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stays & Restaurants Chosen per Stop (if populated) */}
      {(stopHotels.length > 0 || stopRestaurants.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stopHotels.length > 0 && (
            <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Hotel className="h-4 w-4 text-[#D97706]" />
                Chosen Stays ({stopHotels.length})
              </h3>
              <ul className="space-y-1.5">
                {stopHotels.map((hotel) => (
                  <li
                    key={hotel.id}
                    className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#FAFAF8] px-3 py-2 border border-[#E7E5E0]"
                  >
                    <span className="font-medium text-slate-800 truncate">
                      {hotel.name}
                    </span>
                    <Badge variant="accent">
                      {formatOnboardingCurrency(
                        hotel.pricePerNight,
                        state.budget.currency
                      )}
                      /night
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {stopRestaurants.length > 0 && (
            <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <UtensilsCrossed className="h-4 w-4 text-[#0F5C5C]" />
                Selected Restaurants ({stopRestaurants.length})
              </h3>
              <ul className="space-y-1.5">
                {stopRestaurants.map((rest) => (
                  <li
                    key={rest.id}
                    className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#FAFAF8] px-3 py-2 border border-[#E7E5E0]"
                  >
                    <span className="font-medium text-slate-800 truncate">
                      {rest.name}
                    </span>
                    <Badge variant="primary">{rest.cuisine}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Named Members (if any) */}
      {state.memberNames.length > 0 && (
        <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0F5C5C]" />
            Named Travelers ({state.memberNames.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {state.memberNames.map((name, idx) => (
              <Badge key={`${name}-${idx}`} variant="primary">
                {name}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Selected Attractions & Hotels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#0F5C5C]" />
            Selected Attractions &amp; Dining ({selectedAttractions.length})
          </h3>
          {selectedAttractions.length === 0 ? (
            <p className="text-xs text-slate-500">
              No attractions selected yet — you can shortlist anytime in the Places tab.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {selectedAttractions.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#FAFAF8] px-3 py-2 border border-[#E7E5E0]"
                >
                  <span className="font-medium text-slate-800 truncate">
                    {item.name}
                  </span>
                  <Badge variant="primary">{item.category}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Hotel className="h-4 w-4 text-[#D97706]" />
            Selected Hotels ({selectedHotels.length})
          </h3>
          {selectedHotels.length === 0 ? (
            <p className="text-xs text-slate-500">
              No hotels selected yet — you can compare stays anytime in the Hotels tab.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {selectedHotels.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#FAFAF8] px-3 py-2 border border-[#E7E5E0]"
                >
                  <span className="font-medium text-slate-800 truncate">
                    {item.name}
                  </span>
                  <Badge variant="accent">
                    {formatOnboardingCurrency(
                      item.estimatedPrice,
                      state.budget.currency
                    )}
                    /night
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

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
          loading={submitting}
          onClick={onFinish}
          leftIcon={<LayoutDashboard className="h-4 w-4" />}
        >
          Go Dashboard
        </Button>
      </div>
    </Card>
  );
};
