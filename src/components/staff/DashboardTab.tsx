'use client';

import { useEffect, useState } from 'react';
import {
  BedDouble,
  DoorOpen,
  LogIn,
  LogOut,
  Percent,
  Phone,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { formatBaht, formatThaiDate, getTodayISO } from '@/lib/pricing';
import type { Booking } from '@/lib/types';

interface DashboardData {
  date: string;
  stats: {
    totalRooms: number;
    occupiedCount: number;
    availableRooms: number;
    maintenanceRooms: number;
    dirtyRooms: number;
    occupancyRate: number;
    arrivalsCount: number;
    departuresCount: number;
    todayRevenue: number;
  };
  arrivals: Booking[];
  departures: Booking[];
}

export function DashboardTab({
  refreshKey,
  onSelectBooking,
}: {
  refreshKey: number;
  onSelectBooking: (id: number) => void;
}) {
  const [date, setDate] = useState(getTodayISO());
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetch(`/api/staff/dashboard?date=${encodeURIComponent(date)}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, refreshKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">Dashboard ประจำวัน</h1>
          <p className="text-xs sm:text-sm text-[#57534E]">
            ภาพรวมการเข้าพักวันที่ {formatThaiDate(date)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-10 px-3 rounded-xl border border-[#DDD6CA] bg-white text-sm font-medium"
          />
          <button
            type="button"
            onClick={load}
            className="h-10 w-10 rounded-xl bg-white border border-[#DDD6CA] flex items-center justify-center hover:bg-[#F3EFE8] cursor-pointer"
            title="รีเฟรช"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl p-4 border border-[#E7E2D8] shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>เข้าพักวันนี้</span>
                <LogIn className="w-4 h-4 text-[#1F4E46]" />
              </div>
              <div className="text-3xl font-bold text-[#1C1917] mt-2">
                {data.stats.arrivalsCount}
              </div>
              <div className="text-[11px] text-[#78716C] mt-0.5">รายการเช็กอิน</div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E7E2D8] shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>เช็กเอาต์วันนี้</span>
                <LogOut className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-3xl font-bold text-[#1C1917] mt-2">
                {data.stats.departuresCount}
              </div>
              <div className="text-[11px] text-[#78716C] mt-0.5">รายการออกวันนี้</div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E7E2D8] shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>ห้องว่างวันนี้</span>
                <DoorOpen className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-bold text-emerald-700 mt-2">
                {data.stats.availableRooms}
              </div>
              <div className="text-[11px] text-[#78716C] mt-0.5">
                จาก {data.stats.totalRooms} ห้อง (ปิดซ่อม {data.stats.maintenanceRooms})
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E7E2D8] shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>อัตราเข้าพัก</span>
                <Percent className="w-4 h-4 text-[#B88A44]" />
              </div>
              <div className="text-3xl font-bold text-[#1F4E46] mt-2">
                {data.stats.occupancyRate}%
              </div>
              <div className="text-[11px] text-[#78716C] mt-0.5">
                พักอยู่ {data.stats.occupiedCount} / {data.stats.totalRooms} ห้อง
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E7E2D8] shadow-xs col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>รับเงินวันนี้</span>
                <Wallet className="w-4 h-4 text-[#1F4E46]" />
              </div>
              <div className="text-2xl font-bold text-[#1C1917] mt-2">
                {formatBaht(data.stats.todayRevenue)}
              </div>
              <div className="text-[11px] text-[#78716C] mt-0.5">
                รอทำความสะอาด {data.stats.dirtyRooms} ห้อง
              </div>
            </div>
          </div>

          {/* Arrivals & Departures Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Arrivals */}
            <section className="bg-white rounded-2xl border border-[#E7E2D8] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#F0ECE4] flex items-center justify-between">
                <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
                  <LogIn className="w-4 h-4 text-[#1F4E46]" />
                  รายชื่อลูกค้าที่จะมาถึงวันนี้ ({data.arrivals.length})
                </h2>
              </div>
              <div className="divide-y divide-[#F0ECE4]">
                {data.arrivals.length === 0 && (
                  <div className="p-6 text-center text-sm text-[#78716C]">
                    ไม่มีรายการเข้าพักในวันนี้
                  </div>
                )}
                {data.arrivals.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBooking(b.id)}
                    className="w-full p-4 hover:bg-[#FAF8F5] text-left flex items-center justify-between gap-3 transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#1F4E46] text-white text-xs font-bold">
                          ห้อง {b.room_number}
                        </span>
                        <span className="font-semibold text-sm text-[#1C1917] truncate">
                          {b.guest_name}
                        </span>
                      </div>
                      <div className="text-xs text-[#57534E] mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        <span>{b.room_type_name}</span>
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {b.guest_phone}
                        </span>
                        <span>{b.nights} คืน</span>
                      </div>
                      {b.auto_cancel_time && b.booking_status === 'confirmed' && (
                        <div className="text-[11px] text-amber-700 mt-1">
                          เช็กอินก่อน {b.auto_cancel_time} น. (จ่ายที่โรงแรม)
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                          b.booking_status === 'checked_in'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {b.booking_status === 'checked_in' ? 'เช็กอินแล้ว' : 'รอเช็กอิน'}
                      </span>
                      <div className="text-xs font-semibold text-[#57534E]">
                        {b.payment_status === 'paid'
                          ? 'ชำระครบ'
                          : `ค้าง ${formatBaht(b.total_price - b.paid_amount)}`}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Departures */}
            <section className="bg-white rounded-2xl border border-[#E7E2D8] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#F0ECE4] flex items-center justify-between">
                <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
                  <LogOut className="w-4 h-4 text-blue-600" />
                  รายชื่อเช็กเอาต์วันนี้ ({data.departures.length})
                </h2>
              </div>
              <div className="divide-y divide-[#F0ECE4]">
                {data.departures.length === 0 && (
                  <div className="p-6 text-center text-sm text-[#78716C]">
                    ไม่มีรายการเช็กเอาต์ในวันนี้
                  </div>
                )}
                {data.departures.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBooking(b.id)}
                    className="w-full p-4 hover:bg-[#FAF8F5] text-left flex items-center justify-between gap-3 transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-stone-700 text-white text-xs font-bold">
                          ห้อง {b.room_number}
                        </span>
                        <span className="font-semibold text-sm text-[#1C1917] truncate">
                          {b.guest_name}
                        </span>
                      </div>
                      <div className="text-xs text-[#57534E] mt-1 flex items-center gap-2">
                        <BedDouble className="w-3.5 h-3.5" />
                        <span>{b.room_type_name}</span>
                        <span>· {b.booking_code}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                          b.booking_status === 'checked_out'
                            ? 'bg-stone-200 text-stone-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {b.booking_status === 'checked_out' ? 'เช็กเอาต์แล้ว' : 'รอเช็กเอาต์'}
                      </span>
                      <div className="text-xs font-semibold text-[#57534E]">
                        {b.payment_status === 'paid'
                          ? 'ชำระครบ'
                          : `ค้าง ${formatBaht(b.total_price - b.paid_amount)}`}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
