"use client";

import { useState, type FormEvent } from "react";
import {
  Activity,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  IndianRupee,
  Plus,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
import type {
  PlatformInvoice,
  RestaurantRecord,
  SecurityLog,
  SubscriptionPlan,
  SystemHealth,
} from "./SuperAdminTypes";

interface Props {
  mode: "dashboard" | "restaurants" | "plans" | "billing" | "revenue";
  theme: PanelTheme;
  restaurants: RestaurantRecord[];
  plans: SubscriptionPlan[];
  invoices: PlatformInvoice[];
  securityLogs: SecurityLog[];
  systemHealth: SystemHealth;
  onRestaurantsChange: (next: RestaurantRecord[]) => void;
  onPlansChange: (next: SubscriptionPlan[]) => void;
  onInvoicesChange: (next: PlatformInvoice[]) => void;
}

export function SuperAdminBusiness({
  mode,
  theme,
  restaurants,
  plans,
  invoices,
  securityLogs,
  systemHealth,
  onRestaurantsChange,
  onPlansChange,
  onInvoicesChange,
}: Props) {
  const t = getThemeTokens(theme);
  const [confirmDelId, setConfirmDelId] = useState<string | null>(null);
  const [payErr, setPayErr] = useState("");

  // Create restaurant form
  const [rName, setRName] = useState("");
  const [rCity, setRCity] = useState("Hyderabad");
  const [rOwner, setROwner] = useState("");
  const [rEmail, setREmail] = useState("");
  const [rPhone, setRPhone] = useState("");
  const [rPlan, setRPlan] = useState(plans[0]?.id || "plan-enterprise");

  // Create plan form
  const [pName, setPName] = useState("");
  const [pMonthly, setPMonthly] = useState("4999");
  const [pYearly, setPYearly] = useState("49990");
  const [pStaff, setPStaff] = useState("25");
  const [pBranches, setPBranches] = useState("2");
  const [pFeatures, setPFeatures] = useState("POS, KDS, Inventory, AI Assistant");

  // Create invoice form
  const [invRestId, setInvRestId] = useState(restaurants[0]?.id || "");
  const [invAmount, setInvAmount] = useState("14999");
  const [invCycle, setInvCycle] = useState("monthly");
  const [invStatus, setInvStatus] = useState("pending");

  const activeRestaurants = restaurants.filter((r) => r.status === "active").length;
  const inactiveRestaurants = restaurants.length - activeRestaurants;
  const paidInvoices = invoices.filter((i) => i.status === "paid");
  const totalRevenue = paidInvoices.reduce((s, i) => s + Number(i.amount || 0), 0);

  const mrr = restaurants
    .filter((r) => r.status === "active")
    .reduce((sum, r) => {
      const plan = plans.find((p) => p.id === r.plan_id);
      return sum + Number(plan?.monthly_price || 0);
    }, 0);

  const createRestaurant = async (e: FormEvent) => {
    e.preventDefault();
    if (!rName.trim()) return;
    const res = await fetch("/api/super-admin/restaurants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: rName,
        city: rCity,
        owner_name: rOwner,
        email: rEmail,
        phone: rPhone,
        plan_id: rPlan,
      }),
    });
    const data = await res.json();
    if (res.ok && data.restaurant) {
      onRestaurantsChange([data.restaurant, ...restaurants]);
      setRName("");
      setROwner("");
      setREmail("");
      setRPhone("");
    }
  };

  const updateRestaurant = async (id: string, patch: Record<string, unknown>) => {
    const res = await fetch("/api/super-admin/restaurants", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = await res.json();
    if (res.ok && data.restaurant) {
      onRestaurantsChange(restaurants.map((r) => (r.id === id ? data.restaurant : r)));
    }
  };

  const deleteRestaurant = async (id: string) => {
    const res = await fetch(`/api/super-admin/restaurants?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onRestaurantsChange(restaurants.filter((r) => r.id !== id));
      setConfirmDelId(null);
    }
  };

  const createPlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const res = await fetch("/api/super-admin/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: pName,
        monthly_price: Number(pMonthly),
        yearly_price: Number(pYearly),
        max_staff: Number(pStaff),
        max_branches: Number(pBranches),
        features_text: pFeatures,
      }),
    });
    const data = await res.json();
    if (res.ok && data.plan) {
      onPlansChange([...plans, data.plan]);
      setPName("");
    }
  };

  const togglePlan = async (plan: SubscriptionPlan) => {
    const res = await fetch("/api/super-admin/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: plan.id, is_active: !plan.is_active }),
    });
    const data = await res.json();
    if (res.ok && data.plan) {
      onPlansChange(plans.map((p) => (p.id === plan.id ? data.plan : p)));
    }
  };

  const createInvoice = async (e: FormEvent) => {
    e.preventDefault();
    if (!invRestId) return;
    const res = await fetch("/api/super-admin/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurant_id: invRestId,
        amount: Number(invAmount),
        billing_cycle: invCycle,
        status: invStatus,
      }),
    });
    const data = await res.json();
    if (res.ok && data.invoice) {
      onInvoicesChange([data.invoice, ...invoices]);
    }
  };

  const updateInvoiceStatus = async (id: string, status: string) => {
    const res = await fetch("/api/super-admin/invoices", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (res.ok && data.invoice) {
      onInvoicesChange(invoices.map((i) => (i.id === id ? data.invoice : i)));
    }
  };

  const exportBillingCsv = () => {
    const headers = ["Invoice #", "Restaurant", "Plan", "Cycle", "Amount (INR)", "Status", "Due Date"];
    const rows = invoices.map((i) => [
      i.invoice_number,
      `"${i.restaurant_name}"`,
      i.plan_name,
      i.billing_cycle,
      i.amount,
      i.status,
      i.due_date,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nord-platform-billing-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (mode === "dashboard") {
    const kpis = [
      { label: "Total Restaurants", value: restaurants.length, sub: `${activeRestaurants} active • ${inactiveRestaurants} inactive`, icon: Building2 },
      { label: "Monthly Recurring Revenue", value: `₹${mrr.toLocaleString("en-IN")}`, sub: "Active plan subscriptions", icon: TrendingUp },
      { label: "Total Platform Revenue", value: `₹${totalRevenue.toLocaleString("en-IN")}`, sub: `${paidInvoices.length} paid invoice(s)`, icon: IndianRupee },
      { label: "System Health", value: systemHealth.dbStatus === "connected" ? "Healthy" : "Degraded", sub: `Node ${systemHealth.nodeVersion} • ${systemHealth.memoryRssMb} MB`, icon: Activity },
    ];

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className={`rounded-xl p-5 ${t.card}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs uppercase tracking-wider ${t.muted}`}>{k.label}</span>
                  <div className={`rounded-lg p-2 ${t.cardSubtle}`}>
                    <Icon className={`h-4 w-4 ${t.accentText}`} />
                  </div>
                </div>
                <p className={`mt-2 text-2xl font-bold ${t.heading}`}>{k.value}</p>
                <p className={`mt-1 text-xs ${t.muted}`}>{k.sub}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className={`rounded-xl p-5 ${t.card}`}>
            <h2 className={`mb-3 text-sm font-semibold ${t.heading}`}>Registered Restaurants</h2>
            <div className="space-y-2.5">
              {restaurants.map((r) => (
                <div key={r.id} className={`flex items-center justify-between rounded-lg p-3 ${t.cardSubtle}`}>
                  <div>
                    <p className={`text-xs font-semibold ${t.heading}`}>{r.name}</p>
                    <p className={`text-[11px] ${t.muted}`}>{r.city} • Admin: {r.admin_username}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${r.status === "active" ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"}`}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className={`rounded-xl p-5 ${t.card}`}>
            <h2 className={`mb-3 text-sm font-semibold ${t.heading}`}>Recent Platform Activity</h2>
            <div className="space-y-2.5">
              {securityLogs.slice(0, 6).map((l) => (
                <div key={l.id} className={`flex items-center justify-between rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                  <div className="min-w-0">
                    <p className={`truncate font-semibold ${t.heading}`}>{l.event_type}</p>
                    <p className={`truncate text-[11px] ${t.muted}`}>{l.username} • {l.detail}</p>
                  </div>
                  <span className={`text-[10px] uppercase ${l.status === "success" ? "text-emerald-500" : "text-rose-500"}`}>
                    {l.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "restaurants") {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={createRestaurant} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
          <h2 className={`text-sm font-semibold ${t.heading}`}>Register Restaurant</h2>
          <input value={rName} onChange={(e) => setRName(e.target.value)} placeholder="Restaurant Name *" required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <div className="grid grid-cols-2 gap-2">
            <input value={rCity} onChange={(e) => setRCity(e.target.value)} placeholder="City" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
            <input value={rOwner} onChange={(e) => setROwner(e.target.value)} placeholder="Owner Name" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          </div>
          <input value={rEmail} onChange={(e) => setREmail(e.target.value)} placeholder="Contact Email" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input value={rPhone} onChange={(e) => setRPhone(e.target.value)} placeholder="Contact Phone" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <select value={rPlan} onChange={(e) => setRPlan(e.target.value)} className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>{p.name} (₹{p.monthly_price}/mo)</option>
            ))}
          </select>
          <button type="submit" className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium ${t.primaryBtn}`}>
            <Plus className="h-3.5 w-3.5" /> Add Restaurant
          </button>
        </form>

        <div className={`rounded-xl overflow-hidden lg:col-span-2 ${t.card}`}>
          <div className={`border-b px-5 py-3.5 ${t.border}`}>
            <h2 className={`text-sm font-semibold ${t.heading}`}>Multi-Restaurant Directory</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Subscription Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {restaurants.map((r) => (
                  <tr key={r.id} className={t.tableRow}>
                    <td className="px-4 py-3">
                      <p className={`font-semibold ${t.heading}`}>{r.name}</p>
                      <p className={`text-[11px] ${t.muted}`}>{r.city} • {r.owner_name || r.admin_username}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={r.plan_id}
                        onChange={(e) => updateRestaurant(r.id, { plan_id: e.target.value })}
                        className={`rounded px-2 py-1 text-[11px] ${t.input}`}
                      >
                        {plans.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => updateRestaurant(r.id, { status: r.status === "active" ? "inactive" : "active" })}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${r.status === "active" ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"}`}
                      >
                        {r.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.id !== "rest-nord-flagship" && (
                        confirmDelId === r.id ? (
                          <button onClick={() => deleteRestaurant(r.id)} className="rounded bg-rose-600 px-2 py-1 text-[10px] text-white">
                            Confirm
                          </button>
                        ) : (
                          <button onClick={() => setConfirmDelId(r.id)} className="text-rose-500 p-1">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "plans") {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {plans.map((p) => {
            let feats: string[] = [];
            try {
              feats = JSON.parse(p.features_json || "[]");
            } catch {
              feats = [];
            }
            return (
              <div key={p.id} className={`flex flex-col justify-between rounded-xl p-5 ${t.card}`}>
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className={`text-base font-bold ${t.heading}`}>{p.name}</h3>
                    <button
                      onClick={() => togglePlan(p)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${p.is_active ? "bg-emerald-500/15 text-emerald-500" : "bg-slate-500/15 text-slate-400"}`}
                    >
                      {p.is_active ? "Active" : "Paused"}
                    </button>
                  </div>
                  <p className={`mt-2 text-2xl font-bold ${t.accentText}`}>
                    ₹{p.monthly_price.toLocaleString("en-IN")}<span className={`text-xs font-normal ${t.muted}`}>/mo</span>
                  </p>
                  <p className={`text-xs ${t.muted}`}>
                    Yearly: ₹{p.yearly_price.toLocaleString("en-IN")} • {p.trial_days}-day trial
                  </p>
                  <ul className={`mt-4 space-y-1.5 text-xs ${t.muted}`}>
                    <li>• Up to {p.max_staff} staff & {p.max_branches} branch(es)</li>
                    {feats.map((f, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={createPlan} className={`grid grid-cols-1 gap-3 rounded-xl p-5 sm:grid-cols-2 lg:grid-cols-6 ${t.card}`}>
          <input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="New Plan Name *" required className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input type="number" value={pMonthly} onChange={(e) => setPMonthly(e.target.value)} placeholder="Monthly ₹" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input type="number" value={pYearly} onChange={(e) => setPYearly(e.target.value)} placeholder="Yearly ₹" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input type="number" value={pStaff} onChange={(e) => setPStaff(e.target.value)} placeholder="Max Staff" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input value={pFeatures} onChange={(e) => setPFeatures(e.target.value)} placeholder="Features (comma separated)" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <button type="submit" className={`rounded-lg py-2 text-xs font-medium ${t.primaryBtn}`}>
            + Create Plan
          </button>
        </form>
      </div>
    );
  }

  if (mode === "billing") {
    return (
      <div className="space-y-6">
        {payErr && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            {payErr}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className={`text-xs ${t.muted}`}>
            Platform-level subscription invoices and payment collection across registered restaurants.
          </p>
          <button onClick={exportBillingCsv} className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium ${t.secondaryBtn}`}>
            <Download className="h-3.5 w-3.5" /> Download Financial Report (CSV)
          </button>
        </div>

        <form onSubmit={createInvoice} className={`grid grid-cols-1 gap-3 rounded-xl p-5 sm:grid-cols-5 ${t.card}`}>
          <select value={invRestId} onChange={(e) => setInvRestId(e.target.value)} className={`rounded-lg px-3 py-2 text-xs ${t.input}`}>
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
          <input type="number" value={invAmount} onChange={(e) => setInvAmount(e.target.value)} placeholder="Amount ₹" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <select value={invCycle} onChange={(e) => setInvCycle(e.target.value)} className={`rounded-lg px-3 py-2 text-xs ${t.input}`}>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
          <select value={invStatus} onChange={(e) => setInvStatus(e.target.value)} className={`rounded-lg px-3 py-2 text-xs ${t.input}`}>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>
          <button type="submit" className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium ${t.primaryBtn}`}>
            <CreditCard className="h-3.5 w-3.5" /> Generate Invoice
          </button>
        </form>

        <div className={`rounded-xl overflow-hidden ${t.card}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Plan / Cycle</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className={t.tableRow}>
                    <td className={`px-4 py-3 font-semibold ${t.heading}`}>{inv.invoice_number}</td>
                    <td className="px-4 py-3">{inv.restaurant_name}</td>
                    <td className="px-4 py-3 capitalize">{inv.plan_name} • {inv.billing_cycle}</td>
                    <td className={`px-4 py-3 font-semibold ${t.heading}`}>₹{inv.amount.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${inv.status === "paid" ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500"}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {inv.status !== "paid" && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={async () => {
                              try {
                                setPayErr("");
                                await openRazorpayCheckout({
                                  amountInRupees: inv.amount,
                                  receipt: inv.invoice_number,
                                  description: `${inv.restaurant_name} — ${inv.plan_name}`,
                                });
                                await updateInvoiceStatus(inv.id, "paid");
                              } catch (err) {
                                setPayErr(err instanceof Error ? err.message : "Payment failed");
                              }
                            }}
                            className="rounded bg-[#0C2444] px-2.5 py-1 text-[10px] font-medium text-white hover:bg-[#143766]"
                          >
                            Pay via Razorpay
                          </button>
                          <button
                            onClick={() => updateInvoiceStatus(inv.id, "paid")}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-medium text-white"
                          >
                            Mark Paid
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Revenue Analytics Mode
  const outstandingAmount = invoices
    .filter((i) => i.status !== "paid")
    .reduce((s, i) => s + Number(i.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase ${t.muted}`}>Collected Revenue</p>
          <p className={`mt-2 text-2xl font-bold ${t.heading}`}>₹{totalRevenue.toLocaleString("en-IN")}</p>
        </div>
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase ${t.muted}`}>MRR (Active Plans)</p>
          <p className={`mt-2 text-2xl font-bold ${t.accentText}`}>₹{mrr.toLocaleString("en-IN")}</p>
        </div>
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase ${t.muted}`}>Projected ARR</p>
          <p className={`mt-2 text-2xl font-bold ${t.heading}`}>₹{(mrr * 12).toLocaleString("en-IN")}</p>
        </div>
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase ${t.muted}`}>Outstanding Invoices</p>
          <p className="mt-2 text-2xl font-bold text-amber-500">₹{outstandingAmount.toLocaleString("en-IN")}</p>
        </div>
      </div>

      <div className={`rounded-xl p-5 ${t.card}`}>
        <h3 className={`mb-4 text-sm font-semibold ${t.heading}`}>Restaurant-Wise Subscription Revenue</h3>
        <div className="space-y-3">
          {restaurants.map((r) => {
            const plan = plans.find((p) => p.id === r.plan_id);
            const restPaid = invoices
              .filter((i) => i.restaurant_id === r.id && i.status === "paid")
              .reduce((s, i) => s + i.amount, 0);
            return (
              <div key={r.id} className={`flex items-center justify-between rounded-lg p-3.5 text-xs ${t.cardSubtle}`}>
                <div>
                  <p className={`font-semibold ${t.heading}`}>{r.name}</p>
                  <p className={`text-[11px] ${t.muted}`}>{plan?.name || "Custom"} Plan • {r.city}</p>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${t.heading}`}>₹{restPaid.toLocaleString("en-IN")} collected</p>
                  <p className={`text-[11px] ${t.muted}`}>₹{(plan?.monthly_price || 0).toLocaleString("en-IN")}/mo</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
