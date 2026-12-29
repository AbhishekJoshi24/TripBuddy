export async function apiRequest(path, { method = "GET", body } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers["X-TripBuddy-Request"] = "1";
  }

  let response;
  try {
    response = await fetch(path, {
      method,
      credentials: "same-origin",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "TripBuddy's server is not reachable. Please try again in a moment."
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    if (response.status === 502 || response.status === 503) {
      throw new Error(
        "TripBuddy's API is unavailable. Check that the database is configured and the server is running."
      );
    }
    throw new Error("TripBuddy's server returned an invalid response.");
  }

  if (!response.ok) {
    const error = new Error(data.error || "Your request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return data;
}
