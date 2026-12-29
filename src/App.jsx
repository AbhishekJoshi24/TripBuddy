import { useEffect, useState } from "react";
import Header from "./components/shared/Header";
import { Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import CreateTrip from "./pages/CreateTrip";
import Auth from "./pages/Auth";
import TripResult from "./pages/TripResult";
import TripHistory from "./pages/TripHistory";
import { getCurrentUser, signOut } from "./lib/auth";
import { LoaderCircle, Plane } from "lucide-react";

function getInitialTheme() {
  try {
    const saved = localStorage.getItem("tripbuddy_theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Theme selection still works for this visit when browser storage is disabled.
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function RouteLoader({ persistent = false }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (persistent) return undefined;
    const timer = window.setTimeout(() => setIsVisible(false), 420);
    return () => window.clearTimeout(timer);
  }, [persistent]);

  if (!isVisible) return null;

  return (
    <div
      className={`route-loader${persistent ? " route-loader-persistent" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="route-loader-card">
        <span className="route-loader-icon">
          <Plane aria-hidden="true" />
        </span>
        <LoaderCircle className="route-loader-spinner" aria-hidden="true" />
        <span>Getting your next trip ready</span>
      </div>
    </div>
  );
}

const App = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const location = useLocation();
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active) setCurrentUser(user);
      })
      .catch((error) => {
        if (active) {
          setCurrentUser(null);
          setSessionError(error.message);
        }
      })
      .finally(() => {
        if (active) setIsSessionLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem("tripbuddy_theme", theme);
    } catch {
      // The selected theme remains applied even when it cannot be persisted.
    }
  }, [theme]);

  const handleLogout = async () => {
    try {
      await signOut();
      setCurrentUser(null);
    } catch (error) {
      setSessionError(error.message);
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <>
      <Header
        currentUser={currentUser}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      {sessionError && (
        <div
          role="alert"
          className="fixed top-20 left-1/2 z-50 w-[min(90vw,40rem)] -translate-x-1/2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-lg"
        >
          {sessionError}
        </div>
      )}
      {!isSessionLoading && (
        <div className="route-stage" key={`route-${location.key}`}>
          <Routes>
            <Route path="/" element={<Home currentUser={currentUser} />} />
            <Route
              path="/create-trip"
              element={<CreateTrip currentUser={currentUser} />}
            />
            <Route
              path="/auth"
              element={
                <Auth
                  onAuthSuccess={(user) => {
                    setSessionError("");
                    setCurrentUser(user);
                  }}
                />
              }
            />
            <Route
              path="/trips"
              element={<TripHistory currentUser={currentUser} />}
            />
            <Route
              path="/trip-result/:tripId?"
              element={<TripResult currentUser={currentUser} />}
            />
          </Routes>
        </div>
      )}
      <RouteLoader key={`loader-${location.key}`} persistent={isSessionLoading} />
    </>
  );
};

export default App;