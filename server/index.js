import "dotenv/config";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { migrateDatabase, pool } from "./db.js";
import { validateTrip } from "./tripValidation.js";

const app = express();
const port = Number(process.env.PORT) || 3001;
const sessionSecret = process.env.SESSION_SECRET;
const sessionCookie = "tripbuddy_session";
const isProduction = process.env.NODE_ENV === "production";

if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error("SESSION_SECRET must contain at least 32 characters.");
}

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        connectSrc: ["'self'", "https://generativelanguage.googleapis.com"],
        fontSrc: ["'self'", "data:"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", "data:", "https:"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
      },
    },
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Try again in 15 minutes." },
});

const userRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

function isValidEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function safeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

function setSessionCookie(res, userId) {
  const token = jwt.sign({ sub: userId }, sessionSecret, { expiresIn: "7d" });
  res.cookie(sessionCookie, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function requireSession(req, res, next) {
  const token = req.cookies[sessionCookie];
  if (!token) {
    return res.status(401).json({ error: "Please sign in to continue." });
  }

  try {
    const session = jwt.verify(token, sessionSecret, { algorithms: ["HS256"] });
    req.userId = session.sub;
    return next();
  } catch {
    res.clearCookie(sessionCookie, { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/" });
    return res.status(401).json({ error: "Your session expired. Please sign in again." });
  }
}

function requireSameSiteRequest(req, res, next) {
  if (
    req.get("x-tripbuddy-request") !== "1" ||
    !req.is("application/json")
  ) {
    return res.status(403).json({ error: "This request could not be verified." });
  }
  return next();
}

function mapTrip(row) {
  return {
    id: row.id,
    generatedPlan: row.generated_plan,
    formData: {
      destination: row.destination,
      noOfDays: row.no_of_days,
      budget: row.budget_tier,
      traveler: row.traveler_type,
    },
    planSource: row.plan_source,
    summary: {
      dailyBudget: row.budget_per_day,
      totalEstimatedBudget: row.budget_per_day * row.no_of_days,
      budgetTitle: row.budget_title,
      budgetTier: row.budget_tier,
    },
    createdAt: row.created_at,
  };
}

async function insertTrip(userId, trip) {
  const columns = [
    "user_id",
    "destination",
    "no_of_days",
    "budget_per_day",
    "budget_tier",
    "budget_title",
    "traveler_type",
    "plan_source",
    "generated_plan",
    "legacy_import_id",
  ];
  const values = [
    userId,
    trip.destination,
    trip.days,
    trip.dailyBudget,
    trip.budgetTier,
    trip.budgetTitle,
    trip.travelerType,
    trip.planSource,
    JSON.stringify(trip.generatedPlan),
    trip.legacyImportId,
  ];
  const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");
  const result = await pool.query(
    `INSERT INTO trips (${columns.join(", ")}) VALUES (${placeholders})
     ON CONFLICT (user_id, legacy_import_id)
     DO UPDATE SET legacy_import_id = EXCLUDED.legacy_import_id
     RETURNING *`,
    values
  );
  return result.rows[0];
}

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  } catch (error) {
    console.error("Database health check failed:", error.message);
    res.status(503).json({ status: "unavailable" });
  }
});

app.post(
  "/api/auth/register",
  authRateLimit,
  requireSameSiteRequest,
  async (req, res, next) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = req.body?.email;
    const password = req.body?.password;

    if (
      !name ||
      name.length > 80 ||
      !isValidEmail(email) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    ) {
      return res.status(400).json({
        error: "Enter a name, valid email, and password between 8 and 128 characters.",
      });
    }

    try {
      const passwordHash = await bcrypt.hash(password, 12);
      const result = await pool.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, created_at`,
        [name, normalizeEmail(email), passwordHash]
      );
      const user = safeUser(result.rows[0]);
      setSessionCookie(res, user.id);
      return res.status(201).json({ user });
    } catch (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          error: "An account with this email already exists. Please sign in.",
        });
      }
      return next(error);
    }
  }
);

app.post(
  "/api/auth/login",
  authRateLimit,
  requireSameSiteRequest,
  async (req, res, next) => {
    const email = req.body?.email;
    const password = req.body?.password;
    if (
      !isValidEmail(email) ||
      typeof password !== "string" ||
      password.length < 1 ||
      password.length > 128
    ) {
      return res.status(400).json({ error: "Enter a valid email and password." });
    }

    try {
      const result = await pool.query(
        "SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1",
        [normalizeEmail(email)]
      );
      const row = result.rows[0];
      const passwordMatches =
        row && (await bcrypt.compare(password, row.password_hash));
      if (!passwordMatches) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      const user = safeUser(row);
      setSessionCookie(res, user.id);
      return res.json({ user });
    } catch (error) {
      return next(error);
    }
  }
);

app.get("/api/auth/me", userRateLimit, requireSession, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, created_at FROM users WHERE id = $1",
      [req.userId]
    );
    if (!result.rows[0]) {
      res.clearCookie(sessionCookie, { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/" });
      return res.status(401).json({ error: "Please sign in to continue." });
    }
    return res.json({ user: safeUser(result.rows[0]) });
  } catch (error) {
    return next(error);
  }
});

app.post(
  "/api/auth/logout",
  requireSameSiteRequest,
  (_req, res) => {
    res.clearCookie(sessionCookie, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
    });
    return res.json({ ok: true });
  }
);

app.get("/api/trips", userRateLimit, requireSession, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT * FROM trips WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100",
      [req.userId]
    );
    return res.json({ trips: result.rows.map(mapTrip) });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/trips/:tripId", userRateLimit, requireSession, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT * FROM trips WHERE id = $1 AND user_id = $2",
      [req.params.tripId, req.userId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: "This trip could not be found." });
    }
    return res.json({ trip: mapTrip(result.rows[0]) });
  } catch (error) {
    if (error.code === "22P02") {
      return res.status(404).json({ error: "This trip could not be found." });
    }
    return next(error);
  }
});

app.post(
  "/api/trips",
  userRateLimit,
  requireSameSiteRequest,
  requireSession,
  async (req, res, next) => {
    const trip = validateTrip(req.body);
    if (!trip) {
      return res.status(400).json({ error: "The trip details are invalid." });
    }
    try {
      const row = await insertTrip(req.userId, trip);
      return res.status(201).json({ trip: mapTrip(row) });
    } catch (error) {
      return next(error);
    }
  }
);

app.post(
  "/api/trips/import",
  userRateLimit,
  requireSameSiteRequest,
  requireSession,
  async (req, res, next) => {
    const trip = validateTrip(req.body);
    if (!trip || !trip.legacyImportId) {
      return res.status(400).json({ error: "The saved trip could not be imported." });
    }
    trip.planSource = "Imported from this browser";
    try {
      const row = await insertTrip(req.userId, trip);
      return res.status(201).json({ trip: mapTrip(row) });
    } catch (error) {
      return next(error);
    }
  }
);

app.all("/api/{*path}", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "dist");
app.use(express.static(distDir, { index: false, maxAge: isProduction ? "1h" : 0 }));
app.get("/{*path}", (_req, res, next) => {
  res.sendFile(path.join(distDir, "index.html"), (error) => {
    if (error) next(error);
  });
});

app.use((error, _req, res, next) => {
  console.error("API request failed:", {
    code: error.code || "UNEXPECTED",
    message: error.message,
  });
  if (res.headersSent) return next(error);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

await migrateDatabase();
const server = app.listen(port, "0.0.0.0", () => {
  console.log(`TripBuddy listening on port ${port}.`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
