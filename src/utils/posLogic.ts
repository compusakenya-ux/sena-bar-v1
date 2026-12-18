import type {
  AppView,
  MenuCategory,
  OrderLineItem,
  ReportFilter,
  RolePermissions,
  SalesAnalyticsSummary,
  Transaction,
  UserRole,
} from '../types/pos';

export function formatKES(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `KES ${safe.toLocaleString('en-KE')}`;
}

export function calculateCartTotals(items: OrderLineItem[]): {
  itemCount: number;
  subtotalKES: number;
  taxKES: 0;
  totalKES: number;
} {
  let itemCount = 0;
  let subtotalKES = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    const price = Math.max(0, Math.round(item.unitPriceKES));
    itemCount += qty;
    subtotalKES += qty * price;
  }

  return {
    itemCount,
    subtotalKES,
    taxKES: 0, // Strictly NO taxes billed
    totalKES: subtotalKES,
  };
}

export function validateCashPayment(
  totalKES: number,
  tenderedKES: number
): { valid: boolean; changeKES: number; error?: string } {
  if (!Number.isFinite(totalKES) || totalKES <= 0) {
    return { valid: false, changeKES: 0, error: 'Order total must be greater than KES 0.' };
  }
  if (!Number.isFinite(tenderedKES) || tenderedKES <= 0) {
    return { valid: false, changeKES: 0, error: 'Enter cash amount received in KES.' };
  }
  if (tenderedKES < totalKES) {
    return {
      valid: false,
      changeKES: 0,
      error: `Insufficient cash. Short by ${formatKES(totalKES - tenderedKES)}.`,
    };
  }
  return {
    valid: true,
    changeKES: Math.round(tenderedKES - totalKES),
  };
}

export function validateMpesaPayment(
  rawCode: string,
  rawPhone?: string
): { valid: boolean; normalizedCode: string; normalizedPhone: string; error?: string } {
  const normalizedCode = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  const normalizedPhone = (rawPhone ?? '').trim().replace(/\s+/g, '');

  if (!normalizedCode) {
    return {
      valid: false,
      normalizedCode: '',
      normalizedPhone,
      error: 'Enter the M-Pesa confirmation code (e.g., TJ84K92MPL).',
    };
  }

  if (!/^[A-Z0-9]{6,14}$/.test(normalizedCode)) {
    return {
      valid: false,
      normalizedCode,
      normalizedPhone,
      error: 'M-Pesa code must be 6–14 letters and numbers.',
    };
  }

  if (normalizedPhone && !/^(\+?254|0)[17]\d{8}$/.test(normalizedPhone)) {
    return {
      valid: false,
      normalizedCode,
      normalizedPhone,
      error: 'Enter a valid Kenyan phone number (e.g., 0712345678) or leave blank.',
    };
  }

  return {
    valid: true,
    normalizedCode,
    normalizedPhone,
  };
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  waiter: {
    label: 'Waiter',
    description: 'Create bar orders, manage open tabs, settle via M-Pesa or Cash, and print receipts.',
    canTakeOrders: true,
    canCheckout: true,
    canViewAllOrders: false,
    canVoidTransactions: false,
    canEditMenuAndPrices: false,
    canAdjustStock: false,
    canViewAnalytics: false,
    canExportReports: false,
    canSyncGoogleDrive: false,
    canManageSetup: false,
    canManageStaff: false,
  },
  supervisor: {
    label: 'Supervisor',
    description: 'POS operations, voiding orders with audit reason, stock restocking, sales analytics, PDF/Excel reports, and Google Drive sync.',
    canTakeOrders: true,
    canCheckout: true,
    canViewAllOrders: true,
    canVoidTransactions: true,
    canEditMenuAndPrices: false,
    canAdjustStock: true,
    canViewAnalytics: true,
    canExportReports: true,
    canSyncGoogleDrive: true,
    canManageSetup: false,
    canManageStaff: false,
  },
  admin: {
    label: 'Admin / Manager',
    description: 'Full access: Facility header setup, RBAC staff PINs, menu pricing & inventory, assigned Google Drive emails, and financial reports.',
    canTakeOrders: true,
    canCheckout: true,
    canViewAllOrders: true,
    canVoidTransactions: true,
    canEditMenuAndPrices: true,
    canAdjustStock: true,
    canViewAnalytics: true,
    canExportReports: true,
    canSyncGoogleDrive: true,
    canManageSetup: true,
    canManageStaff: true,
  },
};

