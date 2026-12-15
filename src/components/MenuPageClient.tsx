"use client";

import React, { useMemo, useState } from "react";
import type { Category, MenuItem } from "@/types";
import { InteractiveMenu } from "./InteractiveMenu";
import { ChefsSpecialSection } from "./ChefsSpecialSection";
import { FoodDetailModal } from "./FoodDetailModal";
import { Flame, Sparkles, Utensils } from "lucide-react";

interface MenuPageClientProps {
  categories: Category[];
  items: MenuItem[];
  initialCategorySlug?: string;
}

export function MenuPageClient({
  categories,
  items,
  initialCategorySlug = "all",
}: MenuPageClientProps) {
  const validInitial =
    initialCategorySlug === "all" ||
    categories.some((c) => c.slug === initialCategorySlug)
      ? initialCategorySlug
      : "all";

  const [activeSlug, setActiveSlug] = useState(validInitial);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);

  const chefSpecials = useMemo(() => {
    const list = items.filter((i) => i.is_chef_special);
    return list.length > 0 ? list : items.slice(0, 4);
  }, [items]);

  return (
    <>
      {/* Dedicated Menu Hero */}
      <section className="relative pt-32 pb-16 sm:pt-40 sm:pb-20 bg-[#070606] border-b border-[#D4A857]/15 overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <img
            src="/images/story-beef.jpg"
            alt="NORD THINGS Culinary Menu"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070606] via-[#070606]/80 to-[#070606]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
            Gastronomy &amp; Roastery
          </p>
          <h1 className="mt-3 font-serif text-5xl sm:text-6xl lg:text-7xl text-[#F7F3EB] tracking-tight">
            The Complete{" "}
            <span className="italic text-[#D4A857] font-normal">Menu.</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#B8AD9E] max-w-2xl leading-relaxed font-light">
            Every plate is prepared to order—from single-estate pour-overs and 72-hour
            stone-baked sourdough to 35-day Himalayan salt-aged cuts. Tap any dish to
            watch its culinary film layer and customize your order.
          </p>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl">
            {[
              {
                icon: Flame,
                title: "Live Binchotan Hearth",
                text: "480°C hardwood & charcoal searing",
              },
              {
                icon: Utensils,
                title: "Customisable Plates",
                text: "Sizes, doneness & truffle add-ons",
              },
              {
                icon: Sparkles,
                title: "100% Freshly Prepared",
                text: "All prices in INR · 5% GST at checkout",
              },
            ].map((pill) => {
              const Icon = pill.icon;
              return (
                <div
                  key={pill.title}
                  className="p-4 rounded-2xl bg-[#110F0E]/85 border border-[#D4A857]/20 backdrop-blur-md flex items-start gap-3"
                >
                  <Icon className="w-4 h-4 text-[#D4A857] shrink-0 mt-1" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F7F3EB]">
                      {pill.title}
                    </p>
                    <p className="mt-1 text-xs text-[#B8AD9E]">{pill.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <InteractiveMenu
        categories={categories}
        items={items}
        activeSlug={activeSlug}
        onSelectSlug={setActiveSlug}
        onSelectDish={(dish) => setSelectedDish(dish)}
      />

      <ChefsSpecialSection
        specials={chefSpecials}
        onSelectDish={(dish) => setSelectedDish(dish)}
      />

      <FoodDetailModal
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
      />
    </>
  );
}
