"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChefHat, ChevronLeft, ChevronRight } from "lucide-react";
import type { MenuItem } from "@/types";
import { formatINR } from "@/context/CartContext";
import { useDiet } from "@/context/DietContext";
import { DishVideoLayer } from "./DishVideoLayer";

interface ChefsSpecialSectionProps {
  specials: MenuItem[];
  onSelectDish: (dish: MenuItem) => void;
}

export function ChefsSpecialSection({
  specials,
  onSelectDish,
}: ChefsSpecialSectionProps) {
  const { matchesDiet } = useDiet();
  const filtered = specials.filter(matchesDiet);
  const [index, setIndex] = useState(0);
  if (filtered.length === 0) return null;

  const current = filtered[index % filtered.length];
  const prev = () => setIndex((i) => (i - 1 + filtered.length) % filtered.length);
  const next = () => setIndex((i) => (i + 1) % filtered.length);

  return (
    <section
      aria-label="Chef's Specials"
      className="relative py-24 sm:py-32 bg-gradient-to-b from-[#070606] via-[#1B130F] to-[#070606] border-y border-[#D4A857]/15 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <div className="inline-flex items-center gap-2 text-[#D4A857] text-[11px] uppercase tracking-[0.32em]">
              <ChefHat className="w-4 h-4" />
              <span>Chef’s Table Selection</span>
            </div>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-6xl text-[#F7F3EB] tracking-tight">
              Chef’s{" "}
              <span className="italic text-[#D4A857] font-normal">Specials.</span>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous chef special"
              className="w-11 h-11 rounded-full border border-[#D4A857]/30 flex items-center justify-center text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next chef special"
              className="w-11 h-11 rounded-full border border-[#D4A857]/30 flex items-center justify-center text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Large Image-Led Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center rounded-[2rem] bg-[#110F0E]/85 border border-[#D4A857]/20 p-5 sm:p-8 lg:p-10 shadow-[0_30px_90px_rgba(0,0,0,0.75)]">
          <div className="lg:col-span-7 relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#1E1612]">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full"
              >
                <DishVideoLayer
                  imageUrl={current.image_url}
                  alt={current.name}
                  showBadge
                />
              </motion.div>
            </AnimatePresence>
            <div className="absolute bottom-4 left-4 px-3.5 py-1.5 rounded-full bg-[#070606]/80 backdrop-blur-md border border-[#D4A857]/30 text-[11px] uppercase tracking-[0.2em] text-[#D4A857]">
              Limited Evening Service
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id + "-info"}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between text-xs text-[#B8AD9E]">
                  <span className="uppercase tracking-[0.22em]">
                    0{(index % filtered.length) + 1} / 0{filtered.length}
                  </span>
                  <span>{current.prep_time}</span>
                </div>
                <h3 className="font-serif text-3xl sm:text-4xl text-[#F7F3EB] leading-tight">
                  {current.name}
                </h3>
                <p className="font-serif text-3xl text-[#D4A857]">
                  {formatINR(current.price)}
                </p>
                <p className="text-sm sm:text-base text-[#B8AD9E] leading-relaxed font-light">
                  {current.full_description || current.description}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="space-y-5 pt-2">
              <button
                type="button"
                onClick={() => onSelectDish(current)}
                className="inline-flex items-center gap-3 px-7 py-3.5 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#F3E6CE] transition-colors cursor-pointer"
              >
                Discover Dish
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Thumbnail Strip */}
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pt-2">
                {filtered.map((sp, i) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Select ${sp.name}`}
                    className={`relative w-14 h-14 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                      i === index
                        ? "border-[#D4A857] scale-105"
                        : "border-transparent opacity-50 hover:opacity-85"
                    }`}
                  >
                    <img
                      src={sp.image_url}
                      alt={sp.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
