import React, { useMemo, useState } from 'react';
import { PackagePlus, Plus, Search, Trash2 } from 'lucide-react';
import { MENU_CATEGORIES } from '../data/seedData';
import type { MenuCategory, MenuItem, StaffMember } from '../types/pos';
import { formatKES, getRolePermissions } from '../utils/posLogic';

interface InventoryViewProps {
  menuItems: MenuItem[];
  currentUser: StaffMember;
  onAddMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  onUpdateMenuItem: (id: string, patch: Partial<MenuItem>) => void;
  onDeleteMenuItem: (id: string) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  menuItems,
  currentUser,
  onAddMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
}) => {
  const perms = getRolePermissions(currentUser.role);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | MenuCategory>('All');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<MenuCategory>('Local Beers');
  const [newPrice, setNewPrice] = useState('300');
  const [newStock, setNewStock] = useState('24');
  const [newUnit, setNewUnit] = useState('bottle');
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((m) => {
      if (categoryFilter !== 'All' && m.category !== categoryFilter) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, categoryFilter, search]);

  const lowStockCount = useMemo(
    () => menuItems.filter((m) => m.active && m.stock <= 12).length,
    [menuItems]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number.parseInt(newPrice, 10);
    const stock = Number.parseInt(newStock, 10);
    if (!newName.trim()) {
      setFormError('Item name is required.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError('Enter a valid price in KES.');
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      setFormError('Stock count must be 0 or higher.');
      return;
    }
    onAddMenuItem({
      name: newName.trim(),
      category: newCategory,
      priceKES: price,
      stock,
      unit: newUnit.trim() || 'unit',
      active: true,
    });
    setNewName('');
    setNewPrice('300');
    setNewStock('24');
    setFormError(null);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E6E2DC] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#181614]">
            Bar Menu & Stock Inventory
          </h2>
          <p className="text-xs text-[#66605A]">
            {menuItems.length} catalog items · {lowStockCount} low-stock alerts (≤ 12 units) · Prices in KES (Zero Tax)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search inventory items"
              placeholder="Search drinks or bites..."
              className="pl-9 pr-3 py-2 text-xs bg-[#FAF9F7] border border-[#E6E2DC] rounded-lg focus:outline-none focus:bg-white focus:border-orange-600 w-52"
            />
          </div>

          <select
            aria-label="Filter inventory category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'All' | MenuCategory)}
            className="px-3 py-2 text-xs bg-[#FAF9F7] border border-[#E6E2DC] rounded-lg focus:outline-none focus:border-orange-600"
          >
            <option value="All">All Categories</option>
            {MENU_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {perms.canEditMenuAndPrices && (
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white rounded-lg whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Menu Item
            </button>
          )}
        </div>
      </div>

      {showAddForm && perms.canEditMenuAndPrices && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-[#E6E2DC] rounded-xl p-5 space-y-4"
        >
          <h3 className="font-display text-sm font-bold text-[#181614]">Add New Bar Item</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2">
              <label htmlFor="new-item-name" className="block text-xs font-medium text-[#3B3632] mb-1">
                Item Name
              </label>
              <input
                id="new-item-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Chrome Gin (250ml)"
                className="w-full px-3 py-2 text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
              />
            </div>
            <div>
              <label htmlFor="new-item-cat" className="block text-xs font-medium text-[#3B3632] mb-1">
                Category
              </label>
              <select
                id="new-item-cat"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as MenuCategory)}
                className="w-full px-3 py-2 text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
              >
                {MENU_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="new-item-price" className="block text-xs font-medium text-[#3B3632] mb-1">
                Price (KES)
              </label>
              <input
                id="new-item-price"
                type="number"
                min={10}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
              />
            </div>
            <div>
              <label htmlFor="new-item-stock" className="block text-xs font-medium text-[#3B3632] mb-1">
                Opening Stock ({newUnit})
              </label>
              <div className="flex gap-1.5">
                <input
                  id="new-item-stock"
                  type="number"
                  min={0}
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="w-20 px-2.5 py-2 text-sm font-mono border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
                />
                <input
                  type="text"
                  aria-label="Stock unit"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  placeholder="bottle"
                  className="flex-1 min-w-0 px-2.5 py-2 text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
                />
              </div>
            </div>
          </div>
          {formError && <p role="alert" className="text-xs text-red-700">{formError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 text-xs font-medium text-[#57534E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white rounded-lg"
            >
              Save Item
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ECE8E1] bg-[#FAF9F7] text-xs font-semibold text-[#57534E]">
                <th className="py-3 px-4">Item Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Price (KES)</th>
                <th className="py-3 px-4 text-right">Stock</th>
                <th className="py-3 px-4">Restock</th>
                {perms.canEditMenuAndPrices && <th className="py-3 px-4 text-right">Admin</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EDE7] text-xs">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAF9F7]/70">
                  <td className="py-3 px-4 font-medium text-[#181614]">{item.name}</td>
                  <td className="py-3 px-4 text-[#66605A]">{item.category}</td>
                  <td className="py-3 px-4 text-right">
                    {perms.canEditMenuAndPrices ? (
                      <input
                        type="number"
                        min={10}
                        aria-label={`Price in KES for ${item.name}`}
                        value={item.priceKES}
                        onChange={(e) => {
                          const val = Number.parseInt(e.target.value, 10);
                          if (Number.isFinite(val) && val > 0) {
                            onUpdateMenuItem(item.id, { priceKES: val });
                          }
                        }}
                        className="w-24 text-right px-2 py-1 font-mono tabular-nums border border-[#E6E2DC] rounded-md bg-white focus:outline-none focus:border-orange-600"
                      />
                    ) : (
                      <span className="font-mono font-semibold tabular-nums text-[#181614]">
                        {formatKES(item.priceKES)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    <span className={item.stock <= 12 ? 'text-amber-700 font-bold' : 'text-[#181614]'}>
                      {item.stock} {item.unit}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateMenuItem(item.id, { stock: item.stock + 12 })}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-medium border border-[#E6E2DC] rounded hover:bg-[#F3F0EB] text-[#292524]"
                      >
                        <PackagePlus className="w-3 h-3" aria-hidden="true" />
                        +12
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateMenuItem(item.id, { stock: item.stock + 24 })}
                        className="px-2 py-1 text-[11px] font-mono font-medium border border-[#E6E2DC] rounded hover:bg-[#F3F0EB] text-[#292524]"
                      >
                        +24
                      </button>
                    </div>
                  </td>
                  {perms.canEditMenuAndPrices && (
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onDeleteMenuItem(item.id)}
                        aria-label={`Delete ${item.name}`}
                        className="p-1.5 text-[#78716C] hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
