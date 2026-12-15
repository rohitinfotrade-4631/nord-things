import React from "react";
import { NordLogo } from "@/components/Logo";
import { NamasteIcon } from "@/components/LuxuryIcon";

export default function Loading() {
  return (
    <div className="min-h-screen bg-[#070606] text-[#F7F3EB] pt-28 pb-20 px-4 sm:px-6 lg:px-10">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Top Animated Logo & Namaste Shimmer Header */}
        <div className="flex flex-col items-center justify-center py-8 gap-4">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="nord-orbit-spin absolute inset-0 rounded-full border border-[#D4A857]/20 border-t-[#D4A857]" />
            <div className="w-13 h-13 rounded-full bg-[#110F0E] border border-[#D4A857]/25 flex items-center justify-center">
              <NordLogo compact />
            </div>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full nord-shimmer border border-[#D4A857]/25">
            <NamasteIcon className="w-3.5 h-3.5 text-[#D4A857]" />
            <span className="text-[10px] uppercase tracking-[0.26em] text-[#F3E6CE]">
              Namaste · Preparing Experience
            </span>
          </div>
        </div>

        {/* Luxury Section Shimmer Skeletons */}
        <div className="space-y-4 max-w-2xl">
          <div className="h-3 w-36 rounded-full nord-shimmer" />
          <div className="h-12 w-3/4 rounded-2xl nord-shimmer" />
          <div className="h-4 w-full rounded-full nord-shimmer" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="rounded-3xl bg-[#110F0E] border border-[#D4A857]/10 overflow-hidden"
            >
              <div className="aspect-[4/3] w-full nord-shimmer" />
              <div className="p-6 space-y-3">
                <div className="h-6 w-2/3 rounded-lg nord-shimmer" />
                <div className="h-3 w-full rounded-full nord-shimmer" />
                <div className="h-3 w-4/5 rounded-full nord-shimmer" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
