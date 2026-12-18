import type {
  FacilityConfig,
  MenuCategory,
  MenuItem,
  StaffMember,
  Transaction,
} from '../types/pos';

export const BAR_TABLES: string[] = [
  'Counter',
  'Table 1',
  'Table 2',
  'Table 3',
  'Table 4',
  'Table 5',
  'Table 6',
  'Terrace 1',
  'Terrace 2',
  'VIP Lounge',
];

export const MENU_CATEGORIES: MenuCategory[] = [
  'Local Beers',
  'Spirits & Tots',
  'Wines & Ciders',
  'Soft Drinks & Mixers',
  'Nyama Choma & Bites',
];

export const DEFAULT_FACILITY_CONFIG: FacilityConfig = {
  name: 'Sena Lounge & Grill',
  telephone: '+254 712 345 678',
  address: 'Nyali Links Road, Mombasa, Kenya',
  mpesaTillNumber: '5284190',
  mpesaBusinessName: 'SENA LOUNGE MOMBASA',
  assignedEmails: ['pkmombasa@gmail.com'],
  spreadsheetId: '',
  spreadsheetUrl: '',
  lastSyncedAt: null,
};

export const DEFAULT_STAFF: StaffMember[] = [
  {
    id: 'staff-admin-1',
    name: 'David Otieno',
    role: 'admin',
    pin: '1111',
    active: true,
    phone: '+254 722 100 111',
  },
  {
    id: 'staff-sup-1',
    name: 'Grace Wanjiku',
    role: 'supervisor',
    pin: '2222',
    active: true,
    phone: '+254 722 200 222',
  },
  {
    id: 'staff-waiter-1',
    name: 'Brian Kamau',
    role: 'waiter',
    pin: '3333',
    active: true,
    phone: '+254 722 300 333',
  },
  {
    id: 'staff-waiter-2',
    name: 'Amina Hassan',
    role: 'waiter',
    pin: '4444',
    active: true,
    phone: '+254 722 400 444',
  },
];

