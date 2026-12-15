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
