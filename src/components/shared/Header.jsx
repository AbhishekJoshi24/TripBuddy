import { BookOpen, LogOut, Moon, Plane, Plus, Sparkles, Sun, User } from "lucide-react";
import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "../ui/button";
import { gsap } from "gsap";

const Header = ({ currentUser, onLogout, theme, onToggleTheme }) => {
  const headerRef = useRef(null);

  useEffect(() => {
    if (!headerRef.current) return;
    gsap.fromTo(
      headerRef.current,
      { y: -40, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, ease: "power3.out" }
    );
  }, []);

  return (
    <header
      ref={headerRef}
      className="bg-[#f8f8f2]/85 dark:bg-slate-900/80 backdrop-blur-xl border-b border-indigo-100 dark:border-slate-700 px-4 sm:px-6 py-3 flexBetween fixed top-0 left-0 right-0 w-full z-50"
    >
      <Link to="/" className="flex items-center gap-x-2 cursor-pointer">
        <div className="bg-linear-to-br from-indigo-600 to-violet-500 p-2 rounded-xl shadow-lg">
          <Plane className="w-4 h-4 text-white" />
        </div>
        <div>
          <span className="font-extrabold text-lg sm:text-xl tracking-tight dark:text-slate-100">
            TripBuddy
          </span>
          <p className="text-[11px] text-indigo-500 dark:text-indigo-300 -mt-1 hidden sm:block">
            Plan lightly. Travel freely.
          </p>
        </div>
      </Link>

      <div className="flex gap-x-2 sm:gap-x-3 items-center">
        <Button
          variant="outline"
          size="icon"
          className="bg-white/70 dark:bg-slate-800 dark:border-slate-600"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>

        <Button
          asChild
          variant="outline"
          className="bg-white/70 dark:bg-slate-800 dark:border-slate-600 border-indigo-100 hover:border-indigo-200"
        >
          <Link to="/create-trip">
            <Plus />
            <span className="hidden sm:inline">Create Trip</span>
          </Link>
        </Button>

        {currentUser ? (
          <>
            <Button
              asChild
              variant="outline"
              className="bg-white/70 dark:bg-slate-800 dark:border-slate-600"
            >
              <Link to="/trips" aria-label="My Trips">
                <BookOpen />
                <span className="hidden sm:inline">My Trips</span>
              </Link>
            </Button>
            <Button
              variant="destructive"
              className="px-3 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-200 dark:hover:bg-indigo-900/60"
              onClick={onLogout}
            >
              <LogOut />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </>
        ) : (
          <Button asChild variant="destructive" className="px-3">
            <Link to="/auth">
              <User />
              <span className="hidden sm:inline">Login</span>
            </Link>
          </Button>
        )}

        <div className="hidden md:flex items-center gap-1 text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-slate-800 border border-indigo-100 dark:border-slate-600 rounded-full px-3 py-1.5 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          Travel inspiration
        </div>
      </div>
    </header>
  );
};

export default Header;