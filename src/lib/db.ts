import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  Category,
  CmsConfig,
  MenuItem,
  OrderRecord,
  ReservationRecord,
} from "@/types";
import { DEFAULT_CMS_CONFIG, mergeCmsConfig } from "./cms";
import { initPlatformSchema } from "./db-platform";

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? "/tmp" : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "nord_things.db");

declare global {
  var __nordDb: Database.Database | undefined;
}

function createDb(): Database.Database {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  // On Vercel, copy bundled seed DB to /tmp if present and /tmp DB doesn't exist yet
  if (IS_VERCEL && !fs.existsSync(DB_PATH)) {
    const bundledDb = path.join(process.cwd(), "data", "nord_things.db");
    if (fs.existsSync(bundledDb)) {
      try {
        fs.copyFileSync(bundledDb, DB_PATH);
      } catch {
        // ignore and let initSchema + seedIfEmpty create fresh DB in /tmp
      }
    }
  }
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  initSchema(db);
  seedIfEmpty(db);
  ensureFiveStarExtensions(db);
  initPlatformSchema(db);
  return db;
}

export function getDb(): Database.Database {
  if (!global.__nordDb) {
    global.__nordDb = createDb();
  }
  return global.__nordDb;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT 'UtensilsCrossed',
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      full_description TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      is_veg INTEGER NOT NULL DEFAULT 1,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_chef_special INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1,
      sizes_json TEXT NOT NULL DEFAULT '[]',
      variations_json TEXT NOT NULL DEFAULT '[]',
      customizations_json TEXT NOT NULL DEFAULT '[]',
      prep_time TEXT NOT NULL DEFAULT '15-20 mins',
      calories TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      delivery_type TEXT NOT NULL DEFAULT 'dine_in',
      table_or_address TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      items_json TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      tax INTEGER NOT NULL,
      total INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      channel TEXT NOT NULL DEFAULT 'web',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      reservation_code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      guests INTEGER NOT NULL,
      special_requests TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS table_bills (
      id TEXT PRIMARY KEY,
      table_name TEXT NOT NULL,
      guest_name TEXT NOT NULL DEFAULT 'Walk-in Guest',
      reservation_code TEXT NOT NULL DEFAULT '',
      items_json TEXT NOT NULL DEFAULT '[]',
      subtotal INTEGER NOT NULL DEFAULT 0,
      gst_percent REAL NOT NULL DEFAULT 5,
      tax INTEGER NOT NULL DEFAULT 0,
      advance_deducted INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Safe migration for existing DB without icon column
  const cols = db.prepare("PRAGMA table_info(categories)").all() as { name: string }[];
  if (!cols.some((c) => c.name === "icon")) {
    db.exec("ALTER TABLE categories ADD COLUMN icon TEXT NOT NULL DEFAULT 'UtensilsCrossed'");
  }

  // Safe migration for reservations table_type & advance_amount
  const resCols = db.prepare("PRAGMA table_info(reservations)").all() as { name: string }[];
  if (!resCols.some((c) => c.name === "table_type")) {
    db.exec("ALTER TABLE reservations ADD COLUMN table_type TEXT NOT NULL DEFAULT '4-Seater Classic Table'");
  }
  if (!resCols.some((c) => c.name === "advance_amount")) {
    db.exec("ALTER TABLE reservations ADD COLUMN advance_amount INTEGER NOT NULL DEFAULT 500");
  }
}

function seedIfEmpty(db: Database.Database) {
  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM categories").get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const now = new Date().toISOString();

  const categoriesSeed = [
    {
      id: "cat-coffee",
      name: "Coffee",
      slug: "coffee",
      description: "Single-origin Nordic roasts, velvety microfoam & slow pour-overs.",
      image_url: "/images/menu-coffee.jpg",
      icon: "Coffee",
      display_order: 1,
    },
    {
      id: "cat-tea",
      name: "Tea & Refreshments",
      slug: "tea-refreshments",
      description: "Ceremonial Uji matcha, botanical infusions & cold-brewed elixirs.",
      image_url: "/images/menu-beverages.jpg",
      icon: "CupSoda",
      display_order: 2,
    },
    {
      id: "cat-drinks",
      name: "Drinks & Elixirs",
      slug: "drinks-elixirs",
      description: "Artisanal zero-proof cocktails, botanical tonics & smoked aperitifs.",
      image_url: "/images/menu-beverages.jpg",
      icon: "Wine",
      display_order: 3,
    },
    {
      id: "cat-snacks",
      name: "Snacks & Small Plates",
      slug: "snacks-small-plates",
      description: "Bar bites, truffle fries, artisanal sourdough bruschetta & crisp nibbles.",
      image_url: "/images/menu-sandwich.jpg",
      icon: "ConciergeBell",
      display_order: 4,
    },
    {
      id: "cat-burgers",
      name: "Burgers",
      slug: "burgers",
      description: "Dry-aged double smash patties on house-baked toasted brioche.",
      image_url: "/images/story-burger.jpg",
      icon: "UtensilsCrossed",
      display_order: 5,
    },
    {
      id: "cat-pizza",
      name: "Pizza",
      slug: "pizza",
      description: "72-hour fermented sourdough baked in our blisteringly hot stone oven.",
      image_url: "/images/story-pizza.jpg",
      icon: "Pizza",
      display_order: 6,
    },
    {
      id: "cat-sandwiches",
      name: "Sandwiches",
      slug: "sandwiches",
      description: "Artisanal sourdough melts, smoked proteins & whipped herb spreads.",
      image_url: "/images/menu-sandwich.jpg",
      icon: "Sandwich",
      display_order: 7,
    },
    {
      id: "cat-pasta",
      name: "Pasta",
      slug: "pasta",
      description: "Hand-rolled bronze-die pasta finished with winter truffle & aged Parmigiano.",
      image_url: "/images/menu-pasta.jpg",
      icon: "Utensils",
      display_order: 8,
    },
    {
      id: "cat-chinese",
      name: "Chinese & Pan-Asian",
      slug: "chinese-pan-asian",
      description: "Wok-tossed delicacies, hand-pleated dim sum & Sichuan chili oils.",
      image_url: "/images/story-grill.jpg",
      icon: "Soup",
      display_order: 9,
    },
    {
      id: "cat-south-indian",
      name: "South Indian",
      slug: "south-indian",
      description: "Ghee-roasted heritage dosas, Chettinad pepper roasts & filter kaapi craft.",
      image_url: "/images/menu-indian.jpg",
      icon: "Leaf",
      display_order: 10,
    },
    {
      id: "cat-indian",
      name: "Indian Cuisine",
      slug: "indian-cuisine",
      description: "Heritage charcoal tandoor craft paired with velvety saffron reductions.",
      image_url: "/images/menu-indian.jpg",
      icon: "Flame",
      display_order: 11,
    },
    {
      id: "cat-starters",
      name: "Starters",
      slug: "starters",
      description: "Small plates engineered for bold first impressions and shared tables.",
      image_url: "/images/story-grill.jpg",
      icon: "Sparkles",
      display_order: 12,
    },
    {
      id: "cat-main",
      name: "Main Course",
      slug: "main-course",
      description: "Prime dry-aged cuts, open-flame roasts & architectural plating.",
      image_url: "/images/story-beef.jpg",
      icon: "ChefHat",
      display_order: 13,
    },
    {
      id: "cat-desserts",
      name: "Desserts",
      slug: "desserts",
      description: "Single-origin Valrhona dark chocolate, espresso crèmeux & gold leaf.",
      image_url: "/images/story-sweet.jpg",
      icon: "CakeSlice",
      display_order: 14,
    },
    {
      id: "cat-shakes",
      name: "Shakes & Beverages",
      slug: "shakes-beverages",
      description: "Smoked zero-proof old fashioneds, salted caramel shakes & craft tonics.",
      image_url: "/images/menu-beverages.jpg",
      icon: "GlassWater",
      display_order: 15,
    },
    {
      id: "cat-chefs",
      name: "Chef’s Specials",
      slug: "chefs-specials",
      description: "Limited-seating tasting creations personally curated by our culinary director.",
      image_url: "/images/chef-story.jpg",
      icon: "Award",
      display_order: 16,
    },
  ];

  const insertCat = db.prepare(`
    INSERT INTO categories (id, name, slug, description, image_url, icon, display_order, is_active, created_at)
    VALUES (@id, @name, @slug, @description, @image_url, @icon, @display_order, 1, @created_at)
  `);

  for (const cat of categoriesSeed) {
    insertCat.run({ ...cat, created_at: now });
  }

  const itemsSeed = [
    // Coffee
    {
      id: "item-nord-velvet-latte",
      category_id: "cat-coffee",
      name: "Nord Velvet Espresso Latte",
      slug: "nord-velvet-espresso-latte",
      description: "Double ristretto of Ethiopian Yirgacheffe with silky oat-almond microfoam.",
      full_description:
        "Pulled at 9 bars using our house-roasted Nordic light-medium blend, layered with micro-steamed barista milk and finished with raw Madagascar vanilla dust.",
      price: 380,
      image_url: "/images/menu-coffee.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([
        { label: "Regular (240ml)", priceDelta: 0 },
        { label: "Grand (360ml)", priceDelta: 90 },
      ]),
      variations_json: JSON.stringify(["Hot", "Iced over Sphere"]),
      customizations_json: JSON.stringify([
        { label: "Oat Milk Upgrade", price: 60 },
        { label: "Extra Espresso Shot", price: 80 },
        { label: "Salted Caramel Drizzle", price: 50 },
      ]),
      prep_time: "6 mins",
      calories: "145 kcal",
      display_order: 1,
    },
    {
      id: "item-smoked-espresso-tonic",
      category_id: "cat-coffee",
      name: "Smoked Amber Pour-Over",
      slug: "smoked-amber-pour-over",
      description: "V60 hand-brewed single-estate Chikmagalur reserve with burnt orange peel.",
      full_description:
        "Precision-brewed table-side at 93°C to unlock notes of dark cacao, roasted hazelnut, and candied blood orange.",
      price: 420,
      image_url: "/images/menu-coffee.jpg",
      is_veg: 1,
      is_bestseller: 0,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Carafe (300ml)", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Hot Carafe", "Flash Chilled"]),
      customizations_json: JSON.stringify([{ label: "Side of Hazelnut Biscotti", price: 110 }]),
      prep_time: "8 mins",
      calories: "15 kcal",
      display_order: 2,
    },
    // Tea & Refreshments
    {
      id: "item-ceremonial-matcha",
      category_id: "cat-tea",
      name: "Ceremonial Uji Matcha Cloud",
      slug: "ceremonial-uji-matcha-cloud",
      description: "First-harvest stone-ground Kyoto matcha whisked over velvet cream.",
      full_description:
        "Vibrant umami-rich Uji matcha hand-whisked with bamboo chasen and poured over chilled botanical milk with a salted mascarpone cap.",
      price: 460,
      image_url: "/images/menu-beverages.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([
        { label: "Regular", priceDelta: 0 },
        { label: "Large", priceDelta: 100 },
      ]),
      variations_json: JSON.stringify(["Iced", "Warm"]),
      customizations_json: JSON.stringify([{ label: "Almond Milk", price: 60 }]),
      prep_time: "5 mins",
      calories: "160 kcal",
      display_order: 1,
    },
    {
      id: "item-hibiscus-yuzu",
      category_id: "cat-tea",
      name: "Smoked Hibiscus & Yuzu Elixir",
      slug: "smoked-hibiscus-yuzu-elixir",
      description: "Cold-steeped hibiscus petals, Japanese yuzu zest, and sparkling botanicals.",
      full_description:
        "A ruby-toned zero-proof refreshment infused with charred rosemary smoke and hand-carved crystal ice.",
      price: 390,
      image_url: "/images/menu-beverages.jpg",
      is_veg: 1,
      is_bestseller: 0,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Tall Crystal (320ml)", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Sparkling", "Still"]),
      customizations_json: JSON.stringify([{ label: "Wildflower Honey", price: 40 }]),
      prep_time: "5 mins",
      calories: "75 kcal",
      display_order: 2,
    },
    // Burgers
    {
      id: "item-nord-wagyu-burger",
      category_id: "cat-burgers",
      name: "The Nord Double Wagyu Smash",
      slug: "the-nord-double-wagyu-smash",
      description: "Double seared Wagyu patties, aged sharp cheddar, caramelized shallots & black truffle aioli.",
      full_description:
        "Two lacy-edged dry-aged Wagyu patties smashed to order on seasoned cast iron, layered with 18-month aged cheddar, crisp baby gem, charred pickles, and house-made black truffle aioli inside a butter-toasted brioche bun.",
      price: 940,
      image_url: "/images/story-burger.jpg",
      is_veg: 0,
      is_bestseller: 1,
      is_chef_special: 1,
      sizes_json: JSON.stringify([
        { label: "Double Patty", priceDelta: 0 },
        { label: "Triple Reserve", priceDelta: 290 },
      ]),
      variations_json: JSON.stringify(["Medium Rare", "Medium Well"]),
      customizations_json: JSON.stringify([
        { label: "Truffle Parmesan Fries", price: 220 },
        { label: "Extra Aged Cheddar", price: 110 },
        { label: "Smoked Turkey Bacon", price: 160 },
      ]),
      prep_time: "18 mins",
      calories: "780 kcal",
      display_order: 1,
    },
    {
      id: "item-truffle-portobello-burger",
      category_id: "cat-burgers",
      name: "Charred Portobello & Burrata Brioche",
      slug: "charred-portobello-burrata-brioche",
      description: "Balsamic-glazed portobello steak, creamy Pugliese burrata & crispy shallots.",
      full_description:
        "Wood-roasted portobello cap marinated in aged Modena balsamic and thyme, crowned with fresh burrata, wild rocket, and roasted garlic aioli.",
      price: 760,
      image_url: "/images/story-burger.jpg",
      is_veg: 1,
      is_bestseller: 0,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Standard", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Brioche Bun", "Gluten-Free Bun"]),
      customizations_json: JSON.stringify([
        { label: "Truffle Fries", price: 220 },
        { label: "Avocado Mash", price: 140 },
      ]),
      prep_time: "15 mins",
      calories: "590 kcal",
      display_order: 2,
    },
    // Pizza
    {
      id: "item-burrata-truffle-pizza",
      category_id: "cat-pizza",
      name: "Wood-Fired Burrata & Black Truffle",
      slug: "wood-fired-burrata-black-truffle",
      description: "72-hour sourdough crust, San Marzano tomato, torn burrata & cold-pressed truffle oil.",
      full_description:
        "Blistered at 480°C in our oak-fired stone oven, topped with crushed San Marzano DOP tomatoes, creamy burrata di bufala, fresh sweet basil, and shaved Umbrian black truffle.",
      price: 1150,
      image_url: "/images/story-pizza.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 1,
      sizes_json: JSON.stringify([
        { label: "11-Inch Artisan", priceDelta: 0 },
        { label: "14-Inch Sharing", priceDelta: 380 },
      ]),
      variations_json: JSON.stringify(["Classic Sourdough", "Charcoal Crust"]),
      customizations_json: JSON.stringify([
        { label: "Extra Fresh Burrata", price: 240 },
        { label: "Calabrian Chili Honey", price: 90 },
      ]),
      prep_time: "16 mins",
      calories: "840 kcal",
      display_order: 1,
    },
    {
      id: "item-smoked-pepperoni-pizza",
      category_id: "cat-pizza",
      name: "Charred Pepperoni & Hot Honey",
      slug: "charred-pepperoni-hot-honey",
      description: "Crispy cupped pepperoni, fior di latte mozzarella & wildflower chili honey.",
      full_description:
        "Naturally leavened crust blistered to airy perfection, layered with smoked provolone, fior di latte, artisan beef pepperoni, and a warm drizzle of habanero-infused wildflower honey.",
      price: 1240,
      image_url: "/images/story-pizza.jpg",
      is_veg: 0,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([
        { label: "11-Inch Artisan", priceDelta: 0 },
        { label: "14-Inch Sharing", priceDelta: 400 },
      ]),
      variations_json: JSON.stringify(["Classic Sourdough"]),
      customizations_json: JSON.stringify([{ label: "Truffle Dip", price: 110 }]),
      prep_time: "16 mins",
      calories: "920 kcal",
      display_order: 2,
    },
    // Sandwiches
    {
      id: "item-sourdough-club",
      category_id: "cat-sandwiches",
      name: "Smoked Chicken & Halloumi Sourdough",
      slug: "smoked-chicken-halloumi-sourdough",
      description: "Applewood-smoked chicken, seared halloumi, smashed avocado & tarragon aioli.",
      full_description:
        "Thick-cut country sourdough griddled in cultured butter, stacked with tender smoked chicken breast, golden halloumi, heirloom greens, and house tarragon emulsion.",
      price: 680,
      image_url: "/images/menu-sandwich.jpg",
      is_veg: 0,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Full Club", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Country Sourdough", "Multigrain Rye"]),
      customizations_json: JSON.stringify([{ label: "House Kettle Chips", price: 120 }]),
      prep_time: "12 mins",
      calories: "610 kcal",
      display_order: 1,
    },
    {
      id: "item-avocado-halloumi-melt",
      category_id: "cat-sandwiches",
      name: "Charred Halloumi & Pesto Panini",
      slug: "charred-halloumi-pesto-panini",
      description: "Grilled Cypriot halloumi, pistachio basil pesto, sun-dried tomato & rocket.",
      full_description:
        "Pressed on crusty sourdough with house-ground pistachio pesto, sweet roasted peppers, and aged balsamic glaze.",
      price: 620,
      image_url: "/images/menu-sandwich.jpg",
      is_veg: 1,
      is_bestseller: 0,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Full Panini", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Pressed Sourdough"]),
      customizations_json: JSON.stringify([{ label: "Extra Halloumi", price: 150 }]),
      prep_time: "12 mins",
      calories: "540 kcal",
      display_order: 2,
    },
    // Pasta
    {
      id: "item-black-truffle-tagliatelle",
      category_id: "cat-pasta",
      name: "Handmade Black Truffle Tagliatelle",
      slug: "handmade-black-truffle-tagliatelle",
      description: "Fresh egg yolk ribbons tossed in cultured butter, 36-month Parmigiano & winter truffle.",
      full_description:
        "Rolled fresh each morning with organic golden yolks, emulsified with Normandy butter, cracked Tellicherry black pepper, and generous tableside shavings of black winter truffle.",
      price: 1180,
      image_url: "/images/menu-pasta.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 1,
      sizes_json: JSON.stringify([
        { label: "Regular", priceDelta: 0 },
        { label: "Grande", priceDelta: 340 },
      ]),
      variations_json: JSON.stringify(["Vegetarian", "With Grilled Prawns (+₹380)"]),
      customizations_json: JSON.stringify([
        { label: "Extra Shaved Truffle", price: 320 },
        { label: "Garlic Sourdough Toast", price: 140 },
      ]),
      prep_time: "16 mins",
      calories: "710 kcal",
      display_order: 1,
    },
    {
      id: "item-spicy-arrabbiata-rigatoni",
      category_id: "cat-pasta",
      name: "Smoked Burrata Rigatoni Arrabbiata",
      slug: "smoked-burrata-rigatoni-arrabbiata",
      description: "Bronze-die rigatoni in slow-roasted garlic & Calabrian chili tomato ragù.",
      full_description:
        "Al dente rigatoni glazed in blistered datterini tomato sauce, finished with cold-pressed olive oil and a heart of creamy burrata.",
      price: 890,
      image_url: "/images/menu-pasta.jpg",
      is_veg: 1,
      is_bestseller: 0,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Regular", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Mild", "Fiery Calabrian"]),
      customizations_json: JSON.stringify([{ label: "Extra Parmigiano", price: 90 }]),
      prep_time: "15 mins",
      calories: "630 kcal",
      display_order: 2,
    },
    // Indian Cuisine
    {
      id: "item-tandoori-malai-makhani",
      category_id: "cat-indian",
      name: "Charcoal Malai Tikka & Saffron Makhani",
      slug: "charcoal-malai-tikka-saffron-makhani",
      description: "Tandoor-charred chicken supreme, 12-hour Kashmir saffron makhani & blistered garlic naan.",
      full_description:
        "Marinated overnight in hung yogurt, white pepper, and cardamom, roasted over glowing Binchotan charcoal and served alongside velvety tomato-fenugreek makhani and flaky truffle-butter naan.",
      price: 1090,
      image_url: "/images/menu-indian.jpg",
      is_veg: 0,
      is_bestseller: 1,
      is_chef_special: 1,
      sizes_json: JSON.stringify([{ label: "Signature Platter", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Classic Makhani", "Smoked Pepper"]),
      customizations_json: JSON.stringify([
        { label: "Extra Truffle Garlic Naan", price: 160 },
        { label: "Jeera Aged Basmati", price: 190 },
      ]),
      prep_time: "22 mins",
      calories: "860 kcal",
      display_order: 1,
    },
    {
      id: "item-paneer-tikka-charcoal",
      category_id: "cat-indian",
      name: "Smoked Burrata Paneer & Dal Nord",
      slug: "smoked-burrata-paneer-dal-nord",
      description: "Artisanal cottage cheese medallions, 24-hour black lentil velvet & crisp kulcha.",
      full_description:
        "House-pressed paneer glazed with saffron and Kashmiri chili in the clay tandoor, paired with our slow-simmered black urad dal finished with smoked ghee.",
      price: 920,
      image_url: "/images/menu-indian.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Signature Platter", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Mild", "Medium Spice"]),
      customizations_json: JSON.stringify([{ label: "Chur-Chur Kulcha", price: 150 }]),
      prep_time: "20 mins",
      calories: "790 kcal",
      display_order: 2,
    },
    // Starters
    {
      id: "item-lamb-chops-ember",
      category_id: "cat-starters",
      name: "Ember-Kissed Rosemary Lamb Chops",
      slug: "ember-kissed-rosemary-lamb-chops",
      description: "Charcoal-seared rack cutlets, smoked sea salt, and roasted garlic jus.",
      full_description:
        "Prime French-trimmed lamb cutlets seared over live hardwood embers, brushed with rosemary-infused brown butter and served with black garlic emulsion.",
      price: 1350,
      image_url: "/images/story-grill.jpg",
      is_veg: 0,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([
        { label: "3 Cutlets", priceDelta: 0 },
        { label: "5 Cutlets", priceDelta: 650 },
      ]),
      variations_json: JSON.stringify(["Medium Rare", "Medium"]),
      customizations_json: JSON.stringify([{ label: "Mint Chimichurri", price: 80 }]),
      prep_time: "18 mins",
      calories: "580 kcal",
      display_order: 1,
    },
    {
      id: "item-truffle-arancini",
      category_id: "cat-starters",
      name: "Crisp Truffle & Fontina Arancini",
      slug: "crisp-truffle-fontina-arancini",
      description: "Golden Acquerello risotto spheres, molten fontina center & saffron aioli.",
      full_description:
        "Slow-cooked mushroom risotto chilled, hand-stuffed with aged fontina, rolled in toasted sourdough panko, and served over saffron emulsion.",
      price: 690,
      image_url: "/images/menu-pasta.jpg",
      is_veg: 1,
      is_bestseller: 0,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "4 Pieces", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Classic Saffron"]),
      customizations_json: JSON.stringify([{ label: "Extra Truffle Aioli", price: 90 }]),
      prep_time: "14 mins",
      calories: "490 kcal",
      display_order: 2,
    },
    // Main Course
    {
      id: "item-dry-aged-wagyu-ribeye",
      category_id: "cat-main",
      name: "35-Day Dry-Aged Wagyu Ribeye",
      slug: "35-day-dry-aged-wagyu-ribeye",
      description: "300g marbled ribeye sliced on hot slate, charred rosemary & bone-marrow jus.",
      full_description:
        "Aged in our Himalayan salt chamber for 35 days, seared in clarified butter with thyme and confit garlic, rested to perfection and carved tableside with glossy red wine reduction.",
      price: 2850,
      image_url: "/images/story-beef.jpg",
      is_veg: 0,
      is_bestseller: 1,
      is_chef_special: 1,
      sizes_json: JSON.stringify([
        { label: "300g Cut", priceDelta: 0 },
        { label: "450g Reserve", priceDelta: 1100 },
      ]),
      variations_json: JSON.stringify(["Rare", "Medium Rare", "Medium"]),
      customizations_json: JSON.stringify([
        { label: "Truffle Pomme Purée", price: 280 },
        { label: "Charred Broccolini", price: 220 },
      ]),
      prep_time: "25 mins",
      calories: "890 kcal",
      display_order: 1,
    },
    {
      id: "item-tomahawk-grill-share",
      category_id: "cat-main",
      name: "Live-Fire Charcoal Tomahawk",
      slug: "live-fire-charcoal-tomahawk",
      description: "Wood-fired prime bone-in cut with flaky Maldon salt & chimichurri.",
      full_description:
        "Slow-kissed by oak and applewood smoke before a roaring high-heat sear, served with roasted heirloom carrots and smoked peppercorn jus.",
      price: 3450,
      image_url: "/images/story-grill.jpg",
      is_veg: 0,
      is_bestseller: 0,
      is_chef_special: 1,
      sizes_json: JSON.stringify([{ label: "For Two (800g)", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Medium Rare", "Medium"]),
      customizations_json: JSON.stringify([{ label: "Garlic Herb Butter", price: 140 }]),
      prep_time: "30 mins",
      calories: "1240 kcal",
      display_order: 2,
    },
    // Desserts
    {
      id: "item-valrhona-molten-fondant",
      category_id: "cat-desserts",
      name: "70% Valrhona Molten Fondant",
      slug: "valrhona-molten-fondant",
      description: "Warm dark chocolate cake, espresso crèmeux, praline shards & 24k gold leaf.",
      full_description:
        "Baked to order in 12 minutes so the center flows like warm satin ganache, paired with roasted Piedmont hazelnut crunch and espresso gelato.",
      price: 680,
      image_url: "/images/story-sweet.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 1,
      sizes_json: JSON.stringify([{ label: "Individual", priceDelta: 0 }]),
      variations_json: JSON.stringify(["With Espresso Gelato", "With Madagascar Vanilla"]),
      customizations_json: JSON.stringify([{ label: "Extra Gold Leaf", price: 180 }]),
      prep_time: "14 mins",
      calories: "520 kcal",
      display_order: 1,
    },
    {
      id: "item-nord-espresso-tiramisu",
      category_id: "cat-desserts",
      name: "Nord Smoked Espresso Tiramisu",
      slug: "nord-smoked-espresso-tiramisu",
      description: "Savoiardi soaked in Ethiopian espresso, whipped mascarpone & dark cacao.",
      full_description:
        "Our signature tableside dessert layered with cold-brewed coffee liqueur reduction and dusted with Valrhona cacao.",
      price: 590,
      image_url: "/images/story-sweet.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Classic Portion", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Classic", "Zero-Alcohol"]),
      customizations_json: JSON.stringify([{ label: "Roasted Hazelnuts", price: 90 }]),
      prep_time: "6 mins",
      calories: "460 kcal",
      display_order: 2,
    },
    // Shakes & Beverages
    {
      id: "item-salted-caramel-espresso-shake",
      category_id: "cat-shakes",
      name: "Espresso Salted Caramel Velvet Shake",
      slug: "espresso-salted-caramel-velvet-shake",
      description: "Double-shot house espresso blended with burnt caramel gelato & sea salt.",
      full_description:
        "Thick, velvety, and deeply roasted—crafted with artisanal vanilla bean gelato, slow-cooked fleur de sel caramel, and freshly pulled espresso.",
      price: 490,
      image_url: "/images/menu-beverages.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "350ml Crystal", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Classic Espresso", "Decaf"]),
      customizations_json: JSON.stringify([{ label: "Whipped Mascarpone Cap", price: 70 }]),
      prep_time: "6 mins",
      calories: "410 kcal",
      display_order: 1,
    },
    {
      id: "item-smoked-old-fashioned-zero",
      category_id: "cat-shakes",
      name: "Oak-Smoked Citrus Old Fashioned (0%)",
      slug: "oak-smoked-citrus-old-fashioned",
      description: "Distilled botanicals, burnt orange oil, demerara bitters & hickory smoke.",
      full_description:
        "Served over a hand-carved crystal ice sphere under a cloche of aromatic hickory wood smoke.",
      price: 450,
      image_url: "/images/menu-beverages.jpg",
      is_veg: 1,
      is_bestseller: 0,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Rocks Glass", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Hickory Smoke", "Cinnamon Smoke"]),
      customizations_json: JSON.stringify([]),
      prep_time: "5 mins",
      calories: "65 kcal",
      display_order: 2,
    },
    // Chef's Specials
    {
      id: "item-chefs-tasting-plated",
      category_id: "cat-chefs",
      name: "Chef’s Tasting: Seared Tenderloin & Truffle Jus",
      slug: "chefs-tasting-seared-tenderloin",
      description: "Center-cut tenderloin, charred leek ash, parsnip silk & tableside jus.",
      full_description:
        "Our executive chef’s evening centerpiece—pan-basted in browned thyme butter, plated with velvety parsnip purée and wild morels.",
      price: 2450,
      image_url: "/images/chef-story.jpg",
      is_veg: 0,
      is_bestseller: 1,
      is_chef_special: 1,
      sizes_json: JSON.stringify([{ label: "Tasting Plate", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Medium Rare", "Medium"]),
      customizations_json: JSON.stringify([{ label: "Sommelier Zero-Proof Pairing", price: 490 }]),
      prep_time: "24 mins",
      calories: "680 kcal",
      display_order: 1,
    },
  ];

  const insertItem = db.prepare(`
    INSERT INTO menu_items (
      id, category_id, name, slug, description, full_description, price, image_url,
      is_veg, is_bestseller, is_chef_special, is_available,
      sizes_json, variations_json, customizations_json, prep_time, calories, display_order, created_at
    ) VALUES (
      @id, @category_id, @name, @slug, @description, @full_description, @price, @image_url,
      @is_veg, @is_bestseller, @is_chef_special, 1,
      @sizes_json, @variations_json, @customizations_json, @prep_time, @calories, @display_order, @created_at
    )
  `);

  for (const item of itemsSeed) {
    insertItem.run({ ...item, created_at: now });
  }

  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
    "whatsapp_number",
    "919876543210"
  );
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
    "cms_config",
    JSON.stringify(DEFAULT_CMS_CONFIG)
  );
}

/** Ensures 5-star categories (Drinks, Snacks, Chinese & Pan-Asian, South Indian), icons, and CMS config exist even on pre-existing DBs */
function ensureFiveStarExtensions(db: Database.Database) {
  const now = new Date().toISOString();

  // Ensure cms_config exists
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
    "cms_config",
    JSON.stringify(DEFAULT_CMS_CONFIG)
  );

  // Assign luxury icons to existing categories if still default
  const iconUpdates: Record<string, string> = {
    coffee: "Coffee",
    "tea-refreshments": "CupSoda",
    "drinks-elixirs": "Wine",
    "snacks-small-plates": "ConciergeBell",
    burgers: "UtensilsCrossed",
    pizza: "Pizza",
    sandwiches: "Sandwich",
    pasta: "Utensils",
    "chinese-pan-asian": "Soup",
    "south-indian": "Leaf",
    "indian-cuisine": "Flame",
    starters: "Sparkles",
    "main-course": "ChefHat",
    desserts: "CakeSlice",
    "shakes-beverages": "GlassWater",
    "chefs-specials": "Award",
  };

  for (const [slug, icon] of Object.entries(iconUpdates)) {
    db.prepare(
      "UPDATE categories SET icon = ? WHERE slug = ? AND (icon IS NULL OR icon = '' OR icon = 'UtensilsCrossed')"
    ).run(icon, slug);
  }

  // Upsert additional 5-star categories if missing
  const extraCats = [
    {
      id: "cat-drinks",
      name: "Drinks & Elixirs",
      slug: "drinks-elixirs",
      description: "Artisanal zero-proof cocktails, botanical tonics & smoked aperitifs.",
      image_url: "/images/menu-beverages.jpg",
      icon: "Wine",
      display_order: 3,
    },
    {
      id: "cat-snacks",
      name: "Snacks & Small Plates",
      slug: "snacks-small-plates",
      description: "Bar bites, truffle fries, artisanal sourdough bruschetta & crisp nibbles.",
      image_url: "/images/menu-sandwich.jpg",
      icon: "ConciergeBell",
      display_order: 4,
    },
    {
      id: "cat-chinese",
      name: "Chinese & Pan-Asian",
      slug: "chinese-pan-asian",
      description: "Wok-tossed delicacies, hand-pleated dim sum & Sichuan chili oils.",
      image_url: "/images/story-grill.jpg",
      icon: "Soup",
      display_order: 9,
    },
    {
      id: "cat-south-indian",
      name: "South Indian",
      slug: "south-indian",
      description: "Ghee-roasted heritage dosas, Chettinad pepper roasts & filter kaapi craft.",
      image_url: "/images/menu-indian.jpg",
      icon: "Leaf",
      display_order: 10,
    },
  ];

  const insertCatIgnore = db.prepare(`
    INSERT OR IGNORE INTO categories (id, name, slug, description, image_url, icon, display_order, is_active, created_at)
    VALUES (@id, @name, @slug, @description, @image_url, @icon, @display_order, 1, @created_at)
  `);
  for (const cat of extraCats) {
    insertCatIgnore.run({ ...cat, created_at: now });
  }

  const extraItems = [
    {
      id: "item-yuzu-spritz-drink",
      category_id: "cat-drinks",
      name: "Sparkling Yuzu & Elderflower Spritz",
      slug: "sparkling-yuzu-elderflower-spritz",
      description: "Japanese yuzu cordial, wild elderflower & artisanal tonic over crystal ice.",
      full_description:
        "Crisp botanical aperitif crafted with pressed Japanese yuzu, elderflower blossom, and rosemary mist.",
      price: 440,
      image_url: "/images/menu-beverages.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([
        { label: "Stemmed Glass", priceDelta: 0 },
        { label: "Sharing Carafe", priceDelta: 520 },
      ]),
      variations_json: JSON.stringify(["Chilled", "With Rosemary Smoke (+₹60)"]),
      customizations_json: JSON.stringify([{ label: "Dehydrated Citrus Wheel", price: 30 }]),
      prep_time: "5 mins",
      calories: "80 kcal",
      display_order: 1,
    },
    {
      id: "item-truffle-parmesan-fries",
      category_id: "cat-snacks",
      name: "Hand-Cut Truffle & Parmigiano Fries",
      slug: "hand-cut-truffle-parmesan-fries",
      description: "Twice-cooked Maris Piper batons, white truffle oil & 36-month Parmigiano.",
      full_description:
        "Crisp golden potato batons tossed in warm truffle butter, aged Parmigiano-Reggiano snow, and roasted garlic aioli.",
      price: 490,
      image_url: "/images/menu-sandwich.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([
        { label: "Regular", priceDelta: 0 },
        { label: "Table Share", priceDelta: 220 },
      ]),
      variations_json: JSON.stringify(["Classic Truffle", "Cajun Spiced"]),
      customizations_json: JSON.stringify([{ label: "Extra Truffle Aioli", price: 90 }]),
      prep_time: "10 mins",
      calories: "420 kcal",
      display_order: 1,
    },
    {
      id: "item-truffle-edamame-dimsum",
      category_id: "cat-chinese",
      name: "Truffle Edamame & Shiitake Dim Sum",
      slug: "truffle-edamame-shiitake-dim-sum",
      description: "Translucent crystal dumplings with edamame, forest shiitake & chili oil.",
      full_description:
        "Hand-pleated in our bamboo steamer and finished with house-roasted Sichuan crispy chili oil and black truffle essence.",
      price: 740,
      image_url: "/images/menu-pasta.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([
        { label: "4 Pieces", priceDelta: 0 },
        { label: "8 Pieces", priceDelta: 560 },
      ]),
      variations_json: JSON.stringify(["Steamed", "Pan-Seared Gyoza Style"]),
      customizations_json: JSON.stringify([{ label: "Extra Crispy Chili Oil", price: 70 }]),
      prep_time: "14 mins",
      calories: "340 kcal",
      display_order: 1,
    },
    {
      id: "item-sichuan-wok-chicken",
      category_id: "cat-chinese",
      name: "Sichuan Peppercorn Crispy Chicken & XO Noodles",
      slug: "sichuan-peppercorn-crispy-chicken",
      description: "Wok-seared free-range chicken, bell peppers, toasted cashews & hand-pulled noodles.",
      full_description:
        "Flash-fried at high flame in our seasoned carbon-steel wok with tingling Sichuan peppercorns, Shaoxing glaze, and aromatic scallions.",
      price: 960,
      image_url: "/images/story-grill.jpg",
      is_veg: 0,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Signature Bowl", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Medium Heat", "Extra Sichuan Mala"]),
      customizations_json: JSON.stringify([{ label: "Steamed Jasmine Rice", price: 180 }]),
      prep_time: "16 mins",
      calories: "690 kcal",
      display_order: 2,
    },
    {
      id: "item-ghee-podi-dosa",
      category_id: "cat-south-indian",
      name: "Truffle Ghee Roast Dosa & Podhi",
      slug: "truffle-ghee-roast-dosa",
      description: "24-hour fermented crisp crepe, cultured A2 ghee, gun-powder podhi & 3 chutneys.",
      full_description:
        "Golden lace-edged dosa roasted in A2 bilona ghee with heirloom masala potato, roasted coconut-tamarind chutney, and sambar.",
      price: 640,
      image_url: "/images/menu-indian.jpg",
      is_veg: 1,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Classic", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Traditional Masala", "Cheese & Truffle (+₹160)"]),
      customizations_json: JSON.stringify([{ label: "Extra A2 Ghee", price: 80 }]),
      prep_time: "12 mins",
      calories: "510 kcal",
      display_order: 1,
    },
    {
      id: "item-chettinad-malabar-roast",
      category_id: "cat-south-indian",
      name: "Chettinad Pepper Chicken & Malabar Parotta",
      slug: "chettinad-pepper-chicken-malabar-parotta",
      description: "Slow-roasted Tellicherry black pepper chicken with flaky layered parotta.",
      full_description:
        "Bone-in or boneless chicken simmered with freshly stone-ground Chettinad spices, curry leaves, and shallots, served with two crisp butter-laminated Malabar parottas.",
      price: 980,
      image_url: "/images/menu-indian.jpg",
      is_veg: 0,
      is_bestseller: 1,
      is_chef_special: 0,
      sizes_json: JSON.stringify([{ label: "Signature Plate", priceDelta: 0 }]),
      variations_json: JSON.stringify(["Boneless", "Bone-In"]),
      customizations_json: JSON.stringify([{ label: "Extra Flaky Parotta", price: 120 }]),
      prep_time: "20 mins",
      calories: "780 kcal",
      display_order: 2,
    },
  ];

  const insertItemIgnore = db.prepare(`
    INSERT OR IGNORE INTO menu_items (
      id, category_id, name, slug, description, full_description, price, image_url,
      is_veg, is_bestseller, is_chef_special, is_available,
      sizes_json, variations_json, customizations_json, prep_time, calories, display_order, created_at
    ) VALUES (
      @id, @category_id, @name, @slug, @description, @full_description, @price, @image_url,
      @is_veg, @is_bestseller, @is_chef_special, 1,
      @sizes_json, @variations_json, @customizations_json, @prep_time, @calories, @display_order, @created_at
    )
  `);
  for (const item of extraItems) {
    insertItemIgnore.run({ ...item, created_at: now });
  }
}

