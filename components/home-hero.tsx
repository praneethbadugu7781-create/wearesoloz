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

  const liveDepartures = featuredTrips.slice(0, 2);

  return (
    <section
      ref={containerRef}
      className="relative min-h-[100svh] w-full flex flex-col justify-between pt-28 sm:pt-32 md:pt-36 pb-6 sm:pb-8 overflow-hidden bg-stone-950 font-sans"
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
        {/* Balanced cinematic vignette for crisp typography & glowing glass dock */}
        <div className="absolute inset-0 bg-gradient-to-b from-stone-950/65 via-stone-950/35 to-stone-950/90" />
      </motion.div>

      {/* Ambient warm light leaks */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute -top-1/4 left-1/4 w-[500px] h-[500px] bg-orange-600/15 blur-[150px] rounded-full" />
        <div className="absolute -bottom-1/4 right-1/4 w-[550px] h-[550px] bg-amber-500/10 blur-[160px] rounded-full" />
      </div>

      {/* Center Hero Content + Floating Quick-Finder Bar */}
      <motion.div
        style={{ y: yContent, opacity: opacityContent }}
        className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 text-center text-white flex-1 flex flex-col items-center justify-center py-6 sm:py-8"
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
          className="font-sans text-[42px] sm:text-6xl md:text-7xl lg:text-[84px] font-semibold tracking-[-0.03em] leading-[1.03] text-white drop-shadow-[0_6px_32px_rgba(0,0,0,0.65)] select-none"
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
          className="w-full max-w-3xl mt-7 sm:mt-8 bg-white/95 backdrop-blur-2xl rounded-2xl sm:rounded-full p-2 sm:p-2 shadow-[0_20px_60px_rgba(0,0,0,0.45)] border border-white/70 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-left"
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
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#ea580c] to-amber-500 hover:from-[#ff7a1a] hover:to-amber-400 text-white px-6 py-3 sm:py-3 rounded-xl sm:rounded-full font-bold text-xs uppercase tracking-wider shadow-md shadow-orange-600/25 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shrink-0"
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

      {/* Bottom Floating Dock: Live Next Departures + Community Trust Strip */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2"
      >
        <div className="rounded-3xl bg-white/[0.08] backdrop-blur-2xl border border-white/15 p-3.5 sm:p-4 shadow-[0_12px_40px_rgba(0,0,0,0.4)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Left: Live Next Departures Mini-Cards */}
          {liveDepartures.length > 0 && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
              <div className="hidden xl:flex flex-col pr-2 border-r border-white/15 shrink-0">
                <span className="text-[9px] uppercase tracking-[0.22em] text-orange-300 font-extrabold">
                  Next Departures
                </span>
                <span className="text-xs text-white/80 font-medium mt-0.5">
                  Bookings Open
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 min-w-0">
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
                      className="group flex items-center gap-3 p-2 rounded-2xl bg-black/35 hover:bg-black/55 border border-white/10 hover:border-orange-400/50 transition-all duration-300 min-w-0"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-white/15">
                        <img
                          src={getOptimizedImageUrl(trip.image, 200)}
                          alt={trip.destination}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-wider text-orange-300 font-bold truncate">
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">{trip.state || "India"}</span>
                        </div>
                        <div className="text-xs sm:text-[13px] font-bold text-white truncate mt-0.5">
                          {trip.destination}
                        </div>
                        <div className="flex items-center gap-2 text-[10.5px] text-stone-300 mt-0.5">
                          {formattedPrice && <span className="font-bold text-white">{formattedPrice}</span>}
                          {trip.duration && <span className="text-white/40">•</span>}
                          {trip.duration && <span className="truncate">{trip.duration}</span>}
                        </div>
                      </div>
                      <span className="w-7 h-7 rounded-full bg-white/10 group-hover:bg-[#ea580c] flex items-center justify-center shrink-0 transition-colors">
                        <ArrowRight className="w-3.5 h-3.5 text-white" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Right: Editorial Community Trust Strip */}
          <div className="grid grid-cols-3 gap-2 sm:gap-5 lg:pl-5 lg:border-l border-white/15 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0">
            <div className="text-center lg:text-left">
              <div className="font-display text-lg sm:text-xl font-bold text-white leading-none">
                500<span className="text-[#ff822e]">+</span>
              </div>
              <div className="text-[9.5px] sm:text-[10px] uppercase tracking-wider text-stone-300 font-semibold mt-1">
                Solo Travelers
              </div>
            </div>

            <div className="text-center lg:text-left">
              <div className="font-display text-lg sm:text-xl font-bold text-white leading-none flex items-center justify-center lg:justify-start gap-1">
                <span>4.9</span>
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              </div>
              <div className="text-[9.5px] sm:text-[10px] uppercase tracking-wider text-stone-300 font-semibold mt-1">
                Verified Rating
              </div>
            </div>

            <div className="text-center lg:text-left">
              <div className="font-display text-lg sm:text-xl font-bold text-white leading-none flex items-center justify-center lg:justify-start gap-1">
                <span>100%</span>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="text-[9.5px] sm:text-[10px] uppercase tracking-wider text-stone-300 font-semibold mt-1">
                Solo-Safe
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
