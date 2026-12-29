export function validateTrip(body) {
  const destination =
    typeof body?.destination === "string" ? body.destination.trim() : "";
  const days = Number(body?.noOfDays);
  const dailyBudget = Number(body?.budgetPerDay);
  const generatedPlan = body?.generatedPlan;
  const isJsonObject =
    generatedPlan !== null &&
    typeof generatedPlan === "object" &&
    !Array.isArray(generatedPlan);

  if (
    !destination ||
    destination.length > 160 ||
    !Number.isInteger(days) ||
    days < 1 ||
    days > 30 ||
    !Number.isInteger(dailyBudget) ||
    dailyBudget < 100 ||
    dailyBudget > 1000000 ||
    !isJsonObject
  ) {
    return null;
  }

  return {
    destination,
    days,
    dailyBudget,
    budgetTier:
      typeof body.budgetTier === "string"
        ? body.budgetTier.slice(0, 24)
        : "budget",
    budgetTitle:
      typeof body.budgetTitle === "string"
        ? body.budgetTitle.slice(0, 60)
        : "Travel budget",
    travelerType:
      typeof body.travelerType === "string"
        ? body.travelerType.slice(0, 24)
        : "solo",
    planSource:
      typeof body.planSource === "string"
        ? body.planSource.slice(0, 80)
        : "TripBuddy itinerary",
    generatedPlan,
    legacyImportId:
      typeof body.legacyImportId === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        body.legacyImportId
      )
        ? body.legacyImportId
        : null,
  };
}
