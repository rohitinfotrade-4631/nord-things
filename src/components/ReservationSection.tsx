"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  IndianRupee,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Users,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import type { ReservationRecord } from "@/types";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
import { OtpVerifyBox } from "./OtpVerifyBox";

const TABLE_TYPES = [
  {
    id: "solo",
    label: "Solo / 1-Seater Counter",
    seats: "1 Guest",
    defaultGuests: 1,
    note: "Roastery Bar or Chef’s Solo Counter",
    icon: Coffee,
  },
  {
    id: "2-seater",
    label: "2-Seater Couple Table",
    seats: "2 Guests",
    defaultGuests: 2,
    note: "Candlelit intimate booth",
    icon: Sparkles,
  },
  {
    id: "4-seater",
    label: "4-Seater Classic Table",
    seats: "3 – 4 Guests",
    defaultGuests: 4,
    note: "Main dining espresso-wood table",
    icon: UtensilsCrossed,
  },
  {
    id: "6-seater",
    label: "6-Seater Group Booth",
    seats: "5 – 6 Guests",
    defaultGuests: 6,
    note: "Spacious velvet corner booth",
    icon: Users,
  },
  {
    id: "family",
    label: "Family Dining Table",
    seats: "7 – 12 Guests",
    defaultGuests: 8,
    note: "Grand Indian family & celebration table",
    icon: Users,
  },
  {
    id: "private",
    label: "Private Courtyard Lounge",
    seats: "10 – 16 Guests",
    defaultGuests: 12,
    note: "Semi-private tasting & banquet lounge",
    icon: User,
  },
] as const;

const RESERVATIONS_STORAGE_KEY = "nord_things_my_reservations_v1";

