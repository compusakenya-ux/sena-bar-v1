import {
  DEFAULT_FACILITY_CONFIG,
  DEFAULT_MENU_ITEMS,
  DEFAULT_STAFF,
  createSeedTransactions,
} from '../data/seedData';
import type {
  AppMode,
  FacilityConfig,
  MenuItem,
  OpenTab,
  StaffMember,
  Transaction,
} from '../types/pos';

const KEYS = {
  facility: 'sena_bar_pos_facility_v1',
  staff: 'sena_bar_pos_staff_v1',
  menu: 'sena_bar_pos_menu_v1',
  transactions: 'sena_bar_pos_transactions_v1',
  openTabs: 'sena_bar_pos_open_tabs_v1',
  mode: 'sena_bar_pos_mode_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota failures gracefully
  }
}

export function loadFacilityConfig(): FacilityConfig {
  return { ...DEFAULT_FACILITY_CONFIG, ...readJson<Partial<FacilityConfig>>(KEYS.facility, {}) };
}

export function saveFacilityConfig(config: FacilityConfig): void {
  writeJson(KEYS.facility, config);
}

export function loadStaff(): StaffMember[] {
  const stored = readJson<StaffMember[] | null>(KEYS.staff, null);
  return stored && stored.length > 0 ? stored : DEFAULT_STAFF;
}

export function saveStaff(staff: StaffMember[]): void {
  writeJson(KEYS.staff, staff);
}

export function loadMenuItems(): MenuItem[] {
  const stored = readJson<MenuItem[] | null>(KEYS.menu, null);
  return stored && stored.length > 0 ? stored : DEFAULT_MENU_ITEMS;
}

export function saveMenuItems(items: MenuItem[]): void {
  writeJson(KEYS.menu, items);
}

export function loadTransactions(): Transaction[] {
  const stored = readJson<Transaction[] | null>(KEYS.transactions, null);
  return stored !== null ? stored : createSeedTransactions();
}

export function saveTransactions(transactions: Transaction[]): void {
  writeJson(KEYS.transactions, transactions);
}

export function loadOpenTabs(): OpenTab[] {
  return readJson<OpenTab[]>(KEYS.openTabs, []);
}

export function saveOpenTabs(tabs: OpenTab[]): void {
  writeJson(KEYS.openTabs, tabs);
}

export function loadAppMode(): AppMode {
  const raw = window.localStorage.getItem(KEYS.mode);
  return raw === 'online' ? 'online' : 'offline';
}

export function saveAppMode(mode: AppMode): void {
  try {
    window.localStorage.setItem(KEYS.mode, mode);
  } catch {
    // ignore
  }
}
