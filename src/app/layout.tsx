import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { DietProvider } from "@/context/DietContext";
import { MotionProvider } from "@/components/MotionProvider";
import { BrandPreloader } from "@/components/BrandPreloader";

const cormorant = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://nord-things.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "NORD THINGS — Kitchen & Café | Fine Dining & Specialty Coffee",
    template: "%s | NORD THINGS",
  },
  description:
    "Discover extraordinary flavours at NORD THINGS. Luxury restaurant & café blending Nordic minimalism, open-fire gastronomy, artisan coffee, and modern Indian, Pan-Asian & European plates.",
  keywords: [
    "NORD THINGS",
    "Nord Things Kitchen and Cafe",
    "luxury restaurant",
    "specialty coffee cafe",
    "fine dining",
    "dry aged wagyu steak",
    "wood fired sourdough pizza",
    "indian fine dining",
    "table reservation",
    "online food ordering",
  ],
  authors: [{ name: "NORD THINGS Kitchen & Café" }],
  creator: "NORD THINGS",
  publisher: "NORD THINGS",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/icon.svg",
    apple: "/apple-icon",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "NORD THINGS · Kitchen & Café",
    title: "NORD THINGS — Kitchen & Café | Good Food. Great Moments.",
    description:
      "Fine dining, single-origin Nordic coffee, 35-day dry-aged cuts, wood-fired sourdough & table reservations.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "NORD THINGS — Kitchen & Café",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NORD THINGS — Kitchen & Café | Good Food. Great Moments.",
    description:
      "Fine dining, single-origin Nordic coffee, 35-day dry-aged cuts & table reservations.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: "NORD THINGS — Kitchen & Café",
    url: SITE_URL,
    image: `${SITE_URL}/opengraph-image`,
    logo: `${SITE_URL}/icon.svg`,
    description:
      "Luxury restaurant & specialty café blending Nordic minimalism, open-fire gastronomy, artisan coffee, and modern Indian, Pan-Asian & European cuisine.",
    servesCuisine: ["Nordic", "Modern Indian", "European", "Pan-Asian", "Specialty Coffee"],
    priceRange: "₹₹₹",
    acceptsReservations: "True",
    hasMenu: `${SITE_URL}/menu`,
    potentialAction: {
      "@type": "ReserveAction",
      target: `${SITE_URL}/reservation`,
    },
  };

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} scroll-smooth`}
    >
      <body className="bg-[#070606] text-[#F7F3EB] font-sans antialiased selection:bg-[#D4A857]/30 selection:text-[#F3E6CE] overflow-x-hidden">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <MotionProvider>
          <BrandPreloader />
          <DietProvider>
            <CartProvider>{children}</CartProvider>
          </DietProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
