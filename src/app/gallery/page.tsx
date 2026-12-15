import React from "react";
import { PageShell } from "@/components/PageShell";
import { GallerySection } from "@/components/GallerySection";

export const dynamic = "force-dynamic";

export default function GalleryPage() {
  return (
    <PageShell>
      <section className="relative pt-32 pb-14 sm:pt-40 sm:pb-16 bg-[#070606] border-b border-[#D4A857]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
            Photography &amp; Atmosphere
          </p>
          <h1 className="mt-3 font-serif text-5xl sm:text-6xl lg:text-7xl text-[#F7F3EB] tracking-tight">
            The Visual{" "}
            <span className="italic text-[#D4A857] font-normal">Gallery.</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#B8AD9E] max-w-2xl leading-relaxed font-light">
            Step inside our candlelit dining room, open Binchotan hearth, and specialty
            roastery bar. Filter by chapter or click any frame to inspect in fullscreen.
          </p>
        </div>
      </section>

      <GallerySection showFilters />
    </PageShell>
  );
}
