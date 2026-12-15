"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Category, CmsConfig, MenuItem } from "@/types";
import { Navbar } from "./Navbar";
import { HeroSection } from "./HeroSection";
import { StorytellingSection } from "./StorytellingSection";
import { ExplodedBurgerSection } from "./ExplodedBurgerSection";
import { InteractiveMenu } from "./InteractiveMenu";
import { ChefsSpecialSection } from "./ChefsSpecialSection";
import { FooterSection } from "./FooterSection";
import { FoodDetailModal } from "./FoodDetailModal";
import { CartDrawer } from "./CartDrawer";

interface NordHomeClientProps {
  initialCategories: Category[];
  initialItems: MenuItem[];
  whatsappNumber: string;
  cms: CmsConfig;
}

export function NordHomeClient({
  initialCategories,
  initialItems,
  whatsappNumber,
  cms,
}: NordHomeClientProps) {
  const router = useRouter();
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>("all");
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);

  const featuredDishes = useMemo(() => {
    const specials = initialItems.filter((i) => i.is_bestseller || i.is_chef_special);
    return specials.length > 0 ? specials : initialItems;
  }, [initialItems]);

  const chefSpecials = useMemo(() => {
    const list = initialItems.filter((i) => i.is_chef_special);
    return list.length > 0 ? list : initialItems.slice(0, 4);
  }, [initialItems]);

  const navigateToCategory = (slug: string) => {
    router.push(`/menu?category=${encodeURIComponent(slug)}`);
  };

  return (
    <div className="min-h-screen bg-[#070606] text-[#F7F3EB]">
      <Navbar
        brandName={cms.brand.name}
        tagline={cms.brand.tagline}
        reserveLabel={cms.hero.reserveCta}
      />

      <main>
        <HeroSection
          featuredDishes={featuredDishes}
          onSelectDish={(dish) => setSelectedDish(dish)}
          cms={cms}
        />

        {cms.sections.storytelling && (
          <StorytellingSection onExploreCategory={navigateToCategory} cms={cms} />
        )}

        {cms.sections.explodedBurger && (
          <ExplodedBurgerSection
            onExploreBurgers={() => navigateToCategory("burgers")}
          />
        )}

        {cms.sections.interactiveMenu && (
          <InteractiveMenu
            categories={initialCategories}
            items={initialItems}
            activeSlug={activeCategorySlug}
            onSelectSlug={setActiveCategorySlug}
            onSelectDish={(dish) => setSelectedDish(dish)}
          />
        )}

        {cms.sections.chefsSpecials && (
          <ChefsSpecialSection
            specials={chefSpecials}
            onSelectDish={(dish) => setSelectedDish(dish)}
          />
        )}
      </main>

      <FooterSection categories={initialCategories} cms={cms} />

      <FoodDetailModal
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
      />

      <CartDrawer
        whatsappNumber={whatsappNumber}
        gstPercent={cms.commerce.gstPercent}
        orderConfirmationMessage={cms.commerce.orderConfirmationMessage}
      />
    </div>
  );
}
