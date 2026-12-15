"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  ConciergeBell,
  ExternalLink,
  Eye,
  FolderKanban,
  LayoutTemplate,
  LogOut,
  Monitor,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Save,
  ShoppingBag,
  Smartphone,
  Trash2,
  Upload,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import {
  normalizeVariation,
  type Category,
  type CmsConfig,
  type CustomizationOption,
  type MenuItem,
  type OrderRecord,
  type OrderStatus,
  type ReservationRecord,
  type ReservationStatus,
  type SizeOption,
} from "@/types";
import { formatINR } from "@/context/CartContext";
import { NordLogo } from "./Logo";
import { AVAILABLE_ICONS, LuxuryIcon } from "./LuxuryIcon";
import { QrGeneratorPanel } from "./QrGeneratorPanel";
import { TableBillingPanel } from "./TableBillingPanel";

interface AdminDashboardClientProps {
  initialCategories: Category[];
  initialItems: MenuItem[];
  initialOrders: OrderRecord[];
  initialReservations: ReservationRecord[];
  initialWhatsapp: string;
  initialCms: CmsConfig;
}

function serializeSizes(sizes: SizeOption[]): string {
  return sizes.map((s) => `${s.label}:${s.priceDelta}`).join(", ");
}

function parseSizes(raw: string): SizeOption[] {
  return raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const [label, delta] = p.split(":");
      return { label: (label || "").trim(), priceDelta: Number(delta || 0) || 0 };
    })
    .filter((s) => s.label);
}

function serializeAddons(addons: CustomizationOption[]): string {
  return addons.map((a) => `${a.label}:${a.price}`).join(", ");
}

function parseAddons(raw: string): CustomizationOption[] {
  return raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const [label, price] = p.split(":");
      return { label: (label || "").trim(), price: Number(price || 0) || 0 };
    })
    .filter((a) => a.label);
}

function serializeVariations(vars: MenuItem["variations"]): string {
  return vars
    .map((v) => {
      const n = normalizeVariation(v);
      return `${n.label}:${n.priceDelta}`;
    })
    .join(", ");
}

function parseVariations(raw: string): { label: string; priceDelta: number }[] {
  return raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => normalizeVariation(p))
    .filter((v) => v.label);
}

