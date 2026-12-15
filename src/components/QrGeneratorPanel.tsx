"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { Download, ExternalLink, Printer, QrCode } from "lucide-react";
import Link from "next/link";
import { NordLogo } from "./Logo";

const TABLE_PRESETS = [
  "General Menu (All Tables)",
  "Table 01",
  "Table 02",
  "Table 03",
  "Table 04",
  "Table 05",
  "Table 06",
  "Family Booth 01",
  "Family Booth 02",
  "Courtyard Lounge",
];

export function QrGeneratorPanel({
  brandName = "NORD THINGS",
  tagline = "KITCHEN & CAFÉ",
}: {
  brandName?: string;
  tagline?: string;
}) {
  const [selectedTable, setSelectedTable] = useState("Table 01");
  const [origin, setOrigin] = useState("http://localhost:3000");
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const targetPath =
    selectedTable === "General Menu (All Tables)"
      ? "/qr-menu"
      : `/qr-menu?table=${encodeURIComponent(selectedTable)}`;
  const targetUrl = `${origin}${targetPath}`;

  const qrMatrix = useMemo(() => {
    try {
      const qr = QRCode.create(targetUrl, { errorCorrectionLevel: "H" });
      return qr.modules;
    } catch {
      return null;
    }
  }, [targetUrl]);

  const downloadPng = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 760;
      canvas.height = 920;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#070606";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Gold border
      ctx.strokeStyle = "#D4A857";
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

      // Title
      ctx.fillStyle = "#F7F3EB";
      ctx.font = "600 40px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(brandName, canvas.width / 2, 95);

      ctx.fillStyle = "#D4A857";
      ctx.font = "500 16px sans-serif";
      ctx.fillText(tagline, canvas.width / 2, 128);

      // QR SVG
      ctx.drawImage(img, 110, 170, 540, 540);

      // Table & Scan prompt
      ctx.fillStyle = "#F3E6CE";
      ctx.font = "600 28px Georgia, serif";
      ctx.fillText(selectedTable, canvas.width / 2, 775);

      ctx.fillStyle = "#B8AD9E";
      ctx.font = "400 18px sans-serif";
      ctx.fillText("SCAN TO VIEW DIGITAL MENU", canvas.width / 2, 825);
      ctx.fillText("ORDER DIRECTLY WITH YOUR WAITER", canvas.width / 2, 855);

      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `nord-things-${selectedTable.toLowerCase().replace(/\s+/g, "-")}-qr.png`;
      a.click();
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const size = qrMatrix?.size || 29;
  const centerStart = Math.floor(size / 2) - 3;
  const centerEnd = Math.floor(size / 2) + 3;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Controls */}
      <div className="lg:col-span-5 p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/20 space-y-5">
        <div className="flex items-center gap-2 text-[#D4A857] text-xs uppercase tracking-[0.22em]">
          <QrCode className="w-4 h-4" />
          <span>Table QR Code Studio</span>
        </div>
        <h2 className="font-serif text-3xl text-[#F7F3EB]">
          Stylish Menu QR Generator
        </h2>
        <p className="text-xs text-[#B8AD9E] leading-relaxed">
          Generate luxury table QR codes that open the compact, view-only digital menu
          (categories, short descriptions, prices &amp; add-ons) so guests can order
          directly with their waiter.
        </p>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-2">
            Select Table / Target
          </label>
          <select
            value={selectedTable}
            onChange={(e) => setSelectedTable(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-sm text-[#F7F3EB]"
          >
            {TABLE_PRESETS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="p-3.5 rounded-xl bg-[#070606] border border-[#D4A857]/15 text-xs text-[#B8AD9E] break-all">
          <span className="text-[#D4A857] uppercase text-[10px] tracking-[0.16em] block mb-1">
            Encoded Menu URL
          </span>
          {targetUrl}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={downloadPng}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[#F3E6CE] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download PNG
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#D4A857]/35 text-xs uppercase tracking-[0.18em] text-[#F3E6CE] hover:bg-[#1E1612] cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#D4A857]" />
            Print Tent
          </button>
          <Link
            href={targetPath}
            target="_blank"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#D4A857]/25 text-xs uppercase tracking-[0.16em] text-[#D4A857] hover:bg-[#1E1612]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Preview View-Only QR Menu
          </Link>
        </div>
      </div>

      {/* Stylish Branded QR Card Preview */}
      <div className="lg:col-span-7 flex justify-center">
        <div className="w-full max-w-sm rounded-[2rem] bg-gradient-to-b from-[#120E0B] via-[#090807] to-[#120E0B] border border-[#D4A857]/40 p-7 text-center shadow-[0_30px_90px_rgba(0,0,0,0.85)] space-y-5">
          <div className="flex justify-center">
            <NordLogo brandName={brandName} tagline={tagline} />
          </div>

          <div className="p-4 rounded-2xl bg-[#070606] border border-[#D4A857]/30 inline-block">
            {qrMatrix && (
              <svg
                ref={svgRef}
                viewBox={`0 0 ${size + 2} ${size + 2}`}
                className="w-60 h-60 sm:w-64 sm:h-64"
                role="img"
                aria-label={`QR Code for ${selectedTable}`}
              >
                <rect width={size + 2} height={size + 2} fill="#070606" rx="1.5" />
                {Array.from({ length: size }).map((_, row) =>
                  Array.from({ length: size }).map((__, col) => {
                    const isCenter =
                      row >= centerStart &&
                      row <= centerEnd &&
                      col >= centerStart &&
                      col <= centerEnd;
                    if (isCenter) return null;
                    if (!qrMatrix.get(row, col)) return null;
                    const isFinder =
                      (row < 7 && col < 7) ||
                      (row < 7 && col >= size - 7) ||
                      (row >= size - 7 && col < 7);
                    return (
                      <rect
                        key={`${row}-${col}`}
                        x={col + 1}
                        y={row + 1}
                        width={0.86}
                        height={0.86}
                        rx={isFinder ? 0.2 : 0.38}
                        fill={isFinder ? "#F3E6CE" : "#D4A857"}
                      />
                    );
                  })
                )}
                {/* Center Gold N Emblem */}
                <g transform={`translate(${centerStart + 1}, ${centerStart + 1})`}>
                  <rect
                    width={7}
                    height={7}
                    rx={1.4}
                    fill="#110F0E"
                    stroke="#D4A857"
                    strokeWidth={0.35}
                  />
                  <path
                    d="M2.1 5.4V1.7L4.9 5.3V1.7"
                    stroke="#F3E6CE"
                    strokeWidth={0.65}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </g>
              </svg>
            )}
          </div>

          <div className="space-y-1">
            <p className="font-serif text-2xl text-[#F3E6CE]">{selectedTable}</p>
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#D4A857]">
              Scan to Browse Digital Menu
            </p>
            <p className="text-xs text-[#B8AD9E]/80">
              View dishes &amp; prices · Order directly with your waiter
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
