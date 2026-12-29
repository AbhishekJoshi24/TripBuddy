import assert from "node:assert/strict";
import test from "node:test";
import { generateLocalTripPlan } from "./tripPlanner.js";

test("offline itinerary matches the requested number of days and budget", () => {
  const plan = generateLocalTripPlan({
    tripPreferences: {
      destination: "Jaipur, India",
      days: 3,
      travelerType: "family",
      budgetTier: "moderate",
      budgetPerDay: 5000,
    },
  });

  assert.equal(plan.daysPlan.length, 3);
  assert.equal(plan.estimatedTotalBudget, 15000);
  assert.deepEqual(
    plan.daysPlan.map((day) => day.estimatedSpend),
    [5000, 5000, 5000]
  );
  assert.match(plan.summary, /rather than verified local listings/);
});
