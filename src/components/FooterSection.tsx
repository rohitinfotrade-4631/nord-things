"use client";

import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { Category, CmsConfig } from "@/types";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms";
import { NordLogo } from "./Logo";
import { LuxuryIcon } from "./LuxuryIcon";

export function FooterSection({
  categories = [],
  cms = DEFAULT_CMS_CONFIG,
}: {
  categories?: Category[];
  cms?: CmsConfig;
}) {
  return (
    <footer className="bg-[#050404] border-t border-[#D4A857]/20 pt-20 pb-10 text-[#B8AD9E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-14 border-b border-[#D4A857]/15">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <NordLogo brandName={cms.brand.name} tagline={cms.brand.tagline} />
            <p className="text-sm leading-relaxed max-w-sm">{cms.brand.description}</p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label={`${cms.brand.name} Instagram`}
                className="w-9 h-9 rounded-full border border-[#D4A857]/25 flex items-center justify-center text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606] transition-colors"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href={`mailto:${cms.contact.email}`}
                aria-label={`Email ${cms.brand.name}`}
                className="w-9 h-9 rounded-full border border-[#D4A857]/25 flex items-center justify-center text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606] transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links (No Admin/CMS link exposed publicly) */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-[11px] uppercase tracking-[0.26em] text-[#D4A857]">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: "Home", href: "/" },
                { label: "Menu", href: "/menu" },
                { label: "Our Story", href: "/our-story" },
                { label: "Gallery", href: "/gallery" },
                { label: "Reservations", href: "/reservation" },
                { label: "Contact", href: "/contact" },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-[#F3E6CE] transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Menu Categories */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[11px] uppercase tracking-[0.26em] text-[#D4A857]">
              Menu Chapters
            </h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              {categories.slice(0, 12).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/menu?category=${encodeURIComponent(cat.slug)}`}
                  className="inline-flex items-center gap-1.5 hover:text-[#F3E6CE] transition-colors truncate"
                >
                  <LuxuryIcon name={cat.icon} className="w-3 h-3 text-[#D4A857] shrink-0" />
                  <span className="truncate">{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Contact & Location */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[11px] uppercase tracking-[0.26em] text-[#D4A857]">
              Visit &amp; Hours
            </h3>
            <div className="space-y-3 text-sm">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D4A857] shrink-0 mt-0.5" />
                <span>{cms.contact.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#D4A857] shrink-0" />
                <span>{cms.contact.phone}</span>
              </p>
              <div className="pt-2 text-xs text-[#B8AD9E]/80 space-y-1">
                <p>Mon – Thu: {cms.contact.hoursWeekday}</p>
                <p>Fri – Sun: {cms.contact.hoursWeekend}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#B8AD9E]/60">
          <p>{cms.brand.copyright}</p>
          <p>Crafted in Charcoal, Espresso &amp; Gold.</p>
        </div>
      </div>
    </footer>
  );
}
