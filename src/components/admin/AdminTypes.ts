import type { Category, MenuItem, OrderRecord, ReservationRecord } from "@/types";
import type { PanelTheme } from "@/components/DashboardShell";

export interface AdminOrder extends OrderRecord {
  priority?: "normal" | "high" | "rush";
  payment_method?: string;
  discount?: number;
}

export interface InventoryItem {
  id: string;
  restaurant_id: string;
  name: string;
  category: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  cost_per_unit: number;
  supplier_name: string;
  updated_at: string;
}

export interface InventoryLog {
  id: string;
  item_id: string;
  item_name: string;
  action: string;
  quantity_delta: number;
  note: string;
  created_at: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  shift: string;
  attendance_status: string;
  is_active: number;
  created_at: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category: string;
  amount: number;
  payment_method: string;
  expense_date: string;
  notes: string;
  created_at: string;
}

export interface LoyaltyAccount {
  id: string;
  customer_phone: string;
  customer_name: string;
  points_balance: number;
  total_earned: number;
  total_redeemed: number;
  tier: string;
  updated_at: string;
}

export interface LoyaltyCampaign {
  id: string;
  name: string;
  points_per_100: number;
  reward_threshold: number;
  reward_description: string;
  is_active: number;
  created_at: string;
}

export interface WhatsAppLog {
  id: string;
  recipient_phone: string;
  recipient_name: string;
  template_name: string;
  message: string;
  status: string;
  created_at: string;
}

export interface RestaurantTable {
  id: string;
  restaurant_id: string;
  table_number: string;
  name: string;
  capacity: number;
  is_active: number;
  display_order: number;
  created_at: string;
}

export interface TableOrderRound {
  id: string;
  session_id: string;
  round_number: number;
  source: "pos" | "qr";
  sent_to_kitchen: number;
  created_at: string;
}

export interface TableOrderItem {
  id: string;
  session_id: string;
  round_id: string;
  round_number: number;
  item_id: string;
  name: string;
  unit_price: number;
  quantity: number;
  size: string;
  variation: string;
  customizations: string[];
  notes: string;
  kitchen_status: "draft" | "new" | "preparing" | "ready" | "served";
  created_at: string;
  updated_at: string;
}

export interface TableBill {
  id: string;
  bill_number: string;
  session_id: string;
  table_id: string;
  table_number: string;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paid_amount: number;
  status: "unpaid" | "partial" | "paid";
  created_at: string;
  paid_at: string;
}

export interface TablePayment {
  id: string;
  bill_id: string;
  session_id: string;
  amount: number;
  method: string;
  reference: string;
  created_at: string;
}

export interface TableSessionDetail {
  id: string;
  restaurant_id: string;
  table_id: string;
  status:
    | "available"
    | "occupied"
    | "preparing"
    | "ready"
    | "bill_requested"
    | "payment_pending"
    | "completed";
  customer_name: string;
  customer_phone: string;
  notes: string;
  opened_at: string;
  closed_at: string;
  rounds: TableOrderRound[];
  items: TableOrderItem[];
  bill: TableBill | null;
  payments: TablePayment[];
  subtotal: number;
  tax: number;
  total: number;
  itemCount: number;
}

export interface PosOverviewData {
  tables: RestaurantTable[];
  activeSessions: TableSessionDetail[];
  completedSessions: TableSessionDetail[];
  gstPercent: number;
}

export type AdminModuleProps = {
  theme: PanelTheme;
  categories: Category[];
  items: MenuItem[];
  orders: AdminOrder[];
  reservations: ReservationRecord[];
  inventory: InventoryItem[];
  expenses: ExpenseRecord[];
  onNavigate?: (id: string) => void;
};
