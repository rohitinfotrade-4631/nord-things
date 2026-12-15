"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

const GALLERY_ITEMS = [
  {
    src: "/images/hero-interior.jpg",
    title: "The Main Dining Room",
    category: "Interiors",
    caption: "Warm pendant lighting over dark espresso wood tables.",
    span: "md:col-span-2 md:row-span-2",
  },
  {
    src: "/images/menu-coffee.jpg",
    title: "Morning Nordic Espresso",
    category: "Café & Roastery",
    caption: "Single-estate Ethiopian Yirgacheffe pulled at 9 bars.",
    span: "md:col-span-1 md:row-span-1",
  },
  {
    src: "/images/chef-story.jpg",
    title: "Final Garnish at the Pass",
    category: "Behind the Scenes",
    caption: "Precision plating before evening service.",
    span: "md:col-span-1 md:row-span-1",
  },
  {
    src: "/images/story-beef.jpg",
    title: "35-Day Dry-Aged Wagyu",
    category: "Signature Plates",
    caption: "Sliced on hot slate with rosemary and bone-marrow jus.",
    span: "md:col-span-1 md:row-span-1",
  },
  {
    src: "/images/story-pizza.jpg",
    title: "Stone-Oven Blistered Burrata",
    category: "Signature Plates",
    caption: "72-hour sourdough crust baked at 480°C.",
    span: "md:col-span-1 md:row-span-1",
  },
  {
    src: "/images/menu-indian.jpg",
    title: "Charcoal Tandoor & Saffron",
    category: "Signature Plates",
    caption: "Binchotan-charred malai tikka & 12-hour saffron makhani.",
    span: "md:col-span-1 md:row-span-1",
  },
  {
    src: "/images/menu-beverages.jpg",
    title: "Smoked Amber Bar",
    category: "Café & Roastery",
    caption: "Salted caramel espresso shakes & oak-smoked elixirs.",
    span: "md:col-span-1 md:row-span-1",
  },
  {
    src: "/images/story-grill.jpg",
    title: "Live Hardwood Embers",
    category: "Behind the Scenes",
    caption: "French-trimmed lamb chops over glowing Binchotan.",
    span: "md:col-span-1 md:row-span-1",
  },
  {
    src: "/images/menu-pasta.jpg",
    title: "Winter Black Truffle Tagliatelle",
    category: "Signature Plates",
    caption: "Fresh egg yolk ribbons shaved tableside.",
    span: "md:col-span-1 md:row-span-1",
  },
  {
    src: "/images/story-sweet.jpg",
    title: "Valrhona Midnight Fondant",
    category: "Signature Plates",
    caption: "Molten 70% dark chocolate with 24k gold leaf.",
    span: "md:col-span-2 md:row-span-1",
  },
];

const FILTERS = ["All", "Interiors", "Signature Plates", "Café & Roastery", "Behind the Scenes"];

export function GallerySection({ showFilters = false }: { showFilters?: boolean }) {
  const [activeFilter, setActiveFilter] = useState("All");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const visibleItems = useMemo(
    () =>
      activeFilter === "All"
        ? GALLERY_ITEMS
        : GALLERY_ITEMS.filter((i) => i.category === activeFilter),
    [activeFilter]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxIdx !== null) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [lightboxIdx]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight")
        setLightboxIdx((i) => (i === null ? null : (i + 1) % visibleItems.length));
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + visibleItems.length) % visibleItems.length
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, visibleItems.length]);

  return (
    <section
      id="gallery"
      aria-label="Restaurant Gallery"
      className="py-20 sm:py-28 bg-[#0B0908] border-t border-[#D4A857]/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
              Visual Archive
            </p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-6xl text-[#F7F3EB] tracking-tight">
              Inside{" "}
              <span className="italic text-[#D4A857] font-normal">NORD THINGS.</span>
            </h2>
          </div>
          <p className="text-sm text-[#B8AD9E] max-w-md">
            Atmosphere, live fire, morning espresso rituals, and plates captured in natural
            and candlelit moments. Click any frame to expand.
          </p>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-2 mb-10">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setActiveFilter(f);
                  setLightboxIdx(null);
                }}
                className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.18em] transition-all cursor-pointer ${
                  activeFilter === f
                    ? "bg-[#D4A857] text-[#070606] font-semibold"
                    : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/20 hover:text-[#F7F3EB]"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        )}

        {/* Editorial Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[180px] sm:auto-rows-[220px] gap-4">
          {visibleItems.map((item, idx) => (
            <motion.button
              key={item.title}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.04 }}
              className={`group relative rounded-2xl overflow-hidden bg-[#110F0E] border border-[#D4A857]/15 text-left cursor-pointer ${
                activeFilter === "All" ? item.span : "col-span-1 row-span-1"
              }`}
            >
              <img
                src={item.src}
                alt={item.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070606]/85 via-transparent to-transparent opacity-70 group-hover:opacity-95 transition-opacity" />
              <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#070606]/70 border border-[#D4A857]/30 flex items-center justify-center text-[#F3E6CE] opacity-0 group-hover:opacity-100 transition-opacity">
                <Expand className="w-3.5 h-3.5" />
              </div>
              <div className="absolute bottom-3.5 left-4 right-4">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#D4A857]">
                  {item.category}
                </p>
                <p className="font-serif text-lg sm:text-xl text-[#F7F3EB] truncate">
                  {item.title}
                </p>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Native <dialog> Fullscreen Lightbox */}
      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setLightboxIdx(null);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setLightboxIdx(null);
        }}
        onWheel={(e) => {
          if (e.target === dialogRef.current) e.preventDefault();
        }}
        aria-label="Gallery Lightbox"
        className="overscroll-contain"
      >
        {lightboxIdx !== null && visibleItems[lightboxIdx] && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-[94vw] max-w-5xl flex items-center justify-center p-2 sm:p-6"
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close lightbox"
              className="absolute top-2 right-2 z-20 w-11 h-11 rounded-full bg-[#110F0E] border border-[#D4A857]/35 text-[#F7F3EB] flex items-center justify-center hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() =>
                setLightboxIdx(
                  (lightboxIdx - 1 + visibleItems.length) % visibleItems.length
                )
              }
              aria-label="Previous photo"
              className="hidden sm:flex w-11 h-11 rounded-full bg-[#110F0E] border border-[#D4A857]/35 text-[#F7F3EB] items-center justify-center hover:bg-[#D4A857] hover:text-[#070606] transition-colors mr-4 shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center">
              <img
                src={visibleItems[lightboxIdx].src}
                alt={visibleItems[lightboxIdx].title}
                className="max-h-[76vh] w-auto rounded-2xl object-contain border border-[#D4A857]/25 shadow-2xl"
              />
              <div className="mt-4 text-center">
                <p className="text-[11px] uppercase tracking-[0.26em] text-[#D4A857]">
                  {visibleItems[lightboxIdx].category}
                </p>
                <p className="mt-1 font-serif text-2xl text-[#F7F3EB]">
                  {visibleItems[lightboxIdx].title}
                </p>
                <p className="mt-1 text-xs text-[#B8AD9E]">
                  {visibleItems[lightboxIdx].caption}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLightboxIdx((lightboxIdx + 1) % visibleItems.length)}
              aria-label="Next photo"
              className="hidden sm:flex w-11 h-11 rounded-full bg-[#110F0E] border border-[#D4A857]/35 text-[#F7F3EB] items-center justify-center hover:bg-[#D4A857] hover:text-[#070606] transition-colors ml-4 shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}
