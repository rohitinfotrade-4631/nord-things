export interface RestaurantRecord {
  id: string;
  name: string;
  slug: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  owner_name: string;
  admin_username: string;
  plan_id: string;
  status: string;
  monthly_orders_limit: number;
  created_at: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  monthly_price: number;
  yearly_price: number;
  trial_days: number;
  max_staff: number;
  max_branches: number;
  features_json: string;
  is_active: number;
}

export interface PlatformInvoice {
  id: string;
  invoice_number: string;
  restaurant_id: string;
  restaurant_name: string;
  plan_name: string;
  amount: number;
  billing_cycle: string;
  status: string;
  due_date: string;
  paid_at: string;
  created_at: string;
}

export interface PlatformUser {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: "admin" | "superadmin";
  restaurant_id: string;
  is_active: number;
  last_login_at: string;
  created_at: string;
}

export interface SecurityLog {
  id: string;
  username: string;
  role: string;
  event_type: string;
  status: string;
  detail: string;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  ticket_number: string;
  restaurant_id: string;
  restaurant_name: string;
  subject: string;
  message: string;
  priority: string;
  status: string;
  admin_reply: string;
  created_at: string;
  updated_at: string;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  key_prefix: string;
  permissions: string;
  is_active: number;
  requests_count: number;
  last_used_at: string;
  created_at: string;
}

export interface WebhookRecord {
  id: string;
  name: string;
  url: string;
  event_type: string;
  is_active: number;
  created_at: string;
}

export interface BackupLog {
  id: string;
  filename: string;
  size_bytes: number;
  status: string;
  created_by: string;
  created_at: string;
}

export interface SystemHealth {
  dbStatus: string;
  ordersCount: number;
  reservationsCount: number;
  menuCount: number;
  uptimeSeconds: number;
  memoryRssMb: number;
  heapUsedMb: number;
  nodeVersion: string;
  environment: string;
  timestamp: string;
}
