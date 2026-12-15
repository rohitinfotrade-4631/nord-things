"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  Receipt,
  Search,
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
  "Table 07",
  "Table 08",
  "Family Booth 01",
  "Family Booth 02",
  "Courtyard Lounge",
  "Take Away Counter",
];

const LOCAL_BILLS_KEY = "nord_things_table_bills_v1";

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
  const [dishSearch, setDishSearch] = useState("");
  const [selectedDishId, setSelectedDishId] = useState(menuItems[0]?.id || "");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Card" | "Cash">("UPI");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const saveLocalBills = (list: TableBillRecord[]) => {
    try {
      localStorage.setItem(LOCAL_BILLS_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  };

  const loadBills = useCallback(async () => {
    try {
      const res = await fetch("/api/table-bills");
      if (res.ok) {
        const data = await res.json();
        const serverBills: TableBillRecord[] = data.bills || [];
        if (serverBills.length > 0) {
          setBills(serverBills);
          saveLocalBills(serverBills);
          return;
        }
      }
    } catch {
      // fallback to localStorage
    }
    try {
      const cached = localStorage.getItem(LOCAL_BILLS_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) setBills(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  const openBillForTable = (tableName: string) => {
    return bills.find(
      (b) => b.table_name === tableName && b.status === "open" && b.items.length > 0
    );
  };

  // Load selected table's active bill into editor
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

  const syncTableToServerAndState = async (
    nextItems: TableBillItem[],
    nextGuest = guestName,
    nextResCode = reservationCode,
    nextAdv = advanceDeducted
  ) => {
    const sub = nextItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const tx = Math.round(sub * (gstPercent / 100));
    const tot = Math.max(0, sub + tx - nextAdv);
    const now = new Date().toISOString();

    // Optimistic update so multiple tables stay independent immediately
    setBills((prev) => {
      const idx = prev.findIndex(
        (b) => b.table_name === selectedTable && b.status === "open"
      );
      let next: TableBillRecord[];
      if (idx >= 0) {
        next = [...prev];
        next[idx] = {
          ...next[idx],
          guest_name: nextGuest,
          reservation_code: nextResCode,
          advance_deducted: nextAdv,
          items: nextItems,
          subtotal: sub,
          gst_percent: gstPercent,
          tax: tx,
          total: tot,
          updated_at: now,
        };
      } else {
        next = [
          {
            id: `local-${selectedTable}-${Date.now()}`,
            table_name: selectedTable,
            guest_name: nextGuest,
            reservation_code: nextResCode,
            items: nextItems,
            subtotal: sub,
            gst_percent: gstPercent,
            tax: tx,
            advance_deducted: nextAdv,
            total: tot,
            payment_method: "",
            status: "open",
            created_at: now,
            updated_at: now,
          },
          ...prev,
        ];
      }
      saveLocalBills(next);
      return next;
    });

    try {
      const res = await fetch("/api/table-bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table_name: selectedTable,
          guest_name: nextGuest,
          reservation_code: nextResCode,
          advance_deducted: nextAdv,
          items: nextItems,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.bill) {
          setBills((prev) => {
            const filtered = prev.filter(
              (b) => !(b.table_name === selectedTable && b.status === "open")
            );
            const next = [data.bill as TableBillRecord, ...filtered];
            saveLocalBills(next);
            return next;
          });
        }
      }
    } catch {
      // optimistic state already saved
    }
  };

  const handleLinkReservation = (code: string) => {
    setReservationCode(code);
    const match = reservations.find((r) => r.reservation_code === code);
    const nextGuest = match ? match.customer_name : "Walk-in Guest";
    const nextAdv = match ? match.advance_amount ?? 500 : 0;
    setGuestName(nextGuest);
    setAdvanceDeducted(nextAdv);
    if (draftItems.length > 0) {
      syncTableToServerAndState(draftItems, nextGuest, code, nextAdv);
    }
  };

  const addDishToDraft = (dishIdToAdd = selectedDishId) => {
    const dish = menuItems.find((m) => m.id === dishIdToAdd);
    if (!dish) return;
    const idx = draftItems.findIndex((i) => i.id === dish.id);
    const nextItems =
      idx >= 0
        ? draftItems.map((it, i) =>
            i === idx ? { ...it, quantity: it.quantity + 1 } : it
          )
        : [
            ...draftItems,
            { id: dish.id, name: dish.name, price: dish.price, quantity: 1 },
          ];
    setDraftItems(nextItems);
    syncTableToServerAndState(nextItems);
    notify(`Added ${dish.name} to ${selectedTable}`);
  };

  const updateDraftQty = (id: string, delta: number) => {
    const nextItems = draftItems
      .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
      .filter((i) => i.quantity > 0);
    setDraftItems(nextItems);
    syncTableToServerAndState(nextItems);
  };

  const subtotal = draftItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const tax = Math.round(subtotal * (gstPercent / 100));
  const netPayable = Math.max(0, subtotal + tax - advanceDeducted);

  const confirmPayment = async () => {
    if (draftItems.length === 0) return;
    setSaving(true);
    try {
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

      let settledBill: TableBillRecord | null = null;
      if (saveRes.ok) {
        const savedData = await saveRes.json();
        const payRes = await fetch("/api/table-bills", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: savedData.bill.id,
            payment_method: paymentMethod,
          }),
        });
        if (payRes.ok) {
          settledBill = (await payRes.json()).bill;
        }
      }

      // Update local state: mark paid & clear selected table immediately
      const now = new Date().toISOString();
      const fallbackPaid: TableBillRecord = settledBill || {
        id: `paid-${Date.now()}`,
        table_name: selectedTable,
        guest_name: guestName,
        reservation_code: reservationCode,
        items: draftItems,
        subtotal,
        gst_percent: gstPercent,
        tax,
        advance_deducted: advanceDeducted,
        total: netPayable,
        payment_method: paymentMethod,
        status: "paid",
        created_at: now,
        updated_at: now,
      };

      setBills((prev) => {
        const withoutOpen = prev.filter(
          (b) => !(b.table_name === selectedTable && b.status === "open")
        );
        const next = [fallbackPaid, ...withoutOpen];
        saveLocalBills(next);
        return next;
      });

      // Empty the table immediately
      setDraftItems([]);
      setGuestName("Walk-in Guest");
      setReservationCode("");
      setAdvanceDeducted(0);
      notify(`${selectedTable} paid (${paymentMethod}) & cleared!`);
    } finally {
      setSaving(false);
    }
  };

  const activeReservations = reservations.filter(
    (r) => r.status === "pending" || r.status === "confirmed" || r.status === "seated"
  );
  const paidBills = bills.filter((b) => b.status === "paid").slice(0, 12);
  const filteredDishes = dishSearch.trim()
    ? menuItems.filter((m) =>
        m.name.toLowerCase().includes(dishSearch.toLowerCase())
      )
    : menuItems;

  return (
    <div className="space-y-8">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.18em] shadow-xl">
          {toast}
        </div>
      )}

      {/* Live Floor & Table Number Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D4A857]">
            Select Table Number (Simultaneous Multi-Table Billing)
          </p>
          <span className="text-xs text-[#B8AD9E]">
            {RESTAURANT_TABLES.filter((t) => openBillForTable(t)).length} occupied ·{" "}
            {RESTAURANT_TABLES.length} total
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {RESTAURANT_TABLES.map((table) => {
            const openBill = openBillForTable(table);
            const active = selectedTable === table;
            return (
              <button
                key={table}
                type="button"
                onClick={() => setSelectedTable(table)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? "bg-[#1E1612] border-[#D4A857] shadow-[0_0_24px_rgba(212,168,87,0.18)]"
                    : "bg-[#110F0E] border-[#D4A857]/15 hover:border-[#D4A857]/45"
                }`}
              >
                <div className="flex items-center justify-between">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#D4A857]" />
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] uppercase tracking-[0.12em] ${
                      openBill
                        ? "bg-[#D4A857] text-[#070606] font-semibold"
                        : "bg-[#070606] text-[#B8AD9E]"
                    }`}
                  >
                    {openBill ? `${openBill.items.reduce((s, i) => s + i.quantity, 0)} items` : "Empty"}
                  </span>
                </div>
                <p className="mt-2 font-serif text-base text-[#F7F3EB] truncate">
                  {table}
                </p>
                <p className="text-xs text-[#D4A857]">
                  {openBill ? formatINR(openBill.total) : "Available"}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Table Order & Billing Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/20 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#D4A857]">
                Active Table Order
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
                onChange={(e) => {
                  setGuestName(e.target.value);
                  if (draftItems.length > 0) {
                    syncTableToServerAndState(
                      draftItems,
                      e.target.value,
                      reservationCode,
                      advanceDeducted
                    );
                  }
                }}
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

          {/* Add Dish to Selected Table */}
          <div className="pt-3 border-t border-[#D4A857]/15 space-y-2.5">
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#D4A857]">
              Add Menu Item to {selectedTable}
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#B8AD9E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={dishSearch}
                onChange={(e) => setDishSearch(e.target.value)}
                placeholder="Quick search dish..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={selectedDishId}
                onChange={(e) => setSelectedDishId(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-xs"
              >
                {filteredDishes.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {formatINR(m.price)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => addDishToDraft(selectedDishId)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </button>
            </div>
          </div>

          {/* Table Item List */}
          <div className="space-y-2">
            {draftItems.length === 0 ? (
              <p className="text-xs text-[#B8AD9E] py-4">
                {selectedTable} is empty. Add items above to start its running bill.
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
            <h3 className="font-serif text-2xl text-[#F7F3EB]">
              {selectedTable} Bill Summary
            </h3>
            <div className="space-y-2 text-xs text-[#B8AD9E]">
              <div className="flex justify-between">
                <span>Subtotal ({draftItems.reduce((s, i) => s + i.quantity, 0)} items)</span>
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

          <button
            type="button"
            disabled={saving || draftItems.length === 0}
            onClick={confirmPayment}
            className="w-full py-4 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#F3E6CE] disabled:opacity-45 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            Confirm Payment &amp; Empty Table · {formatINR(netPayable)}
          </button>
        </div>
      </div>

      {/* Settled Table History (Stored with Items & Totals) */}
      {paidBills.length > 0 && (
        <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-4">
          <h3 className="font-serif text-2xl text-[#D4A857]">
            Settled Table Billing History
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paidBills.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl bg-[#070606] border border-[#D4A857]/15 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif text-xl text-[#F7F3EB]">
                    {b.table_name}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1E1612] border border-[#D4A857]/30 text-[10px] uppercase text-[#D4A857]">
                    <CheckCircle2 className="w-3 h-3" />
                    Paid · {b.payment_method}
                  </span>
                </div>
                <p className="text-xs text-[#F3E6CE]">{b.guest_name}</p>
                <p className="text-[11px] text-[#B8AD9E] line-clamp-2">
                  {b.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                </p>
                <div className="pt-2 border-t border-[#D4A857]/10 flex justify-between text-xs">
                  <span className="text-[#B8AD9E]">
                    Sub {formatINR(b.subtotal)} + GST {formatINR(b.tax)}
                  </span>
                  <span className="font-serif text-lg text-[#D4A857]">
                    {formatINR(b.total)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
