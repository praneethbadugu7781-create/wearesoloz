"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform } from "framer-motion";
import { getOptimizedImageUrl } from "@/lib/utils";
import { Compass, Users, Search, ArrowRight, Star, ShieldCheck, MapPin, SlidersHorizontal } from "lucide-react";

interface HomeHeroProps {
  title?: string;
  subheading?: string;
  heroImage?: string;
  featuredTrips?: any[];
}

export function HomeHero({ subheading, heroImage, featuredTrips = [] }: HomeHeroProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  });

  // Subtle cinematic parallax
  const yBg = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const yContent = useTransform(scrollYProgress, [0, 1], ["0%", "28%"]);
  const opacityContent = useTransform(scrollYProgress, [0, 0.85], [1, 0]);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedCategory !== "All") params.set("category", selectedCategory);
    const qs = params.toString();
    router.push(qs ? `/upcoming-trips?${qs}` : "/upcoming-trips");
  };

  const liveDepartures = featuredTrips.slice(0, 3);

  return (
    <div className="relative bg-white font-sans">
      <section
        ref={containerRef}
        className="relative min-h-[92svh] sm:min-h-[96svh] w-full flex flex-col justify-center pt-28 sm:pt-32 md:pt-36 pb-28 sm:pb-36 overflow-hidden bg-stone-950"
      >
        {/* Background Image - Cinematic Parallax Zoom */}
        <motion.div style={{ y: yBg }} className="absolute inset-0 z-0 overflow-hidden">
          <motion.img
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
            src={getOptimizedImageUrl(
              heroImage || "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=80",
              1920
            )}
            alt="WeAreSoloZ Expedition Background"
            className="w-full h-full object-cover select-none"
          />
          {/* Balanced cinematic vignette for crisp typography */}
          <div className="absolute inset-0 bg-gradient-to-b from-stone-950/65 via-stone-950/35 to-stone-950/85" />
        </motion.div>

        {/* Ambient warm light leaks */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute -top-1/4 left-1/4 w-[500px] h-[500px] bg-orange-600/15 blur-[150px] rounded-full" />
          <div className="absolute -bottom-1/4 right-1/4 w-[550px] h-[550px] bg-amber-500/10 blur-[160px] rounded-full" />
        </div>

        {/* Center Hero Content + Floating Quick-Finder Bar */}
        <motion.div
          style={{ y: yContent, opacity: opacityContent }}
          className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 text-center text-white flex flex-col items-center justify-center py-6 sm:py-10"
        >
          {/* Top Eyebrow Tagline Badge */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.09] backdrop-blur-xl border border-white/[0.16] text-stone-100 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.22em] shadow-sm select-none mb-5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c] animate-pulse" />
            <span>India&apos;s Curated Solo Travel Community</span>
          </motion.div>

          {/* Signature Mixed-Typography Editorial Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="font-sans text-[42px] sm:text-6xl md:text-7xl lg:text-[86px] font-semibold tracking-[-0.03em] leading-[1.03] text-white drop-shadow-[0_6px_32px_rgba(0,0,0,0.65)] select-none"
          >
            Start{" "}
            <span className="font-display italic font-medium text-[#ff822e] tracking-[-0.01em]">
              Solo.
            </span>
            <br />
            Travel{" "}
            <span className="font-display italic font-medium text-[#ff822e] tracking-[-0.01em]">
              Together.
            </span>
          </motion.h1>

          {/* Subtitle Description */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl mx-auto text-xs sm:text-base md:text-[17px] text-stone-200/90 leading-relaxed font-sans font-normal drop-shadow-sm mt-4 sm:mt-5"
          >
            {subheading ||
              "Join solo travellers, explore iconic destinations, meet incredible people and create unforgettable memories together."}
          </motion.p>

          {/* Floating Frosted-Glass Quick Trip Finder Bar */}
          <motion.form
            onSubmit={handleQuickSearch}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-3xl mt-7 sm:mt-9 bg-white/95 backdrop-blur-2xl rounded-2xl sm:rounded-full p-2 shadow-[0_20px_60px_rgba(0,0,0,0.45)] border border-white/70 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-left"
          >
            {/* Search Input */}
            <div className="flex items-center gap-2.5 flex-1 px-3.5 py-2 sm:py-1.5">
              <Search className="w-4 h-4 text-[#ea580c] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Where do you want to go? (Manali, Dubai, Hampi...)"
                className="w-full bg-transparent text-stone-900 placeholder:text-stone-400 text-xs sm:text-sm font-medium focus:outline-none"
              />
            </div>

            <div className="hidden sm:block w-px h-7 bg-stone-200/90" />

            {/* Category Dropdown */}
            <div className="flex items-center gap-2 px-3.5 py-2 sm:py-1.5 border-t sm:border-t-0 border-stone-100 sm:w-44">
              <SlidersHorizontal className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Trip Category"
                className="w-full bg-transparent text-stone-700 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer"
              >
                <option value="All">All Experiences</option>
                <option value="Adventure">Adventure</option>
                <option value="Treks">Treks</option>
                <option value="Temples">Temples</option>
              </select>
            </div>

            {/* Search CTA */}
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#ea580c] to-amber-500 hover:from-[#ff7a1a] hover:to-amber-400 text-white px-6 py-3 rounded-xl sm:rounded-full font-bold text-xs uppercase tracking-wider shadow-md shadow-orange-600/25 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <span>Find Trips</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </motion.form>

          {/* Secondary Action Pills */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45 }}
            className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs"
          >
            <Link
              href="/upcoming-trips"
              className="inline-flex items-center gap-1.5 text-stone-200 hover:text-white font-semibold px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 backdrop-blur-md transition-all"
            >
              <Compass className="w-3.5 h-3.5 text-[#ff822e]" />
              <span>Explore All Trips</span>
            </Link>
            <Link
              href="/soloz-community"
              className="inline-flex items-center gap-1.5 text-stone-200 hover:text-white font-semibold px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 backdrop-blur-md transition-all"
            >
              <Users className="w-3.5 h-3.5 text-amber-400" />
              <span>Join SoloZ Community</span>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* HUGE Architectural Light-Theme Signature Departures & Trust Showcase */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 -mt-20 sm:-mt-28 pb-10 sm:pb-14"
      >
        <div className="bg-white rounded-[28px] sm:rounded-[36px] border border-stone-200/90 shadow-[0_28px_80px_rgba(0,0,0,0.14)] p-5 sm:p-8 lg:p-10 space-y-6 sm:space-y-8">
          {/* Top Editorial Bar: Heading + High-Contrast Trust Metrics */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-stone-100">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200/80 text-[#ea580c] text-[10px] font-extrabold uppercase tracking-[0.2em]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c] animate-pulse" />
                Live Departures · Bookings Open
              </div>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-medium text-stone-900 tracking-tight mt-2.5">
                Where We&apos;re Heading <span className="italic text-[#ea580c]">Next</span>
              </h2>
            </div>

            {/* Bold Editorial Trust Metrics */}
            <div className="grid grid-cols-3 gap-4 sm:gap-8 pt-2 lg:pt-0">
              <div className="sm:pr-6 sm:border-r border-stone-200/80">
                <div className="font-display text-2xl sm:text-3xl font-bold text-stone-900 leading-none">
                  500<span className="text-[#ea580c]">+</span>
                </div>
                <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-stone-500 font-bold mt-1.5">
                  Solo Travelers
                </div>
              </div>

              <div className="sm:pr-6 sm:border-r border-stone-200/80">
                <div className="font-display text-2xl sm:text-3xl font-bold text-stone-900 leading-none flex items-center gap-1.5">
                  <span>4.9</span>
                  <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-amber-400 text-amber-400" />
                </div>
                <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-stone-500 font-bold mt-1.5">
                  Verified Rating
                </div>
              </div>

              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-stone-900 leading-none flex items-center gap-1.5">
                  <span>100%</span>
                  <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
                </div>
                <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-stone-500 font-bold mt-1.5">
                  Solo-Safe
                </div>
              </div>
            </div>
          </div>

          {/* HUGE Photographic Departure Showcase Cards */}
          {liveDepartures.length > 0 && (
            <div className={`grid grid-cols-1 gap-4 sm:gap-6 ${
              liveDepartures.length === 1
                ? "md:grid-cols-1"
                : liveDepartures.length === 2
                  ? "md:grid-cols-2"
                  : "md:grid-cols-3"
            }`}>
              {liveDepartures.map((trip: any) => {
                const slug = trip.slug || trip.destination?.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                const formattedPrice = trip.price
                  ? (() => {
                      const num = parseFloat(trip.price.toString().replace(/[^0-9.]/g, ""));
                      return !isNaN(num) ? `₹${num.toLocaleString("en-IN")}` : (trip.price.startsWith("₹") ? trip.price : `₹${trip.price}`);
                    })()
                  : "";

                return (
                  <Link
                    key={trip._id || trip.id || slug}
                    href={`/upcoming-trips/${slug}`}
                    className="group relative h-[220px] sm:h-[260px] rounded-[24px] overflow-hidden border border-stone-200/80 shadow-md hover:shadow-xl transition-all duration-500 block"
                  >
                    {/* Full-Bleed Destination Photography */}
                    <img
                      src={getOptimizedImageUrl(trip.image, 900)}
                      alt={trip.destination}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />

                    {/* Crisp Editorial Scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/15 group-hover:via-black/25 transition-colors duration-500" />

                    {/* Top Badges: State + Price */}
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white">
                        <MapPin className="w-3 h-3 text-[#ff822e]" />
                        <span>{trip.state || "India"}</span>
                      </span>

                      {formattedPrice && (
                        <span className="px-3.5 py-1.5 rounded-full bg-white text-stone-950 text-xs sm:text-sm font-extrabold tracking-tight shadow-lg">
                          {formattedPrice}
                        </span>
                      )}
                    </div>

                    {/* Bottom Luxury Title + Reserve CTA */}
                    <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10.5px] uppercase tracking-[0.18em] text-orange-300 font-bold mb-1">
                          {trip.duration || "Curated Group Trip"} {trip.category ? `· ${trip.category}` : ""}
                        </div>
                        <h3 className="font-display text-xl sm:text-2xl md:text-[26px] font-semibold text-white leading-tight truncate drop-shadow-sm">
                          {trip.destination}
                        </h3>
                      </div>

                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 group-hover:bg-[#ea580c] border border-white/30 group-hover:border-[#ea580c] backdrop-blur-md text-white text-[11px] font-bold uppercase tracking-wider shrink-0 transition-all duration-300">
                        <span className="hidden sm:inline">Reserve</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
