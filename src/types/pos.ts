export type UserRole = 'waiter' | 'supervisor' | 'admin';

export type PaymentMethod = 'mpesa' | 'cash';

export type AppMode = 'offline' | 'online';

export type AppView =
  | 'pos'
  | 'orders'
  | 'inventory'
  | 'analytics'
  | 'sync'
  | 'setup';

export type MenuCategory =
  | 'Local Beers'
  | 'Spirits & Tots'
  | 'Wines & Ciders'
  | 'Soft Drinks & Mixers'
  | 'Nyama Choma & Bites';

export interface StaffMember {
  id: string;
  name: string;
  role: UserRole;
  pin: string; // 4-digit numeric PIN
  active: boolean;
  phone?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  priceKES: number;
  stock: number;
  unit: string;
  active: boolean;
}

export interface OrderLineItem {
  menuItemId: string;
  name: string;
  category: MenuCategory;
  unitPriceKES: number;
  quantity: number;
  lineTotalKES: number;
}

export interface OpenTab {
  id: string;
  tableName: string;
  customerNote?: string;
  waiterId: string;
  waiterName: string;
  items: OrderLineItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  receiptNo: string;
  tableName: string;
  items: OrderLineItem[];
  subtotalKES: number;
  taxKES: 0; // Guaranteed zero tax billed
  totalKES: number;
  paymentMethod: PaymentMethod;
  mpesaCode?: string;
  mpesaPhone?: string;
  cashTenderedKES?: number;
  cashChangeKES?: number;
  waiterId: string;
  waiterName: string;
  waiterRole: UserRole;
  createdAt: string;
  status: 'completed' | 'voided';
  voidReason?: string;
  voidedBy?: string;
  voidedAt?: string;
  syncedToSheet: boolean;
  recordedInMode: AppMode;
}

export interface FacilityConfig {
  name: string;
  telephone: string;
  address: string;
  mpesaTillNumber: string;
  mpesaBusinessName: string;
  assignedEmails: string[];
  spreadsheetId: string;
  spreadsheetUrl: string;
  lastSyncedAt: string | null;
}

export interface RolePermissions {
  label: string;
  description: string;
  canTakeOrders: boolean;
  canCheckout: boolean;
  canViewAllOrders: boolean;
  canVoidTransactions: boolean;
  canEditMenuAndPrices: boolean;
  canAdjustStock: boolean;
  canViewAnalytics: boolean;
  canExportReports: boolean;
  canSyncGoogleDrive: boolean;
  canManageSetup: boolean;
  canManageStaff: boolean;
}

export interface ReportFilter {
  period: 'today' | '7d' | 'all';
  paymentMethod: 'all' | PaymentMethod;
  staffId: string; // 'all' or staff id
  search: string;
  includeVoided: boolean;
}

export interface SalesAnalyticsSummary {
  totalRevenueKES: number;
  mpesaRevenueKES: number;
  cashRevenueKES: number;
  mpesaCount: number;
  cashCount: number;
  mpesaSharePct: number;
  cashSharePct: number;
  completedCount: number;
  voidedCount: number;
  voidedTotalKES: number;
  averageTicketKES: number;
  totalUnitsSold: number;
  topItems: Array<{
    name: string;
    category: MenuCategory;
    quantity: number;
    revenueKES: number;
  }>;
  categoryBreakdown: Array<{
    category: MenuCategory;
    revenueKES: number;
    units: number;
  }>;
  waiterPerformance: Array<{
    waiterId: string;
    waiterName: string;
    orderCount: number;
    mpesaKES: number;
    cashKES: number;
    totalKES: number;
  }>;
  dailySeries: Array<{
    dateLabel: string;
    dateKey: string;
    mpesaKES: number;
    cashKES: number;
    totalKES: number;
    orders: number;
  }>;
}
