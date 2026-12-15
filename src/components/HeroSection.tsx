"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Sparkles } from "lucide-react";
import type { CmsConfig, MenuItem } from "@/types";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms";
import { formatINR } from "@/context/CartContext";
import { useDiet } from "@/context/DietContext";
import { DishVideoLayer } from "./DishVideoLayer";
import { LuxuryIcon, NamasteIcon } from "./LuxuryIcon";

interface HeroSectionProps {
  featuredDishes: MenuItem[];
  onSelectDish: (dish: MenuItem) => void;
  cms?: CmsConfig;
}

const AMBIENT_GLOWS = [
  "radial-gradient(circle at 65% 45%, rgba(212, 168, 87, 0.24), rgba(30, 22, 18, 0.12) 45%, transparent 72%)",
  "radial-gradient(circle at 65% 45%, rgba(196, 118, 62, 0.24), rgba(30, 22, 18, 0.14) 45%, transparent 72%)",
  "radial-gradient(circle at 65% 45%, rgba(226, 184, 108, 0.22), rgba(42, 30, 23, 0.15) 45%, transparent 72%)",
  "radial-gradient(circle at 65% 45%, rgba(168, 120, 72, 0.24), rgba(20, 16, 14, 0.14) 45%, transparent 72%)",
];

export function HeroSection({
  featuredDishes,
  onSelectDish,
  cms = DEFAULT_CMS_CONFIG,
}: HeroSectionProps) {
  const { matchesDiet } = useDiet();
  const dishes = featuredDishes.filter(matchesDiet).slice(0, 5);

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
  }, [dishes.length]);

  useEffect(() => {
    if (isPaused || dishes.length <= 1) return;
    const timer = setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % dishes.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [isPaused, dishes.length]);

  const safeIndex = dishes.length > 0 ? activeIndex % dishes.length : 0;
  const currentDish = dishes[safeIndex];

  const handleNext = () => {
    if (dishes.length <= 1) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % dishes.length);
  };

  const handlePrev = () => {
    if (dishes.length <= 1) return;
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + dishes.length) % dishes.length);
  };

  return (
    <section
      id="home"
      className="relative min-h-screen w-full flex flex-col justify-center pt-28 pb-14 sm:pt-32 sm:pb-20 overflow-hidden bg-[#070606]"
    >
      {/* Luxury Restaurant Interior Background Video (Low Opacity Atmospheric Layer) */}
      <div className="absolute inset-0 z-0">
        <video
          src="/videos/hero-ambience.mp4"
          poster="/images/hero-interior.jpg"
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
          className="w-full h-full object-cover object-center scale-105 opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070606] via-[#070606]/78 to-[#070606]/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070606] via-transparent to-[#070606]/70" />
        <div className="absolute inset-0 grain-overlay pointer-events-none" />
      </div>

      {/* Subtle Dynamic Ambient Lighting Transition */}
      <AnimatePresence mode="wait">
        <motion.div
          key={safeIndex}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.1, ease: "easeInOut" }}
          className="absolute inset-0 z-0 pointer-events-none"
          style={{ background: AMBIENT_GLOWS[safeIndex % AMBIENT_GLOWS.length] }}
        />
      </AnimatePresence>

      {/* Foreground Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
        {/* Left Editorial Typography */}
        <div className={`${cms.sections.heroCarousel && currentDish ? "lg:col-span-6" : "lg:col-span-10"} space-y-7`}>
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full nord-shimmer border border-[#D4A857]/35 backdrop-blur-md"
          >
            <NamasteIcon className="w-4 h-4 text-[#D4A857]" />
            <span className="text-[11px] uppercase tracking-[0.3em] text-[#F3E6CE]">
              Namaste · {cms.hero.eyebrow}
            </span>
          </motion.div>

          <div className="overflow-hidden">
            <motion.h1
              initial={{ y: "100%", opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-5xl sm:text-6xl lg:text-7xl xl:text-[5.25rem] font-medium tracking-tight leading-[0.98] text-[#F7F3EB]"
            >
              {cms.hero.headlineTop}
              <br />
              <span className="text-[#D4A857] italic font-normal">{cms.hero.headlineAccent}</span>{" "}
              {cms.hero.headlineBottom}
            </motion.h1>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25 }}
            className="text-base sm:text-lg text-[#B8AD9E] max-w-lg leading-relaxed font-light"
          >
            {cms.hero.supportingText}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.38 }}
            className="flex flex-wrap items-center gap-4 pt-2"
          >
            <Link
              href="/menu"
              className="group inline-flex items-center gap-3 px-7 py-4 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.22em] hover:bg-[#F3E6CE] transition-all shadow-[0_10px_35px_rgba(212,168,87,0.28)]"
            >
              {cms.hero.primaryCta}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/our-story"
              className="inline-flex items-center gap-3 px-7 py-4 rounded-full border border-[#F3E6CE]/25 bg-[#110F0E]/60 backdrop-blur-md text-[#F7F3EB] text-xs font-medium uppercase tracking-[0.22em] hover:border-[#D4A857] hover:text-[#D4A857] transition-all"
            >
              {cms.hero.secondaryCta}
            </Link>
          </motion.div>

          {/* Luxury Gold-Icon Credential Badges (matching attached artwork) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.8 }}
            className="pt-6 border-t border-[#F3E6CE]/10 flex flex-wrap gap-6 sm:gap-8 text-xs text-[#B8AD9E]"
          >
            {cms.hero.badges.map((badge) => (
              <div key={badge.title} className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#1E1612] border border-[#D4A857]/30 flex items-center justify-center text-[#D4A857] shrink-0">
                  <LuxuryIcon name={badge.icon} className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-[#F7F3EB] font-medium leading-tight">{badge.title}</p>
                  <p className="text-[10px] text-[#B8AD9E]/80">{badge.subtitle}</p>
                </div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right Column — Animated Featured Dish Showcase */}
        {cms.sections.heroCarousel && currentDish && (
          <div className="lg:col-span-6 flex flex-col items-center lg:items-end">
            <div className="relative w-full max-w-[490px] rounded-[2rem] bg-[#110F0E]/75 backdrop-blur-xl border border-[#D4A857]/20 p-5 sm:p-7 shadow-[0_30px_90px_rgba(0,0,0,0.8)]">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] uppercase tracking-[0.28em] text-[#D4A857]">
                    Featured Dish
                  </span>
                  <span className="text-xs text-[#B8AD9E]/70 font-mono">
                    0{safeIndex + 1} / 0{dishes.length}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    aria-label={isPaused ? "Play featured dish rotation" : "Pause featured dish rotation"}
                    className="w-8 h-8 rounded-full border border-[#F3E6CE]/15 flex items-center justify-center text-[#B8AD9E] hover:text-[#D4A857] hover:border-[#D4A857]/50 transition-colors cursor-pointer"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous featured dish"
                    className="w-8 h-8 rounded-full border border-[#F3E6CE]/15 flex items-center justify-center text-[#F3E6CE] hover:border-[#D4A857] hover:text-[#D4A857] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next featured dish"
                    className="w-8 h-8 rounded-full border border-[#F3E6CE]/15 flex items-center justify-center text-[#F3E6CE] hover:border-[#D4A857] hover:text-[#D4A857] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#1E1612] border border-[#D4A857]/15">
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={currentDish.id}
                    custom={direction}
                    initial={{ opacity: 0, scale: 0.92, x: direction * 36 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 1.05, x: direction * -36 }}
                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full h-full relative"
                  >
                    <DishVideoLayer
                      imageUrl={currentDish.image_url}
                      alt={currentDish.name}
                      showBadge
                      priority
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.18em] backdrop-blur-md border ${
                          currentDish.is_veg
                            ? "bg-emerald-950/75 border-emerald-400/40 text-emerald-300"
                            : "bg-rose-950/75 border-rose-400/40 text-rose-300"
                        }`}
                      >
                        {currentDish.is_veg ? "Veg" : "Non-Veg"}
                      </span>
                      {currentDish.is_bestseller && (
                        <span className="px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.18em] bg-[#D4A857]/90 text-[#070606] font-semibold">
                          Bestseller
                        </span>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-5 min-h-[126px] flex flex-col justify-between">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentDish.id + "-meta"}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h2 className="font-serif text-2xl sm:text-3xl text-[#F7F3EB] leading-tight">
                        {currentDish.name}
                      </h2>
                      <span className="font-serif text-2xl text-[#D4A857] shrink-0">
                        {formatINR(currentDish.price)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#B8AD9E] line-clamp-2 leading-relaxed">
                      {currentDish.description}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {dishes.map((d, i) => (
                      <button
                        key={d.id}
                        type="button"
                        aria-label={`View featured dish ${i + 1}: ${d.name}`}
                        onClick={() => {
                          setDirection(i > safeIndex ? 1 : -1);
                          setActiveIndex(i);
                        }}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          i === safeIndex ? "w-7 bg-[#D4A857]" : "w-2 bg-[#F3E6CE]/25 hover:bg-[#F3E6CE]/50"
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectDish(currentDish)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1E1612] border border-[#D4A857]/45 text-xs uppercase tracking-[0.18em] text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606] transition-all cursor-pointer"
                  >
                    View Dish
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4 Luxury Gold-Boxed Highlights Strip (matching attached brand artwork) */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 w-full mt-14">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {cms.highlights.map((item) => (
            <Link
              key={item.title}
              href="/menu"
              className="group p-4 rounded-2xl bg-[#110F0E]/75 backdrop-blur-md border border-[#D4A857]/20 hover:border-[#D4A857]/60 flex items-center gap-3.5 transition-all"
            >
              <span className="w-10 h-10 rounded-xl bg-[#1E1612] border border-[#D4A857]/30 flex items-center justify-center text-[#D4A857] shrink-0 group-hover:scale-105 transition-transform">
                <LuxuryIcon name={item.icon} className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="font-serif text-base sm:text-lg text-[#F7F3EB] truncate">
                  {item.title}
                </p>
                <p className="text-[11px] text-[#B8AD9E]/80 truncate">{item.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
