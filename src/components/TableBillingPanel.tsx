"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  Receipt,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import type { MenuItem, ReservationRecord } from "@/types";
import type { TableBillItem, TableBillRecord } from "@/app/api/table-bills/route";
import { formatINR } from "@/context/CartContext";

const RESTAURANT_TABLES = [
  "Table 01",
  "Table 02",
  "Table 03",
  "Table 04",
  "Table 05",
  "Table 06",
  "Family Booth 01",
  "Family Booth 02",
  "Courtyard Lounge",
];

export function TableBillingPanel({
  menuItems,
  reservations,
  gstPercent = 5,
}: {
  menuItems: MenuItem[];
  reservations: ReservationRecord[];
  gstPercent?: number;
}) {
  const [bills, setBills] = useState<TableBillRecord[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>("Table 01");
  const [guestName, setGuestName] = useState("Walk-in Guest");
  const [reservationCode, setReservationCode] = useState("");
  const [advanceDeducted, setAdvanceDeducted] = useState(0);
  const [draftItems, setDraftItems] = useState<TableBillItem[]>([]);
  const [selectedDishId, setSelectedDishId] = useState(menuItems[0]?.id || "");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Card" | "Cash">("UPI");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const loadBills = useCallback(async () => {
    const res = await fetch("/api/table-bills");
    if (res.ok) {
      const data = await res.json();
      setBills(data.bills || []);
    }
  }, []);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  const openBillForTable = (tableName: string) => {
    return bills.find((b) => b.table_name === tableName && b.status === "open");
  };

  // Sync draft state when switching tables
  useEffect(() => {
    const existing = bills.find(
      (b) => b.table_name === selectedTable && b.status === "open"
    );
    if (existing) {
      setGuestName(existing.guest_name);
      setReservationCode(existing.reservation_code);
      setAdvanceDeducted(existing.advance_deducted);
      setDraftItems(existing.items);
    } else {
      setGuestName("Walk-in Guest");
      setReservationCode("");
      setAdvanceDeducted(0);
      setDraftItems([]);
    }
  }, [selectedTable, bills]);

  const handleLinkReservation = (code: string) => {
    setReservationCode(code);
    const match = reservations.find((r) => r.reservation_code === code);
    if (match) {
      setGuestName(match.customer_name);
      setAdvanceDeducted(match.advance_amount ?? 500);
    } else {
      setAdvanceDeducted(0);
    }
  };

  const addDishToDraft = () => {
    const dish = menuItems.find((m) => m.id === selectedDishId);
    if (!dish) return;
    setDraftItems((prev) => {
      const idx = prev.findIndex((i) => i.id === dish.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { id: dish.id, name: dish.name, price: dish.price, quantity: 1 }];
    });
  };

  const updateDraftQty = (id: string, delta: number) => {
    setDraftItems((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const subtotal = draftItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const tax = Math.round(subtotal * (gstPercent / 100));
  const netPayable = Math.max(0, subtotal + tax - advanceDeducted);

  const saveTableBill = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/table-bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table_name: selectedTable,
          guest_name: guestName,
          reservation_code: reservationCode,
          advance_deducted: advanceDeducted,
          items: draftItems,
        }),
      });
      if (res.ok) {
        await loadBills();
        notify(`Saved bill for ${selectedTable}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const confirmPayment = async () => {
    setSaving(true);
    try {
      // Ensure latest items are saved first
      const saveRes = await fetch("/api/table-bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table_name: selectedTable,
          guest_name: guestName,
          reservation_code: reservationCode,
          advance_deducted: advanceDeducted,
          items: draftItems,
        }),
      });
      if (!saveRes.ok) return;
      const savedData = await saveRes.json();
      const billId = savedData.bill.id;

      const payRes = await fetch("/api/table-bills", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: billId, payment_method: paymentMethod }),
      });
      if (payRes.ok) {
        await loadBills();
        notify(`${selectedTable} settled via ${paymentMethod}!`);
      }
    } finally {
      setSaving(false);
    }
  };

  const activeReservations = reservations.filter(
    (r) => r.status === "pending" || r.status === "confirmed" || r.status === "seated"
  );
  const paidBills = bills.filter((b) => b.status === "paid").slice(0, 8);

  return (
    <div className="space-y-8">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.18em] shadow-xl">
          {toast}
        </div>
      )}

      {/* Table Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {RESTAURANT_TABLES.map((table) => {
          const openBill = openBillForTable(table);
          const active = selectedTable === table;
          return (
            <button
              key={table}
              type="button"
              onClick={() => setSelectedTable(table)}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                active
                  ? "bg-[#1E1612] border-[#D4A857] shadow-[0_0_24px_rgba(212,168,87,0.16)]"
                  : "bg-[#110F0E] border-[#D4A857]/15 hover:border-[#D4A857]/45"
              }`}
            >
              <div className="flex items-center justify-between">
                <UtensilsCrossed className="w-3.5 h-3.5 text-[#D4A857]" />
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] uppercase tracking-[0.14em] ${
                    openBill
                      ? "bg-[#D4A857] text-[#070606] font-semibold"
                      : "bg-[#070606] text-[#B8AD9E]"
                  }`}
                >
                  {openBill ? "Occupied" : "Open"}
                </span>
              </div>
              <p className="mt-2 font-serif text-lg text-[#F7F3EB]">{table}</p>
              <p className="text-xs text-[#D4A857]">
                {openBill ? formatINR(openBill.total) : "No active bill"}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Table Billing Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Guest, Reservation Link & Add Dishes */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/20 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#D4A857]">
                Table Billing POS
              </p>
              <h3 className="font-serif text-2xl text-[#F7F3EB]">{selectedTable}</h3>
            </div>
            <Receipt className="w-5 h-5 text-[#D4A857]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                Guest Name
              </label>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                Link Reservation (Deducts ₹500 Advance)
              </label>
              <select
                value={reservationCode}
                onChange={(e) => handleLinkReservation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
              >
                <option value="">Walk-in (No Advance)</option>
                {activeReservations.map((r) => (
                  <option key={r.id} value={r.reservation_code}>
                    {r.reservation_code} — {r.customer_name} ({r.table_type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Add Dish to Table */}
          <div className="pt-3 border-t border-[#D4A857]/15">
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#D4A857] mb-2">
              Add Waiter Order Item to {selectedTable}
            </label>
            <div className="flex gap-2">
              <select
                value={selectedDishId}
                onChange={(e) => setSelectedDishId(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-xs"
              >
                {menuItems.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {formatINR(m.price)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addDishToDraft}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          {/* Table Item List */}
          <div className="space-y-2">
            {draftItems.length === 0 ? (
              <p className="text-xs text-[#B8AD9E] py-4">
                No items added to {selectedTable} yet.
              </p>
            ) : (
              draftItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-[#070606] border border-[#D4A857]/15 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-[#F7F3EB] truncate">{item.name}</p>
                    <p className="text-[11px] text-[#B8AD9E]">
                      {formatINR(item.price)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#110F0E] border border-[#D4A857]/25 px-2 py-1">
                      <button
                        type="button"
                        onClick={() => updateDraftQty(item.id, -1)}
                        className="w-5 h-5 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-semibold w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateDraftQty(item.id, 1)}
                        className="w-5 h-5 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-serif text-base text-[#D4A857] w-16 text-right">
                      {formatINR(item.price * item.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateDraftQty(item.id, -item.quantity)}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Summary & Confirm Payment */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/20 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <h3 className="font-serif text-2xl text-[#F7F3EB]">Bill Summary</h3>
            <div className="space-y-2 text-xs text-[#B8AD9E]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST ({gstPercent}%)</span>
                <span>{formatINR(tax)}</span>
              </div>
              {advanceDeducted > 0 && (
                <div className="flex justify-between text-[#D4A857]">
                  <span>Advance Deposit Credit ({reservationCode})</span>
                  <span>-{formatINR(advanceDeducted)}</span>
                </div>
              )}
              <div className="flex justify-between pt-3 border-t border-[#D4A857]/20 font-serif text-2xl text-[#F7F3EB]">
                <span>Net Payable</span>
                <span className="text-[#D4A857]">{formatINR(netPayable)}</span>
              </div>
            </div>

            <div className="pt-2">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-2">
                Payment Mode
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(["UPI", "Card", "Cash"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMethod(mode)}
                    className={`py-2.5 rounded-xl text-xs uppercase tracking-[0.14em] border cursor-pointer ${
                      paymentMethod === mode
                        ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                        : "bg-[#070606] text-[#B8AD9E] border-[#D4A857]/20"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={saving || draftItems.length === 0}
              onClick={saveTableBill}
              className="w-full py-3 rounded-full border border-[#D4A857]/40 bg-[#1E1612] text-xs uppercase tracking-[0.18em] text-[#F3E6CE] hover:border-[#D4A857] disabled:opacity-45 cursor-pointer"
            >
              Save Running Table Bill
            </button>
            <button
              type="button"
              disabled={saving || draftItems.length === 0}
              onClick={confirmPayment}
              className="w-full py-3.5 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#F3E6CE] disabled:opacity-45 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              Confirm Payment · {formatINR(netPayable)}
            </button>
          </div>
        </div>
      </div>

      {/* Recent Paid Bills */}
      {paidBills.length > 0 && (
        <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-3">
          <h3 className="font-serif text-xl text-[#D4A857]">Settled Table Bills</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {paidBills.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-2xl bg-[#070606] border border-[#D4A857]/15 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif text-lg text-[#F7F3EB]">
                    {b.table_name}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] uppercase text-[#D4A857]">
                    <CheckCircle2 className="w-3 h-3" />
                    {b.payment_method}
                  </span>
                </div>
                <p className="text-xs text-[#B8AD9E] truncate">{b.guest_name}</p>
                <p className="font-serif text-lg text-[#D4A857]">
                  {formatINR(b.total)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
