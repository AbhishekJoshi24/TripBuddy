const dayIdeas = [
  {
    title: "Get your bearings",
    whereToGo: "Explore the central neighborhood and local streets",
    activities: [
      "Take a relaxed orientation walk around the city center",
      "Visit a major landmark or museum that interests you",
      "Try a local specialty at a neighborhood restaurant",
    ],
  },
  {
    title: "Local culture and food",
    whereToGo: "Spend the day around a market and cultural district",
    activities: [
      "Browse a local market and sample regional snacks",
      "Choose a museum, gallery, or cultural experience",
      "Watch the sunset from a well-reviewed public viewpoint",
    ],
  },
  {
    title: "A slower side of the city",
    whereToGo: "Discover a quieter neighborhood beyond the main sights",
    activities: [
      "Visit a garden, waterfront, or other open public space",
      "Explore independent shops and cafes at your own pace",
      "Enjoy a relaxed dinner featuring regional cuisine",
    ],
  },
  {
    title: "Favorite finds and flexible time",
    whereToGo: "Return to a favorite area or explore a nearby district",
    activities: [
      "Revisit a place you enjoyed or discover a nearby attraction",
      "Leave room for a guided tour or an unplanned detour",
      "Wrap up with a memorable local meal",
    ],
  },
];

export function generateLocalTripPlan(payload) {
  const preferences = payload.tripPreferences;
  const destination = preferences.destination;
  const city = destination.split(",")[0].trim();
  const days = Number(preferences.days);
  const dailyBudget = Number(preferences.budgetPerDay);
  const totalBudget = dailyBudget * days;

  return {
    destination,
    days,
    travelerType: preferences.travelerType,
    budgetTier: preferences.budgetTier,
    currency: "INR",
    dailyBudget,
    estimatedTotalBudget: totalBudget,
    staySuggestion: `Look for well-reviewed accommodation in a central, well-connected area of ${city}.`,
    suggestedHotel: {
      name: "Stay in a well-reviewed central accommodation",
      rating: 0,
      address: `Choose a location convenient for your plans in ${city}`,
      priceRangePerNight: `Choose a rate that fits your ₹${dailyBudget.toLocaleString("en-IN")} daily budget`,
    },
    recommendedHotels: [],
    flightEstimate: {
      route: `Add your departure city when checking flights to ${destination}`,
      priceRange: "Live fares vary by origin, dates, and availability",
      bestBookingWindow: "Compare flexible dates and book directly with an airline",
      notes: "No departure city or travel dates were provided, so a fare quote is not available.",
    },
    highlights: ["Local culture", "Regional food", "Flexible sightseeing"],
    summary: `A flexible ${days}-day starter itinerary for ${city}. These are general ideas rather than verified local listings; check opening hours, transport, and prices before you go.`,
    daysPlan: Array.from({ length: days }, (_, index) => {
      const ideas = dayIdeas[index % dayIdeas.length];
      return {
        day: index + 1,
        title: ideas.title,
        whereToStay: `Central, well-connected area of ${city}`,
        whereToGo: `${ideas.whereToGo} in ${city}`,
        famousPlaces: [],
        hiddenPlaces: [],
        activities: ideas.activities,
        estimatedSpend: dailyBudget,
      };
    }),
    tips: [
      "Check current opening hours and ticket requirements before visiting.",
      "Use local transport and compare fares before booking.",
      "Keep a portion of your daily budget aside for meals and unexpected costs.",
    ],
  };
}
