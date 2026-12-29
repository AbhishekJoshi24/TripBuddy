import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  clearLegacyCredentials,
  getLegacyTrip,
  importLegacyTrip,
  registerUser,
  signIn,
} from "@/lib/auth";
import { LoaderCircle, Lock, Mail, Sparkles, User2 } from "lucide-react";
import { gsap } from "gsap";

const initialForm = { name: "", email: "", password: "" };

const Auth = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState("signin");
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [importSavedTrip, setImportSavedTrip] = useState(() => Boolean(getLegacyTrip()));
  const navigate = useNavigate();
  const cardRef = useRef(null);

  const isSignUp = mode === "signup";

  useEffect(() => {
    if (!cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { y: 24, opacity: 0, scale: 0.98 },
      { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: "power3.out" }
    );
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const response = isSignUp
        ? await registerUser(form)
        : await signIn({ email: form.email, password: form.password });
      clearLegacyCredentials();

      let importWarning;
      let didImport = false;
      const legacyTrip = importSavedTrip ? getLegacyTrip() : null;
      if (legacyTrip) {
        try {
          await importLegacyTrip(legacyTrip);
          didImport = true;
        } catch (importError) {
          importWarning =
            importError instanceof Error
              ? `Your account is ready, but the saved trip could not be imported: ${importError.message}`
              : "Your account is ready, but the saved trip could not be imported.";
        }
      }

      onAuthSuccess(response.user);
      navigate(didImport ? "/trips" : "/create-trip", {
        state: importWarning ? { importWarning } : undefined,
      });
    } catch (authError) {
      const message =
        authError instanceof Error
          ? authError.message
          : "We couldn't sign you in. Please try again.";
      setError(message);
      if (message.includes("already exists")) setMode("signin");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModeChange = () => {
    setMode(isSignUp ? "signin" : "signup");
    setError("");
    setImportSavedTrip(Boolean(getLegacyTrip()));
  };

  const legacyTripAvailable = Boolean(getLegacyTrip());

  const renderImportOption = () => legacyTripAvailable && (
    <label className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/80 p-3 text-sm text-indigo-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
      <input
        type="checkbox"
        checked={importSavedTrip}
        onChange={(event) => setImportSavedTrip(event.target.checked)}
        className="mt-1 accent-indigo-600"
      />
      <span>
        Import the latest trip saved in this browser. Old demo passwords and
        accounts will not be transferred.
      </span>
    </label>
  );

  return (
    <div className="travel-page min-h-screen flex items-center justify-center px-4 pt-24 pb-10">
      <div
        ref={cardRef}
        className="w-full max-w-md bg-white/85 dark:bg-slate-900/80 backdrop-blur-xl border border-white dark:border-slate-700 rounded-3xl shadow-2xl p-7"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-100 bg-indigo-50 text-indigo-600 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          Secure account
        </div>
        <h2 className="text-2xl font-extrabold mt-4 text-center text-gray-900 dark:text-slate-100">
          {isSignUp ? "Create account" : "Welcome back"}
        </h2>
        <p className="text-center text-gray-500 dark:text-slate-300 mt-2 mb-6">
          {isSignUp
            ? "Create your account to save trips and plan your next getaway."
            : "Sign in to pick up where your travel plans left off."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div>
              <label htmlFor="auth-name" className="text-sm font-medium text-gray-700 dark:text-slate-200">Full Name</label>
              <div className="relative mt-1">
                <User2 className="w-4 h-4 text-gray-400 absolute top-3 left-3" />
                <input
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 pl-9 outline-none focus:ring-2 focus:ring-indigo-200"
                  id="auth-name"
                  autoComplete="name"
                  maxLength={80}
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="text-sm font-medium text-gray-700 dark:text-slate-200">Email</label>
            <div className="relative mt-1">
              <Mail className="w-4 h-4 text-gray-400 absolute top-3 left-3" />
              <input
                type="email"
                id="auth-email"
                autoComplete="email"
                maxLength={254}
                required
                className="w-full rounded-xl border border-gray-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 pl-9 outline-none focus:ring-2 focus:ring-indigo-200"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="text-sm font-medium text-gray-700 dark:text-slate-200">Password</label>
            <div className="relative mt-1">
              <Lock className="w-4 h-4 text-gray-400 absolute top-3 left-3" />
              <input
                type="password"
                id="auth-password"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                minLength={isSignUp ? 8 : undefined}
                maxLength={128}
                required
                className="w-full rounded-xl border border-gray-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 px-3 py-2 pl-9 outline-none focus:ring-2 focus:ring-indigo-200"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={isSignUp ? "At least 8 characters" : "Your password"}
              />
            </div>
          </div>

          {renderImportOption()}

          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-11 bg-linear-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white"
          >
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" />
                {isSignUp ? "Creating account..." : "Signing in..."}
              </>
            ) : isSignUp ? (
              "Create account"
            ) : (
              "Sign in"
            )}
          </Button>
        </form>

        <button
          type="button"
          onClick={handleModeChange}
          className="mt-5 text-sm text-indigo-600 hover:underline w-full"
        >
          {isSignUp
            ? "Already have an account? Sign in"
            : "No account yet? Create one"}
        </button>
      </div>
    </div>
  );
};

export default Auth;