export function AdminDashboardClient({
  initialCategories,
  initialItems,
  initialOrders,
  initialReservations,
  initialWhatsapp,
  initialCms,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<
    "items" | "categories" | "cms" | "watch" | "orders" | "reservations" | "qr" | "billing"
  >("cms");

  const [resSection, setResSection] = useState<
    "upcoming" | "ongoing" | "completed" | "cancelled" | "all"
  >("upcoming");
  const [orderSection, setOrderSection] = useState<
    "all" | "pending" | "preparing" | "ready" | "completed" | "cancelled"
  >("all");

  const [watchPath, setWatchPath] = useState("/");
  const [watchMode, setWatchMode] = useState<"desktop" | "mobile">("desktop");
  const [watchKey, setWatchKey] = useState(0);

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [items, setItems] = useState<MenuItem[]>(initialItems);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [reservations, setReservations] =
    useState<ReservationRecord[]>(initialReservations);
  const [whatsappNumber, setWhatsappNumber] = useState(initialWhatsapp);
  const [cms, setCms] = useState<CmsConfig>(initialCms);
  const [toast, setToast] = useState("");

  // Category Form State
  const [catForm, setCatForm] = useState({
    id: "",
    name: "",
    description: "",
    image_url: "/images/hero-interior.jpg",
    icon: "UtensilsCrossed",
    is_active: true,
  });

  // Food Item Form State
  const [itemForm, setItemForm] = useState({
    id: "",
    category_id: initialCategories[0]?.id || "",
    name: "",
    description: "",
    full_description: "",
    price: 490,
    image_url: "/images/story-beef.jpg",
    is_veg: true,
    is_bestseller: false,
    is_chef_special: false,
    is_available: true,
    prep_time: "15 mins",
    calories: "420 kcal",
    sizesText: "Regular:0, Large:150",
    variationsText: "Classic:0, Spicy:40",
    addonsText: "Extra Truffle:180",
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const handleUpload = async (file: File, onSuccess: (url: string) => void) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && data.url) {
      onSuccess(data.url);
      notify("Image uploaded");
    } else {
      notify(data.error || "Upload failed");
    }
  };

  // --- Category Actions ---
  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = Boolean(catForm.id);
    const res = await fetch("/api/categories", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(catForm),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Error saving category");
      return;
    }
    if (isEdit) {
      setCategories((prev) =>
        prev.map((c) => (c.id === data.category.id ? data.category : c))
      );
      notify("Category updated");
    } else {
      setCategories((prev) => [...prev, data.category]);
      notify("Category created");
    }
    setCatForm({
      id: "",
      name: "",
      description: "",
      image_url: "/images/hero-interior.jpg",
      icon: "UtensilsCrossed",
      is_active: true,
    });
  };

  const deleteCategory = async (id: string) => {
    if (!confirm("Delete this category and all items in it?")) return;
    const res = await fetch(`/api/categories?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setItems((prev) => prev.filter((i) => i.category_id !== id));
      notify("Category deleted");
    }
  };

  const toggleCategoryActive = async (cat: Category) => {
    const res = await fetch("/api/categories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cat.id, is_active: !cat.is_active }),
    });
    const data = await res.json();
    if (res.ok) {
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? data.category : c))
      );
      notify(`Category ${data.category.is_active ? "enabled" : "hidden"}`);
    }
  };

  const moveCategory = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    const reordered = next.map((c, idx) => ({ ...c, display_order: idx + 1 }));
    setCategories(reordered);

    await fetch("/api/categories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order: reordered.map((c) => ({ id: c.id, display_order: c.display_order })),
      }),
    });
    notify("Category order saved");
  };

  // --- Food Item Actions ---
  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = Boolean(itemForm.id);
    const payload = {
      id: itemForm.id || undefined,
      category_id: itemForm.category_id,
      name: itemForm.name,
      description: itemForm.description,
      full_description: itemForm.full_description,
      price: itemForm.price,
      image_url: itemForm.image_url,
      is_veg: itemForm.is_veg,
      is_bestseller: itemForm.is_bestseller,
      is_chef_special: itemForm.is_chef_special,
      is_available: itemForm.is_available,
      prep_time: itemForm.prep_time,
      calories: itemForm.calories,
      sizes: parseSizes(itemForm.sizesText),
      variations: parseVariations(itemForm.variationsText),
      customizations: parseAddons(itemForm.addonsText),
    };

    const res = await fetch("/api/items", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Error saving food item");
      return;
    }
    if (isEdit) {
      setItems((prev) => prev.map((i) => (i.id === data.item.id ? data.item : i)));
      notify("Dish updated");
    } else {
      setItems((prev) => [data.item, ...prev]);
      notify("Dish added");
    }
    setItemForm({
      id: "",
      category_id: categories[0]?.id || "",
      name: "",
      description: "",
      full_description: "",
      price: 490,
      image_url: "/images/story-beef.jpg",
      is_veg: true,
      is_bestseller: false,
      is_chef_special: false,
      is_available: true,
      prep_time: "15 mins",
      calories: "420 kcal",
      sizesText: "Regular:0, Large:150",
      variationsText: "Classic:0, Spicy:40",
      addonsText: "Extra Truffle:180",
    });
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Delete this menu item?")) return;
    const res = await fetch(`/api/items?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.id !== id));
      notify("Dish deleted");
    }
  };

  const quickToggleItem = async (
    item: MenuItem,
    field: "is_available" | "is_bestseller" | "is_veg"
  ) => {
    const res = await fetch("/api/items", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, [field]: !item[field] }),
    });
    const data = await res.json();
    if (res.ok) {
      setItems((prev) => prev.map((i) => (i.id === item.id ? data.item : i)));
      notify("Dish updated");
    }
  };

  // --- Orders & Reservations ---
  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
      notify(`Order marked ${status}`);
    }
  };

  const updateReservationStatus = async (id: string, status: ReservationStatus) => {
    const res = await fetch("/api/reservations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (res.ok) {
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? data.reservation : r))
      );
      notify(`Reservation marked ${status}`);
    }
  };

  // --- Full Site CMS Save ---
  const saveAllCms = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ whatsappNumber, cms }),
    });
    const data = await res.json();
    if (res.ok) {
      setWhatsappNumber(data.whatsappNumber);
      setCms(data.cms);
      notify("All CMS changes published live!");
    } else {
      notify(data.error || "Failed to save CMS");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#070606] text-[#F7F3EB]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#110F0E]/90 backdrop-blur-xl border-b border-[#D4A857]/20 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <NordLogo brandName={cms.brand.name} tagline={cms.brand.tagline} />
            <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-[#D4A857]/15 border border-[#D4A857]/30 text-[10px] uppercase tracking-[0.22em] text-[#D4A857]">
              Complete CMS Console
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/reception"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#D4A857]/30 text-xs uppercase tracking-[0.16em] text-[#D4A857] hover:bg-[#1E1612]"
            >
              <ConciergeBell className="w-3.5 h-3.5" />
              Reception Desk
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#D4A857]/30 text-xs uppercase tracking-[0.16em] text-[#F3E6CE] hover:bg-[#1E1612]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Live Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E1612] border border-rose-500/30 text-xs uppercase tracking-[0.16em] text-rose-300 hover:bg-rose-950/40 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.18em] shadow-xl">
          {toast}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Categories", value: categories.length },
            { label: "Menu Dishes", value: items.length },
            { label: "Orders", value: orders.length },
            { label: "Reservations", value: reservations.length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-5 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15"
            >
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#B8AD9E]">
                {stat.label}
              </p>
              <p className="mt-1 font-serif text-3xl text-[#D4A857]">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-8 border-b border-[#D4A857]/15">
          {[
            { id: "cms", label: "Complete Site CMS", icon: LayoutTemplate },
            { id: "watch", label: "Live Watch View", icon: Eye },
            { id: "items", label: "Food Items", icon: UtensilsCrossed },
            { id: "categories", label: "Categories & Icons", icon: FolderKanban },
            { id: "reservations", label: "Reservations", icon: CalendarDays },
            { id: "billing", label: "Table Billing", icon: Receipt },
            { id: "orders", label: "Orders & History", icon: ShoppingBag },
            { id: "qr", label: "QR Menu Code", icon: QrCode },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] shrink-0 transition-all cursor-pointer ${
                  active
                    ? "bg-[#D4A857] text-[#070606] font-semibold"
                    : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/15 hover:text-[#F7F3EB]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* CATEGORIES TAB */}
        {tab === "categories" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={saveCategory}
              className="lg:col-span-4 p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/20 space-y-4 h-fit"
            >
              <h2 className="font-serif text-2xl text-[#F7F3EB]">
                {catForm.id ? "Edit Category" : "New Category"}
              </h2>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Luxury Icon
                </label>
                <select
                  value={catForm.icon}
                  onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                >
                  {AVAILABLE_ICONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={catForm.description}
                  onChange={(e) =>
                    setCatForm({ ...catForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Background Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={catForm.image_url}
                    onChange={(e) =>
                      setCatForm({ ...catForm, image_url: e.target.value })
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-[#1E1612] border border-[#D4A857]/30 text-xs flex items-center gap-1.5 cursor-pointer hover:border-[#D4A857]">
                    <Upload className="w-3.5 h-3.5 text-[#D4A857]" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          handleUpload(f, (url) =>
                            setCatForm((p) => ({ ...p, image_url: url }))
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#B8AD9E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={catForm.is_active}
                  onChange={(e) =>
                    setCatForm({ ...catForm, is_active: e.target.checked })
                  }
                />
                Visible on public website
              </label>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer"
                >
                  {catForm.id ? "Update Category" : "Create Category"}
                </button>
                {catForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setCatForm({
                        id: "",
                        name: "",
                        description: "",
                        image_url: "/images/hero-interior.jpg",
                        icon: "UtensilsCrossed",
                        is_active: true,
                      })
                    }
                    className="px-4 py-3 rounded-full border border-[#D4A857]/25 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {categories.map((cat, idx) => (
                <div
                  key={cat.id}
                  className="p-4 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={cat.image_url || "/images/hero-interior.jpg"}
                      alt={cat.name}
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <LuxuryIcon name={cat.icon} className="w-4 h-4 text-[#D4A857] shrink-0" />
                        <h3 className="font-serif text-xl text-[#F7F3EB] truncate">
                          {cat.name}
                        </h3>
                      </div>
                      <p className="text-xs text-[#B8AD9E] truncate">{cat.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveCategory(idx, -1)}
                      aria-label="Move category up"
                      className="p-2 rounded-lg bg-[#1E1612] text-[#B8AD9E] hover:text-[#F7F3EB] cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCategory(idx, 1)}
                      aria-label="Move category down"
                      className="p-2 rounded-lg bg-[#1E1612] text-[#B8AD9E] hover:text-[#F7F3EB] cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCategoryActive(cat)}
                      className={`px-3 py-1.5 rounded-full text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                        cat.is_active
                          ? "bg-emerald-950 text-emerald-300 border border-emerald-500/30"
                          : "bg-zinc-900 text-zinc-400 border border-zinc-700"
                      }`}
                    >
                      {cat.is_active ? "Active" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCatForm({
                          id: cat.id,
                          name: cat.name,
                          description: cat.description,
                          image_url: cat.image_url,
                          icon: cat.icon || "UtensilsCrossed",
                          is_active: cat.is_active,
                        })
                      }
                      className="px-3 py-1.5 rounded-full border border-[#D4A857]/30 text-xs text-[#F3E6CE] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCategory(cat.id)}
                      aria-label={`Delete ${cat.name}`}
                      className="p-2 rounded-full text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FOOD ITEMS TAB */}
        {tab === "items" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={saveItem}
              className="lg:col-span-4 p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/20 space-y-4 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-[#F7F3EB]">
                  {itemForm.id ? "Edit Dish" : "Add Menu Dish"}
                </h2>
                <Plus className="w-4 h-4 text-[#D4A857]" />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Dish Name *
                </label>
                <input
                  type="text"
                  required
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                    Category *
                  </label>
                  <select
                    value={itemForm.category_id}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, category_id: e.target.value })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                    Base Price (₹) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={itemForm.price}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, price: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                    Prep Time
                  </label>
                  <input
                    type="text"
                    value={itemForm.prep_time}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, prep_time: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                    Calories
                  </label>
                  <input
                    type="text"
                    value={itemForm.calories}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, calories: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={itemForm.description}
                  onChange={(e) =>
                    setItemForm({ ...itemForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Sizes (Label:Delta₹, comma-separated)
                </label>
                <input
                  type="text"
                  value={itemForm.sizesText}
                  onChange={(e) =>
                    setItemForm({ ...itemForm, sizesText: e.target.value })
                  }
                  placeholder="Regular:0, Large:150"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Preparation / Variants (Label:Extra₹, 0 = same price)
                </label>
                <input
                  type="text"
                  value={itemForm.variationsText}
                  onChange={(e) =>
                    setItemForm({ ...itemForm, variationsText: e.target.value })
                  }
                  placeholder="Classic:0, Truffle Style:120"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Add-Ons (Label:Price₹, comma-separated)
                </label>
                <input
                  type="text"
                  value={itemForm.addonsText}
                  onChange={(e) =>
                    setItemForm({ ...itemForm, addonsText: e.target.value })
                  }
                  placeholder="Extra Truffle:220, Cheese:110"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Photograph URL / Upload
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={itemForm.image_url}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, image_url: e.target.value })
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-[#1E1612] border border-[#D4A857]/30 text-xs flex items-center gap-1.5 cursor-pointer hover:border-[#D4A857]">
                    <Upload className="w-3.5 h-3.5 text-[#D4A857]" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          handleUpload(f, (url) =>
                            setItemForm((p) => ({ ...p, image_url: url }))
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-[#B8AD9E]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemForm.is_veg}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, is_veg: e.target.checked })
                    }
                  />
                  Vegetarian
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemForm.is_bestseller}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, is_bestseller: e.target.checked })
                    }
                  />
                  Bestseller
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemForm.is_chef_special}
                    onChange={(e) =>
                      setItemForm({
                        ...itemForm,
                        is_chef_special: e.target.checked,
                      })
                    }
                  />
                  Chef’s Special
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemForm.is_available}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, is_available: e.target.checked })
                    }
                  />
                  Available
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer"
                >
                  {itemForm.id ? "Update Dish" : "Add Dish"}
                </button>
                {itemForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setItemForm({
                        id: "",
                        category_id: categories[0]?.id || "",
                        name: "",
                        description: "",
                        full_description: "",
                        price: 490,
                        image_url: "/images/story-beef.jpg",
                        is_veg: true,
                        is_bestseller: false,
                        is_chef_special: false,
                        is_available: true,
                        prep_time: "15 mins",
                        calories: "420 kcal",
                        sizesText: "Regular:0, Large:150",
                        variationsText: "Classic:0, Spicy:40",
                        addonsText: "Extra Truffle:180",
                      })
                    }
                    className="px-4 py-3 rounded-full border border-[#D4A857]/25 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={item.image_url || "/images/story-beef.jpg"}
                      alt={item.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-serif text-xl text-[#F7F3EB] truncate">
                          {item.name}
                        </h3>
                        <span className="text-sm font-serif text-[#D4A857]">
                          {formatINR(item.price)}
                        </span>
                      </div>
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#B8AD9E]/80">
                        {item.category_name || "Menu"} · {item.prep_time}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => quickToggleItem(item, "is_veg")}
                      className={`px-2.5 py-1 rounded-full text-[10px] uppercase cursor-pointer border ${
                        item.is_veg
                          ? "bg-emerald-950/70 text-emerald-300 border-emerald-500/30"
                          : "bg-rose-950/70 text-rose-300 border-rose-500/30"
                      }`}
                    >
                      {item.is_veg ? "Veg" : "Non-Veg"}
                    </button>
                    <button
                      type="button"
                      onClick={() => quickToggleItem(item, "is_bestseller")}
                      className={`px-2.5 py-1 rounded-full text-[10px] uppercase cursor-pointer border ${
                        item.is_bestseller
                          ? "bg-[#D4A857] text-[#070606] border-[#D4A857] font-semibold"
                          : "bg-[#1E1612] text-[#B8AD9E] border-[#D4A857]/20"
                      }`}
                    >
                      Bestseller
                    </button>
                    <button
                      type="button"
                      onClick={() => quickToggleItem(item, "is_available")}
                      className={`px-2.5 py-1 rounded-full text-[10px] uppercase cursor-pointer border ${
                        item.is_available
                          ? "bg-emerald-950/70 text-emerald-300 border-emerald-500/30"
                          : "bg-zinc-900 text-zinc-400 border-zinc-700"
                      }`}
                    >
                      {item.is_available ? "In Stock" : "Paused"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setItemForm({
                          id: item.id,
                          category_id: item.category_id,
                          name: item.name,
                          description: item.description,
                          full_description: item.full_description,
                          price: item.price,
                          image_url: item.image_url,
                          is_veg: item.is_veg,
                          is_bestseller: item.is_bestseller,
                          is_chef_special: item.is_chef_special,
                          is_available: item.is_available,
                          prep_time: item.prep_time,
                          calories: item.calories || "",
                          sizesText: serializeSizes(item.sizes),
                          variationsText: serializeVariations(item.variations),
                          addonsText: serializeAddons(item.customizations),
                        })
                      }
                      className="px-3 py-1.5 rounded-full border border-[#D4A857]/30 text-xs text-[#F3E6CE] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="p-2 rounded-full text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COMPLETE SITE CMS TAB */}
        {tab === "cms" && (
          <form onSubmit={saveAllCms} className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-3xl bg-[#110F0E] border border-[#D4A857]/25">
              <div>
                <h2 className="font-serif text-2xl text-[#F7F3EB]">
                  Complete Website CMS
                </h2>
                <p className="text-xs text-[#B8AD9E]">
                  Control every title, text, icon, timing, contact detail, and section
                  visibility across the public site.
                </p>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#F3E6CE] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Publish CMS Changes
              </button>
            </div>

            {/* 1. Section Visibility Toggles */}
            <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-4">
              <h3 className="font-serif text-2xl text-[#D4A857]">
                Section Visibility (Show / Hide)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {(
                  [
                    ["heroCarousel", "Hero Featured Carousel"],
                    ["storytelling", "Storytelling Chapters"],
                    ["explodedBurger", "Exploded Burger Assembly"],
                    ["interactiveMenu", "Home Interactive Menu"],
                    ["chefsSpecials", "Chef’s Specials"],
                    ["ourStory", "Our Story Section"],
                    ["gallery", "Gallery Section"],
                    ["reservation", "Reservation Section"],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-[#070606] border border-[#D4A857]/15 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={cms.sections[key]}
                      onChange={(e) =>
                        setCms({
                          ...cms,
                          sections: { ...cms.sections, [key]: e.target.checked },
                        })
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 2. Brand & Hero Copy */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-4">
                <h3 className="font-serif text-2xl text-[#D4A857]">
                  Brand Identity &amp; Footer
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                      Brand Name
                    </label>
                    <input
                      type="text"
                      value={cms.brand.name}
                      onChange={(e) =>
                        setCms({ ...cms, brand: { ...cms.brand, name: e.target.value } })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                      Tagline
                    </label>
                    <input
                      type="text"
                      value={cms.brand.tagline}
                      onChange={(e) =>
                        setCms({
                          ...cms,
                          brand: { ...cms.brand, tagline: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                    Footer Description
                  </label>
                  <textarea
                    rows={2}
                    value={cms.brand.description}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        brand: { ...cms.brand, description: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                    Copyright Text
                  </label>
                  <input
                    type="text"
                    value={cms.brand.copyright}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        brand: { ...cms.brand, copyright: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-4">
                <h3 className="font-serif text-2xl text-[#D4A857]">Hero Section</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                      Eyebrow Label
                    </label>
                    <input
                      type="text"
                      value={cms.hero.eyebrow}
                      onChange={(e) =>
                        setCms({ ...cms, hero: { ...cms.hero, eyebrow: e.target.value } })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                      Reserve Button Text
                    </label>
                    <input
                      type="text"
                      value={cms.hero.reserveCta}
                      onChange={(e) =>
                        setCms({
                          ...cms,
                          hero: { ...cms.hero, reserveCta: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={cms.hero.headlineTop}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        hero: { ...cms.hero, headlineTop: e.target.value },
                      })
                    }
                    placeholder="Line 1"
                    className="px-3 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <input
                    type="text"
                    value={cms.hero.headlineAccent}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        hero: { ...cms.hero, headlineAccent: e.target.value },
                      })
                    }
                    placeholder="Accent"
                    className="px-3 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <input
                    type="text"
                    value={cms.hero.headlineBottom}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        hero: { ...cms.hero, headlineBottom: e.target.value },
                      })
                    }
                    placeholder="Line 2"
                    className="px-3 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  value={cms.hero.supportingText}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      hero: { ...cms.hero, supportingText: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={cms.hero.primaryCta}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        hero: { ...cms.hero, primaryCta: e.target.value },
                      })
                    }
                    className="px-3 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <input
                    type="text"
                    value={cms.hero.secondaryCta}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        hero: { ...cms.hero, secondaryCta: e.target.value },
                      })
                    }
                    className="px-3 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* 3. Hero Highlights & Contact Timings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-4">
                <h3 className="font-serif text-2xl text-[#D4A857]">
                  4 Highlight Cards &amp; Icons
                </h3>
                <div className="space-y-3">
                  {cms.highlights.map((hl, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-[#070606] p-2.5 rounded-xl border border-[#D4A857]/15"
                    >
                      <select
                        value={hl.icon}
                        onChange={(e) => {
                          const next = [...cms.highlights];
                          next[idx] = { ...hl, icon: e.target.value };
                          setCms({ ...cms, highlights: next });
                        }}
                        className="col-span-4 px-2 py-1.5 rounded-lg bg-[#110F0E] border border-[#D4A857]/20 text-[11px]"
                      >
                        {AVAILABLE_ICONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {ic}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={hl.title}
                        onChange={(e) => {
                          const next = [...cms.highlights];
                          next[idx] = { ...hl, title: e.target.value };
                          setCms({ ...cms, highlights: next });
                        }}
                        className="col-span-4 px-2.5 py-1.5 rounded-lg bg-[#110F0E] border border-[#D4A857]/20 text-xs"
                      />
                      <input
                        type="text"
                        value={hl.subtitle}
                        onChange={(e) => {
                          const next = [...cms.highlights];
                          next[idx] = { ...hl, subtitle: e.target.value };
                          setCms({ ...cms, highlights: next });
                        }}
                        className="col-span-4 px-2.5 py-1.5 rounded-lg bg-[#110F0E] border border-[#D4A857]/20 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-3">
                <h3 className="font-serif text-2xl text-[#D4A857]">
                  Contact, Timings &amp; WhatsApp
                </h3>
                <input
                  type="text"
                  value={cms.contact.address}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      contact: { ...cms.contact, address: e.target.value },
                    })
                  }
                  placeholder="Address"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={cms.contact.phone}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        contact: { ...cms.contact, phone: e.target.value },
                      })
                    }
                    placeholder="Phone"
                    className="px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <input
                    type="text"
                    value={cms.contact.email}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        contact: { ...cms.contact, email: e.target.value },
                      })
                    }
                    placeholder="Email"
                    className="px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={cms.contact.hoursWeekday}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        contact: { ...cms.contact, hoursWeekday: e.target.value },
                      })
                    }
                    placeholder="Mon-Thu Hours"
                    className="px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <input
                    type="text"
                    value={cms.contact.hoursWeekend}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        contact: { ...cms.contact, hoursWeekend: e.target.value },
                      })
                    }
                    placeholder="Fri-Sun Hours"
                    className="px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                    WhatsApp Order Number (digits only)
                  </label>
                  <input
                    type="text"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* 4. Storytelling Chapters */}
            <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-4">
              <h3 className="font-serif text-2xl text-[#D4A857]">
                Storytelling Chapters (01 – 05)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cms.storytelling.chapters.map((ch, idx) => (
                  <div
                    key={ch.number}
                    className="p-4 rounded-2xl bg-[#070606] border border-[#D4A857]/15 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-xl text-[#D4A857]">
                        Chapter {ch.number}
                      </span>
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ch.visible !== false}
                          onChange={(e) => {
                            const next = [...cms.storytelling.chapters];
                            next[idx] = { ...ch, visible: e.target.checked };
                            setCms({
                              ...cms,
                              storytelling: { ...cms.storytelling, chapters: next },
                            });
                          }}
                        />
                        Show
                      </label>
                    </div>
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) => {
                        const next = [...cms.storytelling.chapters];
                        next[idx] = { ...ch, title: e.target.value };
                        setCms({
                          ...cms,
                          storytelling: { ...cms.storytelling, chapters: next },
                        });
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#110F0E] border border-[#D4A857]/20 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={ch.description}
                      onChange={(e) => {
                        const next = [...cms.storytelling.chapters];
                        next[idx] = { ...ch, description: e.target.value };
                        setCms({
                          ...cms,
                          storytelling: { ...cms.storytelling, chapters: next },
                        });
                      }}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#110F0E] border border-[#D4A857]/20 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
            {/* 5. Our Story CMS */}
            <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-4">
              <h3 className="font-serif text-2xl text-[#D4A857]">
                Our Story Section Content
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={cms.ourStory.eyebrow}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      ourStory: { ...cms.ourStory, eyebrow: e.target.value },
                    })
                  }
                  placeholder="Eyebrow"
                  className="px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
                <input
                  type="text"
                  value={cms.ourStory.headline}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      ourStory: { ...cms.ourStory, headline: e.target.value },
                    })
                  }
                  placeholder="Headline"
                  className="px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
                <input
                  type="text"
                  value={cms.ourStory.headlineAccent}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      ourStory: { ...cms.ourStory, headlineAccent: e.target.value },
                    })
                  }
                  placeholder="Headline Accent"
                  className="px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={cms.ourStory.paragraph1}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    ourStory: { ...cms.ourStory, paragraph1: e.target.value },
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
              />
              <textarea
                rows={2}
                value={cms.ourStory.paragraph2}
                onChange={(e) =>
                  setCms({
                    ...cms,
                    ourStory: { ...cms.ourStory, paragraph2: e.target.value },
                  })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
              />
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <input
                    type="text"
                    value={cms.ourStory.stat1Value}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        ourStory: { ...cms.ourStory, stat1Value: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <input
                    type="text"
                    value={cms.ourStory.stat1Label}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        ourStory: { ...cms.ourStory, stat1Label: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <input
                    type="text"
                    value={cms.ourStory.stat2Value}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        ourStory: { ...cms.ourStory, stat2Value: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <input
                    type="text"
                    value={cms.ourStory.stat2Label}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        ourStory: { ...cms.ourStory, stat2Label: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <input
                    type="text"
                    value={cms.ourStory.stat3Value}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        ourStory: { ...cms.ourStory, stat3Value: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                  <input
                    type="text"
                    value={cms.ourStory.stat3Label}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        ourStory: { ...cms.ourStory, stat3Label: e.target.value },
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070606] border border-[#D4A857]/20 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* 6. GST %, Advance Deposit & Confirmation Messages */}
            <div className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-4">
              <h3 className="font-serif text-2xl text-[#D4A857]">
                GST, Advance Charges &amp; Confirmation Messages
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                    GST Percentage (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step="0.5"
                    value={cms.commerce.gstPercent}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        commerce: {
                          ...cms.commerce,
                          gstPercent: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                    Reservation Advance Deposit (₹ INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cms.commerce.reservationAdvance}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        commerce: {
                          ...cms.commerce,
                          reservationAdvance: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Order Confirmation Message
                </label>
                <input
                  type="text"
                  value={cms.commerce.orderConfirmationMessage}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      commerce: {
                        ...cms.commerce,
                        orderConfirmationMessage: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1">
                  Reservation Confirmation Message
                </label>
                <input
                  type="text"
                  value={cms.commerce.reservationConfirmationMessage}
                  onChange={(e) =>
                    setCms({
                      ...cms,
                      commerce: {
                        ...cms.commerce,
                        reservationConfirmationMessage: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#070606] border border-[#D4A857]/20 text-xs"
                />
              </div>
            </div>
          </form>
        )}

        {/* LIVE WATCH VIEW TAB */}
        {tab === "watch" && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-[#110F0E] border border-[#D4A857]/20 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { path: "/", label: "Home" },
                  { path: "/menu", label: "Menu" },
                  { path: "/our-story", label: "Our Story" },
                  { path: "/gallery", label: "Gallery" },
                  { path: "/reservation", label: "Reservation" },
                  { path: "/contact", label: "Contact" },
                ].map((p) => (
                  <button
                    key={p.path}
                    type="button"
                    onClick={() => {
                      setWatchPath(p.path);
                      setWatchKey((k) => k + 1);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs uppercase tracking-[0.14em] cursor-pointer ${
                      watchPath === p.path
                        ? "bg-[#D4A857] text-[#070606] font-semibold"
                        : "bg-[#070606] text-[#B8AD9E] border border-[#D4A857]/20"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWatchMode("desktop")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs cursor-pointer ${
                    watchMode === "desktop"
                      ? "bg-[#F3E6CE] text-[#070606] font-semibold"
                      : "bg-[#070606] text-[#B8AD9E] border border-[#D4A857]/20"
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setWatchMode("mobile")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs cursor-pointer ${
                    watchMode === "mobile"
                      ? "bg-[#F3E6CE] text-[#070606] font-semibold"
                      : "bg-[#070606] text-[#B8AD9E] border border-[#D4A857]/20"
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Mobile
                </button>
                <button
                  type="button"
                  onClick={() => setWatchKey((k) => k + 1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#D4A857]/35 text-xs text-[#D4A857] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reload
                </button>
              </div>
            </div>

            <div className="flex justify-center rounded-3xl bg-[#050404] border border-[#D4A857]/20 p-4">
              <iframe
                key={`${watchPath}-${watchKey}`}
                src={watchPath}
                title="NORD THINGS Live Watch View"
                className={`rounded-2xl border border-[#D4A857]/20 bg-[#070606] transition-all duration-300 ${
                  watchMode === "mobile"
                    ? "w-[390px] h-[740px]"
                    : "w-full h-[740px]"
                }`}
              />
            </div>
          </div>
        )}

        {/* RESERVATIONS TAB (Upcoming / Ongoing / Completed / Cancelled) */}
        {tab === "reservations" && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "upcoming", label: "Upcoming" },
                  { id: "ongoing", label: "Ongoing (Seated)" },
                  { id: "completed", label: "Completed" },
                  { id: "cancelled", label: "Cancelled" },
                  { id: "all", label: "All Reservations" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setResSection(s.id)}
                  className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.14em] cursor-pointer ${
                    resSection === s.id
                      ? "bg-[#D4A857] text-[#070606] font-semibold"
                      : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/20"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {reservations
                .filter((r) => {
                  if (resSection === "upcoming")
                    return r.status === "pending" || r.status === "confirmed";
                  if (resSection === "ongoing") return r.status === "seated";
                  if (resSection === "completed") return r.status === "completed";
                  if (resSection === "cancelled") return r.status === "cancelled";
                  return true;
                })
                .map((res) => (
                  <div
                    key={res.id}
                    className="p-5 sm:p-6 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-serif text-2xl text-[#D4A857]">
                          {res.reservation_code}
                        </span>
                        <span className="text-sm text-[#F7F3EB] font-medium">
                          {res.customer_name}
                        </span>
                        <span className="text-xs text-[#B8AD9E]">{res.phone}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#1E1612] border border-[#D4A857]/30 text-[10px] uppercase tracking-[0.14em] text-[#D4A857]">
                          {res.table_type}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#070606] border border-[#D4A857]/20 text-[10px] text-[#F3E6CE]">
                          ₹{res.advance_amount ?? 500} Advance
                        </span>
                      </div>
                      <p className="text-xs text-[#B8AD9E]">
                        {res.date} at {res.time} ·{" "}
                        <strong className="text-[#F7F3EB]">{res.guests} guests</strong>
                      </p>
                      {res.special_requests && (
                        <p className="text-xs italic text-[#D4A857]/80">
                          “{res.special_requests}”
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {res.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => updateReservationStatus(res.id, "confirmed")}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Confirm
                        </button>
                      )}
                      {(res.status === "pending" || res.status === "confirmed") && (
                        <button
                          type="button"
                          onClick={() => updateReservationStatus(res.id, "seated")}
                          className="px-3.5 py-2 rounded-full bg-[#F3E6CE] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                        >
                          Seat Guest
                        </button>
                      )}
                      {res.status === "seated" && (
                        <button
                          type="button"
                          onClick={() => updateReservationStatus(res.id, "completed")}
                          className="px-3.5 py-2 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
                        >
                          Complete
                        </button>
                      )}
                      {res.status !== "cancelled" && res.status !== "completed" && (
                        <button
                          type="button"
                          onClick={() => updateReservationStatus(res.id, "cancelled")}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-rose-500/35 text-[10px] uppercase tracking-[0.14em] text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      )}
                      <select
                        value={res.status}
                        onChange={(e) =>
                          updateReservationStatus(
                            res.id,
                            e.target.value as ReservationStatus
                          )
                        }
                        className="px-3.5 py-2 rounded-full bg-[#070606] border border-[#D4A857]/35 text-[11px] uppercase tracking-[0.14em] text-[#F3E6CE]"
                      >
                        {["pending", "confirmed", "seated", "completed", "cancelled"].map(
                          (s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* TABLE BILLING TAB */}
        {tab === "billing" && (
          <TableBillingPanel
            menuItems={items}
            reservations={reservations}
            gstPercent={cms.commerce.gstPercent}
          />
        )}

        {/* QR CODE GENERATOR TAB */}
        {tab === "qr" && (
          <QrGeneratorPanel
            brandName={cms.brand.name}
            tagline={cms.brand.tagline}
          />
        )}

        {/* ORDERS & HISTORY TAB */}
        {tab === "orders" && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "all", label: "All Orders" },
                  { id: "pending", label: "Incoming" },
                  { id: "preparing", label: "Preparing" },
                  { id: "ready", label: "Ready" },
                  { id: "completed", label: "Completed / History" },
                  { id: "cancelled", label: "Cancelled" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setOrderSection(st.id)}
                  className={`px-4 py-2 rounded-full text-xs uppercase tracking-[0.14em] cursor-pointer ${
                    orderSection === st.id
                      ? "bg-[#D4A857] text-[#070606] font-semibold"
                      : "bg-[#110F0E] text-[#B8AD9E] border border-[#D4A857]/20"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {orders
                .filter((o) => orderSection === "all" || o.status === orderSection)
                .map((order) => (
                  <div
                    key={order.id}
                    className="p-5 sm:p-6 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-serif text-2xl text-[#D4A857]">
                          {order.order_number}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#1E1612] border border-[#D4A857]/25 text-[10px] uppercase tracking-[0.16em]">
                          {order.delivery_type.replace("_", " ")}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#070606] text-[10px] uppercase tracking-[0.16em] text-[#B8AD9E]">
                          {order.channel}
                        </span>
                      </div>
                      <p className="text-sm text-[#F7F3EB]">
                        {order.customer_name} · {order.customer_phone}
                        {order.table_or_address ? ` · ${order.table_or_address}` : ""}
                      </p>
                      <p className="text-xs text-[#B8AD9E]">
                        {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                      </p>
                      <p className="text-[11px] text-[#B8AD9E]/80">
                        Subtotal: {formatINR(order.subtotal)} · GST:{" "}
                        {formatINR(order.tax)} ·{" "}
                        <strong className="text-[#D4A857]">
                          Total: {formatINR(order.total)}
                        </strong>
                      </p>
                      {order.notes && (
                        <p className="text-xs italic text-[#D4A857]/80">
                          Note: {order.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateOrderStatus(order.id, e.target.value as OrderStatus)
                        }
                        className="px-4 py-2 rounded-full bg-[#070606] border border-[#D4A857]/35 text-xs uppercase tracking-[0.14em] text-[#F3E6CE]"
                      >
                        {["pending", "preparing", "ready", "completed", "cancelled"].map(
                          (s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