export function getCmsConfig(db = getDb()): CmsConfig {
  const row = db
    .prepare("SELECT value FROM settings WHERE key = 'cms_config'")
    .get() as { value: string } | undefined;
  return mergeCmsConfig(row?.value);
}

export function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description || ""),
    image_url: String(row.image_url || ""),
    icon: String(row.icon || "UtensilsCrossed"),
    display_order: Number(row.display_order || 0),
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at),
  };
}

export function mapMenuItemRow(row: Record<string, unknown>): MenuItem {
  return {
    id: String(row.id),
    category_id: String(row.category_id),
    category_name: row.category_name ? String(row.category_name) : undefined,
    category_slug: row.category_slug ? String(row.category_slug) : undefined,
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description || ""),
    full_description: String(row.full_description || ""),
    price: Number(row.price || 0),
    image_url: String(row.image_url || ""),
    is_veg: Boolean(row.is_veg),
    is_bestseller: Boolean(row.is_bestseller),
    is_chef_special: Boolean(row.is_chef_special),
    is_available: Boolean(row.is_available),
    sizes: safeJsonParse(String(row.sizes_json || "[]"), []),
    variations: safeJsonParse(String(row.variations_json || "[]"), []),
    customizations: safeJsonParse(String(row.customizations_json || "[]"), []),
    prep_time: String(row.prep_time || "15 mins"),
    calories: String(row.calories || ""),
    display_order: Number(row.display_order || 0),
    show_on_public: row.show_on_public === undefined ? true : Boolean(row.show_on_public),
    show_on_qr: row.show_on_qr === undefined ? true : Boolean(row.show_on_qr),
    created_at: String(row.created_at),
  };
}

