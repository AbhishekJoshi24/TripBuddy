function cleanGeminiText(text) {
  if (!text) return "";
  return text.replace(/```json|```/g, "").trim();
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timeout);
  }
}

async function fetchModels(apiVersion, apiKey) {
  const response = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/${apiVersion}/models?key=${apiKey}`
  );
  if (!response.ok) return [];

  const data = await response.json();
  const models = data?.models || [];

  return models
    .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
    .map((m) => (m.name || "").replace("models/", ""))
    .filter(Boolean);
}

async function generateWithModel({ model, apiVersion, apiKey, prompt }) {
  const response = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/${apiVersion}/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    return { ok: false, error: `Model ${model} (${apiVersion}) -> ${response.status}: ${errorText}` };
  }

  const data = await response.json();
  return { ok: true, data };
}

export function buildGeminiPrompt(payload) {
  return `You are a travel planner. Generate a useful day-wise itinerary as valid JSON only.

Input:
${JSON.stringify(payload, null, 2)}

Return JSON with this exact shape:
{
  "destination": "",
  "days": 0,
  "travelerType": "",
  "budgetTier": "",
  "currency": "INR",
  "dailyBudget": 0,
  "estimatedTotalBudget": 0,
  "staySuggestion": "",
  "flightEstimate": {
    "route": "",
    "priceRange": "",
    "bestBookingWindow": "",
    "notes": ""
  },
  "suggestedHotel": {
    "name": "",
    "rating": 0,
    "address": "",
    "priceRangePerNight": ""
  },
  "recommendedHotels": [
    {
      "name": "",
      "rating": 0,
      "area": "",
      "priceRangePerNight": "",
      "whyRecommended": ""
    }
  ],
  "highlights": ["", "", ""],
  "summary": "",
  "daysPlan": [
    {
      "day": 1,
      "title": "",
      "whereToStay": "",
      "whereToGo": "",
      "famousPlaces": ["", "", ""],
      "hiddenPlaces": ["", ""],
      "activities": ["", "", ""],
      "estimatedSpend": 0
    }
  ],
  "tips": ["", "", ""]
}

Rules:
- Keep response strictly valid JSON.
- Include realistic famous places and hidden gems for each day.
- Include one highly rated suggestedHotel (rating 4.2 to 4.9).
- Add at least 3 recommendedHotels total with different price ranges.
- Add flightEstimate with INR price range.
- Keep per-day budget within given budgetPerDay.`;
}

export async function generateTripFromGemini(payload) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  const prompt = buildGeminiPrompt(payload);
  const apiVersions = ["v1", "v1beta"];
  const preferredModels = [
    "gemini-2.0-flash",
    "gemini-2.0-flash-001",
    "gemini-1.5-flash",
    "gemini-1.5-pro",
  ];

  if (!apiKey) {
    return {
      ok: false,
      message: "Missing API Key",
      prompt,
    };
  }

  try {
    let data = null;
    let lastErrorMessage = "Failed to call Gemini API.";

    for (const apiVersion of apiVersions) {
      const availableModels = await fetchModels(apiVersion, apiKey);
      const prioritizedAvailable = preferredModels.filter((m) => availableModels.includes(m));
      const fallbackAvailable = availableModels.filter((m) => !prioritizedAvailable.includes(m));
      const modelsToTry = [...prioritizedAvailable, ...fallbackAvailable].slice(0, 2);

      for (const model of modelsToTry) {
        const result = await generateWithModel({ model, apiVersion, apiKey, prompt });
        if (result.ok) {
          data = result.data;
          break;
        }
        lastErrorMessage = result.error;
      }

      if (data) {
        break;
      }

      if (!availableModels.length) {
        // If listModels is blocked/unavailable, try a small static fallback.
        for (const fallbackModel of preferredModels.slice(0, 2)) {
          const result = await generateWithModel({
            model: fallbackModel,
            apiVersion,
            apiKey,
            prompt,
          });
          if (result.ok) {
            data = result.data;
            break;
          }
          lastErrorMessage = result.error;
        }
        if (data) break;
      }
    }

    if (!data) {
      throw new Error(lastErrorMessage);
    }

    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

    let parsed = null;

    try {
      parsed = JSON.parse(cleanGeminiText(text));
    } catch {
      return {
        ok: false,
        message: "Invalid JSON from AI",
        raw: text,
      };
    }

    return { ok: true, data: parsed };

  } catch (error) {
    return {
      ok: false,
      message: error.message,
      prompt,
    };
  }
}