import React, { useEffect, useRef } from "react";
import { Button } from "../ui/button";
import { FaArrowRightLong } from "react-icons/fa6";
import { DollarSign, Heart, Plane, ShieldCheck, Stars, WandSparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { gsap } from "gsap";

const Hero = ({ currentUser }) => {
  const navigate = useNavigate();
  const heroRef = useRef(null);

  useEffect(() => {
    if (!heroRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".hero-badge, .hero-title, .hero-copy, .hero-cta, .hero-widget",
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.1,
          ease: "power3.out",
        }
      );
    }, heroRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={heroRef}
      className="travel-page travel-hero min-h-screen relative overflow-hidden flex items-center py-26"
    >
      <div className="travel-glow travel-glow-sun absolute top-10 -left-20 w-[460px] h-[460px] rounded-full blur-3xl opacity-40" />
      <div className="travel-glow travel-glow-sea absolute -top-8 -right-16 w-[420px] h-[420px] rounded-full blur-3xl opacity-35" />
      <div className="travel-glow travel-glow-sand absolute bottom-6 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full blur-3xl opacity-30" />

      <div className="relative z-10 max-w-6xl w-full mx-auto px-4 grid lg:grid-cols-2 gap-10 items-center">
        <div className="text-center lg:text-left">
          <div className="hero-badge inline-flex items-center space-x-2 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md px-4 py-2 rounded-full mb-6 border border-white/70 dark:border-slate-700 shadow-sm">
            <Stars className="w-4 h-4 text-indigo-500" />
            <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
              Your next getaway starts here
            </span>
          </div>

          <h1 className="hero-title text-5xl md:text-7xl leading-tight font-black text-transparent bg-clip-text bg-linear-to-r from-indigo-800 via-indigo-600 to-violet-600 mb-5 tracking-tight">
            Find your way
            <br />
            to somewhere new.
          </h1>
          <p className="hero-copy text-lg sm:text-xl text-gray-600 dark:text-slate-300 mb-9 max-w-2xl mx-auto lg:mx-0">
            Pick a place, set your pace and budget, and get a thoughtful day-by-day
            starting point for your next adventure.
          </p>

          <Button
            onClick={() => navigate(currentUser ? "/create-trip" : "/auth")}
            className="hero-cta group h-14 px-9 text-base sm:text-lg font-bold text-white bg-linear-to-r from-indigo-600 to-violet-600 rounded-full hover:from-indigo-700 hover:to-violet-700 shadow-xl"
          >
            {currentUser ? "Plan your trip" : "Get started"}
            <FaArrowRightLong className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="hero-widget hero-trip-card col-span-2 relative overflow-hidden border border-white/60 dark:border-slate-700 rounded-3xl p-5 shadow-xl">
            <img
              src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=85"
              alt=""
              aria-hidden="true"
              className="hero-trip-image absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-r from-[#102b24]/90 via-[#173b31]/65 to-[#173b31]/20" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
              <div>
                    <p className="text-sm text-white/80">A little inspiration</p>
                    <p className="text-3xl font-black text-white">Go explore</p>
              </div>
                  <div className="w-11 h-11 rounded-2xl bg-white/20 text-white flexCenter backdrop-blur-sm">
                <WandSparkles className="w-5 h-5" />
              </div>
            </div>
              <p className="mt-2 text-sm text-white/90">
                  Build a flexible plan around the places and experiences you love.
              </p>
            </div>
          </div>

          <div className="hero-widget bg-white/80 dark:bg-slate-800/80 rounded-3xl border border-white dark:border-slate-700 p-4 shadow-lg">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flexCenter mb-2">
              <Plane size={18} />
            </div>
            <p className="font-bold text-gray-900 dark:text-slate-100">Find your rhythm</p>
            <p className="text-xs mt-1 dark:text-slate-300">A day-by-day plan that leaves room to wander.</p>
          </div>

          <div className="hero-widget bg-white/80 dark:bg-slate-800/80 rounded-3xl border border-white dark:border-slate-700 p-4 shadow-lg">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flexCenter mb-2">
              <DollarSign size={18} />
            </div>
            <p className="font-bold text-gray-900 dark:text-slate-100">Travel your way</p>
            <p className="text-xs mt-1 dark:text-slate-300">Make a budget that feels right for you.</p>
          </div>

          <div className="hero-widget bg-white/80 dark:bg-slate-800/80 rounded-3xl border border-white dark:border-slate-700 p-4 shadow-lg">
            <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flexCenter mb-2">
              <Heart size={18} />
            </div>
            <p className="font-bold text-gray-900 dark:text-slate-100">Your kind of trip</p>
            <p className="text-xs mt-1 dark:text-slate-300">Solo days, family breaks, or friends away.</p>
          </div>

          <div className="hero-widget bg-white/80 dark:bg-slate-800/80 rounded-3xl border border-white dark:border-slate-700 p-4 shadow-lg">
            <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-600 flexCenter mb-2">
              <ShieldCheck size={18} />
            </div>
            <p className="font-bold text-gray-900 dark:text-slate-100">A lighter footprint</p>
            <p className="text-xs mt-1 dark:text-slate-300">Your trip preferences stay in your browser.</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;