"use client";

import React from "react";
import { motion } from "framer-motion";
import type { CmsConfig } from "@/types";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms";

export function OurStorySection({ cms = DEFAULT_CMS_CONFIG }: { cms?: CmsConfig }) {
  return (
    <section
      id="story"
      aria-label="Our Story"
      className="relative py-24 sm:py-32 bg-[#070606] border-t border-[#D4A857]/10 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left Editorial Collage */}
        <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-end">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7 }}
            className="col-span-7 aspect-[3/4] rounded-3xl overflow-hidden border border-[#D4A857]/20 bg-[#110F0E]"
          >
            <img
              src="/images/chef-story.jpg"
              alt="Executive chef garnishing a dish"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </motion.div>

          <div className="col-span-5 space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7, delay: 0.12 }}
              className="aspect-square rounded-2xl overflow-hidden border border-[#D4A857]/20 bg-[#110F0E]"
            >
              <img
                src="/images/menu-coffee.jpg"
                alt="Specialty coffee preparation"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7, delay: 0.22 }}
              className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#D4A857]/20 bg-[#110F0E]"
            >
              <img
                src="/images/hero-interior.jpg"
                alt="Warm candlelit dining room"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </motion.div>
          </div>
        </div>

        {/* Right Narrative */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75 }}
          className="lg:col-span-6 space-y-6"
        >
          <p className="text-[11px] uppercase tracking-[0.34em] text-[#D4A857]">
            {cms.ourStory.eyebrow}
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#F7F3EB] leading-[1.04] tracking-tight">
            {cms.ourStory.headline}{" "}
            <span className="italic text-[#D4A857] font-normal">
              {cms.ourStory.headlineAccent}
            </span>
          </h2>
          <p className="text-base sm:text-lg text-[#B8AD9E] leading-relaxed font-light">
            {cms.ourStory.paragraph1}
          </p>
          <p className="text-sm sm:text-base text-[#B8AD9E]/90 leading-relaxed font-light">
            {cms.ourStory.paragraph2}
          </p>

          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#D4A857]/15">
            <div>
              <p className="font-serif text-3xl text-[#D4A857]">{cms.ourStory.stat1Value}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-[#B8AD9E]">
                {cms.ourStory.stat1Label}
              </p>
            </div>
            <div>
              <p className="font-serif text-3xl text-[#D4A857]">{cms.ourStory.stat2Value}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-[#B8AD9E]">
                {cms.ourStory.stat2Label}
              </p>
            </div>
            <div>
              <p className="font-serif text-3xl text-[#D4A857]">{cms.ourStory.stat3Value}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-[#B8AD9E]">
                {cms.ourStory.stat3Label}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
