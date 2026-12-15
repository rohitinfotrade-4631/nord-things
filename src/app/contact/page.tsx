import React from "react";
import Link from "next/link";
import { Clock, Mail, MapPin, Phone, ShieldCheck, Car } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { getCmsConfig } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function ContactPage() {
  const cms = getCmsConfig();
  return (
    <PageShell>
      {/* Hero */}
      <section className="relative pt-32 pb-16 sm:pt-40 sm:pb-20 bg-[#070606] border-b border-[#D4A857]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
            Concierge &amp; Location
          </p>
          <h1 className="mt-3 font-serif text-5xl sm:text-6xl lg:text-7xl text-[#F7F3EB] tracking-tight">
            Visit{" "}
            <span className="italic text-[#D4A857] font-normal">NORD THINGS.</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#B8AD9E] max-w-2xl leading-relaxed font-light">
            Located in the quiet tree-lined enclave of Banjara Hills, Hyderabad. Reach our
            concierge for private dining, tasting events, or bespoke cake orders.
          </p>
        </div>
      </section>

      {/* Details & Map */}
      <section className="py-20 sm:py-28 bg-[#0B0908]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Info Cards */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-7 rounded-3xl bg-[#110F0E] border border-[#D4A857]/20 space-y-5">
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-[#D4A857] shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A857]">
                    Flagship Address
                  </p>
                  <p className="mt-1 font-serif text-2xl text-[#F7F3EB]">
                    {cms.brand.name} {cms.brand.tagline}
                  </p>
                  <p className="mt-1 text-sm text-[#B8AD9E]">{cms.contact.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pt-4 border-t border-[#D4A857]/10">
                <Phone className="w-5 h-5 text-[#D4A857] shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A857]">
                    Reservations &amp; Concierge
                  </p>
                  <p className="mt-1 text-base text-[#F7F3EB]">{cms.contact.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pt-4 border-t border-[#D4A857]/10">
                <Mail className="w-5 h-5 text-[#D4A857] shrink-0 mt-1" />
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A857]">
                    Private Events &amp; Press
                  </p>
                  <p className="mt-1 text-base text-[#F7F3EB]">{cms.contact.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pt-4 border-t border-[#D4A857]/10">
                <Clock className="w-5 h-5 text-[#D4A857] shrink-0 mt-1" />
                <div className="w-full">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A857]">
                    Opening Hours
                  </p>
                  <div className="mt-2 space-y-1.5 text-sm text-[#B8AD9E]">
                    <div className="flex justify-between">
                      <span>Monday – Thursday</span>
                      <span className="text-[#F7F3EB]">{cms.contact.hoursWeekday}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Friday – Sunday</span>
                      <span className="text-[#F7F3EB]">{cms.contact.hoursWeekend}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15 space-y-2">
                <Car className="w-4 h-4 text-[#D4A857]" />
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F7F3EB]">
                  Complimentary Valet
                </p>
                <p className="text-xs text-[#B8AD9E]">{cms.contact.valetNote}</p>
              </div>
              <div className="p-5 rounded-2xl bg-[#110F0E] border border-[#D4A857]/15 space-y-2">
                <ShieldCheck className="w-4 h-4 text-[#D4A857]" />
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F7F3EB]">
                  Smart Casual Dress
                </p>
                <p className="text-xs text-[#B8AD9E]">{cms.contact.dressCode}</p>
              </div>
            </div>

            <Link
              href="/reservation"
              className="block w-full text-center py-4 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.22em] hover:bg-[#F3E6CE] transition-colors"
            >
              Reserve a Table Online
            </Link>
          </div>

          {/* Map & Location Card */}
          <div className="lg:col-span-7 rounded-3xl overflow-hidden bg-[#110F0E] border border-[#D4A857]/20 flex flex-col">
            <div className="relative flex-1 min-h-[380px]">
              <iframe
                title="NORD THINGS Banjara Hills Location"
                src="https://www.openstreetmap.org/export/embed.html?bbox=78.426%2C17.405%2C78.456%2C17.425&layer=mapnik"
                className="w-full h-full min-h-[420px] grayscale contrast-125 invert-[0.9] hue-rotate-180 border-0"
                loading="lazy"
              />
            </div>
            <div className="p-6 bg-[#110F0E] border-t border-[#D4A857]/15 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-serif text-xl text-[#F7F3EB]">
                  Banjara Hills · Road No. 12
                </p>
                <p className="text-xs text-[#B8AD9E]">
                  15 minutes from Jubilee Hills Checkpost
                </p>
              </div>
              <a
                href="https://maps.google.com/?q=Banjara+Hills+Road+No+12+Hyderabad"
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 rounded-full border border-[#D4A857]/40 text-xs uppercase tracking-[0.18em] text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606] transition-colors"
              >
                Open in Maps
              </a>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
