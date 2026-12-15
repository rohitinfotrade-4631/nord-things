import React from "react";

export function NordLogo({
  brandName = "NORD THINGS",
  tagline = "KITCHEN & CAFÉ",
  compact = false,
  className = "",
}: {
  brandName?: string;
  tagline?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* Sculpted gold flame/ribbon N emblem matching brand artwork */}
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="nordGoldGrad" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F3E6CE" />
            <stop offset="45%" stopColor="#D4A857" />
            <stop offset="100%" stopColor="#9C712B" />
          </linearGradient>
        </defs>
        <path
          d="M11 32C11 32 9.5 23 11.5 14C12.5 9.5 16 6 16 6C16 6 14.5 11.5 16 15.5C18.5 22 25.5 28 25.5 28L25.5 11.5C25.5 9 27 6.5 29 5.5C29 5.5 30 11 29.5 19.5C29 27.5 29.5 33.5 29.5 33.5C29.5 33.5 25 32 21.5 27.5C18 23 14 17.5 14 17.5L13.8 30.5L11 32Z"
          fill="url(#nordGoldGrad)"
        />
        <path
          d="M16 6C18.5 8.5 21 12.5 21.5 17C19 14.5 17 11.5 16 6Z"
          fill="#F3E6CE"
          fillOpacity="0.9"
        />
      </svg>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-serif text-lg sm:text-xl tracking-[0.22em] text-[#F7F3EB] uppercase font-medium">
            {brandName}
          </span>
          <span className="flex items-center gap-1.5 mt-1">
            <span className="w-3 h-px bg-[#D4A857]/60" />
            <span className="text-[9px] tracking-[0.34em] text-[#D4A857] uppercase">
              {tagline}
            </span>
            <span className="w-3 h-px bg-[#D4A857]/60" />
          </span>
        </span>
      )}
    </span>
  );
}
