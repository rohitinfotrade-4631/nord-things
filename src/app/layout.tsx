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

export const metadata: Metadata = {
  title: "NORD THINGS — Fine Dining, Specialty Coffee & Culinary Craft",
  description:
    "Discover extraordinary flavours at NORD THINGS. Luxury restaurant & café blending Nordic minimalism, open-fire gastronomy, artisan coffee, and modern Indian, Pan-Asian & European plates.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} scroll-smooth`}
    >
      <body className="bg-[#070606] text-[#F7F3EB] font-sans antialiased selection:bg-[#D4A857]/30 selection:text-[#F3E6CE] overflow-x-hidden">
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
