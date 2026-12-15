"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Bot, Calendar, Sparkles } from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";
import type { ReservationRecord } from "@/types";

interface Props {
  mode: "reservations" | "ai";
  theme: PanelTheme;
  reservations: ReservationRecord[];
  onReservationUpdated: (r: ReservationRecord) => void;
}

export function AdminReservationsAi({
  mode,
  theme,
  reservations,
  onReservationUpdated,
}: Props) {
  const t = getThemeTokens(theme);

  // Reservations filters
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // AI Assistant state
  const [prompt, setPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiHistory, setAiHistory] = useState<
    { query: string; answer: string; highlights?: string[] }[]
  >([]);

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (dateFilter && r.date !== dateFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [reservations, dateFilter, statusFilter]);

  const updateReservation = async (id: string, patch: Record<string, unknown>) => {
    const res = await fetch("/api/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = await res.json();
    if (res.ok && data.reservation) {
      onReservationUpdated(data.reservation);
    }
  };

  const askAi = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setAiLoading(true);
    setPrompt("");
    try {
      const res = await fetch("/api/admin/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: clean }),
      });
      const data = await res.json();
      if (res.ok) {
        setAiHistory((prev) => [
          { query: clean, answer: data.answer, highlights: data.highlights },
          ...prev,
        ]);
      }
    } finally {
      setAiLoading(false);
    }
  };

  if (mode === "reservations") {
    return (
      <div className="space-y-5">
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 ${t.card}`}>
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "pending", "confirmed", "seated", "completed", "cancelled"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                  statusFilter === s ? t.primaryBtn : t.secondaryBtn
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Calendar className={`h-4 w-4 ${t.muted}`} />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className={`rounded-lg px-3 py-1.5 text-xs ${t.input}`}
            />
            {dateFilter && (
              <button onClick={() => setDateFilter("")} className="text-xs text-rose-500 hover:underline">
                Clear
              </button>
            )}
          </div>
        </div>

        <div className={`rounded-xl overflow-hidden ${t.card}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Code / Guest</th>
                  <th className="px-4 py-3">Date & Time</th>
                  <th className="px-4 py-3">Table Assignment</th>
                  <th className="px-4 py-3">Advance</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReservations.map((r) => (
                  <tr key={r.id} className={t.tableRow}>
                    <td className="px-4 py-3">
                      <p className={`font-semibold ${t.heading}`}>{r.customer_name}</p>
                      <p className={`text-[11px] ${t.muted}`}>{r.reservation_code} • {r.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className={t.heading}>{r.date} at {r.time}</p>
                      <p className={`text-[11px] ${t.muted}`}>{r.guests} guest(s)</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={r.table_type}
                        onChange={(e) => updateReservation(r.id, { table_type: e.target.value })}
                        className={`rounded px-2 py-1 text-[11px] ${t.input}`}
                      >
                        <option value="2-Seater Intimate Booth">2-Seater Intimate Booth</option>
                        <option value="4-Seater Classic Table">4-Seater Classic Table</option>
                        <option value="6-Seater Chef's Lounge">6-Seater Chef&apos;s Lounge</option>
                        <option value="8-Seater Family Table">8-Seater Family Table</option>
                        <option value="Private Dining Room">Private Dining Room</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 font-medium">₹{r.advance_amount}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${t.badgeGold}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {r.status === "pending" && (
                          <button
                            onClick={() => updateReservation(r.id, { status: "confirmed" })}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-medium text-white"
                          >
                            Approve
                          </button>
                        )}
                        {r.status === "confirmed" && (
                          <button
                            onClick={() => updateReservation(r.id, { status: "seated" })}
                            className={`rounded px-2.5 py-1 text-[10px] font-medium ${t.primaryBtn}`}
                          >
                            Seat Guest
                          </button>
                        )}
                        {r.status === "seated" && (
                          <button
                            onClick={() => updateReservation(r.id, { status: "completed" })}
                            className={`rounded px-2.5 py-1 text-[10px] font-medium ${t.secondaryBtn}`}
                          >
                            Complete
                          </button>
                        )}
                        {r.status !== "cancelled" && r.status !== "completed" && (
                          <button
                            onClick={() => updateReservation(r.id, { status: "cancelled" })}
                            className="rounded bg-rose-500/15 px-2.5 py-1 text-[10px] font-medium text-rose-500"
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredReservations.length === 0 && (
                  <tr>
                    <td colSpan={6} className={`px-4 py-8 text-center ${t.muted}`}>
                      No reservations match the selected filters.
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

  // AI Assistant Mode
  const quickChips = [
    "Give me a sales and revenue summary",
    "Which inventory items are low on stock?",
    "What are our most popular dishes?",
    "Show expense vs profit summary",
    "Summarize upcoming reservations",
  ];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    askAi(prompt);
  };

  return (
    <div className="space-y-6">
      <div className={`rounded-xl p-5 ${t.card}`}>
        <div className="flex items-center gap-2.5">
          <div className={`rounded-lg p-2 ${t.cardSubtle}`}>
            <Bot className={`h-5 w-5 ${t.accentText}`} />
          </div>
          <div>
            <h2 className={`text-sm font-semibold ${t.heading}`}>
              Nord Things Operations AI Assistant
            </h2>
            <p className={`text-xs ${t.muted}`}>
              Ask natural-language questions grounded strictly in live restaurant database records.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {quickChips.map((chip) => (
            <button
              key={chip}
              onClick={() => askAi(chip)}
              disabled={aiLoading}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${t.secondaryBtn}`}
            >
              <Sparkles className="h-3 w-3" /> {chip}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask about sales, low stock, expenses, popular dishes, or reservations..."
            className={`flex-1 rounded-lg px-3.5 py-2.5 text-xs ${t.input}`}
          />
          <button
            type="submit"
            disabled={aiLoading || !prompt.trim()}
            className={`rounded-lg px-5 py-2.5 text-xs font-medium disabled:opacity-50 ${t.primaryBtn}`}
          >
            {aiLoading ? "Analyzing..." : "Ask AI"}
          </button>
        </form>
      </div>

      <div className="space-y-3">
        {aiHistory.map((item, idx) => (
          <div key={idx} className={`rounded-xl p-5 ${t.card}`}>
            <p className={`text-xs font-semibold ${t.accentText}`}>Q: {item.query}</p>
            <p className={`mt-2 whitespace-pre-line text-sm leading-relaxed ${t.heading}`}>
              {item.answer}
            </p>
            {item.highlights && item.highlights.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {item.highlights.map((h, i) => (
                  <span key={i} className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${t.cardSubtle}`}>
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {aiHistory.length === 0 && (
          <div className={`rounded-xl p-8 text-center text-xs ${t.card} ${t.muted}`}>
            Click any insight chip above or ask a question to analyze live restaurant performance.
          </div>
        )}
      </div>
    </div>
  );
}
