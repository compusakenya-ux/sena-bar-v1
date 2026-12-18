import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  canAccessView,
  computeAnalytics,
  filterTransactions,
  formatKES,
  generateReceiptNumber,
  getRolePermissions,
  validateCashPayment,
  validateEmail,
  validateMpesaPayment,
} from './posLogic';
import type { OrderLineItem, Transaction } from '../types/pos';

test('calculateCartTotals computes KES totals with strictly zero tax', () => {
  const items: OrderLineItem[] = [
    {
      menuItemId: 'item-tusker-500',
      name: 'Tusker Lager (500ml)',
      category: 'Local Beers',
      unitPriceKES: 300,
      quantity: 3,
      lineTotalKES: 900,
    },
    {
      menuItemId: 'item-mbuzi-half',
      name: 'Mbuzi Choma (1/2 Kg)',
      category: 'Nyama Choma & Bites',
      unitPriceKES: 850,
      quantity: 1,
      lineTotalKES: 850,
    },
  ];

  const totals = calculateCartTotals(items);
  assert.equal(totals.itemCount, 4);
  assert.equal(totals.subtotalKES, 1750);
  assert.equal(totals.taxKES, 0);
  assert.equal(totals.totalKES, 1750);
  assert.equal(formatKES(totals.totalKES), 'KES 1,750');
});

test('validateCashPayment calculates exact change and rejects insufficient cash', () => {
  const short = validateCashPayment(1450, 1000);
  assert.equal(short.valid, false);
  assert.match(short.error ?? '', /Short by KES 450/);

  const exact = validateCashPayment(1450, 1450);
  assert.equal(exact.valid, true);
  assert.equal(exact.changeKES, 0);

  const over = validateCashPayment(1450, 2000);
  assert.equal(over.valid, true);
  assert.equal(over.changeKES, 550);
});

test('validateMpesaPayment normalizes confirmation code and validates Kenyan phone', () => {
  const missing = validateMpesaPayment('   ');
  assert.equal(missing.valid, false);

  const shortCode = validateMpesaPayment('ABC');
  assert.equal(shortCode.valid, false);

  const valid = validateMpesaPayment(' tj84k92mpl ', '0712345678');
  assert.equal(valid.valid, true);
  assert.equal(valid.normalizedCode, 'TJ84K92MPL');
  assert.equal(valid.normalizedPhone, '0712345678');

  const badPhone = validateMpesaPayment('TJ84K92MPL', '12345');
  assert.equal(badPhone.valid, false);
});

test('RBAC enforces strict three-tier permissions across Waiter, Supervisor, and Admin', () => {
  const waiter = getRolePermissions('waiter');
  assert.equal(waiter.canTakeOrders, true);
  assert.equal(waiter.canVoidTransactions, false);
  assert.equal(waiter.canViewAnalytics, false);
  assert.equal(waiter.canManageSetup, false);
  assert.equal(canAccessView('waiter', 'pos'), true);
  assert.equal(canAccessView('waiter', 'analytics'), false);
  assert.equal(canAccessView('waiter', 'setup'), false);
  assert.equal(canAccessView('waiter', 'sync'), false);

  const supervisor = getRolePermissions('supervisor');
  assert.equal(supervisor.canVoidTransactions, true);
  assert.equal(supervisor.canViewAnalytics, true);
  assert.equal(supervisor.canExportReports, true);
  assert.equal(supervisor.canSyncGoogleDrive, true);
  assert.equal(supervisor.canManageSetup, false);
  assert.equal(supervisor.canEditMenuAndPrices, false);
  assert.equal(canAccessView('supervisor', 'analytics'), true);
  assert.equal(canAccessView('supervisor', 'setup'), false);

  const admin = getRolePermissions('admin');
  assert.equal(admin.canManageSetup, true);
  assert.equal(admin.canManageStaff, true);
  assert.equal(admin.canEditMenuAndPrices, true);
  assert.equal(canAccessView('admin', 'setup'), true);
});

test('computeAnalytics & filterTransactions compute M-Pesa/Cash split and exclude voided sales from revenue', () => {
  const now = new Date('2026-12-17T20:00:00.000Z');
  const txs: Transaction[] = [
    {
      id: '1',
      receiptNo: 'SNB-1001',
      tableName: 'Table 1',
      items: [
        { menuItemId: 't1', name: 'Tusker Lager (500ml)', category: 'Local Beers', unitPriceKES: 300, quantity: 2, lineTotalKES: 600 },
      ],
      subtotalKES: 600,
      taxKES: 0,
      totalKES: 600,
      paymentMethod: 'mpesa',
      mpesaCode: 'TL12345678',
      waiterId: 'w1',
      waiterName: 'Brian',
      waiterRole: 'waiter',
      createdAt: '2026-12-17T18:00:00.000Z',
      status: 'completed',
      syncedToSheet: false,
      recordedInMode: 'offline',
    },
    {
      id: '2',
      receiptNo: 'SNB-1002',
      tableName: 'Counter',
      items: [
        { menuItemId: 'm1', name: 'Mbuzi Choma (1/2 Kg)', category: 'Nyama Choma & Bites', unitPriceKES: 850, quantity: 1, lineTotalKES: 850 },
      ],
      subtotalKES: 850,
      taxKES: 0,
      totalKES: 850,
      paymentMethod: 'cash',
      cashTenderedKES: 1000,
      cashChangeKES: 150,
      waiterId: 'w2',
      waiterName: 'Amina',
      waiterRole: 'waiter',
      createdAt: '2026-12-17T19:00:00.000Z',
      status: 'completed',
      syncedToSheet: true,
      recordedInMode: 'online',
    },
    {
      id: '3',
      receiptNo: 'SNB-1003',
      tableName: 'Table 4',
      items: [
        { menuItemId: 't1', name: 'Tusker Lager (500ml)', category: 'Local Beers', unitPriceKES: 300, quantity: 5, lineTotalKES: 1500 },
      ],
      subtotalKES: 1500,
      taxKES: 0,
      totalKES: 1500,
      paymentMethod: 'cash',
      waiterId: 'w1',
      waiterName: 'Brian',
      waiterRole: 'waiter',
      createdAt: '2026-12-17T19:30:00.000Z',
      status: 'voided',
      voidReason: 'Wrong table',
      syncedToSheet: false,
      recordedInMode: 'offline',
    },
  ];

  const analytics = computeAnalytics(txs);
  assert.equal(analytics.totalRevenueKES, 1450);
  assert.equal(analytics.mpesaRevenueKES, 600);
  assert.equal(analytics.cashRevenueKES, 850);
  assert.equal(analytics.completedCount, 2);
  assert.equal(analytics.voidedCount, 1);
  assert.equal(analytics.voidedTotalKES, 1500);
  assert.equal(analytics.topItems[0].name, 'Mbuzi Choma (1/2 Kg)');

  const mpesaOnly = filterTransactions(
    txs,
    { period: 'today', paymentMethod: 'mpesa', staffId: 'all', search: '', includeVoided: false },
    now
  );
  assert.equal(mpesaOnly.length, 1);
  assert.equal(mpesaOnly[0].receiptNo, 'SNB-1001');

  assert.equal(generateReceiptNumber(txs), 'SNB-1004');
  assert.equal(validateEmail('owner@senabar.co.ke'), true);
  assert.equal(validateEmail('not-an-email'), false);
});
