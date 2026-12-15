"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Award, MessageCircle, Search, Send } from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";
import type {
  AdminOrder,
  LoyaltyAccount,
  LoyaltyCampaign,
  WhatsAppLog,
} from "./AdminTypes";
import type { ReservationRecord } from "@/types";

interface Props {
  mode: "crm" | "loyalty" | "whatsapp";
  theme: PanelTheme;
  orders: AdminOrder[];
  reservations: ReservationRecord[];
  loyaltyAccounts: LoyaltyAccount[];
  loyaltyCampaigns: LoyaltyCampaign[];
  whatsappLogs: WhatsAppLog[];
  whatsappNumber: string;
  onLoyaltyChange: (accounts: LoyaltyAccount[], campaigns: LoyaltyCampaign[]) => void;
  onWhatsappLog: (log: WhatsAppLog) => void;
  onWhatsappNumberSaved: (num: string) => void;
}

export function AdminCustomerGrowth({
  mode,
  theme,
  orders,
  reservations,
  loyaltyAccounts,
  loyaltyCampaigns,
  whatsappLogs,
  whatsappNumber,
  onLoyaltyChange,
  onWhatsappLog,
  onWhatsappNumberSaved,
}: Props) {
  const t = getThemeTokens(theme);
  const [crmSearch, setCrmSearch] = useState("");
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);

  // Loyalty state
  const [lPhone, setLPhone] = useState("");
  const [lName, setLName] = useState("");
  const [lPoints, setLPoints] = useState("50");
  const [lMode, setLMode] = useState<"earn" | "redeem">("earn");
  const [campName, setCampName] = useState("");
  const [campDesc, setCampDesc] = useState("");

  // WhatsApp state
  const [waBizNum, setWaBizNum] = useState(whatsappNumber);
  const [waSavedMsg, setWaSavedMsg] = useState("");
  const [waToPhone, setWaToPhone] = useState("");
  const [waToName, setWaToName] = useState("");
  const [waTemplate, setWaTemplate] = useState("Order Ready");
  const [waMessage, setWaMessage] = useState(
    "Namaste from Nord Things! Your order is freshly prepared and ready."
  );

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        phone: string;
        name: string;
        email: string;
        ordersCount: number;
        reservationsCount: number;
        totalSpend: number;
        lastActivity: string;
      }
    >();

    for (const o of orders) {
      const phone = o.customer_phone || "Unknown";
      const cur = map.get(phone) || {
        phone,
        name: o.customer_name,
        email: o.customer_email || "",
        ordersCount: 0,
        reservationsCount: 0,
        totalSpend: 0,
        lastActivity: o.created_at,
      };
      cur.ordersCount += 1;
      if (o.status !== "cancelled") cur.totalSpend += Number(o.total || 0);
      if (o.created_at > cur.lastActivity) cur.lastActivity = o.created_at;
      map.set(phone, cur);
    }

    for (const r of reservations) {
      const phone = r.phone || "Unknown";
      const cur = map.get(phone) || {
        phone,
        name: r.customer_name,
        email: "",
        ordersCount: 0,
        reservationsCount: 0,
        totalSpend: 0,
        lastActivity: r.created_at,
      };
      cur.reservationsCount += 1;
      map.set(phone, cur);
    }

    return Array.from(map.values())
      .filter((c) => {
        if (!crmSearch.trim()) return true;
        const q = crmSearch.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.phone.includes(q);
      })
      .sort((a, b) => b.totalSpend - a.totalSpend);
  }, [orders, reservations, crmSearch]);

  const submitPoints = async (e: FormEvent) => {
    e.preventDefault();
    if (!lPhone.trim()) return;
    const res = await fetch("/api/admin/loyalty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "points",
        customer_phone: lPhone,
        customer_name: lName || "Guest",
        points: lMode === "earn" ? Number(lPoints) : -Math.abs(Number(lPoints)),
      }),
    });
    const data = await res.json();
    if (res.ok && data.account) {
      const exists = loyaltyAccounts.some((a) => a.id === data.account.id);
      const next = exists
        ? loyaltyAccounts.map((a) => (a.id === data.account.id ? data.account : a))
        : [data.account, ...loyaltyAccounts];
      onLoyaltyChange(next, loyaltyCampaigns);
      setLPhone("");
      setLName("");
    }
  };

  const submitCampaign = async (e: FormEvent) => {
    e.preventDefault();
    if (!campName.trim()) return;
    const res = await fetch("/api/admin/loyalty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "campaign",
        name: campName,
        reward_description: campDesc,
      }),
    });
    const data = await res.json();
    if (res.ok && data.campaign) {
      onLoyaltyChange(loyaltyAccounts, [data.campaign, ...loyaltyCampaigns]);
      setCampName("");
      setCampDesc("");
    }
  };

  const saveWhatsappNumber = async () => {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ whatsapp_number: waBizNum }),
    });
    if (res.ok) {
      onWhatsappNumberSaved(waBizNum);
      setWaSavedMsg("Saved!");
      setTimeout(() => setWaSavedMsg(""), 2500);
    }
  };

  const sendWhatsappMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!waToPhone.trim() || !waMessage.trim()) return;
    const res = await fetch("/api/admin/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient_phone: waToPhone,
        recipient_name: waToName,
        template_name: waTemplate,
        message: waMessage,
      }),
    });
    const data = await res.json();
    if (res.ok && data.log) {
      onWhatsappLog(data.log);
      setWaToPhone("");
      setWaToName("");
    }
  };

  if (mode === "crm") {
    const activeOrders = selectedPhone
      ? orders.filter((o) => o.customer_phone === selectedPhone)
      : [];
    return (
      <div className="space-y-5">
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 ${t.card}`}>
          <div className="relative flex-1 min-w-[240px]">
            <Search className={`absolute left-3 top-2.5 h-4 w-4 ${t.muted}`} />
            <input
              value={crmSearch}
              onChange={(e) => setCrmSearch(e.target.value)}
              placeholder="Search customers by name or phone..."
              className={`w-full rounded-lg py-2 pl-9 pr-3 text-xs ${t.input}`}
            />
          </div>
          <span className={`text-xs ${t.muted}`}>{customers.length} customer profile(s)</span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className={`rounded-xl overflow-hidden lg:col-span-2 ${t.card}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className={t.tableHead}>
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Segment</th>
                    <th className="px-4 py-3">Orders / Bookings</th>
                    <th className="px-4 py-3">Total Spend</th>
                    <th className="px-4 py-3 text-right">History</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => {
                    const segment =
                      c.totalSpend >= 5000 ? "VIP" : c.ordersCount > 1 ? "Returning" : "New";
                    return (
                      <tr key={c.phone} className={t.tableRow}>
                        <td className="px-4 py-3">
                          <p className={`font-semibold ${t.heading}`}>{c.name}</p>
                          <p className={`text-[11px] ${t.muted}`}>{c.phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.badgeGold}`}>
                            {segment}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {c.ordersCount} orders • {c.reservationsCount} bookings
                        </td>
                        <td className={`px-4 py-3 font-semibold ${t.heading}`}>
                          ₹{c.totalSpend.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setSelectedPhone(c.phone)}
                            className={`rounded px-2.5 py-1 text-[11px] ${t.secondaryBtn}`}
                          >
                            View Activity
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className={`rounded-xl p-5 ${t.card}`}>
            <h3 className={`text-sm font-semibold ${t.heading}`}>Customer Activity</h3>
            {!selectedPhone ? (
              <p className={`mt-3 text-xs ${t.muted}`}>
                Select a customer from the table to inspect their order history.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                <p className={`text-xs font-medium ${t.accentText}`}>Phone: {selectedPhone}</p>
                {activeOrders.map((o) => (
                  <div key={o.id} className={`rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                    <div className="flex justify-between font-semibold">
                      <span className={t.heading}>{o.order_number}</span>
                      <span>₹{o.total}</span>
                    </div>
                    <p className={`mt-1 text-[11px] ${t.muted}`}>
                      {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </p>
                  </div>
                ))}
                {activeOrders.length === 0 && (
                  <p className={`text-xs ${t.muted}`}>Reservation-only guest so far.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (mode === "loyalty") {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form onSubmit={submitPoints} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
            <h2 className={`flex items-center gap-2 text-sm font-semibold ${t.heading}`}>
              <Award className="h-4 w-4" /> Issue / Redeem Loyalty Points
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input value={lPhone} onChange={(e) => setLPhone(e.target.value)} placeholder="Customer Phone *" required className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <input value={lName} onChange={(e) => setLName(e.target.value)} placeholder="Customer Name" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <select value={lMode} onChange={(e) => setLMode(e.target.value as "earn" | "redeem")} className={`rounded-lg px-3 py-2 text-xs ${t.input}`}>
                <option value="earn">Award Points (+)</option>
                <option value="redeem">Redeem Points (-)</option>
              </select>
              <input type="number" min={1} value={lPoints} onChange={(e) => setLPoints(e.target.value)} placeholder="Points" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
            </div>
            <button type="submit" className={`w-full rounded-lg py-2.5 text-xs font-medium ${t.primaryBtn}`}>
              Update Points Balance
            </button>
          </form>

          <form onSubmit={submitCampaign} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
            <h2 className={`text-sm font-semibold ${t.heading}`}>Create Loyalty Campaign</h2>
            <input value={campName} onChange={(e) => setCampName(e.target.value)} placeholder="Campaign Name *" required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
            <input value={campDesc} onChange={(e) => setCampDesc(e.target.value)} placeholder="Reward description (e.g. Free Dessert at 250 pts)" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
            <button type="submit" className={`w-full rounded-lg py-2.5 text-xs font-medium ${t.secondaryBtn}`}>
              Launch Campaign
            </button>
            <div className="space-y-2 pt-2">
              {loyaltyCampaigns.map((c) => (
                <div key={c.id} className={`flex items-center justify-between rounded-lg p-2.5 text-xs ${t.cardSubtle}`}>
                  <div>
                    <p className={`font-semibold ${t.heading}`}>{c.name}</p>
                    <p className={`text-[11px] ${t.muted}`}>{c.reward_description}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] ${t.badgeGold}`}>Active</span>
                </div>
              ))}
            </div>
          </form>
        </div>

        <div className={`rounded-xl overflow-hidden ${t.card}`}>
          <div className={`border-b px-5 py-3.5 ${t.border}`}>
            <h3 className={`text-sm font-semibold ${t.heading}`}>Member Points Ledger</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Tier</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Earned / Redeemed</th>
                </tr>
              </thead>
              <tbody>
                {loyaltyAccounts.map((a) => (
                  <tr key={a.id} className={t.tableRow}>
                    <td className="px-4 py-3">
                      <p className={`font-semibold ${t.heading}`}>{a.customer_name}</p>
                      <p className={`text-[11px] ${t.muted}`}>{a.customer_phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.badgeGold}`}>{a.tier}</span>
                    </td>
                    <td className={`px-4 py-3 font-bold ${t.accentText}`}>{a.points_balance} pts</td>
                    <td className="px-4 py-3">{a.total_earned} earned • {a.total_redeemed} redeemed</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // WhatsApp Automation Mode
  const templates: Record<string, string> = {
    "Order Ready": "Namaste from Nord Things! Your order is freshly prepared and ready.",
    "Reservation Confirmed": "Namaste! Your table reservation at Nord Things is confirmed. We look forward to hosting you.",
    "Festive Offer": "Exclusive at Nord Things: Enjoy our Chef's Tasting Menu this weekend. Reply to reserve your table.",
    "Feedback Follow-up": "Thank you for dining with Nord Things! We would love to hear your feedback on your experience.",
  };

  return (
    <div className="space-y-6">
      <div className={`flex flex-wrap items-end gap-3 rounded-xl p-5 ${t.card}`}>
        <div className="flex-1 min-w-[220px]">
          <label className={`mb-1.5 block text-xs font-medium ${t.heading}`}>
            Business WhatsApp Number (Country code + number)
          </label>
          <input
            value={waBizNum}
            onChange={(e) => setWaBizNum(e.target.value)}
            className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
          />
        </div>
        <button onClick={saveWhatsappNumber} className={`rounded-lg px-4 py-2 text-xs font-medium ${t.primaryBtn}`}>
          Save Number
        </button>
        {waSavedMsg && <span className="text-xs font-medium text-emerald-500">{waSavedMsg}</span>}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={sendWhatsappMessage} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
          <h2 className={`flex items-center gap-2 text-sm font-semibold ${t.heading}`}>
            <MessageCircle className="h-4 w-4" /> Send & Log WhatsApp Update
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <input value={waToPhone} onChange={(e) => setWaToPhone(e.target.value)} placeholder="Customer Phone *" required className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
            <input value={waToName} onChange={(e) => setWaToName(e.target.value)} placeholder="Customer Name" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          </div>
          <select
            value={waTemplate}
            onChange={(e) => {
              const k = e.target.value;
              setWaTemplate(k);
              if (templates[k]) setWaMessage(templates[k]);
            }}
            className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
          >
            {Object.keys(templates).map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
          <textarea
            rows={3}
            value={waMessage}
            onChange={(e) => setWaMessage(e.target.value)}
            className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
          />
          <div className="flex gap-2">
            <button type="submit" className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium ${t.primaryBtn}`}>
              <Send className="h-3.5 w-3.5" /> Log & Dispatch
            </button>
            {waToPhone && (
              <a
                href={`https://wa.me/${waToPhone.replace(/\D/g, "")}?text=${encodeURIComponent(waMessage)}`}
                target="_blank"
                rel="noreferrer"
                className={`rounded-lg px-4 py-2.5 text-xs font-medium ${t.secondaryBtn}`}
              >
                Open WhatsApp
              </a>
            )}
          </div>
        </form>

        <div className={`rounded-xl p-5 ${t.card}`}>
          <h3 className={`mb-3 text-sm font-semibold ${t.heading}`}>Automation & Dispatch History</h3>
          <div className="max-h-72 space-y-2.5 overflow-y-auto">
            {whatsappLogs.map((l) => (
              <div key={l.id} className={`rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                <div className="flex justify-between">
                  <span className={`font-semibold ${t.heading}`}>
                    {l.recipient_name || l.recipient_phone} ({l.template_name})
                  </span>
                  <span className="text-[10px] uppercase text-emerald-500">{l.status}</span>
                </div>
                <p className={`mt-1 text-[11px] ${t.muted}`}>{l.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
