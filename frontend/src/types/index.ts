export type UserRole = 'admin' | 'agent' | 'viewer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type PropertyStatus = 'available' | 'occupied' | 'maintenance' | 'reserved';

export interface Property {
  id: string;
  name: string;
  address: string;
  city: string;
  type: 'apartment' | 'house' | 'studio' | 'commercial';
  status: PropertyStatus;
  price_per_month: number;
  bedrooms: number;
  bathrooms: number;
  area?: number;
  agent_id: string;
  image_url?: string;
  agent_name?: string;
  tenant_name?: string;
  tenant_id?: string;
  lease_end?: string;
  notes?: string;
  created_at?: string;
}

export type TenantStatus = 'active' | 'inactive' | 'pending';

export interface Tenant {
  id: string;
  name: string;
  email: string;
  phone: string;
  dni: string;
  status: TenantStatus;
  agent_id?: string;
  agent_name?: string;
  property_id?: string;
  property_name?: string;
  monthly_rent?: number;
  start_date?: string;
  end_date?: string;
  notes?: string;
  created_at?: string;
}

export type PaymentStatus = 'paid' | 'pending' | 'overdue' | 'partial';

export interface Payment {
  id: string;
  tenant_id: string;
  tenant_name?: string;
  property_id: string;
  property_name?: string;
  amount: number;
  due_date: string;
  paid_date?: string;
  status: PaymentStatus;
  month: string;
  notes?: string;
  created_at?: string;
}

export interface PaymentStats {
  paid_count: string | number;
  pending_count: string | number;
  overdue_count: string | number;
  total_paid: string | number;
  total_pending: string | number;
  total_overdue: string | number;
}

export interface DashboardStats {
  totalProperties: number;
  occupiedProperties: number;
  availableProperties: number;
  maintenanceProperties: number;
  reservedProperties: number;
  occupancyRate: number;
  totalTenants: number;
  activeTenants: number;
  pendingTenants: number;
  monthlyRevenue: number;
  pendingPayments: number;
  overduePayments: number;
}