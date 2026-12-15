"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, Leaf, Menu, ShoppingBag, Utensils, X } from "lucide-react";
import { NordLogo } from "./Logo";
import { useCart } from "@/context/CartContext";
import { useDiet, type DietMode } from "@/context/DietContext";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "Our Story", href: "/our-story" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
];

export function Navbar({
  brandName = "NORD THINGS",
  tagline = "KITCHEN & CAFÉ",
  reserveLabel = "Reserve",
}: {
  brandName?: string;
  tagline?: string;
  reserveLabel?: string;
}) {
  const pathname = usePathname();
  const { totalCount, setIsOpen } = useCart();
  const { dietMode, setDietMode } = useDiet();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const dietOptions: { id: DietMode; label: string; dot: string }[] = [
    { id: "all", label: "All", dot: "bg-[#D4A857]" },
    { id: "veg", label: "Veg", dot: "bg-emerald-400" },
    { id: "nonveg", label: "Non-Veg", dot: "bg-rose-500" },
  ];

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-500 ${
          scrolled
            ? "bg-[#070606]/90 backdrop-blur-xl border-b border-[#D4A857]/15 py-3 shadow-[0_12px_40px_rgba(0,0,0,0.65)]"
            : "bg-gradient-to-b from-[#070606]/90 via-[#070606]/50 to-transparent py-4"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3">
          <Link
            href="/"
            aria-label={`${brandName} Home`}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] rounded-full shrink-0"
          >
            <NordLogo brandName={brandName} tagline={tagline} />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-xs uppercase tracking-[0.2em] transition-colors relative py-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-px after:bg-[#D4A857] after:transition-all after:duration-300 ${
                    active
                      ? "text-[#F3E6CE] after:w-full"
                      : "text-[#B8AD9E] hover:text-[#F3E6CE] after:w-0 hover:after:w-full"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions: Global Diet Mode + Reserve + Bag */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Veg / Non-Veg / All Switch */}
            <div
              role="group"
              aria-label="Global dietary preference"
              className="hidden sm:inline-flex items-center rounded-full bg-[#110F0E]/90 border border-[#D4A857]/25 p-1"
            >
              {dietOptions.map((opt) => {
                const active = dietMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDietMode(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.14em] transition-all cursor-pointer ${
                      active
                        ? "bg-[#D4A857] text-[#070606] font-semibold"
                        : "text-[#B8AD9E] hover:text-[#F7F3EB]"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        active ? "bg-[#070606]" : opt.dot
                      }`}
                    />
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <Link
              href="/reservation"
              className={`hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-[11px] uppercase tracking-[0.18em] transition-colors ${
                pathname === "/reservation"
                  ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                  : "border-[#D4A857]/40 text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606]"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              {reserveLabel}
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label={`Open shopping bag (${totalCount} items)`}
              className="relative inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#1E1612]/90 border border-[#D4A857]/30 text-[#F3E6CE] hover:border-[#D4A857] hover:bg-[#2A1E17] transition-all cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <AnimatePresence>
                {totalCount > 0 && (
                  <motion.span
                    key={totalCount}
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-bold flex items-center justify-center shadow"
                  >
                    {totalCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#1E1612]/90 border border-[#D4A857]/25 text-[#F3E6CE] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            onWheel={(e) => {
              if (e.target === e.currentTarget) e.preventDefault();
            }}
            className="fixed inset-0 z-50 lg:hidden bg-black/75 backdrop-blur-md overscroll-contain"
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="ml-auto h-full w-[84%] max-w-sm bg-[#110F0E] border-l border-[#D4A857]/20 p-6 flex flex-col justify-between overflow-y-auto overscroll-contain"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#D4A857]/15">
                  <NordLogo brandName={brandName} tagline={tagline} />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation"
                    className="w-10 h-10 rounded-full border border-[#D4A857]/25 flex items-center justify-center text-[#F3E6CE]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Mobile Diet Preference */}
                <div className="mt-5 p-3 rounded-2xl bg-[#070606] border border-[#D4A857]/15">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#D4A857] mb-2 flex items-center gap-1.5">
                    <Leaf className="w-3 h-3" />
                    Dietary Mode
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {dietOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDietMode(opt.id)}
                        className={`py-2 rounded-xl text-[10px] uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 ${
                          dietMode === opt.id
                            ? "bg-[#D4A857] text-[#070606] font-semibold"
                            : "bg-[#110F0E] text-[#B8AD9E]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            dietMode === opt.id ? "bg-[#070606]" : opt.dot
                          }`}
                        />
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <nav className="mt-6 flex flex-col gap-4">
                  {NAV_LINKS.map((link, idx) => {
                    const active =
                      link.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(link.href);
                    return (
                      <motion.div
                        key={link.href}
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * idx }}
                      >
                        <Link
                          href={link.href}
                          onClick={() => setMobileOpen(false)}
                          className={`font-serif text-3xl transition-colors block ${
                            active
                              ? "text-[#D4A857]"
                              : "text-[#F7F3EB] hover:text-[#D4A857]"
                          }`}
                        >
                          {link.label}
                        </Link>
                      </motion.div>
                    );
                  })}
                  <Link
                    href="/reservation"
                    onClick={() => setMobileOpen(false)}
                    className="mt-3 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em]"
                  >
                    <Calendar className="w-4 h-4" />
                    Reserve a Table
                  </Link>
                </nav>
              </div>
              <div className="pt-6 border-t border-[#D4A857]/15 text-xs text-[#B8AD9E] space-y-1">
                <p className="uppercase tracking-[0.2em] text-[#D4A857] flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5" />
                  Open Daily
                </p>
                <p>11:00 AM — 11:30 PM</p>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
