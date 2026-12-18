import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  CreditCard,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { BAR_TABLES, MENU_CATEGORIES } from '../data/seedData';
import type {
  MenuCategory,
  MenuItem,
  OpenTab,
  OrderLineItem,
  StaffMember,
} from '../types/pos';
import { calculateCartTotals, formatKES } from '../utils/posLogic';

interface PosTerminalProps {
  menuItems: MenuItem[];
  openTabs: OpenTab[];
  currentUser: StaffMember;
  activeTable: string;
  activeTabId: string | null;
  cart: OrderLineItem[];
  onTableChange: (table: string) => void;
  onAddItem: (item: MenuItem) => void;
  onUpdateQty: (menuItemId: string, delta: number) => void;
  onClearCart: () => void;
  onHoldTab: () => void;
  onLoadTab: (tab: OpenTab) => void;
  onDeleteTab: (tabId: string) => void;
  onOpenCheckout: () => void;
}

export const PosTerminal: React.FC<PosTerminalProps> = ({
  menuItems,
  openTabs,
  currentUser,
  activeTable,
  activeTabId,
  cart,
  onTableChange,
  onAddItem,
  onUpdateQty,
  onClearCart,
  onHoldTab,
  onLoadTab,
  onDeleteTab,
  onOpenCheckout,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (!item.active) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const totals = useMemo(() => calculateCartTotals(cart), [cart]);

  const visibleTabs = useMemo(() => {
    if (currentUser.role === 'waiter') {
      return openTabs.filter((t) => t.waiterId === currentUser.id);
    }
    return openTabs;
  }, [openTabs, currentUser]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Bar Menu Catalog */}
      <section className="xl:col-span-8 space-y-5">
        {/* Search & Category Controls */}
        <div className="bg-white border border-[#E6E2DC] rounded-xl p-4 space-y-3.5">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search bar menu"
                placeholder="Search drinks, spirits, nyama choma..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FAF9F7] border border-[#E6E2DC] rounded-lg focus:outline-none focus:bg-white focus:border-orange-600"
              />
            </div>
            <div className="text-xs text-[#66605A] whitespace-nowrap shrink-0">
              {filteredMenu.length} items · All prices in KES · Tax-free
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" role="tablist" aria-label="Menu categories">
            {(['All', ...MENU_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#181614] text-white'
                      : 'bg-[#F3F0EB] text-[#4A4540] hover:bg-[#E8E3DC]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Open Tabs Quick Bar */}
        {visibleTabs.length > 0 && (
          <div className="bg-white border border-[#E6E2DC] rounded-xl p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-semibold text-[#57534E]">
                Open Bar Tabs ({visibleTabs.length})
              </h2>
              <span className="text-xs text-[#78716C]">Click a tab to resume or settle</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {visibleTabs.map((tab) => {
                const tabTotals = calculateCartTotals(tab.items);
                const isLoaded = activeTabId === tab.id;
                return (
                  <div
                    key={tab.id}
                    className={`inline-flex items-center rounded-lg border text-xs ${
                      isLoaded
                        ? 'border-orange-600 bg-orange-50 text-orange-950'
                        : 'border-[#E6E2DC] bg-[#FAF9F7] text-[#292524]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onLoadTab(tab)}
                      className="px-3 py-2 text-left hover:opacity-80 whitespace-nowrap"
                    >
                      <span className="font-semibold">{tab.tableName}</span>
                      <span className="mx-1.5 text-[#A8A29E]" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatKES(tabTotals.totalKES)}</span>
                      <span className="mx-1.5 text-[#A8A29E]" aria-hidden="true">·</span>
                      <span className="text-[#66605A]">{tab.waiterName.split(' ')[0]}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTab(tab.id)}
                      aria-label={`Remove open tab for ${tab.tableName}`}
                      className="pr-2.5 pl-1 py-2 text-[#78716C] hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Menu Items Grid */}
        {filteredMenu.length === 0 ? (
          <div className="bg-white border border-[#E6E2DC] rounded-xl p-12 text-center">
            <p className="text-sm font-medium text-[#3B3632]">No menu items match your search.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-3 px-4 py-2 text-xs font-medium text-orange-700 hover:underline"
            >
              Reset menu filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredMenu.map((item) => {
              const inCart = cart.find((c) => c.menuItemId === item.id);
              const remainingStock = item.stock - (inCart?.quantity ?? 0);
              const outOfStock = remainingStock <= 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={outOfStock}
                  onClick={() => onAddItem(item)}
                  className={`group text-left p-4 rounded-xl border transition-all flex flex-col justify-between min-h-[112px] ${
                    outOfStock
                      ? 'border-[#ECE8E1] bg-[#FAF9F7] opacity-55 cursor-not-allowed'
                      : inCart
                        ? 'border-orange-600 bg-orange-50/40 hover:bg-orange-50/70'
                        : 'border-[#E6E2DC] bg-white hover:border-[#C6BEB4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#181614] leading-snug">
                        {item.name}
                      </p>
                      <p className="mt-1 text-xs text-[#78716C]">
                        {item.category} · {remainingStock} {item.unit} left
                      </p>
                    </div>
                    {inCart && (
                      <span className="font-mono text-xs font-bold text-orange-700 tabular-nums shrink-0">
                        x{inCart.quantity}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between pt-2.5 border-t border-[#F0ECE6]">
                    <span className="font-mono text-sm font-bold text-[#181614] tabular-nums">
                      {formatKES(item.priceKES)}
                    </span>
                    <span className="text-xs font-medium text-orange-700 group-hover:translate-x-0.5 transition-transform">
                      {outOfStock ? 'Out of stock' : '+ Add'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Right: Current Order Ticket */}
      <aside className="xl:col-span-4 bg-white border border-[#E6E2DC] rounded-xl flex flex-col sticky top-6">
        <div className="p-4 border-b border-[#ECE8E1] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#181614]">
              Current Order
            </h2>
            <p className="text-xs text-[#78716C]">
              Waiter: {currentUser.name}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="table-select" className="sr-only">
              Select table or counter
            </label>
            <select
              id="table-select"
              value={activeTable}
              onChange={(e) => onTableChange(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium bg-[#FAF9F7] border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
            >
              {BAR_TABLES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cart Line Items */}
        <div className="p-4 max-h-[380px] overflow-y-auto divide-y divide-[#F1EDE7]">
          {cart.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag className="w-8 h-8 text-[#C7C1B9] mx-auto" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-[#57534E]">No items on this ticket</p>
              <p className="mt-1 text-xs text-[#78716C]">
                Select drinks or bar bites from the menu to start an order.
              </p>
            </div>
          ) : (
            cart.map((line) => (
              <div key={line.menuItemId} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#181614] truncate">{line.name}</p>
                  <p className="text-xs font-mono tabular-nums text-[#78716C]">
                    {formatKES(line.unitPriceKES)} each
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="inline-flex items-center border border-[#E6E2DC] rounded-lg bg-[#FAF9F7]">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.menuItemId, -1)}
                      aria-label={`Decrease quantity of ${line.name}`}
                      className="p-1.5 text-[#57534E] hover:text-[#181614]"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-7 text-center text-xs font-mono font-semibold tabular-nums">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.menuItemId, 1)}
                      aria-label={`Increase quantity of ${line.name}`}
                      className="p-1.5 text-[#57534E] hover:text-[#181614]"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="w-20 text-right font-mono text-xs font-semibold tabular-nums text-[#181614]">
                    {formatKES(line.lineTotalKES)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Totals & Checkout Actions */}
        <div className="p-4 border-t border-[#ECE8E1] bg-[#FAF9F7] rounded-b-xl space-y-3">
          <div className="space-y-1.5 text-sm">
            <div className="flex items-center justify-between text-[#57534E]">
              <span>Subtotal ({totals.itemCount} items)</span>
              <span className="font-mono tabular-nums">{formatKES(totals.subtotalKES)}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#78716C]">
              <span>Tax (No Tax Billed)</span>
              <span className="font-mono tabular-nums">KES 0</span>
            </div>
            <div className="pt-2 border-t border-[#E6E2DC] flex items-center justify-between text-base font-bold text-[#181614]">
              <span>Total Due</span>
              <span className="font-mono tabular-nums text-lg">{formatKES(totals.totalKES)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={onHoldTab}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border border-[#D9D4CC] bg-white text-[#292524] hover:bg-[#F3F0EB] disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
              {activeTabId ? 'Update Tab' : 'Hold Tab'}
            </button>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={onClearCart}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border border-[#D9D4CC] bg-white text-[#78716C] hover:text-red-700 hover:border-red-200 disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Clear Ticket
            </button>
          </div>

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={onOpenCheckout}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <CreditCard className="w-4 h-4" aria-hidden="true" />
            Settle Payment (M-Pesa / Cash)
          </button>
        </div>
      </aside>
    </div>
  );
};
