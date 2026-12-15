"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NordLogo } from "./Logo";
import { NamasteIcon } from "./LuxuryIcon";

export function BrandPreloader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const timer = setTimeout(
      () => setVisible(false),
      prefersReduced ? 150 : 950
    );
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="brand-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } }}
          aria-hidden="true"
          className="fixed inset-0 z-[100] bg-[#070606] flex flex-col items-center justify-center p-6 pointer-events-none select-none"
        >
          {/* Ambient radial glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle at 50% 48%, rgba(212, 168, 87, 0.16), transparent 60%)",
            }}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-col items-center gap-6"
          >
            {/* Orbital gold shimmer ring around N emblem */}
            <div className="relative w-24 h-24 flex items-center justify-center">
              <div className="nord-orbit-spin absolute inset-0 rounded-full border border-[#D4A857]/20 border-t-[#D4A857] border-r-[#F3E6CE]/60" />
              <div className="w-20 h-20 rounded-full bg-[#110F0E] border border-[#D4A857]/25 flex items-center justify-center shadow-[0_0_40px_rgba(212,168,87,0.18)]">
                <NordLogo compact />
              </div>
            </div>

            {/* Wordmark */}
            <div className="text-center space-y-2">
              <p className="font-serif text-2xl sm:text-3xl tracking-[0.28em] text-[#F7F3EB] uppercase">
                NORD THINGS
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full nord-shimmer border border-[#D4A857]/30">
                <NamasteIcon className="w-4 h-4 text-[#D4A857]" />
                <span className="text-[10px] uppercase tracking-[0.28em] text-[#F3E6CE]">
                  Namaste · Welcome
                </span>
              </div>
            </div>

            {/* Gold Shimmer Loading Bar */}
            <div className="w-48 h-0.5 rounded-full bg-[#1E1612] overflow-hidden">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "100%" }}
                transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
                className="w-1/2 h-full bg-gradient-to-r from-transparent via-[#D4A857] to-transparent"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
