"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Clock, Flame, Minus, Plus, Share2, ShoppingBag, X } from "lucide-react";
import {
  normalizeVariation,
  type CustomizationOption,
  type MenuItem,
  type SizeOption,
  type VariationOption,
} from "@/types";
import { formatINR, buildCartItem, useCart } from "@/context/CartContext";
import { DishVideoLayer } from "./DishVideoLayer";

interface FoodDetailModalProps {
  dish: MenuItem | null;
  onClose: () => void;
}

export function FoodDetailModal({ dish, onClose }: FoodDetailModalProps) {
  const { items: cartItems, addItem, replaceItem, setIsOpen } = useCart();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<SizeOption | null>(null);
  const [selectedVariation, setSelectedVariation] = useState<VariationOption | null>(null);
  const [selectedCustomizations, setSelectedCustomizations] = useState<CustomizationOption[]>([]);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);

  const handleShareDish = async () => {
    if (!dish) return;
    const url = `${window.location.origin}/dish/${dish.slug}`;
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
    setSharedCopied(true);
    setTimeout(() => setSharedCopied(false), 2000);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (dish) {
      setQuantity(1);
      setSelectedSize(dish.sizes.length > 0 ? dish.sizes[0] : null);
      setSelectedVariation(
        dish.variations.length > 0 ? normalizeVariation(dish.variations[0]) : null
      );
      setSelectedCustomizations([]);
      setAddedFeedback(false);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [dish]);

  const toggleCustomization = (opt: CustomizationOption) => {
    setSelectedCustomizations((prev) =>
      prev.some((c) => c.label === opt.label)
        ? prev.filter((c) => c.label !== opt.label)
        : [...prev, opt]
    );
  };

  const sizeDelta = selectedSize?.priceDelta || 0;
  const variationDelta = selectedVariation?.priceDelta || 0;
  const addonsDelta = selectedCustomizations.reduce((sum, c) => sum + c.price, 0);
  const unitPrice = dish ? dish.price + sizeDelta + variationDelta + addonsDelta : 0;

  const currentCartKey = dish
    ? buildCartItem(
        dish,
        quantity,
        selectedSize,
        selectedVariation?.label || null,
        selectedCustomizations,
        variationDelta
      ).cartKey
    : "";

  const existingOtherVariant = dish
    ? cartItems.find((ci) => ci.menuItem.id === dish.id && ci.cartKey !== currentCartKey)
    : undefined;

  const finishAdd = () => {
    setAddedFeedback(true);
    setTimeout(() => {
      setAddedFeedback(false);
      onClose();
      setIsOpen(true);
    }, 450);
  };

  const handleAdd = () => {
    if (!dish) return;
    addItem(
      dish,
      quantity,
      selectedSize,
      selectedVariation?.label || null,
      selectedCustomizations,
      variationDelta
    );
    finishAdd();
  };

  const handleReplacePrevious = () => {
    if (!dish || !existingOtherVariant) return;
    replaceItem(
      existingOtherVariant.cartKey,
      dish,
      quantity,
      selectedSize,
      selectedVariation?.label || null,
      selectedCustomizations,
      variationDelta
    );
    finishAdd();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      onWheel={(e) => {
        if (e.target === dialogRef.current) {
          e.preventDefault();
        }
      }}
      aria-label={dish?.name || "Dish details"}
      className="overscroll-contain"
    >
      {dish && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-[94vw] max-w-4xl rounded-3xl bg-[#110F0E] border border-[#D4A857]/30 overflow-hidden shadow-[0_40px_120px_rgba(0,0,0,0.92)] grid grid-cols-1 md:grid-cols-12 max-h-[90dvh] md:h-[min(640px,88dvh)]"
        >
          {/* Share & Close Buttons */}
          <button
            type="button"
            onClick={handleShareDish}
            aria-label="Share dish link"
            className="absolute top-4 right-16 z-30 h-10 px-3.5 rounded-full bg-[#070606]/85 border border-[#D4A857]/35 text-[#F3E6CE] inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
          >
            {sharedCopied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Copied
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                Share
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish details"
            className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-[#070606]/85 border border-[#D4A857]/35 text-[#F7F3EB] flex items-center justify-center hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Left Large Dish Film / Video Layer */}
          <div className="md:col-span-6 relative h-52 sm:h-64 md:h-full bg-[#1E1612] overflow-hidden">
            <DishVideoLayer
              imageUrl={dish.image_url}
              alt={dish.name}
              showBadge
              priority
            />
            <div className="absolute bottom-4 left-4 right-16 flex flex-wrap gap-2 z-10">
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

          {/* Right Details & Customization (Scrollable body + Pinned bottom CTA) */}
          <div className="md:col-span-6 flex flex-col min-h-0 max-h-[calc(90dvh-13rem)] sm:max-h-[calc(90dvh-16rem)] md:max-h-full overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-6 sm:p-8 space-y-5">
              <div className="pr-8">
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#D4A857]">
                  {dish.category_name || "NORD THINGS Signature"}
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#F7F3EB] leading-tight">
                  {dish.name}
                </h2>
                <div className="mt-2 flex items-baseline gap-3">
                  <p className="font-serif text-2xl text-[#D4A857]">
                    {formatINR(unitPrice)}
                  </p>
                  {unitPrice !== dish.price && (
                    <span className="text-xs text-[#B8AD9E]/75">
                      (Base {formatINR(dish.price)}
                      {sizeDelta > 0 ? ` + Size ${formatINR(sizeDelta)}` : ""}
                      {variationDelta > 0 ? ` + Variant ${formatINR(variationDelta)}` : ""}
                      {addonsDelta > 0 ? ` + Add-ons ${formatINR(addonsDelta)}` : ""})
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm text-[#B8AD9E] leading-relaxed">
                  {dish.full_description || dish.description}
                </p>
              </div>

              {/* Sizes */}
              {dish.sizes.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#F3E6CE] mb-2.5">
                    Select Size
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {dish.sizes.map((size) => {
                      const active = selectedSize?.label === size.label;
                      return (
                        <button
                          key={size.label}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          className={`px-4 py-2 rounded-full text-xs border transition-all cursor-pointer ${
                            active
                              ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                              : "bg-[#1E1612] text-[#B8AD9E] border-[#D4A857]/20 hover:border-[#D4A857]/60"
                          }`}
                        >
                          {size.label}
                          {size.priceDelta > 0 ? ` (+${formatINR(size.priceDelta)})` : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Variations with live price delta */}
              {dish.variations.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#F3E6CE] mb-2.5">
                    Preparation / Variant
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {dish.variations.map((rawVar) => {
                      const v = normalizeVariation(rawVar);
                      const active = selectedVariation?.label === v.label;
                      return (
                        <button
                          key={v.label}
                          type="button"
                          onClick={() => setSelectedVariation(v)}
                          className={`px-4 py-2 rounded-full text-xs border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                            active
                              ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                              : "bg-[#1E1612] text-[#B8AD9E] border-[#D4A857]/20 hover:border-[#D4A857]/60"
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

              {/* Customizations */}
              {dish.customizations.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#F3E6CE] mb-2.5">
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
                          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                            checked
                              ? "bg-[#1E1612] border-[#D4A857] text-[#F7F3EB]"
                              : "bg-[#0B0908] border-[#D4A857]/15 text-[#B8AD9E] hover:border-[#D4A857]/40"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border ${
                                checked
                                  ? "bg-[#D4A857] border-[#D4A857] text-[#070606]"
                                  : "border-[#B8AD9E]/40"
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                            {opt.label}
                          </span>
                          <span className="text-[#D4A857]">+{formatINR(opt.price)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Quantity & Add to Cart Footer */}
            <div className="shrink-0 px-6 py-4 sm:px-8 sm:py-5 border-t border-[#D4A857]/15 bg-[#110F0E] space-y-3">
              {existingOtherVariant && !addedFeedback && (
                <div className="p-3 rounded-2xl bg-[#1E1612]/90 border border-[#D4A857]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#D4A857]">
                      Already in Bag ({existingOtherVariant.quantity}×)
                    </p>
                    <p className="text-xs text-[#B8AD9E] truncate">
                      {[
                        existingOtherVariant.selectedSize?.label,
                        existingOtherVariant.selectedVariation,
                        ...existingOtherVariant.selectedCustomizations.map((c) => c.label),
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Standard"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleReplacePrevious}
                      className="px-3 py-1.5 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] hover:bg-[#F3E6CE] transition-colors cursor-pointer"
                    >
                      Update Previous
                    </button>
                    <button
                      type="button"
                      onClick={handleAdd}
                      className="px-3 py-1.5 rounded-full border border-[#D4A857]/40 text-[#F3E6CE] text-[10px] uppercase tracking-[0.14em] hover:border-[#D4A857] transition-colors cursor-pointer"
                    >
                      Add as New
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4">
                <div className="inline-flex items-center gap-3 px-3 py-2 rounded-full bg-[#1E1612] border border-[#D4A857]/25">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[#F3E6CE] hover:bg-[#2A1E17] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm font-semibold">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[#F3E6CE] hover:bg-[#2A1E17] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className={`flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.2em] transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A857] ${
                    addedFeedback
                      ? "bg-[#F3E6CE] text-[#070606] shadow-[0_0_24px_rgba(243,230,206,0.35)]"
                      : "bg-[#D4A857] text-[#070606] hover:bg-[#F3E6CE]"
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      Added to Bag
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      {existingOtherVariant ? "Add New · " : "Add · "}
                      {formatINR(unitPrice * quantity)}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
