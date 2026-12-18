import React from 'react';
import { Printer, X } from 'lucide-react';
import type { FacilityConfig, Transaction } from '../types/pos';
import { formatKES } from '../utils/posLogic';

interface ReceiptModalProps {
  transaction: Transaction | null;
  facility: FacilityConfig;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  transaction,
  facility,
  onClose,
}) => {
  if (!transaction) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="bg-white border border-[#E6E2DC] rounded-xl w-full max-w-md overflow-hidden">
        <div className="no-print px-5 py-3.5 border-b border-[#ECE8E1] flex items-center justify-between">
          <h2 id="receipt-modal-title" className="font-display text-base font-bold text-[#181614]">
            Bar Receipt · {transaction.receiptNo}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="p-1.5 text-[#66605A] hover:text-[#181614]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 font-mono text-xs text-[#181614] space-y-4">
          <div className="text-center border-b border-dashed border-[#CFC9C0] pb-4">
            <p className="font-display text-base font-bold">{facility.name}</p>
            <p className="mt-0.5 text-[#57534E]">{facility.address}</p>
            <p className="text-[#57534E]">Tel: {facility.telephone}</p>
          </div>

          <div className="space-y-1 border-b border-dashed border-[#CFC9C0] pb-3 text-[11px]">
            <div className="flex justify-between">
              <span className="text-[#66605A]">Receipt No:</span>
              <span className="font-semibold">{transaction.receiptNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#66605A]">Date / Time:</span>
              <span>{new Date(transaction.createdAt).toLocaleString('en-KE')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#66605A]">Table / Station:</span>
              <span>{transaction.tableName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#66605A]">Served By:</span>
              <span>{transaction.waiterName}</span>
            </div>
          </div>

          <div className="space-y-2 border-b border-dashed border-[#CFC9C0] pb-3">
            {transaction.items.map((item) => (
              <div key={item.menuItemId} className="flex justify-between gap-2">
                <span className="truncate">
                  {item.quantity}x {item.name}
                </span>
                <span className="tabular-nums shrink-0">{formatKES(item.lineTotalKES)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-b border-dashed border-[#CFC9C0] pb-3">
            <div className="flex justify-between text-[#57534E]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatKES(transaction.subtotalKES)}</span>
            </div>
            <div className="flex justify-between text-[#57534E]">
              <span>Tax (No Taxes Billed)</span>
              <span className="tabular-nums">KES 0</span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-1">
              <span>TOTAL (KES)</span>
              <span className="tabular-nums">{formatKES(transaction.totalKES)}</span>
            </div>
          </div>

          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-[#66605A]">Payment Method:</span>
              <span className="font-semibold">
                {transaction.paymentMethod === 'mpesa' ? 'M-Pesa' : 'Cash (KES)'}
              </span>
            </div>
            {transaction.paymentMethod === 'mpesa' ? (
              <>
                <div className="flex justify-between">
                  <span className="text-[#66605A]">M-Pesa Ref:</span>
                  <span className="font-semibold">{transaction.mpesaCode}</span>
                </div>
                {transaction.mpesaPhone && (
                  <div className="flex justify-between">
                    <span className="text-[#66605A]">Customer Phone:</span>
                    <span>{transaction.mpesaPhone}</span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-[#66605A]">Cash Tendered:</span>
                  <span className="tabular-nums">{formatKES(transaction.cashTenderedKES ?? 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#66605A]">Change Given:</span>
                  <span className="tabular-nums">{formatKES(transaction.cashChangeKES ?? 0)}</span>
                </div>
              </>
            )}
          </div>

          <div className="pt-3 border-t border-dashed border-[#CFC9C0] text-center text-[11px] text-[#66605A]">
            <p>Asante! Thank you for drinking responsibly.</p>
            <p className="mt-1 font-medium text-[#3B3632]">Made by Poughkeepsie Limited</p>
          </div>
        </div>

        <div className="no-print px-5 py-3.5 border-t border-[#ECE8E1] bg-[#FAF9F7] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-white border border-[#D9D4CC] rounded-lg hover:bg-[#F3F0EB] text-[#181614]"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white rounded-lg"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
