"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ConciergeBell,
  LayoutGrid,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { normalizeVariation, type Category, type MenuItem } from "@/types";
import { formatINR } from "@/context/CartContext";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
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

  // QR Table Ordering & Payment State
  const [qrBag, setQrBag] = useState<{ item: MenuItem; quantity: number }[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [selectedTable, setSelectedTable] = useState(tableName || "Table 01");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [paymentMode, setPaymentMode] = useState<"online" | "counter">("online");
  const [submitting, setSubmitting] = useState(false);
  const [orderErr, setOrderErr] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<{
    order_number: string;
    total: number;
    payment_status?: string;
    payment_method?: string;
  } | null>(null);

  const bagCount = qrBag.reduce((s, x) => s + x.quantity, 0);
  const bagSubtotal = qrBag.reduce((s, x) => s + x.item.price * x.quantity, 0);
  const bagTax = Math.round(bagSubtotal * 0.05);
  const bagTotal = bagSubtotal + bagTax;

  const addToQrBag = (item: MenuItem) => {
    setQrBag((prev) => {
      const idx = prev.findIndex((x) => x.item.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const updateQrQty = (itemId: string, delta: number) => {
    setQrBag((prev) =>
      prev
        .map((x) => (x.item.id === itemId ? { ...x, quantity: x.quantity + delta } : x))
        .filter((x) => x.quantity > 0)
    );
  };

  const submitQrOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qrBag.length === 0) return;
    if (!guestName.trim() || !guestPhone.trim()) {
      setOrderErr("Please enter your name and phone number.");
      return;
    }
    setOrderErr("");
    setSubmitting(true);
    try {
      let paymentMethod = "Pay at Counter";
      let paymentStatus: "paid" | "unpaid" = "unpaid";
      let razorpayPaymentId = "";

      if (paymentMode === "online") {
        const verified = await openRazorpayCheckout({
          amountInRupees: bagTotal,
          receipt: `qr_${Date.now()}`,
          description: `${selectedTable} — Nord Things QR Order`,
          customerName: guestName.trim(),
          customerPhone: guestPhone.trim(),
        });
        paymentMethod = "Razorpay";
        paymentStatus = "paid";
        razorpayPaymentId = verified.payment_id;
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: guestName.trim(),
          customer_phone: guestPhone.trim(),
          delivery_type: "dine_in",
          table_or_address: selectedTable,
          channel: "qr",
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          razorpay_payment_id: razorpayPaymentId,
          notes: razorpayPaymentId ? `QR Order | Razorpay: ${razorpayPaymentId}` : "QR Order | Pay at Counter",
          items: qrBag.map((x) => ({
            id: x.item.id,
            name: x.item.name,
            quantity: x.quantity,
            unitPrice: x.item.price,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderErr(data.error || "Unable to submit order.");
        return;
      }
      setConfirmedOrder(data.order);
      setQrBag([]);
    } catch (err) {
      setOrderErr(err instanceof Error ? err.message : "Payment or order failed.");
    } finally {
      setSubmitting(false);
    }
  };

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
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-bold uppercase tracking-[0.16em] cursor-pointer"
            >
              <ShoppingBag className="w-3 h-3" />
              Table Order ({bagCount})
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E1612] border border-[#D4A857]/30 text-[10px] uppercase tracking-[0.16em] text-[#F3E6CE]">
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
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-serif text-lg sm:text-xl text-[#D4A857]">
                          {formatINR(item.price)}
                        </span>
                        {(() => {
                          const inBag = qrBag.find((x) => x.item.id === item.id);
                          if (!inBag) {
                            return (
                              <button
                                type="button"
                                onClick={() => addToQrBag(item)}
                                className="px-3 py-1 rounded-full bg-[#D4A857]/15 border border-[#D4A857]/40 text-[10px] font-semibold uppercase tracking-wider text-[#D4A857] hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
                              >
                                + Add
                              </button>
                            );
                          }
                          return (
                            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D4A857] px-2 py-0.5 text-[#070606]">
                              <button
                                type="button"
                                onClick={() => updateQrQty(item.id, -1)}
                                className="p-0.5 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-bold">{inBag.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateQrQty(item.id, 1)}
                                className="p-0.5 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })()}
                      </div>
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
          Digital Table Menu · Order online, pay at counter, or order with our server
        </p>
      </main>

      {bagCount > 0 && !bagOpen && (
        <div className="fixed bottom-5 inset-x-0 z-40 px-4 flex justify-center">
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="w-full max-w-md flex items-center justify-between px-5 py-3.5 rounded-full bg-[#D4A857] text-[#070606] shadow-2xl font-semibold text-xs uppercase tracking-[0.16em] cursor-pointer"
          >
            <span>{bagCount} Item(s) · {selectedTable}</span>
            <span>Checkout · {formatINR(bagTotal)} →</span>
          </button>
        </div>
      )}

      {bagOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#110F0E] border border-[#D4A857]/30 p-6 text-[#F7F3EB] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#D4A857]/15 pb-3">
              <div>
                <h3 className="font-serif text-xl text-[#F7F3EB]">Table Order &amp; Payment</h3>
                <p className="text-[11px] text-[#B8AD9E]">{selectedTable} · Syncs directly to Kitchen &amp; POS</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBagOpen(false);
                  setConfirmedOrder(null);
                }}
                className="p-1.5 rounded-full text-[#B8AD9E] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {confirmedOrder ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <h4 className="font-serif text-2xl text-[#F7F3EB]">Order Sent to Kitchen</h4>
                <p className="text-xs text-[#B8AD9E]">
                  Order <strong className="text-[#D4A857]">{confirmedOrder.order_number}</strong> for{" "}
                  <strong>{selectedTable}</strong> ({formatINR(confirmedOrder.total)})
                </p>
                <span
                  className={`inline-block rounded-full px-3 py-1 text-[11px] font-semibold ${
                    confirmedOrder.payment_status === "paid"
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-amber-500/15 text-amber-400"
                  }`}
                >
                  {confirmedOrder.payment_status === "paid"
                    ? `Paid (${confirmedOrder.payment_method || "Razorpay"})`
                    : "Pay at Counter (Unpaid)"}
                </span>
                <div className="pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedOrder(null);
                      setBagOpen(false);
                    }}
                    className="w-full py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitQrOrder} className="mt-4 space-y-4">
                {orderErr && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                    {orderErr}
                  </div>
                )}

                {qrBag.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#B8AD9E]">
                    Your table order is empty. Tap + Add on any dish.
                  </p>
                ) : (
                  <>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {qrBag.map((x) => (
                        <div key={x.item.id} className="flex items-center justify-between text-xs bg-[#070606] rounded-xl p-2.5">
                          <span className="truncate flex-1 pr-2">{x.item.name}</span>
                          <div className="flex items-center gap-2">
                            <button type="button" onClick={() => updateQrQty(x.item.id, -1)} className="px-1.5 py-0.5 rounded bg-[#1E1612]">-</button>
                            <span className="font-semibold">{x.quantity}</span>
                            <button type="button" onClick={() => updateQrQty(x.item.id, 1)} className="px-1.5 py-0.5 rounded bg-[#1E1612]">+</button>
                            <span className="w-14 text-right font-semibold text-[#D4A857]">{formatINR(x.item.price * x.quantity)}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.16em] text-[#B8AD9E] mb-1">
                        Table Number
                      </label>
                      <select
                        value={selectedTable}
                        onChange={(e) => setSelectedTable(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-xs text-[#F7F3EB]"
                      >
                        {["Table 01", "Table 02", "Table 03", "Table 04", "Table 05", "Table 06", "Table 07", "Table 08"].map((tb) => (
                          <option key={tb} value={tb}>{tb}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Your Name *"
                        className="px-3 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-xs text-[#F7F3EB]"
                      />
                      <input
                        type="tel"
                        required
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        placeholder="Phone Number *"
                        className="px-3 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-xs text-[#F7F3EB]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.16em] text-[#B8AD9E] mb-1.5">
                        Payment Option
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMode("online")}
                          className={`py-2.5 rounded-xl text-[11px] uppercase tracking-[0.12em] border cursor-pointer ${
                            paymentMode === "online"
                              ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                              : "bg-[#070606] text-[#B8AD9E] border-[#D4A857]/20"
                          }`}
                        >
                          Online Pay (Razorpay)
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMode("counter")}
                          className={`py-2.5 rounded-xl text-[11px] uppercase tracking-[0.12em] border cursor-pointer ${
                            paymentMode === "counter"
                              ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                              : "bg-[#070606] text-[#B8AD9E] border-[#D4A857]/20"
                          }`}
                        >
                          Pay at Counter
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#070606] p-3 text-xs space-y-1">
                      <div className="flex justify-between text-[#B8AD9E]">
                        <span>Subtotal</span>
                        <span>{formatINR(bagSubtotal)}</span>
                      </div>
                      <div className="flex justify-between text-[#B8AD9E]">
                        <span>GST (5%)</span>
                        <span>{formatINR(bagTax)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-sm text-[#D4A857] pt-1 border-t border-[#D4A857]/15">
                        <span>Total</span>
                        <span>{formatINR(bagTotal)}</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#F3E6CE] disabled:opacity-50 cursor-pointer"
                    >
                      {submitting
                        ? "Processing..."
                        : paymentMode === "online"
                        ? `Pay Online · ${formatINR(bagTotal)}`
                        : `Place Order (Pay at Counter) · ${formatINR(bagTotal)}`}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
