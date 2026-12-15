import React from "react";
import { getCmsConfig, getDb, mapCategoryRow } from "@/lib/db";
import { Navbar } from "./Navbar";
import { FooterSection } from "./FooterSection";
import { CartDrawer } from "./CartDrawer";

export function PageShell({ children }: { children: React.ReactNode }) {
  const db = getDb();
  const categories = db
    .prepare("SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC, name ASC")
    .all()
    .map((r) => mapCategoryRow(r as Record<string, unknown>));

  const waRow = db
    .prepare("SELECT value FROM settings WHERE key = 'whatsapp_number'")
    .get() as { value: string } | undefined;

  const cms = getCmsConfig(db);

  return (
    <div className="min-h-screen bg-[#070606] text-[#F7F3EB] flex flex-col">
      <Navbar
        brandName={cms.brand.name}
        tagline={cms.brand.tagline}
        reserveLabel={cms.hero.reserveCta}
      />
      <main className="flex-1">{children}</main>
      <FooterSection categories={categories} cms={cms} />
      <CartDrawer
        whatsappNumber={waRow?.value || "919876543210"}
        gstPercent={cms.commerce.gstPercent}
        orderConfirmationMessage={cms.commerce.orderConfirmationMessage}
      />
    </div>
  );
}
