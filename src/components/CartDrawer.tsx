"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import type { OrderRecord } from "@/types";
import { formatINR, useCart } from "@/context/CartContext";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
import { OtpVerifyBox } from "./OtpVerifyBox";

const ORDERS_STORAGE_KEY = "nord_things_my_orders_v1";
const ORDER_STEPS = ["pending", "preparing", "ready", "completed"] as const;

export function CartDrawer({
  whatsappNumber,
  gstPercent = 5,
  orderConfirmationMessage = "Thank you. Our culinary team has received your order and begun preparation.",
}: {
  whatsappNumber: string;
  gstPercent?: number;
  orderConfirmationMessage?: string;
}) {
  const {
    items,
    isOpen,
    setIsOpen,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
  } = useCart();
  const tax = Math.round(subtotal * (gstPercent / 100));
  const total = subtotal + tax;

  const [step, setStep] = useState<"cart" | "checkout" | "confirmed" | "track">("cart");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryType, setDeliveryType] = useState<"dine_in" | "pickup" | "delivery">("dine_in");
  const [tableOrAddress, setTableOrAddress] = useState("");
  const [paymentMode, setPaymentMode] = useState<"online" | "counter">("online");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tbl = params.get("table");
      if (tbl) {
        setDeliveryType("dine_in");
        setTableOrAddress(tbl);
      }
      const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setMyOrders(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const persistOrders = (list: OrderRecord[]) => {
    setMyOrders(list);
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  };

  const syncOrdersLive = useCallback(async () => {
    if (myOrders.length === 0) return;
    const updated = await Promise.all(
      myOrders.map(async (ord) => {
        try {
          const res = await fetch(
            `/api/orders?orderNumber=${encodeURIComponent(ord.order_number)}`
          );
          if (res.ok) {
            const data = await res.json();
            if (data.order) return data.order as OrderRecord;
          }
        } catch {
          // keep local copy
        }
        return ord;
      })
    );
    persistOrders(updated);
    if (confirmedOrder) {
      const match = updated.find(
        (u) => u.order_number === confirmedOrder.order_number
      );
      if (match) setConfirmedOrder(match);
    }
  }, [myOrders, confirmedOrder]);

  useEffect(() => {
    if (!isOpen || myOrders.length === 0) return;
    syncOrdersLive();
    const timer = setInterval(syncOrdersLive, 5000);
    return () => clearInterval(timer);
  }, [isOpen, myOrders.length, syncOrdersLive]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    if (isOpen) {
      window.addEventListener("keydown", onKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, setIsOpen]);

  const isPhoneVerified =
    Boolean(verifiedPhone) &&
    verifiedPhone.replace(/\s+/g, "") === customerPhone.replace(/\s+/g, "");

  const buildOrderPayload = (channel: "web" | "whatsapp") => ({
    customer_name: customerName.trim(),
    customer_phone: customerPhone.trim(),
    customer_email: customerEmail.trim(),
    delivery_type: deliveryType,
    table_or_address: tableOrAddress.trim(),
    notes: notes.trim(),
    channel,
    items: items.map((i) => ({
      id: i.menuItem.id,
      name: i.menuItem.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      size: i.selectedSize?.label || null,
      variation: i.selectedVariation || null,
      customizations: i.selectedCustomizations.map((c) => c.label),
    })),
  });

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPhoneVerified) {
      setError("Please verify your phone number with the 4-digit OTP first.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      let paymentMethod = "Pay at Counter";
      let paymentStatus: "paid" | "unpaid" = "unpaid";
      let razorpayPaymentId = "";

      if (paymentMode === "online") {
        const verified = await openRazorpayCheckout({
          amountInRupees: total,
          receipt: `ord_${Date.now()}`,
          description: "Nord Things Online Order",
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
        });
        paymentMethod = "Razorpay";
        paymentStatus = "paid";
        razorpayPaymentId = verified.payment_id;
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...buildOrderPayload("web"),
          table_or_address:
            deliveryType === "dine_in" && !tableOrAddress.trim()
              ? "Table 01"
              : tableOrAddress.trim(),
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          razorpay_payment_id: razorpayPaymentId,
          notes: `${notes.trim()}${
            razorpayPaymentId ? `${notes.trim() ? " | " : ""}Razorpay: ${razorpayPaymentId}` : ""
          }`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to place order.");
        return;
      }
      const placed = data.order as OrderRecord;
      setConfirmedOrder(placed);
      persistOrders([placed, ...myOrders]);
      clearCart();
      setStep("confirmed");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment or order failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppOrder = async () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      setError("Please enter your name and phone number first.");
      return;
    }
    if (!isPhoneVerified) {
      setError("Please verify your phone number with the 4-digit OTP first.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildOrderPayload("whatsapp")),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to record order.");
        return;
      }

      const placed = data.order as OrderRecord;
      const lines = items.map(
        (i) =>
          `• ${i.quantity}x ${i.menuItem.name}${
            i.selectedSize ? ` (${i.selectedSize.label})` : ""
          } — ${formatINR(i.unitPrice * i.quantity)}`
      );
      const msg = [
        `*NORD THINGS — Order ${placed.order_number}*`,
        `Guest: ${customerName} (${customerPhone})`,
        `Type: ${deliveryType.replace("_", " ").toUpperCase()}`,
        tableOrAddress ? `Details: ${tableOrAddress}` : "",
        "",
        ...lines,
        "",
        `Subtotal: ${formatINR(subtotal)}`,
        `GST (${gstPercent}%): ${formatINR(tax)}`,
        `*Total: ${formatINR(total)}*`,
        notes ? `Notes: ${notes}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const cleanWa = whatsappNumber.replace(/[^0-9]/g, "") || "919876543210";
      window.open(`https://wa.me/${cleanWa}?text=${encodeURIComponent(msg)}`, "_blank");
      setConfirmedOrder(placed);
      persistOrders([placed, ...myOrders]);
      clearCart();
      setStep("confirmed");
    } catch {
      setError("Could not process WhatsApp order.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep("cart");
    setError("");
    setIsOpen(false);
  };

  const renderOrderTimeline = (ord: OrderRecord) => {
    if (ord.status === "cancelled") {
      return (
        <span className="inline-block px-3 py-1 rounded-full bg-rose-950/70 border border-rose-500/40 text-[10px] uppercase tracking-[0.16em] text-rose-300">
          Cancelled
        </span>
      );
    }
    const activeIdx = ORDER_STEPS.indexOf(ord.status as (typeof ORDER_STEPS)[number]);
    return (
      <div className="pt-2 space-y-2">
        <div className="grid grid-cols-4 gap-1.5">
          {ORDER_STEPS.map((st, idx) => {
            const done = idx <= activeIdx;
            return (
              <div key={st} className="space-y-1 text-center">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    done ? "bg-[#D4A857]" : "bg-[#2A1E17]"
                  }`}
                />
                <p
                  className={`text-[9px] uppercase tracking-[0.12em] ${
                    done ? "text-[#F3E6CE] font-semibold" : "text-[#B8AD9E]/50"
                  }`}
                >
                  {st}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={resetAndClose}
          onWheel={(e) => {
            if (e.target === e.currentTarget) e.preventDefault();
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-[#110F0E] border-l border-[#D4A857]/20 flex flex-col justify-between shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#D4A857]/15 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShoppingBag className="w-5 h-5 text-[#D4A857]" />
                  <div>
                    <h2 className="font-serif text-2xl text-[#F7F3EB]">Your Order</h2>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#B8AD9E]">
                      {step === "track"
                        ? "Live Kitchen Status"
                        : step === "checkout"
                        ? "Verify & Checkout"
                        : step === "confirmed"
                        ? "Live Order Tracking"
                        : `${items.reduce((a, b) => a + b.quantity, 0)} items selected`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetAndClose}
                  aria-label="Close shopping bag"
                  className="w-9 h-9 rounded-full border border-[#D4A857]/25 flex items-center justify-center text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {myOrders.length > 0 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep("cart")}
                    className={`flex-1 py-1.5 rounded-full text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                      step !== "track"
                        ? "bg-[#D4A857] text-[#070606] font-semibold"
                        : "bg-[#1E1612] text-[#B8AD9E]"
                    }`}
                  >
                    Bag ({items.reduce((a, b) => a + b.quantity, 0)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("track")}
                    className={`flex-1 py-1.5 rounded-full text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                      step === "track"
                        ? "bg-[#D4A857] text-[#070606] font-semibold"
                        : "bg-[#1E1612] text-[#B8AD9E]"
                    }`}
                  >
                    Live Orders ({myOrders.length})
                  </button>
                </div>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-6">
              {step === "track" ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#D4A857]">
                      Auto-updating every 5s
                    </p>
                    <button
                      type="button"
                      onClick={syncOrdersLive}
                      className="inline-flex items-center gap-1 text-[11px] text-[#F3E6CE] hover:text-[#D4A857] cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Refresh
                    </button>
                  </div>
                  {myOrders.map((ord) => (
                    <div
                      key={ord.order_number}
                      className="p-4 rounded-2xl bg-[#1E1612]/65 border border-[#D4A857]/20 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-xl text-[#D4A857]">
                          {ord.order_number}
                        </span>
                        <span className="font-serif text-lg text-[#F7F3EB]">
                          {formatINR(ord.total)}
                        </span>
                      </div>
                      <p className="text-xs text-[#B8AD9E]">
                        {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                      </p>
                      {renderOrderTimeline(ord)}
                    </div>
                  ))}
                </div>
              ) : step === "confirmed" && confirmedOrder ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-6 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-[#D4A857]/15 border border-[#D4A857]/45 flex items-center justify-center text-[#D4A857]">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <p className="text-[11px] uppercase tracking-[0.28em] text-[#D4A857]">
                    Kitchen Notified
                  </p>
                  <h3 className="font-serif text-3xl text-[#F7F3EB]">
                    Order {confirmedOrder.order_number}
                  </h3>
                  <p className="text-xs text-[#B8AD9E] max-w-xs">
                    {orderConfirmationMessage}
                  </p>
                  <div className="w-full p-4 rounded-2xl bg-[#1E1612]/70 border border-[#D4A857]/20 text-left space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#B8AD9E]">Live Kitchen Status</span>
                      <span className="text-[#D4A857] uppercase font-semibold">
                        {confirmedOrder.status}
                      </span>
                    </div>
                    {renderOrderTimeline(confirmedOrder)}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep("track")}
                    className="px-6 py-2.5 rounded-full border border-[#D4A857]/40 text-xs uppercase tracking-[0.18em] text-[#F3E6CE] cursor-pointer"
                  >
                    View All Live Orders
                  </button>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="px-7 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] cursor-pointer"
                  >
                    Return to Menu
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <ShoppingBag className="w-10 h-10 text-[#D4A857]/40" />
                  <p className="font-serif text-2xl text-[#F3E6CE]">Your bag is empty</p>
                  <p className="text-sm text-[#B8AD9E] max-w-xs">
                    Explore our curated menu to add signature dishes, artisan coffee, or
                    desserts.
                  </p>
                </div>
              ) : step === "cart" ? (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.cartKey}
                      className="p-4 rounded-2xl bg-[#1E1612]/60 border border-[#D4A857]/15 flex gap-3.5"
                    >
                      <img
                        src={item.menuItem.image_url}
                        alt={item.menuItem.name}
                        className="w-18 h-18 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-lg text-[#F7F3EB] truncate">
                            {item.menuItem.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => removeItem(item.cartKey)}
                            aria-label={`Remove ${item.menuItem.name}`}
                            className="text-[#B8AD9E]/60 hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-[11px] text-[#B8AD9E] mt-0.5">
                          {[
                            item.selectedSize?.label,
                            item.selectedVariation,
                            ...item.selectedCustomizations.map((c) => c.label),
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Standard"}
                        </p>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center gap-2 rounded-full bg-[#070606] border border-[#D4A857]/20 px-2 py-1">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => updateQuantity(item.cartKey, -1)}
                              className="w-6 h-6 rounded-full flex items-center justify-center text-[#F3E6CE] hover:bg-[#1E1612] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-semibold w-4 text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => updateQuantity(item.cartKey, 1)}
                              className="w-6 h-6 rounded-full flex items-center justify-center text-[#F3E6CE] hover:bg-[#1E1612] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-serif text-lg text-[#D4A857]">
                            {formatINR(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setStep("cart")}
                    className="text-xs uppercase tracking-[0.18em] text-[#D4A857] hover:underline cursor-pointer"
                  >
                    ← Back to Items
                  </button>

                  {error && (
                    <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Aarav Mehta"
                      className="w-full px-4 py-3 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1.5">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (
                          verifiedPhone &&
                          e.target.value.replace(/\s+/g, "") !==
                            verifiedPhone.replace(/\s+/g, "")
                        ) {
                          setVerifiedPhone("");
                        }
                      }}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-3 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                    />
                  </div>

                  <OtpVerifyBox
                    phone={customerPhone}
                    verified={isPhoneVerified}
                    onVerified={(p) => setVerifiedPhone(p)}
                  />

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1.5">
                      Order Mode
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: "dine_in", label: "Dine-In" },
                          { id: "pickup", label: "Pickup" },
                          { id: "delivery", label: "Delivery" },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setDeliveryType(mode.id)}
                          className={`py-2.5 rounded-xl text-xs uppercase tracking-[0.14em] border transition-all cursor-pointer ${
                            deliveryType === mode.id
                              ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                              : "bg-[#070606] text-[#B8AD9E] border-[#D4A857]/20"
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1.5">
                      {deliveryType === "dine_in"
                        ? "Table Number (Optional)"
                        : deliveryType === "delivery"
                        ? "Delivery Address *"
                        : "Pickup Time Note"}
                    </label>
                    <input
                      type="text"
                      required={deliveryType === "delivery"}
                      value={tableOrAddress}
                      onChange={(e) => setTableOrAddress(e.target.value)}
                      placeholder={
                        deliveryType === "dine_in"
                          ? "Table 01 (auto-assigns to Table POS)"
                          : deliveryType === "delivery"
                          ? "Street, Apartment, Landmark"
                          : "In 25 minutes"
                      }
                      className="w-full px-4 py-3 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                    />
                    {deliveryType === "dine_in" && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {["Table 01", "Table 02", "Table 03", "Table 04", "Table 05", "Table 06", "Table 07", "Table 08"].map(
                          (tbl) => (
                            <button
                              key={tbl}
                              type="button"
                              onClick={() => setTableOrAddress(tbl)}
                              className={`rounded-lg px-2.5 py-1 text-[10px] uppercase tracking-wider border transition-colors cursor-pointer ${
                                tableOrAddress === tbl
                                  ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                                  : "bg-[#070606] text-[#B8AD9E] border-[#D4A857]/20"
                              }`}
                            >
                              {tbl}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1.5">
                      Payment Method
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMode("online")}
                        className={`py-2.5 rounded-xl text-xs uppercase tracking-[0.12em] border transition-all cursor-pointer ${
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
                        className={`py-2.5 rounded-xl text-xs uppercase tracking-[0.12em] border transition-all cursor-pointer ${
                          paymentMode === "counter"
                            ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                            : "bg-[#070606] text-[#B8AD9E] border-[#D4A857]/20"
                        }`}
                      >
                        Pay at Counter
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1.5">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="guest@example.com"
                      className="w-full px-4 py-3 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1.5">
                      Chef Instructions
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Allergies, spice preference, plating notes..."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                    />
                  </div>
                </form>
              )}
            </div>

            {/* Footer Totals & Actions */}
            {items.length > 0 && step !== "confirmed" && step !== "track" && (
              <div className="p-6 border-t border-[#D4A857]/15 bg-[#0B0908] space-y-4">
                <div className="space-y-1.5 text-xs text-[#B8AD9E]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST ({gstPercent}%)</span>
                    <span>{formatINR(tax)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#D4A857]/15 text-base font-serif text-[#F7F3EB]">
                    <span>Total</span>
                    <span className="text-[#D4A857]">{formatINR(total)}</span>
                  </div>
                </div>

                {step === "cart" ? (
                  <button
                    type="button"
                    onClick={() => setStep("checkout")}
                    className="w-full py-3.5 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#F3E6CE] transition-colors cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      type="submit"
                      form="checkout-form"
                      disabled={submitting || !isPhoneVerified}
                      className="w-full py-3.5 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#F3E6CE] transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      {submitting
                        ? "Placing Order..."
                        : isPhoneVerified
                        ? `Confirm Order · ${formatINR(total)}`
                        : "Verify 4-Digit OTP to Order"}
                    </button>
                    <button
                      type="button"
                      disabled={submitting || !isPhoneVerified}
                      onClick={handleWhatsAppOrder}
                      className="w-full py-3 rounded-full border border-[#D4A857]/40 bg-[#1E1612] text-[#F3E6CE] text-xs uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 hover:bg-[#2A1E17] transition-colors disabled:opacity-45 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4 text-[#D4A857]" />
                      Order via WhatsApp
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
