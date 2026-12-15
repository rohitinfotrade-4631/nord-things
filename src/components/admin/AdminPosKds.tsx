"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";
import type { AdminOrder } from "./AdminTypes";
import type { Category, MenuItem } from "@/types";

interface PosLine {
  item_id: string;
  name: string;
  unit_price: number;
  quantity: number;
  size?: string;
  variation?: string;
  customizations?: string[];
}

interface Props {
  mode: "pos" | "kds";
  theme: PanelTheme;
  categories: Category[];
  items: MenuItem[];
  orders: AdminOrder[];
  onOrderCreated: (order: AdminOrder) => void;
  onOrderUpdated: (order: AdminOrder) => void;
}

export function AdminPosKds({
  mode,
  theme,
  categories,
  items,
  orders,
  onOrderCreated,
  onOrderUpdated,
}: Props) {
  const t = getThemeTokens(theme);

  // POS State
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<PosLine[]>([]);
  const [customerName, setCustomerName] = useState("Walk-In Guest");
  const [customerPhone, setCustomerPhone] = useState("9999999999");
  const [deliveryType, setDeliveryType] = useState<"dine_in" | "takeaway" | "delivery">("dine_in");
  const [tableOrAddress, setTableOrAddress] = useState("Table 01");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<AdminOrder | null>(null);
  const [configItem, setConfigItem] = useState<MenuItem | null>(null);
  const [selSize, setSelSize] = useState("");
  const [selVar, setSelVar] = useState("");
  const [selAddons, setSelAddons] = useState<string[]>([]);

  // KDS Filter
  const [kdsFilter, setKdsFilter] = useState<"active" | "pending" | "preparing" | "ready" | "all">("active");

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (!it.is_available) return false;
      if (selectedCat !== "all" && it.category_id !== selectedCat) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return it.name.toLowerCase().includes(q) || (it.category_name || "").toLowerCase().includes(q);
      }
      return true;
    });
  }, [items, selectedCat, search]);

  const openOrAddItem = (item: MenuItem) => {
    const hasVariants =
      (item.sizes?.length || 0) > 0 ||
      (item.variations?.length || 0) > 0 ||
      (item.customizations?.length || 0) > 0;
    if (hasVariants) {
      setConfigItem(item);
      setSelSize(item.sizes?.[0]?.label || "");
      const firstVar = item.variations?.[0];
      setSelVar(typeof firstVar === "string" ? firstVar : firstVar?.label || "");
      setSelAddons([]);
      return;
    }
    addLineToCart({
      item_id: item.id,
      name: item.name,
      unit_price: item.price,
      quantity: 1,
    });
  };

  const addLineToCart = (line: PosLine) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (p) =>
          p.item_id === line.item_id &&
          (p.size || "") === (line.size || "") &&
          (p.variation || "") === (line.variation || "") &&
          JSON.stringify(p.customizations || []) === JSON.stringify(line.customizations || [])
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, line];
    });
  };

  const confirmConfiguredItem = () => {
    if (!configItem) return;
    const sizeDelta = configItem.sizes?.find((s) => s.label === selSize)?.priceDelta || 0;
    const varMatch = configItem.variations?.find((v) =>
      (typeof v === "string" ? v : v.label) === selVar
    );
    const varDelta = typeof varMatch === "string" ? 0 : varMatch?.priceDelta || 0;
    const addonDelta = selAddons.reduce((sum, label) => {
      const found = configItem.customizations?.find((c) => c.label === label);
      return sum + (found?.price || 0);
    }, 0);

    addLineToCart({
      item_id: configItem.id,
      name: configItem.name,
      unit_price: configItem.price + sizeDelta + varDelta + addonDelta,
      quantity: 1,
      size: selSize || undefined,
      variation: selVar || undefined,
      customizations: selAddons.length > 0 ? selAddons : undefined,
    });
    setConfigItem(null);
  };

  const subtotal = cart.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const discountedSubtotal = Math.max(0, subtotal - Number(discount || 0));
  const tax = Math.round(discountedSubtotal * 0.05);
  const total = discountedSubtotal + tax;

  const submitPosOrder = async () => {
    if (cart.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName || "Walk-In Guest",
          customer_phone: customerPhone || "9999999999",
          delivery_type: deliveryType,
          table_or_address: tableOrAddress,
          payment_method: paymentMethod,
          discount: Number(discount || 0),
          notes,
          items: cart.map((l) => ({
            id: l.item_id,
            name: l.name,
            quantity: l.quantity,
            unitPrice: l.unit_price,
            size: l.size,
            variation: l.variation,
            customizations: l.customizations,
          })),
          channel: "pos",
        }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        onOrderCreated(data.order);
        setReceiptOrder(data.order);
        setCart([]);
        setDiscount(0);
        setNotes("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const updateOrderStatus = async (id: string, status?: string, priority?: string) => {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, priority }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      onOrderUpdated(data.order);
    }
  };

  if (mode === "kds") {
    const kdsOrders = orders.filter((o) => {
      if (kdsFilter === "active") return ["pending", "preparing", "ready"].includes(o.status);
      if (kdsFilter === "all") return o.status !== "cancelled";
      return o.status === kdsFilter;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "active", label: "Active Kitchen Queue" },
                { id: "pending", label: "Pending" },
                { id: "preparing", label: "Preparing" },
                { id: "ready", label: "Ready to Serve" },
                { id: "all", label: "All Tickets" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setKdsFilter(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  kdsFilter === f.id ? t.primaryBtn : t.secondaryBtn
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className={`text-xs ${t.muted}`}>
            {kdsOrders.length} kitchen ticket(s) synced with POS & QR orders
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {kdsOrders.map((o) => {
            const minsAgo = Math.max(
              1,
              Math.round((Date.now() - new Date(o.created_at).getTime()) / 60000)
            );
            const prio = o.priority || "normal";
            return (
              <div key={o.id} className={`flex flex-col justify-between rounded-xl p-4 ${t.card}`}>
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold ${t.heading}`}>{o.order_number}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${t.badgeGold}`}>
                          {o.status}
                        </span>
                      </div>
                      <p className={`mt-0.5 text-xs ${t.muted}`}>
                        {o.delivery_type.replace("_", " ")} • {o.table_or_address || o.customer_name}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${t.muted}`}>
                        <Clock className="h-3 w-3" /> {Number.isNaN(minsAgo) ? "1" : minsAgo}m
                      </span>
                      <div className="mt-1">
                        <select
                          value={prio}
                          onChange={(e) => updateOrderStatus(o.id, undefined, e.target.value)}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${t.input}`}
                        >
                          <option value="normal">Normal</option>
                          <option value="high">High Prio</option>
                          <option value="rush">Rush</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className={`my-3 space-y-2 border-y py-3 ${t.border}`}>
                    {(o.items || []).map((line, i) => (
                      <div key={i} className="text-xs">
                        <div className="flex justify-between font-medium">
                          <span className={t.heading}>
                            {line.quantity}× {line.name}
                          </span>
                        </div>
                        {(line.size || line.variation || (line.customizations && line.customizations.length > 0)) && (
                          <p className={`text-[11px] ${t.muted}`}>
                            {[line.size, line.variation, ...(line.customizations || [])]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  {o.notes && (
                    <div className="mb-3 rounded-lg bg-amber-500/10 px-3 py-2 text-[11px] text-amber-500">
                      Note: {o.notes}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {o.status === "pending" && (
                    <button
                      onClick={() => updateOrderStatus(o.id, "preparing")}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium ${t.primaryBtn}`}
                    >
                      <Flame className="h-3.5 w-3.5" /> Start Preparing
                    </button>
                  )}
                  {o.status === "preparing" && (
                    <button
                      onClick={() => updateOrderStatus(o.id, "ready")}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <ChefHat className="h-3.5 w-3.5" /> Mark Ready
                    </button>
                  )}
                  {o.status === "ready" && (
                    <button
                      onClick={() => updateOrderStatus(o.id, "completed")}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium ${t.secondaryBtn}`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete Ticket
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {kdsOrders.length === 0 && (
            <div className={`col-span-full rounded-xl p-10 text-center text-sm ${t.card} ${t.muted}`}>
              No kitchen tickets in this queue right now.
            </div>
          )}
        </div>
      </div>
    );
  }

  // POS Mode
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Left: Menu Selection */}
        <div className="space-y-4 xl:col-span-2">
          <div className={`flex flex-wrap items-center gap-3 rounded-xl p-4 ${t.card}`}>
            <div className="relative flex-1 min-w-[200px]">
              <Search className={`absolute left-3 top-2.5 h-4 w-4 ${t.muted}`} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes..."
                className={`w-full rounded-lg py-2 pl-9 pr-3 text-xs ${t.input}`}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setSelectedCat("all")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  selectedCat === "all" ? t.primaryBtn : t.secondaryBtn
                }`}
              >
                All
              </button>
              {categories.filter((c) => c.is_active).map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCat(c.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    selectedCat === c.id ? t.primaryBtn : t.secondaryBtn
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openOrAddItem(item)}
                className={`flex flex-col justify-between rounded-xl p-3.5 text-left transition-transform hover:-translate-y-0.5 ${t.card}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-xs font-semibold ${t.heading}`}>{item.name}</span>
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.is_veg ? "bg-emerald-500" : "bg-rose-500"}`} />
                  </div>
                  <p className={`mt-1 line-clamp-2 text-[11px] ${t.muted}`}>{item.description}</p>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className={`text-sm font-bold ${t.accentText}`}>₹{item.price}</span>
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${t.cardSubtle}`}>
                    + Add
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Active POS Bill */}
        <div className={`flex flex-col justify-between rounded-xl p-5 ${t.card}`}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className={`flex items-center gap-2 text-sm font-semibold ${t.heading}`}>
                <ShoppingBag className="h-4 w-4" /> Current POS Ticket
              </h2>
              {cart.length > 0 && (
                <button onClick={() => setCart([])} className="text-xs text-rose-500 hover:underline">
                  Clear
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Guest Name"
                className={`rounded-lg px-2.5 py-2 text-xs ${t.input}`}
              />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone"
                className={`rounded-lg px-2.5 py-2 text-xs ${t.input}`}
              />
              <select
                value={deliveryType}
                onChange={(e) => setDeliveryType(e.target.value as "dine_in" | "takeaway" | "delivery")}
                className={`rounded-lg px-2.5 py-2 text-xs ${t.input}`}
              >
                <option value="dine_in">Dine-In</option>
                <option value="takeaway">Take-Away</option>
                <option value="delivery">Delivery</option>
              </select>
              <input
                value={tableOrAddress}
                onChange={(e) => setTableOrAddress(e.target.value)}
                placeholder="Table / Address"
                className={`rounded-lg px-2.5 py-2 text-xs ${t.input}`}
              />
            </div>

            <div className={`max-h-56 space-y-2 overflow-y-auto border-y py-3 ${t.border}`}>
              {cart.length === 0 ? (
                <p className={`py-6 text-center text-xs ${t.muted}`}>
                  Tap any dish on the left to add it to this bill.
                </p>
              ) : (
                cart.map((line, i) => (
                  <div key={i} className={`flex items-center justify-between gap-2 rounded-lg p-2 ${t.cardSubtle}`}>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-xs font-medium ${t.heading}`}>{line.name}</p>
                      {(line.size || line.variation) && (
                        <p className={`truncate text-[10px] ${t.muted}`}>
                          {[line.size, line.variation].filter(Boolean).join(" • ")}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() =>
                          setCart((prev) =>
                            prev
                              .map((l, idx) => (idx === i ? { ...l, quantity: l.quantity - 1 } : l))
                              .filter((l) => l.quantity > 0)
                          )
                        }
                        className={`rounded p-1 ${t.secondaryBtn}`}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-semibold">{line.quantity}</span>
                      <button
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((l, idx) => (idx === i ? { ...l, quantity: l.quantity + 1 } : l))
                          )
                        }
                        className={`rounded p-1 ${t.secondaryBtn}`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <span className={`w-14 text-right text-xs font-semibold ${t.heading}`}>
                        ₹{line.unit_price * line.quantity}
                      </span>
                      <button
                        onClick={() => setCart((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-rose-500 p-1"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`mb-1 block text-[10px] uppercase ${t.muted}`}>Payment</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className={`w-full rounded-lg px-2.5 py-2 text-xs ${t.input}`}
                >
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
              <div>
                <label className={`mb-1 block text-[10px] uppercase ${t.muted}`}>Discount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                  className={`w-full rounded-lg px-2.5 py-2 text-xs ${t.input}`}
                />
              </div>
            </div>

            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Kitchen notes / special instructions..."
              className={`w-full rounded-lg px-2.5 py-2 text-xs ${t.input}`}
            />

            <div className={`space-y-1 rounded-lg p-3 text-xs ${t.cardSubtle}`}>
              <div className="flex justify-between">
                <span className={t.muted}>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-500">
                  <span>Discount</span>
                  <span>-₹{discount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className={t.muted}>GST (5%)</span>
                <span>₹{tax}</span>
              </div>
              <div className={`flex justify-between border-t pt-1.5 text-sm font-bold ${t.border} ${t.heading}`}>
                <span>Total Payable</span>
                <span>₹{total}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={cart.length === 0 || submitting}
              onClick={submitPosOrder}
              className={`w-full rounded-lg py-2.5 text-xs font-semibold disabled:opacity-50 ${t.primaryBtn}`}
            >
              {submitting ? "Placing Order..." : `Record Payment & Place Order (₹${total})`}
            </button>
          </div>
        </div>
      </div>

      {/* POS Order History */}
      <div className={`rounded-xl overflow-hidden ${t.card}`}>
        <div className={`border-b px-5 py-3.5 ${t.border}`}>
          <h3 className={`text-sm font-semibold ${t.heading}`}>Recent Order History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={t.tableHead}>
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Channel / Type</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 10).map((o) => (
                <tr key={o.id} className={t.tableRow}>
                  <td className={`px-4 py-3 font-semibold ${t.heading}`}>{o.order_number}</td>
                  <td className="px-4 py-3">{o.customer_name}</td>
                  <td className="px-4 py-3 capitalize">{o.channel} • {o.delivery_type.replace("_", " ")}</td>
                  <td className={`px-4 py-3 font-semibold ${t.heading}`}>₹{o.total}</td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                      className={`rounded px-2 py-1 text-[11px] ${t.input}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="preparing">Preparing</option>
                      <option value="ready">Ready</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setReceiptOrder(o)}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] ${t.secondaryBtn}`}
                    >
                      <Printer className="h-3 w-3" /> Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Variant & Add-on Modal */}
      {configItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl p-5 ${t.card}`}>
            <h3 className={`text-base font-semibold ${t.heading}`}>{configItem.name}</h3>
            <p className={`mt-1 text-xs ${t.muted}`}>Select variants & add-ons</p>

            {configItem.sizes && configItem.sizes.length > 0 && (
              <div className="mt-4">
                <p className={`mb-1.5 text-xs font-medium ${t.heading}`}>Size</p>
                <div className="flex flex-wrap gap-2">
                  {configItem.sizes.map((s) => (
                    <button
                      key={s.label}
                      onClick={() => setSelSize(s.label)}
                      className={`rounded-lg px-3 py-1.5 text-xs ${
                        selSize === s.label ? t.primaryBtn : t.secondaryBtn
                      }`}
                    >
                      {s.label} {s.priceDelta ? `(+₹${s.priceDelta})` : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {configItem.variations && configItem.variations.length > 0 && (
              <div className="mt-4">
                <p className={`mb-1.5 text-xs font-medium ${t.heading}`}>Preparation</p>
                <div className="flex flex-wrap gap-2">
                  {configItem.variations.map((v) => {
                    const label = typeof v === "string" ? v : v.label;
                    const delta = typeof v === "string" ? 0 : v.priceDelta;
                    return (
                      <button
                        key={label}
                        onClick={() => setSelVar(label)}
                        className={`rounded-lg px-3 py-1.5 text-xs ${
                          selVar === label ? t.primaryBtn : t.secondaryBtn
                        }`}
                      >
                        {label} {delta ? `(+₹${delta})` : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {configItem.customizations && configItem.customizations.length > 0 && (
              <div className="mt-4">
                <p className={`mb-1.5 text-xs font-medium ${t.heading}`}>Add-ons</p>
                <div className="flex flex-wrap gap-2">
                  {configItem.customizations.map((c) => {
                    const active = selAddons.includes(c.label);
                    return (
                      <button
                        key={c.label}
                        onClick={() =>
                          setSelAddons((prev) =>
                            active ? prev.filter((x) => x !== c.label) : [...prev, c.label]
                          )
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs ${
                          active ? t.primaryBtn : t.secondaryBtn
                        }`}
                      >
                        {c.label} (+₹{c.price})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setConfigItem(null)} className={`rounded-lg px-4 py-2 text-xs ${t.secondaryBtn}`}>
                Cancel
              </button>
              <button onClick={confirmConfiguredItem} className={`rounded-lg px-4 py-2 text-xs ${t.primaryBtn}`}>
                Add to Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className={`w-full max-w-sm rounded-2xl p-6 ${t.card}`}>
            <div className="text-center">
              <h3 className={`font-serif text-lg font-bold ${t.heading}`}>NORD THINGS</h3>
              <p className={`text-[11px] ${t.muted}`}>Receipt • {receiptOrder.order_number}</p>
            </div>
            <div className={`my-4 space-y-1.5 border-y py-3 text-xs ${t.border}`}>
              <p>Guest: {receiptOrder.customer_name}</p>
              <p>Type: {receiptOrder.delivery_type.replace("_", " ")} ({receiptOrder.table_or_address})</p>
              <p>Payment: {receiptOrder.payment_method || "UPI"}</p>
            </div>
            <div className="space-y-1.5 text-xs">
              {receiptOrder.items.map((l, i) => (
                <div key={i} className="flex justify-between">
                  <span>{l.quantity}× {l.name}</span>
                  <span>₹{l.unitPrice * l.quantity}</span>
                </div>
              ))}
            </div>
            <div className={`mt-4 space-y-1 border-t pt-3 text-xs ${t.border}`}>
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{receiptOrder.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>GST (5%)</span>
                <span>₹{receiptOrder.tax}</span>
              </div>
              <div className={`flex justify-between text-sm font-bold ${t.heading}`}>
                <span>Total</span>
                <span>₹{receiptOrder.total}</span>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => window.print()} className={`flex-1 rounded-lg py-2 text-xs font-medium ${t.primaryBtn}`}>
                Print Receipt
              </button>
              <button onClick={() => setReceiptOrder(null)} className={`flex-1 rounded-lg py-2 text-xs ${t.secondaryBtn}`}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
