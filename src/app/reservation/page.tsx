import React from "react";
import { PageShell } from "@/components/PageShell";
import { ReservationSection } from "@/components/ReservationSection";
import { getCmsConfig } from "@/lib/db";
import { IndianRupee, Sparkles, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default function ReservationPage() {
  const cms = getCmsConfig();
  const adv = cms.commerce.reservationAdvance;

  const SEATING_ZONES = [
    {
      icon: Sparkles,
      name: "Solo & 2-Seater Tables",
      capacity: "1 – 2 Guests",
      description:
        "Individual roastery counter seats for solo diners and candlelit 2-seater booths.",
    },
    {
      icon: Users,
      name: "4-Seater & 6-Seater Dining",
      capacity: "3 – 6 Guests",
      description:
        "Classic espresso-wood tables and plush corner booths for friends and colleagues.",
    },
    {
      icon: IndianRupee,
      name: `Family & ₹${adv} Advance`,
      capacity: `7 – 16 Guests · ₹${adv} Deposit`,
      description: `Grand family tables and courtyard lounge. ₹${adv} advance charge is 100% adjusted in your final bill.`,
    },
  ];

  return (
    <PageShell>
      <section className="relative pt-32 pb-12 sm:pt-40 sm:pb-14 bg-[#070606] border-b border-[#D4A857]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
            Evening Hospitality
          </p>
          <h1 className="mt-3 font-serif text-5xl sm:text-6xl lg:text-7xl text-[#F7F3EB] tracking-tight">
            Table{" "}
            <span className="italic text-[#D4A857] font-normal">Reservations.</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#B8AD9E] max-w-2xl leading-relaxed font-light">
            Book solo, 2-seater, 4-seater, 6-seater, or grand family dining tables.
            Advance reservations require a ₹{adv} deposit, fully redeemable on your bill.
          </p>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {SEATING_ZONES.map((zone) => {
              const Icon = zone.icon;
              return (
                <div
                  key={zone.name}
                  className="p-6 rounded-3xl bg-[#110F0E] border border-[#D4A857]/20 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="w-5 h-5 text-[#D4A857]" />
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[#D4A857]">
                      {zone.capacity}
                    </span>
                  </div>
                  <h2 className="font-serif text-2xl text-[#F7F3EB]">{zone.name}</h2>
                  <p className="text-xs sm:text-sm text-[#B8AD9E] leading-relaxed font-light">
                    {zone.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <ReservationSection
        advanceAmount={adv}
        confirmationMessage={cms.commerce.reservationConfirmationMessage}
      />
    </PageShell>
  );
}
