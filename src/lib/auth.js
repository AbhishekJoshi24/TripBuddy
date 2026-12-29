import { apiRequest } from "./api";

export async function getCurrentUser() {
  try {
    const response = await apiRequest("/api/auth/me");
    return response.user;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export function registerUser(payload) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: payload,
  });
}

export function signIn(payload) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: payload,
  });
}

export function signOut() {
  return apiRequest("/api/auth/logout", { method: "POST" });
}

export function getLegacyTrip() {
  for (const storageName of ["sessionStorage", "localStorage"]) {
    try {
      const storage = window[storageName];
      const saved = storage.getItem("tripbuddy_result");
      const trip = saved ? JSON.parse(saved) : null;
      if (typeof trip?.formData?.destination === "string" && trip.generatedPlan) {
        return trip;
      }
    } catch {
      continue;
    }
  }
  return null;
}

export async function importLegacyTrip(trip) {
  const days = Number(trip.formData.noOfDays);
  const budgetTitleByTier = {
    budget: "Budget Friendly",
    moderate: "Moderate",
    luxury: "Luxury",
  };
  const calculatedDailyBudget =
    Number(trip.generatedPlan.dailyBudget) ||
    Number(trip.summary?.dailyBudget) ||
    Math.round(
      (trip.generatedPlan.daysPlan || []).reduce(
        (total, day) => total + (Number(day.estimatedSpend) || 0),
        0
      ) / Math.max(days, 1)
    ) ||
    3000;

  const serializedTrip = JSON.stringify(trip);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(serializedTrip)
  );
  const fingerprint = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  let legacyImportId;
  try {
    const previousFingerprint = localStorage.getItem(
      "tripbuddy_legacy_import_fingerprint"
    );
    legacyImportId =
      previousFingerprint === fingerprint
        ? localStorage.getItem("tripbuddy_legacy_import_id")
        : null;
    if (!legacyImportId) {
      legacyImportId = crypto.randomUUID();
      localStorage.setItem("tripbuddy_legacy_import_id", legacyImportId);
      localStorage.setItem("tripbuddy_legacy_import_fingerprint", fingerprint);
    }
  } catch {
    legacyImportId = crypto.randomUUID();
  }

  return apiRequest("/api/trips/import", {
    method: "POST",
    body: {
      destination: trip.formData.destination,
      noOfDays: days,
      budgetPerDay: calculatedDailyBudget,
      budgetTier: trip.summary?.budgetTier || trip.formData.budget || "budget",
      budgetTitle:
        trip.summary?.budgetTitle ||
        budgetTitleByTier[trip.formData.budget] ||
        "Travel budget",
      travelerType:
        trip.formData.traveler || trip.generatedPlan.travelerType || "solo",
      generatedPlan: trip.generatedPlan,
      legacyImportId,
    },
  });
}

export function clearLegacyCredentials() {
  try {
    localStorage.removeItem("tripbuddy_users");
    localStorage.removeItem("tripbuddy_session");
  } catch {
    // The server session remains valid if this browser cannot clear old demo data.
  }
}
