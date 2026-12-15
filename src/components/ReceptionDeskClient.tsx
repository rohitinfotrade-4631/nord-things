"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ConciergeBell,
  LogOut,
  Receipt,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import type {
  MenuItem,
  OrderRecord,
  OrderStatus,
  ReservationRecord,
  ReservationStatus,
} from "@/types";
import { formatINR } from "@/context/CartContext";
import { NordLogo } from "./Logo";
import { TableBillingPanel } from "./TableBillingPanel";

interface ReceptionDeskClientProps {
  initialOrders: OrderRecord[];
  initialReservations: ReservationRecord[];
  menuItems: MenuItem[];
  gstPercent: number;
  username: string;
}

export function ReceptionDeskClient({
  initialOrders,
  initialReservations,
  menuItems,
  gstPercent,
  username,
}: ReceptionDeskClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"orders" | "reservations" | "billing">("billing");
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [reservations, setReservations] =
    useState<ReservationRecord[]>(initialReservations);
  const [orderSection, setOrderSection] = useState<
    "all" | "pending" | "preparing" | "ready" | "completed" | "cancelled"
  >("all");
  const [orderTypeFilter, setOrderTypeFilter] = useState<
    "all" | "delivery" | "pickup" | "dine_in"
  >("all");
  const [resSection, setResSection] = useState<
    "upcoming" | "ongoing" | "completed" | "cancelled" | "all"
  >("upcoming");
  const [toast, setToast] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [ordRes, resRes] = await Promise.all([
        fetch("/api/orders"),
        fetch("/api/reservations"),
      ]);
      if (ordRes.ok) {
        const d = await ordRes.json();
        if (Array.isArray(d.orders)) setOrders(d.orders);
      }
      if (resRes.ok) {
        const d = await resRes.json();
        if (Array.isArray(d.reservations)) setReservations(d.reservations);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(refreshAll, 5000);
    return () => clearInterval(timer);
  }, [refreshAll]);

  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
      notify(`Order ${data.order.order_number} marked ${status}`);
    }
  };

  const updateReservationStatus = async (id: string, status: ReservationStatus) => {
    const res = await fetch("/api/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (res.ok) {
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? data.reservation : r))
      );
      notify(`Booking ${data.reservation.reservation_code} marked ${status}`);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/reception/login");
    router.refresh();
  };

  const filteredOrders = orders.filter((o) => {
    if (orderSection !== "all" && o.status !== orderSection) return false;
    if (orderTypeFilter !== "all" && o.delivery_type !== orderTypeFilter) return false;
    return true;
  });

  const filteredReservations = reservations.filter((r) => {
    if (resSection === "upcoming")
      return r.status === "pending" || r.status === "confirmed";
    if (resSection === "ongoing") return r.status === "seated";
    if (resSection === "completed") return r.status === "completed";
    if (resSection === "cancelled") return r.status === "cancelled";
    return true;
  });

  return (
    <div className="min-h-screen bg-[#070606] text-[#F7F3EB]">
      <header className="sticky top-0 z-30 bg-[#110F0E]/92 backdrop-blur-xl border-b border-[#D4A857]/20 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <NordLogo />
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4A857]/15 border border-[#D4A857]/30 text-[10px] uppercase tracking-[0.2em] text-[#D4A857]">
              <ConciergeBell className="w-3 h-3" />
              Reception Desk · {username}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={refreshAll}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#D4A857]/30 text-xs uppercase tracking-[0.16em] text-[#F3E6CE] hover:bg-[#1E1612] cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#D4A857] ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              Live Sync (5s)
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E1612] border border-rose-500/30 text-xs uppercase tracking-[0.16em] text-rose-300 hover:bg-rose-950/40 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.18em] shadow-xl">
          {toast}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Live Counts */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#B8AD9E]">
              Upcoming Bookings
            </p>
            <p className="mt-1 font-serif text-3xl text-[#D4A857]">
              {
                reservations.filter(
                  (r) => r.status === "pending" || r.status === "confirmed"
                ).length
              }
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#B8AD9E]">
              Ongoing (Seated)
            </p>
            <p className="mt-1 font-serif text-3xl text-[#F3E6CE]">
              {reservations.filter((r) => r.status === "seated").length}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#B8AD9E]">
              Active Orders
            </p>
            <p className="mt-1 font-serif text-3xl text-[#D4A857]">
              {
                orders.filter(
                  (o) =>
                    o.status === "pending" ||
                    o.status === "preparing" ||
                    o.status === "ready"
                ).length
              }
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#B8AD9E]">
              Completed Orders
            </p>
            <p className="mt-1 font-serif text-3xl text-[#F3E6CE]">
              {orders.filter((o) => o.status === "completed").length}
            </p>
          </div>
        </div>

        {/* Desk Main Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D4A857]/15">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("billing")}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] cursor-pointer ${
                tab === "billing"
                  ? "bg-[#D4A857] text-[#070606] font-semibold"
                  : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              Tables &amp; Billing
            </button>
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] cursor-pointer ${
                tab === "orders"
                  ? "bg-[#D4A857] text-[#070606] font-semibold"
                  : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Online &amp; Take-Away ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("reservations")}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] cursor-pointer ${
                tab === "reservations"
                  ? "bg-[#D4A857] text-[#070606] font-semibold"
                  : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Reservations ({reservations.length})
            </button>
          </div>

          {tab === "reservations" ? (
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "upcoming", label: "Upcoming" },
                  { id: "ongoing", label: "Ongoing (Seated)" },
                  { id: "completed", label: "Completed" },
                  { id: "cancelled", label: "Cancelled" },
                  { id: "all", label: "All" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setResSection(s.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                    resSection === s.id
                      ? "bg-[#F3E6CE] text-[#070606] font-semibold"
                      : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          ) : tab === "orders" ? (
            <div className="flex flex-wrap gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "All Types" },
                    { id: "delivery", label: "Online Delivery" },
                    { id: "pickup", label: "Take Away" },
                    { id: "dine_in", label: "Dine-In" },
                  ] as const
                ).map((tp) => (
                  <button
                    key={tp.id}
                    type="button"
                    onClick={() => setOrderTypeFilter(tp.id)}
                    className={`px-3 py-1.5 rounded-full text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                      orderTypeFilter === tp.id
                        ? "bg-[#D4A857] text-[#070606] font-semibold"
                        : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
                    }`}
                  >
                    {tp.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "All Status" },
                    { id: "pending", label: "Incoming" },
                    { id: "preparing", label: "Preparing" },
                    { id: "ready", label: "Ready" },
                    { id: "completed", label: "Completed" },
                    { id: "cancelled", label: "Cancelled" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setOrderSection(st.id)}
                    className={`px-3 py-1.5 rounded-full text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                      orderSection === st.id
                        ? "bg-[#F3E6CE] text-[#070606] font-semibold"
                        : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* TABLE BILLING SECTION */}
        {tab === "billing" && (
          <TableBillingPanel
            menuItems={menuItems}
            reservations={reservations}
            gstPercent={gstPercent}
          />
        )}

        {/* RESERVATIONS SECTION */}
        {tab === "reservations" && (
          <div className="space-y-4">
            {filteredReservations.length === 0 ? (
              <p className="text-sm text-[#B8AD9E]">
                No reservations in the {resSection} section.
              </p>
            ) : (
              filteredReservations.map((res) => (
                <div
                  key={res.id}
                  className="p-5 sm:p-6 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-serif text-2xl text-[#D4A857]">
                        {res.reservation_code}
                      </span>
                      <span className="text-sm text-[#F7F3EB] font-medium">
                        {res.customer_name}
                      </span>
                      <span className="text-xs text-[#B8AD9E]">{res.phone}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1E1612] border border-[#D4A857]/30 text-[10px] uppercase tracking-[0.14em] text-[#D4A857]">
                        {res.table_type}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#070606] border border-[#D4A857]/20 text-[10px] text-[#F3E6CE]">
                        ₹{res.advance_amount ?? 500} Advance
                      </span>
                    </div>
                    <p className="text-xs text-[#B8AD9E]">
                      {res.date} at {res.time} ·{" "}
                      <strong className="text-[#F7F3EB]">{res.guests} guests</strong>
                    </p>
                    {res.special_requests && (
                      <p className="text-xs italic text-[#D4A857]/85">
                        “{res.special_requests}”
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {res.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => updateReservationStatus(res.id, "confirmed")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirm
                      </button>
                    )}
                    {(res.status === "pending" || res.status === "confirmed") && (
                      <button
                        type="button"
                        onClick={() => updateReservationStatus(res.id, "seated")}
                        className="px-3.5 py-2 rounded-full bg-[#F3E6CE] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                      >
                        Seat Guest
                      </button>
                    )}
                    {res.status === "seated" && (
                      <button
                        type="button"
                        onClick={() => updateReservationStatus(res.id, "completed")}
                        className="px-3.5 py-2 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                      >
                        Complete
                      </button>
                    )}
                    {res.status !== "cancelled" && res.status !== "completed" && (
                      <button
                        type="button"
                        onClick={() => updateReservationStatus(res.id, "cancelled")}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-rose-500/35 text-[10px] uppercase tracking-[0.14em] text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                    <select
                      value={res.status}
                      onChange={(e) =>
                        updateReservationStatus(
                          res.id,
                          e.target.value as ReservationStatus
                        )
                      }
                      className="px-3.5 py-2 rounded-full bg-[#070606] border border-[#D4A857]/35 text-[11px] uppercase tracking-[0.14em] text-[#F3E6CE]"
                    >
                      {["pending", "confirmed", "seated", "completed", "cancelled"].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ORDERS & HISTORY SECTION */}
        {tab === "orders" && (
          <div className="space-y-4">
            {filteredOrders.length === 0 ? (
              <p className="text-sm text-[#B8AD9E]">No matching orders.</p>
            ) : (
              filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-5 sm:p-6 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-serif text-2xl text-[#D4A857]">
                        {order.order_number}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1E1612] border border-[#D4A857]/25 text-[10px] uppercase tracking-[0.16em]">
                        {order.delivery_type.replace("_", " ")}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#070606] text-[10px] uppercase tracking-[0.16em] text-[#B8AD9E]">
                        {order.channel}
                      </span>
                    </div>
                    <p className="text-sm text-[#F7F3EB]">
                      {order.customer_name} · {order.customer_phone}
                      {order.table_or_address ? ` · ${order.table_or_address}` : ""}
                    </p>
                    <p className="text-xs text-[#B8AD9E]">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </p>
                    <p className="text-[11px] text-[#B8AD9E]/80">
                      Subtotal: {formatINR(order.subtotal)} · GST:{" "}
                      {formatINR(order.tax)} ·{" "}
                      <strong className="text-[#D4A857]">
                        Total: {formatINR(order.total)}
                      </strong>
                    </p>
                    {order.notes && (
                      <p className="text-xs italic text-[#D4A857]/85">
                        Note: {order.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "preparing")}
                        className="px-3.5 py-2 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                      >
                        Start Preparing
                      </button>
                    )}
                    {order.status === "preparing" && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "ready")}
                        className="px-3.5 py-2 rounded-full bg-[#F3E6CE] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                      >
                        Mark Ready
                      </button>
                    )}
                    {order.status === "ready" && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "completed")}
                        className="px-3.5 py-2 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                      >
                        Complete
                      </button>
                    )}
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateOrderStatus(order.id, e.target.value as OrderStatus)
                      }
                      className="px-4 py-2 rounded-full bg-[#070606] border border-[#D4A857]/35 text-xs uppercase tracking-[0.14em] text-[#F3E6CE]"
                    >
                      {["pending", "preparing", "ready", "completed", "cancelled"].map(
                        (s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
