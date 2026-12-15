"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import type { CmsConfig } from "@/types";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms";

gsap.registerPlugin(ScrollTrigger);

export function StorytellingSection({
  onExploreCategory,
  cms = DEFAULT_CMS_CONFIG,
}: {
  onExploreCategory: (slug: string) => void;
  cms?: CmsConfig;
}) {
  const chapters = cms.storytelling.chapters.filter((c) => c.visible !== false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const cards = gsap.utils.toArray<HTMLElement>(".story-chapter");
        cards.forEach((card) => {
          const imgWrap = card.querySelector(".story-img-wrap");
          const img = card.querySelector(".story-img");
          const textEls = card.querySelectorAll(".story-reveal");

          if (imgWrap) {
            gsap.fromTo(
              imgWrap,
              { clipPath: "inset(14% 6% 14% 6% round 1.5rem)", opacity: 0.4 },
              {
                clipPath: "inset(0% 0% 0% 0% round 1.5rem)",
                opacity: 1,
                duration: 1.1,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: card,
                  start: "top 80%",
                  end: "top 30%",
                  scrub: 0.7,
                },
              }
            );
          }

          if (img) {
            gsap.fromTo(
              img,
              { scale: 1.14, yPercent: -5 },
              {
                scale: 1,
                yPercent: 5,
                ease: "none",
                scrollTrigger: {
                  trigger: card,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              }
            );
          }

          if (textEls.length > 0) {
            gsap.fromTo(
              textEls,
              { y: 36, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.85,
                stagger: 0.1,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: card,
                  start: "top 75%",
                  toggleActions: "play none none reverse",
                },
              }
            );
          }
        });
      }, containerRef);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      aria-label="Signature Food Storytelling"
      className="relative bg-[#070606] py-20 sm:py-28 border-t border-[#D4A857]/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        {/* Section Intro */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16 sm:mb-24">
          <div>
            <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
              {cms.storytelling.eyebrow}
            </p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-6xl text-[#F7F3EB] tracking-tight">
              {cms.storytelling.title}{" "}
              <span className="italic text-[#D4A857] font-normal">{cms.storytelling.accent}</span>
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#B8AD9E] max-w-md leading-relaxed">
            {cms.storytelling.subtitle}
          </p>
        </div>

        {/* Chapters */}
        <div className="space-y-24 sm:space-y-36">
          {chapters.map((chapter, idx) => {
            const isReversed = idx % 2 === 1;
            return (
              <article
                key={chapter.number}
                className="story-chapter grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center"
              >
                {/* Image Column */}
                <div
                  className={`lg:col-span-7 ${
                    isReversed ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  <div className="story-img-wrap relative aspect-[16/11] sm:aspect-[16/10] w-full overflow-hidden rounded-3xl bg-[#110F0E] border border-[#D4A857]/15 shadow-[0_30px_80px_rgba(0,0,0,0.75)]">
                    <img
                      src={chapter.image}
                      alt={chapter.title}
                      loading="lazy"
                      className="story-img w-full h-full object-cover will-change-transform"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#070606]/70 via-transparent to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between">
                      <span className="px-3.5 py-1.5 rounded-full bg-[#070606]/75 backdrop-blur-md border border-[#D4A857]/25 text-[11px] uppercase tracking-[0.2em] text-[#F3E6CE]">
                        {chapter.detail}
                      </span>
                      <span className="font-serif text-3xl sm:text-4xl text-[#D4A857]/80">
                        {chapter.number}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Text Column */}
                <div
                  className={`lg:col-span-5 space-y-6 ${
                    isReversed ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <div className="story-reveal flex items-center gap-4">
                    <span className="font-serif text-5xl sm:text-6xl text-[#D4A857]/35 leading-none">
                      {chapter.number}
                    </span>
                    <div className="h-px flex-1 bg-gradient-to-r from-[#D4A857]/40 to-transparent" />
                    <span className="text-[11px] uppercase tracking-[0.28em] text-[#D4A857]">
                      {chapter.eyebrow}
                    </span>
                  </div>

                  <h3 className="story-reveal font-serif text-3xl sm:text-4xl lg:text-5xl text-[#F7F3EB] leading-[1.06] tracking-tight">
                    {chapter.title}
                  </h3>

                  <p className="story-reveal text-base text-[#B8AD9E] leading-relaxed font-light">
                    {chapter.description}
                  </p>

                  <div className="story-reveal pt-2">
                    <button
                      type="button"
                      onClick={() => onExploreCategory(chapter.categorySlug)}
                      className="group inline-flex items-center gap-3 px-6 py-3.5 rounded-full border border-[#D4A857]/40 bg-[#110F0E] text-xs uppercase tracking-[0.22em] text-[#F3E6CE] hover:bg-[#D4A857] hover:text-[#070606] transition-all cursor-pointer"
                    >
                      Explore Chapter
                      <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
