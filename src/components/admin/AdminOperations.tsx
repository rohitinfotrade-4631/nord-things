"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";
import type {
  AdminOrder,
  ExpenseRecord,
  InventoryItem,
  InventoryLog,
  StaffMember,
} from "./AdminTypes";

interface Props {
  mode: "inventory" | "staff" | "expenses";
  theme: PanelTheme;
  inventory: InventoryItem[];
  inventoryLogs: InventoryLog[];
  staff: StaffMember[];
  expenses: ExpenseRecord[];
  orders: AdminOrder[];
  onInventoryChange: (items: InventoryItem[], logs?: InventoryLog[]) => void;
  onStaffChange: (staff: StaffMember[]) => void;
  onExpensesChange: (expenses: ExpenseRecord[]) => void;
}

export function AdminOperations({
  mode,
  theme,
  inventory,
  inventoryLogs,
  staff,
  expenses,
  orders,
  onInventoryChange,
  onStaffChange,
  onExpensesChange,
}: Props) {
  const t = getThemeTokens(theme);

  // Inventory form
  const [invName, setInvName] = useState("");
  const [invCat, setInvCat] = useState("Produce");
  const [invUnit, setInvUnit] = useState("kg");
  const [invStock, setInvStock] = useState("10");
  const [invMin, setInvMin] = useState("5");
  const [invCost, setInvCost] = useState("250");
  const [invSupplier, setInvSupplier] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Staff form
  const [stName, setStName] = useState("");
  const [stRole, setStRole] = useState("Chef");
  const [stPhone, setStPhone] = useState("");
  const [stEmail, setStEmail] = useState("");
  const [stShift, setStShift] = useState("Evening (4 PM – 12 AM)");

  // Expense form
  const [expTitle, setExpTitle] = useState("");
  const [expCat, setExpCat] = useState("Ingredients");
  const [expAmount, setExpAmount] = useState("");
  const [expMethod, setExpMethod] = useState("Bank Transfer");
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expNotes, setExpNotes] = useState("");

  const addInventory = async (e: FormEvent) => {
    e.preventDefault();
    if (!invName.trim()) return;
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: invName,
        category: invCat,
        unit: invUnit,
        current_stock: Number(invStock),
        min_stock: Number(invMin),
        cost_per_unit: Number(invCost),
        supplier_name: invSupplier,
      }),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      onInventoryChange([data.item, ...inventory]);
      setInvName("");
      setInvSupplier("");
    }
  };

  const adjustStock = async (id: string, delta: number, action: string) => {
    const res = await fetch("/api/admin/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, delta, action, note: `${action} from admin` }),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      onInventoryChange(
        inventory.map((it) => (it.id === id ? data.item : it)),
        data.log ? [data.log, ...inventoryLogs] : undefined
      );
    }
  };

  const deleteInventory = async (id: string) => {
    const res = await fetch(`/api/admin/inventory?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      onInventoryChange(inventory.filter((i) => i.id !== id));
      setConfirmDeleteId(null);
    }
  };

  const addStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (!stName.trim()) return;
    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: stName,
        role: stRole,
        phone: stPhone,
        email: stEmail,
        shift: stShift,
      }),
    });
    const data = await res.json();
    if (res.ok && data.member) {
      onStaffChange([data.member, ...staff]);
      setStName("");
      setStPhone("");
      setStEmail("");
    }
  };

  const updateStaff = async (id: string, patch: Record<string, unknown>) => {
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    const data = await res.json();
    if (res.ok && data.member) {
      onStaffChange(staff.map((m) => (m.id === id ? data.member : m)));
    }
  };

  const deleteStaff = async (id: string) => {
    const res = await fetch(`/api/admin/staff?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      onStaffChange(staff.filter((m) => m.id !== id));
      setConfirmDeleteId(null);
    }
  };

  const addExpense = async (e: FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !expAmount) return;
    const res = await fetch("/api/admin/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: expTitle,
        category: expCat,
        amount: Number(expAmount),
        payment_method: expMethod,
        expense_date: expDate,
        notes: expNotes,
      }),
    });
    const data = await res.json();
    if (res.ok && data.expense) {
      onExpensesChange([data.expense, ...expenses]);
      setExpTitle("");
      setExpAmount("");
      setExpNotes("");
    }
  };

  const deleteExpense = async (id: string) => {
    const res = await fetch(`/api/admin/expenses?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      onExpensesChange(expenses.filter((x) => x.id !== id));
      setConfirmDeleteId(null);
    }
  };

  if (mode === "inventory") {
    const lowStock = inventory.filter((i) => i.current_stock <= i.min_stock);
    return (
      <div className="space-y-6">
        {lowStock.length > 0 && (
          <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-500">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>{lowStock.length}</strong> ingredient(s) are running low:{" "}
              {lowStock.map((l) => l.name).join(", ")}.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form onSubmit={addInventory} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
            <h2 className={`text-sm font-semibold ${t.heading}`}>Add Ingredient / Stock</h2>
            <input value={invName} onChange={(e) => setInvName(e.target.value)} placeholder="Ingredient name *" required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
            <div className="grid grid-cols-2 gap-2">
              <input value={invCat} onChange={(e) => setInvCat(e.target.value)} placeholder="Category" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <input value={invUnit} onChange={(e) => setInvUnit(e.target.value)} placeholder="Unit (kg, L, pcs)" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <input type="number" step="0.1" value={invStock} onChange={(e) => setInvStock(e.target.value)} placeholder="Current stock" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <input type="number" step="0.1" value={invMin} onChange={(e) => setInvMin(e.target.value)} placeholder="Min alert level" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={invCost} onChange={(e) => setInvCost(e.target.value)} placeholder="Cost/unit ₹" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <input value={invSupplier} onChange={(e) => setInvSupplier(e.target.value)} placeholder="Supplier name" className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
            </div>
            <button type="submit" className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium ${t.primaryBtn}`}>
              <Plus className="h-3.5 w-3.5" /> Add Ingredient
            </button>
          </form>

          <div className={`rounded-xl overflow-hidden lg:col-span-2 ${t.card}`}>
            <div className={`border-b px-5 py-3.5 ${t.border}`}>
              <h2 className={`text-sm font-semibold ${t.heading}`}>Stock Levels & Adjustments</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className={t.tableHead}>
                  <tr>
                    <th className="px-4 py-3">Ingredient</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Quick Adjust</th>
                    <th className="px-4 py-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((it) => {
                    const isLow = it.current_stock <= it.min_stock;
                    return (
                      <tr key={it.id} className={t.tableRow}>
                        <td className="px-4 py-3">
                          <p className={`font-semibold ${t.heading}`}>{it.name}</p>
                          <p className={`text-[11px] ${t.muted}`}>{it.category} • ₹{it.cost_per_unit}/{it.unit}</p>
                        </td>
                        <td className="px-4 py-3">{it.supplier_name || "—"}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${isLow ? "bg-rose-500/15 text-rose-500" : "bg-emerald-500/15 text-emerald-500"}`}>
                            {it.current_stock} {it.unit}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <button onClick={() => adjustStock(it.id, 5, "restock")} className={`rounded px-2 py-1 text-[10px] font-medium ${t.secondaryBtn}`}>
                              +5 Restock
                            </button>
                            <button onClick={() => adjustStock(it.id, -1, "consume")} className={`rounded px-2 py-1 text-[10px] font-medium ${t.secondaryBtn}`}>
                              -1 Use
                            </button>
                            <button onClick={() => adjustStock(it.id, -1, "wastage")} className="rounded bg-rose-500/15 px-2 py-1 text-[10px] font-medium text-rose-500">
                              -1 Waste
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {confirmDeleteId === it.id ? (
                            <button onClick={() => deleteInventory(it.id)} className="rounded bg-rose-600 px-2 py-1 text-[10px] text-white">
                              Confirm
                            </button>
                          ) : (
                            <button onClick={() => setConfirmDeleteId(it.id)} className="text-rose-500 p-1">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Inventory History */}
        <div className={`rounded-xl p-5 ${t.card}`}>
          <h3 className={`mb-3 text-sm font-semibold ${t.heading}`}>Recent Stock Movement & Wastage Log</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {inventoryLogs.slice(0, 9).map((l) => (
              <div key={l.id} className={`flex items-center justify-between rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                <div>
                  <p className={`font-semibold ${t.heading}`}>{l.item_name}</p>
                  <p className={`text-[11px] capitalize ${t.muted}`}>{l.action} • {new Date(l.created_at).toLocaleDateString("en-IN")}</p>
                </div>
                <span className={`font-bold ${l.quantity_delta >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {l.quantity_delta >= 0 ? `+${l.quantity_delta}` : l.quantity_delta}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === "staff") {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={addStaff} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
          <h2 className={`text-sm font-semibold ${t.heading}`}>Add Team Member</h2>
          <input value={stName} onChange={(e) => setStName(e.target.value)} placeholder="Full Name *" required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <select value={stRole} onChange={(e) => setStRole(e.target.value)} className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}>
            <option value="Head Chef">Head Chef</option>
            <option value="Sous Chef">Sous Chef</option>
            <option value="Barista">Barista</option>
            <option value="Server">Server</option>
            <option value="Floor Manager">Floor Manager</option>
            <option value="Cashier">Cashier</option>
          </select>
          <input value={stPhone} onChange={(e) => setStPhone(e.target.value)} placeholder="Phone Number" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input value={stEmail} onChange={(e) => setStEmail(e.target.value)} placeholder="Email Address" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <input value={stShift} onChange={(e) => setStShift(e.target.value)} placeholder="Shift Timing" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <button type="submit" className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium ${t.primaryBtn}`}>
            <Plus className="h-3.5 w-3.5" /> Add Staff Profile
          </button>
        </form>

        <div className={`rounded-xl overflow-hidden lg:col-span-2 ${t.card}`}>
          <div className={`border-b px-5 py-3.5 ${t.border}`}>
            <h2 className={`text-sm font-semibold ${t.heading}`}>Staff Profiles, Shifts & Attendance</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Role & Shift</th>
                  <th className="px-4 py-3">Attendance</th>
                  <th className="px-4 py-3">Access</th>
                  <th className="px-4 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((m) => (
                  <tr key={m.id} className={t.tableRow}>
                    <td className="px-4 py-3">
                      <p className={`font-semibold ${t.heading}`}>{m.name}</p>
                      <p className={`text-[11px] ${t.muted}`}>{m.phone || m.email || "—"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className={t.heading}>{m.role}</p>
                      <p className={`text-[11px] ${t.muted}`}>{m.shift}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={m.attendance_status}
                        onChange={(e) => updateStaff(m.id, { attendance_status: e.target.value })}
                        className={`rounded px-2 py-1 text-[11px] ${t.input}`}
                      >
                        <option value="present">Present</option>
                        <option value="late">Late</option>
                        <option value="absent">Absent</option>
                        <option value="off">Day Off</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => updateStaff(m.id, { is_active: m.is_active ? 0 : 1 })}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${m.is_active ? "bg-emerald-500/15 text-emerald-500" : "bg-slate-500/15 text-slate-400"}`}
                      >
                        {m.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {confirmDeleteId === m.id ? (
                        <button onClick={() => deleteStaff(m.id)} className="rounded bg-rose-600 px-2 py-1 text-[10px] text-white">
                          Confirm
                        </button>
                      ) : (
                        <button onClick={() => setConfirmDeleteId(m.id)} className="text-rose-500 p-1">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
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

  // Expenses Mode
  const totalRevenue = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netProfit = totalRevenue - totalExpenses;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase ${t.muted}`}>Total Revenue</p>
          <p className={`mt-2 text-2xl font-bold ${t.heading}`}>₹{totalRevenue.toLocaleString("en-IN")}</p>
        </div>
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase ${t.muted}`}>Total Expenses</p>
          <p className="mt-2 text-2xl font-bold text-rose-500">₹{totalExpenses.toLocaleString("en-IN")}</p>
        </div>
        <div className={`rounded-xl p-5 ${t.card}`}>
          <p className={`text-xs uppercase ${t.muted}`}>Net Operating Balance</p>
          <p className={`mt-2 text-2xl font-bold ${netProfit >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
            ₹{netProfit.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={addExpense} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
          <h2 className={`text-sm font-semibold ${t.heading}`}>Record Expense</h2>
          <input value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Expense Title *" required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <div className="grid grid-cols-2 gap-2">
            <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className={`rounded-lg px-3 py-2 text-xs ${t.input}`}>
              <option value="Ingredients">Ingredients</option>
              <option value="Utilities">Utilities</option>
              <option value="Payroll">Payroll</option>
              <option value="Rent & Maintenance">Rent & Maintenance</option>
              <option value="Marketing">Marketing</option>
            </select>
            <input type="number" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} placeholder="Amount ₹ *" required className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={expMethod} onChange={(e) => setExpMethod(e.target.value)} className={`rounded-lg px-3 py-2 text-xs ${t.input}`}>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Corporate Card">Corporate Card</option>
            </select>
            <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className={`rounded-lg px-3 py-2 text-xs ${t.input}`} />
          </div>
          <input value={expNotes} onChange={(e) => setExpNotes(e.target.value)} placeholder="Notes (optional)" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
          <button type="submit" className={`w-full rounded-lg py-2.5 text-xs font-medium ${t.primaryBtn}`}>
            Save Expense
          </button>
        </form>

        <div className={`rounded-xl overflow-hidden lg:col-span-2 ${t.card}`}>
          <div className={`border-b px-5 py-3.5 ${t.border}`}>
            <h2 className={`text-sm font-semibold ${t.heading}`}>Expense Ledger</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={t.tableHead}>
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((ex) => (
                  <tr key={ex.id} className={t.tableRow}>
                    <td className="px-4 py-3">
                      <p className={`font-semibold ${t.heading}`}>{ex.title}</p>
                      <p className={`text-[11px] ${t.muted}`}>{ex.payment_method}</p>
                    </td>
                    <td className="px-4 py-3">{ex.category}</td>
                    <td className="px-4 py-3">{ex.expense_date}</td>
                    <td className="px-4 py-3 font-semibold text-rose-500">₹{ex.amount.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 text-right">
                      {confirmDeleteId === ex.id ? (
                        <button onClick={() => deleteExpense(ex.id)} className="rounded bg-rose-600 px-2 py-1 text-[10px] text-white">
                          Confirm
                        </button>
                      ) : (
                        <button onClick={() => setConfirmDeleteId(ex.id)} className="text-rose-500 p-1">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
