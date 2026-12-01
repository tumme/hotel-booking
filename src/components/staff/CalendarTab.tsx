'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Wrench } from 'lucide-react';
import { addDays, formatThaiShortDate, getDayOfWeek, getTodayISO } from '@/lib/pricing';
import type { Booking, HolidayPeriod, Room } from '@/lib/types';

interface CalendarData {
  startDate: string;
  dates: string[];
  rooms: Room[];
  holidays: HolidayPeriod[];
  bookings: Booking[];
}

const THAI_DAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export function CalendarTab({
  refreshKey,
  onSelectBooking,
  onQuickWalkIn,
}: {
  refreshKey: number;
  onSelectBooking: (id: number) => void;
  onQuickWalkIn: (room: Room, date: string) => void;
}) {
  const today = getTodayISO();
  const [startDate, setStartDate] = useState(addDays(today, -1));
  const [days, setDays] = useState(14);
  const [data, setData] = useState<CalendarData | null>(null);

  useEffect(() => {
    fetch(`/api/staff/calendar?startDate=${encodeURIComponent(startDate)}&days=${days}`)
      .then((r) => r.json())
      .then((d) => setData(d));
  }, [startDate, days, refreshKey]);

  const isHoliday = (d: string) =>
    data?.holidays.some((h) => d >= h.start_date && d <= h.end_date) || false;

  const getBarColor = (b: Booking) => {
    if (b.booking_status === 'checked_in') return 'bg-blue-600 text-white';
    if (b.booking_status === 'checked_out') return 'bg-stone-400 text-white';
    if (b.payment_status === 'unpaid') return 'bg-amber-500 text-white';
    return 'bg-[#1F4E46] text-white';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
            ปฏิทินห้องพัก (15 ห้อง)
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E]">
            แตะแถบสีเพื่อดูรายละเอียด/เช็กอิน หรือแตะช่องว่างเพื่อจอง Walk-in
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#DDD6CA] bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setStartDate(addDays(startDate, -7))}
              className="h-10 px-3 hover:bg-[#F3EFE8] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setStartDate(addDays(today, -1))}
              className="h-10 px-3 text-xs font-semibold border-x border-[#DDD6CA] hover:bg-[#F3EFE8] cursor-pointer"
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={() => setStartDate(addDays(startDate, 7))}
              className="h-10 px-3 hover:bg-[#F3EFE8] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-10 px-3 rounded-xl border border-[#DDD6CA] bg-white text-xs font-semibold"
          >
            <option value={7}>แสดง 7 วัน</option>
            <option value={14}>แสดง 14 วัน</option>
          </select>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#57534E]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#1F4E46]" /> ยืนยันแล้ว (ชำระแล้ว/มัดจำ)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-500" /> ยืนยันแล้ว (จ่ายที่โรงแรม)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-blue-600" /> เช็กอินแล้ว
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-stone-400" /> เช็กเอาต์แล้ว
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-red-100 border border-red-300" /> ปิดซ่อม
        </span>
      </div>

      {/* Tape Chart Grid */}
      {data && (
        <div className="bg-white rounded-2xl border border-[#E7E2D8] shadow-xs overflow-x-auto">
          <div className="min-w-[820px]">
            {/* Header Row */}
            <div
              className="grid border-b border-[#E7E2D8] bg-[#FAF8F5] sticky top-0 z-10"
              style={{
                gridTemplateColumns: `140px repeat(${data.dates.length}, minmax(56px, 1fr))`,
              }}
            >
              <div className="p-3 text-xs font-bold text-[#57534E] border-r border-[#E7E2D8] sticky left-0 bg-[#FAF8F5] z-20">
                ห้องพัก (15)
              </div>
              {data.dates.map((d) => {
                const dow = getDayOfWeek(d);
                const isWknd = dow === 5 || dow === 6 || dow === 0;
                const isHol = isHoliday(d);
                const isToday = d === today;
                return (
                  <div
                    key={d}
                    className={`p-2 text-center border-r border-[#F0ECE4] text-xs ${
                      isToday
                        ? 'bg-[#EEF5F3] text-[#1F4E46] font-bold'
                        : isHol
                        ? 'bg-rose-50 text-rose-700'
                        : isWknd
                        ? 'bg-amber-50/70 text-amber-900'
                        : 'text-[#57534E]'
                    }`}
                  >
                    <div className="text-[10px]">{THAI_DAYS[dow]}</div>
                    <div className="font-semibold">{formatThaiShortDate(d)}</div>
                  </div>
                );
              })}
            </div>

            {/* 15 Room Rows */}
            {data.rooms.map((room) => {
              const roomBookings = data.bookings.filter((b) => b.room_id === room.id);
              const isMaint = room.status === 'maintenance';

              return (
                <div
                  key={room.id}
                  className="grid border-b border-[#F0ECE4] last:border-b-0 relative"
                  style={{
                    gridTemplateColumns: `140px repeat(${data.dates.length}, minmax(56px, 1fr))`,
                  }}
                >
                  {/* Sticky Room Cell */}
                  <div className="px-3 py-2.5 border-r border-[#E7E2D8] sticky left-0 bg-white z-10 flex items-center justify-between gap-1">
                    <div>
                      <div className="font-bold text-sm text-[#1C1917] flex items-center gap-1.5">
                        {room.room_number}
                        {isMaint && <Wrench className="w-3.5 h-3.5 text-red-500" />}
                      </div>
                      <div className="text-[10px] text-[#78716C] truncate max-w-[95px]">
                        {room.room_type_id === 'standard'
                          ? 'Standard'
                          : room.room_type_id === 'deluxe'
                          ? 'Deluxe'
                          : 'Family'}
                      </div>
                    </div>
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        room.status === 'clean'
                          ? 'bg-emerald-500'
                          : room.status === 'dirty'
                          ? 'bg-amber-400'
                          : 'bg-red-500'
                      }`}
                      title={room.status}
                    />
                  </div>

                  {/* Day Cells */}
                  {data.dates.map((d) => (
                    <button
                      key={d}
                      type="button"
                      disabled={isMaint}
                      onClick={() => onQuickWalkIn(room, d)}
                      className={`h-12 border-r border-[#F0ECE4] transition ${
                        isMaint
                          ? 'bg-red-50/70 cursor-not-allowed'
                          : d === today
                          ? 'bg-[#EEF5F3]/40 hover:bg-[#EEF5F3] cursor-pointer'
                          : 'hover:bg-[#FAF8F5] cursor-pointer'
                      }`}
                      title={
                        isMaint
                          ? 'ห้องปิดซ่อม'
                          : `จอง Walk-in ห้อง ${room.room_number} วันที่ ${d}`
                      }
                    />
                  ))}

                  {/* Overlay Booking Bars */}
                  <div
                    className="absolute inset-y-0 left-[140px] right-0 pointer-events-none grid"
                    style={{
                      gridTemplateColumns: `repeat(${data.dates.length}, minmax(56px, 1fr))`,
                    }}
                  >
                    {roomBookings.map((b) => {
                      const firstDate = data.dates[0];
                      const lastDate = data.dates[data.dates.length - 1];
                      const startIdx = Math.max(
                        0,
                        data.dates.findIndex((d) => d >= b.check_in)
                      );
                      const rawEndIdx = data.dates.findIndex((d) => d >= b.check_out);
                      const endIdx =
                        b.check_out > lastDate
                          ? data.dates.length
                          : rawEndIdx === -1
                          ? data.dates.length
                          : rawEndIdx;

                      if (b.check_out <= firstDate || endIdx <= startIdx) return null;

                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onSelectBooking(b.id)}
                          style={{
                            gridColumn: `${startIdx + 1} / ${endIdx + 1}`,
                          }}
                          className={`pointer-events-auto my-1.5 mx-0.5 px-2.5 rounded-lg text-left text-xs font-medium truncate shadow-xs hover:brightness-110 transition flex items-center gap-1 cursor-pointer ${getBarColor(
                            b
                          )}`}
                          title={`${b.guest_name} (${b.booking_code})`}
                        >
                          <span className="truncate">{b.guest_name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
