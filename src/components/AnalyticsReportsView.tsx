import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { exportSalesExcel, exportSalesPdf } from '../services/exportReports';
import type {
  FacilityConfig,
  MenuItem,
  ReportFilter,
  StaffMember,
  Transaction,
} from '../types/pos';
import { computeAnalytics, filterTransactions, formatKES } from '../utils/posLogic';

interface AnalyticsReportsViewProps {
  transactions: Transaction[];
  menuItems: MenuItem[];
  staffList: StaffMember[];
  facility: FacilityConfig;
  currentUser: StaffMember;
}

export const AnalyticsReportsView: React.FC<AnalyticsReportsViewProps> = ({
  transactions,
  menuItems,
  staffList,
  facility,
  currentUser,
}) => {
  const [filter, setFilter] = useState<ReportFilter>({
    period: 'all',
    paymentMethod: 'all',
    staffId: 'all',
    search: '',
    includeVoided: false,
  });
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const filteredTx = useMemo(
    () => filterTransactions(transactions, filter),
    [transactions, filter]
  );

  const analytics = useMemo(() => computeAnalytics(filteredTx), [filteredTx]);

  const filterLabel = useMemo(() => {
    const periodText =
      filter.period === 'today' ? 'Today' : filter.period === '7d' ? 'Last 7 Days' : 'All Time';
    const methodText =
      filter.paymentMethod === 'all'
        ? 'M-Pesa & Cash'
        : filter.paymentMethod === 'mpesa'
          ? 'M-Pesa Only'
          : 'Cash Only';
    return `${periodText} · ${methodText}`;
  }, [filter.period, filter.paymentMethod]);

  const paymentSplitData = useMemo(
    () => [
      { name: 'M-Pesa', value: analytics.mpesaRevenueKES, color: '#15803D' },
      { name: 'Cash (KES)', value: analytics.cashRevenueKES, color: '#EA580C' },
    ],
    [analytics.mpesaRevenueKES, analytics.cashRevenueKES]
  );

  const handleExportPdf = () => {
    exportSalesPdf({
      facility,
      transactions: filteredTx,
      analytics,
      filterLabel,
      generatedBy: currentUser.name,
    });
    setExportNotice('PDF sales report downloaded.');
  };

  const handleExportExcel = () => {
    exportSalesExcel({
      facility,
      transactions: filteredTx,
      analytics,
      menuItems,
      filterLabel,
    });
    setExportNotice('Excel (.xlsx) sales workbook downloaded.');
  };

  return (
    <div className="space-y-6">
      {/* Report Controls & PDF/Excel Export Bar */}
      <div className="bg-white border border-[#E6E2DC] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#181614]">
              Sales Analytics & Exportable Reports
            </h2>
            <p className="text-xs text-[#66605A]">
              {facility.name} · Currency: KES · Tax Policy: KES 0 (No Taxes Billed)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#181614] hover:bg-[#2E2A27] text-white rounded-lg transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              Export PDF Report
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              Export Excel (.xlsx)
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#F0ECE6] flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 bg-[#F3F0EB] rounded-lg" role="group" aria-label="Report time period">
            {(
              [
                ['today', 'Today'],
                ['7d', 'Last 7 Days'],
                ['all', 'All Time'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter((f) => ({ ...f, period: val }))}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter.period === val
                    ? 'bg-white text-[#181614] shadow-xs'
                    : 'text-[#66605A] hover:text-[#181614]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex p-1 bg-[#F3F0EB] rounded-lg" role="group" aria-label="Payment channel filter">
            {(
              [
                ['all', 'All Payments'],
                ['mpesa', 'M-Pesa'],
                ['cash', 'Cash'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter((f) => ({ ...f, paymentMethod: val }))}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter.paymentMethod === val
                    ? 'bg-white text-[#181614] shadow-xs'
                    : 'text-[#66605A] hover:text-[#181614]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by staff member"
            value={filter.staffId}
            onChange={(e) => setFilter((f) => ({ ...f, staffId: e.target.value }))}
            className="px-3 py-2 text-xs bg-[#FAF9F7] border border-[#E6E2DC] rounded-lg focus:outline-none focus:border-orange-600"
          >
            <option value="all">All Staff</option>
            {staffList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {exportNotice && (
            <span className="text-xs font-medium text-emerald-700 ml-auto">{exportNotice}</span>
          )}
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E6E2DC] rounded-xl p-5">
          <p className="text-xs font-medium text-[#66605A]">Total Revenue (Tax: KES 0)</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#181614] tabular-nums">
            {formatKES(analytics.totalRevenueKES)}
          </p>
          <p className="mt-1 text-xs text-[#78716C] font-mono tabular-nums">
            {analytics.completedCount} orders · Avg {formatKES(analytics.averageTicketKES)}
          </p>
        </div>

        <div className="bg-white border border-[#E6E2DC] rounded-xl p-5">
          <p className="text-xs font-medium text-[#66605A]">M-Pesa Collections</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {formatKES(analytics.mpesaRevenueKES)}
          </p>
          <p className="mt-1 text-xs text-[#78716C] font-mono tabular-nums">
            {analytics.mpesaSharePct}% of sales · {analytics.mpesaCount} payments
          </p>
        </div>

        <div className="bg-white border border-[#E6E2DC] rounded-xl p-5">
          <p className="text-xs font-medium text-[#66605A]">Cash Collections</p>
          <p className="mt-2 font-mono text-2xl font-bold text-orange-700 tabular-nums">
            {formatKES(analytics.cashRevenueKES)}
          </p>
          <p className="mt-1 text-xs text-[#78716C] font-mono tabular-nums">
            {analytics.cashSharePct}% of sales · {analytics.cashCount} payments
          </p>
        </div>

        <div className="bg-white border border-[#E6E2DC] rounded-xl p-5">
          <p className="text-xs font-medium text-[#66605A]">Units Sold</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#181614] tabular-nums">
            {analytics.totalUnitsSold.toLocaleString('en-KE')}
          </p>
          <p className="mt-1 text-xs text-[#78716C]">
            Drinks & bites served · {analytics.voidedCount} voided
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-[#E6E2DC] rounded-xl p-5">
          <div className="mb-4">
            <h3 className="font-display text-sm font-bold text-[#181614]">
              Daily Sales Trend (M-Pesa vs Cash in KES)
            </h3>
            <p className="text-xs text-[#78716C]">Completed sales per day · Zero tax billed</p>
          </div>
          {analytics.dailySeries.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#78716C]">
              No completed sales for the selected filter.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.dailySeries} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFECE6" vertical={false} />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#66605A' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#66605A' }}
                    tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(value) => formatKES(Number(value))}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      borderColor: '#E6E2DC',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="mpesaKES" name="M-Pesa (KES)" stackId="a" fill="#15803D" radius={[0, 0, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="cashKES" name="Cash (KES)" stackId="a" fill="#EA580C" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6E2DC] rounded-xl p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="font-display text-sm font-bold text-[#181614]">Payment Mix</h3>
            <p className="text-xs text-[#78716C]">M-Pesa & Cash share of revenue</p>
          </div>
          {analytics.totalRevenueKES === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-[#78716C]">
              No revenue recorded yet.
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentSplitData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {paymentSplitData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatKES(Number(value))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="pt-3 border-t border-[#F0ECE6] flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-emerald-800 font-semibold">
                  M-Pesa: {analytics.mpesaSharePct}%
                </span>
                <span className="text-orange-700 font-semibold">
                  Cash: {analytics.cashSharePct}%
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Tables: Top Items + Waiter Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ECE8E1]">
            <h3 className="font-display text-sm font-bold text-[#181614]">
              Top Selling Drinks & Bites
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF9F7] border-b border-[#ECE8E1] text-[#57534E]">
                  <th className="py-2.5 px-4">Item</th>
                  <th className="py-2.5 px-4 text-right">Units</th>
                  <th className="py-2.5 px-4 text-right">Revenue (KES)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE7]">
                {analytics.topItems.slice(0, 8).map((item) => (
                  <tr key={item.name}>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#181614]">{item.name}</div>
                      <div className="text-[11px] text-[#78716C]">{item.category}</div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatKES(item.revenueKES)}
                    </td>
                  </tr>
                ))}
                {analytics.topItems.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-[#78716C]">
                      No items sold in this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#E6E2DC] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ECE8E1]">
            <h3 className="font-display text-sm font-bold text-[#181614]">
              Staff Sales Performance
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF9F7] border-b border-[#ECE8E1] text-[#57534E]">
                  <th className="py-2.5 px-4">Staff Member</th>
                  <th className="py-2.5 px-4 text-right">Orders</th>
                  <th className="py-2.5 px-4 text-right">M-Pesa</th>
                  <th className="py-2.5 px-4 text-right">Cash</th>
                  <th className="py-2.5 px-4 text-right">Total (KES)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE7]">
                {analytics.waiterPerformance.map((row) => (
                  <tr key={row.waiterId}>
                    <td className="py-2.5 px-4 font-medium text-[#181614]">{row.waiterName}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{row.orderCount}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-800">
                      {formatKES(row.mpesaKES)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-orange-700">
                      {formatKES(row.cashKES)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatKES(row.totalKES)}
                    </td>
                  </tr>
                ))}
                {analytics.waiterPerformance.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#78716C]">
                      No staff sales in this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
