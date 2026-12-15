import type { CmsConfig } from "@/types";

export const DEFAULT_CMS_CONFIG: CmsConfig = {
  brand: {
    name: "NORD THINGS",
    tagline: "KITCHEN & CAFÉ",
    description:
      "A contemporary luxury restaurant & specialty café celebrating open-fire gastronomy, single-origin roasts, and unhurried evening hospitality.",
    copyright: "© 2026 NORD THINGS Hospitality. All rights reserved.",
  },
  sections: {
    heroCarousel: true,
    storytelling: true,
    explodedBurger: true,
    interactiveMenu: true,
    chefsSpecials: true,
    ourStory: true,
    gallery: true,
    reservation: true,
  },
  hero: {
    eyebrow: "The Art of Good Food",
    headlineTop: "GOOD FOOD.",
    headlineAccent: "GREAT",
    headlineBottom: "MOMENTS.",
    supportingText:
      "Discover extraordinary flavours, crafted with passion and served with style. Where Nordic restraint meets open-fire gastronomy and single-origin espresso.",
    primaryCta: "Explore Menu",
    secondaryCta: "Our Story",
    reserveCta: "Reserve",
    badges: [
      { icon: "ChefHat", title: "World-Class Cuisine", subtitle: "35-Day Salt Chamber" },
      { icon: "Leaf", title: "Fresh Local Ingredients", subtitle: "72h Sourdough & Farm Produce" },
      { icon: "Wine", title: "Premium Beverages", subtitle: "Single-Estate Roasts & Elixirs" },
    ],
  },
  highlights: [
    { icon: "ConciergeBell", title: "Fine Dining", subtitle: "Candlelit Table Service" },
    { icon: "Coffee", title: "Specialty Coffee", subtitle: "Nordic Single-Origin" },
    { icon: "Wine", title: "Premium Drinks", subtitle: "Smoked Zero-Proof Bar" },
    { icon: "Leaf", title: "Fresh & Healthy", subtitle: "Pure Veg & Chef Cuts" },
  ],
  storytelling: {
    eyebrow: "Culinary Chapters",
    title: "Crafted in Fire,",
    accent: "Plated in Silence.",
    subtitle:
      "Signature disciplines define our kitchen—from 35-day salt-aged cuts to blistered 72-hour sourdough, Pan-Asian dim sum, and midnight patisserie.",
    chapters: [
      {
        number: "01",
        eyebrow: "Dry-Aged Craft",
        title: "THE BEEF EXPERIENCE",
        description:
          "Aged for thirty-five days inside our Himalayan salt chamber, each marbled Wagyu cut is seared in clarified Normandy butter with charred rosemary and bone-marrow jus.",
        image: "/images/story-beef.jpg",
        categorySlug: "main-course",
        detail: "35-Day Salt-Aged · Medium Rare",
        visible: true,
      },
      {
        number: "02",
        eyebrow: "Live Hardwood Embers",
        title: "THE ART OF THE GRILL",
        description:
          "White-hot Binchotan charcoal and aged applewood impart an unmistakable smokiness to French-trimmed lamb cutlets and prime bone-in tomahawks.",
        image: "/images/story-grill.jpg",
        categorySlug: "starters",
        detail: "480°C Hearth · Oak & Applewood",
        visible: true,
      },
      {
        number: "03",
        eyebrow: "Cast-Iron Precision",
        title: "THE PERFECT BURGER",
        description:
          "Lacy-edged double Wagyu patties smashed to order, blanketed in 18-month sharp cheddar, caramelized shallots, and house-whipped black truffle aioli on warm brioche.",
        image: "/images/story-burger.jpg",
        categorySlug: "burgers",
        detail: "Double Smash · Brioche Crown",
        visible: true,
      },
      {
        number: "04",
        eyebrow: "72-Hour Fermentation",
        title: "THE SIGNATURE PIZZA",
        description:
          "Naturally leavened sourdough blistered in ninety seconds on volcanic stone, crowned with San Marzano DOP tomatoes, torn Pugliese burrata, and Umbrian truffle.",
        image: "/images/story-pizza.jpg",
        categorySlug: "pizza",
        detail: "Stone-Baked · Torn Burrata",
        visible: true,
      },
      {
        number: "05",
        eyebrow: "Midnight Patisserie",
        title: "THE SWEET FINISH",
        description:
          "70% Valrhona dark chocolate fondant baked to order with a molten satin core, espresso crèmeux, roasted Piedmont hazelnuts, and edible 24k gold leaf.",
        image: "/images/story-sweet.jpg",
        categorySlug: "desserts",
        detail: "Single-Origin Valrhona · Gold Leaf",
        visible: true,
      },
    ],
  },
  ourStory: {
    eyebrow: "Our Philosophy",
    headline: "MORE THAN",
    headlineAccent: "JUST FOOD.",
    paragraph1:
      "NORD THINGS was born from a quiet obsession: what happens when the architectural restraint of Nordic design meets the warmth of open-hearth Indian, Pan-Asian & European hospitality?",
    paragraph2:
      "By morning, our roastery bar hums with single-estate pour-overs and 72-hour sourdough. By night, the pendant lights dim over dark espresso wood, Binchotan embers glow, and every plate arrives with unhurried precision.",
    stat1Value: "72h",
    stat1Label: "Sourdough Ferment",
    stat2Value: "35d",
    stat2Label: "Salt-Aged Cuts",
    stat3Value: "93°C",
    stat3Label: "Precision Brew",
  },
  contact: {
    address: "Plot 42, Road No. 12, Banjara Hills, Hyderabad, Telangana 500034",
    phone: "+91 98765 43210",
    email: "concierge@nordthings.in",
    hoursWeekday: "11:00 AM – 11:00 PM",
    hoursWeekend: "10:00 AM – 12:30 AM",
    valetNote: "Available daily at the main courtyard entrance.",
    dressCode: "Effortless evening attire recommended after 7 PM.",
  },
  commerce: {
    gstPercent: 5,
    reservationAdvance: 500,
    orderConfirmationMessage:
      "Thank you. Our culinary team has received your order and begun preparation.",
    reservationConfirmationMessage:
      "Your table request is registered. Our concierge will confirm shortly.",
  },
  legal: {
    privacyPolicy:
      "We respect your privacy. Guest contact details collected for orders and table reservations are used strictly to fulfill your dining experience and are never sold to third parties.",
    termsText:
      "Menu prices are in INR and subject to applicable GST. Table reservations with ₹500 advance deposit are 100% redeemable against your dining bill.",
    showPrivacyPolicy: true,
  },
};

