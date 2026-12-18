import React, { useState } from 'react';
import { Banknote, CheckCircle2, Smartphone, X } from 'lucide-react';
import type { FacilityConfig, PaymentMethod } from '../types/pos';
import {
  formatKES,
  validateCashPayment,
  validateMpesaPayment,
} from '../utils/posLogic';

interface CheckoutModalProps {
  open: boolean;
  tableName: string;
  totalKES: number;
  facility: FacilityConfig;
  onClose: () => void;
  onConfirmPayment: (details: {
    paymentMethod: PaymentMethod;
    mpesaCode?: string;
    mpesaPhone?: string;
    cashTenderedKES?: number;
    cashChangeKES?: number;
  }) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  tableName,
  totalKES,
  facility,
  onClose,
  onConfirmPayment,
}) => {
  const [method, setMethod] = useState<PaymentMethod>('mpesa');
  const [mpesaCode, setMpesaCode] = useState('');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [cashTenderedStr, setCashTenderedStr] = useState(String(totalKES));
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const cashTendered = Number.parseFloat(cashTenderedStr) || 0;
  const cashValidation = validateCashPayment(totalKES, cashTendered);

  const quickCashOptions = Array.from(
    new Set([totalKES, 500, 1000, 2000, 5000].filter((v) => v >= totalKES))
  ).slice(0, 5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (method === 'mpesa') {
      const result = validateMpesaPayment(mpesaCode, mpesaPhone);
      if (!result.valid) {
        setError(result.error ?? 'Invalid M-Pesa confirmation details.');
        return;
      }
      onConfirmPayment({
        paymentMethod: 'mpesa',
        mpesaCode: result.normalizedCode,
        mpesaPhone: result.normalizedPhone || undefined,
      });
      setMpesaCode('');
      setMpesaPhone('');
      return;
    }

    if (!cashValidation.valid) {
      setError(cashValidation.error ?? 'Insufficient cash received.');
      return;
    }
    onConfirmPayment({
      paymentMethod: 'cash',
      cashTenderedKES: Math.round(cashTendered),
      cashChangeKES: cashValidation.changeKES,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="bg-white border border-[#E6E2DC] rounded-xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ECE8E1] flex items-center justify-between">
          <div>
            <h2 id="checkout-modal-title" className="font-display text-lg font-bold text-[#181614]">
              Settle Order · {tableName}
            </h2>
            <p className="text-xs text-[#66605A]">
              M-Pesa and Cash only · All amounts in KES · No taxes billed
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="p-2 text-[#66605A] hover:text-[#181614] rounded-lg"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Amount Due Box */}
          <div className="p-4 bg-[#FAF9F7] border border-[#E6E2DC] rounded-lg flex items-center justify-between">
            <div>
              <p className="text-xs text-[#66605A]">Amount Due (Tax: KES 0)</p>
              <p className="font-mono text-2xl font-bold text-[#181614] tabular-nums">
                {formatKES(totalKES)}
              </p>
            </div>
            <div className="text-right text-xs text-[#66605A]">
              <p className="font-medium text-[#3B3632]">Buy Goods Till</p>
              <p className="font-mono tabular-nums">{facility.mpesaTillNumber}</p>
            </div>
          </div>

          {/* Payment Method Toggle (ONLY M-Pesa & Cash) */}
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Payment method">
            <button
              type="button"
              role="radio"
              aria-checked={method === 'mpesa'}
              onClick={() => {
                setMethod('mpesa');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                method === 'mpesa'
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                  : 'border-[#E6E2DC] bg-white text-[#57534E] hover:bg-[#FAF9F7]'
              }`}
            >
              <Smartphone className="w-4 h-4" aria-hidden="true" />
              M-Pesa
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={method === 'cash'}
              onClick={() => {
                setMethod('cash');
                setCashTenderedStr(String(totalKES));
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-lg border text-sm font-semibold transition-colors ${
                method === 'cash'
                  ? 'border-amber-700 bg-amber-50 text-amber-950'
                  : 'border-[#E6E2DC] bg-white text-[#57534E] hover:bg-[#FAF9F7]'
              }`}
            >
              <Banknote className="w-4 h-4" aria-hidden="true" />
              Cash (KES)
            </button>
          </div>

          {method === 'mpesa' ? (
            <div className="space-y-4">
              <div className="text-xs text-[#57534E] bg-[#F5F7F5] border border-[#DCE5DC] rounded-lg p-3">
                Prompt customer to pay <span className="font-mono font-semibold">{formatKES(totalKES)}</span> to
                M-Pesa Till <span className="font-mono font-semibold">{facility.mpesaTillNumber}</span> ({facility.mpesaBusinessName}),
                then enter the M-Pesa transaction code below.
              </div>

              <div>
                <label htmlFor="mpesa-code" className="block text-sm font-medium text-[#3B3632] mb-1.5">
                  M-Pesa Confirmation Code
                </label>
                <input
                  id="mpesa-code"
                  type="text"
                  required
                  value={mpesaCode}
                  onChange={(e) => {
                    setMpesaCode(e.target.value.toUpperCase());
                    setError(null);
                  }}
                  placeholder="e.g. TJ84K92MPL"
                  className="w-full px-3.5 py-2.5 font-mono uppercase text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label htmlFor="mpesa-phone" className="block text-sm font-medium text-[#3B3632] mb-1.5">
                  Customer Phone Number (Optional)
                </label>
                <input
                  id="mpesa-phone"
                  type="tel"
                  value={mpesaPhone}
                  onChange={(e) => {
                    setMpesaPhone(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. 0712345678"
                  className="w-full px-3.5 py-2.5 font-mono text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-emerald-700"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label htmlFor="cash-tendered" className="block text-sm font-medium text-[#3B3632] mb-1.5">
                  Cash Received (KES)
                </label>
                <input
                  id="cash-tendered"
                  type="number"
                  min={0}
                  step={10}
                  value={cashTenderedStr}
                  onChange={(e) => {
                    setCashTenderedStr(e.target.value);
                    setError(null);
                  }}
                  className="w-full px-3.5 py-2.5 font-mono text-base font-semibold tabular-nums border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-amber-700"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {quickCashOptions.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => {
                      setCashTenderedStr(String(amount));
                      setError(null);
                    }}
                    className="px-3 py-1.5 text-xs font-mono font-medium bg-[#F3F0EB] hover:bg-[#E7E2DA] text-[#292524] rounded-md transition-colors whitespace-nowrap"
                  >
                    {amount === totalKES ? `Exact (${formatKES(amount)})` : formatKES(amount)}
                  </button>
                ))}
              </div>

              <div className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E6E2DC] flex items-center justify-between">
                <span className="text-sm text-[#57534E]">Change Due</span>
                <span
                  className={`font-mono text-lg font-bold tabular-nums ${
                    cashValidation.valid ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {cashValidation.valid ? formatKES(cashValidation.changeKES) : 'Insufficient'}
                </span>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#ECE8E1]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#57534E] hover:text-[#181614] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap ${
                method === 'mpesa'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-orange-600 hover:bg-orange-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Complete {method === 'mpesa' ? 'M-Pesa' : 'Cash'} Sale
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
