import {
  CalendarDays,
  Clock3,
  Compass,
  Download,
  Landmark,
  MapPin,
  Plane,
  Sparkles,
  Star,
  Train,
  Utensils,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import { downloadItineraryPdf } from "@/lib/itineraryPdf";

const timeSlots = [
  "9:00 AM - 11:30 AM",
  "11:30 AM - 1:00 PM",
  "1:00 PM - 4:00 PM",
  "4:30 PM - 8:00 PM",
];

function getDestinationBanner(destination) {
  const imageId = destination.toLowerCase().includes("beach")
    ? "photo-1507525428034-b723cf961d3e"
    : destination.toLowerCase().includes("mountain")
    ? "photo-1464822759023-fed622ff2c3b"
    : "photo-1519608487953-e999c86e7455";
  return `https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=2000&q=85`;
}

function getActivityImage(seed) {
  const images = [
    "photo-1470770841072-f978cf4d019e",
    "photo-1519608487953-e999c86e7455",
    "photo-1500530855697-b586d89ba3ee",
    "photo-1470252649378-9c29740c9fa8",
  ];
  const imageIndex = Array.from(seed).reduce(
    (total, character) => total + character.charCodeAt(0),
    0
  ) % images.length;
  return `https://images.unsplash.com/${images[imageIndex]}?auto=format&fit=crop&w=800&q=80`;
}

function toSearchUrl(query) {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

function placeInfoLink(place, destination) {
  return toSearchUrl(`${place} travel guide ${destination}`);
}

function getSavedTrip() {
  try {
    const savedData = sessionStorage.getItem("tripbuddy_result");
    return savedData ? JSON.parse(savedData) : null;
  } catch {
    return null;
  }
}

const TripResult = ({ currentUser }) => {
  const location = useLocation();
  const { tripId } = useParams();
  const [remoteTrip, setRemoteTrip] = useState(null);
  const [loadedTripId, setLoadedTripId] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const tripData =
    location.state?.tripData ||
    (remoteTrip?.id === tripId ? remoteTrip : null) ||
    (!tripId && getSavedTrip());
  const isLoadingTrip = Boolean(tripId && !tripData && loadedTripId !== tripId);
  const currentLoadError =
    loadError?.tripId === tripId ? loadError.message : "";

  useEffect(() => {
    if (!tripId || location.state?.tripData) return undefined;

    let active = true;
    apiRequest(`/api/trips/${encodeURIComponent(tripId)}`)
      .then(({ trip }) => {
        if (active) {
          setRemoteTrip(trip);
          setLoadedTripId(tripId);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError({ tripId, message: error.message });
          setLoadedTripId(tripId);
        }
      });

    return () => {
      active = false;
    };
  }, [tripId, location.state?.tripData]);

  const daysPlan = useMemo(() => {
    const rawDays = tripData?.generatedPlan?.daysPlan || [];
    return rawDays.map((day) => {
      const activities = Array.isArray(day.activities)
        ? day.activities.map((item) => (typeof item === "string" ? item : item?.title || item?.name || "Explore spot"))
        : [];

      const famousPlaces = Array.isArray(day.famousPlaces)
        ? day.famousPlaces
        : Array.isArray(day.famousSpots)
        ? day.famousSpots
        : [];

      const hiddenPlaces = Array.isArray(day.hiddenPlaces)
        ? day.hiddenPlaces
        : Array.isArray(day.hiddenGems)
        ? day.hiddenGems
        : [];

      return {
        ...day,
        activities,
        famousPlaces,
        hiddenPlaces,
      };
    });
  }, [tripData]);

  const expenseByDay = useMemo(() => {
    return daysPlan.map((day, idx) => {
      const total = Number(day.estimatedSpend) || Number(tripData?.summary?.dailyBudget) || 0;
      const hotel = Math.round(total * 0.4);
      const food = Math.round(total * 0.3);
      const travel = Math.round(total * 0.2);
      const explore = Math.max(total - hotel - food - travel, 0);
      return {
        day: day.day || idx + 1,
        total,
        hotel,
        food,
        travel,
        explore,
      };
    });
  }, [daysPlan, tripData]);

  const totalExpenseSummary = useMemo(() => {
    return expenseByDay.reduce(
      (acc, day) => {
        acc.hotel += day.hotel;
        acc.food += day.food;
        acc.travel += day.travel;
        acc.explore += day.explore;
        acc.total += day.total;
        return acc;
      },
      { hotel: 0, food: 0, travel: 0, explore: 0, total: 0 }
    );
  }, [expenseByDay]);

  const hotelInfo = useMemo(() => {
    const fromAI = tripData?.generatedPlan?.suggestedHotel || {};
    const city = tripData?.formData?.destination?.split(",")[0] || "City Center";
    const dailyBudget = Number(tripData?.summary?.dailyBudget) || 3000;
    return {
      name: fromAI.name || "A well-reviewed central stay",
      rating: Number(fromAI.rating) > 0 ? Number(fromAI.rating).toFixed(1) : null,
      address: fromAI.address || `Look for a well-connected area in ${city}`,
      priceRangePerNight:
        fromAI.priceRangePerNight ||
        `Aim for a rate that fits your ₹${dailyBudget.toLocaleString("en-IN")} daily budget`,
    };
  }, [tripData]);

  const recommendedHotels = useMemo(() => {
    const list = Array.isArray(tripData?.generatedPlan?.recommendedHotels)
      ? tripData.generatedPlan.recommendedHotels
      : [];

    if (list.length >= 3) return list;

    const city = tripData?.formData?.destination?.split(",")[0] || "City";
    const dailyBudget = Number(tripData?.summary?.dailyBudget) || 3000;
    const nightlyRange = (lower, upper) =>
      `₹${Math.round(dailyBudget * lower).toLocaleString("en-IN")} - ₹${Math.round(dailyBudget * upper).toLocaleString("en-IN")} / night (indicative)`;
    return [
      {
        name: "Boutique hotel in the central area",
        rating: null,
        area: `Central area, ${city}`,
        priceRangePerNight: nightlyRange(0.6, 1),
        whyRecommended: "A comfortable option near city highlights. Check recent reviews and current prices.",
      },
      {
        name: "Well-connected mid-range hotel",
        rating: null,
        area: "Near public transport",
        priceRangePerNight: nightlyRange(0.35, 0.6),
        whyRecommended: "Compare current listings for convenient transport and value.",
      },
      {
        name: "Guesthouse or hostel",
        rating: null,
        area: "Local neighborhood",
        priceRangePerNight: nightlyRange(0.2, 0.35),
        whyRecommended: "A flexible budget option. Check amenities and recent guest feedback.",
      },
    ];
  }, [tripData]);

  const flightEstimate = useMemo(() => {
    const f = tripData?.generatedPlan?.flightEstimate || {};
    return {
      route: f.route || `Your city -> ${tripData?.formData?.destination || "Destination"}`,
      priceRange: f.priceRange || "Live fares vary by origin, dates, and availability",
      bestBookingWindow:
        f.bestBookingWindow || "Compare flexible dates and book directly with an airline",
      notes:
        f.notes ||
        "Add your departure city and travel dates to check current fares.",
    };
  }, [tripData]);

  const topHighlights = useMemo(() => {
    const list = Array.isArray(tripData?.generatedPlan?.highlights)
      ? tripData.generatedPlan.highlights
      : [];
    return list.length ? list : ["Top attractions", "Local experiences", "Balanced daily spending"];
  }, [tripData]);

  const dayPlaceLinks = useMemo(() => {
    const destination = tripData?.formData?.destination || "";
    return daysPlan.map((day) => {
      const famous = (day.famousPlaces || []).map((place) => ({
        name: place,
        url: placeInfoLink(place, destination),
      }));
      const hidden = (day.hiddenPlaces || []).map((place) => ({
        name: place,
        url: placeInfoLink(place, destination),
      }));
      const whereToGo =
        day.whereToGo && typeof day.whereToGo === "string"
          ? { name: day.whereToGo, url: placeInfoLink(day.whereToGo, destination) }
          : null;
      return { famous, hidden, whereToGo };
    });
  }, [daysPlan, tripData]);

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }

  if (isLoadingTrip) {
    return (
      <main className="travel-page flex min-h-screen items-center justify-center px-4 pt-24">
        <p role="status" className="flex items-center gap-3 text-indigo-700 dark:text-indigo-300">
          <span className="route-loader-spinner" aria-hidden="true">✦</span>
          Loading your saved itinerary...
        </p>
      </main>
    );
  }

  if (currentLoadError) {
    return (
      <main className="travel-page flex min-h-screen flex-col items-center justify-center gap-4 px-4 pt-24 text-center">
        <p role="alert" className="text-rose-700 dark:text-rose-300">{currentLoadError}</p>
        <Button asChild variant="outline">
          <Link to="/trips">Back to saved trips</Link>
        </Button>
      </main>
    );
  }

  if (
    typeof tripData?.formData?.destination !== "string" ||
    !tripData.formData.destination.trim()
  ) {
    return <Navigate to="/create-trip" replace />;
  }

  const { generatedPlan, formData } = tripData;
  const summary = tripData.summary || {};
  const destinationCity = formData.destination.split(",")[0];

  return (
    <div className="travel-page pt-16 min-h-screen">
      <section className="relative h-[500px]">
        <img
          src={getDestinationBanner(formData.destination)}
          alt={formData.destination}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute bottom-10 left-8 right-8 text-white">
          <div className="mb-4 flex flex-wrap gap-3">
            <Button
              onClick={() => downloadItineraryPdf(tripData, daysPlan)}
              className="h-10 border border-white/30 bg-white/20 px-5 text-base text-white hover:bg-white/30"
            >
              <Download className="mr-2 h-4 w-4" />
              Download itinerary PDF
            </Button>
            <Button asChild variant="outline" className="h-10 border-white/30 bg-white/20 px-5 text-base text-white hover:bg-white/30">
              <Link to="/create-trip">Plan Another Trip</Link>
            </Button>
          </div>
          <h1 className="text-6xl md:text-7xl font-black leading-tight tracking-tight">
            {destinationCity}
          </h1>
          <p className="text-white/95 text-lg max-w-4xl mt-3 leading-relaxed">
            {generatedPlan?.summary ||
              `This ${formData.noOfDays}-day itinerary for a ${formData.traveler} traveler balances top attractions, local experiences, and realistic daily spending.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {topHighlights.map((item) => (
              <span
                key={item}
                className="px-3 py-1.5 rounded-full bg-white/20 border border-white/35 text-sm font-semibold"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="max-padd-container py-10">
        {tripData.storageWarning && (
          <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {tripData.storageWarning}
          </p>
        )}
        {tripData.planSource && (
          <p className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <span className="font-semibold">{tripData.planSource}.</span>{" "}
            {tripData.planSource === "TripBuddy starter itinerary"
              ? "These are general ideas, not verified local listings. Check opening hours, availability, and prices before traveling."
              : "Review suggested activities and cost estimates before making bookings."}
          </p>
        )}
        <div className="grid lg:grid-cols-[minmax(0,1fr),420px] gap-7">
          <div className="trip-result-card bg-white/90 dark:bg-slate-900/90 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 md:p-7 backdrop-blur-md">
            <h2 className="text-2xl md:text-3xl font-bold mb-6 dark:text-slate-100">Your Daily Plan</h2>

            <div className="space-y-6">
              {daysPlan.map((day, dayIndex) => (
                <div key={day.day || dayIndex}>
                  <h3 className="font-bold text-xl mb-4 dark:text-slate-100">
                    Day {day.day || dayIndex + 1}: {day.title || "City Exploration"}
                  </h3>

                  <div className="space-y-4">
                    <div className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-indigo-50/70 dark:bg-slate-800/60 p-3">
                      <p className="text-base font-semibold text-indigo-800 dark:text-indigo-300">
                        Where to Stay
                      </p>
                      <p className="text-base mt-1 text-gray-700 dark:text-slate-200">
                        {day.whereToStay || generatedPlan?.staySuggestion || `Central area in ${destinationCity}`}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                      <p className="text-base font-semibold text-gray-800 dark:text-slate-100 flex items-center gap-1">
                        <Compass className="w-4 h-4 text-indigo-600" />
                        Where to Go Today
                      </p>
                      {dayPlaceLinks[dayIndex]?.whereToGo ? (
                        <a
                          href={dayPlaceLinks[dayIndex].whereToGo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-base mt-1 text-indigo-700 dark:text-indigo-300 hover:underline block"
                        >
                          {dayPlaceLinks[dayIndex].whereToGo.name}
                        </a>
                      ) : (
                        <p className="text-base mt-1 text-gray-700 dark:text-slate-300">
                          {day.whereToGo || day.title || "City highlights and local experiences"}
                        </p>
                      )}
                    </div>

                    {day.famousPlaces.length > 0 && (
                      <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                        <p className="text-base font-semibold text-gray-800 dark:text-slate-100 flex items-center gap-1">
                          <Landmark className="w-4 h-4 text-emerald-600" />
                          Famous Places
                        </p>
                        <div className="text-base mt-1 text-gray-700 dark:text-slate-300 flex flex-wrap gap-x-2 gap-y-1">
                          {dayPlaceLinks[dayIndex].famous.map((place) => (
                            <a
                              key={place.name}
                              href={place.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-700 dark:text-emerald-300 hover:underline"
                            >
                              {place.name}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {day.hiddenPlaces.length > 0 && (
                      <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                        <p className="text-base font-semibold text-gray-800 dark:text-slate-100 flex items-center gap-1">
                          <Sparkles className="w-4 h-4 text-violet-600" />
                          Hidden Gems
                        </p>
                        <div className="text-base mt-1 text-gray-700 dark:text-slate-300 flex flex-wrap gap-x-2 gap-y-1">
                          {dayPlaceLinks[dayIndex].hidden.map((place) => (
                            <a
                              key={place.name}
                              href={place.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-violet-700 dark:text-violet-300 hover:underline"
                            >
                              {place.name}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {(day.activities.length ? day.activities : ["Explore popular sights", "Try local food"]).map(
                      (activity, idx) => (
                        <div
                          key={`${day.day}-${idx}`}
                          className="border border-gray-200 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-900"
                        >
                          <div className="flex flex-col sm:flex-row gap-3">
                            <a
                              href={placeInfoLink(activity, formData.destination)}
                              target="_blank"
                              rel="noreferrer"
                              className="block"
                            >
                              <img
                                src={getActivityImage(`${formData.destination}-${day.day}-${idx}`)}
                                alt={activity}
                                className="w-full sm:w-56 h-32 shrink-0 rounded-lg object-cover hover:opacity-90 transition"
                              />
                            </a>
                            <div className="flex-1">
                              <a
                                href={placeInfoLink(activity, formData.destination)}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-base dark:text-slate-100 text-indigo-700 dark:text-indigo-300 hover:underline"
                              >
                                {activity}
                              </a>
                              <p className="text-sm text-gray-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                                <Clock3 className="w-3.5 h-3.5" />
                                {timeSlots[idx] || "Flexible timing"}
                              </p>
                              <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                                Estimated spend: ₹{Math.round((day.estimatedSpend || summary.dailyBudget) / Math.max(day.activities.length || 2, 1))}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    )}

                    {expenseByDay[dayIndex] && (
                      <div className="rounded-xl border border-gray-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3">
                        <p className="font-semibold text-base dark:text-slate-100 mb-2">
                          Day {expenseByDay[dayIndex].day} Expense Tracking
                        </p>
                        <div className="grid sm:grid-cols-4 gap-2 text-sm">
                          <div className="bg-white dark:bg-slate-800 rounded-lg p-2 border border-gray-100 dark:border-slate-700">
                            <p className="text-gray-500 dark:text-slate-400">Hotel</p>
                            <p className="font-semibold dark:text-slate-100">₹{expenseByDay[dayIndex].hotel}</p>
                          </div>
                          <div className="bg-white dark:bg-slate-800 rounded-lg p-2 border border-gray-100 dark:border-slate-700">
                            <p className="text-gray-500 dark:text-slate-400">Food</p>
                            <p className="font-semibold dark:text-slate-100">₹{expenseByDay[dayIndex].food}</p>
                          </div>
                          <div className="bg-white dark:bg-slate-800 rounded-lg p-2 border border-gray-100 dark:border-slate-700">
                            <p className="text-gray-500 dark:text-slate-400">Travel</p>
                            <p className="font-semibold dark:text-slate-100">₹{expenseByDay[dayIndex].travel}</p>
                          </div>
                          <div className="bg-white dark:bg-slate-800 rounded-lg p-2 border border-gray-100 dark:border-slate-700">
                            <p className="text-gray-500 dark:text-slate-400">Explore</p>
                            <p className="font-semibold dark:text-slate-100">₹{expenseByDay[dayIndex].explore}</p>
                          </div>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                          Day total: ₹{expenseByDay[dayIndex].total}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="trip-result-card bg-white/90 dark:bg-slate-900/90 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 backdrop-blur-md">
              <h3 className="text-2xl font-bold mb-3 dark:text-slate-100">Flight fare guidance</h3>
              <div className="space-y-2 text-base">
                <p className="flex items-center gap-2 text-gray-700 dark:text-slate-200">
                  <Plane className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold">Route:</span> {flightEstimate.route}
                </p>
                <p className="text-gray-700 dark:text-slate-200">
                  <span className="font-semibold">Price Range:</span> {flightEstimate.priceRange}
                </p>
                <p className="text-gray-700 dark:text-slate-200">
                  <span className="font-semibold">Best Booking:</span> {flightEstimate.bestBookingWindow}
                </p>
                <p className="text-gray-500 dark:text-slate-300">{flightEstimate.notes}</p>
              </div>
            </div>

            <div className="trip-result-card bg-white/90 dark:bg-slate-900/90 border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden backdrop-blur-md">
              <a
                href={toSearchUrl(`${hotelInfo.name} ${hotelInfo.address}`)}
                target="_blank"
                rel="noreferrer"
                className="block"
              >
                <img
                  src={getActivityImage(`${formData.destination}-stay`)}
                  alt="Stay suggestion"
                  className="h-56 w-full object-cover hover:opacity-90 transition"
                />
              </a>
              <div className="p-4">
                <p className="text-xs font-semibold text-indigo-600">WHERE YOU'LL STAY</p>
                <a
                  href={toSearchUrl(`${hotelInfo.name} hotel reviews`)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-2xl mt-1 dark:text-slate-100 text-indigo-700 dark:text-indigo-300 hover:underline block"
                >
                  {hotelInfo.name}
                </a>
                {hotelInfo.rating && (
                  <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                Rating:{" "}
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {hotelInfo.rating}/5
                </span>
                  </p>
                )}
                <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{hotelInfo.address}</p>
                <p className="font-bold mt-3 text-lg dark:text-slate-100">
                  {hotelInfo.priceRangePerNight}
                </p>
                <Button
                  asChild
                  className="mt-3 h-10 px-5 bg-linear-to-r from-indigo-600 to-violet-600 text-white"
                >
                  <a
                    href={toSearchUrl(`${hotelInfo.name} ${hotelInfo.address} stay`)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Explore stays
                  </a>
                </Button>
              </div>
            </div>

            <div className="trip-result-card bg-white/90 dark:bg-slate-900/90 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 backdrop-blur-md">
              <h3 className="text-2xl font-bold mb-3 dark:text-slate-100">Stay types to compare</h3>
              <div className="space-y-3">
                {recommendedHotels.map((hotel) => (
                  <div
                    key={hotel.name}
                    className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3"
                  >
                    <a
                      href={toSearchUrl(`${hotel.name} ${hotel.area} hotel`)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-lg dark:text-slate-100 text-indigo-700 dark:text-indigo-300 hover:underline"
                    >
                      {hotel.name}
                    </a>
                    <p className="text-sm text-gray-600 dark:text-slate-300 mt-1">
                      {Number(hotel.rating) > 0 && (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                          <Star className="w-4 h-4 fill-current" />
                          {Number(hotel.rating).toFixed(1)} •{" "}
                        </span>
                      )}
                      {hotel.area}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-slate-300 mt-1">
                      {hotel.priceRangePerNight}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                      {hotel.whyRecommended}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="trip-result-card bg-white/90 dark:bg-slate-900/90 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 backdrop-blur-md">
              <h3 className="text-2xl font-bold mb-3 dark:text-slate-100">Explore More</h3>
              <div className="space-y-3">
                {topHighlights.slice(0, 3).map((item, idx) => (
                  <a
                    key={item}
                    href={toSearchUrl(`${item} in ${formData.destination}`)}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700"
                  >
                    <img
                      src={getActivityImage(`${formData.destination}-highlight-${idx}`)}
                      alt={item}
                      className="h-40 w-full object-cover hover:scale-[1.02] transition duration-300"
                    />
                    <div className="p-3 bg-white dark:bg-slate-900">
                      <p className="text-base font-semibold text-indigo-700 dark:text-indigo-300 hover:underline">
                        {item}
                      </p>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            <div className="trip-result-card bg-white/90 dark:bg-slate-900/90 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 backdrop-blur-md">
              <h3 className="text-2xl font-bold mb-3 dark:text-slate-100">Trip Overview</h3>
              <div className="space-y-2 text-base">
                <div className="flexBetween">
                  <span className="text-gray-500 dark:text-slate-400 flex items-center gap-1">
                    <Wallet className="w-4 h-4" /> Budget
                  </span>
                  <span className="dark:text-slate-100">{summary.budgetTitle}</span>
                </div>
                <div className="flexBetween">
                  <span className="text-gray-500 dark:text-slate-400">Traveler</span>
                  <span className="capitalize dark:text-slate-100">{formData.traveler}</span>
                </div>
                <div className="flexBetween">
                  <span className="text-gray-500 dark:text-slate-400 flex items-center gap-1">
                    <CalendarDays className="w-4 h-4" /> No of Days
                  </span>
                  <span className="dark:text-slate-100">{formData.noOfDays}</span>
                </div>
                <div className="flexBetween">
                  <span className="text-gray-500 dark:text-slate-400 flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> Location
                  </span>
                  <span className="dark:text-slate-100">{formData.destination}</span>
                </div>
              </div>

              <p className="mt-4 text-base text-gray-600 dark:text-slate-300">
                Estimated total spending for this itinerary is around ₹
                {generatedPlan?.estimatedTotalBudget || summary.totalEstimatedBudget}, including
                major activities and local transport.
              </p>
            </div>

            <div className="bg-white/90 dark:bg-slate-900/90 border border-gray-200 dark:border-slate-800 rounded-2xl p-4 backdrop-blur-md">
              <h3 className="text-2xl font-bold mb-3 dark:text-slate-100">Vacation Expense Summary</h3>
              <div className="space-y-2 text-base">
                <div className="flexBetween">
                  <span className="text-gray-500 dark:text-slate-400 flex items-center gap-1">
                    <Wallet className="w-4 h-4" /> Hotel Stays
                  </span>
                  <span className="font-semibold dark:text-slate-100">₹{totalExpenseSummary.hotel}</span>
                </div>
                <div className="flexBetween">
                  <span className="text-gray-500 dark:text-slate-400 flex items-center gap-1">
                    <Utensils className="w-4 h-4" /> Food
                  </span>
                  <span className="font-semibold dark:text-slate-100">₹{totalExpenseSummary.food}</span>
                </div>
                <div className="flexBetween">
                  <span className="text-gray-500 dark:text-slate-400 flex items-center gap-1">
                    <Train className="w-4 h-4" /> Travel
                  </span>
                  <span className="font-semibold dark:text-slate-100">₹{totalExpenseSummary.travel}</span>
                </div>
                <div className="flexBetween">
                  <span className="text-gray-500 dark:text-slate-400 flex items-center gap-1">
                    <Compass className="w-4 h-4" /> Explore & Tickets
                  </span>
                  <span className="font-semibold dark:text-slate-100">₹{totalExpenseSummary.explore}</span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-slate-700 flexBetween">
                <span className="font-semibold dark:text-slate-100">Entire Trip Total</span>
                <span className="font-extrabold text-indigo-700 dark:text-indigo-300">
                  ₹{totalExpenseSummary.total}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default TripResult;
