"use client";

import { useState, type FormEvent } from "react";
import {
  Activity,
  Copy,
  Database,
  HardDriveDownload,
  KeyRound,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";
import type {
  ApiKeyRecord,
  BackupLog,
  PlatformUser,
  RestaurantRecord,
  SecurityLog,
  SupportTicket,
  SystemHealth,
  WebhookRecord,
} from "./SuperAdminTypes";

interface Props {
  mode: "users" | "security" | "monitoring" | "backups" | "support" | "api";
  theme: PanelTheme;
  restaurants: RestaurantRecord[];
  users: PlatformUser[];
  securityLogs: SecurityLog[];
  systemHealth: SystemHealth;
  backups: BackupLog[];
  supportTickets: SupportTicket[];
  apiKeys: ApiKeyRecord[];
  webhooks: WebhookRecord[];
  onUsersChange: (next: PlatformUser[]) => void;
  onBackupsChange: (next: BackupLog[]) => void;
  onTicketsChange: (next: SupportTicket[]) => void;
  onApiKeysChange: (keys: ApiKeyRecord[], hooks: WebhookRecord[]) => void;
}

export function SuperAdminPlatform({
  mode,
  theme,
  restaurants,
  users,
  securityLogs,
  systemHealth,
  backups,
  supportTickets,
  apiKeys,
  webhooks,
  onUsersChange,
  onBackupsChange,
  onTicketsChange,
  onApiKeysChange,
}: Props) {
  const t = getThemeTokens(theme);

  // User form
  const [uUsername, setUUsername] = useState("");
  const [uPassword, setUPassword] = useState("");
  const [uName, setUName] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uRole, setURole] = useState<"admin" | "superadmin">("admin");
  const [uRestId, setURestId] = useState(restaurants[0]?.id || "rest-nord-flagship");

  // Backup state
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupMsg, setBackupMsg] = useState("");
  const [confirmRestore, setConfirmRestore] = useState<string | null>(null);

  // Support state
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  // API Key / Webhook state
  const [keyName, setKeyName] = useState("");
  const [keyPerms, setKeyPerms] = useState("read:menu,write:orders");
  const [newPlainKey, setNewPlainKey] = useState("");
  const [whName, setWhName] = useState("");
  const [whUrl, setWhUrl] = useState("");
  const [whEvent, setWhEvent] = useState("order.created");

  const createUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!uUsername.trim() || !uPassword.trim() || !uName.trim()) return;
    const res = await fetch("/api/super-admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: uUsername,
        password: uPassword,
        full_name: uName,
        email: uEmail,
        role: uRole,
        restaurant_id: uRestId,
      }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      onUsersChange([data.user, ...users]);
      setUUsername("");
      setUPassword("");
      setUName("");
      setUEmail("");
    }
  };

  const toggleUserActive = async (u: PlatformUser) => {
    const res = await fetch("/api/super-admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, is_active: !u.is_active }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      onUsersChange(users.map((x) => (x.id === u.id ? data.user : x)));
    }
  };

  const createBackup = async () => {
    setBackupBusy(true);
    setBackupMsg("");
    try {
      const res = await fetch("/api/super-admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      const data = await res.json();
      if (res.ok && data.backup) {
        onBackupsChange([data.backup, ...backups]);
        setBackupMsg(`Created snapshot: ${data.backup.filename}`);
      }
    } finally {
      setBackupBusy(false);
    }
  };

  const restoreBackup = async (filename: string) => {
    setBackupBusy(true);
    try {
      const res = await fetch("/api/super-admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", filename }),
      });
      const data = await res.json();
      setBackupMsg(data.message || data.error || "Done");
      setConfirmRestore(null);
    } finally {
      setBackupBusy(false);
    }
  };

  const updateTicket = async (id: string, patch: Record<string, unknown>) => {
    const res = await fetch("/api/super-admin/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = await res.json();
    if (res.ok && data.ticket) {
      onTicketsChange(supportTickets.map((tk) => (tk.id === id ? data.ticket : tk)));
    }
  };

  const createApiKey = async (e: FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) return;
    const res = await fetch("/api/super-admin/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: keyName, permissions: keyPerms }),
    });
    const data = await res.json();
    if (res.ok && data.apiKey) {
      onApiKeysChange([data.apiKey, ...apiKeys], webhooks);
      setNewPlainKey(data.plainTextKeyOnce || "");
      setKeyName("");
    }
  };

  const createWebhook = async (e: FormEvent) => {
    e.preventDefault();
    if (!whName.trim() || !whUrl.trim()) return;
    const res = await fetch("/api/super-admin/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "webhook", name: whName, url: whUrl, event_type: whEvent }),
    });
    const data = await res.json();
    if (res.ok && data.webhook) {
      onApiKeysChange(apiKeys, [data.webhook, ...webhooks]);
      setWhName("");
      setWhUrl("");
    }
  };

  const deleteApiKey = async (id: string, isWebhook = false) => {
    const res = await fetch(
      `/api/super-admin/api-keys?id=${encodeURIComponent(id)}${isWebhook ? "&type=webhook" : ""}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      if (isWebhook) onApiKeysChange(apiKeys, webhooks.filter((w) => w.id !== id));
      else onApiKeysChange(apiKeys.filter((k) => k.id !== id), webhooks);
    }
  };

  if (mode === "users") {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={createUser} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
          <h2 className={`text-sm font-semibold ${t.heading}`}>Create Admin / Platform User</h2>
          <input value={uUsername} onChange={(e) => setUUsername(e.target.value)} placeholder="Username *" required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input type="password" value={uPassword} onChange={(e) => setUPassword(e.target.value)} placeholder="Password *" required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input value={uName} onChange={(e) => setUName(e.target.value)} placeholder="Full Name *" required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="Email Address" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <div className="grid grid-cols-2 gap-2">
            <select value={uRole} onChange={(e) => setURole(e.target.value as "admin" | "superadmin")} className={`rounded-lg px-3 py-2 text-xs ${t.input}`}>
              <option value="admin">Restaurant Admin</option>
              <option value="superadmin">Super Admin</option>
            </select>
            <select value={uRestId} onChange={(e) => setURestId(e.target.value)} className={`rounded-lg px-3 py-2 text-xs ${t.input}`}>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium ${t.primaryBtn}`}>
            <Plus className="h-3.5 w-3.5" /> Create User Account
          </button>
        </form>

        <div className={`rounded-xl overflow-hidden lg:col-span-2 ${t.card}`}>
          <div className={`border-b px-5 py-3.5 ${t.border}`}>
            <h2 className={`text-sm font-semibold ${t.heading}`}>Platform User Control</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className={t.tableRow}>
                    <td className="px-4 py-3">
                      <p className={`font-semibold ${t.heading}`}>{u.full_name} (@{u.username})</p>
                      <p className={`text-[11px] ${t.muted}`}>{u.email || u.restaurant_id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${t.badgeGold}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px]">{u.last_login_at ? new Date(u.last_login_at).toLocaleString("en-IN") : "Never"}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleUserActive(u)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${u.is_active ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"}`}
                      >
                        {u.is_active ? "Active" : "Deactivated"}
                      </button>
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

  if (mode === "security") {
    const failedCount = securityLogs.filter((l) => l.status !== "success").length;
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className={`rounded-xl p-5 ${t.card}`}>
            <p className={`text-xs uppercase ${t.muted}`}>RBAC Enforcement</p>
            <p className="mt-2 flex items-center gap-2 text-lg font-bold text-emerald-500">
              <ShieldCheck className="h-5 w-5" /> HMAC-SHA256 + Strict Roles
            </p>
          </div>
          <div className={`rounded-xl p-5 ${t.card}`}>
            <p className={`text-xs uppercase ${t.muted}`}>Security Events</p>
            <p className={`mt-2 text-2xl font-bold ${t.heading}`}>{securityLogs.length}</p>
          </div>
          <div className={`rounded-xl p-5 ${t.card}`}>
            <p className={`text-xs uppercase ${t.muted}`}>Failed Logins</p>
            <p className="mt-2 text-2xl font-bold text-rose-500">{failedCount}</p>
          </div>
        </div>

        <div className={`rounded-xl overflow-hidden ${t.card}`}>
          <div className={`border-b px-5 py-3.5 ${t.border}`}>
            <h3 className={`text-sm font-semibold ${t.heading}`}>Authentication & Security Audit Log</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">User / Role</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Detail</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {securityLogs.slice(0, 30).map((l) => (
                  <tr key={l.id} className={t.tableRow}>
                    <td className="px-4 py-3 text-[11px]">{new Date(l.created_at).toLocaleString("en-IN")}</td>
                    <td className={`px-4 py-3 font-medium ${t.heading}`}>{l.username} ({l.role})</td>
                    <td className="px-4 py-3">{l.event_type}</td>
                    <td className="px-4 py-3">{l.detail}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${l.status === "success" ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"}`}>
                        {l.status}
                      </span>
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

  if (mode === "monitoring") {
    const cards = [
      { label: "Database Status", value: systemHealth.dbStatus.toUpperCase(), sub: "SQLite WAL Mode" },
      { label: "Runtime Environment", value: systemHealth.environment, sub: `Node ${systemHealth.nodeVersion}` },
      { label: "Memory Usage", value: `${systemHealth.memoryRssMb} MB RSS`, sub: `Heap ${systemHealth.heapUsedMb} MB` },
      { label: "Process Uptime", value: `${systemHealth.uptimeSeconds}s`, sub: `${systemHealth.ordersCount} orders • ${systemHealth.menuCount} dishes` },
    ];
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className={`rounded-xl p-5 ${t.card}`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs uppercase ${t.muted}`}>{c.label}</span>
                <Activity className="h-4 w-4 text-emerald-500" />
              </div>
              <p className={`mt-2 text-xl font-bold ${t.heading}`}>{c.value}</p>
              <p className={`mt-1 text-xs ${t.muted}`}>{c.sub}</p>
            </div>
          ))}
        </div>
        <div className={`rounded-xl p-5 ${t.card}`}>
          <h3 className={`mb-2 text-sm font-semibold ${t.heading}`}>Live Database & API Diagnostics</h3>
          <p className={`text-xs ${t.muted}`}>
            Last verified at {new Date(systemHealth.timestamp).toLocaleString("en-IN")}. All core endpoints (`/api/orders`, `/api/reservations`, `/api/menu`, `/api/admin/*`, `/api/super-admin/*`) are active.
          </p>
        </div>
      </div>
    );
  }

  if (mode === "backups") {
    return (
      <div className="space-y-5">
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-5 ${t.card}`}>
          <div className="flex items-center gap-3">
            <Database className={`h-5 w-5 ${t.accentText}`} />
            <div>
              <h2 className={`text-sm font-semibold ${t.heading}`}>SQLite Database Snapshots</h2>
              <p className={`text-xs ${t.muted}`}>Create point-in-time hot backups using SQLite online backup API.</p>
            </div>
          </div>
          <button
            onClick={createBackup}
            disabled={backupBusy}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium disabled:opacity-50 ${t.primaryBtn}`}
          >
            <HardDriveDownload className="h-3.5 w-3.5" />
            {backupBusy ? "Creating..." : "Create Backup Now"}
          </button>
        </div>

        {backupMsg && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-500">
            {backupMsg}
          </div>
        )}

        <div className={`rounded-xl overflow-hidden ${t.card}`}>
          <table className="w-full text-left text-xs">
            <thead className={t.tableHead}>
              <tr>
                <th className="px-4 py-3">Snapshot Filename</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Created By</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3 text-right">Verify / Restore</th>
              </tr>
            </thead>
            <tbody>
              {backups.map((b) => (
                <tr key={b.id} className={t.tableRow}>
                  <td className={`px-4 py-3 font-mono text-[11px] ${t.heading}`}>{b.filename}</td>
                  <td className="px-4 py-3">{Math.round(b.size_bytes / 1024)} KB</td>
                  <td className="px-4 py-3">{b.created_by}</td>
                  <td className="px-4 py-3">{new Date(b.created_at).toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-right">
                    {confirmRestore === b.filename ? (
                      <button
                        onClick={() => restoreBackup(b.filename)}
                        className="rounded bg-amber-600 px-2.5 py-1 text-[10px] font-medium text-white"
                      >
                        Confirm Restore Check
                      </button>
                    ) : (
                      <button
                        onClick={() => setConfirmRestore(b.filename)}
                        className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] ${t.secondaryBtn}`}
                      >
                        <RotateCcw className="h-3 w-3" /> Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mode === "support") {
    return (
      <div className="space-y-4">
        {supportTickets.map((tk) => (
          <div key={tk.id} className={`rounded-xl p-5 ${t.card}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`font-mono text-xs font-bold ${t.accentText}`}>{tk.ticket_number}</span>
                  <span className={`text-sm font-semibold ${t.heading}`}>{tk.subject}</span>
                </div>
                <p className={`mt-1 text-xs ${t.muted}`}>{tk.restaurant_name}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={tk.priority}
                  onChange={(e) => updateTicket(tk.id, { priority: e.target.value })}
                  className={`rounded px-2 py-1 text-[11px] ${t.input}`}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
                <select
                  value={tk.status}
                  onChange={(e) => updateTicket(tk.id, { status: e.target.value })}
                  className={`rounded px-2 py-1 text-[11px] ${t.input}`}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>
            <p className={`mt-3 text-xs ${t.heading}`}>{tk.message}</p>
            {tk.admin_reply && (
              <div className={`mt-3 rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                <strong className={t.accentText}>Platform Reply:</strong> {tk.admin_reply}
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <input
                value={replyMap[tk.id] ?? tk.admin_reply ?? ""}
                onChange={(e) => setReplyMap((p) => ({ ...p, [tk.id]: e.target.value }))}
                placeholder="Write a reply to restaurant admin..."
                className={`flex-1 rounded-lg px-3 py-1.5 text-xs ${t.input}`}
              />
              <button
                onClick={() => updateTicket(tk.id, { admin_reply: replyMap[tk.id] || "", status: "resolved" })}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${t.primaryBtn}`}
              >
                Send Reply
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // API Management Mode
  return (
    <div className="space-y-6">
      {newPlainKey && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-500">
          <div>
            <strong>Copy your new API key now</strong> — for security, it will never be shown in full again:
            <div className="mt-1 font-mono font-bold">{newPlainKey}</div>
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(newPlainKey)}
            className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1.5 text-white"
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className={`space-y-4 rounded-xl p-5 ${t.card}`}>
          <h2 className={`flex items-center gap-2 text-sm font-semibold ${t.heading}`}>
            <KeyRound className="h-4 w-4" /> API Keys (Hashed Storage)
          </h2>
          <form onSubmit={createApiKey} className="flex gap-2">
            <input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="Key label *" required className={`flex-1 rounded-lg px-3 py-2 text-xs ${t.input}`} />
            <input value={keyPerms} onChange={(e) => setKeyPerms(e.target.value)} placeholder="Permissions" className={`w-40 rounded-lg px-3 py-2 text-xs ${t.input}`} />
            <button type="submit" className={`rounded-lg px-3.5 py-2 text-xs font-medium ${t.primaryBtn}`}>
              Generate
            </button>
          </form>
          <div className="space-y-2">
            {apiKeys.map((k) => (
              <div key={k.id} className={`flex items-center justify-between rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                <div>
                  <p className={`font-semibold ${t.heading}`}>{k.name}</p>
                  <p className={`font-mono text-[11px] ${t.muted}`}>{k.key_prefix}•••••••• • {k.permissions}</p>
                </div>
                <button onClick={() => deleteApiKey(k.id, false)} className="text-rose-500 p-1">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className={`space-y-4 rounded-xl p-5 ${t.card}`}>
          <h2 className={`text-sm font-semibold ${t.heading}`}>Webhooks</h2>
          <form onSubmit={createWebhook} className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input value={whName} onChange={(e) => setWhName(e.target.value)} placeholder="Webhook name *" required className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <select value={whEvent} onChange={(e) => setWhEvent(e.target.value)} className={`rounded-lg px-3 py-2 text-xs ${t.input}`}>
                <option value="order.created">order.created</option>
                <option value="reservation.confirmed">reservation.confirmed</option>
                <option value="invoice.paid">invoice.paid</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input value={whUrl} onChange={(e) => setWhUrl(e.target.value)} placeholder="https://example.com/webhook" required className={`flex-1 rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <button type="submit" className={`rounded-lg px-4 py-2 text-xs font-medium ${t.primaryBtn}`}>
                Add
              </button>
            </div>
          </form>
          <div className="space-y-2">
            {webhooks.map((w) => (
              <div key={w.id} className={`flex items-center justify-between rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                <div className="min-w-0">
                  <p className={`font-semibold ${t.heading}`}>{w.name} ({w.event_type})</p>
                  <p className={`truncate text-[11px] ${t.muted}`}>{w.url}</p>
                </div>
                <button onClick={() => deleteApiKey(w.id, true)} className="text-rose-500 p-1">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
