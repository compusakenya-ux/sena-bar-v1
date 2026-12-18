import React, { useMemo, useState } from 'react';
import { Ban, Receipt, Search, X } from 'lucide-react';
import type { PaymentMethod, StaffMember, Transaction } from '../types/pos';
import { formatKES, getRolePermissions } from '../utils/posLogic';

interface OrdersLedgerViewProps {
  transactions: Transaction[];
  currentUser: StaffMember;
  onViewReceipt: (tx: Transaction) => void;
  onVoidTransaction: (txId: string, reason: string) => void;
}

export const OrdersLedgerView: React.FC<OrdersLedgerViewProps> = ({
  transactions,
  currentUser,
  onViewReceipt,
  onVoidTransaction,
}) => {
  const perms = getRolePermissions(currentUser.role);
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [voidTarget, setVoidTarget] = useState<Transaction | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidError, setVoidError] = useState<string | null>(null);

  const visibleTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (!perms.canViewAllOrders && tx.waiterId !== currentUser.id) return false;
        if (paymentFilter !== 'all' && tx.paymentMethod !== paymentFilter) return false;
        if (q) {
          const hay = `${tx.receiptNo} ${tx.tableName} ${tx.waiterName} ${tx.mpesaCode ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [transactions, perms.canViewAllOrders, currentUser.id, paymentFilter, search]);

  const handleConfirmVoid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    if (voidReason.trim().length < 3) {
      setVoidError('Enter a clear reason for voiding this order (minimum 3 characters).');
      return;
    }
    onVoidTransaction(voidTarget.id, voidReason.trim());
    setVoidTarget(null);
    setVoidReason('');
    setVoidError(null);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E6E2DC] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#181614]">
            {perms.canViewAllOrders ? 'All Bar Orders & Audit Ledger' : 'My Shift Orders'}
          </h2>
          <p className="text-xs text-[#66605A]">
            {visibleTransactions.length} transactions · All amounts in KES · Tax: KES 0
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
              aria-label="Search orders by receipt, table, or M-Pesa code"
              placeholder="Receipt, table, M-Pesa ref..."
              className="pl-9 pr-3 py-2 text-xs bg-[#FAF9F7] border border-[#E6E2DC] rounded-lg focus:outline-none focus:bg-white focus:border-orange-600 w-56"
            />
          </div>

          <div className="inline-flex p-1 bg-[#F3F0EB] rounded-lg" role="group" aria-label="Filter by payment method">
            {(['all', 'mpesa', 'cash'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentFilter(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  paymentFilter === m
                    ? 'bg-white text-[#181614] shadow-xs'
                    : 'text-[#66605A] hover:text-[#181614]'
                }`}
              >
                {m === 'all' ? 'All' : m === 'mpesa' ? 'M-Pesa' : 'Cash'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden">
        {visibleTransactions.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#66605A]">
            No orders match the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ECE8E1] bg-[#FAF9F7] text-xs font-semibold text-[#57534E]">
                  <th className="py-3 px-4">Receipt</th>
                  <th className="py-3 px-4">Time & Table</th>
                  <th className="py-3 px-4">Staff</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Total (KES)</th>
                  <th className="py-3 px-4">Status / Sync</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE7] text-xs">
                {visibleTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF9F7]/70">
                    <td className="py-3 px-4 font-mono font-semibold text-[#181614] whitespace-nowrap">
                      {tx.receiptNo}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-medium text-[#181614]">{tx.tableName}</div>
                      <div className="font-mono text-[11px] text-[#78716C] tabular-nums">
                        {new Date(tx.createdAt).toLocaleString('en-KE', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#3B3632]">{tx.waiterName}</td>
                    <td className="py-3 px-4 max-w-[240px]">
                      <div className="truncate text-[#3B3632]">
                        {tx.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-medium text-[#181614]">
                        {tx.paymentMethod === 'mpesa' ? 'M-Pesa' : 'Cash'}
                      </div>
                      <div className="font-mono text-[11px] text-[#78716C] tabular-nums">
                        {tx.paymentMethod === 'mpesa'
                          ? tx.mpesaCode
                          : `Chg ${formatKES(tx.cashChangeKES ?? 0)}`}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-[#181614]">
                      {formatKES(tx.totalKES)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div
                        className={`font-medium ${
                          tx.status === 'voided' ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {tx.status === 'voided' ? 'Voided' : 'Completed'}
                        <span className="mx-1.5 text-[#C7C1B9]" aria-hidden="true">·</span>
                        <span className="text-[#66605A] font-normal">
                          {tx.syncedToSheet ? 'Synced' : 'Local Queue'}
                        </span>
                      </div>
                      {tx.voidReason && (
                        <div className="text-[11px] text-red-700/80 truncate max-w-[180px]">
                          {tx.voidReason}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(tx)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#3B3632] border border-[#E6E2DC] rounded-md hover:bg-[#F3F0EB]"
                        >
                          <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                          Receipt
                        </button>
                        {perms.canVoidTransactions && tx.status === 'completed' && (
                          <button
                            type="button"
                            onClick={() => {
                              setVoidTarget(tx);
                              setVoidReason('');
                              setVoidError(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-md hover:bg-red-50"
                          >
                            <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                            Void
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Void Confirmation Modal */}
      {voidTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="void-modal-title"
        >
          <div className="bg-white border border-[#E6E2DC] rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#ECE8E1] flex items-center justify-between">
              <h3 id="void-modal-title" className="font-display text-base font-bold text-[#181614]">
                Void Order {voidTarget.receiptNo}
              </h3>
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                aria-label="Close void modal"
                className="p-1 text-[#66605A] hover:text-[#181614]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleConfirmVoid} className="p-5 space-y-4">
              <p className="text-xs text-[#57534E]">
                Voiding <span className="font-mono font-semibold">{voidTarget.receiptNo}</span> (
                <span className="font-mono font-semibold">{formatKES(voidTarget.totalKES)}</span>) excludes
                it from net revenue and restores item stock counts.
              </p>
              <div>
                <label htmlFor="void-reason-input" className="block text-xs font-medium text-[#3B3632] mb-1.5">
                  Audit Reason (Required)
                </label>
                <input
                  id="void-reason-input"
                  type="text"
                  required
                  value={voidReason}
                  onChange={(e) => {
                    setVoidReason(e.target.value);
                    setVoidError(null);
                  }}
                  placeholder="e.g. Wrong table billed / duplicate entry"
                  className="w-full px-3 py-2 text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-red-600"
                />
                {voidError && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {voidError}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVoidTarget(null)}
                  className="px-3.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#181614]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-red-700 hover:bg-red-800 text-white rounded-lg"
                >
                  Confirm Void
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