export function getRolePermissions(role: UserRole): RolePermissions {
  return ROLE_PERMISSIONS[role];
}

export function canAccessView(role: UserRole, view: AppView): boolean {
  const perms = getRolePermissions(role);
  switch (view) {
    case 'pos':
      return perms.canTakeOrders;
    case 'orders':
      return true; // Waiters see their own shift orders; supervisors/admins see all
    case 'inventory':
      return perms.canAdjustStock || perms.canEditMenuAndPrices;
    case 'analytics':
      return perms.canViewAnalytics;
    case 'sync':
      return perms.canSyncGoogleDrive;
    case 'setup':
      return perms.canManageSetup;
    default:
      return false;
  }
}

export function generateReceiptNumber(existingTransactions: Transaction[]): string {
  let maxNum = 1000;
  for (const tx of existingTransactions) {
    const match = /^SNB-(\d+)$/.exec(tx.receiptNo);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  return `SNB-${maxNum + 1}`;
}

export function filterTransactions(
  transactions: Transaction[],
  filter: ReportFilter,
  now: Date = new Date()
): Transaction[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const sevenDaysAgo = startOfToday - 6 * 24 * 60 * 60 * 1000;
  const searchLower = filter.search.trim().toLowerCase();

  return transactions.filter((tx) => {
    if (!filter.includeVoided && tx.status === 'voided') {
      return false;
    }
    if (filter.paymentMethod !== 'all' && tx.paymentMethod !== filter.paymentMethod) {
      return false;
    }
    if (filter.staffId !== 'all' && tx.waiterId !== filter.staffId) {
      return false;
    }
    const txTime = new Date(tx.createdAt).getTime();
    if (filter.period === 'today' && txTime < startOfToday) {
      return false;
    }
    if (filter.period === '7d' && txTime < sevenDaysAgo) {
      return false;
    }
    if (searchLower) {
      const matchesReceipt = tx.receiptNo.toLowerCase().includes(searchLower);
      const matchesTable = tx.tableName.toLowerCase().includes(searchLower);
      const matchesWaiter = tx.waiterName.toLowerCase().includes(searchLower);
      const matchesMpesa = (tx.mpesaCode ?? '').toLowerCase().includes(searchLower);
      const matchesItem = tx.items.some((i) => i.name.toLowerCase().includes(searchLower));
      if (!matchesReceipt && !matchesTable && !matchesWaiter && !matchesMpesa && !matchesItem) {
        return false;
      }
    }
    return true;
  });
}

export function computeAnalytics(transactions: Transaction[]): SalesAnalyticsSummary {
  let totalRevenueKES = 0;
  let mpesaRevenueKES = 0;
  let cashRevenueKES = 0;
  let mpesaCount = 0;
  let cashCount = 0;
  let completedCount = 0;
  let voidedCount = 0;
  let voidedTotalKES = 0;
  let totalUnitsSold = 0;

  const itemMap = new Map<
    string,
    { name: string; category: MenuCategory; quantity: number; revenueKES: number }
  >();
  const categoryMap = new Map<MenuCategory, { category: MenuCategory; revenueKES: number; units: number }>();
  const waiterMap = new Map<
    string,
    { waiterId: string; waiterName: string; orderCount: number; mpesaKES: number; cashKES: number; totalKES: number }
  >();
  const dailyMap = new Map<
    string,
    { dateKey: string; dateLabel: string; mpesaKES: number; cashKES: number; totalKES: number; orders: number }
  >();

  for (const tx of transactions) {
    if (tx.status === 'voided') {
      voidedCount += 1;
      voidedTotalKES += tx.totalKES;
      continue;
    }

    completedCount += 1;
    totalRevenueKES += tx.totalKES;

    if (tx.paymentMethod === 'mpesa') {
      mpesaRevenueKES += tx.totalKES;
      mpesaCount += 1;
    } else {
      cashRevenueKES += tx.totalKES;
      cashCount += 1;
    }

    // Items & categories
    for (const line of tx.items) {
      totalUnitsSold += line.quantity;
      const existingItem = itemMap.get(line.name);
      if (existingItem) {
        existingItem.quantity += line.quantity;
        existingItem.revenueKES += line.lineTotalKES;
      } else {
        itemMap.set(line.name, {
          name: line.name,
          category: line.category,
          quantity: line.quantity,
          revenueKES: line.lineTotalKES,
        });
      }

      const existingCat = categoryMap.get(line.category);
      if (existingCat) {
        existingCat.revenueKES += line.lineTotalKES;
        existingCat.units += line.quantity;
      } else {
        categoryMap.set(line.category, {
          category: line.category,
          revenueKES: line.lineTotalKES,
          units: line.quantity,
        });
      }
    }

    // Waiter stats
    const existingWaiter = waiterMap.get(tx.waiterId);
    if (existingWaiter) {
      existingWaiter.orderCount += 1;
      existingWaiter.totalKES += tx.totalKES;
      if (tx.paymentMethod === 'mpesa') existingWaiter.mpesaKES += tx.totalKES;
      else existingWaiter.cashKES += tx.totalKES;
    } else {
      waiterMap.set(tx.waiterId, {
        waiterId: tx.waiterId,
        waiterName: tx.waiterName,
        orderCount: 1,
        mpesaKES: tx.paymentMethod === 'mpesa' ? tx.totalKES : 0,
        cashKES: tx.paymentMethod === 'cash' ? tx.totalKES : 0,
        totalKES: tx.totalKES,
      });
    }

    // Daily trend
    const dt = new Date(tx.createdAt);
    const dateKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
    const dateLabel = dt.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' });
    const existingDay = dailyMap.get(dateKey);
    if (existingDay) {
      existingDay.totalKES += tx.totalKES;
      existingDay.orders += 1;
      if (tx.paymentMethod === 'mpesa') existingDay.mpesaKES += tx.totalKES;
      else existingDay.cashKES += tx.totalKES;
    } else {
      dailyMap.set(dateKey, {
        dateKey,
        dateLabel,
        mpesaKES: tx.paymentMethod === 'mpesa' ? tx.totalKES : 0,
        cashKES: tx.paymentMethod === 'cash' ? tx.totalKES : 0,
        totalKES: tx.totalKES,
        orders: 1,
      });
    }
  }

  const mpesaSharePct = totalRevenueKES > 0 ? Math.round((mpesaRevenueKES / totalRevenueKES) * 100) : 0;
  const cashSharePct = totalRevenueKES > 0 ? 100 - mpesaSharePct : 0;
  const averageTicketKES = completedCount > 0 ? Math.round(totalRevenueKES / completedCount) : 0;

  return {
    totalRevenueKES,
    mpesaRevenueKES,
    cashRevenueKES,
    mpesaCount,
    cashCount,
    mpesaSharePct,
    cashSharePct,
    completedCount,
    voidedCount,
    voidedTotalKES,
    averageTicketKES,
    totalUnitsSold,
    topItems: Array.from(itemMap.values()).sort((a, b) => b.revenueKES - a.revenueKES),
    categoryBreakdown: Array.from(categoryMap.values()).sort((a, b) => b.revenueKES - a.revenueKES),
    waiterPerformance: Array.from(waiterMap.values()).sort((a, b) => b.totalKES - a.totalKES),
    dailySeries: Array.from(dailyMap.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
  };
}

export function validateEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function validatePin(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}
