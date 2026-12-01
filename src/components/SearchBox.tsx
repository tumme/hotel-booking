'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Search, Users } from 'lucide-react';
import { addDays, getTodayISO } from '@/lib/pricing';

interface SearchBoxProps {
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
  compact?: boolean;
}

export function SearchBox({
  initialCheckIn,
  initialCheckOut,
  initialGuests = 2,
  compact = false,
}: SearchBoxProps) {
  const router = useRouter();
  const today = getTodayISO();
  const [checkIn, setCheckIn] = useState(initialCheckIn || today);
  const [checkOut, setCheckOut] = useState(initialCheckOut || addDays(today, 2));
  const [guests, setGuests] = useState(initialGuests);

  const handleCheckInChange = (val: string) => {
    setCheckIn(val);
    if (val >= checkOut) {
      setCheckOut(addDays(val, 1));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      checkIn,
      checkOut,
      guests: String(guests),
    });
    router.push(`/search?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-2xl shadow-lg border border-[#E7E2D8] ${
        compact ? 'p-3 sm:p-4' : 'p-4 sm:p-6'
      }`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-4">
          <label className="flex items-center gap-1.5 text-xs font-medium text-[#57534E] mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#1F4E46]" />
            วันเช็กอิน
          </label>
          <input
            type="date"
            min={today}
            value={checkIn}
            onChange={(e) => handleCheckInChange(e.target.value)}
            required
            className="w-full h-11 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm font-medium text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
          />
        </div>

        <div className="sm:col-span-4">
          <label className="flex items-center gap-1.5 text-xs font-medium text-[#57534E] mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#1F4E46]" />
            วันเช็กเอาต์
          </label>
          <input
            type="date"
            min={addDays(checkIn, 1)}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            required
            className="w-full h-11 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm font-medium text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="flex items-center gap-1.5 text-xs font-medium text-[#57534E] mb-1.5">
            <Users className="w-3.5 h-3.5 text-[#1F4E46]" />
            ผู้เข้าพัก
          </label>
          <select
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="w-full h-11 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm font-medium text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
          >
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n} ท่าน
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="w-full h-11 px-4 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>ค้นหา</span>
          </button>
        </div>
      </div>
    </form>
  );
}
