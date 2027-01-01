import {
  CalendarDays,
  Compass,
  DollarSign,
  Hotel,
  Loader2,
  MapPin,
  Sparkles,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { LOCATIONS } from "@/data/locations";
import { generateTripFromGemini } from "@/lib/gemini";
import { generateLocalTripPlan } from "@/lib/tripPlanner";
import { apiRequest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { gsap } from "gsap";

const BUDGET_OPTIONS = [
  { id: "budget", title: "Budget Friendly", price: "₹", dailyBudget: 3000 },
  { id: "moderate", title: "Moderate", price: "₹₹", dailyBudget: 7000 },
  { id: "luxury", title: "Luxury", price: "₹₹₹", dailyBudget: 15000 },
];

const TRAVELERS = [
  { id: "solo", title: "Solo Traveler", note: "Exploring at your own pace" },
  { id: "couple", title: "Couple", note: "Romantic getaways" },
  { id: "friends", title: "Group/Friends", note: "Fun and social trips" },
  { id: "family", title: "Family", note: "Kid-friendly experiences" },
];

const defaultForm = {
  destination: "",
  noOfDays: 2,
  budget: "budget",
  customBudgetPerDay: "",
  traveler: "solo",
};

const CreateTrip = ({ currentUser }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState(defaultForm);
  const [error, setError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [geminiError, setGeminiError] = useState("");
  const dropdownRef = useRef(null);
  const containerRef = useRef(null);
  const stepContentRef = useRef(null);

  const filteredPlaces = useMemo(() => {
    if (!query) return LOCATIONS.slice(0, 30);
    return LOCATIONS.filter((place) =>
      place.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 30);
  }, [query]);

  const selectedBudget = useMemo(
    () => BUDGET_OPTIONS.find((item) => item.id === formData.budget),
    [formData.budget]
  );

  const finalDailyBudget =
    Number(formData.customBudgetPerDay) > 0
      ? Number(formData.customBudgetPerDay)
      : selectedBudget.dailyBudget;

  const totalEstimatedBudget = Number(formData.noOfDays) * finalDailyBudget;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".planner-shell, .planner-widget",
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: "power3.out" }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!stepContentRef.current) return;
    gsap.fromTo(
      stepContentRef.current,
      { y: 14, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, ease: "power2.out" }
    );
  }, [step]);

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }

  const goNext = () => {
    setError("");
    if (step === 1 && (!formData.destination || Number(formData.noOfDays) < 1)) {
      setError("Please select destination and valid trip days.");
      return;
    }
    if (
      step === 2 &&
      formData.customBudgetPerDay !== "" &&
      (!Number.isFinite(Number(formData.customBudgetPerDay)) ||
        Number(formData.customBudgetPerDay) < 100 ||
        Number(formData.customBudgetPerDay) > 1000000)
    ) {
      setError("Enter a daily budget between ₹100 and ₹10,00,000.");
      return;
    }
    setStep((prev) => Math.min(prev + 1, 4));
  };

  const goBack = () => {
    setError("");
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const payloadForGemini = {
    tripPreferences: {
      destination: formData.destination,
      days: Number(formData.noOfDays),
      travelerType: formData.traveler,
      budgetTier: formData.budget,
      currency: "INR",
      budgetPerDay: finalDailyBudget,
      estimatedTotalBudget: totalEstimatedBudget,
    },
    outputRequirement: {
      includeStay: true,
      includeActivities: true,
      includePerDayBudget: true,
      maxActivitiesPerDay: 3,
    },
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setGeminiError("");
    try {
      let response;
      try {
        response = await generateTripFromGemini(payloadForGemini);
      } catch (generationError) {
        response = {
          ok: false,
          message:
            generationError instanceof Error
              ? generationError.message
              : "The AI planner is unavailable.",
        };
      }

      const hasUsableAIPlan =
        response.ok &&
        Array.isArray(response.data?.daysPlan) &&
        response.data.daysPlan.length > 0;
      const generatedPlan = hasUsableAIPlan
        ? response.data
        : generateLocalTripPlan(payloadForGemini);
      const newTrip = {
        generatedPlan,
        planSource: hasUsableAIPlan ? "AI itinerary" : "TripBuddy starter itinerary",
        destination: formData.destination,
        noOfDays: Number(formData.noOfDays),
        budgetPerDay: finalDailyBudget,
        budgetTitle: selectedBudget.title,
        budgetTier: formData.budget,
        travelerType: formData.traveler,
      };

      const { trip: savedTrip } = await apiRequest("/api/trips", {
        method: "POST",
        body: newTrip,
      });

      try {
        sessionStorage.setItem("tripbuddy_result", JSON.stringify(savedTrip));
      } catch (storageError) {
        console.warn("Trip saved to your account but not this browser:", storageError);
      }
      navigate(`/trip-result/${savedTrip.id}`, {
        state: { tripData: savedTrip },
      });
    } catch (generationError) {
      setGeminiError(
        generationError instanceof Error
          ? generationError.message
          : "We couldn't create your trip. Please try again."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="travel-page max-padd-container pt-24 pb-10 min-h-screen"
    >
      <div className="grid xl:grid-cols-[minmax(0,1fr),320px] gap-5">
        <div className="planner-shell w-full bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white dark:border-slate-700 overflow-hidden">
          <div className="h-2 bg-indigo-100 w-full">
            <div
              className="h-full bg-linear-to-r from-indigo-600 to-violet-600 transition-all duration-500"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>

          <div className="p-6 sm:p-10">
            <div className="flex items-center justify-between gap-2 mb-8">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4].map((s) => (
                  <div
                    key={s}
                    className={`h-2 rounded-full ${
                      step === s
                        ? "w-8 bg-indigo-600"
                        : step > s
                        ? "w-2 bg-indigo-600"
                        : "w-2 bg-gray-200"
                    }`}
                  />
                ))}
              </div>
              <div className="text-xs sm:text-sm text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-full px-3 py-1 font-semibold">
                Step {step} of 4
              </div>
            </div>

            <div ref={stepContentRef}>
              {step === 1 && (
                <div>
                  <h3 className="text-2xl font-extrabold mb-2 dark:text-slate-100">Choose destination and duration</h3>
                  <p className="text-gray-500 dark:text-slate-300 mb-6">Use the dropdown search from 200+ demo locations.</p>

                  <label className="block text-sm font-medium mb-2 dark:text-slate-200">Destination</label>
                  <div className="relative mb-5" ref={dropdownRef}>
                    <MapPin className="absolute top-3 left-3 w-4 h-4 text-gray-400 dark:text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search city or state..."
                      value={query || formData.destination}
                      onFocus={() => setIsOpen(true)}
                      onChange={(e) => {
                        const value = e.target.value;
                        setQuery(value);
                        setFormData({ ...formData, destination: value });
                        setIsOpen(true);
                      }}
                      className="w-full border border-gray-200 dark:border-slate-600 dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 p-2.5 pl-9 rounded-xl outline-none focus:ring-2 focus:ring-indigo-200"
                    />

                    {isOpen && (
                      <div className="absolute w-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 mt-1 rounded-xl max-h-56 overflow-y-auto z-10 shadow-lg">
                        {filteredPlaces.map((place) => (
                          <button
                            key={place}
                            type="button"
                            onClick={() => {
                              setQuery(place);
                              setFormData({ ...formData, destination: place });
                              setIsOpen(false);
                            }}
                            className="w-full text-left p-2 text-gray-800 dark:text-slate-100 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {place}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <label className="block text-sm font-medium mb-2">How many days?</label>
                  <div className="relative">
                    <CalendarDays className="absolute top-3 left-3 w-4 h-4 text-gray-400" />
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={formData.noOfDays}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          noOfDays: Math.min(30, Math.max(1, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-full border border-gray-200 p-2.5 pl-9 rounded-xl outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h3 className="text-2xl font-extrabold mb-2 dark:text-slate-100">Select your budget level</h3>
                  <p className="text-gray-500 mb-6">Choose a comfortable daily range, or enter your own.</p>
                  <div className="grid sm:grid-cols-3 gap-4">
                    {BUDGET_OPTIONS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, budget: item.id })}
                        className={`planner-choice border rounded-2xl p-5 text-left transition cursor-pointer shadow-sm dark:bg-slate-800/80 dark:text-slate-100 ${
                          formData.budget === item.id
                            ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/60"
                            : "border-gray-200 bg-white/80 hover:border-indigo-200 dark:border-slate-700"
                        }`}
                      >
                        <DollarSign className="text-indigo-600 mb-3" />
                        <p className="text-lg font-extrabold text-gray-900">{item.price}</p>
                        <p className="text-sm font-medium text-gray-700">{item.title}</p>
                        <p className="text-xs text-gray-500 mt-1">~₹{item.dailyBudget} per day</p>
                      </button>
                    ))}
                  </div>

                  <div className="mt-5">
                    <label className="block text-sm font-medium mb-2 dark:text-slate-200">
                      Your exact budget per day (optional)
                    </label>
                    <input
                      type="number"
                      min={100}
                      max={1000000}
                      step={100}
                      value={formData.customBudgetPerDay}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          customBudgetPerDay: e.target.value,
                        })
                      }
                      placeholder={`Default from ${selectedBudget.title}: ₹${selectedBudget.dailyBudget}`}
                      className="w-full border border-gray-200 dark:border-slate-600 dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-400 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h3 className="text-2xl font-extrabold mb-2 dark:text-slate-100">Choose traveler type</h3>
                  <p className="text-gray-500 mb-6">We tailor activities and stay style for this group.</p>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {TRAVELERS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, traveler: item.id })}
                        className={`planner-choice border rounded-2xl p-5 text-left transition cursor-pointer shadow-sm dark:bg-slate-800/80 dark:text-slate-100 ${
                          formData.traveler === item.id
                            ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/60"
                            : "border-gray-200 bg-white/80 hover:border-indigo-200 dark:border-slate-700"
                        }`}
                      >
                        <Users className="text-indigo-600 mb-3" />
                        <p className="font-semibold text-gray-900">{item.title}</p>
                        <p className="text-xs text-gray-500 mt-1">{item.note}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <h3 className="text-2xl font-extrabold mb-2 dark:text-slate-100">Trip summary & itinerary</h3>
                  <p className="text-gray-500 mb-6">Review details and generate a full itinerary.</p>

                  <div className="grid md:grid-cols-2 gap-4 mb-5">
                    <div className="border border-gray-200 rounded-2xl p-4 bg-white">
                      <p className="text-xs text-gray-500">Destination</p>
                      <p className="font-semibold">{formData.destination}</p>
                    </div>
                    <div className="border border-gray-200 rounded-2xl p-4 bg-white">
                      <p className="text-xs text-gray-500">Days</p>
                      <p className="font-semibold">{formData.noOfDays} days</p>
                    </div>
                    <div className="border border-gray-200 rounded-2xl p-4 bg-white">
                      <p className="text-xs text-gray-500">Traveler</p>
                      <p className="font-semibold capitalize">{formData.traveler}</p>
                    </div>
                    <div className="border border-gray-200 rounded-2xl p-4 bg-white">
                      <p className="text-xs text-gray-500">Budget</p>
                      <p className="font-semibold">
                        {selectedBudget.title} (~₹{finalDailyBudget}/day, total ~₹
                        {totalEstimatedBudget})
                      </p>
                    </div>
                  </div>

                  <div className="border border-indigo-100 bg-indigo-50 rounded-2xl p-4 mb-5">
                    <p className="font-semibold text-indigo-900 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      Final output includes stay, activities, and per-day spending
                    </p>
                    <p className="text-indigo-800 mt-2">
                      We&apos;ll make a day-by-day plan with a stay area and spending guide.
                      If AI planning is unavailable, a useful starter itinerary is ready offline.
                      Your saved plan will appear under My Trips.
                    </p>
                  </div>

                  <Button
                    onClick={handleGenerate}
                    className="h-11 px-6 bg-linear-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700"
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="animate-spin" />
                        Planning your getaway...
                      </>
                    ) : (
                      "Create my itinerary"
                    )}
                  </Button>

                  {geminiError && (
                    <div className="mt-4 p-4 border border-amber-200 bg-amber-50 rounded-xl">
                      <p className="text-amber-700 text-sm">{geminiError}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {error && <p className="text-sm text-red-500 mt-4">{error}</p>}

            <div className="flex justify-between mt-8">
              <Button
                variant="outline"
                onClick={goBack}
                disabled={step === 1}
                className="h-10 px-5"
              >
                Back
              </Button>
              {step < 4 ? (
                <Button
                  onClick={goNext}
                  className="h-10 px-5 bg-linear-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700"
                >
                  Continue
                </Button>
              ) : (
                <span />
              )}
            </div>
          </div>
        </div>

        <div className="planner-widget space-y-4">
          <div className="bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-white dark:border-slate-700 shadow-xl p-4">
            <p className="text-xs text-gray-500">Trip Engine</p>
            <p className="text-xl font-extrabold text-gray-900">Live Summary</p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flexBetween">
                <span className="text-gray-500 flex items-center gap-1">
                  <MapPin className="w-4 h-4" /> Location
                </span>
                <span className="font-semibold">{formData.destination || "-"}</span>
              </div>
              <div className="flexBetween">
                <span className="text-gray-500 flex items-center gap-1">
                  <CalendarDays className="w-4 h-4" /> Days
                </span>
                <span className="font-semibold">{formData.noOfDays}</span>
              </div>
              <div className="flexBetween">
                <span className="text-gray-500 flex items-center gap-1">
                  <Wallet className="w-4 h-4" /> Daily Budget
                </span>
                <span className="font-semibold">₹{finalDailyBudget}</span>
              </div>
            </div>
          </div>

          <div className="planner-widget bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl border border-white dark:border-slate-700 shadow-xl p-4">
            <p className="font-semibold text-gray-900">What you'll get</p>
            <div className="mt-3 space-y-2 text-sm text-gray-600">
              <p className="flex items-center gap-2">
                <Hotel className="w-4 h-4 text-indigo-600" />
                Recommended stay area and hotel style
              </p>
              <p className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-indigo-600" />
                Per-day activities and attraction ideas
              </p>
              <p className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-indigo-600" />
                Cost split for each day
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateTrip;