import React from "react";
import Link from "next/link";
import { ArrowRight, Award, Coffee, Flame, Sparkles } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { OurStorySection } from "@/components/OurStorySection";
import { getCmsConfig } from "@/lib/db";

export const dynamic = "force-dynamic";

const PILLARS = [
  {
    icon: Flame,
    title: "35-Day Salt Chamber & Live Fire",
    description:
      "Every prime cut is dry-aged in-house inside a custom Himalayan pink-salt chamber for thirty-five days, concentrating umami before meeting glowing Binchotan charcoal and aged applewood.",
  },
  {
    icon: Coffee,
    title: "Single-Estate Nordic Roastery",
    description:
      "We roast small-lot Chikmagalur and Ethiopian Yirgacheffe beans weekly to a bright Nordic profile, pulled at 9 bars or hand-brewed at 93°C for clarity and sweetness.",
  },
  {
    icon: Award,
    title: "72-Hour Natural Fermentation",
    description:
      "Our sourdough crusts, brioche burger crowns, and country loaves ferment slowly for three days using heritage stone-milled flour and cultured Normandy butter.",
  },
];

const TIMELINE = [
  {
    year: "2021",
    title: "The First Roastery Bar",
    detail:
      "Started as an intimate 14-seat Nordic espresso atelier in Jubilee Hills celebrating slow pour-overs and laminated pastries.",
  },
  {
    year: "2023",
    title: "The Open-Hearth Kitchen",
    detail:
      "Expanded into a full-service evening dining room with a custom stone pizza oven and Himalayan salt dry-aging cellar.",
  },
  {
    year: "2026",
    title: "NORD THINGS Flagship",
    detail:
      "Reimagined in Banjara Hills—uniting specialty coffee culture, wood-fired gastronomy, and modern Indian heritage plates under warm pendant light.",
  },
];

const LEADERSHIP = [
  {
    name: "Vikramaditya Rao",
    role: "Executive Culinary Director",
    bio: "Trained in Copenhagen and Mumbai, leading our live-fire hearth, dry-aging program, and seasonal tasting menus.",
    image: "/images/chef-story.jpg",
  },
  {
    name: "Ananya Deshmukh",
    role: "Head of Roastery & Botanicals",
    bio: "Q-Grader and beverage architect behind our single-origin espresso program and zero-proof smoked elixirs.",
    image: "/images/menu-coffee.jpg",
  },
  {
    name: "Kabir Sengupta",
    role: "Head Pastry & Fermentation Chef",
    bio: "Oversees our 72-hour sourdough bakery and Valrhona single-origin midnight patisserie.",
    image: "/images/story-sweet.jpg",
  },
];

export default function OurStoryPage() {
  const cms = getCmsConfig();
  return (
    <PageShell>
      {/* Hero */}
      <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-24 bg-[#070606] border-b border-[#D4A857]/15 overflow-hidden">
        <div className="absolute inset-0 opacity-35">
          <img
            src="/images/hero-interior.jpg"
            alt="NORD THINGS dining room"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070606] via-[#070606]/75 to-[#070606]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1E1612]/85 border border-[#D4A857]/30 mb-5">
            <Sparkles className="w-3.5 h-3.5 text-[#D4A857]" />
            <span className="text-[10px] uppercase tracking-[0.28em] text-[#F3E6CE]">
              Est. 2021 · Banjara Hills
            </span>
          </div>
          <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl text-[#F7F3EB] tracking-tight max-w-4xl">
            Where Nordic Restraint Meets{" "}
            <span className="italic text-[#D4A857] font-normal">
              Warmth &amp; Fire.
            </span>
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[#B8AD9E] max-w-2xl leading-relaxed font-light">
            NORD THINGS is an architectural sanctuary for unhurried dining—built around
            honest provenance, patient fermentation, and dramatic evening hospitality.
          </p>
        </div>
      </section>

      <OurStorySection cms={cms} />

      {/* Three Culinary Pillars */}
      <section className="py-20 sm:py-28 bg-[#0B0908] border-t border-[#D4A857]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="mb-14">
            <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
              Craft &amp; Provenance
            </p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#F7F3EB]">
              Three Pillars of Our Kitchen
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PILLARS.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="p-7 rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 space-y-4"
                >
                  <div className="w-11 h-11 rounded-full bg-[#1E1612] border border-[#D4A857]/30 flex items-center justify-center text-[#D4A857]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-2xl text-[#F7F3EB]">{p.title}</h3>
                  <p className="text-sm text-[#B8AD9E] leading-relaxed font-light">
                    {p.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-20 sm:py-28 bg-[#070606] border-t border-[#D4A857]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
            Our Evolution
          </p>
          <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#F7F3EB] mb-12">
            From Espresso Atelier to Flagship
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TIMELINE.map((t) => (
              <div
                key={t.year}
                className="p-7 rounded-3xl bg-[#110F0E]/80 border border-[#D4A857]/20"
              >
                <span className="font-serif text-4xl text-[#D4A857]">{t.year}</span>
                <h3 className="mt-3 font-serif text-2xl text-[#F7F3EB]">{t.title}</h3>
                <p className="mt-2 text-sm text-[#B8AD9E] leading-relaxed font-light">
                  {t.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Culinary Leadership */}
      <section className="py-20 sm:py-28 bg-[#0B0908] border-t border-[#D4A857]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
                The People
              </p>
              <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#F7F3EB]">
                Culinary Leadership
              </h2>
            </div>
            <Link
              href="/reservation"
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#F3E6CE] transition-colors w-fit"
            >
              Book Chef’s Counter
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {LEADERSHIP.map((person) => (
              <div
                key={person.name}
                className="rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 overflow-hidden"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={person.image}
                    alt={person.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A857]">
                    {person.role}
                  </p>
                  <h3 className="font-serif text-2xl text-[#F7F3EB]">{person.name}</h3>
                  <p className="text-sm text-[#B8AD9E] leading-relaxed font-light">
                    {person.bio}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