export const DEFAULT_MENU_ITEMS: MenuItem[] = [
  // Local Beers
  { id: 'item-tusker-500', name: 'Tusker Lager (500ml)', category: 'Local Beers', priceKES: 300, stock: 96, unit: 'bottle', active: true },
  { id: 'item-tusker-lite', name: 'Tusker Lite (330ml)', category: 'Local Beers', priceKES: 320, stock: 72, unit: 'bottle', active: true },
  { id: 'item-tusker-malt', name: 'Tusker Malt (330ml)', category: 'Local Beers', priceKES: 320, stock: 60, unit: 'bottle', active: true },
  { id: 'item-whitecap', name: 'White Cap Lager (500ml)', category: 'Local Beers', priceKES: 300, stock: 84, unit: 'bottle', active: true },
  { id: 'item-balozi', name: 'Balozi Lager (500ml)', category: 'Local Beers', priceKES: 280, stock: 64, unit: 'bottle', active: true },
  { id: 'item-pilsner', name: 'Pilsner Lager (500ml)', category: 'Local Beers', priceKES: 280, stock: 58, unit: 'bottle', active: true },
  { id: 'item-guinness', name: 'Guinness Kubwa (500ml)', category: 'Local Beers', priceKES: 350, stock: 48, unit: 'bottle', active: true },
  { id: 'item-snapp', name: 'Snapp Apple (300ml)', category: 'Local Beers', priceKES: 300, stock: 42, unit: 'bottle', active: true },

  // Spirits & Tots
  { id: 'item-kc-750', name: 'Kenya Cane (750ml)', category: 'Spirits & Tots', priceKES: 1400, stock: 24, unit: 'bottle', active: true },
  { id: 'item-kc-250', name: 'Kenya Cane (250ml)', category: 'Spirits & Tots', priceKES: 500, stock: 36, unit: 'bottle', active: true },
  { id: 'item-chrome-250', name: 'Chrome Vodka (250ml)', category: 'Spirits & Tots', priceKES: 400, stock: 40, unit: 'bottle', active: true },
  { id: 'item-gilbeys-750', name: "Gilbey's Gin (750ml)", category: 'Spirits & Tots', priceKES: 2200, stock: 18, unit: 'bottle', active: true },
  { id: 'item-gilbeys-350', name: "Gilbey's Gin (350ml)", category: 'Spirits & Tots', priceKES: 1150, stock: 22, unit: 'bottle', active: true },
  { id: 'item-jameson-750', name: 'Jameson Whiskey (750ml)', category: 'Spirits & Tots', priceKES: 4200, stock: 14, unit: 'bottle', active: true },
  { id: 'item-jameson-tot', name: 'Jameson Tot (30ml)', category: 'Spirits & Tots', priceKES: 300, stock: 90, unit: 'tot', active: true },
  { id: 'item-jw-red', name: 'Johnnie Walker Red (750ml)', category: 'Spirits & Tots', priceKES: 3200, stock: 15, unit: 'bottle', active: true },
  { id: 'item-captain-morgan', name: 'Captain Morgan Spiced (750ml)', category: 'Spirits & Tots', priceKES: 2800, stock: 16, unit: 'bottle', active: true },
  { id: 'item-kibao-250', name: 'Kibao Vodka (250ml)', category: 'Spirits & Tots', priceKES: 380, stock: 34, unit: 'bottle', active: true },

  // Wines & Ciders
  { id: 'item-four-cousins', name: 'Four Cousins Sweet Red (750ml)', category: 'Wines & Ciders', priceKES: 1800, stock: 20, unit: 'bottle', active: true },
  { id: 'item-robertson', name: 'Robertson Winery White (750ml)', category: 'Wines & Ciders', priceKES: 1700, stock: 18, unit: 'bottle', active: true },
  { id: 'item-savanna', name: 'Savanna Dry Cider (330ml)', category: 'Wines & Ciders', priceKES: 380, stock: 54, unit: 'bottle', active: true },
  { id: 'item-kingfisher', name: 'Kingfisher Cider (500ml)', category: 'Wines & Ciders', priceKES: 320, stock: 40, unit: 'bottle', active: true },

  // Soft Drinks & Mixers
  { id: 'item-soda', name: 'Soda Assorted (300ml)', category: 'Soft Drinks & Mixers', priceKES: 100, stock: 120, unit: 'bottle', active: true },
  { id: 'item-water', name: 'Keringet Water (500ml)', category: 'Soft Drinks & Mixers', priceKES: 100, stock: 110, unit: 'bottle', active: true },
  { id: 'item-redbull', name: 'Red Bull Energy (250ml)', category: 'Soft Drinks & Mixers', priceKES: 350, stock: 48, unit: 'can', active: true },
  { id: 'item-delmonte', name: 'Del Monte Juice (1L)', category: 'Soft Drinks & Mixers', priceKES: 400, stock: 30, unit: 'pack', active: true },
  { id: 'item-dawa', name: 'Fresh Dawa (Honey & Ginger)', category: 'Soft Drinks & Mixers', priceKES: 250, stock: 50, unit: 'glass', active: true },

  // Nyama Choma & Bites
  { id: 'item-mbuzi-half', name: 'Mbuzi Choma (1/2 Kg)', category: 'Nyama Choma & Bites', priceKES: 850, stock: 25, unit: 'portion', active: true },
  { id: 'item-mbuzi-full', name: 'Mbuzi Choma (1 Kg)', category: 'Nyama Choma & Bites', priceKES: 1600, stock: 18, unit: 'portion', active: true },
  { id: 'item-beef-ugali', name: 'Wet Fry Beef & Ugali', category: 'Nyama Choma & Bites', priceKES: 550, stock: 30, unit: 'plate', active: true },
  { id: 'item-kuku-half', name: 'Kuku Kienyeji (1/2)', category: 'Nyama Choma & Bites', priceKES: 900, stock: 15, unit: 'portion', active: true },
  { id: 'item-chips-masala', name: 'Chips Masala', category: 'Nyama Choma & Bites', priceKES: 350, stock: 45, unit: 'plate', active: true },
  { id: 'item-smokies', name: 'Smokies & Kachumbari (2 pcs)', category: 'Nyama Choma & Bites', priceKES: 150, stock: 60, unit: 'serving', active: true },
  { id: 'item-mutura', name: 'Mutura Platter', category: 'Nyama Choma & Bites', priceKES: 300, stock: 35, unit: 'platter', active: true },
];

