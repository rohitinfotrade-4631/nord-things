import type Database from "better-sqlite3";
import crypto from "node:crypto";
import { initPosSchema } from "./db-pos";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(8).toString("hex");
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyHashedPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  const a = Buffer.from(derived);
  const b = Buffer.from(hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function initPlatformSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS inventory_items (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Produce',
      unit TEXT NOT NULL DEFAULT 'kg',
      current_stock REAL NOT NULL DEFAULT 0,
      min_stock REAL NOT NULL DEFAULT 5,
      cost_per_unit INTEGER NOT NULL DEFAULT 0,
      supplier_name TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_logs (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      item_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      action TEXT NOT NULL,
      quantity_delta REAL NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS staff_members (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Chef',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      shift TEXT NOT NULL DEFAULT 'Evening (4 PM – 12 AM)',
      attendance_status TEXT NOT NULL DEFAULT 'present',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Ingredients',
      amount INTEGER NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'Bank Transfer',
      expense_date TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS loyalty_accounts (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      customer_phone TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      points_balance INTEGER NOT NULL DEFAULT 0,
      total_earned INTEGER NOT NULL DEFAULT 0,
      total_redeemed INTEGER NOT NULL DEFAULT 0,
      tier TEXT NOT NULL DEFAULT 'Silver',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS loyalty_campaigns (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      name TEXT NOT NULL,
      points_per_100 INTEGER NOT NULL DEFAULT 10,
      reward_threshold INTEGER NOT NULL DEFAULT 250,
      reward_description TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS whatsapp_logs (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      recipient_phone TEXT NOT NULL,
      recipient_name TEXT NOT NULL DEFAULT '',
      template_name TEXT NOT NULL DEFAULT 'Order Update',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'sent',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      city TEXT NOT NULL DEFAULT 'Hyderabad',
      address TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      owner_name TEXT NOT NULL DEFAULT '',
      admin_username TEXT NOT NULL DEFAULT 'admin',
      plan_id TEXT NOT NULL DEFAULT 'plan-enterprise',
      status TEXT NOT NULL DEFAULT 'active',
      monthly_orders_limit INTEGER NOT NULL DEFAULT 5000,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscription_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      monthly_price INTEGER NOT NULL,
      yearly_price INTEGER NOT NULL,
      trial_days INTEGER NOT NULL DEFAULT 14,
      max_staff INTEGER NOT NULL DEFAULT 25,
      max_branches INTEGER NOT NULL DEFAULT 3,
      features_json TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS platform_invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT NOT NULL UNIQUE,
      restaurant_id TEXT NOT NULL,
      restaurant_name TEXT NOT NULL,
      plan_name TEXT NOT NULL,
      amount INTEGER NOT NULL,
      billing_cycle TEXT NOT NULL DEFAULT 'monthly',
      status TEXT NOT NULL DEFAULT 'paid',
      due_date TEXT NOT NULL,
      paid_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS platform_users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'admin',
      restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship',
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_logs (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      event_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'success',
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY,
      ticket_number TEXT NOT NULL UNIQUE,
      restaurant_id TEXT NOT NULL,
      restaurant_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'medium',
      status TEXT NOT NULL DEFAULT 'open',
      admin_reply TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      key_prefix TEXT NOT NULL,
      key_hash TEXT NOT NULL,
      permissions TEXT NOT NULL DEFAULT 'read:menu,write:orders',
      is_active INTEGER NOT NULL DEFAULT 1,
      requests_count INTEGER NOT NULL DEFAULT 0,
      last_used_at TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhooks (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      event_type TEXT NOT NULL DEFAULT 'order.created',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS backup_logs (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'completed',
      created_by TEXT NOT NULL DEFAULT 'superadmin',
      created_at TEXT NOT NULL
    );
  `);

  // Safe migrations on orders
  const ordCols = db.prepare("PRAGMA table_info(orders)").all() as { name: string }[];
  if (!ordCols.some((c) => c.name === "priority")) {
    db.exec("ALTER TABLE orders ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal'");
  }
  if (!ordCols.some((c) => c.name === "payment_method")) {
    db.exec("ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'UPI'");
  }
  if (!ordCols.some((c) => c.name === "discount")) {
    db.exec("ALTER TABLE orders ADD COLUMN discount INTEGER NOT NULL DEFAULT 0");
  }
  if (!ordCols.some((c) => c.name === "restaurant_id")) {
    db.exec("ALTER TABLE orders ADD COLUMN restaurant_id TEXT NOT NULL DEFAULT 'rest-nord-flagship'");
  }
  if (!ordCols.some((c) => c.name === "payment_status")) {
    db.exec("ALTER TABLE orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid'");
  }
  if (!ordCols.some((c) => c.name === "razorpay_payment_id")) {
    db.exec("ALTER TABLE orders ADD COLUMN razorpay_payment_id TEXT NOT NULL DEFAULT ''");
  }

  const itemCols = db.prepare("PRAGMA table_info(menu_items)").all() as { name: string }[];
  if (!itemCols.some((c) => c.name === "show_on_public")) {
    db.exec("ALTER TABLE menu_items ADD COLUMN show_on_public INTEGER NOT NULL DEFAULT 1");
  }
  if (!itemCols.some((c) => c.name === "show_on_qr")) {
    db.exec("ALTER TABLE menu_items ADD COLUMN show_on_qr INTEGER NOT NULL DEFAULT 1");
  }

  initPosSchema(db);
  seedPlatformData(db);
}

function seedPlatformData(db: Database.Database) {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  // Inventory
  const invCount = (db.prepare("SELECT COUNT(*) as c FROM inventory_items").get() as { c: number }).c;
  if (invCount === 0) {
    const invSeed = [
      ["inv-wagyu", "35-Day Dry-Aged Wagyu Ribeye", "Proteins", "kg", 14.5, 6, 4200, "Himalayan Prime Meats"],
      ["inv-truffle", "Umbrian Black Winter Truffle", "Specialty", "kg", 1.2, 2, 18500, "Alba Gourmet Imports"],
      ["inv-burrata", "Pugliese Fresh Burrata", "Dairy", "pcs", 18, 12, 320, "Artisan Caseificio"],
      ["inv-coffee", "Ethiopian Yirgacheffe Beans", "Roastery", "kg", 22, 8, 1650, "Nordic Micro Roasters"],
      ["inv-valrhona", "Valrhona 70% Guanaja Couverture", "Patisserie", "kg", 4.5, 5, 2900, "Valrhona India"],
      ["inv-flour", "Caputo 00 Sourdough Flour", "Bakery", "kg", 38, 15, 240, "Napoli Millers"],
    ];
    const stmt = db.prepare(`
      INSERT INTO inventory_items (id, restaurant_id, name, category, unit, current_stock, min_stock, cost_per_unit, supplier_name, updated_at)
      VALUES (?, 'rest-nord-flagship', ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const row of invSeed) stmt.run(...row, now);
  }

  // Staff
  const staffCount = (db.prepare("SELECT COUNT(*) as c FROM staff_members").get() as { c: number }).c;
  if (staffCount === 0) {
    const staffSeed = [
      ["stf-1", "Vikramaditya Rao", "Executive Chef", "+91 98490 11220", "vikram@nordthings.in", "Full Day", "present"],
      ["stf-2", "Ananya Deshmukh", "Head Roaster", "+91 98490 33440", "ananya@nordthings.in", "Morning (8 AM – 4 PM)", "present"],
      ["stf-3", "Kabir Sengupta", "Pastry Chef", "+91 98490 55660", "kabir@nordthings.in", "Morning (7 AM – 3 PM)", "present"],
      ["stf-4", "Rohan Kulkarni", "Floor Manager", "+91 98490 77880", "rohan@nordthings.in", "Evening (4 PM – 12 AM)", "present"],
    ];
    const stmt = db.prepare(`
      INSERT INTO staff_members (id, restaurant_id, name, role, phone, email, shift, attendance_status, is_active, created_at)
      VALUES (?, 'rest-nord-flagship', ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    for (const row of staffSeed) stmt.run(...row, now);
  }

  // Expenses
  const expCount = (db.prepare("SELECT COUNT(*) as c FROM expenses").get() as { c: number }).c;
  if (expCount === 0) {
    const expSeed = [
      ["exp-1", "Prime Wagyu & Lamb Procurement", "Ingredients", 48500, "Bank Transfer", today, "Weekly dry-age chamber restock"],
      ["exp-2", "Single-Estate Green Coffee Beans", "Roastery", 18200, "UPI", today, "25kg Ethiopian & Chikmagalur"],
      ["exp-3", "Kitchen Gas & Binchotan Charcoal", "Utilities", 12400, "Card", today, "Live-fire hearth fuel"],
    ];
    const stmt = db.prepare(`
      INSERT INTO expenses (id, restaurant_id, title, category, amount, payment_method, expense_date, notes, created_at)
      VALUES (?, 'rest-nord-flagship', ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const row of expSeed) stmt.run(...row, now);
  }

  // Loyalty Campaigns & Accounts
  const campCount = (db.prepare("SELECT COUNT(*) as c FROM loyalty_campaigns").get() as { c: number }).c;
  if (campCount === 0) {
    db.prepare(`
      INSERT INTO loyalty_campaigns (id, restaurant_id, name, points_per_100, reward_threshold, reward_description, is_active, created_at)
      VALUES ('loy-camp-1', 'rest-nord-flagship', 'Nord Reserve Club', 10, 250, 'Complimentary Valrhona Fondant or Specialty Coffee Flight', 1, ?)
    `).run(now);
    db.prepare(`
      INSERT INTO loyalty_accounts (id, restaurant_id, customer_phone, customer_name, points_balance, total_earned, total_redeemed, tier, updated_at)
      VALUES ('loy-acc-1', 'rest-nord-flagship', '+91 98201 44510', 'Aarav Mehta', 370, 370, 0, 'Gold', ?)
    `).run(now);
  }

  // Subscription Plans
  const planCount = (db.prepare("SELECT COUNT(*) as c FROM subscription_plans").get() as { c: number }).c;
  if (planCount === 0) {
    const plans = [
      ["plan-starter", "Starter Café", 2999, 29990, 14, 10, 1, JSON.stringify(["Digital QR Menu", "POS & KDS", "Table Reservations"])],
      ["plan-pro", "Growth Bistro", 6999, 69990, 14, 30, 3, JSON.stringify(["Everything in Starter", "Inventory & Expenses", "CRM & Loyalty", "WhatsApp Automation"])],
      ["plan-enterprise", "Enterprise Flagship", 14999, 149990, 30, 100, 15, JSON.stringify(["Multi-Branch Isolation", "AI Management Assistant", "Priority Support", "Custom API & Webhooks"])],
    ];
    const stmt = db.prepare(`
      INSERT INTO subscription_plans (id, name, monthly_price, yearly_price, trial_days, max_staff, max_branches, features_json, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const p of plans) stmt.run(...p);
  }

  // Restaurants
  const restCount = (db.prepare("SELECT COUNT(*) as c FROM restaurants").get() as { c: number }).c;
  if (restCount === 0) {
    const rests = [
      ["rest-nord-flagship", "NORD THINGS Flagship", "nord-things-flagship", "Hyderabad", "Plot 42, Road No. 12, Banjara Hills", "+91 98765 43210", "concierge@nordthings.in", "Rohit Sharma", "admin", "plan-enterprise", "active", 10000],
      ["rest-nord-mumbai", "NORD THINGS Bandra Atelier", "nord-things-bandra", "Mumbai", "16th Road, Pali Hill, Bandra West", "+91 98200 11223", "bandra@nordthings.in", "Meera Kapoor", "admin_bandra", "plan-pro", "active", 5000],
      ["rest-nord-blr", "NORD THINGS Indiranagar", "nord-things-indiranagar", "Bengaluru", "100 Feet Road, Indiranagar", "+91 98450 99887", "blr@nordthings.in", "Kabir Nair", "admin_blr", "plan-starter", "inactive", 2000],
    ];
    const stmt = db.prepare(`
      INSERT INTO restaurants (id, name, slug, city, address, phone, email, owner_name, admin_username, plan_id, status, monthly_orders_limit, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of rests) stmt.run(...r, now);
  }

  // Platform Invoices
  const invsCount = (db.prepare("SELECT COUNT(*) as c FROM platform_invoices").get() as { c: number }).c;
  if (invsCount === 0) {
    const invs = [
      ["pinv-1", "INV-2026-001", "rest-nord-flagship", "NORD THINGS Flagship", "Enterprise Flagship", 14999, "monthly", "paid", today, now],
      ["pinv-2", "INV-2026-002", "rest-nord-mumbai", "NORD THINGS Bandra Atelier", "Growth Bistro", 6999, "monthly", "paid", today, now],
      ["pinv-3", "INV-2026-003", "rest-nord-blr", "NORD THINGS Indiranagar", "Starter Café", 2999, "monthly", "pending", today, ""],
    ];
    const stmt = db.prepare(`
      INSERT INTO platform_invoices (id, invoice_number, restaurant_id, restaurant_name, plan_name, amount, billing_cycle, status, due_date, paid_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const i of invs) stmt.run(...i, now);
  }

  // Platform Users
  const puCount = (db.prepare("SELECT COUNT(*) as c FROM platform_users").get() as { c: number }).c;
  if (puCount === 0) {
    db.prepare(`
      INSERT INTO platform_users (id, username, password_hash, full_name, email, role, restaurant_id, is_active, last_login_at, created_at)
      VALUES ('usr-super', 'superadmin', ?, 'Platform Super Admin', 'platform@nordthings.in', 'superadmin', 'rest-nord-flagship', 1, ?, ?)
    `).run(hashPassword("superadmin2026"), now, now);

    db.prepare(`
      INSERT INTO platform_users (id, username, password_hash, full_name, email, role, restaurant_id, is_active, last_login_at, created_at)
      VALUES ('usr-admin', 'admin', ?, 'Flagship Restaurant Admin', 'admin@nordthings.in', 'admin', 'rest-nord-flagship', 1, ?, ?)
    `).run(hashPassword("nordthings2026"), now, now);
  }

  // Support Tickets
  const tktCount = (db.prepare("SELECT COUNT(*) as c FROM support_tickets").get() as { c: number }).c;
  if (tktCount === 0) {
    db.prepare(`
      INSERT INTO support_tickets (id, ticket_number, restaurant_id, restaurant_name, subject, message, priority, status, admin_reply, created_at, updated_at)
      VALUES ('tkt-1', 'SUP-1042', 'rest-nord-mumbai', 'NORD THINGS Bandra Atelier', 'Thermal Printer Setup for KDS', 'Need guidance pairing our 80mm Epson thermal printer with the POS terminal.', 'medium', 'open', '', ?, ?)
    `).run(now, now);
  }

  // API Keys & Webhooks
  const keyCount = (db.prepare("SELECT COUNT(*) as c FROM api_keys").get() as { c: number }).c;
  if (keyCount === 0) {
    db.prepare(`
      INSERT INTO api_keys (id, name, key_prefix, key_hash, permissions, is_active, requests_count, last_used_at, created_at)
      VALUES ('key-1', 'POS & KDS Production Key', 'nt_live_8f2a', ?, 'read:menu,write:orders,read:reservations', 1, 1420, ?, ?)
    `).run(crypto.createHash("sha256").update("demo-seed").digest("hex"), now, now);

    db.prepare(`
      INSERT INTO webhooks (id, name, url, event_type, is_active, created_at)
      VALUES ('wh-1', 'Kitchen Order Dispatch', 'https://nord-things.vercel.app/api/orders', 'order.created', 1, ?)
    `).run(now);
  }
}
