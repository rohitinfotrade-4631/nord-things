"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock,
  Flame,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
} from "lucide-react";
import {
  normalizeVariation,
  type CustomizationOption,
  type MenuItem,
  type SizeOption,
  type VariationOption,
} from "@/types";
import { formatINR, useCart } from "@/context/CartContext";
import { DishVideoLayer } from "./DishVideoLayer";

export function DishPageClient({ dish }: { dish: MenuItem }) {
  const { addItem, setIsOpen } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<SizeOption | null>(
    dish.sizes.length > 0 ? dish.sizes[0] : null
  );
  const [selectedVariation, setSelectedVariation] = useState<VariationOption | null>(
    dish.variations.length > 0 ? normalizeVariation(dish.variations[0]) : null
  );
  const [selectedCustomizations, setSelectedCustomizations] = useState<
    CustomizationOption[]
  >([]);
  const [added, setAdded] = useState(false);
  const [copied, setCopied] = useState(false);

  const toggleCustomization = (opt: CustomizationOption) => {
    setSelectedCustomizations((prev) =>
      prev.some((c) => c.label === opt.label)
        ? prev.filter((c) => c.label !== opt.label)
        : [...prev, opt]
    );
  };

  const sizeDelta = selectedSize?.priceDelta || 0;
  const variationDelta = selectedVariation?.priceDelta || 0;
  const addonsDelta = selectedCustomizations.reduce((s, c) => s + c.price, 0);
  const unitPrice = dish.price + sizeDelta + variationDelta + addonsDelta;

  const handleAdd = () => {
    addItem(
      dish,
      quantity,
      selectedSize,
      selectedVariation?.label || null,
      selectedCustomizations,
      variationDelta
    );
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      setIsOpen(true);
    }, 450);
  };

  const handleShare = async () => {
    const url = window.location.href;
    const text = `${dish.name} — ${formatINR(dish.price)} at NORD THINGS`;
    if (navigator.share) {
      try {
        await navigator.share({ title: dish.name, text, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="pt-28 pb-20 sm:pt-36 sm:pb-28 bg-[#070606]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#B8AD9E] hover:text-[#D4A857]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Menu
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#D4A857]/35 bg-[#110F0E] text-xs uppercase tracking-[0.16em] text-[#F3E6CE] hover:border-[#D4A857] cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#D4A857]" /> : <Share2 className="w-3.5 h-3.5 text-[#D4A857]" />}
            {copied ? "Link Copied" : "Share Dish"}
          </button>
        </div>

        <div className="rounded-3xl bg-[#110F0E] border border-[#D4A857]/25 overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_30px_90px_rgba(0,0,0,0.85)]">
          <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[540px] bg-[#1E1612]">
            <DishVideoLayer
              imageUrl={dish.image_url}
              alt={dish.name}
              showBadge
              priority
            />
            <div className="absolute bottom-4 left-4 flex flex-wrap gap-2 z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#070606]/80 backdrop-blur-md border border-white/10 text-xs text-[#F7F3EB]">
                <span
                  className={`w-2 h-2 rounded-full ${
                    dish.is_veg ? "bg-emerald-400" : "bg-rose-500"
                  }`}
                />
                {dish.is_veg ? "Vegetarian" : "Non-Vegetarian"}
              </span>
              {dish.prep_time && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#070606]/80 backdrop-blur-md border border-white/10 text-xs text-[#B8AD9E]">
                  <Clock className="w-3.5 h-3.5 text-[#D4A857]" />
                  {dish.prep_time}
                </span>
              )}
              {dish.calories && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#070606]/80 backdrop-blur-md border border-white/10 text-xs text-[#B8AD9E]">
                  <Flame className="w-3.5 h-3.5 text-[#D4A857]" />
                  {dish.calories}
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#D4A857]">
                  {dish.category_name || "NORD THINGS Signature"}
                </p>
                <h1 className="mt-2 font-serif text-4xl sm:text-5xl text-[#F7F3EB] leading-tight">
                  {dish.name}
                </h1>
                <p className="mt-2 font-serif text-3xl text-[#D4A857]">
                  {formatINR(unitPrice)}
                </p>
                <p className="mt-4 text-sm sm:text-base text-[#B8AD9E] leading-relaxed">
                  {dish.full_description || dish.description}
                </p>
              </div>

              {dish.sizes.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#F3E6CE] mb-2">
                    Select Size
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {dish.sizes.map((sz) => (
                      <button
                        key={sz.label}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`px-4 py-2 rounded-full text-xs border cursor-pointer ${
                          selectedSize?.label === sz.label
                            ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                            : "bg-[#1E1612] text-[#B8AD9E] border-[#D4A857]/20"
                        }`}
                      >
                        {sz.label}
                        {sz.priceDelta > 0 ? ` (+${formatINR(sz.priceDelta)})` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {dish.variations.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#F3E6CE] mb-2">
                    Preparation / Variant
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {dish.variations.map((raw) => {
                      const v = normalizeVariation(raw);
                      return (
                        <button
                          key={v.label}
                          type="button"
                          onClick={() => setSelectedVariation(v)}
                          className={`px-4 py-2 rounded-full text-xs border cursor-pointer ${
                            selectedVariation?.label === v.label
                              ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                              : "bg-[#1E1612] text-[#B8AD9E] border-[#D4A857]/20"
                          }`}
                        >
                          {v.label}
                          {v.priceDelta > 0 ? ` (+${formatINR(v.priceDelta)})` : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {dish.customizations.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#F3E6CE] mb-2">
                    Optional Add-Ons
                  </p>
                  <div className="space-y-2">
                    {dish.customizations.map((opt) => {
                      const checked = selectedCustomizations.some(
                        (c) => c.label === opt.label
                      );
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => toggleCustomization(opt)}
                          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs cursor-pointer ${
                            checked
                              ? "bg-[#1E1612] border-[#D4A857] text-[#F7F3EB]"
                              : "bg-[#070606] border-[#D4A857]/15 text-[#B8AD9E]"
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span className="text-[#D4A857]">+{formatINR(opt.price)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-5 border-t border-[#D4A857]/15 flex items-center gap-4">
              <div className="inline-flex items-center gap-3 px-3 py-2 rounded-full bg-[#1E1612] border border-[#D4A857]/25">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-5 text-center text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className={`flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.2em] cursor-pointer ${
                  added
                    ? "bg-[#F3E6CE] text-[#070606]"
                    : "bg-[#D4A857] text-[#070606] hover:bg-[#F3E6CE]"
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                {added ? "Added to Bag" : `Add · ${formatINR(unitPrice * quantity)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
