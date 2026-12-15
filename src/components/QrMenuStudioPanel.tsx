"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Copy, Download, ExternalLink, Printer, QrCode } from "lucide-react";
import { getThemeTokens, type PanelTheme } from "@/components/DashboardShell";

interface QrTableOption {
  id: string;
  table_number: string;
  name?: string;
}

interface QrMenuStudioPanelProps {
  theme: PanelTheme;
  tables?: QrTableOption[];
  restaurants?: { id: string; name: string; slug: string }[];
}

export function QrMenuStudioPanel({
  theme,
  tables = [],
  restaurants = [],
}: QrMenuStudioPanelProps) {
  const t = getThemeTokens(theme);
  const [origin, setOrigin] = useState("https://nord-things.vercel.app");
  const [selectedTable, setSelectedTable] = useState("Table 01");
  const [customTable, setCustomTable] = useState("");
  const [selectedRestaurant, setSelectedRestaurant] = useState(
    restaurants[0]?.slug || ""
  );
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const tableOptions = useMemo(() => {
    if (tables.length > 0) return tables.map((tb) => tb.table_number);
    return [
      "Table 01",
      "Table 02",
      "Table 03",
      "Table 04",
      "Table 05",
      "Table 06",
      "Table 07",
      "Table 08",
    ];
  }, [tables]);

  const activeTableLabel = customTable.trim() || selectedTable;

  const targetUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (activeTableLabel && activeTableLabel !== "ALL") {
      params.set("table", activeTableLabel);
    }
    if (selectedRestaurant) {
      params.set("branch", selectedRestaurant);
    }
    const qs = params.toString();
    return `${origin}/qr-menu${qs ? `?${qs}` : ""}`;
  }, [origin, activeTableLabel, selectedRestaurant]);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(targetUrl, {
      width: 420,
      margin: 2,
      color: {
        dark: "#110F0E",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [targetUrl]);

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const downloadPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `nord-things-qr-${(activeTableLabel || "menu").toLowerCase().replace(/\s+/g, "-")}.png`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Generator Controls */}
        <div className={`space-y-4 rounded-xl p-6 ${t.card}`}>
          <div className="flex items-center gap-2.5">
            <div className={`rounded-lg p-2 ${t.cardSubtle}`}>
              <QrCode className={`h-5 w-5 ${t.accentText}`} />
            </div>
            <div>
              <h2 className={`text-sm font-semibold ${t.heading}`}>
                QR Digital Menu Studio
              </h2>
              <p className={`text-xs ${t.muted}`}>
                Generate table-tagged QR codes for contactless menu browsing &amp; waiter ordering.
              </p>
            </div>
          </div>

          {restaurants.length > 0 && (
            <div>
              <label className={`mb-1.5 block text-xs font-medium ${t.heading}`}>
                Restaurant Branch
              </label>
              <select
                value={selectedRestaurant}
                onChange={(e) => setSelectedRestaurant(e.target.value)}
                className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.slug}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className={`mb-1.5 block text-xs font-medium ${t.heading}`}>
              Select Table
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedTable("ALL");
                  setCustomTable("");
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  selectedTable === "ALL" && !customTable ? t.primaryBtn : t.secondaryBtn
                }`}
              >
                General Menu
              </button>
              {tableOptions.map((tb) => (
                <button
                  key={tb}
                  type="button"
                  onClick={() => {
                    setSelectedTable(tb);
                    setCustomTable("");
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    selectedTable === tb && !customTable ? t.primaryBtn : t.secondaryBtn
                  }`}
                >
                  {tb}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={`mb-1.5 block text-xs font-medium ${t.heading}`}>
              Or Custom Table / Zone Label
            </label>
            <input
              value={customTable}
              onChange={(e) => setCustomTable(e.target.value)}
              placeholder="e.g. Rooftop 02, VIP Booth..."
              className={`w-full rounded-lg px-3 py-2 text-xs ${t.input}`}
            />
          </div>

          <div className={`rounded-lg p-3 ${t.cardSubtle}`}>
            <p className={`text-[10px] uppercase tracking-wider ${t.muted}`}>
              Live QR Destination URL
            </p>
            <p className={`mt-1 break-all font-mono text-xs ${t.heading}`}>{targetUrl}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={downloadPng}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${t.primaryBtn}`}
            >
              <Download className="h-3.5 w-3.5" /> Download QR PNG
            </button>
            <button
              type="button"
              onClick={() => copyLink(targetUrl)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium ${t.secondaryBtn}`}
            >
              <Copy className="h-3.5 w-3.5" /> {copied ? "Copied!" : "Copy URL"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium ${t.secondaryBtn}`}
            >
              <Printer className="h-3.5 w-3.5" /> Print Table Card
            </button>
            <a
              href={targetUrl}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium ${t.secondaryBtn}`}
            >
              <ExternalLink className="h-3.5 w-3.5" /> Preview Menu
            </a>
          </div>
        </div>

        {/* Right: Stylish Printable QR Card Preview */}
        <div className={`flex flex-col items-center justify-center rounded-xl p-8 ${t.card}`}>
          <div className="w-full max-w-xs rounded-2xl border border-[#D4A857]/40 bg-[#0D0B0A] p-6 text-center text-[#F5EFE6] shadow-xl">
            <p className="font-serif text-lg font-bold tracking-[0.22em] text-[#D4A857]">
              NORD THINGS
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.28em] text-[#9C9286]">
              Kitchen &amp; Café
            </p>

            <div className="my-5 inline-block rounded-xl bg-white p-3">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code for ${activeTableLabel}`}
                  className="h-44 w-44"
                />
              ) : (
                <div className="flex h-44 w-44 items-center justify-center text-xs text-slate-400">
                  Generating QR...
                </div>
              )}
            </div>

            <div className="inline-block rounded-full border border-[#D4A857]/40 bg-[#D4A857]/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#D4A857]">
              {activeTableLabel === "ALL" ? "Digital Menu" : activeTableLabel}
            </div>
            <p className="mt-3 text-[11px] text-[#9C9286]">
              Scan with your camera to browse our menu
            </p>
          </div>
        </div>
      </div>

      {/* Quick Table Links Directory */}
      <div className={`rounded-xl p-5 ${t.card}`}>
        <h3 className={`mb-3 text-sm font-semibold ${t.heading}`}>
          All Tables Quick QR Links
        </h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {tableOptions.map((tb) => {
            const url = `${origin}/qr-menu?table=${encodeURIComponent(tb)}${
              selectedRestaurant ? `&branch=${encodeURIComponent(selectedRestaurant)}` : ""
            }`;
            return (
              <div
                key={tb}
                className={`flex items-center justify-between rounded-lg p-3 text-xs ${t.cardSubtle}`}
              >
                <div>
                  <p className={`font-semibold ${t.heading}`}>{tb}</p>
                  <p className={`text-[10px] ${t.muted}`}>View-only QR Menu</p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTable(tb);
                      setCustomTable("");
                    }}
                    className={`rounded px-2 py-1 text-[10px] font-medium ${t.primaryBtn}`}
                  >
                    Select
                  </button>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className={`rounded px-2 py-1 text-[10px] ${t.secondaryBtn}`}
                  >
                    Open
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
