"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderOpen,
  Globe,
  Plus,
  QrCode,
  Save,
  Search,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";
import {
  normalizeVariation,
  type Category,
  type CmsConfig,
  type CustomizationOption,
  type MenuItem,
  type SizeOption,
  type VariationOption,
} from "@/types";

interface Props {
  mode: "menu" | "cms";
  theme: PanelTheme;
  categories: Category[];
  items: MenuItem[];
  cms: CmsConfig;
  whatsappNumber: string;
  onCategoriesChange: (next: Category[]) => void;
  onItemsChange: (next: MenuItem[]) => void;
  onCmsSaved: (cms: CmsConfig, whatsappNumber: string) => void;
}

function parseOptions<T extends { label: string }>(
  raw: string,
  key: "priceDelta" | "price"
): (SizeOption | CustomizationOption)[] {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const idx = part.lastIndexOf(":");
      const label = idx > 0 ? part.slice(0, idx).trim() : part;
      const num = idx > 0 ? Number(part.slice(idx + 1).trim()) || 0 : 0;
      return key === "priceDelta"
        ? ({ label, priceDelta: num } as SizeOption)
        : ({ label, price: num } as CustomizationOption);
    });
}

function formatSizes(arr: SizeOption[] | undefined): string {
  return (arr || []).map((s) => `${s.label}:${s.priceDelta || 0}`).join(", ");
}

function formatVariations(arr: (string | VariationOption)[] | undefined): string {
  return (arr || [])
    .map((v) => {
      const norm = normalizeVariation(v);
      return `${norm.label}:${norm.priceDelta || 0}`;
    })
    .join(", ");
}

function formatAddons(arr: CustomizationOption[] | undefined): string {
  return (arr || []).map((c) => `${c.label}:${c.price || 0}`).join(", ");
}

