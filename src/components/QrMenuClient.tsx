"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ConciergeBell, LayoutGrid, Search, Sparkles } from "lucide-react";
import { normalizeVariation, type Category, type MenuItem } from "@/types";
import { formatINR } from "@/context/CartContext";
import { NordLogo } from "./Logo";
import { LuxuryIcon } from "./LuxuryIcon";

interface QrMenuClientProps {
  categories: Category[];
  items: MenuItem[];
  brandName: string;
  tagline: string;
  tableName?: string;
}

export function QrMenuClient({
  categories,
  items,
  brandName,
  tagline,
  tableName,
}: QrMenuClientProps) {
  const [activeSlug, setActiveSlug] = useState("all");
  const [diet, setDiet] = useState<"all" | "veg" | "nonveg">("all");
  const [search, setSearch] = useState("");
  const [showAllCats, setShowAllCats] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = () => {
    const el = stripRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [diet, showAllCats]);

  const scrollStrip = (dir: -1 | 1) => {
    stripRef.current?.scrollBy({ left: dir * 240, behavior: "smooth" });
  };

  const visibleCategories = useMemo(() => {
    if (diet === "all") return categories;
    return categories.filter((c) =>
      items.some(
        (i) => i.category_id === c.id && (diet === "veg" ? i.is_veg : !i.is_veg)
      )
    );
  }, [categories, items, diet]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (diet === "veg" && !item.is_veg) return false;
      if (diet === "nonveg" && item.is_veg) return false;
      if (activeSlug !== "all") {
        const cat = categories.find((c) => c.id === item.category_id);
        if (cat?.slug !== activeSlug) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, categories, activeSlug, diet, search]);

  return (
    <div className="min-h-screen bg-[#070606] text-[#F7F3EB] pb-16">
      {/* Compact Luxury Header (View-Only Table Menu) */}
      <header className="sticky top-0 z-30 bg-[#070606]/92 backdrop-blur-xl border-b border-[#D4A857]/20 px-4 py-3.5">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <NordLogo brandName={brandName} tagline={tagline} />

          <div className="flex items-center gap-2">
            {tableName && (
              <span className="px-3 py-1 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-bold uppercase tracking-[0.16em]">
                {tableName}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E1612] border border-[#D4A857]/30 text-[10px] uppercase tracking-[0.16em] text-[#F3E6CE]">
              <ConciergeBell className="w-3 h-3 text-[#D4A857]" />
              Order with Waiter
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-6 space-y-5">
        {/* Search + Pure Veg / Non-Veg Toggle */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#B8AD9E]/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes, soups, coffee, Chinese..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#110F0E] border border-[#D4A857]/20 text-xs text-[#F7F3EB] placeholder:text-[#B8AD9E]/50 focus:outline-none focus:border-[#D4A857]"
            />
          </div>

          <div className="inline-flex rounded-full bg-[#110F0E] border border-[#D4A857]/20 p-1 self-start">
            {(
              [
                { id: "all", label: "All", dot: "bg-[#D4A857]" },
                { id: "veg", label: "Pure Veg", dot: "bg-emerald-400" },
                { id: "nonveg", label: "Non-Veg", dot: "bg-rose-500" },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDiet(d.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.14em] cursor-pointer ${
                  diet === d.id
                    ? "bg-[#D4A857] text-[#070606] font-semibold"
                    : "text-[#B8AD9E]"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    diet === d.id ? "bg-[#070606]" : d.dot
                  }`}
                />
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Navigation with Scroll Arrows, Edge Fades & Expand-All Grid Toggle */}
        <div className="space-y-2 pb-3 border-b border-[#D4A857]/15">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[#B8AD9E]/75">
            <span>Categories ({visibleCategories.length})</span>
            <button
              type="button"
              onClick={() => setShowAllCats((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[#D4A857] hover:text-[#F3E6CE] cursor-pointer"
            >
              <LayoutGrid className="w-3 h-3" />
              {showAllCats ? "Compact Strip" : "View All Categories"}
            </button>
          </div>

          {showAllCats ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveSlug("all")}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] uppercase tracking-[0.14em] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                  activeSlug === "all"
                    ? "bg-[#D4A857] text-[#070606] font-semibold"
                    : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
                }`}
              >
                <Sparkles className="w-3 h-3" />
                All ({filteredItems.length})
              </button>
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveSlug(cat.slug)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] uppercase tracking-[0.14em] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                    activeSlug === cat.slug
                      ? "bg-[#D4A857] text-[#070606] font-semibold"
                      : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
                  }`}
                >
                  <LuxuryIcon name={cat.icon} className="w-3 h-3" />
                  {cat.name}
                </button>
              ))}
            </div>
          ) : (
            <div className="relative flex items-center">
              {canScrollLeft && (
                <button
                  type="button"
                  onClick={() => scrollStrip(-1)}
                  aria-label="Scroll categories left"
                  className="absolute left-0 z-20 w-8 h-8 rounded-full bg-[#110F0E]/95 border border-[#D4A857]/40 text-[#D4A857] flex items-center justify-center shadow-lg hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}

              <div
                ref={stripRef}
                onScroll={updateScrollState}
                className={`no-scrollbar flex items-center gap-2 overflow-x-auto py-1 ${
                  canScrollLeft ? "pl-10" : ""
                } ${canScrollRight ? "pr-10" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => setActiveSlug("all")}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] uppercase tracking-[0.14em] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                    activeSlug === "all"
                      ? "bg-[#D4A857] text-[#070606] font-semibold"
                      : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  All ({filteredItems.length})
                </button>

                {visibleCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveSlug(cat.slug)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] uppercase tracking-[0.14em] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                      activeSlug === cat.slug
                        ? "bg-[#D4A857] text-[#070606] font-semibold"
                        : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
                    }`}
                  >
                    <LuxuryIcon name={cat.icon} className="w-3 h-3" />
                    {cat.name}
                  </button>
                ))}
              </div>

              {canScrollRight && (
                <button
                  type="button"
                  onClick={() => scrollStrip(1)}
                  aria-label="Scroll categories right"
                  className="absolute right-0 z-20 w-8 h-8 rounded-full bg-[#110F0E]/95 border border-[#D4A857]/40 text-[#D4A857] flex items-center justify-center shadow-lg hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Compact Scannable Short Dish List (View-Only) */}
        <div className="divide-y divide-[#D4A857]/10 rounded-3xl bg-[#110F0E]/90 border border-[#D4A857]/15 overflow-hidden">
          {filteredItems.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#B8AD9E]">
              No matching items in this category.
            </div>
          ) : (
            filteredItems.map((item) => {
              const sizeChips = item.sizes
                .filter((s) => s.priceDelta > 0)
                .map((s) => `${s.label} +${formatINR(s.priceDelta)}`);
              const varChips = item.variations
                .map((v) => normalizeVariation(v))
                .filter((v) => v.priceDelta > 0)
                .map((v) => `${v.label} +${formatINR(v.priceDelta)}`);
              const addonChips = item.customizations.map(
                (a) => `${a.label} +${formatINR(a.price)}`
              );
              const extras = [...sizeChips, ...varChips, ...addonChips];

              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex items-start gap-3.5 hover:bg-[#1E1612]/40 transition-colors"
                >
                  <img
                    src={item.image_url}
                    alt={item.name}
                    loading="lazy"
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover shrink-0 border border-[#D4A857]/15"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          title={item.is_veg ? "Veg" : "Non-Veg"}
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            item.is_veg ? "bg-emerald-400" : "bg-rose-500"
                          }`}
                        />
                        <h2 className="font-serif text-lg sm:text-xl text-[#F7F3EB] leading-snug truncate">
                          {item.name}
                        </h2>
                        {item.is_bestseller && (
                          <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#D4A857]/20 border border-[#D4A857]/40 text-[9px] uppercase tracking-[0.14em] text-[#D4A857]">
                            Bestseller
                          </span>
                        )}
                      </div>
                      <span className="font-serif text-lg sm:text-xl text-[#D4A857] shrink-0">
                        {formatINR(item.price)}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-[#B8AD9E] line-clamp-1">
                      {item.description}
                    </p>

                    {extras.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {extras.map((ex) => (
                          <span
                            key={ex}
                            className="px-2 py-0.5 rounded-full bg-[#070606] border border-[#D4A857]/20 text-[10px] text-[#F3E6CE]"
                          >
                            {ex}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <p className="text-center text-[11px] uppercase tracking-[0.22em] text-[#B8AD9E]/60 pt-2">
          View-Only Digital Table Menu · Please place your order with our server
        </p>
      </main>
    </div>
  );
}
