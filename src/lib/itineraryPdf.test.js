import assert from "node:assert/strict";
import test from "node:test";
import { createItineraryPdf } from "./itineraryPdf.js";

test("creates a valid one-page PDF with trip summary and day plan", () => {
  const pdf = createItineraryPdf(
    {
      formData: { destination: "Pondicherry", noOfDays: 2, traveler: "friends" },
      summary: { dailyBudget: 3000, totalEstimatedBudget: 6000 },
      generatedPlan: { summary: "A relaxed coastal escape." },
    },
    [
      {
        day: 1,
        title: "Beach and cafes",
        whereToStay: "White Town",
        activities: ["Promenade Beach"],
        estimatedSpend: 2500,
      },
    ]
  );

  assert.match(pdf, /^%PDF-1\.4/);
  assert.match(pdf, /\/Count 1/);
  assert.match(pdf, /Pondicherry/);
  assert.match(pdf, /Promenade Beach/);
  assert.match(pdf, /%%EOF$/);
});

test("escapes PDF text and adds pages for long itineraries", () => {
  const pdf = createItineraryPdf(
    {
      formData: { destination: "São Paulo", noOfDays: 55, traveler: "solo" },
      generatedPlan: { summary: "A long trip (with options) and a backslash \\." },
    },
    Array.from({ length: 55 }, (_, index) => ({
      day: index + 1,
      title: `Day ${index + 1}`,
      activities: ["Visit a market (then explore)"],
    }))
  );

  assert.match(pdf, /\/Count [2-9]/);
  assert.match(pdf, /Sao Paulo/);
  assert.ok(pdf.includes(String.raw`market \(then explore\)`));
  assert.ok(pdf.includes(String.raw`backslash \\.`));
});