export function createSeedTransactions(): Transaction[] {
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000).toISOString();
  const daysAgo = (d: number, hour: number) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - d);
    dt.setHours(hour, 15, 0, 0);
    return dt.toISOString();
  };

  return [
    {
      id: 'tx-seed-1',
      receiptNo: 'SNB-1001',
      tableName: 'Table 2',
      items: [
        { menuItemId: 'item-tusker-500', name: 'Tusker Lager (500ml)', category: 'Local Beers', unitPriceKES: 300, quantity: 4, lineTotalKES: 1200 },
        { menuItemId: 'item-mbuzi-half', name: 'Mbuzi Choma (1/2 Kg)', category: 'Nyama Choma & Bites', unitPriceKES: 850, quantity: 1, lineTotalKES: 850 },
      ],
      subtotalKES: 2050,
      taxKES: 0,
      totalKES: 2050,
      paymentMethod: 'mpesa',
      mpesaCode: 'TL48KM92PQ',
      mpesaPhone: '0722891042',
      waiterId: 'staff-waiter-1',
      waiterName: 'Brian Kamau',
      waiterRole: 'waiter',
      createdAt: hoursAgo(3.5),
      status: 'completed',
      syncedToSheet: false,
      recordedInMode: 'offline',
    },
    {
      id: 'tx-seed-2',
      receiptNo: 'SNB-1002',
      tableName: 'Counter',
      items: [
        { menuItemId: 'item-kc-250', name: 'Kenya Cane (250ml)', category: 'Spirits & Tots', unitPriceKES: 500, quantity: 1, lineTotalKES: 500 },
        { menuItemId: 'item-soda', name: 'Soda Assorted (300ml)', category: 'Soft Drinks & Mixers', unitPriceKES: 100, quantity: 2, lineTotalKES: 200 },
      ],
      subtotalKES: 700,
      taxKES: 0,
      totalKES: 700,
      paymentMethod: 'cash',
      cashTenderedKES: 1000,
      cashChangeKES: 300,
      waiterId: 'staff-waiter-2',
      waiterName: 'Amina Hassan',
      waiterRole: 'waiter',
      createdAt: hoursAgo(2.2),
      status: 'completed',
      syncedToSheet: false,
      recordedInMode: 'offline',
    },
    {
      id: 'tx-seed-3',
      receiptNo: 'SNB-1003',
      tableName: 'VIP Lounge',
      items: [
        { menuItemId: 'item-jameson-750', name: 'Jameson Whiskey (750ml)', category: 'Spirits & Tots', unitPriceKES: 4200, quantity: 1, lineTotalKES: 4200 },
        { menuItemId: 'item-redbull', name: 'Red Bull Energy (250ml)', category: 'Soft Drinks & Mixers', unitPriceKES: 350, quantity: 2, lineTotalKES: 700 },
        { menuItemId: 'item-mbuzi-full', name: 'Mbuzi Choma (1 Kg)', category: 'Nyama Choma & Bites', unitPriceKES: 1600, quantity: 1, lineTotalKES: 1600 },
      ],
      subtotalKES: 6500,
      taxKES: 0,
      totalKES: 6500,
      paymentMethod: 'mpesa',
      mpesaCode: 'TL49RT71VX',
      mpesaPhone: '0711340928',
      waiterId: 'staff-waiter-2',
      waiterName: 'Amina Hassan',
      waiterRole: 'waiter',
      createdAt: hoursAgo(1.1),
      status: 'completed',
      syncedToSheet: false,
      recordedInMode: 'offline',
    },
    {
      id: 'tx-seed-4',
      receiptNo: 'SNB-1004',
      tableName: 'Terrace 1',
      items: [
        { menuItemId: 'item-whitecap', name: 'White Cap Lager (500ml)', category: 'Local Beers', unitPriceKES: 300, quantity: 3, lineTotalKES: 900 },
        { menuItemId: 'item-savanna', name: 'Savanna Dry Cider (330ml)', category: 'Wines & Ciders', unitPriceKES: 380, quantity: 2, lineTotalKES: 760 },
        { menuItemId: 'item-chips-masala', name: 'Chips Masala', category: 'Nyama Choma & Bites', unitPriceKES: 350, quantity: 1, lineTotalKES: 350 },
      ],
      subtotalKES: 2010,
      taxKES: 0,
      totalKES: 2010,
      paymentMethod: 'cash',
      cashTenderedKES: 2500,
      cashChangeKES: 490,
      waiterId: 'staff-sup-1',
      waiterName: 'Grace Wanjiku',
      waiterRole: 'supervisor',
      createdAt: daysAgo(1, 20),
      status: 'completed',
      syncedToSheet: false,
      recordedInMode: 'offline',
    },
    {
      id: 'tx-seed-5',
      receiptNo: 'SNB-1005',
      tableName: 'Table 5',
      items: [
        { menuItemId: 'item-gilbeys-750', name: "Gilbey's Gin (750ml)", category: 'Spirits & Tots', unitPriceKES: 2200, quantity: 1, lineTotalKES: 2200 },
        { menuItemId: 'item-four-cousins', name: 'Four Cousins Sweet Red (750ml)', category: 'Wines & Ciders', unitPriceKES: 1800, quantity: 1, lineTotalKES: 1800 },
        { menuItemId: 'item-mutura', name: 'Mutura Platter', category: 'Nyama Choma & Bites', unitPriceKES: 300, quantity: 2, lineTotalKES: 600 },
      ],
      subtotalKES: 4600,
      taxKES: 0,
      totalKES: 4600,
      paymentMethod: 'mpesa',
      mpesaCode: 'TK92WQ44BN',
      mpesaPhone: '0705219833',
      waiterId: 'staff-waiter-1',
      waiterName: 'Brian Kamau',
      waiterRole: 'waiter',
      createdAt: daysAgo(2, 21),
      status: 'completed',
      syncedToSheet: false,
      recordedInMode: 'offline',
    },
    {
      id: 'tx-seed-6',
      receiptNo: 'SNB-1006',
      tableName: 'Table 3',
      items: [
        { menuItemId: 'item-guinness', name: 'Guinness Kubwa (500ml)', category: 'Local Beers', unitPriceKES: 350, quantity: 4, lineTotalKES: 1400 },
        { menuItemId: 'item-kuku-half', name: 'Kuku Kienyeji (1/2)', category: 'Nyama Choma & Bites', unitPriceKES: 900, quantity: 1, lineTotalKES: 900 },
      ],
      subtotalKES: 2300,
      taxKES: 0,
      totalKES: 2300,
      paymentMethod: 'cash',
      cashTenderedKES: 2500,
      cashChangeKES: 200,
      waiterId: 'staff-waiter-1',
      waiterName: 'Brian Kamau',
      waiterRole: 'waiter',
      createdAt: daysAgo(3, 19),
      status: 'completed',
      syncedToSheet: false,
      recordedInMode: 'offline',
    },
  ];
}
