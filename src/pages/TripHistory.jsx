import { useEffect, useState } from "react";
import { CalendarDays, LoaderCircle, MapPin, Plane, Wallet } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";

const TripHistory = ({ currentUser }) => {
  const [trips, setTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const location = useLocation();

  useEffect(() => {
    let active = true;
    apiRequest("/api/trips")
      .then(({ trips: savedTrips }) => {
        if (active) setTrips(savedTrips);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!currentUser) return <Navigate to="/auth" replace />;

  return (
    <main className="travel-page min-h-screen px-4 pb-14 pt-28 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
              <Plane className="h-4 w-4" />
              YOUR TRAVEL JOURNAL
            </p>
            <h1 className="text-4xl font-black text-gray-900 dark:text-slate-100">
              Saved trips
            </h1>
            <p className="mt-2 text-gray-600 dark:text-slate-300">
              Your itineraries are saved to your account, ready for your next look.
            </p>
          </div>
          <Button
            asChild
            className="bg-linear-to-r from-indigo-600 to-violet-600 text-white"
          >
            <Link to="/create-trip">Plan a new trip</Link>
          </Button>
        </div>

        {location.state?.importWarning && (
          <p
            role="alert"
            className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {location.state.importWarning}
          </p>
        )}

        {isLoading && (
          <div
            role="status"
            className="flex items-center justify-center gap-3 rounded-2xl border border-indigo-100 bg-white/80 p-10 text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-300"
          >
            <LoaderCircle className="h-5 w-5 animate-spin" />
            Loading your saved trips...
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800"
          >
            {error}
          </p>
        )}

        {!isLoading && !error && trips.length === 0 && (
          <div className="rounded-3xl border border-indigo-100 bg-white/80 px-6 py-14 text-center shadow-lg dark:border-slate-700 dark:bg-slate-900/80">
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 dark:bg-slate-800 dark:text-indigo-300">
              <Plane className="h-6 w-6" />
            </span>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
              Your next story starts here
            </h2>
            <p className="mx-auto mt-2 max-w-md text-gray-600 dark:text-slate-300">
              Create a trip and it will be waiting here whenever you come back.
            </p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {trips.map((trip) => (
            <Link
              key={trip.id}
              to={`/trip-result/${trip.id}`}
              state={{ tripData: trip }}
              className="group rounded-2xl border border-indigo-100 bg-white/85 p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-slate-700 dark:bg-slate-900/85"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">
                    {trip.formData.destination}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                    {trip.planSource}
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-slate-800 dark:text-indigo-300">
                  {trip.formData.traveler}
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 text-sm text-gray-600 dark:text-slate-300">
                <span className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-indigo-600" />
                  {trip.formData.noOfDays} days
                </span>
                <span className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-indigo-600" />
                  ₹{Number(trip.summary.dailyBudget).toLocaleString("en-IN")}/day
                </span>
                <span className="col-span-2 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-indigo-600" />
                  {new Date(trip.createdAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
              <p className="mt-4 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                Open itinerary →
              </p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
};

export default TripHistory;
