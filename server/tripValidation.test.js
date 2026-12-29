import assert from "node:assert/strict";
import test from "node:test";
import { validateTrip } from "./tripValidation.js";

const validTrip = {
  destination: " Jaipur, India ",
  noOfDays: 3,
  budgetPerDay: 5000,
  generatedPlan: { daysPlan: [{ day: 1 }] },
};

test("valid trip details are normalized for storage", () => {
  const trip = validateTrip(validTrip);
  assert.equal(trip.destination, "Jaipur, India");
  assert.equal(trip.days, 3);
  assert.equal(trip.dailyBudget, 5000);
  assert.equal(trip.travelerType, "solo");
});

test("trip storage rejects invalid durations, budgets, and plans", () => {
  assert.equal(validateTrip({ ...validTrip, noOfDays: 31 }), null);
  assert.equal(validateTrip({ ...validTrip, budgetPerDay: 99 }), null);
  assert.equal(validateTrip({ ...validTrip, generatedPlan: [] }), null);
  assert.equal(validateTrip({ ...validTrip, destination: " " }), null);
});

test("legacy import ids are retained only when they are UUIDs", () => {
  const valid = validateTrip({
    ...validTrip,
    legacyImportId: "d9428888-122b-4c7b-8c3b-7f6d8d194a2e",
  });
  const invalid = validateTrip({ ...validTrip, legacyImportId: "not-an-id" });
  assert.equal(valid.legacyImportId, "d9428888-122b-4c7b-8c3b-7f6d8d194a2e");
  assert.equal(invalid.legacyImportId, null);
});
