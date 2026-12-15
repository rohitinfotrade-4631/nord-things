"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { MenuItem } from "@/types";

export type DietMode = "all" | "veg" | "nonveg";

interface DietContextValue {
  dietMode: DietMode;
  setDietMode: (mode: DietMode) => void;
  matchesDiet: (item: MenuItem) => boolean;
}

const DietContext = createContext<DietContextValue | null>(null);
const STORAGE_KEY = "nord_things_diet_v1";

export function DietProvider({ children }: { children: React.ReactNode }) {
  const [dietMode, setDietModeState] = useState<DietMode>("all");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as DietMode | null;
      if (saved === "all" || saved === "veg" || saved === "nonveg") {
        setDietModeState(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const setDietMode = (mode: DietMode) => {
    setDietModeState(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  const matchesDiet = (item: MenuItem) => {
    if (dietMode === "veg") return item.is_veg;
    if (dietMode === "nonveg") return !item.is_veg;
    return true;
  };

  return (
    <DietContext.Provider value={{ dietMode, setDietMode, matchesDiet }}>
      {children}
    </DietContext.Provider>
  );
}

export function useDiet() {
  const ctx = useContext(DietContext);
  if (!ctx) throw new Error("useDiet must be used within DietProvider");
  return ctx;
}