export function ReservationSection({
  advanceAmount = 500,
  confirmationMessage = "Your table request is registered. Our concierge will confirm shortly.",
}: {
  advanceAmount?: number;
  confirmationMessage?: string;
}) {
  const [selectedTableId, setSelectedTableId] = useState<string>("2-seater");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [date, setDate] = useState("2026-12-18");
  const [time, setTime] = useState("20:00");
  const [guests, setGuests] = useState(2);
  const [specialRequests, setSpecialRequests] = useState("");
  const [advanceAccepted, setAdvanceAccepted] = useState(true);
  const [paymentMode, setPaymentMode] = useState<"online" | "counter">("online");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedReservation, setConfirmedReservation] =
    useState<ReservationRecord | null>(null);

  // Local stored reservations + live status sync
  const [myReservations, setMyReservations] = useState<ReservationRecord[]>([]);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editGuests, setEditGuests] = useState(2);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(RESERVATIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setMyReservations(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const persistReservations = (list: ReservationRecord[]) => {
    setMyReservations(list);
    try {
      localStorage.setItem(RESERVATIONS_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  };

  const syncLiveStatuses = useCallback(async () => {
    if (myReservations.length === 0) return;
    const updated = await Promise.all(
      myReservations.map(async (r) => {
        try {
          const res = await fetch(
            `/api/reservations?code=${encodeURIComponent(r.reservation_code)}`
          );
          if (res.ok) {
            const data = await res.json();
            if (data.reservation) return data.reservation as ReservationRecord;
          }
        } catch {
          // keep local copy if offline
        }
        return r;
      })
    );
    persistReservations(updated);
  }, [myReservations]);

  useEffect(() => {
    if (myReservations.length === 0) return;
    const interval = setInterval(syncLiveStatuses, 8000);
    return () => clearInterval(interval);
  }, [myReservations.length, syncLiveStatuses]);

  const selectedTable =
    TABLE_TYPES.find((t) => t.id === selectedTableId) || TABLE_TYPES[1];

  const isPhoneVerified =
    Boolean(verifiedPhone) &&
    verifiedPhone.replace(/\s+/g, "") === phone.replace(/\s+/g, "");

  const handleSelectTable = (t: (typeof TABLE_TYPES)[number]) => {
    setSelectedTableId(t.id);
    setGuests(t.defaultGuests);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPhoneVerified) {
      setError("Please verify your phone number with the 4-digit OTP first.");
      return;
    }
    if (!advanceAccepted) {
      setError("Please acknowledge the ₹500 advance reservation deposit to continue.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      let paymentNote = "Advance: Pay at Counter";
      if (paymentMode === "online") {
        const verified = await openRazorpayCheckout({
          amountInRupees: advanceAmount,
          receipt: `res_${Date.now()}`,
          description: `Table Reservation Deposit (${selectedTable.label})`,
          customerName: customerName.trim(),
          customerPhone: phone.trim(),
        });
        paymentNote = `Razorpay Paid: ${verified.payment_id}`;
      }

      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          phone: phone.trim(),
          date,
          time,
          guests,
          table_type: selectedTable.label,
          advance_amount: advanceAmount,
          special_requests: `${specialRequests.trim()}${specialRequests.trim() ? " | " : ""}${paymentNote}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to complete reservation.");
        return;
      }
      const created = data.reservation as ReservationRecord;
      setConfirmedReservation(created);
      persistReservations([created, ...myReservations]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment or reservation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelReservation = async (r: ReservationRecord) => {
    if (!confirm(`Cancel reservation ${r.reservation_code}?`)) return;
    const res = await fetch("/api/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reservation_code: r.reservation_code,
        phone: r.phone,
        action: "cancel",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      persistReservations(
        myReservations.map((item) =>
          item.reservation_code === r.reservation_code ? data.reservation : item
        )
      );
    }
  };

  const handleRescheduleSave = async (r: ReservationRecord) => {
    const res = await fetch("/api/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reservation_code: r.reservation_code,
        phone: r.phone,
        action: "reschedule",
        date: editDate,
        time: editTime,
        guests: editGuests,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      persistReservations(
        myReservations.map((item) =>
          item.reservation_code === r.reservation_code ? data.reservation : item
        )
      );
      setEditingCode(null);
    }
  };

  return (
    <section
      id="reserve"
      aria-label="Table Reservation"
      className="relative py-16 sm:py-24 bg-gradient-to-b from-[#070606] via-[#17100C] to-[#070606] border-t border-[#D4A857]/15 overflow-hidden"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
            Indian &amp; Contemporary Dining Seating
          </p>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#F7F3EB] tracking-tight">
            Select Your{" "}
            <span className="italic text-[#D4A857] font-normal">Table.</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#B8AD9E]">
            From solo counter dining to 2-seater, 4-seater, 6-seater, and grand family
            tables. Verify via 4-digit OTP with{" "}
            <strong className="text-[#F3E6CE]">₹{advanceAmount} advance deposit</strong> (100%
            adjusted in your final bill).
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          className="rounded-3xl bg-[#110F0E]/92 border border-[#D4A857]/25 p-6 sm:p-10 shadow-[0_30px_90px_rgba(0,0,0,0.75)]"
        >
          {confirmedReservation ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#D4A857]/15 border border-[#D4A857]/45 flex items-center justify-center text-[#D4A857]">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-[#D4A857]">
                Table Reservation Confirmed
              </p>
              <h3 className="font-serif text-3xl sm:text-4xl text-[#F7F3EB]">
                Booking Code: {confirmedReservation.reservation_code}
              </h3>
              <p className="text-sm text-[#B8AD9E] max-w-lg mx-auto leading-relaxed">
                Reserved{" "}
                <strong className="text-[#F7F3EB]">
                  {confirmedReservation.table_type}
                </strong>{" "}
                for{" "}
                <strong className="text-[#F7F3EB]">
                  {confirmedReservation.guests}{" "}
                  {confirmedReservation.guests === 1 ? "Guest" : "Guests"}
                </strong>{" "}
                on{" "}
                <strong className="text-[#F7F3EB]">{confirmedReservation.date}</strong>{" "}
                at{" "}
                <strong className="text-[#F7F3EB]">{confirmedReservation.time}</strong>{" "}
                under{" "}
                <strong className="text-[#F7F3EB]">{confirmedReservation.customer_name}</strong>.
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E1612] border border-[#D4A857]/30 text-xs text-[#F3E6CE]">
                <IndianRupee className="w-3.5 h-3.5 text-[#D4A857]" />
                ₹{advanceAmount} Advance Deposit noted — {confirmationMessage}
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedReservation(null);
                    setCustomerName("");
                    setPhone("");
                    setVerifiedPhone("");
                    setSpecialRequests("");
                  }}
                  className="mt-4 px-7 py-3 rounded-full border border-[#D4A857]/40 text-xs uppercase tracking-[0.2em] text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606] transition-colors cursor-pointer"
                >
                  Book Another Table
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                  {error}
                </div>
              )}

              {/* Step 1: Indian Restaurant Table Type Selector */}
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A857] mb-3">
                  1. Choose Seating Arrangement (Solo to Family)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {TABLE_TYPES.map((t) => {
                    const Icon = t.icon;
                    const active = selectedTableId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectTable(t)}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                          active
                            ? "bg-[#1E1612] border-[#D4A857] shadow-[0_0_24px_rgba(212,168,87,0.16)]"
                            : "bg-[#070606]/75 border-[#D4A857]/15 hover:border-[#D4A857]/45"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon className="w-4 h-4 text-[#D4A857]" />
                          <span className="text-[10px] uppercase tracking-[0.16em] text-[#D4A857]">
                            {t.seats}
                          </span>
                        </div>
                        <p className="mt-2 font-serif text-lg text-[#F7F3EB]">
                          {t.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#B8AD9E]">{t.note}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Guest Details + 4-Digit OTP */}
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A857] mb-3">
                  2. Guest Details &amp; Phone OTP Verification
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-2">
                      Guest Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Diya Kapoor"
                      className="w-full px-4 py-3.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-2">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (
                          verifiedPhone &&
                          e.target.value.replace(/\s+/g, "") !==
                            verifiedPhone.replace(/\s+/g, "")
                        ) {
                          setVerifiedPhone("");
                        }
                      }}
                      placeholder="+91 98112 77340"
                      className="w-full px-4 py-3.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <OtpVerifyBox
                      phone={phone}
                      verified={isPhoneVerified}
                      onVerified={(p) => setVerifiedPhone(p)}
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-2">
                      <Calendar className="w-3.5 h-3.5 text-[#D4A857]" />
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-2">
                        <Clock className="w-3.5 h-3.5 text-[#D4A857]" />
                        Time Slot *
                      </label>
                      <select
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full px-3.5 py-3.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                      >
                        {[
                          "12:30",
                          "13:30",
                          "14:30",
                          "18:30",
                          "19:30",
                          "20:00",
                          "20:30",
                          "21:30",
                          "22:15",
                        ].map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-2">
                        <Users className="w-3.5 h-3.5 text-[#D4A857]" />
                        Guests *
                      </label>
                      <select
                        value={guests}
                        onChange={(e) => setGuests(Number(e.target.value))}
                        className="w-full px-3.5 py-3.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                      >
                        {Array.from({ length: 16 }, (_, idx) => idx + 1).map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? "Person (Solo)" : "Guests"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-2">
                      Special Requests
                    </label>
                    <textarea
                      rows={2}
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="Jain/Veg preference, anniversary setup, high chair, chef's counter..."
                      className="w-full px-4 py-3 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
                    />
                  </div>
                </div>
              </div>

              {/* Step 3: ₹500 Advance Deposit */}
              <div className="p-5 rounded-2xl bg-[#1E1612]/75 border border-[#D4A857]/35 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-[#D4A857]" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F7F3EB]">
                        Advance Reservation Charge
                      </p>
                      <p className="text-xs text-[#B8AD9E]">
                        100% redeemable against your dining bill · Free reschedule/cancel online
                      </p>
                    </div>
                  </div>
                  <span className="font-serif text-2xl text-[#D4A857]">₹{advanceAmount}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPaymentMode("online")}
                    className={`py-2.5 rounded-xl text-xs uppercase tracking-[0.12em] border transition-all cursor-pointer ${
                      paymentMode === "online"
                        ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                        : "bg-[#070606] text-[#B8AD9E] border-[#D4A857]/20"
                    }`}
                  >
                    Pay Online (Razorpay)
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

                <label className="flex items-start gap-2.5 text-xs text-[#F3E6CE] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={advanceAccepted}
                    onChange={(e) => setAdvanceAccepted(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I understand a <strong className="text-[#D4A857]">₹{advanceAmount} advance booking deposit</strong> applies to confirm this{" "}
                    <strong>{selectedTable.label}</strong>.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting || !isPhoneVerified}
                className="w-full py-4 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.24em] hover:bg-[#F3E6CE] transition-colors disabled:opacity-45 cursor-pointer"
              >
                {submitting
                  ? "Confirming Reservation..."
                  : isPhoneVerified
                  ? `Confirm ${selectedTable.label} · ₹${advanceAmount} Advance`
                  : "Verify 4-Digit OTP to Confirm"}
              </button>
            </form>
          )}
        </motion.div>

        {/* Locally Stored Reservations with Live Status, Reschedule & Cancel */}
        {myReservations.length > 0 && (
          <div className="rounded-3xl bg-[#110F0E]/90 border border-[#D4A857]/20 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.26em] text-[#D4A857]">
                  Saved on This Device
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#F7F3EB]">
                  Your Reservations &amp; Live Status
                </h3>
              </div>
              <button
                type="button"
                onClick={syncLiveStatuses}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D4A857]/30 text-xs uppercase tracking-[0.16em] text-[#F3E6CE] hover:border-[#D4A857] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#D4A857]" />
                Refresh Status
              </button>
            </div>

            <div className="space-y-3">
              {myReservations.map((r) => {
                const isCancelled = r.status === "cancelled";
                const isCompleted = r.status === "completed";
                const isEditing = editingCode === r.reservation_code;

                return (
                  <div
                    key={r.reservation_code}
                    className="p-5 rounded-2xl bg-[#070606]/80 border border-[#D4A857]/15 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-serif text-xl text-[#D4A857]">
                            {r.reservation_code}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#1E1612] border border-[#D4A857]/30 text-[10px] uppercase tracking-[0.14em] text-[#F3E6CE]">
                            {r.table_type}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-[0.16em] font-semibold ${
                              isCancelled
                                ? "bg-rose-950/80 text-rose-300 border border-rose-500/40"
                                : r.status === "confirmed" || r.status === "seated"
                                ? "bg-[#D4A857] text-[#070606]"
                                : "bg-[#1E1612] text-[#D4A857] border border-[#D4A857]/40"
                            }`}
                          >
                            {r.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#B8AD9E]">
                          {r.customer_name} · {r.date} at {r.time} ·{" "}
                          <strong className="text-[#F7F3EB]">
                            {r.guests} {r.guests === 1 ? "Guest" : "Guests"}
                          </strong>{" "}
                          · ₹{r.advance_amount ?? 500} Advance
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!isCancelled && !isCompleted && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCode(isEditing ? null : r.reservation_code);
                                setEditDate(r.date);
                                setEditTime(r.time);
                                setEditGuests(r.guests);
                              }}
                              className="px-3.5 py-1.5 rounded-full border border-[#D4A857]/35 text-[11px] uppercase tracking-[0.14em] text-[#F3E6CE] hover:bg-[#1E1612] cursor-pointer"
                            >
                              {isEditing ? "Close" : "Reschedule"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelReservation(r)}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-rose-500/35 text-[11px] uppercase tracking-[0.14em] text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Cancel
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${r.reservation_code} from list`}
                          onClick={() =>
                            persistReservations(
                              myReservations.filter(
                                (item) => item.reservation_code !== r.reservation_code
                              )
                            )
                          }
                          className="p-2 rounded-full text-[#B8AD9E]/60 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="pt-3 border-t border-[#D4A857]/15 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                        <div>
                          <label className="block text-[10px] uppercase text-[#B8AD9E] mb-1">
                            New Date
                          </label>
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#110F0E] border border-[#D4A857]/25 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase text-[#B8AD9E] mb-1">
                            New Time
                          </label>
                          <select
                            value={editTime}
                            onChange={(e) => setEditTime(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#110F0E] border border-[#D4A857]/25 text-xs"
                          >
                            {[
                              "12:30",
                              "13:30",
                              "14:30",
                              "18:30",
                              "19:30",
                              "20:00",
                              "20:30",
                              "21:30",
                              "22:15",
                            ].map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase text-[#B8AD9E] mb-1">
                            Guests
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={16}
                            value={editGuests}
                            onChange={(e) => setEditGuests(Number(e.target.value))}
                            className="w-full px-3 py-2 rounded-xl bg-[#110F0E] border border-[#D4A857]/25 text-xs"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRescheduleSave(r)}
                          className="py-2.5 px-4 rounded-xl bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
                        >
                          Save Changes
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