export function MenuAndCmsManager({
  mode,
  theme,
  categories,
  items,
  cms,
  whatsappNumber,
  onCategoriesChange,
  onItemsChange,
  onCmsSaved,
}: Props) {
  const t = getThemeTokens(theme);

  // ============================================================================
  // MENU & CATEGORIES STATE
  // ============================================================================
  const [menuTab, setMenuTab] = useState<"items" | "categories">("items");
  const [catFilter, setCatFilter] = useState("all");
  const [channelFilter, setChannelFilter] = useState<"all" | "public" | "qr">("all");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  // Item Editor Modal / Form State
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showItemForm, setShowItemForm] = useState(false);
  const [fName, setFName] = useState("");
  const [fCatId, setFCatId] = useState(categories[0]?.id || "");
  const [fPrice, setFPrice] = useState("490");
  const [fDesc, setFDesc] = useState("");
  const [fFullDesc, setFFullDesc] = useState("");
  const [fImage, setFImage] = useState("/images/story-beef.jpg");
  const [fPrep, setFPrep] = useState("15 mins");
  const [fCal, setFCal] = useState("420 kcal");
  const [fSizes, setFSizes] = useState("");
  const [fVars, setFVars] = useState("");
  const [fAddons, setFAddons] = useState("");
  const [fVeg, setFVeg] = useState(true);
  const [fBestseller, setFBestseller] = useState(false);
  const [fSpecial, setFSpecial] = useState(false);
  const [fAvail, setFAvail] = useState(true);
  const [fPublic, setFPublic] = useState(true);
  const [fQr, setFQr] = useState(true);

  // Category Form State
  const [cEditId, setCEditId] = useState<string | null>(null);
  const [cName, setCName] = useState("");
  const [cIcon, setCIcon] = useState("UtensilsCrossed");
  const [cDesc, setCDesc] = useState("");
  const [cImg, setCImg] = useState("/images/hero-interior.jpg");
  const [cActive, setCActive] = useState(true);

  // ============================================================================
  // WEBSITE CMS STATE
  // ============================================================================
  const [cmsDraft, setCmsDraft] = useState<CmsConfig>(cms);
  const [waDraft, setWaDraft] = useState(whatsappNumber);
  const [cmsSection, setCmsSection] = useState<
    "brand" | "sections" | "contact" | "legal" | "commerce"
  >("brand");

  const flash = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(""), 3000);
  };

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (catFilter !== "all" && it.category_id !== catFilter) return false;
      if (channelFilter === "public" && it.show_on_public === false) return false;
      if (channelFilter === "qr" && it.show_on_qr === false) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          it.name.toLowerCase().includes(q) ||
          it.description.toLowerCase().includes(q) ||
          (it.category_name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, catFilter, channelFilter, search]);

  const openNewItemForm = () => {
    setEditingItemId(null);
    setFName("");
    setFCatId(catFilter !== "all" ? catFilter : categories[0]?.id || "");
    setFPrice("490");
    setFDesc("");
    setFFullDesc("");
    setFImage("/images/story-beef.jpg");
    setFPrep("15 mins");
    setFCal("420 kcal");
    setFSizes("");
    setFVars("");
    setFAddons("");
    setFVeg(true);
    setFBestseller(false);
    setFSpecial(false);
    setFAvail(true);
    setFPublic(true);
    setFQr(true);
    setShowItemForm(true);
  };

  const openEditItemForm = (it: MenuItem) => {
    setEditingItemId(it.id);
    setFName(it.name);
    setFCatId(it.category_id);
    setFPrice(String(it.price));
    setFDesc(it.description);
    setFFullDesc(it.full_description);
    setFImage(it.image_url);
    setFPrep(it.prep_time);
    setFCal(it.calories);
    setFSizes(formatSizes(it.sizes));
    setFVars(formatVariations(it.variations));
    setFAddons(formatAddons(it.customizations));
    setFVeg(it.is_veg);
    setFBestseller(it.is_bestseller);
    setFSpecial(it.is_chef_special);
    setFAvail(it.is_available);
    setFPublic(it.show_on_public !== false);
    setFQr(it.show_on_qr !== false);
    setShowItemForm(true);
  };

  const saveItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!fName.trim() || !fCatId) return;
    setBusy(true);
    try {
      const payload = {
        id: editingItemId || undefined,
        category_id: fCatId,
        name: fName.trim(),
        price: Number(fPrice || 0),
        description: fDesc,
        full_description: fFullDesc || fDesc,
        image_url: fImage || "/images/story-beef.jpg",
        prep_time: fPrep,
        calories: fCal,
        sizes: parseOptions(fSizes, "priceDelta"),
        variations: parseOptions(fVars, "priceDelta"),
        customizations: parseOptions(fAddons, "price"),
        is_veg: fVeg,
        is_bestseller: fBestseller,
        is_chef_special: fSpecial,
        is_available: fAvail,
        show_on_public: fPublic,
        show_on_qr: fQr,
      };
      const res = await fetch("/api/items", {
        method: editingItemId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        if (editingItemId) {
          onItemsChange(items.map((x) => (x.id === editingItemId ? data.item : x)));
          flash(`Updated ${data.item.name}`);
        } else {
          onItemsChange([data.item, ...items]);
          flash(`Added ${data.item.name}`);
        }
        setShowItemForm(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const quickToggleItem = async (it: MenuItem, field: "is_available" | "show_on_public" | "show_on_qr") => {
    const nextVal = field === "is_available" ? !it.is_available : field === "show_on_public" ? it.show_on_public === false : it.show_on_qr === false;
    const res = await fetch("/api/items", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: it.id, [field]: nextVal }),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      onItemsChange(items.map((x) => (x.id === it.id ? data.item : x)));
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Delete this dish permanently?")) return;
    const res = await fetch(`/api/items?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      onItemsChange(items.filter((x) => x.id !== id));
      flash("Dish deleted");
    }
  };

  const saveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/categories", {
        method: cEditId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: cEditId || undefined,
          name: cName.trim(),
          icon: cIcon,
          description: cDesc,
          image_url: cImg,
          is_active: cActive,
        }),
      });
      const data = await res.json();
      if (res.ok && data.category) {
        if (cEditId) {
          onCategoriesChange(categories.map((c) => (c.id === cEditId ? data.category : c)));
          flash("Category updated");
        } else {
          onCategoriesChange([...categories, data.category]);
          flash("Category added");
        }
        setCEditId(null);
        setCName("");
        setCDesc("");
      }
    } finally {
      setBusy(false);
    }
  };

  const deleteCategory = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    const res = await fetch(`/api/categories?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      onCategoriesChange(categories.filter((c) => c.id !== id));
      flash("Category removed");
    }
  };

  const saveCms = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cms: cmsDraft, whatsappNumber: waDraft }),
      });
      const data = await res.json();
      if (res.ok) {
        onCmsSaved(data.cms, data.whatsappNumber);
        flash("Website & Brand CMS saved live!");
      }
    } finally {
      setBusy(false);
    }
  };

  if (mode === "menu") {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setMenuTab("items")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium ${
                menuTab === "items" ? t.primaryBtn : t.secondaryBtn
              }`}
            >
              <UtensilsCrossed className="h-3.5 w-3.5" /> Menu Items ({items.length})
            </button>
            <button
              onClick={() => setMenuTab("categories")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium ${
                menuTab === "categories" ? t.primaryBtn : t.secondaryBtn
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" /> Categories ({categories.length})
            </button>
          </div>
          {menuTab === "items" && (
            <button
              onClick={openNewItemForm}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${t.primaryBtn}`}
            >
              <Plus className="h-3.5 w-3.5" /> Add Dish
            </button>
          )}
        </div>

        {msg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-500">
            <CheckCircle2 className="h-4 w-4" /> {msg}
          </div>
        )}

        {menuTab === "items" && (
          <>
            <div className={`space-y-3 rounded-xl p-4 ${t.card}`}>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className={`absolute left-3 top-2.5 h-4 w-4 ${t.muted}`} />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search dishes by name or description..."
                    className={`w-full rounded-lg py-2 pl-9 pr-3 text-xs ${t.input}`}
                  />
                </div>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "all", label: "All Channels" },
                      { id: "public", label: "Public Website" },
                      { id: "qr", label: "QR Menu" },
                    ] as const
                  ).map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => setChannelFilter(ch.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                        channelFilter === ch.id ? t.primaryBtn : t.secondaryBtn
                      }`}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category-Wise Filter */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setCatFilter("all")}
                  className={`rounded-lg px-3 py-1 text-[11px] font-medium ${
                    catFilter === "all" ? t.primaryBtn : t.secondaryBtn
                  }`}
                >
                  All Categories ({items.length})
                </button>
                {categories.map((c) => {
                  const cnt = items.filter((i) => i.category_id === c.id).length;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setCatFilter(c.id)}
                      className={`rounded-lg px-3 py-1 text-[11px] font-medium ${
                        catFilter === c.id ? t.primaryBtn : t.secondaryBtn
                      }`}
                    >
                      {c.name} ({cnt})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`rounded-xl overflow-hidden ${t.card}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={t.tableHead}>
                    <tr>
                      <th className="px-4 py-3">Dish</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Price &amp; Variants / Add-ons</th>
                      <th className="px-4 py-3">Channel Visibility</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((it) => (
                      <tr key={it.id} className={t.tableRow}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={it.image_url}
                              alt={it.name}
                              className="h-10 w-10 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className={`font-semibold ${t.heading}`}>{it.name}</p>
                              <p className={`line-clamp-1 text-[11px] ${t.muted}`}>
                                {it.is_veg ? "Veg" : "Non-Veg"} • {it.prep_time}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">{it.category_name}</td>
                        <td className="px-4 py-3">
                          <p className={`font-bold ${t.accentText}`}>₹{it.price}</p>
                          <p className={`text-[10px] ${t.muted}`}>
                            {it.sizes.length} sizes • {it.variations.length} variants • {it.customizations.length} add-ons
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              onClick={() => quickToggleItem(it, "show_on_public")}
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                it.show_on_public !== false
                                  ? "bg-emerald-500/15 text-emerald-500"
                                  : "bg-slate-500/15 text-slate-400"
                              }`}
                            >
                              <Globe className="h-3 w-3" />
                              {it.show_on_public !== false ? "Public On" : "Public Off"}
                            </button>
                            <button
                              onClick={() => quickToggleItem(it, "show_on_qr")}
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                it.show_on_qr !== false
                                  ? "bg-blue-500/15 text-blue-400"
                                  : "bg-slate-500/15 text-slate-400"
                              }`}
                            >
                              <QrCode className="h-3 w-3" />
                              {it.show_on_qr !== false ? "QR On" : "QR Off"}
                            </button>
                            <button
                              onClick={() => quickToggleItem(it, "is_available")}
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                it.is_available
                                  ? "bg-amber-500/15 text-amber-400"
                                  : "bg-rose-500/15 text-rose-500"
                              }`}
                            >
                              {it.is_available ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                              {it.is_available ? "In Stock" : "Hidden"}
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            <button
                              onClick={() => openEditItemForm(it)}
                              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] ${t.secondaryBtn}`}
                            >
                              <Edit3 className="h-3 w-3" /> Edit
                            </button>
                            <button
                              onClick={() => deleteItem(it.id)}
                              className="rounded p-1.5 text-rose-500 hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {menuTab === "categories" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <form onSubmit={saveCategory} className={`space-y-3 rounded-xl p-5 ${t.card}`}>
              <h3 className={`text-sm font-semibold ${t.heading}`}>
                {cEditId ? "Edit Category" : "New Category"}
              </h3>
              <input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Category Name *" required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <input value={cIcon} onChange={(e) => setCIcon(e.target.value)} placeholder="Icon (e.g. Coffee, Flame, Pizza)" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <textarea rows={2} value={cDesc} onChange={(e) => setCDesc(e.target.value)} placeholder="Short Description" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <input value={cImg} onChange={(e) => setCImg(e.target.value)} placeholder="Background Image URL" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={cActive} onChange={(e) => setCActive(e.target.checked)} />
                Visible on Public &amp; QR Menu
              </label>
              <div className="flex gap-2">
                <button type="submit" disabled={busy} className={`flex-1 rounded-lg py-2.5 text-xs font-semibold ${t.primaryBtn}`}>
                  {cEditId ? "Save Category" : "+ Add Category"}
                </button>
                {cEditId && (
                  <button
                    type="button"
                    onClick={() => {
                      setCEditId(null);
                      setCName("");
                      setCDesc("");
                    }}
                    className={`rounded-lg px-3 py-2 text-xs ${t.secondaryBtn}`}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className={`space-y-2.5 rounded-xl p-5 lg:col-span-2 ${t.card}`}>
              {categories.map((c) => (
                <div key={c.id} className={`flex items-center justify-between gap-3 rounded-lg p-3 text-xs ${t.cardSubtle}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={c.image_url} alt={c.name} className="h-10 w-10 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0">
                      <p className={`font-semibold ${t.heading}`}>{c.name}</p>
                      <p className={`truncate text-[11px] ${t.muted}`}>{c.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${c.is_active ? "bg-emerald-500/15 text-emerald-500" : "bg-slate-500/15 text-slate-400"}`}>
                      {c.is_active ? "Active" : "Hidden"}
                    </span>
                    <button
                      onClick={() => {
                        setCEditId(c.id);
                        setCName(c.name);
                        setCIcon(c.icon);
                        setCDesc(c.description);
                        setCImg(c.image_url);
                        setCActive(c.is_active);
                      }}
                      className={`rounded px-2.5 py-1 text-[11px] ${t.secondaryBtn}`}
                    >
                      Edit
                    </button>
                    <button onClick={() => deleteCategory(c.id)} className="p-1 text-rose-500">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Full Add/Edit Dish Modal */}
        {showItemForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
            <form
              onSubmit={saveItem}
              className={`max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl p-6 ${t.card}`}
            >
              <div className="flex items-center justify-between border-b pb-3 border-white/10">
                <h3 className={`text-base font-bold ${t.heading}`}>
                  {editingItemId ? `Edit Dish: ${fName}` : "Add New Menu Dish"}
                </h3>
                <button type="button" onClick={() => setShowItemForm(false)} className={`text-xs ${t.muted}`}>
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={`mb-1 block text-[11px] ${t.muted}`}>Dish Name *</label>
                  <input value={fName} onChange={(e) => setFName(e.target.value)} required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] ${t.muted}`}>Category *</label>
                  <select value={fCatId} onChange={(e) => setFCatId(e.target.value)} className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] ${t.muted}`}>Base Price (₹) *</label>
                  <input type="number" min={0} value={fPrice} onChange={(e) => setFPrice(e.target.value)} required className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] ${t.muted}`}>Image URL</label>
                  <input value={fImage} onChange={(e) => setFImage(e.target.value)} className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] ${t.muted}`}>Prep Time</label>
                  <input value={fPrep} onChange={(e) => setFPrep(e.target.value)} className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] ${t.muted}`}>Calories</label>
                  <input value={fCal} onChange={(e) => setFCal(e.target.value)} className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
                </div>
              </div>

              <div>
                <label className={`mb-1 block text-[11px] ${t.muted}`}>Short Description</label>
                <input value={fDesc} onChange={(e) => setFDesc(e.target.value)} className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
              </div>

              <div>
                <label className={`mb-1 block text-[11px] ${t.muted}`}>Full Description</label>
                <textarea rows={2} value={fFullDesc} onChange={(e) => setFFullDesc(e.target.value)} className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className={`mb-1 block text-[11px] ${t.muted}`}>Sizes (Label:Delta₹)</label>
                  <input value={fSizes} onChange={(e) => setFSizes(e.target.value)} placeholder="Regular:0, Large:120" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] ${t.muted}`}>Variants (Label:Delta₹)</label>
                  <input value={fVars} onChange={(e) => setFVars(e.target.value)} placeholder="Classic:0, Truffle:150" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
                </div>
                <div>
                  <label className={`mb-1 block text-[11px] ${t.muted}`}>Add-ons (Label:Price₹)</label>
                  <input value={fAddons} onChange={(e) => setFAddons(e.target.value)} placeholder="Extra Cheese:90, Fries:220" className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-xs pt-2">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={fVeg} onChange={(e) => setFVeg(e.target.checked)} /> Pure Veg
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={fBestseller} onChange={(e) => setFBestseller(e.target.checked)} /> Bestseller
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={fSpecial} onChange={(e) => setFSpecial(e.target.checked)} /> Chef&apos;s Special
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={fAvail} onChange={(e) => setFAvail(e.target.checked)} /> Available (In Stock)
                </label>
                <label className="flex items-center gap-2 font-semibold text-emerald-500">
                  <input type="checkbox" checked={fPublic} onChange={(e) => setFPublic(e.target.checked)} /> Show on Public Site
                </label>
                <label className="flex items-center gap-2 font-semibold text-blue-400">
                  <input type="checkbox" checked={fQr} onChange={(e) => setFQr(e.target.checked)} /> Show on QR Menu
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
                <button type="button" onClick={() => setShowItemForm(false)} className={`rounded-lg px-4 py-2 text-xs ${t.secondaryBtn}`}>
                  Cancel
                </button>
                <button type="submit" disabled={busy} className={`rounded-lg px-5 py-2 text-xs font-semibold ${t.primaryBtn}`}>
                  {busy ? "Saving..." : "Save Dish"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // WEBSITE & BRAND CMS MODE
  // ============================================================================
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "brand", label: "Brand & Hero" },
              { id: "sections", label: "Show / Hide Sections" },
              { id: "contact", label: "Contact & Hours" },
              { id: "legal", label: "Privacy Policy & Terms" },
              { id: "commerce", label: "GST & Confirmations" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setCmsSection(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
                cmsSection === tab.id ? t.primaryBtn : t.secondaryBtn
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          onClick={saveCms}
          disabled={busy}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${t.primaryBtn}`}
        >
          <Save className="h-3.5 w-3.5" /> {busy ? "Saving..." : "Publish CMS Changes"}
        </button>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-500">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      {cmsSection === "brand" && (
        <div className={`grid grid-cols-1 gap-4 rounded-xl p-6 sm:grid-cols-2 ${t.card}`}>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Brand Name</label>
            <input
              value={cmsDraft.brand.name}
              onChange={(e) => setCmsDraft({ ...cmsDraft, brand: { ...cmsDraft.brand, name: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Tagline</label>
            <input
              value={cmsDraft.brand.tagline}
              onChange={(e) => setCmsDraft({ ...cmsDraft, brand: { ...cmsDraft.brand, tagline: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Brand Description</label>
            <textarea
              rows={2}
              value={cmsDraft.brand.description}
              onChange={(e) => setCmsDraft({ ...cmsDraft, brand: { ...cmsDraft.brand, description: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Hero Eyebrow</label>
            <input
              value={cmsDraft.hero.eyebrow}
              onChange={(e) => setCmsDraft({ ...cmsDraft, hero: { ...cmsDraft.hero, eyebrow: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Copyright Text</label>
            <input
              value={cmsDraft.brand.copyright}
              onChange={(e) => setCmsDraft({ ...cmsDraft, brand: { ...cmsDraft.brand, copyright: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
        </div>
      )}

      {cmsSection === "sections" && (
        <div className={`grid grid-cols-1 gap-3 rounded-xl p-6 sm:grid-cols-2 lg:grid-cols-4 ${t.card}`}>
          {(Object.keys(cmsDraft.sections) as (keyof CmsConfig["sections"])[]).map((key) => (
            <label key={key} className={`flex items-center justify-between rounded-lg p-3.5 text-xs ${t.cardSubtle}`}>
              <span className={`font-medium capitalize ${t.heading}`}>{key.replace(/([A-Z])/g, " $1")}</span>
              <input
                type="checkbox"
                checked={cmsDraft.sections[key]}
                onChange={(e) =>
                  setCmsDraft({
                    ...cmsDraft,
                    sections: { ...cmsDraft.sections, [key]: e.target.checked },
                  })
                }
              />
            </label>
          ))}
        </div>
      )}

      {cmsSection === "contact" && (
        <div className={`grid grid-cols-1 gap-4 rounded-xl p-6 sm:grid-cols-2 ${t.card}`}>
          <div className="sm:col-span-2">
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Address</label>
            <input
              value={cmsDraft.contact.address}
              onChange={(e) => setCmsDraft({ ...cmsDraft, contact: { ...cmsDraft.contact, address: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Phone Number</label>
            <input
              value={cmsDraft.contact.phone}
              onChange={(e) => setCmsDraft({ ...cmsDraft, contact: { ...cmsDraft.contact, phone: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Contact Email</label>
            <input
              value={cmsDraft.contact.email}
              onChange={(e) => setCmsDraft({ ...cmsDraft, contact: { ...cmsDraft.contact, email: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Weekday Hours</label>
            <input
              value={cmsDraft.contact.hoursWeekday}
              onChange={(e) => setCmsDraft({ ...cmsDraft, contact: { ...cmsDraft.contact, hoursWeekday: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Weekend Hours</label>
            <input
              value={cmsDraft.contact.hoursWeekend}
              onChange={(e) => setCmsDraft({ ...cmsDraft, contact: { ...cmsDraft.contact, hoursWeekend: e.target.value } })}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>WhatsApp Ordering Number</label>
            <input
              value={waDraft}
              onChange={(e) => setWaDraft(e.target.value)}
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
        </div>
      )}

      {cmsSection === "legal" && (
        <div className={`space-y-4 rounded-xl p-6 ${t.card}`}>
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={cmsDraft.legal?.showPrivacyPolicy ?? true}
              onChange={(e) =>
                setCmsDraft({
                  ...cmsDraft,
                  legal: {
                    privacyPolicy: cmsDraft.legal?.privacyPolicy || "",
                    termsText: cmsDraft.legal?.termsText || "",
                    showPrivacyPolicy: e.target.checked,
                  },
                })
              }
            />
            Show Privacy Policy &amp; Terms on Public Site
          </label>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Privacy Policy</label>
            <textarea
              rows={4}
              value={cmsDraft.legal?.privacyPolicy || ""}
              onChange={(e) =>
                setCmsDraft({
                  ...cmsDraft,
                  legal: {
                    privacyPolicy: e.target.value,
                    termsText: cmsDraft.legal?.termsText || "",
                    showPrivacyPolicy: cmsDraft.legal?.showPrivacyPolicy ?? true,
                  },
                })
              }
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Terms &amp; Conditions</label>
            <textarea
              rows={3}
              value={cmsDraft.legal?.termsText || ""}
              onChange={(e) =>
                setCmsDraft({
                  ...cmsDraft,
                  legal: {
                    privacyPolicy: cmsDraft.legal?.privacyPolicy || "",
                    termsText: e.target.value,
                    showPrivacyPolicy: cmsDraft.legal?.showPrivacyPolicy ?? true,
                  },
                })
              }
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
        </div>
      )}

      {cmsSection === "commerce" && (
        <div className={`grid grid-cols-1 gap-4 rounded-xl p-6 sm:grid-cols-2 ${t.card}`}>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>GST Percentage (%)</label>
            <input
              type="number"
              min={0}
              max={28}
              value={cmsDraft.commerce.gstPercent}
              onChange={(e) =>
                setCmsDraft({
                  ...cmsDraft,
                  commerce: { ...cmsDraft.commerce, gstPercent: Number(e.target.value) || 0 },
                })
              }
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.heading}`}>Reservation Advance Deposit (₹)</label>
            <input
              type="number"
              min={0}
              value={cmsDraft.commerce.reservationAdvance}
              onChange={(e) =>
                setCmsDraft({
                  ...cmsDraft,
                  commerce: { ...cmsDraft.commerce, reservationAdvance: Number(e.target.value) || 0 },
                })
              }
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
