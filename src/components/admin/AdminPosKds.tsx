"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Flame,
  GitMerge,
  Minus,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Settings2,
  Trash2,
  Utensils,
} from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
import type {
  AdminOrder,
  PosOverviewData,
  RestaurantTable,
  TableSessionDetail,
} from "./AdminTypes";
import type { Category, MenuItem } from "@/types";

interface Props {
  mode: "pos" | "kds";
  theme: PanelTheme;
  categories: Category[];
  items: MenuItem[];
  orders: AdminOrder[];
  initialPosData: PosOverviewData;
  onOrderCreated: (order: AdminOrder) => void;
  onOrderUpdated: (order: AdminOrder) => void;
  onRefreshOrders?: () => void;
}

const STATUS_META: Record<
  string,
  { label: string; badgeClass: string; dotClass: string }
> = {
  available: {
    label: "Available",
    badgeClass: "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30",
    dotClass: "bg-emerald-500",
  },
  occupied: {
    label: "Occupied",
    badgeClass: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
    dotClass: "bg-blue-500",
  },
  preparing: {
    label: "Preparing",
    badgeClass: "bg-amber-500/15 text-amber-400 border border-amber-500/30",
    dotClass: "bg-amber-500",
  },
  ready: {
    label: "Ready",
    badgeClass: "bg-teal-500/15 text-teal-400 border border-teal-500/30",
    dotClass: "bg-teal-500",
  },
  bill_requested: {
    label: "Bill Requested",
    badgeClass: "bg-purple-500/15 text-purple-400 border border-purple-500/30",
    dotClass: "bg-purple-500",
  },
  payment_pending: {
    label: "Payment Pending",
    badgeClass: "bg-rose-500/15 text-rose-400 border border-rose-500/30",
    dotClass: "bg-rose-500",
  },
};

