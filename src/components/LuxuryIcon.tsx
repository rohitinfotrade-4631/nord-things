import React from "react";
import {
  Award,
  Beer,
  CakeSlice,
  ChefHat,
  Coffee,
  ConciergeBell,
  CupSoda,
  Flame,
  GlassWater,
  IceCream,
  Leaf,
  Pizza,
  Sandwich,
  Soup,
  Sparkles,
  Utensils,
  UtensilsCrossed,
  Wine,
} from "lucide-react";

export function NamasteIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle aura rays above folded hands */}
      <path d="M12 2.5v2" />
      <path d="M7.5 4.2l1.1 1.5" />
      <path d="M16.5 4.2l-1.1 1.5" />
      {/* Folded palms (Anjali Mudra / Namaste) */}
      <path d="M12 6.5c-1.2 2.2-2.6 5.2-3.2 8.2l3.2 2.3V6.5z" />
      <path d="M12 6.5c1.2 2.2 2.6 5.2 3.2 8.2L12 17V6.5z" />
      {/* Wrists / sleeves */}
      <path d="M8.8 14.7L5.5 18.5l2.5 2 4-3.5" />
      <path d="M15.2 14.7l3.3 3.8-2.5 2-4-3.5" />
    </svg>
  );
}

const ICON_MAP = {
  ChefHat,
  UtensilsCrossed,
  Utensils,
  ConciergeBell,
  Coffee,
  CupSoda,
  Wine,
  Beer,
  GlassWater,
  Leaf,
  Flame,
  Pizza,
  Sandwich,
  Soup,
  CakeSlice,
  IceCream,
  Sparkles,
  Award,
  Namaste: NamasteIcon,
} as const;

export type LuxuryIconName = keyof typeof ICON_MAP;

export const AVAILABLE_ICONS: LuxuryIconName[] = Object.keys(ICON_MAP) as LuxuryIconName[];

export function LuxuryIcon({
  name,
  className = "w-4 h-4",
}: {
  name?: string;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name as LuxuryIconName]) || UtensilsCrossed;
  return <Icon className={className} aria-hidden="true" />;
}
