"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Layers, Sparkles } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const LAYERS = [
  {
    id: "top-bun",
    className: "layer-top-bun",
    num: "01",
    name: "Glazed Brioche Crown",
    note: "Toasted Normandy butter & white sesame",
    clip: "inset(3% 10% 77.5% 10%)",
    z: "z-60",
    explodedY: -54,
    assembledY: 66,
  },
  {
    id: "cheese",
    className: "layer-cheese",
    num: "02",
    name: "18-Month Aged Cheddar",
    note: "Double-melted sharp Somerset cheddar",
    clip: "inset(22.5% 10% 64% 10%)",
    z: "z-50",
    explodedY: -32,
    assembledY: 38,
  },
  {
    id: "veggies",
    className: "layer-veggies",
    num: "03",
    name: "Crisp Garden & Vine",
    note: "Baby gem lettuce & heirloom red tomato",
    clip: "inset(36% 10% 46.5% 10%)",
    z: "z-40",
    explodedY: -12,
    assembledY: 14,
  },
  {
    id: "patty",
    className: "layer-patty",
    num: "04",
    name: "Double Wagyu Smash",
    note: "Cast-iron seared with lacy caramelized crust",
    clip: "inset(54% 10% 26.5% 10%)",
    z: "z-30",
    explodedY: 10,
    assembledY: -12,
  },
  {
    id: "sauce",
    className: "layer-sauce",
    num: "05",
    name: "Black Truffle Aioli",
    note: "Roasted garlic emulsion & Umbrian truffle",
    clip: "inset(73.5% 10% 17% 10%)",
    z: "z-20",
    explodedY: 32,
    assembledY: -36,
  },
  {
    id: "bottom-bun",
    className: "layer-bottom-bun",
    num: "06",
    name: "Toasted Brioche Base",
    note: "Griddled golden to seal every juice",
    clip: "inset(83% 10% 3% 10%)",
    z: "z-10",
    explodedY: 54,
    assembledY: -60,
  },
];

export function ExplodedBurgerSection({
  onExploreBurgers,
}: {
  onExploreBurgers: () => void;
}) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const [assembled, setAssembled] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const stack = stackRef.current;
    if (!section || !stack) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top 65%",
            end: "bottom 80%",
            scrub: 0.9,
            onUpdate: (self) => {
              setAssembled(self.progress > 0.72);
            },
          },
        });

        LAYERS.forEach((layer) => {
          tl.fromTo(
            `.${layer.className}`,
            { y: layer.explodedY },
            { y: layer.assembledY, ease: "power2.out" },
            0
          );
        });
      }, sectionRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  const toggleManual = () => {
    const next = !assembled;
    setAssembled(next);
    LAYERS.forEach((layer) => {
      gsap.to(`.${layer.className}`, {
        y: next ? layer.assembledY : layer.explodedY,
        duration: 0.75,
        ease: "power3.out",
      });
    });
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Exploded Burger Assembly"
      className="relative bg-gradient-to-b from-[#070606] via-[#120D0A] to-[#070606] py-24 sm:py-32 border-y border-[#D4A857]/15 overflow-hidden"
    >
      {/* Warm Ambient Spotlight */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 52%, rgba(212, 168, 87, 0.16), transparent 60%)",
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="text-center max-w-2xl mx-auto mb-14 sm:mb-20">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1E1612] border border-[#D4A857]/30 mb-4">
            <Layers className="w-3.5 h-3.5 text-[#D4A857]" />
            <span className="text-[10px] uppercase tracking-[0.28em] text-[#F3E6CE]">
              Anatomy of Perfection
            </span>
          </div>
          <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#F7F3EB] tracking-tight">
            Six Layers.{" "}
            <span className="italic text-[#D4A857] font-normal">One Obsession.</span>
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#B8AD9E] leading-relaxed">
            Scroll to watch each real culinary layer lock into place—or toggle the
            assembly below to inspect every ingredient of The Nord Double Wagyu Smash.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Callouts (1-3) */}
          <div className="lg:col-span-3 space-y-6 order-2 lg:order-1">
            {LAYERS.slice(0, 3).map((layer) => (
              <div
                key={layer.id}
                className="p-4 rounded-2xl bg-[#110F0E]/85 border border-[#D4A857]/15 backdrop-blur-md"
              >
                <div className="flex items-center gap-2 text-[#D4A857] text-xs font-mono">
                  <span>{layer.num}</span>
                  <span className="h-px flex-1 bg-[#D4A857]/25" />
                </div>
                <h3 className="mt-2 font-serif text-xl text-[#F7F3EB]">{layer.name}</h3>
                <p className="mt-1 text-xs text-[#B8AD9E]">{layer.note}</p>
              </div>
            ))}
          </div>

          {/* Center Real-Photo Exploded Assembly */}
          <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col items-center">
            <div
              ref={stackRef}
              className="relative w-full max-w-[360px] h-[460px] sm:h-[510px] flex items-center justify-center"
            >
              {/* Subtle pedestal glow */}
              <div
                aria-hidden="true"
                className="absolute bottom-6 w-64 h-12 rounded-full bg-[#D4A857]/18 blur-2xl"
              />

              <div className="relative w-[280px] sm:w-[320px] aspect-[2/3]">
                {LAYERS.map((layer) => (
                  <div
                    key={layer.id}
                    style={{ clipPath: layer.clip }}
                    className={`${layer.className} ${layer.z} absolute inset-0 mix-blend-lighten will-change-transform`}
                  >
                    <img
                      src="/images/exploded-burger.jpg"
                      alt={layer.name}
                      className="w-full h-full object-contain select-none pointer-events-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={toggleManual}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#D4A857]/40 bg-[#1E1612] text-xs uppercase tracking-[0.2em] text-[#F3E6CE] hover:border-[#D4A857] transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#D4A857]" />
                {assembled ? "Explode Layers" : "Assemble Burger"}
              </button>
              <button
                type="button"
                onClick={onExploreBurgers}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#F3E6CE] transition-all cursor-pointer"
              >
                Order Smash Burger
              </button>
            </div>
          </div>

          {/* Right Callouts (4-6) */}
          <div className="lg:col-span-3 space-y-6 order-3">
            {LAYERS.slice(3, 6).map((layer) => (
              <div
                key={layer.id}
                className="p-4 rounded-2xl bg-[#110F0E]/85 border border-[#D4A857]/15 backdrop-blur-md"
              >
                <div className="flex items-center gap-2 text-[#D4A857] text-xs font-mono">
                  <span>{layer.num}</span>
                  <span className="h-px flex-1 bg-[#D4A857]/25" />
                </div>
                <h3 className="mt-2 font-serif text-xl text-[#F7F3EB]">{layer.name}</h3>
                <p className="mt-1 text-xs text-[#B8AD9E]">{layer.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