export function mapOrderRow(row: Record<string, unknown>): OrderRecord {
  return {
    id: String(row.id),
    order_number: String(row.order_number),
    customer_name: String(row.customer_name),
    customer_phone: String(row.customer_phone),
    customer_email: String(row.customer_email || ""),
    delivery_type: (row.delivery_type as OrderRecord["delivery_type"]) || "dine_in",
    table_or_address: String(row.table_or_address || ""),
    notes: String(row.notes || ""),
    items: safeJsonParse(String(row.items_json || "[]"), []),
    subtotal: Number(row.subtotal || 0),
    tax: Number(row.tax || 0),
    total: Number(row.total || 0),
    status: (row.status as OrderRecord["status"]) || "pending",
    channel: (row.channel as OrderRecord["channel"]) || "web",
    payment_method: String(row.payment_method || "Pay at Counter"),
    payment_status: (row.payment_status as OrderRecord["payment_status"]) || "unpaid",
    razorpay_payment_id: String(row.razorpay_payment_id || ""),
    created_at: String(row.created_at),
  };
}

export function mapReservationRow(row: Record<string, unknown>): ReservationRecord {
  return {
    id: String(row.id),
    reservation_code: String(row.reservation_code),
    customer_name: String(row.customer_name),
    phone: String(row.phone),
    date: String(row.date),
    time: String(row.time),
    guests: Number(row.guests || 2),
    table_type: String(row.table_type || "4-Seater Classic Table"),
    advance_amount: Number(row.advance_amount ?? 500),
    special_requests: String(row.special_requests || ""),
    status: (row.status as ReservationRecord["status"]) || "pending",
    created_at: String(row.created_at),
  };
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
