"use client";

import React, { useEffect, useRef, useState } from "react";

interface DishVideoLayerProps {
  imageUrl: string;
  videoUrl?: string;
  alt: string;
  className?: string;
  showBadge?: boolean;
  priority?: boolean;
}

/**
 * Renders a living cinematic dish visual for every product:
 * - Checks imgRef.current.complete on mount/src change so cached images render immediately with zero shimmer.
 * - Shows .nord-shimmer only while the image/video is genuinely still loading over a slow network.
 */
export function DishVideoLayer({
  imageUrl,
  videoUrl,
  alt,
  className = "",
  showBadge = false,
  priority = false,
}: DishVideoLayerProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (videoUrl) {
      if (videoRef.current && videoRef.current.readyState >= 2) {
        setLoaded(true);
      } else {
        setLoaded(false);
      }
      return;
    }

    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [imageUrl, videoUrl]);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#1E1612] ${className}`}>
      {/* Shimmer skeleton only while media is actively loading */}
      {!loaded && (
        <div
          aria-hidden="true"
          className="nord-shimmer absolute inset-0 z-0 pointer-events-none"
        />
      )}

      {videoUrl ? (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={imageUrl}
          autoPlay
          loop
          muted
          playsInline
          onLoadedData={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className="relative z-10 w-full h-full object-cover"
        />
      ) : (
        <img
          ref={imgRef}
          src={imageUrl}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`dish-video-kenburns relative z-10 w-full h-full object-cover will-change-transform transition-opacity duration-300 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Layer 2: Warm rising steam / ambient aroma glow */}
      <div
        aria-hidden="true"
        className="dish-steam-rise pointer-events-none absolute inset-x-6 bottom-4 h-1/2 rounded-full blur-2xl z-10"
        style={{
          background:
            "radial-gradient(circle, rgba(243, 230, 206, 0.16) 0%, rgba(212, 168, 87, 0.08) 45%, transparent 75%)",
        }}
      />

      {/* Layer 3: Subtle golden studio light sweep */}
      <div
        aria-hidden="true"
        className="dish-video-sweep pointer-events-none absolute inset-y-0 w-1/3 z-10"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(212, 168, 87, 0.14) 50%, transparent 100%)",
        }}
      />

      {/* Layer 4: Cinematic vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070606]/75 via-transparent to-black/20 z-10"
      />

      {showBadge && (
        <div className="pointer-events-none absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#070606]/70 backdrop-blur-md border border-[#D4A857]/30 text-[9px] uppercase tracking-[0.2em] text-[#F3E6CE]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D4A857] animate-pulse" />
          Dish Film
        </div>
      )}
    </div>
  );
}
