import React, { useState } from 'react';
import { Building2, Mail, Plus, Save, Shield, Trash2, UserPlus } from 'lucide-react';
import type { FacilityConfig, StaffMember, UserRole } from '../types/pos';
import { ROLE_PERMISSIONS, validateEmail, validatePin } from '../utils/posLogic';

interface SetupViewProps {
  facility: FacilityConfig;
  staffList: StaffMember[];
  currentUser: StaffMember;
  onSaveFacility: (updated: FacilityConfig) => void;
  onAddStaff: (member: Omit<StaffMember, 'id'>) => void;
  onUpdateStaff: (id: string, patch: Partial<StaffMember>) => void;
}

export const SetupView: React.FC<SetupViewProps> = ({
  facility,
  staffList,
  currentUser,
  onSaveFacility,
  onAddStaff,
  onUpdateStaff,
}) => {
  const [name, setName] = useState(facility.name);
  const [telephone, setTelephone] = useState(facility.telephone);
  const [address, setAddress] = useState(facility.address);
  const [mpesaTillNumber, setMpesaTillNumber] = useState(facility.mpesaTillNumber);
  const [mpesaBusinessName, setMpesaBusinessName] = useState(facility.mpesaBusinessName);
  const [emails, setEmails] = useState<string[]>(facility.assignedEmails);
  const [newEmail, setNewEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [facilitySavedNotice, setFacilitySavedNotice] = useState<string | null>(null);

  // Add staff form
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<UserRole>('waiter');
  const [staffPin, setStaffPin] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffError, setStaffError] = useState<string | null>(null);

  const handleSaveFacility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !telephone.trim() || !address.trim()) {
      setFacilitySavedNotice('Facility Name, Telephone, and Address are all required.');
      return;
    }
    onSaveFacility({
      ...facility,
      name: name.trim(),
      telephone: telephone.trim(),
      address: address.trim(),
      mpesaTillNumber: mpesaTillNumber.trim() || facility.mpesaTillNumber,
      mpesaBusinessName: mpesaBusinessName.trim() || name.trim().toUpperCase(),
      assignedEmails: emails,
    });
    setFacilitySavedNotice('Facility header, M-Pesa details, and sync emails saved.');
  };

  const handleAddEmail = () => {
    const trimmed = newEmail.trim().toLowerCase();
    if (!validateEmail(trimmed)) {
      setEmailError('Enter a valid email address (e.g., manager@senabar.co.ke).');
      return;
    }
    if (emails.includes(trimmed)) {
      setEmailError('This email is already in the assigned list.');
      return;
    }
    const updated = [...emails, trimmed];
    setEmails(updated);
    onSaveFacility({
      ...facility,
      name: name.trim() || facility.name,
      telephone: telephone.trim() || facility.telephone,
      address: address.trim() || facility.address,
      mpesaTillNumber: mpesaTillNumber.trim() || facility.mpesaTillNumber,
      mpesaBusinessName: mpesaBusinessName.trim() || facility.mpesaBusinessName,
      assignedEmails: updated,
    });
    setNewEmail('');
    setEmailError(null);
  };

  const handleRemoveEmail = (target: string) => {
    const updated = emails.filter((e) => e !== target);
    setEmails(updated);
    onSaveFacility({
      ...facility,
      assignedEmails: updated,
    });
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) {
      setStaffError('Staff full name is required.');
      return;
    }
    if (!validatePin(staffPin)) {
      setStaffError('PIN must be exactly 4 numeric digits.');
      return;
    }
    onAddStaff({
      name: staffName.trim(),
      role: staffRole,
      pin: staffPin.trim(),
      phone: staffPhone.trim() || undefined,
      active: true,
    });
    setStaffName('');
    setStaffPin('');
    setStaffPhone('');
    setStaffError(null);
  };

  const activeAdminCount = staffList.filter((s) => s.role === 'admin' && s.active).length;

  return (
    <div className="space-y-6">
      {/* Facility Header & M-Pesa Setup Window */}
      <form
        onSubmit={handleSaveFacility}
        className="bg-white border border-[#E6E2DC] rounded-xl p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE8E1]">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-orange-600" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#181614]">
                Facility Header & POS Setup Window
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#66605A]">
              Facility Name, Telephone, and Address appear in the top header, printed receipts, and PDF/Excel reports.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white rounded-lg whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            Save Facility Setup
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="setup-facility-name" className="block text-xs font-medium text-[#3B3632] mb-1.5">
              Facility Name
            </label>
            <input
              id="setup-facility-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFacilitySavedNotice(null);
              }}
              placeholder="e.g. Sena Lounge & Grill"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
            />
          </div>

          <div>
            <label htmlFor="setup-facility-tel" className="block text-xs font-medium text-[#3B3632] mb-1.5">
              Facility Telephone
            </label>
            <input
              id="setup-facility-tel"
              type="tel"
              required
              value={telephone}
              onChange={(e) => {
                setTelephone(e.target.value);
                setFacilitySavedNotice(null);
              }}
              placeholder="+254 712 345 678"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
            />
          </div>

          <div>
            <label htmlFor="setup-facility-addr" className="block text-xs font-medium text-[#3B3632] mb-1.5">
              Facility Address
            </label>
            <input
              id="setup-facility-addr"
              type="text"
              required
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setFacilitySavedNotice(null);
              }}
              placeholder="Nyali Links Road, Mombasa, Kenya"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#F1EDE7]">
          <div>
            <label htmlFor="setup-mpesa-till" className="block text-xs font-medium text-[#3B3632] mb-1.5">
              M-Pesa Buy Goods Till / Paybill Number
            </label>
            <input
              id="setup-mpesa-till"
              type="text"
              value={mpesaTillNumber}
              onChange={(e) => setMpesaTillNumber(e.target.value)}
              placeholder="e.g. 5284190"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
            />
          </div>
          <div>
            <label htmlFor="setup-mpesa-name" className="block text-xs font-medium text-[#3B3632] mb-1.5">
              M-Pesa Registered Business Name
            </label>
            <input
              id="setup-mpesa-name"
              type="text"
              value={mpesaBusinessName}
              onChange={(e) => setMpesaBusinessName(e.target.value)}
              placeholder="e.g. SENA LOUNGE MOMBASA"
              className="w-full px-3.5 py-2.5 text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
            />
          </div>
        </div>

        {facilitySavedNotice && (
          <p className="text-xs font-medium text-emerald-700">{facilitySavedNotice}</p>
        )}
      </form>

      {/* Assigned Google Drive / Sheets Emails */}
      <section className="bg-white border border-[#E6E2DC] rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-orange-600" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#181614]">
            Assigned Google Drive / Sheets Recipient Email(s)
          </h3>
        </div>
        <p className="text-xs text-[#66605A]">
          When syncing POS sales online, the Sena-Bar Google Sheet is automatically shared with these email addresses.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
          <input
            type="email"
            aria-label="Add assigned Google Drive email"
            value={newEmail}
            onChange={(e) => {
              setNewEmail(e.target.value);
              setEmailError(null);
            }}
            placeholder="owner@facility.co.ke"
            className="flex-1 px-3.5 py-2 text-sm border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
          />
          <button
            type="button"
            onClick={handleAddEmail}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#181614] hover:bg-[#2E2A27] text-white rounded-lg whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Email
          </button>
        </div>

        {emailError && <p role="alert" className="text-xs text-red-700">{emailError}</p>}

        {emails.length === 0 ? (
          <p className="text-xs text-[#78716C]">No assigned emails yet.</p>
        ) : (
          <div className="divide-y divide-[#F1EDE7] border border-[#ECE8E1] rounded-lg max-w-xl">
            {emails.map((email) => (
              <div key={email} className="px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="font-mono text-[#181614]">{email}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveEmail(email)}
                  aria-label={`Remove email ${email}`}
                  className="p-1 text-[#78716C] hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RBAC Staff & PIN Management */}
      <section className="bg-white border border-[#E6E2DC] rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-orange-600" aria-hidden="true" />
          <h3 className="font-display text-base font-bold text-[#181614]">
            RBAC Staff Accounts & Terminal PINs
          </h3>
        </div>

        <form onSubmit={handleCreateStaff} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pb-5 border-b border-[#ECE8E1]">
          <input
            type="text"
            aria-label="New staff full name"
            value={staffName}
            onChange={(e) => {
              setStaffName(e.target.value);
              setStaffError(null);
            }}
            placeholder="Full Name"
            className="px-3 py-2 text-xs border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
          />
          <select
            aria-label="New staff RBAC role"
            value={staffRole}
            onChange={(e) => setStaffRole(e.target.value as UserRole)}
            className="px-3 py-2 text-xs border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
          >
            <option value="waiter">Waiter</option>
            <option value="supervisor">Supervisor</option>
            <option value="admin">Admin / Manager</option>
          </select>
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            aria-label="New staff 4-digit PIN"
            value={staffPin}
            onChange={(e) => {
              setStaffPin(e.target.value.replace(/\D/g, '').slice(0, 4));
              setStaffError(null);
            }}
            placeholder="4-Digit PIN"
            className="px-3 py-2 text-xs font-mono border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
          />
          <input
            type="tel"
            aria-label="New staff telephone"
            value={staffPhone}
            onChange={(e) => setStaffPhone(e.target.value)}
            placeholder="Phone (Optional)"
            className="px-3 py-2 text-xs font-mono border border-[#D9D4CC] rounded-lg focus:outline-none focus:border-orange-600"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white rounded-lg whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Staff
          </button>
        </form>

        {staffError && <p role="alert" className="text-xs text-red-700">{staffError}</p>}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF9F7] border-b border-[#ECE8E1] text-[#57534E]">
                <th className="py-2.5 px-4">Staff Member</th>
                <th className="py-2.5 px-4">RBAC Layer</th>
                <th className="py-2.5 px-4">PIN</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EDE7]">
              {staffList.map((member) => {
                const isLastActiveAdmin =
                  member.role === 'admin' && member.active && activeAdminCount <= 1;
                const isSelf = member.id === currentUser.id;
                return (
                  <tr key={member.id}>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#181614]">{member.name}</div>
                      {member.phone && (
                        <div className="font-mono text-[11px] text-[#78716C]">{member.phone}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      <select
                        aria-label={`Change role for ${member.name}`}
                        disabled={isLastActiveAdmin}
                        value={member.role}
                        onChange={(e) =>
                          onUpdateStaff(member.id, { role: e.target.value as UserRole })
                        }
                        className="px-2.5 py-1 text-xs border border-[#E6E2DC] rounded-md bg-white disabled:opacity-60"
                      >
                        {(['waiter', 'supervisor', 'admin'] as const).map((r) => (
                          <option key={r} value={r}>
                            {ROLE_PERMISSIONS[r].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#3B3632]">
                      {member.pin}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className={member.active ? 'text-emerald-700 font-medium' : 'text-[#78716C]'}>
                        {member.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={isLastActiveAdmin || isSelf}
                        onClick={() => onUpdateStaff(member.id, { active: !member.active })}
                        className="px-2.5 py-1 text-xs font-medium border border-[#E6E2DC] rounded-md hover:bg-[#F3F0EB] disabled:opacity-45"
                      >
                        {member.active ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
