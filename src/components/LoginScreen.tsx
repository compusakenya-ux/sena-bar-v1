import React, { useState } from 'react';
import { Delete, KeyRound, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import type { AppMode, FacilityConfig, StaffMember } from '../types/pos';
import { ROLE_PERMISSIONS } from '../utils/posLogic';
import { AndroidSdkDownloadButton } from './AndroidSdkDownloadButton';

interface LoginScreenProps {
  staffList: StaffMember[];
  facility: FacilityConfig;
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onLogin: (staff: StaffMember) => void;
}

const LOGO_URL = '/assets/aistudio/IMG_20260711_234957_5059bbd7.png';

export const LoginScreen: React.FC<LoginScreenProps> = ({
  staffList,
  facility,
  mode,
  onModeChange,
  onLogin,
}) => {
  const activeStaff = staffList.filter((s) => s.active);
  const [selectedStaffId, setSelectedStaffId] = useState<string>(activeStaff[0]?.id ?? '');
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [logoBroken, setLogoBroken] = useState(false);

  const selectedStaff = activeStaff.find((s) => s.id === selectedStaffId) ?? activeStaff[0];

  const handleDigit = (digit: string) => {
    setError(null);
    if (pin.length < 4) {
      setPin((prev) => prev + digit);
    }
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff) {
      setError('Select a staff profile to sign in.');
      return;
    }
    if (pin.trim().length !== 4) {
      setError('Enter your 4-digit staff PIN.');
      return;
    }
    if (selectedStaff.pin !== pin.trim()) {
      setError(`Incorrect PIN for ${selectedStaff.name}.`);
      setPin('');
      return;
    }
    onLogin(selectedStaff);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] text-[#181614]">
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left Brand & RBAC Context Panel */}
        <section className="lg:col-span-5 bg-[#161412] text-[#F5F2ED] p-8 lg:p-12 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-4">
              {!logoBroken ? (
                <img
                  src={LOGO_URL}
                  alt="Sena-Bar POS logo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoBroken(true)}
                  className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/10"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-orange-600 text-white font-display font-bold text-2xl flex items-center justify-center shrink-0">
                  S
                </div>
              )}
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                  Sena-Bar POS V1.1
                </h1>
                <p className="text-sm text-[#A8A29E]">
                  Kenyan Bar Point of Sale · KES · No Taxes Billed
                </p>
              </div>
            </div>

            {/* Facility Header Info */}
            <div className="mt-10 pt-8 border-t border-white/10">
              <p className="text-xs font-medium text-orange-400">Active Facility</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-white">
                {facility.name}
              </h2>
              <p className="mt-2 text-sm text-[#C7C1B9]">{facility.address}</p>
              <p className="mt-1 text-sm font-mono tabular-nums text-[#A8A29E]">
                Tel: {facility.telephone} · M-Pesa Till: {facility.mpesaTillNumber}
              </p>
            </div>

            {/* 3-Layer RBAC Summary */}
            <div className="mt-10 pt-8 border-t border-white/10 space-y-5">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <ShieldCheck className="w-4 h-4 text-orange-500" aria-hidden="true" />
                <span>Three-Layer Access Privileges</span>
              </div>
              <div className="space-y-4">
                {(['waiter', 'supervisor', 'admin'] as const).map((roleKey) => (
                  <div key={roleKey} className="pb-4 border-b border-white/10 last:border-b-0 last:pb-0">
                    <p className="text-sm font-semibold text-white">
                      {ROLE_PERMISSIONS[roleKey].label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#A8A29E]">
                      {ROLE_PERMISSIONS[roleKey].description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A8A29E]">
            <span>Payments: M-Pesa & Cash Only (KES)</span>
            <AndroidSdkDownloadButton variant="login" />
          </div>
        </section>

        {/* Right Staff PIN Login Panel */}
        <section className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10 lg:p-14">
          <div className="w-full max-w-xl bg-white border border-[#E6E2DC] rounded-xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#ECE8E1]">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#181614]">
                  Staff Terminal Sign-In
                </h2>
                <p className="mt-1 text-sm text-[#66605A]">
                  Select your profile and enter your 4-digit PIN to open your shift.
                </p>
              </div>

              {/* Offline / Online Mode Switch */}
              <div
                className="inline-flex items-center p-1 bg-[#F2EFEA] rounded-lg border border-[#E6E2DC]"
                role="group"
                aria-label="Operating mode"
              >
                <button
                  type="button"
                  onClick={() => onModeChange('offline')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'offline'
                      ? 'bg-white text-[#181614] shadow-xs'
                      : 'text-[#66605A] hover:text-[#181614]'
                  }`}
                >
                  <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                  Offline Mode
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('online')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'online'
                      ? 'bg-white text-[#181614] shadow-xs'
                      : 'text-[#66605A] hover:text-[#181614]'
                  }`}
                >
                  <Wifi className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  Online Mode
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              {/* Staff Profile Selector */}
              <div>
                <label className="block text-sm font-medium text-[#3B3632] mb-2.5">
                  Staff Member
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeStaff.map((member) => {
                    const isSelected = member.id === selectedStaff?.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          setSelectedStaffId(member.id);
                          setPin('');
                          setError(null);
                        }}
                        className={`text-left px-4 py-3 rounded-lg border transition-colors ${
                          isSelected
                            ? 'border-orange-600 bg-orange-50/70 text-[#181614]'
                            : 'border-[#E6E2DC] bg-white text-[#3B3632] hover:bg-[#FAF9F7]'
                        }`}
                      >
                        <div className="font-medium text-sm">{member.name}</div>
                        <div className="mt-0.5 text-xs text-[#66605A]">
                          {ROLE_PERMISSIONS[member.role].label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PIN Input & Keypad */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
                <div>
                  <label
                    htmlFor="staff-pin-input"
                    className="block text-sm font-medium text-[#3B3632] mb-2"
                  >
                    4-Digit Staff PIN
                  </label>
                  <input
                    id="staff-pin-input"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setPin(digitsOnly);
                      setError(null);
                    }}
                    placeholder="••••"
                    className="w-full px-4 py-3 text-center text-2xl font-mono tracking-[0.5em] border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/20"
                  />

                  {error && (
                    <p role="alert" className="mt-2.5 text-xs font-medium text-red-700">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-orange-600 hover:bg-orange-700 text-white font-medium text-sm rounded-lg transition-colors whitespace-nowrap"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    Sign In as {selectedStaff ? ROLE_PERMISSIONS[selectedStaff.role].label : 'Staff'}
                  </button>

                  <div className="mt-5 pt-4 border-t border-[#ECE8E1] text-xs text-[#66605A] space-y-1">
                    <p className="font-medium text-[#3B3632]">Default Terminal PINs</p>
                    <p className="font-mono tabular-nums">Admin/Manager: 1111 · Supervisor: 2222</p>
                    <p className="font-mono tabular-nums">Waiter (Brian): 3333 · Waiter (Amina): 4444</p>
                  </div>
                </div>

                {/* Touch-friendly Numeric Keypad */}
                <div className="grid grid-cols-3 gap-2" aria-label="PIN keypad">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigit(digit)}
                      className="h-12 rounded-lg border border-[#E6E2DC] bg-[#FAF9F7] hover:bg-[#EFECE6] text-[#181614] font-mono text-base font-semibold transition-colors"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setPin('');
                      setError(null);
                    }}
                    className="h-12 rounded-lg border border-[#E6E2DC] bg-[#FAF9F7] hover:bg-[#EFECE6] text-xs font-medium text-[#66605A] transition-colors"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    className="h-12 rounded-lg border border-[#E6E2DC] bg-[#FAF9F7] hover:bg-[#EFECE6] text-[#181614] font-mono text-base font-semibold transition-colors"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label="Backspace PIN digit"
                    className="h-12 rounded-lg border border-[#E6E2DC] bg-[#FAF9F7] hover:bg-[#EFECE6] text-[#3B3632] flex items-center justify-center transition-colors"
                  >
                    <Delete className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E6E2DC] bg-white px-6 py-3.5 text-center text-xs text-[#66605A]">
        Made by Poughkeepsie Limited
      </footer>
    </div>
  );
};
