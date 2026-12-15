"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  Printer,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";
import type { AdminOrder, ExpenseRecord, InventoryItem } from "./AdminTypes";
import type { Category, MenuItem, ReservationRecord } from "@/types";

interface Props {
  mode: "dashboard" | "analytics";
  theme: PanelTheme;
  orders: AdminOrder[];
  reservations: ReservationRecord[];
  inventory: InventoryItem[];
  expenses: ExpenseRecord[];
  categories: Category[];
  items: MenuItem[];
  onNavigate: (id: string) => void;
}

export function AdminOverviewAnalytics({
  mode,
  theme,
  orders,
  reservations,
  inventory,
  expenses,
  items,
  onNavigate,
}: Props) {
  const t = getThemeTokens(theme);
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly" | "yearly">("monthly");

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const monthStr = now.toISOString().slice(0, 7);

  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== "cancelled"),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const cutoff = new Date();
    if (period === "daily") cutoff.setDate(cutoff.getDate() - 1);
    else if (period === "weekly") cutoff.setDate(cutoff.getDate() - 7);
    else if (period === "monthly") cutoff.setMonth(cutoff.getMonth() - 1);
    else cutoff.setFullYear(cutoff.getFullYear() - 1);

    return validOrders.filter((o) => {
      const d = new Date(o.created_at);
      return Number.isNaN(d.getTime()) || d >= cutoff;
    });
  }, [validOrders, period]);

  const todaySales = validOrders
    .filter((o) => o.created_at.startsWith(todayStr))
    .reduce((acc, o) => acc + Number(o.total || 0), 0);

  const monthlyRevenue = validOrders
    .filter((o) => o.created_at.startsWith(monthStr))
    .reduce((acc, o) => acc + Number(o.total || 0), 0);

  const pendingOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "preparing"
  ).length;
  const completedOrders = orders.filter(
    (o) => o.status === "completed" || o.status === "ready"
  ).length;
  const activeReservations = reservations.filter(
    (r) => r.status === "pending" || r.status === "confirmed" || r.status === "seated"
  ).length;

  const uniqueCustomers = useMemo(() => {
    const phones = new Set<string>();
    orders.forEach((o) => o.customer_phone && phones.add(o.customer_phone));
    reservations.forEach((r) => r.phone && phones.add(r.phone));
    return phones.size;
  }, [orders, reservations]);

  const lowStockItems = inventory.filter((i) => i.current_stock <= i.min_stock);

  const totalPeriodRevenue = filteredOrders.reduce((s, o) => s + Number(o.total || 0), 0);
  const totalPeriodTax = filteredOrders.reduce((s, o) => s + Number(o.tax || 0), 0);
  const totalPeriodSubtotal = filteredOrders.reduce((s, o) => s + Number(o.subtotal || 0), 0);

  // Best-selling dishes & category breakdown
  const dishSales = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    const catMap = new Map<string, number>();
    const itemCatLookup = new Map<string, string>();
    items.forEach((it) => itemCatLookup.set(it.id, it.category_name || "Specials"));

    for (const o of filteredOrders) {
      for (const line of o.items || []) {
        const key = line.name || line.id;
        const cur = map.get(key) || { name: key, qty: 0, revenue: 0 };
        cur.qty += Number(line.quantity || 1);
        cur.revenue += Number(line.unitPrice || 0) * Number(line.quantity || 1);
        map.set(key, cur);

        const cat = itemCatLookup.get(line.id) || "Signature Menu";
        catMap.set(cat, (catMap.get(cat) || 0) + Number(line.unitPrice || 0) * Number(line.quantity || 1));
      }
    }

    return {
      topDishes: Array.from(map.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
      categories: Array.from(catMap.entries())
        .map(([name, revenue]) => ({ name, revenue }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 6),
    };
  }, [filteredOrders, items]);

  const paymentBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const o of filteredOrders) {
      const pm = o.payment_method || "UPI";
      const cur = map.get(pm) || { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(o.total || 0);
      map.set(pm, cur);
    }
    return Array.from(map.entries()).map(([method, data]) => ({ method, ...data }));
  }, [filteredOrders]);

  const last7Days = useMemo(() => {
    const days: { label: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const total = validOrders
        .filter((o) => o.created_at.startsWith(iso))
        .reduce((acc, o) => acc + Number(o.total || 0), 0);
      days.push({
        label: d.toLocaleDateString("en-IN", { weekday: "short" }),
        total,
      });
    }
    return days;
  }, [validOrders]);

  const maxDayTotal = Math.max(1, ...last7Days.map((d) => d.total));

  const exportCsv = () => {
    const headers = ["Order Number", "Date", "Customer", "Phone", "Type", "Payment", "Subtotal", "Tax", "Total", "Status"];
    const rows = filteredOrders.map((o) => [
      o.order_number,
      o.created_at,
      `"${(o.customer_name || "").replace(/"/g, '""')}"`,
      o.customer_phone,
      o.delivery_type,
      o.payment_method || "UPI",
      o.subtotal,
      o.tax,
      o.total,
      o.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nord-things-sales-${period}-${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (mode === "dashboard") {
    const kpis = [
      { label: "Today's Total Sales", value: `₹${todaySales.toLocaleString("en-IN")}`, icon: IndianRupee, sub: "Live daily revenue" },
      { label: "Total Orders", value: orders.length, icon: ShoppingBag, sub: `${pendingOrders} pending • ${completedOrders} done` },
      { label: "Active Reservations", value: activeReservations, icon: Calendar, sub: `${reservations.length} total bookings` },
      { label: "Total Customers", value: uniqueCustomers, icon: Users, sub: "Unique dining & online guests" },
      { label: "Monthly Revenue", value: `₹${monthlyRevenue.toLocaleString("en-IN")}`, icon: TrendingUp, sub: `Expenses ₹${expenses.reduce((s, e) => s + e.amount, 0).toLocaleString("en-IN")}` },
      { label: "Inventory Alerts", value: lowStockItems.length, icon: AlertTriangle, sub: lowStockItems.length > 0 ? "Needs restock" : "All stock healthy" },
    ];

    return (
      <div className="space-y-6">
        {/* Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={`text-sm ${t.muted}`}>
            Real-time overview of restaurant operations, orders, and kitchen status.
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => onNavigate("pos")} className={`rounded-lg px-3.5 py-2 text-xs font-medium ${t.primaryBtn}`}>
              + New POS Order
            </button>
            <button onClick={() => onNavigate("kds")} className={`rounded-lg px-3.5 py-2 text-xs font-medium ${t.secondaryBtn}`}>
              Kitchen Display (KDS)
            </button>
            <button onClick={() => onNavigate("reservations")} className={`rounded-lg px-3.5 py-2 text-xs font-medium ${t.secondaryBtn}`}>
              Reservations
            </button>
            <button onClick={() => onNavigate("inventory")} className={`rounded-lg px-3.5 py-2 text-xs font-medium ${t.secondaryBtn}`}>
              Inventory
            </button>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className={`rounded-xl p-5 ${t.card}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-medium uppercase tracking-wider ${t.muted}`}>
                    {k.label}
                  </span>
                  <div className={`rounded-lg p-2 ${t.cardSubtle}`}>
                    <Icon className={`h-4 w-4 ${t.accentText}`} />
                  </div>
                </div>
                <p className={`mt-2 text-2xl font-bold tracking-tight ${t.heading}`}>{k.value}</p>
                <p className={`mt-1 text-xs ${t.muted}`}>{k.sub}</p>
              </div>
            );
          })}
        </div>

        {/* Sales Chart + Alerts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className={`rounded-xl p-5 lg:col-span-2 ${t.card}`}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className={`text-sm font-semibold ${t.heading}`}>7-Day Sales Performance</h2>
                <p className={`text-xs ${t.muted}`}>Completed and active order revenue</p>
              </div>
              <button
                onClick={() => onNavigate("analytics")}
                className={`inline-flex items-center gap-1 text-xs font-medium ${t.accentText}`}
              >
                Full Analytics <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex h-44 items-end gap-3 pt-4">
              {last7Days.map((d) => {
                const h = Math.max(8, Math.round((d.total / maxDayTotal) * 100));
                return (
                  <div key={d.label} className="flex flex-1 flex-col items-center gap-2">
                    <span className={`text-[10px] font-medium ${t.muted}`}>
                      {d.total > 0 ? `₹${d.total}` : "₹0"}
                    </span>
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-md transition-all ${
                          t.isLight ? "bg-[#1D4ED8]/85" : "bg-[#D4A857]/85"
                        }`}
                        style={{ height: `${h}%` }}
                      />
                    </div>
                    <span className={`text-xs ${t.muted}`}>{d.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`rounded-xl p-5 ${t.card}`}>
            <h2 className={`text-sm font-semibold ${t.heading}`}>Low Stock Alerts</h2>
            <p className={`mb-3 text-xs ${t.muted}`}>Ingredients at or below threshold</p>
            {lowStockItems.length === 0 ? (
              <div className={`flex items-center gap-2 rounded-lg p-4 text-xs ${t.cardSubtle} ${t.muted}`}>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                All ingredients are adequately stocked.
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockItems.slice(0, 5).map((item) => (
                  <div key={item.id} className={`flex items-center justify-between rounded-lg p-3 ${t.cardSubtle}`}>
                    <div>
                      <p className={`text-xs font-semibold ${t.heading}`}>{item.name}</p>
                      <p className={`text-[11px] ${t.muted}`}>Min: {item.min_stock} {item.unit}</p>
                    </div>
                    <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-500">
                      {item.current_stock} {item.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Orders */}
        <div className={`rounded-xl overflow-hidden ${t.card}`}>
          <div className={`flex items-center justify-between border-b px-5 py-4 ${t.border}`}>
            <h2 className={`text-sm font-semibold ${t.heading}`}>Recent Orders & Transactions</h2>
            <button onClick={() => onNavigate("pos")} className={`text-xs font-medium ${t.accentText}`}>
              Open POS →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3 font-medium">Order #</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.id} className={t.tableRow}>
                    <td className={`px-4 py-3 font-semibold ${t.heading}`}>{o.order_number}</td>
                    <td className="px-4 py-3">{o.customer_name}</td>
                    <td className="px-4 py-3 capitalize">{o.delivery_type.replace("_", " ")}</td>
                    <td className="px-4 py-3">{o.payment_method || "UPI"}</td>
                    <td className={`px-4 py-3 font-semibold ${t.heading}`}>₹{o.total.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${t.badgeGold}`}>
                        <Clock className="h-3 w-3" /> {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={6} className={`px-4 py-8 text-center ${t.muted}`}>
                      No orders recorded yet. Place an order from POS or the public menu.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Sales Analytics Mode
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["daily", "weekly", "monthly", "yearly"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize ${
                period === p ? t.primaryBtn : t.secondaryBtn
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={exportCsv} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${t.secondaryBtn}`}>
            <Download className="h-3.5 w-3.5" /> Export Excel (CSV)
          </button>
          <button onClick={() => window.print()} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${t.primaryBtn}`}>
            <Printer className="h-3.5 w-3.5" /> Export PDF
          </button>
        </div>
      </div>

      {/* Revenue Breakdown */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase tracking-wider ${t.muted}`}>Gross Revenue ({period})</p>
          <p className={`mt-2 text-2xl font-bold ${t.heading}`}>₹{totalPeriodRevenue.toLocaleString("en-IN")}</p>
          <p className={`mt-1 text-xs ${t.muted}`}>{filteredOrders.length} orders processed</p>
        </div>
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase tracking-wider ${t.muted}`}>Net Food Subtotal</p>
          <p className={`mt-2 text-2xl font-bold ${t.heading}`}>₹{totalPeriodSubtotal.toLocaleString("en-IN")}</p>
          <p className={`mt-1 text-xs ${t.muted}`}>Before GST & service charges</p>
        </div>
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase tracking-wider ${t.muted}`}>GST Collected (5%)</p>
          <p className={`mt-2 text-2xl font-bold ${t.heading}`}>₹{totalPeriodTax.toLocaleString("en-IN")}</p>
          <p className={`mt-1 text-xs ${t.muted}`}>Avg Ticket: ₹{filteredOrders.length ? Math.round(totalPeriodRevenue / filteredOrders.length) : 0}</p>
        </div>
      </div>

      {/* Best Selling Dishes + Category Sales + Payment Methods */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className={`rounded-xl p-5 ${t.card}`}>
          <h3 className={`mb-3 text-sm font-semibold ${t.heading}`}>Best-Selling Dishes</h3>
          <div className="space-y-3">
            {dishSales.topDishes.map((d) => (
              <div key={d.name} className={`flex items-center justify-between rounded-lg p-3 ${t.cardSubtle}`}>
                <div className="min-w-0">
                  <p className={`truncate text-xs font-semibold ${t.heading}`}>{d.name}</p>
                  <p className={`text-[11px] ${t.muted}`}>{d.qty} units sold</p>
                </div>
                <span className={`text-xs font-bold ${t.accentText}`}>₹{d.revenue.toLocaleString("en-IN")}</span>
              </div>
            ))}
            {dishSales.topDishes.length === 0 && (
              <p className={`text-xs ${t.muted}`}>No dish sales data for this period.</p>
            )}
          </div>
        </div>

        <div className={`rounded-xl p-5 ${t.card}`}>
          <h3 className={`mb-3 text-sm font-semibold ${t.heading}`}>Category-Wise Sales</h3>
          <div className="space-y-3">
            {dishSales.categories.map((c) => {
              const pct = totalPeriodSubtotal > 0 ? Math.min(100, Math.round((c.revenue / totalPeriodSubtotal) * 100)) : 0;
              return (
                <div key={c.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className={t.heading}>{c.name}</span>
                    <span className={t.muted}>₹{c.revenue.toLocaleString("en-IN")} ({pct}%)</span>
                  </div>
                  <div className={`h-2 w-full overflow-hidden rounded-full ${t.cardSubtle}`}>
                    <div className={`h-full rounded-full ${t.isLight ? "bg-[#1D4ED8]" : "bg-[#D4A857]"}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {dishSales.categories.length === 0 && (
              <p className={`text-xs ${t.muted}`}>No category breakdown available.</p>
            )}
          </div>
        </div>

        <div className={`rounded-xl p-5 ${t.card}`}>
          <h3 className={`mb-3 text-sm font-semibold ${t.heading}`}>Payment Method Analytics</h3>
          <div className="space-y-3">
            {paymentBreakdown.map((p) => (
              <div key={p.method} className={`flex items-center justify-between rounded-lg p-3 ${t.cardSubtle}`}>
                <div>
                  <p className={`text-xs font-semibold ${t.heading}`}>{p.method}</p>
                  <p className={`text-[11px] ${t.muted}`}>{p.count} transactions</p>
                </div>
                <span className={`text-xs font-bold ${t.heading}`}>₹{p.total.toLocaleString("en-IN")}</span>
              </div>
            ))}
            {paymentBreakdown.length === 0 && (
              <p className={`text-xs ${t.muted}`}>No payment records in this period.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