export function mergeCmsConfig(raw: string | undefined): CmsConfig {
  if (!raw) return DEFAULT_CMS_CONFIG;
  try {
    const parsed = JSON.parse(raw) as Partial<CmsConfig>;
    return {
      brand: { ...DEFAULT_CMS_CONFIG.brand, ...parsed.brand },
      sections: { ...DEFAULT_CMS_CONFIG.sections, ...parsed.sections },
      hero: {
        ...DEFAULT_CMS_CONFIG.hero,
        ...parsed.hero,
        badges:
          Array.isArray(parsed.hero?.badges) && parsed.hero.badges.length > 0
            ? parsed.hero.badges
            : DEFAULT_CMS_CONFIG.hero.badges,
      },
      highlights:
        Array.isArray(parsed.highlights) && parsed.highlights.length > 0
          ? parsed.highlights
          : DEFAULT_CMS_CONFIG.highlights,
      storytelling: {
        ...DEFAULT_CMS_CONFIG.storytelling,
        ...parsed.storytelling,
        chapters:
          Array.isArray(parsed.storytelling?.chapters) &&
          parsed.storytelling.chapters.length > 0
            ? parsed.storytelling.chapters
            : DEFAULT_CMS_CONFIG.storytelling.chapters,
      },
      ourStory: { ...DEFAULT_CMS_CONFIG.ourStory, ...parsed.ourStory },
      contact: { ...DEFAULT_CMS_CONFIG.contact, ...parsed.contact },
      commerce: { ...DEFAULT_CMS_CONFIG.commerce, ...parsed.commerce },
      legal: {
        privacyPolicy: parsed.legal?.privacyPolicy ?? DEFAULT_CMS_CONFIG.legal!.privacyPolicy,
        termsText: parsed.legal?.termsText ?? DEFAULT_CMS_CONFIG.legal!.termsText,
        showPrivacyPolicy:
          parsed.legal?.showPrivacyPolicy ?? DEFAULT_CMS_CONFIG.legal!.showPrivacyPolicy,
      },
    };
  } catch {
    return DEFAULT_CMS_CONFIG;
  }
}
