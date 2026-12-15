export interface SizeOption {
  label: string;
  priceDelta: number;
}

export interface VariationOption {
  label: string;
  priceDelta: number;
}

export interface CustomizationOption {
  label: string;
  price: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  icon: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface MenuItem {
  id: string;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
  description: string;
  full_description: string;
  price: number;
  image_url: string;
  is_veg: boolean;
  is_bestseller: boolean;
  is_chef_special: boolean;
  is_available: boolean;
  sizes: SizeOption[];
  variations: (string | VariationOption)[];
  customizations: CustomizationOption[];
  prep_time: string;
  calories: string;
  display_order: number;
  show_on_public?: boolean;
  show_on_qr?: boolean;
  created_at: string;
}

export interface CartItem {
  cartKey: string;
  menuItem: MenuItem;
  quantity: number;
  selectedSize: SizeOption | null;
  selectedVariation: string | null;
  selectedVariationDelta?: number;
  selectedCustomizations: CustomizationOption[];
  unitPrice: number;
}

export type OrderStatus = "pending" | "preparing" | "ready" | "completed" | "cancelled";

export interface OrderRecord {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_type: "dine_in" | "pickup" | "delivery";
  table_or_address: string;
  notes: string;
  items: {
    id: string;
    name: string;
    quantity: number;
    unitPrice: number;
    size?: string | null;
    variation?: string | null;
    customizations?: string[];
  }[];
  subtotal: number;
  tax: number;
  total: number;
  status: OrderStatus;
  channel: "web" | "whatsapp" | "qr" | "pos";
  payment_method?: string;
  payment_status?: "paid" | "unpaid" | "partial";
  razorpay_payment_id?: string;
  created_at: string;
}

export type ReservationStatus = "pending" | "confirmed" | "seated" | "completed" | "cancelled";

export interface ReservationRecord {
  id: string;
  reservation_code: string;
  customer_name: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  table_type: string;
  advance_amount: number;
  special_requests: string;
  status: ReservationStatus;
  created_at: string;
}

export interface CmsStoryChapter {
  number: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  categorySlug: string;
  detail: string;
  visible: boolean;
}

export interface CmsBadge {
  icon: string;
  title: string;
  subtitle: string;
}

export interface CmsConfig {
  brand: {
    name: string;
    tagline: string;
    description: string;
    copyright: string;
  };
  sections: {
    heroCarousel: boolean;
    storytelling: boolean;
    explodedBurger: boolean;
    interactiveMenu: boolean;
    chefsSpecials: boolean;
    ourStory: boolean;
    gallery: boolean;
    reservation: boolean;
  };
  hero: {
    eyebrow: string;
    headlineTop: string;
    headlineAccent: string;
    headlineBottom: string;
    supportingText: string;
    primaryCta: string;
    secondaryCta: string;
    reserveCta: string;
    badges: CmsBadge[];
  };
  highlights: CmsBadge[];
  storytelling: {
    eyebrow: string;
    title: string;
    accent: string;
    subtitle: string;
    chapters: CmsStoryChapter[];
  };
  ourStory: {
    eyebrow: string;
    headline: string;
    headlineAccent: string;
    paragraph1: string;
    paragraph2: string;
    stat1Value: string;
    stat1Label: string;
    stat2Value: string;
    stat2Label: string;
    stat3Value: string;
    stat3Label: string;
  };
  contact: {
    address: string;
    phone: string;
    email: string;
    hoursWeekday: string;
    hoursWeekend: string;
    valetNote: string;
    dressCode: string;
  };
  commerce: {
    gstPercent: number;
    reservationAdvance: number;
    orderConfirmationMessage: string;
    reservationConfirmationMessage: string;
  };
  legal?: {
    privacyPolicy: string;
    termsText: string;
    showPrivacyPolicy: boolean;
  };
}

/** Parses structured VariationOption objects, `Label:Delta` strings, and `Label (+₹380)` strings */
export function normalizeVariation(v: string | VariationOption): VariationOption {
  if (typeof v !== "string") {
    return { label: v.label, priceDelta: Number(v.priceDelta || 0) };
  }
  const parenMatch = v.match(/^(.*?)\s*\(\+₹\s*([0-9,]+)\)\s*$/i);
  if (parenMatch) {
    const delta = Number(parenMatch[2].replace(/,/g, "")) || 0;
    return { label: parenMatch[1].trim(), priceDelta: delta };
  }
  const colonIdx = v.lastIndexOf(":");
  if (colonIdx > 0) {
    const label = v.slice(0, colonIdx).trim();
    const num = Number(v.slice(colonIdx + 1).trim());
    if (!Number.isNaN(num)) {
      return { label, priceDelta: num };
    }
  }
  return { label: v.trim(), priceDelta: 0 };
}
