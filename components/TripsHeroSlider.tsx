"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { ArrowLeft, ArrowRight, Calendar, Clock, Users } from "lucide-react";
import Link from "next/link";
import { getOptimizedImageUrl } from "@/lib/utils";

interface Trip {
  id?: string;
  _id?: string;
  title?: string;
  destination: string;
  state: string;
  category: string;
  date: string;
  duration: string;
  price: string;
  seats: number;
  image: string;
  slug?: string;
  description?: string;
}

interface TripsHeroSliderProps {
  trips: Trip[];
}

export default function TripsHeroSlider({ trips }: TripsHeroSliderProps) {
  // Use first 6 trips as featured slides
  const featuredTrips = trips.slice(0, 6);
  const [order, setOrder] = useState<number[]>([]);

  // Initialize order when trips are loaded
  useEffect(() => {
    if (featuredTrips.length > 0) {
      setOrder(Array.from({ length: featuredTrips.length }, (_, i) => i));
    }
  }, [trips]);

  if (order.length === 0 || featuredTrips.length === 0) {
    return (
      <div className="h-screen bg-stone-950 flex items-center justify-center text-white font-display uppercase tracking-widest text-sm">
        Loading Featured Trips...
      </div>
    );
  }

  const activeIndex = order[0];
  const activeTrip = featuredTrips[activeIndex];

  const handleNext = () => {
    setOrder((prev) => [...prev.slice(1), prev[0]]);
  };

  const handlePrev = () => {
    setOrder((prev) => [prev[prev.length - 1], ...prev.slice(0, prev.length - 1)]);
  };

  const handleCardClick = (targetIndex: number) => {
    const idx = order.indexOf(targetIndex);
    if (idx > 0) {
      setOrder((prev) => {
        const next = [...prev];
        for (let i = 0; i < idx; i++) {
          next.push(next.shift()!);
        }
        return next;
      });
    }
  };

  const tripSlug = activeTrip.slug || activeTrip.destination?.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  // Helper to format text with proper Title Case
  const formatTitleCase = (str: string) => {
    if (!str) return "";
    // If str is all upper or all lower, convert words to Capitalized Title Case
    if (str === str.toUpperCase() || str === str.toLowerCase()) {
      return str
        .toLowerCase()
        .split(" ")
        .map((w, idx) => {
          if (idx > 0 && ["to", "and", "in", "the", "of", "for", "&", "a", "an"].includes(w)) {
            return w;
          }
          return w.charAt(0).toUpperCase() + w.slice(1);
        })
        .join(" ");
    }
    return str;
  };

  // Helper to cleanly break title into primary destination & subtitle/tagline
  const getTitleParts = (dest: string) => {
    let main = dest || "";
    let subtitle = "";

    if (dest.includes(" - ")) {
      const parts = dest.split(" - ");
      main = parts[0].trim();
      subtitle = parts.slice(1).join(" - ").trim();
    } else if (dest.includes(" – ")) {
      const parts = dest.split(" – ");
      main = parts[0].trim();
      subtitle = parts.slice(1).join(" – ").trim();
    }

    return {
      main: formatTitleCase(main),
      subtitle: subtitle ? formatTitleCase(subtitle) : ""
    };
  };

  // Animation variants for text reveal crop transition
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.1,
      },
    },
    exit: {
      opacity: 0,
      transition: { duration: 0.3 }
    }
  };

  const textRevealVariants: any = {
    hidden: { y: "100%", opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.6, ease: [0.25, 1, 0.5, 1] }
    },
    exit: {
      y: "-100%",
      opacity: 0,
      transition: { duration: 0.4, ease: "easeInOut" }
    }
  };

  return (
    <LayoutGroup id="hero-slider">
      <section className="relative h-screen w-full bg-stone-950 overflow-hidden select-none">
        
        {/* 1. White entrance reveal cover */}
        <motion.div
          initial={{ x: 0 }}
          animate={{ x: "100%" }}
          transition={{ duration: 0.8, delay: 0.5, ease: [0.25, 1, 0.5, 1] as const }}
          className="absolute inset-0 bg-white z-[100] pointer-events-none"
        />

        {/* 2. Top Progress Timer Indicator */}
        {featuredTrips.length > 1 && (
          <div className="fixed top-0 left-0 right-0 h-1 bg-black/10 z-[9999] pointer-events-none">
            <motion.div
              key={activeIndex} // resets the animation on active slide change
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 4, ease: "linear" }}
              style={{ originX: 0 }}
              className="h-full bg-[#ea580c]"
              onAnimationComplete={handleNext}
            />
          </div>
        )}

        {/* 3a. Active Background Slide with shared LayoutId (Desktop - xl screens) */}
        <div className="absolute inset-0 z-0 hidden xl:block">
          <motion.div
            key={`desktop-${activeTrip.id || activeTrip._id}`}
            layoutId={`card-${activeTrip.id || activeTrip._id}`}
            className="absolute inset-0 w-full h-full bg-cover bg-center"
            style={{ backgroundImage: `url(${getOptimizedImageUrl(activeTrip.image, 1200)})` }}
            transition={{ type: "spring", stiffness: 120, damping: 22 }}
          >
            {/* Dual gradient overlays for perfect text readability and contrast */}
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/70 to-black/25" />
            <div className="absolute inset-0 bg-gradient-to-r from-stone-950/85 via-stone-950/30 to-transparent" />
          </motion.div>
        </div>

        {/* 3b. Active Background Slide with Cross-fade Zoom transition (Mobile/Tablet - xl hidden) */}
        <div className="absolute inset-0 z-0 xl:hidden">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={`mobile-${activeTrip.id || activeTrip._id}`}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.7, ease: [0.25, 1, 0.5, 1] }}
              className="absolute inset-0 w-full h-full bg-cover bg-center"
              style={{ backgroundImage: `url(${getOptimizedImageUrl(activeTrip.image, 1200)})` }}
            >
              {/* Dual gradient overlays for mobile */}
              <div className="absolute inset-0 bg-stone-950/65" />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/80 to-black/40" />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 4. Details Box (Balanced Vertical Center) with stagger text slide reveals */}
        <div className="trips-slider-details-box absolute left-5 sm:left-12 md:left-16 xl:left-24 top-1/2 -translate-y-[45%] max-w-lg md:max-w-xl xl:max-w-2xl z-20 text-white flex flex-col justify-center pr-4 sm:pr-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeIndex}
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
            >
              {/* Small State Badge */}
              <div className="overflow-hidden mb-3 h-7 flex items-center">
                <motion.div
                  variants={textRevealVariants}
                  className="flex items-center gap-2.5"
                >
                  <span className="h-[2px] w-7 rounded-full bg-gradient-to-r from-orange-500 to-amber-400" />
                  <span className="text-[11px] sm:text-xs uppercase font-extrabold tracking-[0.22em] text-orange-300 drop-shadow-sm font-sans">
                    {activeTrip.state}
                  </span>
                  {activeTrip.state?.toLowerCase() === "sri lanka" && (
                    <span className="ml-2 px-2.5 py-0.5 rounded-full bg-[#ea580c] text-white text-[9px] uppercase tracking-widest font-black shadow-sm shadow-orange-500/20 animate-pulse font-sans">
                      Budget International
                    </span>
                  )}
                </motion.div>
              </div>

              {/* Destination Title Block with Premium Editorial Typography */}
              <h1 className="trips-slider-title font-display font-medium tracking-tight select-text mb-3 sm:mb-4 md:mb-5 text-[30px] sm:text-5xl md:text-6xl lg:text-7xl drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
                {(() => {
                  const { main, subtitle } = getTitleParts(activeTrip.destination);
                  return (
                    <div className="flex flex-col space-y-1 sm:space-y-2">
                      <div className="overflow-hidden py-1">
                        <motion.div variants={textRevealVariants} className="text-white leading-[1.08]">
                          {main}
                        </motion.div>
                      </div>
                      {subtitle && (
                        <div className="overflow-hidden py-1">
                          <motion.div variants={textRevealVariants} className="font-display italic font-normal text-[#ff8c38] leading-[1.08]">
                            {subtitle}
                          </motion.div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </h1>

              {/* Trip Specs (Cropped Reveal) */}
              <div className="trips-slider-specs overflow-hidden mb-4 md:mb-5 py-1">
                <motion.div
                  variants={textRevealVariants}
                  className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 text-[11px] sm:text-xs font-semibold text-stone-250 tracking-wider bg-black/40 border border-white/15 backdrop-blur-md px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl w-fit shadow-md font-sans"
                >
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                    <span>{activeTrip.duration}</span>
                  </span>

                  {activeTrip.category && (
                    <>
                      <span className="text-white/20">•</span>
                      <span className="text-orange-300 font-bold uppercase text-[10px] sm:text-[11px] tracking-widest">
                        {activeTrip.category}
                      </span>
                    </>
                  )}

                  {activeTrip.price && (
                    <>
                      <span className="text-white/20">•</span>
                      <span className="text-white font-bold tracking-normal">
                        {activeTrip.price.startsWith("₹") ? activeTrip.price : `₹${activeTrip.price}`}
                      </span>
                    </>
                  )}

                  {activeTrip.destination?.toLowerCase().includes("sabarimala") && (
                    <>
                      <span className="text-white/20">•</span>
                      <span className="flex items-center gap-1.5 text-amber-300">
                        <Calendar className="w-3.5 h-3.5 text-orange-400 shrink-0" /> Every Month
                      </span>
                    </>
                  )}
                </motion.div>
              </div>

              {/* Description (Cropped Reveal) */}
              <div className="trips-slider-description overflow-hidden mb-5 sm:mb-6 max-w-lg">
                <motion.p
                  variants={textRevealVariants}
                  className="text-stone-200/90 font-body text-xs sm:text-sm md:text-[15px] leading-relaxed select-text font-normal drop-shadow-sm line-clamp-2 sm:line-clamp-3"
                >
                  {activeTrip.description ||
                    `Explore the untouched beauty of ${activeTrip.destination}. This curated solo-friendly journey includes comfortable sharing accommodations, AC or Non-AC transportation, breakfasts and dinners, alongside guidance from Akhil.`}
                </motion.p>
              </div>

              {/* Action CTAs (Cropped Reveal) */}
              <div className="trips-slider-actions overflow-hidden py-1">
                <motion.div
                  variants={textRevealVariants}
                  className="flex items-center gap-3 sm:gap-4"
                >
                  <Link
                    href={`/upcoming-trips/${tripSlug}`}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center bg-gradient-to-r from-[#ea580c] to-amber-500 hover:from-[#ff7a1a] hover:to-amber-400 text-white px-6 sm:px-8 py-3 rounded-full font-bold text-xs uppercase tracking-wider active:scale-95 hover:scale-[1.03] transition-all duration-200 shadow-lg shadow-orange-600/35 pointer-events-auto text-center"
                  >
                    Book Now
                  </Link>
                  <Link
                    href="/contact"
                    className="flex-1 sm:flex-none inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border border-white/25 backdrop-blur-md px-6 sm:px-8 py-3 rounded-full font-bold text-xs uppercase tracking-wider active:scale-95 hover:scale-[1.03] transition-all duration-200 shadow-md pointer-events-auto text-center"
                  >
                    Enquire
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 5. 3D Fanned Card Deck (Desktop / xl screens only) */}
        {featuredTrips.length > 1 && (
          <div className="absolute right-24 bottom-24 z-20 hidden xl:flex items-end justify-end pointer-events-none">
            <div className="relative w-[420px] h-[330px] flex items-end justify-end group/deck [perspective:1200px]">
              {/* Subtle frosted depth backing card when only 1 preview card exists so the 3D deck silhouette stays rich */}
              {order.slice(1, 4).length === 1 && (
                <div
                  aria-hidden="true"
                  className="absolute right-6 bottom-2 w-[235px] h-[315px] rounded-[26px] bg-white/[0.06] border border-white/15 backdrop-blur-md shadow-[0_20px_50px_rgba(0,0,0,0.45)] -rotate-[8deg] translate-x-6 -translate-y-1 transition-transform duration-500 group-hover/deck:-rotate-[12deg] group-hover/deck:translate-x-10"
                />
              )}

              {order.slice(1, 4).map((tripIndex, i) => {
                const trip = featuredTrips[tripIndex];
                const isFront = i === 0;
                const zIndex = 30 - i * 10;

                // Natural 3D fan offsets (front card prominent on right, trailing cards fanned slightly behind to the left)
                const baseX = i === 0 ? 0 : i === 1 ? -115 : -215;
                const baseY = i === 0 ? 0 : i === 1 ? 14 : 28;
                const baseRotate = i === 0 ? 2 : i === 1 ? -5 : -11;
                const baseScale = i === 0 ? 1 : i === 1 ? 0.93 : 0.86;

                const formattedPrice = trip.price
                  ? (() => {
                      const num = parseFloat(trip.price.toString().replace(/[^0-9.]/g, ""));
                      return !isNaN(num) ? `₹${num.toLocaleString("en-IN")}` : (trip.price.startsWith("₹") ? trip.price : `₹${trip.price}`);
                    })()
                  : "";

                return (
                  <motion.div
                    layoutId={`card-${trip.id || trip._id}`}
                    key={trip.id || trip._id}
                    style={{ zIndex }}
                    initial={false}
                    animate={{
                      x: baseX,
                      y: baseY,
                      rotate: baseRotate,
                      scale: baseScale,
                    }}
                    whileHover={{
                      y: baseY - 18,
                      rotate: 0,
                      scale: isFront ? 1.04 : 0.98,
                      zIndex: 45,
                      transition: { type: "spring", stiffness: 260, damping: 20 },
                    }}
                    transition={{ type: "spring", stiffness: 150, damping: 22 }}
                    onClick={() => handleCardClick(tripIndex)}
                    className={`absolute right-0 bottom-0 w-[240px] h-[320px] rounded-[26px] p-1.5 backdrop-blur-md pointer-events-auto cursor-pointer group transition-shadow duration-300 ${
                      isFront
                        ? "bg-white/15 ring-1 ring-white/35 shadow-[0_26px_65px_rgba(0,0,0,0.7)]"
                        : "bg-white/10 ring-1 ring-white/20 shadow-[0_18px_45px_rgba(0,0,0,0.6)] opacity-90 hover:opacity-100"
                    }`}
                  >
                    {/* Inner Poster Container */}
                    <div className="relative w-full h-full rounded-[20px] overflow-hidden bg-stone-900">
                      <div
                        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                        style={{ backgroundImage: `url(${getOptimizedImageUrl(trip.image, 700)})` }}
                      />

                      {/* Rich Editorial Contrast Scrim */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/25" />

                      {/* Top Glass Pills: UP NEXT + Price */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        {isFront ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[9px] font-extrabold uppercase tracking-[0.18em] text-white shadow-sm">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#ea580c] animate-pulse" />
                            Up Next
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-[9px] font-bold uppercase tracking-widest text-white/80">
                            0{i + 1}
                          </span>
                        )}

                        {formattedPrice && (
                          <span className="px-2.5 py-1 rounded-full bg-white/95 text-stone-950 text-[10px] font-extrabold tracking-tight shadow-md">
                            {formattedPrice}
                          </span>
                        )}
                      </div>

                      {/* Bottom Details */}
                      <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-[2px] bg-[#ea580c] rounded-full" />
                          <span className="text-[9.5px] uppercase tracking-[0.18em] text-orange-300 font-extrabold truncate">
                            {trip.state}
                          </span>
                        </div>

                        <div className="font-display font-semibold text-lg leading-tight text-white line-clamp-2 drop-shadow-sm">
                          {getTitleParts(trip.destination).main}
                        </div>

                        <div className="flex items-center justify-between pt-2 mt-1 border-t border-white/15">
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-stone-200">
                            <Clock className="w-3 h-3 text-orange-400 shrink-0" />
                            {trip.duration || "Curated Trip"}
                          </span>
                          <span className="w-7 h-7 rounded-full bg-white/15 group-hover:bg-[#ea580c] border border-white/25 group-hover:border-[#ea580c] flex items-center justify-center transition-all duration-300">
                            <ArrowRight className="w-3.5 h-3.5 text-white transition-transform duration-300 group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* 6. Pagination Controls (Desktop & Mobile responsive) */}
        {featuredTrips.length > 1 && (
          <>
            {/* Desktop Controls (Shifted cleanly away from bottom-right SoloZ AI Chat widget) */}
            <div className="absolute bottom-9 right-28 z-30 hidden xl:flex items-center gap-5 bg-black/40 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/15 shadow-lg">
              <div className="flex gap-3">
                <button
                  onClick={handlePrev}
                  className="w-12 h-12 rounded-full border border-white/25 hover:border-white text-white flex items-center justify-center hover:bg-white/10 active:scale-90 transition-all pointer-events-auto"
                  aria-label="Previous Trip"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNext}
                  className="w-12 h-12 rounded-full border border-white/25 hover:border-white text-white flex items-center justify-center hover:bg-white/10 active:scale-90 transition-all pointer-events-auto"
                  aria-label="Next Trip"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>

              {/* Static Step Progress Bar (represents active slide index) */}
              <div className="w-[260px] h-1 bg-white/25 rounded-full overflow-hidden relative">
                <motion.div
                  className="absolute top-0 left-0 h-full bg-[#ea580c] rounded-full"
                  animate={{ width: `${((activeIndex + 1) / featuredTrips.length) * 100}%` }}
                  transition={{ type: "spring", stiffness: 100, damping: 20 }}
                />
              </div>

              {/* Sliding Slide Counter */}
              <div className="flex items-center gap-2 text-white/60 text-xs font-bold uppercase tracking-[0.25em] whitespace-nowrap min-w-[70px]">
                <div className="relative w-8 h-10 overflow-hidden flex items-center justify-center">
                  <AnimatePresence mode="popLayout">
                    <motion.span
                      key={activeIndex}
                      initial={{ x: 20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: -20, opacity: 0 }}
                      transition={{ duration: 0.4, ease: "easeInOut" }}
                      className="absolute text-white text-xl font-extrabold"
                    >
                      {activeIndex + 1}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <span className="text-white/40 text-sm">/</span>
                <span className="text-sm font-semibold">{featuredTrips.length}</span>
              </div>
            </div>

            {/* Mobile / Tablet Controls (Centered at bottom) */}
            <div className="absolute bottom-5 sm:bottom-8 left-1/2 -translate-x-1/2 z-30 flex xl:hidden items-center gap-5 bg-black/50 backdrop-blur-md px-5 py-2 rounded-full border border-white/15">
              <button
                onClick={handlePrev}
                className="w-10 h-10 rounded-full border border-white/20 text-white flex items-center justify-center active:scale-90 transition-all pointer-events-auto"
                aria-label="Previous Trip"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              
              <div className="flex items-center gap-1.5 text-white/60 text-xs font-bold uppercase tracking-wider min-w-[45px] justify-center">
                <div className="relative w-6 h-8 overflow-hidden flex items-center justify-center">
                  <AnimatePresence mode="popLayout">
                    <motion.span
                      key={activeIndex}
                      initial={{ y: 15, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -15, opacity: 0 }}
                      transition={{ duration: 0.35, ease: "easeInOut" }}
                      className="absolute text-white text-base font-extrabold"
                    >
                      {activeIndex + 1}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <span className="text-white/40 font-semibold">/</span>
                <span className="font-semibold text-white/85">{featuredTrips.length}</span>
              </div>

              <button
                onClick={handleNext}
                className="w-10 h-10 rounded-full border border-white/20 text-white flex items-center justify-center active:scale-90 transition-all pointer-events-auto"
                aria-label="Next Trip"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

      </section>
    </LayoutGroup>
  );
}