function formatDuration(iso?: string) {
  if (!iso) return "";
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (Number.isNaN(mins)) return "1m";
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export function AdminPosKds({
  mode,
  theme,
  categories,
  items,
  orders,
  initialPosData,
  onOrderUpdated,
  onRefreshOrders,
}: Props) {
  const t = getThemeTokens(theme);
  const [posData, setPosData] = useState<PosOverviewData>(initialPosData);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  // Table Grid Filters & Views
  const [tableSearch, setTableSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [posSubView, setPosSubView] = useState<"tables" | "online" | "history" | "settings">("tables");

  // Menu selection inside Table POS
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [dishSearch, setDishSearch] = useState("");
  const [configItem, setConfigItem] = useState<MenuItem | null>(null);
  const [selSize, setSelSize] = useState("");
  const [selVar, setSelVar] = useState("");
  const [selAddons, setSelAddons] = useState<string[]>([]);

  // Session Customer Info
  const [custName, setCustName] = useState("Walk-in Guest");
  const [custPhone, setCustPhone] = useState("");
  const [sessNotes, setSessNotes] = useState("");
  const [discountInput, setDiscountInput] = useState(0);

  // Billing & Payment Modal
  const [showBillModal, setShowBillModal] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("UPI");
  const [payRef, setPayRef] = useState("");
  const [receiptSession, setReceiptSession] = useState<TableSessionDetail | null>(null);

  // Transfer / Merge
  const [transferTargetId, setTransferTargetId] = useState("");
  const [mergeSourceId, setMergeSourceId] = useState("");
  const [mergeTargetId, setMergeTargetId] = useState("");

  // Table Management Settings Form
  const [newTblNum, setNewTblNum] = useState("");
  const [newTblName, setNewTblName] = useState("");
  const [newTblCap, setNewTblCap] = useState("4");
  const [visibleCount, setVisibleCount] = useState(() =>
    String(initialPosData.tables.filter((x) => x.is_active).length || 8)
  );
  const [editTblId, setEditTblId] = useState<string | null>(null);
  const [editTblNum, setEditTblNum] = useState("");
  const [editTblName, setEditTblName] = useState("");
  const [editTblCap, setEditTblCap] = useState("4");

  // KDS Filter
  const [kdsFilter, setKdsFilter] = useState<"active" | "new" | "preparing" | "ready">("active");

  const flash = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  };

  const refreshPos = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pos-tables");
      if (res.ok) {
        const data = (await res.json()) as PosOverviewData;
        setPosData(data);
      }
    } catch {
      // Ignore polling error
    }
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      refreshPos();
    }, 8000);
    return () => clearInterval(id);
  }, [refreshPos]);

  const posAction = async (payload: Record<string, unknown>, successText?: string) => {
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/pos-tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Action failed");
        return null;
      }
      setPosData(data as PosOverviewData);
      if (successText) flash(successText);
      return data as PosOverviewData;
    } catch {
      setErrorMsg("Network error");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const activeSessionByTable = useMemo(() => {
    const map = new Map<string, TableSessionDetail>();
    posData.activeSessions.forEach((s) => map.set(s.table_id, s));
    return map;
  }, [posData.activeSessions]);

  const selectedTable = useMemo(
    () => posData.tables.find((tb) => tb.id === selectedTableId) || null,
    [posData.tables, selectedTableId]
  );

  const selectedSession = useMemo(
    () => (selectedTableId ? activeSessionByTable.get(selectedTableId) || null : null),
    [activeSessionByTable, selectedTableId]
  );

  useEffect(() => {
    if (selectedSession) {
      setCustName(selectedSession.customer_name || "Walk-in Guest");
      setCustPhone(selectedSession.customer_phone || "");
      setSessNotes(selectedSession.notes || "");
      setDiscountInput(Number(selectedSession.bill?.discount || 0));
    } else {
      setCustName("Walk-in Guest");
      setCustPhone("");
      setSessNotes("");
      setDiscountInput(0);
    }
  }, [selectedTableId, selectedSession?.id]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (!it.is_available) return false;
      if (selectedCat !== "all" && it.category_id !== selectedCat) return false;
      if (dishSearch.trim()) {
        const q = dishSearch.toLowerCase();
        return (
          it.name.toLowerCase().includes(q) ||
          (it.category_name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, selectedCat, dishSearch]);

  const openOrAddDish = async (item: MenuItem) => {
    if (!selectedTableId) return;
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

    await posAction(
      {
        action: "add_item",
        tableId: selectedTableId,
        customer_name: custName,
        customer_phone: custPhone,
        item_id: item.id,
        name: item.name,
        unit_price: item.price,
        quantity: 1,
      },
      `Added ${item.name}`
    );
  };

  const confirmConfiguredDish = async () => {
    if (!configItem || !selectedTableId) return;
    const sizeDelta = configItem.sizes?.find((s) => s.label === selSize)?.priceDelta || 0;
    const varMatch = configItem.variations?.find(
      (v) => (typeof v === "string" ? v : v.label) === selVar
    );
    const varDelta = typeof varMatch === "string" ? 0 : varMatch?.priceDelta || 0;
    const addonDelta = selAddons.reduce((sum, label) => {
      const found = configItem.customizations?.find((c) => c.label === label);
      return sum + (found?.price || 0);
    }, 0);

    await posAction(
      {
        action: "add_item",
        tableId: selectedTableId,
        customer_name: custName,
        customer_phone: custPhone,
        item_id: configItem.id,
        name: configItem.name,
        unit_price: configItem.price + sizeDelta + varDelta + addonDelta,
        quantity: 1,
        size: selSize,
        variation: selVar,
        customizations: selAddons,
      },
      `Added ${configItem.name}`
    );
    setConfigItem(null);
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

  // ============================================================================
  // KDS VIEW (Table Rounds + Online/Takeaway Orders)
  // ============================================================================
  if (mode === "kds") {
    const tableLookup = new Map<string, RestaurantTable>();
    posData.tables.forEach((tb) => tableLookup.set(tb.id, tb));

    const kdsRounds = posData.activeSessions.flatMap((sess) => {
      const tbl = tableLookup.get(sess.table_id);
      return sess.rounds
        .filter((r) => r.sent_to_kitchen === 1)
        .map((r) => {
          const roundItems = sess.items.filter(
            (it) => it.round_id === r.id && it.kitchen_status !== "draft"
          );
          return {
            key: `${sess.id}-${r.id}`,
            tableNumber: tbl?.table_number || "Table",
            roundNumber: r.round_number,
            source: r.source,
            createdAt: r.created_at,
            customerName: sess.customer_name,
            items: roundItems,
          };
        })
        .filter((r) => {
          if (r.items.length === 0) return false;
          if (kdsFilter === "active") {
            return r.items.some((i) => i.kitchen_status !== "served");
          }
          return r.items.some((i) => i.kitchen_status === kdsFilter);
        });
    });

    const onlineKdsOrders = orders.filter(
      (o) =>
        String(o.channel) !== "pos" &&
        ["pending", "preparing", "ready"].includes(o.status)
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "active", label: "Active Kitchen Queue" },
                { id: "new", label: "New Items" },
                { id: "preparing", label: "Preparing" },
                { id: "ready", label: "Ready to Serve" },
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
          <button
            onClick={refreshPos}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs ${t.secondaryBtn}`}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Sync KDS
          </button>
        </div>

        {/* Table Rounds Kitchen Queue */}
        <div>
          <h2 className={`mb-3 text-sm font-semibold ${t.heading}`}>
            Table Kitchen Rounds ({kdsRounds.length})
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {kdsRounds.map((rnd) => (
              <div key={rnd.key} className={`rounded-xl p-4 ${t.card}`}>
                <div className="flex items-center justify-between border-b pb-3 border-white/10">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold ${t.heading}`}>
                        {rnd.tableNumber} • Round {rnd.roundNumber}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${t.badgeGold}`}>
                        {rnd.source}
                      </span>
                    </div>
                    <p className={`text-[11px] ${t.muted}`}>{rnd.customerName}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-xs ${t.muted}`}>
                    <Clock className="h-3.5 w-3.5" /> {formatDuration(rnd.createdAt)}
                  </span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {rnd.items.map((it) => (
                    <div
                      key={it.id}
                      className={`flex items-center justify-between gap-2 rounded-lg p-2.5 text-xs ${t.cardSubtle}`}
                    >
                      <div className="min-w-0">
                        <p className={`font-semibold ${t.heading}`}>
                          {it.quantity}× {it.name}
                        </p>
                        {(it.size || it.variation || it.customizations.length > 0) && (
                          <p className={`text-[10px] ${t.muted}`}>
                            {[it.size, it.variation, ...it.customizations].filter(Boolean).join(" • ")}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {it.kitchen_status === "new" && (
                          <button
                            onClick={() =>
                              posAction({
                                action: "update_kitchen_item",
                                orderItemId: it.id,
                                kitchen_status: "preparing",
                              })
                            }
                            className={`rounded px-2.5 py-1 text-[10px] font-semibold ${t.primaryBtn}`}
                          >
                            Start
                          </button>
                        )}
                        {it.kitchen_status === "preparing" && (
                          <button
                            onClick={() =>
                              posAction({
                                action: "update_kitchen_item",
                                orderItemId: it.id,
                                kitchen_status: "ready",
                              })
                            }
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-semibold text-white"
                          >
                            Ready
                          </button>
                        )}
                        {it.kitchen_status === "ready" && (
                          <button
                            onClick={() =>
                              posAction({
                                action: "update_kitchen_item",
                                orderItemId: it.id,
                                kitchen_status: "served",
                              })
                            }
                            className={`rounded px-2.5 py-1 text-[10px] font-semibold ${t.secondaryBtn}`}
                          >
                            Serve
                          </button>
                        )}
                        {it.kitchen_status === "served" && (
                          <span className="text-[10px] font-semibold uppercase text-emerald-500">
                            Served
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {kdsRounds.length === 0 && (
              <div className={`col-span-full rounded-xl p-8 text-center text-xs ${t.card} ${t.muted}`}>
                No active table rounds in the kitchen queue.
              </div>
            )}
          </div>
        </div>

        {/* Online / Takeaway Orders Queue */}
        {onlineKdsOrders.length > 0 && (
          <div>
            <h2 className={`mb-3 text-sm font-semibold ${t.heading}`}>
              Online & Takeaway Orders ({onlineKdsOrders.length})
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {onlineKdsOrders.map((o) => (
                <div key={o.id} className={`flex flex-col justify-between rounded-xl p-4 ${t.card}`}>
                  <div>
                    <div className="flex justify-between">
                      <span className={`text-sm font-bold ${t.heading}`}>{o.order_number}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${t.badgeGold}`}>
                        {o.status}
                      </span>
                    </div>
                    <p className={`text-xs ${t.muted}`}>
                      {o.customer_name} • {o.delivery_type.replace("_", " ")}
                    </p>
                    <div className={`my-3 space-y-1 border-y py-2 text-xs ${t.border}`}>
                      {o.items.map((l, idx) => (
                        <div key={idx}>
                          {l.quantity}× {l.name}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {o.status === "pending" && (
                      <button
                        onClick={() => updateOrderStatus(o.id, "preparing")}
                        className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs ${t.primaryBtn}`}
                      >
                        <Flame className="h-3.5 w-3.5" /> Prepare
                      </button>
                    )}
                    {o.status === "preparing" && (
                      <button
                        onClick={() => updateOrderStatus(o.id, "ready")}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-2 text-xs text-white"
                      >
                        <ChefHat className="h-3.5 w-3.5" /> Ready
                      </button>
                    )}
                    {o.status === "ready" && (
                      <button
                        onClick={() => updateOrderStatus(o.id, "completed")}
                        className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs ${t.secondaryBtn}`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // INDIVIDUAL TABLE POS SCREEN
  // ============================================================================
  if (selectedTable) {
    const draftItems = (selectedSession?.items || []).filter(
      (it) => it.kitchen_status === "draft"
    );
    const submittedRounds = (selectedSession?.rounds || []).filter(
      (r) => r.sent_to_kitchen === 1
    );
    const subtotal = selectedSession?.subtotal || 0;
    const discountedSub = Math.max(0, subtotal - discountInput);
    const tax = Math.round(discountedSub * (posData.gstPercent / 100));
    const total = discountedSub + tax;
    const bill = selectedSession?.bill;
    const balanceDue = bill ? Math.max(0, bill.total - bill.paid_amount) : total;
    const statusKey = selectedSession?.status || "available";
    const meta = STATUS_META[statusKey] || STATUS_META.available;

    const availableTargets = posData.tables.filter(
      (tb) => tb.is_active && tb.id !== selectedTable.id && !activeSessionByTable.has(tb.id)
    );

    return (
      <div className="space-y-4">
        {/* Top Table Header Bar */}
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 ${t.card}`}>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedTableId(null)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${t.secondaryBtn}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> All Tables
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-base font-bold ${t.heading}`}>
                  {selectedTable.table_number} — {selectedTable.name}
                </h2>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}>
                  {meta.label}
                </span>
              </div>
              <p className={`text-xs ${t.muted}`}>
                Capacity: {selectedTable.capacity} guests
                {selectedSession ? ` • Started ${formatDuration(selectedSession.opened_at)} ago` : " • Ready for new order"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedSession && availableTargets.length > 0 && (
              <div className="flex items-center gap-1.5">
                <select
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(e.target.value)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs ${t.input}`}
                >
                  <option value="">Transfer to...</option>
                  {availableTargets.map((tb) => (
                    <option key={tb.id} value={tb.id}>
                      {tb.table_number}
                    </option>
                  ))}
                </select>
                {transferTargetId && (
                  <button
                    onClick={async () => {
                      const ok = await posAction(
                        {
                          action: "transfer_table",
                          sessionId: selectedSession.id,
                          targetTableId: transferTargetId,
                        },
                        "Table transferred"
                      );
                      if (ok) {
                        setSelectedTableId(transferTargetId);
                        setTransferTargetId("");
                      }
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs ${t.secondaryBtn}`}
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" /> Move
                  </button>
                )}
              </div>
            )}
            <button
              onClick={refreshPos}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs ${t.secondaryBtn}`}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Sync
            </button>
          </div>
        </div>

        {(errorMsg || toastMsg) && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
              errorMsg
                ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
            }`}
          >
            {errorMsg || toastMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* LEFT: Food Menu */}
          <div className="space-y-4 xl:col-span-2">
            <div className={`flex flex-wrap items-center gap-3 rounded-xl p-4 ${t.card}`}>
              <div className="relative flex-1 min-w-[200px]">
                <Search className={`absolute left-3 top-2.5 h-4 w-4 ${t.muted}`} />
                <input
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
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
                {categories
                  .filter((c) => c.is_active)
                  .map((c) => (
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
                  disabled={busy}
                  onClick={() => openOrAddDish(item)}
                  className={`flex flex-col justify-between rounded-xl p-3.5 text-left transition-transform hover:-translate-y-0.5 ${t.card}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className={`text-xs font-semibold ${t.heading}`}>{item.name}</span>
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          item.is_veg ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      />
                    </div>
                    <p className={`mt-1 line-clamp-2 text-[11px] ${t.muted}`}>{item.description}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className={`text-sm font-bold ${t.accentText}`}>₹{item.price}</span>
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${t.cardSubtle}`}>
                      + Add to {selectedTable.table_number}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT: Table Order Ticket & Rounds */}
          <div className={`flex flex-col justify-between space-y-4 rounded-xl p-5 ${t.card}`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-bold ${t.heading}`}>
                  {selectedTable.table_number} — Persistent Ticket
                </h3>
                {selectedSession && (
                  <span className={`text-[11px] ${t.muted}`}>
                    {selectedSession.itemCount} item(s)
                  </span>
                )}
              </div>

              {/* Guest Info */}
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  onBlur={() => {
                    if (selectedSession) {
                      posAction({
                        action: "update_session",
                        sessionId: selectedSession.id,
                        customer_name: custName,
                      });
                    }
                  }}
                  placeholder="Customer Name"
                  className={`rounded-lg px-2.5 py-2 text-xs ${t.input}`}
                />
                <input
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  onBlur={() => {
                    if (selectedSession) {
                      posAction({
                        action: "update_session",
                        sessionId: selectedSession.id,
                        customer_phone: custPhone,
                      });
                    }
                  }}
                  placeholder="Phone (optional)"
                  className={`rounded-lg px-2.5 py-2 text-xs ${t.input}`}
                />
              </div>
              <input
                value={sessNotes}
                onChange={(e) => setSessNotes(e.target.value)}
                onBlur={() => {
                  if (selectedSession) {
                    posAction({
                      action: "update_session",
                      sessionId: selectedSession.id,
                      notes: sessNotes,
                    });
                  }
                }}
                placeholder="Table / kitchen notes..."
                className={`w-full rounded-lg px-2.5 py-2 text-xs ${t.input}`}
              />

              {/* Draft Items (Not Yet Sent to Kitchen) */}
              <div className={`rounded-lg p-3 ${t.cardSubtle}`}>
                <div className="mb-2 flex items-center justify-between">
                  <span className={`text-[11px] font-semibold uppercase tracking-wider ${t.accentText}`}>
                    New Round (Unsent Draft)
                  </span>
                  {draftItems.length > 0 && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        selectedSession &&
                        posAction(
                          { action: "send_to_kitchen", sessionId: selectedSession.id },
                          "New items sent to kitchen"
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${t.primaryBtn}`}
                    >
                      <ChefHat className="h-3 w-3" /> Send to Kitchen
                    </button>
                  )}
                </div>

                {draftItems.length === 0 ? (
                  <p className={`py-2 text-xs ${t.muted}`}>
                    Add dishes from the left to start a new round.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draftItems.map((it) => (
                      <div key={it.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <p className={`truncate font-medium ${t.heading}`}>{it.name}</p>
                          {(it.size || it.variation) && (
                            <p className={`truncate text-[10px] ${t.muted}`}>
                              {[it.size, it.variation].filter(Boolean).join(" • ")}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() =>
                              posAction({
                                action: "update_item",
                                orderItemId: it.id,
                                quantity: it.quantity - 1,
                              })
                            }
                            className={`rounded p-1 ${t.secondaryBtn}`}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center font-semibold">{it.quantity}</span>
                          <button
                            onClick={() =>
                              posAction({
                                action: "update_item",
                                orderItemId: it.id,
                                quantity: it.quantity + 1,
                              })
                            }
                            className={`rounded p-1 ${t.secondaryBtn}`}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <span className={`w-14 text-right font-semibold ${t.heading}`}>
                            ₹{it.unit_price * it.quantity}
                          </span>
                          <button
                            onClick={() =>
                              posAction({
                                action: "update_item",
                                orderItemId: it.id,
                                quantity: 0,
                              })
                            }
                            className="p-1 text-rose-500"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submitted Order Rounds History */}
              {submittedRounds.length > 0 && (
                <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                  <p className={`text-[11px] font-semibold uppercase tracking-wider ${t.muted}`}>
                    Submitted Rounds ({submittedRounds.length})
                  </p>
                  {submittedRounds.map((rnd) => {
                    const rItems = (selectedSession?.items || []).filter(
                      (i) => i.round_id === rnd.id
                    );
                    return (
                      <div key={rnd.id} className={`rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className={`font-semibold ${t.heading}`}>
                            Round {rnd.round_number} ({rnd.source.toUpperCase()})
                          </span>
                          <span className={`text-[10px] ${t.muted}`}>
                            {new Date(rnd.created_at).toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <div className="space-y-1">
                          {rItems.map((it) => (
                            <div key={it.id} className="flex items-center justify-between gap-2">
                              <span className="truncate">
                                {it.quantity}× {it.name}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${t.badgeGold}`}>
                                  {it.kitchen_status}
                                </span>
                                <span className="font-semibold">₹{it.unit_price * it.quantity}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Totals & Billing Actions */}
            <div className={`space-y-3 border-t pt-4 ${t.border}`}>
              <div className="flex items-center justify-between text-xs">
                <span className={t.muted}>Discount (₹)</span>
                <input
                  type="number"
                  min={0}
                  value={discountInput}
                  onChange={(e) => setDiscountInput(Number(e.target.value) || 0)}
                  className={`w-24 rounded-lg px-2 py-1 text-right text-xs ${t.input}`}
                />
              </div>
              <div className={`space-y-1 rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                <div className="flex justify-between">
                  <span className={t.muted}>Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span className={t.muted}>GST ({posData.gstPercent}%)</span>
                  <span>₹{tax}</span>
                </div>
                <div className={`flex justify-between border-t pt-1.5 text-sm font-bold ${t.border} ${t.heading}`}>
                  <span>Total Amount</span>
                  <span>₹{total}</span>
                </div>
                {bill && (
                  <div className="flex justify-between pt-1 text-[11px] font-semibold text-amber-400">
                    <span>Paid: ₹{bill.paid_amount}</span>
                    <span>Balance Due: ₹{balanceDue}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!selectedSession || selectedSession.items.length === 0 || busy}
                  onClick={async () => {
                    if (!selectedSession) return;
                    const updated = await posAction(
                      {
                        action: "request_bill",
                        sessionId: selectedSession.id,
                        discount: discountInput,
                      },
                      "Consolidated table bill generated"
                    );
                    if (updated) {
                      const refreshedSess = updated.activeSessions.find(
                        (s) => s.id === selectedSession.id
                      );
                      setPayAmount(
                        String(
                          refreshedSess?.bill
                            ? Math.max(0, refreshedSess.bill.total - refreshedSess.bill.paid_amount)
                            : total
                        )
                      );
                      setShowBillModal(true);
                    }
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold disabled:opacity-50 ${t.primaryBtn}`}
                >
                  <Receipt className="h-3.5 w-3.5" />
                  {bill ? "Open Bill & Pay" : "Request / Generate Bill"}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTableId(null)}
                  className={`rounded-lg py-2.5 text-xs font-medium ${t.secondaryBtn}`}
                >
                  Save & Switch Table
                </button>
              </div>
            </div>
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
                <button onClick={confirmConfiguredDish} className={`rounded-lg px-4 py-2 text-xs ${t.primaryBtn}`}>
                  Add to {selectedTable.table_number}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Consolidated Bill & Partial/Full Payment Modal */}
        {showBillModal && selectedSession && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
            <div className={`max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 ${t.card}`}>
              <div className="flex items-center justify-between border-b pb-3 border-white/10">
                <div>
                  <h3 className={`text-base font-bold ${t.heading}`}>
                    {selectedTable.table_number} — Consolidated Bill
                  </h3>
                  <p className={`text-xs ${t.muted}`}>
                    {selectedSession.bill?.bill_number} • {selectedSession.customer_name}
                  </p>
                </div>
                <button onClick={() => window.print()} className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs ${t.secondaryBtn}`}>
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
              </div>

              <div className="my-4 max-h-44 space-y-1.5 overflow-y-auto text-xs">
                {selectedSession.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>
                      {it.quantity}× {it.name} (R{it.round_number})
                    </span>
                    <span className="font-semibold">₹{it.unit_price * it.quantity}</span>
                  </div>
                ))}
              </div>

              <div className={`space-y-1 rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                <div className="flex justify-between">
                  <span className={t.muted}>Subtotal</span>
                  <span>₹{selectedSession.bill?.subtotal ?? subtotal}</span>
                </div>
                {(selectedSession.bill?.discount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-500">
                    <span>Discount</span>
                    <span>-₹{selectedSession.bill?.discount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className={t.muted}>GST ({posData.gstPercent}%)</span>
                  <span>₹{selectedSession.bill?.tax ?? tax}</span>
                </div>
                <div className={`flex justify-between border-t pt-1.5 text-sm font-bold ${t.border} ${t.heading}`}>
                  <span>Total Bill</span>
                  <span>₹{selectedSession.bill?.total ?? total}</span>
                </div>
                <div className="flex justify-between text-xs font-semibold text-amber-400">
                  <span>Paid So Far: ₹{selectedSession.bill?.paid_amount || 0}</span>
                  <span>Balance Due: ₹{balanceDue}</span>
                </div>
              </div>

              {selectedSession.payments.length > 0 && (
                <div className="mt-4">
                  <p className={`mb-1.5 text-[11px] font-semibold uppercase ${t.muted}`}>
                    Recorded Payments
                  </p>
                  <div className="space-y-1">
                    {selectedSession.payments.map((p) => (
                      <div key={p.id} className={`flex justify-between rounded px-2.5 py-1.5 text-xs ${t.cardSubtle}`}>
                        <span>
                          {p.method} {p.reference ? `(${p.reference})` : ""}
                        </span>
                        <span className="font-semibold text-emerald-500">₹{p.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-3 border-t pt-4 border-white/10">
                <p className={`text-xs font-semibold ${t.heading}`}>
                  Record Payment (Full or Partial)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={1}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="Amount ₹"
                    className={`rounded-lg px-2.5 py-2 text-xs ${t.input}`}
                  />
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    className={`rounded-lg px-2.5 py-2 text-xs ${t.input}`}
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Razorpay">Razorpay (Test)</option>
                    <option value="Other">Other</option>
                  </select>
                  <input
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="Ref / Txn ID"
                    className={`rounded-lg px-2.5 py-2 text-xs ${t.input}`}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      const amt = Number(payAmount || 0);
                      try {
                        setBusy(true);
                        setErrorMsg("");
                        const verified = await openRazorpayCheckout({
                          amountInRupees: amt,
                          receipt: selectedSession.bill?.bill_number || selectedSession.id,
                          description: `${selectedTable.table_number} Bill Settlement`,
                          customerName: selectedSession.customer_name,
                          customerPhone: selectedSession.customer_phone,
                        });
                        const updated = await posAction(
                          {
                            action: "record_payment",
                            sessionId: selectedSession.id,
                            amount: amt,
                            method: "Razorpay",
                            reference: verified.payment_id,
                          },
                          `Razorpay payment verified (${verified.payment_id})`
                        );
                        if (updated) {
                          const stillActive = updated.activeSessions.find(
                            (s) => s.id === selectedSession.id
                          );
                          if (!stillActive) {
                            setShowBillModal(false);
                            setSelectedTableId(null);
                            onRefreshOrders?.();
                          } else if (stillActive.bill) {
                            setPayAmount(
                              String(Math.max(0, stillActive.bill.total - stillActive.bill.paid_amount))
                            );
                          }
                        }
                      } catch (err) {
                        setErrorMsg(err instanceof Error ? err.message : "Razorpay payment failed");
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0C2444] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#143766] disabled:opacity-50"
                  >
                    <CreditCard className="h-3.5 w-3.5" /> Pay via Razorpay
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      const amt = Number(payAmount || 0);
                      const updated = await posAction(
                        {
                          action: "record_payment",
                          sessionId: selectedSession.id,
                          amount: amt,
                          method: payMethod,
                          reference: payRef,
                        },
                        "Payment recorded"
                      );
                      if (updated) {
                        setPayRef("");
                        const stillActive = updated.activeSessions.find(
                          (s) => s.id === selectedSession.id
                        );
                        if (!stillActive) {
                          setShowBillModal(false);
                          setSelectedTableId(null);
                          onRefreshOrders?.();
                        } else if (stillActive.bill) {
                          setPayAmount(
                            String(Math.max(0, stillActive.bill.total - stillActive.bill.paid_amount))
                          );
                        }
                      }
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold ${t.primaryBtn}`}
                  >
                    <CreditCard className="h-3.5 w-3.5" /> Confirm Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBillModal(false)}
                    className={`rounded-lg px-4 py-2.5 text-xs ${t.secondaryBtn}`}
                  >
                    Keep Open
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // POS MAIN SCREEN – TABLE SELECTION GRID + HISTORY + TABLE SETTINGS
  // ============================================================================
  const tableCards = posData.tables
    .filter((tb) => tb.is_active === 1)
    .map((tb) => {
      const sess = activeSessionByTable.get(tb.id) || null;
      const status = sess?.status || "available";
      return { table: tb, session: sess, status };
    })
    .filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (tableSearch.trim()) {
        const q = tableSearch.toLowerCase();
        return (
          c.table.table_number.toLowerCase().includes(q) ||
          c.table.name.toLowerCase().includes(q) ||
          (c.session?.customer_name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });

  const activeTablesList = posData.activeSessions.map((s) => {
    const tbl = posData.tables.find((tb) => tb.id === s.table_id);
    return { session: s, label: tbl ? `${tbl.table_number} (${s.itemCount} items)` : s.id };
  });

  const createTable = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTblNum.trim()) return;
    const ok = await posAction(
      {
        action: "manage_table",
        mode: "create",
        table_number: newTblNum,
        name: newTblName || newTblNum,
        capacity: Number(newTblCap || 4),
      },
      "Table added"
    );
    if (ok) {
      setNewTblNum("");
      setNewTblName("");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Sub-views + Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setPosSubView("tables")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium ${
              posSubView === "tables" ? t.primaryBtn : t.secondaryBtn
            }`}
          >
            <Utensils className="h-3.5 w-3.5" /> Floor Tables ({posData.tables.filter((x) => x.is_active).length})
          </button>
          <button
            onClick={() => {
              setPosSubView("online");
              onRefreshOrders?.();
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium ${
              posSubView === "online" ? t.primaryBtn : t.secondaryBtn
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" /> Online &amp; QR Orders ({orders.filter((o) => String(o.channel) !== "pos").length})
          </button>
          <button
            onClick={() => setPosSubView("history")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium ${
              posSubView === "history" ? t.primaryBtn : t.secondaryBtn
            }`}
          >
            <Receipt className="h-3.5 w-3.5" /> Settled Bills ({posData.completedSessions.length})
          </button>
          <button
            onClick={() => setPosSubView("settings")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium ${
              posSubView === "settings" ? t.primaryBtn : t.secondaryBtn
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" /> Table Settings
          </button>
        </div>

        <button
          onClick={refreshPos}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs ${t.secondaryBtn}`}
        >
          <RefreshCw className="h-3.5 w-3.5" /> Live Sync
        </button>
      </div>

      {(errorMsg || toastMsg) && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
            errorMsg
              ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
              : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
          }`}
        >
          {errorMsg || toastMsg}
        </div>
      )}

      {posSubView === "tables" && (
        <>
          {/* Search & Status Filters */}
          <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 ${t.card}`}>
            <div className="relative flex-1 min-w-[200px]">
              <Search className={`absolute left-3 top-2.5 h-4 w-4 ${t.muted}`} />
              <input
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Search table number, name, or guest..."
                className={`w-full rounded-lg py-2 pl-9 pr-3 text-xs ${t.input}`}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "available", "occupied", "preparing", "ready", "bill_requested", "payment_pending"] as const).map(
                (st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                      statusFilter === st ? t.primaryBtn : t.secondaryBtn
                    }`}
                  >
                    {st === "all" ? "All Tables" : STATUS_META[st]?.label || st}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Responsive Table Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {tableCards.map(({ table, session, status }) => {
              const meta = STATUS_META[status] || STATUS_META.available;
              return (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => setSelectedTableId(table.id)}
                  className={`flex flex-col justify-between rounded-xl p-5 text-left transition-all hover:-translate-y-0.5 ${t.card}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                        <span className={`text-base font-bold ${t.heading}`}>
                          {table.table_number}
                        </span>
                      </div>
                      <p className={`mt-0.5 text-xs ${t.muted}`}>
                        {table.name} • {table.capacity} seats
                      </p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                  </div>

                  <div className={`my-4 grid grid-cols-2 gap-2 rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                    <div>
                      <p className={`text-[10px] uppercase ${t.muted}`}>Items</p>
                      <p className={`mt-0.5 text-sm font-bold ${t.heading}`}>
                        {session ? session.itemCount : 0}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-[10px] uppercase ${t.muted}`}>Amount</p>
                      <p className={`mt-0.5 text-sm font-bold ${t.accentText}`}>
                        ₹{session ? session.total.toLocaleString("en-IN") : 0}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className={t.muted}>
                      {session ? session.customer_name : "Tap to start order"}
                    </span>
                    <div className="flex items-center gap-2">
                      {session?.bill?.status === "paid" && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-500">
                          Paid
                        </span>
                      )}
                      {session && (
                        <span className={`inline-flex items-center gap-1 font-medium ${t.muted}`}>
                          <Clock className="h-3 w-3" /> {formatDuration(session.opened_at)}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {posSubView === "online" && (
        <div className={`rounded-xl overflow-hidden ${t.card}`}>
          <div className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4 ${t.border}`}>
            <div>
              <h3 className={`text-sm font-semibold ${t.heading}`}>
                Website &amp; QR Menu Orders (Auto-Synced to Table POS)
              </h3>
              <p className={`text-xs ${t.muted}`}>
                Track payment status (Online Razorpay vs Pay at Counter) and manage incoming orders.
              </p>
            </div>
            <button
              onClick={() => {
                refreshPos();
                onRefreshOrders?.();
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs ${t.secondaryBtn}`}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Orders
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Guest &amp; Table / Mode</th>
                  <th className="px-4 py-3">Selected Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment Status</th>
                  <th className="px-4 py-3">Order Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders
                  .filter((o) => String(o.channel) !== "pos")
                  .map((o) => {
                    const isPaid = o.payment_status === "paid";
                    const matchingTable = posData.tables.find(
                      (tb) =>
                        o.delivery_type === "dine_in" &&
                        o.table_or_address &&
                        (tb.table_number.toLowerCase() === o.table_or_address.trim().toLowerCase() ||
                          tb.table_number.replace(/\D/g, "") ===
                            o.table_or_address.replace(/\D/g, ""))
                    );
                    return (
                      <tr key={o.id} className={t.tableRow}>
                        <td className="px-4 py-3">
                          <p className={`font-semibold ${t.heading}`}>{o.order_number}</p>
                          <p className={`text-[10px] uppercase ${t.muted}`}>{o.channel}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className={`font-medium ${t.heading}`}>{o.customer_name}</p>
                          <p className={`text-[11px] ${t.muted}`}>
                            {o.delivery_type.replace("_", " ")} • {o.table_or_address || "Counter"}
                          </p>
                        </td>
                        <td className="px-4 py-3 max-w-[220px]">
                          <p className="truncate">
                            {o.items.map((it) => `${it.quantity}× ${it.name}`).join(", ")}
                          </p>
                        </td>
                        <td className={`px-4 py-3 font-semibold ${t.heading}`}>₹{o.total}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              isPaid
                                ? "bg-emerald-500/15 text-emerald-500"
                                : "bg-amber-500/15 text-amber-500"
                            }`}
                          >
                            {isPaid
                              ? `Paid (${o.payment_method || "Razorpay"})`
                              : `Unpaid (${o.payment_method || "Pay at Counter"})`}
                          </span>
                        </td>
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
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {!isPaid && (
                              <>
                                <button
                                  onClick={async () => {
                                    const res = await fetch("/api/orders", {
                                      method: "PATCH",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        id: o.id,
                                        payment_status: "paid",
                                        payment_method: "Pay at Counter",
                                      }),
                                    });
                                    const d = await res.json();
                                    if (res.ok && d.order) onOrderUpdated(d.order);
                                  }}
                                  className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-medium text-white"
                                >
                                  Mark Paid
                                </button>
                                <button
                                  onClick={async () => {
                                    try {
                                      setErrorMsg("");
                                      const verified = await openRazorpayCheckout({
                                        amountInRupees: o.total,
                                        receipt: o.order_number,
                                        description: `Order ${o.order_number}`,
                                        customerName: o.customer_name,
                                        customerPhone: o.customer_phone,
                                      });
                                      const res = await fetch("/api/orders", {
                                        method: "PATCH",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({
                                          id: o.id,
                                          payment_status: "paid",
                                          payment_method: "Razorpay",
                                          razorpay_payment_id: verified.payment_id,
                                        }),
                                      });
                                      const d = await res.json();
                                      if (res.ok && d.order) onOrderUpdated(d.order);
                                    } catch (err) {
                                      setErrorMsg(
                                        err instanceof Error ? err.message : "Payment failed"
                                      );
                                    }
                                  }}
                                  className="rounded bg-[#0C2444] px-2 py-1 text-[10px] font-medium text-white"
                                >
                                  Razorpay
                                </button>
                              </>
                            )}
                            {matchingTable && (
                              <button
                                onClick={() => setSelectedTableId(matchingTable.id)}
                                className={`rounded px-2 py-1 text-[10px] font-medium ${t.secondaryBtn}`}
                              >
                                Open {matchingTable.table_number}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                {orders.filter((o) => String(o.channel) !== "pos").length === 0 && (
                  <tr>
                    <td colSpan={7} className={`px-4 py-8 text-center ${t.muted}`}>
                      No online or QR orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {posSubView === "history" && (
        <div className={`rounded-xl overflow-hidden ${t.card}`}>
          <div className={`border-b px-5 py-4 ${t.border}`}>
            <h3 className={`text-sm font-semibold ${t.heading}`}>Completed Table Billing History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Bill #</th>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total Paid</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {posData.completedSessions.map((s) => (
                  <tr key={s.id} className={t.tableRow}>
                    <td className={`px-4 py-3 font-semibold ${t.heading}`}>
                      {s.bill?.bill_number || s.id}
                    </td>
                    <td className="px-4 py-3">{s.bill?.table_number || s.table_id}</td>
                    <td className="px-4 py-3">{s.customer_name}</td>
                    <td className="px-4 py-3">{s.itemCount} item(s)</td>
                    <td className="px-4 py-3 font-semibold text-emerald-500">
                      ₹{s.bill?.total || s.total}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setReceiptSession(s)}
                        className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] ${t.secondaryBtn}`}
                      >
                        <Printer className="h-3 w-3" /> View Receipt
                      </button>
                    </td>
                  </tr>
                ))}
                {posData.completedSessions.length === 0 && (
                  <tr>
                    <td colSpan={6} className={`px-4 py-8 text-center ${t.muted}`}>
                      No settled table bills yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {posSubView === "settings" && (
        <div className="space-y-6">
          {/* Quick Floor Table Count */}
          <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-5 ${t.card}`}>
            <div>
              <h3 className={`text-sm font-semibold ${t.heading}`}>
                Number of Tables Shown on POS Floor
              </h3>
              <p className={`text-xs ${t.muted}`}>
                Configure how many active tables appear on the floor grid (e.g. 5, 6, 8, or custom).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[5, 6, 8, 10, 12].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setVisibleCount(String(n));
                    posAction(
                      { action: "manage_table", mode: "set_visible_count", count: n },
                      `POS floor set to ${n} tables`
                    );
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    posData.tables.filter((x) => x.is_active).length === n
                      ? t.primaryBtn
                      : t.secondaryBtn
                  }`}
                >
                  {n} Tables
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={30}
                value={visibleCount}
                onChange={(e) => setVisibleCount(e.target.value)}
                className={`w-16 rounded-lg px-2.5 py-1.5 text-xs text-center ${t.input}`}
              />
              <button
                type="button"
                onClick={() =>
                  posAction(
                    {
                      action: "manage_table",
                      mode: "set_visible_count",
                      count: Number(visibleCount || 8),
                    },
                    `POS floor set to ${visibleCount} tables`
                  )
                }
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${t.primaryBtn}`}
              >
                Apply
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form onSubmit={createTable} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
              <h3 className={`text-sm font-semibold ${t.heading}`}>Add Restaurant Table</h3>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={newTblNum}
                  onChange={(e) => setNewTblNum(e.target.value)}
                  placeholder="Table 09 *"
                  required
                  className={`rounded-lg px-3 py-2 text-xs ${t.input}`}
                />
                <input
                  value={newTblName}
                  onChange={(e) => setNewTblName(e.target.value)}
                  placeholder="Label / Area"
                  className={`rounded-lg px-3 py-2 text-xs ${t.input}`}
                />
                <input
                  type="number"
                  min={1}
                  value={newTblCap}
                  onChange={(e) => setNewTblCap(e.target.value)}
                  placeholder="Seats"
                  className={`rounded-lg px-3 py-2 text-xs ${t.input}`}
                />
              </div>
              <button type="submit" className={`w-full rounded-lg py-2.5 text-xs font-medium ${t.primaryBtn}`}>
                + Add Table
              </button>
            </form>

            <div className={`space-y-3 rounded-xl p-5 ${t.card}`}>
              <h3 className={`flex items-center gap-2 text-sm font-semibold ${t.heading}`}>
                <GitMerge className="h-4 w-4" /> Merge Active Tables
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={mergeSourceId}
                  onChange={(e) => setMergeSourceId(e.target.value)}
                  className={`rounded-lg px-3 py-2 text-xs ${t.input}`}
                >
                  <option value="">From Active Table...</option>
                  {activeTablesList.map((a) => (
                    <option key={a.session.id} value={a.session.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
                <select
                  value={mergeTargetId}
                  onChange={(e) => setMergeTargetId(e.target.value)}
                  className={`rounded-lg px-3 py-2 text-xs ${t.input}`}
                >
                  <option value="">Into Target Table...</option>
                  {activeTablesList.map((a) => (
                    <option key={a.session.id} value={a.session.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={!mergeSourceId || !mergeTargetId || mergeSourceId === mergeTargetId}
                onClick={async () => {
                  await posAction(
                    {
                      action: "merge_tables",
                      sourceSessionId: mergeSourceId,
                      targetSessionId: mergeTargetId,
                    },
                    "Tables merged successfully"
                  );
                  setMergeSourceId("");
                  setMergeTargetId("");
                }}
                className={`w-full rounded-lg py-2.5 text-xs font-medium disabled:opacity-50 ${t.secondaryBtn}`}
              >
                Merge Orders Into Target Table
              </button>
            </div>
          </div>

          <div className={`rounded-xl overflow-hidden ${t.card}`}>
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Occupancy</th>
                  <th className="px-4 py-3">Active</th>
                  <th className="px-4 py-3 text-right">Edit / Delete</th>
                </tr>
              </thead>
              <tbody>
                {posData.tables.map((tb) => {
                  const hasSess = activeSessionByTable.has(tb.id);
                  const isEditing = editTblId === tb.id;
                  return (
                    <tr key={tb.id} className={t.tableRow}>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <div className="flex flex-col gap-1.5 sm:flex-row">
                            <input
                              value={editTblNum}
                              onChange={(e) => setEditTblNum(e.target.value)}
                              placeholder="Table 01"
                              className={`w-28 rounded px-2 py-1 text-xs ${t.input}`}
                            />
                            <input
                              value={editTblName}
                              onChange={(e) => setEditTblName(e.target.value)}
                              placeholder="Family Seats"
                              className={`w-36 rounded px-2 py-1 text-xs ${t.input}`}
                            />
                          </div>
                        ) : (
                          <>
                            <p className={`font-semibold ${t.heading}`}>{tb.table_number}</p>
                            <p className={`text-[11px] ${t.muted}`}>{tb.name}</p>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <input
                            type="number"
                            min={1}
                            value={editTblCap}
                            onChange={(e) => setEditTblCap(e.target.value)}
                            className={`w-16 rounded px-2 py-1 text-xs ${t.input}`}
                          />
                        ) : (
                          `${tb.capacity} seats`
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {hasSess ? (
                          <span className="text-amber-400 font-semibold">Occupied</span>
                        ) : (
                          <span className="text-emerald-500">Empty</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() =>
                            posAction({
                              action: "manage_table",
                              mode: "update",
                              tableId: tb.id,
                              table_number: tb.table_number,
                              name: tb.name,
                              capacity: tb.capacity,
                              is_active: !tb.is_active,
                            })
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            tb.is_active ? "bg-emerald-500/15 text-emerald-500" : "bg-slate-500/15 text-slate-400"
                          }`}
                        >
                          {tb.is_active ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isEditing ? (
                            <>
                              <button
                                onClick={async () => {
                                  await posAction(
                                    {
                                      action: "manage_table",
                                      mode: "update",
                                      tableId: tb.id,
                                      table_number: editTblNum,
                                      name: editTblName,
                                      capacity: Number(editTblCap || 4),
                                      is_active: Boolean(tb.is_active),
                                    },
                                    "Table updated"
                                  );
                                  setEditTblId(null);
                                }}
                                className={`rounded px-2.5 py-1 text-[10px] font-semibold ${t.primaryBtn}`}
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setEditTblId(null)}
                                className={`rounded px-2 py-1 text-[10px] ${t.secondaryBtn}`}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => {
                                setEditTblId(tb.id);
                                setEditTblNum(tb.table_number);
                                setEditTblName(tb.name);
                                setEditTblCap(String(tb.capacity));
                              }}
                              className={`rounded px-2.5 py-1 text-[10px] font-medium ${t.secondaryBtn}`}
                            >
                              Edit
                            </button>
                          )}
                          <button
                            disabled={hasSess}
                            onClick={() =>
                              posAction({
                                action: "manage_table",
                                mode: "delete",
                                tableId: tb.id,
                              })
                            }
                            title={hasSess ? "Cannot delete table with active order" : "Delete table"}
                            className="p-1 text-rose-500 disabled:opacity-30"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Historical Receipt Modal */}
      {receiptSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className={`w-full max-w-sm rounded-2xl p-6 ${t.card}`}>
            <div className="text-center">
              <h3 className={`font-serif text-lg font-bold ${t.heading}`}>NORD THINGS</h3>
              <p className={`text-[11px] ${t.muted}`}>
                {receiptSession.bill?.bill_number} • {receiptSession.bill?.table_number}
              </p>
            </div>
            <div className={`my-4 space-y-1.5 border-y py-3 text-xs ${t.border}`}>
              {receiptSession.items.map((l) => (
                <div key={l.id} className="flex justify-between">
                  <span>
                    {l.quantity}× {l.name}
                  </span>
                  <span>₹{l.unit_price * l.quantity}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{receiptSession.bill?.subtotal ?? receiptSession.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>GST</span>
                <span>₹{receiptSession.bill?.tax ?? receiptSession.tax}</span>
              </div>
              <div className={`flex justify-between text-sm font-bold ${t.heading}`}>
                <span>Total Paid</span>
                <span>₹{receiptSession.bill?.total ?? receiptSession.total}</span>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => window.print()} className={`flex-1 rounded-lg py-2 text-xs font-medium ${t.primaryBtn}`}>
                Print
              </button>
              <button onClick={() => setReceiptSession(null)} className={`flex-1 rounded-lg py-2 text-xs ${t.secondaryBtn}`}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
