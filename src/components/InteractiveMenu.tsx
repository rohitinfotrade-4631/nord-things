"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  LayoutGrid,
  Leaf,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  normalizeVariation,
  type Category,
  type MenuItem,
  type SizeOption,
} from "@/types";
import { formatINR, useCart } from "@/context/CartContext";
import { useDiet } from "@/context/DietContext";
import { DishVideoLayer } from "./DishVideoLayer";
import { LuxuryIcon } from "./LuxuryIcon";

interface InteractiveMenuProps {
  categories: Category[];
  items: MenuItem[];
  activeSlug: string;
  onSelectSlug: (slug: string) => void;
  onSelectDish: (dish: MenuItem) => void;
}

export function InteractiveMenu({
  categories,
  items,
  activeSlug,
  onSelectSlug,
  onSelectDish,
}: InteractiveMenuProps) {
  const { items: cartItems, addItem, updateQuantity } = useCart();
  const { dietMode, setDietMode, matchesDiet } = useDiet();

  const [quickFilter, setQuickFilter] = useState<"all" | "bestseller" | "special" | "quick">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [cardSizeIdx, setCardSizeIdx] = useState<Record<string, number>>({});
  const [repeatPromptId, setRepeatPromptId] = useState<string | null>(null);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const catStripRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateCatScroll = () => {
    const el = catStripRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateCatScroll();
    window.addEventListener("resize", updateCatScroll);
    return () => window.removeEventListener("resize", updateCatScroll);
  }, [dietMode, showAllCategories]);

  const scrollCatStrip = (dir: -1 | 1) => {
    catStripRef.current?.scrollBy({ left: dir * 280, behavior: "smooth" });
  };

  const hasCustomOptions = (item: MenuItem) =>
    item.sizes.length > 1 || item.variations.length > 1 || item.customizations.length > 0;

  // Categories that still have items under current dietMode (or all if dietMode === 'all')
  const visibleCategories = useMemo(() => {
    if (dietMode === "all") return categories;
    return categories.filter((c) =>
      items.some((item) => item.category_id === c.id && matchesDiet(item))
    );
  }, [categories, items, dietMode, matchesDiet]);

  const activeCategory = useMemo(
    () => visibleCategories.find((c) => c.slug === activeSlug) || null,
    [visibleCategories, activeSlug]
  );

  const backgroundImage = activeCategory?.image_url || "/images/hero-interior.jpg";
  const headingTitle = activeCategory ? activeCategory.name : "All Culinary Creations";
  const headingDescription = activeCategory
    ? activeCategory.description
    : "Explore the complete NORD THINGS repertoire—from single-origin Nordic roasts to 35-day dry-aged cuts, Pan-Asian dim sum, and South Indian heritage craft.";

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (!matchesDiet(item)) return false;
      if (activeSlug !== "all") {
        const cat = categories.find((c) => c.id === item.category_id);
        if (cat?.slug !== activeSlug) return false;
      }
      if (quickFilter === "bestseller" && !item.is_bestseller) return false;
      if (quickFilter === "special" && !item.is_chef_special) return false;
      if (quickFilter === "quick") {
        const mins = parseInt(item.prep_time || "20", 10);
        if (Number.isNaN(mins) || mins > 15) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          (item.category_name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, categories, activeSlug, quickFilter, searchQuery, matchesDiet]);

  const getSelectedSize = (item: MenuItem): SizeOption | null => {
    if (item.sizes.length === 0) return null;
    const idx = cardSizeIdx[item.id] ?? 0;
    return item.sizes[idx] || item.sizes[0];
  };

  const handleQuickAdd = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation();
    // If dish has variants or add-ons, always ask the guest to choose in the modal
    if (hasCustomOptions(item)) {
      onSelectDish(item);
      return;
    }
    const size = getSelectedSize(item);
    const firstVar = item.variations.length > 0 ? normalizeVariation(item.variations[0]) : null;
    addItem(item, 1, size, firstVar?.label || null, [], firstVar?.priceDelta || 0);
    setJustAddedId(item.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === item.id ? null : curr));
    }, 1000);
  };

  return (
    <section
      id="menu"
      aria-label="Interactive Menu"
      className="relative min-h-screen py-20 sm:py-28 bg-[#070606] overflow-hidden"
    >
      {/* Dynamic Crossfading Category Background */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={backgroundImage}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 0.22, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <img
              src={backgroundImage}
              alt=""
              className="w-full h-full object-cover blur-[2px]"
            />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-[#070606] via-[#070606]/84 to-[#070606]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Top Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857] flex items-center gap-2">
              <LuxuryIcon name={activeCategory?.icon || "UtensilsCrossed"} className="w-3.5 h-3.5" />
              Curated Menu
            </p>
            <AnimatePresence mode="wait">
              <motion.div
                key={headingTitle}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <h2 className="mt-2 font-serif text-4xl sm:text-5xl lg:text-6xl text-[#F7F3EB] tracking-tight">
                  {headingTitle}
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#B8AD9E] max-w-2xl leading-relaxed">
                  {headingDescription}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Search & Global Dietary Mode */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-initial min-w-[210px]">
              <Search className="w-4 h-4 text-[#B8AD9E]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, ingredients..."
                aria-label="Search menu items"
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#110F0E]/90 border border-[#D4A857]/25 text-xs text-[#F7F3EB] placeholder:text-[#B8AD9E]/50 focus:outline-none focus:border-[#D4A857]"
              />
            </div>

            <div className="inline-flex rounded-full bg-[#110F0E]/90 border border-[#D4A857]/25 p-1">
              {(
                [
                  { id: "all", label: "All", dot: "bg-[#D4A857]" },
                  { id: "veg", label: "Pure Veg", dot: "bg-emerald-400" },
                  { id: "nonveg", label: "Non-Veg", dot: "bg-rose-500" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDietMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.14em] transition-all cursor-pointer ${
                    dietMode === tab.id
                      ? "bg-[#D4A857] text-[#070606] font-semibold"
                      : "text-[#B8AD9E] hover:text-[#F7F3EB]"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      dietMode === tab.id ? "bg-[#070606]" : tab.dot
                    }`}
                  />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Add-on Feature Filter Strip */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#B8AD9E]/75 mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4A857]" />
            Filters:
          </span>
          {(
            [
              { id: "all", label: "All Dishes", icon: Sparkles },
              { id: "bestseller", label: "Bestsellers", icon: Flame },
              { id: "special", label: "Chef’s Specials", icon: Award },
              { id: "quick", label: "Quick Prep (≤15m)", icon: Clock },
            ] as const
          ).map((f) => {
            const Icon = f.icon;
            const active = quickFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setQuickFilter(f.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-[0.14em] border transition-all cursor-pointer ${
                  active
                    ? "bg-[#1E1612] border-[#D4A857] text-[#F3E6CE]"
                    : "bg-[#110F0E]/60 border-[#D4A857]/15 text-[#B8AD9E] hover:border-[#D4A857]/40"
                }`}
              >
                <Icon className="w-3 h-3 text-[#D4A857]" />
                {f.label}
              </button>
            );
          })}
          <span className="ml-auto text-[11px] text-[#B8AD9E]/70">
            Showing <strong className="text-[#F3E6CE]">{filteredItems.length}</strong>{" "}
            {dietMode === "veg" ? "vegetarian " : dietMode === "nonveg" ? "non-veg " : ""}
            dishes
          </span>
        </div>

        {/* Animated Category Navigation with Scroll Arrows & View-All Grid Toggle */}
        <div className="mb-10 pb-4 border-b border-[#D4A857]/15 space-y-3">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#B8AD9E]/75">
            <span>Browse {visibleCategories.length} Menu Categories</span>
            <button
              type="button"
              onClick={() => setShowAllCategories((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[#D4A857] hover:text-[#F3E6CE] cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              {showAllCategories ? "Compact Strip" : "View All Categories"}
            </button>
          </div>

          <div className="relative flex items-center">
            {!showAllCategories && canScrollLeft && (
              <button
                type="button"
                onClick={() => scrollCatStrip(-1)}
                aria-label="Scroll categories left"
                className="absolute left-0 z-20 w-9 h-9 rounded-full bg-[#110F0E]/95 border border-[#D4A857]/45 text-[#D4A857] flex items-center justify-center shadow-lg hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            <div
              ref={catStripRef}
              onScroll={updateCatScroll}
              role="tablist"
              aria-label="Menu Categories"
              className={
                showAllCategories
                  ? "flex flex-wrap items-center gap-2.5"
                  : `no-scrollbar flex items-center gap-2.5 overflow-x-auto py-1 ${
                      canScrollLeft ? "pl-11" : ""
                    } ${canScrollRight ? "pr-11" : ""}`
              }
            >
              <button
                role="tab"
                type="button"
                aria-selected={activeSlug === "all"}
                onClick={() => onSelectSlug("all")}
                className={`relative shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                  activeSlug === "all"
                    ? "text-[#070606] font-semibold"
                    : "text-[#B8AD9E] hover:text-[#F3E6CE] bg-[#110F0E]/70 border border-[#D4A857]/15"
                }`}
              >
                {activeSlug === "all" && (
                  <motion.span
                    layoutId="activeCategoryPill"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#D4A857]"
                  />
                )}
                <Sparkles className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">All Items</span>
              </button>

              {visibleCategories.map((cat) => {
                const isSelected = activeSlug === cat.slug;
                return (
                  <button
                    key={cat.id}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    onClick={() => onSelectSlug(cat.slug)}
                    className={`relative shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                      isSelected
                        ? "text-[#070606] font-semibold"
                        : "text-[#B8AD9E] hover:text-[#F3E6CE] bg-[#110F0E]/70 border border-[#D4A857]/15"
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="activeCategoryPill"
                        transition={{ type: "spring", stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-[#D4A857]"
                      />
                    )}
                    <LuxuryIcon name={cat.icon} className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {!showAllCategories && canScrollRight && (
              <button
                type="button"
                onClick={() => scrollCatStrip(1)}
                aria-label="Scroll categories right"
                className="absolute right-0 z-20 w-9 h-9 rounded-full bg-[#110F0E]/95 border border-[#D4A857]/45 text-[#D4A857] flex items-center justify-center shadow-lg hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Food Cards Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeSlug}-${dietMode}-${quickFilter}-${searchQuery}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8"
          >
            {filteredItems.length === 0 ? (
              <div className="col-span-full py-20 text-center rounded-3xl bg-[#110F0E]/70 border border-[#D4A857]/15 space-y-3">
                <Leaf className="w-8 h-8 text-[#D4A857]/60 mx-auto" />
                <p className="font-serif text-2xl text-[#F3E6CE]">No matching dishes found</p>
                <p className="text-sm text-[#B8AD9E]">
                  Try clearing your search/filters or switching dietary mode.
                </p>
              </div>
            ) : (
              filteredItems.map((item, idx) => {
                const isAdded = justAddedId === item.id;
                const editorialTall = idx % 4 === 1;
                const selectedSize = getSelectedSize(item);
                const firstVar =
                  item.variations.length > 0
                    ? normalizeVariation(item.variations[0])
                    : null;
                const livePrice =
                  item.price + (selectedSize?.priceDelta || 0) + (firstVar?.priceDelta || 0);

                // All cart entries for this dish
                const dishCartItems = cartItems.filter((ci) => ci.menuItem.id === item.id);
                const totalDishQty = dishCartItems.reduce((s, ci) => s + ci.quantity, 0);
                const latestCartItem = dishCartItems[dishCartItems.length - 1];

                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.48,
                      delay: Math.min(idx * 0.05, 0.35),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -6 }}
                    onClick={() => onSelectDish(item)}
                    className="group cursor-pointer rounded-3xl bg-[#110F0E]/90 border border-[#D4A857]/15 hover:border-[#D4A857]/45 overflow-hidden flex flex-col justify-between shadow-[0_20px_50px_rgba(0,0,0,0.55)] hover:shadow-[0_28px_70px_rgba(212,168,87,0.12)] transition-all duration-300"
                  >
                    <div>
                      {/* Dish Video Layering Container */}
                      <div
                        className={`relative w-full overflow-hidden bg-[#1E1612] ${
                          editorialTall ? "aspect-[4/3.2]" : "aspect-[4/3]"
                        }`}
                      >
                        <DishVideoLayer
                          imageUrl={item.image_url}
                          alt={item.name}
                          showBadge
                          className="transition-transform duration-700 ease-out group-hover:scale-105"
                        />

                        {/* Badges */}
                        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10">
                          <span
                            title={item.is_veg ? "Vegetarian" : "Non-Vegetarian"}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#070606]/75 backdrop-blur-md border border-white/10 text-[10px] uppercase tracking-[0.14em] text-[#F7F3EB]"
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                item.is_veg ? "bg-emerald-400" : "bg-rose-500"
                              }`}
                            />
                            {item.is_veg ? "Veg" : "Non-Veg"}
                          </span>

                          {item.is_bestseller && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-bold uppercase tracking-[0.15em]">
                              <Sparkles className="w-2.5 h-2.5" />
                              Bestseller
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-5 sm:p-6 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-serif text-xl sm:text-2xl text-[#F7F3EB] group-hover:text-[#D4A857] transition-colors leading-snug">
                            {item.name}
                          </h3>
                          <span className="font-serif text-xl text-[#D4A857] shrink-0">
                            {formatINR(livePrice)}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#B8AD9E] line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>

                        {/* Quick Inline Size / Variant Pills with Live Price Update */}
                        {item.sizes.length > 1 && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex flex-wrap gap-1.5 pt-1"
                          >
                            {item.sizes.map((sz, sIdx) => {
                              const active = (cardSizeIdx[item.id] ?? 0) === sIdx;
                              return (
                                <button
                                  key={sz.label}
                                  type="button"
                                  onClick={() =>
                                    setCardSizeIdx((prev) => ({
                                      ...prev,
                                      [item.id]: sIdx,
                                    }))
                                  }
                                  className={`px-2.5 py-1 rounded-full text-[10px] border transition-colors cursor-pointer ${
                                    active
                                      ? "bg-[#D4A857]/20 border-[#D4A857] text-[#F3E6CE]"
                                      : "bg-[#070606]/70 border-[#D4A857]/15 text-[#B8AD9E] hover:border-[#D4A857]/40"
                                  }`}
                                >
                                  {sz.label}
                                  {sz.priceDelta > 0 ? ` +${formatINR(sz.priceDelta)}` : ""}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Action */}
                    <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-2.5 flex items-center justify-between gap-3 border-t border-[#F3E6CE]/5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#B8AD9E]/75">
                        <Clock className="w-3 h-3 text-[#D4A857]" />
                        {item.prep_time}
                      </span>

                      {totalDishQty > 0 && latestCartItem ? (
                        repeatPromptId === item.id ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                updateQuantity(latestCartItem.cartKey, 1);
                                setRepeatPromptId(null);
                              }}
                              className="px-3 py-1.5 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.12em] cursor-pointer"
                            >
                              Repeat
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRepeatPromptId(null);
                                onSelectDish(item);
                              }}
                              className="px-3 py-1.5 rounded-full border border-[#D4A857]/40 bg-[#1E1612] text-[#F3E6CE] text-[10px] uppercase tracking-[0.12em] cursor-pointer"
                            >
                              New
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-2 rounded-full bg-[#D4A857] text-[#070606] px-2.5 py-1 font-semibold text-xs"
                          >
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => updateQuantity(latestCartItem.cartKey, -1)}
                              className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/10 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-4 text-center">{totalDishQty}</span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => {
                                if (hasCustomOptions(item)) {
                                  setRepeatPromptId(item.id);
                                } else {
                                  updateQuantity(latestCartItem.cartKey, 1);
                                }
                              }}
                              className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/10 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => handleQuickAdd(e, item)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs uppercase tracking-[0.16em] font-medium transition-all cursor-pointer ${
                            isAdded
                              ? "bg-[#F3E6CE] text-[#070606] font-semibold"
                              : "bg-[#1E1612] border border-[#D4A857]/40 text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606]"
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Added
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              {hasCustomOptions(item) ? "Customize · " : "Add · "}
                              {formatINR(livePrice)}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </motion.article>
                );
              })
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
