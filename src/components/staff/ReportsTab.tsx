'use client';

import { useEffect, useState } from 'react';
import { Banknote, BarChart3, CreditCard, Percent, QrCode, Wallet } from 'lucide-react';
import { addDays, formatBaht, formatThaiShortDate, getTodayISO } from '@/lib/pricing';

interface ReportDailyRow {
  date: string;
  cash: number;
  promptpay: number;
  online: number;
  totalRevenue: number;
  occupiedRooms: number;
  totalRooms: number;
  occupancyRate: number;
}

interface ReportData {
  startDate: string;
  endDate: string;
  summary: {
    totalRevenue: number;
    totalCash: number;
    totalPromptPay: number;
    totalOnline: number;
    avgOccupancyRate: number;
  };
  daily: ReportDailyRow[];
}

export function ReportsTab({ refreshKey }: { refreshKey: number }) {
  const today = getTodayISO();
  const [startDate, setStartDate] = useState(addDays(today, -6));
  const [endDate, setEndDate] = useState(today);
  const [data, setData] = useState<ReportData | null>(null);

  useEffect(() => {
    fetch(
      `/api/staff/reports?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
    )
      .then((r) => r.json())
      .then((d) => setData(d));
  }, [startDate, endDate, refreshKey]);

  const maxRev = Math.max(1, ...(data?.daily.map((d) => d.totalRevenue) || [1]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
            รายงานรายได้และอัตราเข้าพัก
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E]">
            สรุปรายได้รายวันแยกตามวิธีชำระเงิน (เงินสด / PromptPay / ออนไลน์) และอัตราเข้าพัก
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setStartDate(addDays(today, -6));
              setEndDate(today);
            }}
            className="h-9 px-3 rounded-xl border border-[#DDD6CA] bg-white text-xs font-semibold hover:bg-[#F3EFE8] cursor-pointer"
          >
            7 วันล่าสุด
          </button>
          <button
            type="button"
            onClick={() => {
              setStartDate(addDays(today, -13));
              setEndDate(today);
            }}
            className="h-9 px-3 rounded-xl border border-[#DDD6CA] bg-white text-xs font-semibold hover:bg-[#F3EFE8] cursor-pointer"
          >
            14 วันล่าสุด
          </button>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-[#DDD6CA] bg-white text-xs"
          />
          <span className="text-xs text-[#78716C]">ถึง</span>
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-[#DDD6CA] bg-white text-xs"
          />
        </div>
      </div>

      {data && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-[#1F4E46] text-white rounded-2xl p-4 col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between text-xs text-white/80">
                <span>รายได้รวม</span>
                <Wallet className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold mt-2">{formatBaht(data.summary.totalRevenue)}</div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E7E2D8]">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>เงินสด</span>
                <Banknote className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-xl font-bold text-[#1C1917] mt-2">
                {formatBaht(data.summary.totalCash)}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E7E2D8]">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>PromptPay</span>
                <QrCode className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-xl font-bold text-[#1C1917] mt-2">
                {formatBaht(data.summary.totalPromptPay)}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E7E2D8]">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>ออนไลน์ (บัตร)</span>
                <CreditCard className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-xl font-bold text-[#1C1917] mt-2">
                {formatBaht(data.summary.totalOnline)}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E7E2D8]">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>อัตราเข้าพักเฉลี่ย</span>
                <Percent className="w-4 h-4 text-[#B88A44]" />
              </div>
              <div className="text-2xl font-bold text-[#1F4E46] mt-2">
                {data.summary.avgOccupancyRate}%
              </div>
            </div>
          </div>

          {/* Visual Daily Bar Chart */}
          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5 space-y-3">
            <h2 className="font-bold text-sm text-[#1C1917] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#1F4E46]" />
              กราฟรายได้และอัตราเข้าพักรายวัน
            </h2>
            <div className="space-y-2.5">
              {data.daily.map((row) => {
                const cashPct = (row.cash / maxRev) * 100;
                const ppPct = (row.promptpay / maxRev) * 100;
                const onlinePct = (row.online / maxRev) * 100;
                return (
                  <div key={row.date} className="grid grid-cols-12 items-center gap-2 text-xs">
                    <div className="col-span-2 sm:col-span-2 font-medium text-[#57534E]">
                      {formatThaiShortDate(row.date)}
                    </div>
                    <div className="col-span-6 sm:col-span-7 h-6 bg-[#FAF8F5] rounded-lg overflow-hidden flex border border-[#ECE7DE]">
                      {cashPct > 0 && (
                        <div
                          style={{ width: `${cashPct}%` }}
                          className="bg-emerald-500 h-full"
                          title={`เงินสด ${formatBaht(row.cash)}`}
                        />
                      )}
                      {ppPct > 0 && (
                        <div
                          style={{ width: `${ppPct}%` }}
                          className="bg-blue-500 h-full"
                          title={`PromptPay ${formatBaht(row.promptpay)}`}
                        />
                      )}
                      {onlinePct > 0 && (
                        <div
                          style={{ width: `${onlinePct}%` }}
                          className="bg-purple-500 h-full"
                          title={`ออนไลน์ ${formatBaht(row.online)}`}
                        />
                      )}
                    </div>
                    <div className="col-span-4 sm:col-span-3 text-right font-semibold text-[#1C1917]">
                      {formatBaht(row.totalRevenue)}{' '}
                      <span className="text-[11px] font-normal text-[#78716C]">
                        ({row.occupancyRate}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-4 pt-2 text-[11px] text-[#57534E]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-emerald-500" /> เงินสด
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-blue-500" /> PromptPay
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-purple-500" /> ออนไลน์
              </span>
            </div>
          </div>

          {/* Daily Table */}
          <div className="bg-white rounded-2xl border border-[#E7E2D8] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#E7E2D8] text-xs text-[#57534E]">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">วันที่</th>
                  <th className="text-right px-4 py-3 font-semibold">เงินสด</th>
                  <th className="text-right px-4 py-3 font-semibold">PromptPay</th>
                  <th className="text-right px-4 py-3 font-semibold">ออนไลน์</th>
                  <th className="text-right px-4 py-3 font-semibold">รวมรายได้</th>
                  <th className="text-right px-4 py-3 font-semibold">เข้าพัก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {data.daily.map((row) => (
                  <tr key={row.date} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3 font-medium">{formatThaiShortDate(row.date)}</td>
                    <td className="px-4 py-3 text-right">{formatBaht(row.cash)}</td>
                    <td className="px-4 py-3 text-right">{formatBaht(row.promptpay)}</td>
                    <td className="px-4 py-3 text-right">{formatBaht(row.online)}</td>
                    <td className="px-4 py-3 text-right font-bold text-[#1F4E46]">
                      {formatBaht(row.totalRevenue)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#EEF5F3] text-[#1F4E46] text-xs font-semibold">
                        {row.occupiedRooms}/{row.totalRooms} ({row.occupancyRate}%)
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
