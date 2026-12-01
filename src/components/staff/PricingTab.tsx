'use client';

import { useEffect, useState } from 'react';
import { CalendarHeart, Check, Plus, Save, Trash2 } from 'lucide-react';
import { formatThaiDate } from '@/lib/pricing';
import type { HolidayPeriod, RoomType } from '@/lib/types';

export function PricingTab() {
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [holidays, setHolidays] = useState<HolidayPeriod[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  // New holiday form
  const [holName, setHolName] = useState('');
  const [holStart, setHolStart] = useState('');
  const [holEnd, setHolEnd] = useState('');

  useEffect(() => {
    fetch('/api/staff/pricing')
      .then((r) => r.json())
      .then((d) => {
        setRoomTypes(d.roomTypes || []);
        setHolidays(d.holidays || []);
      });
  }, []);

  const updateLocal = (id: string, field: keyof RoomType, value: string | number) => {
    setRoomTypes((prev) =>
      prev.map((rt) => (rt.id === id ? { ...rt, [field]: value } : rt))
    );
  };

  const saveRoomType = async (rt: RoomType) => {
    setSavingId(rt.id);
    try {
      const res = await fetch(`/api/staff/pricing/room-types/${rt.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: rt.name,
          size_sqm: rt.size_sqm,
          bed_type: rt.bed_type,
          max_guests: rt.max_guests,
          weekday_price: rt.weekday_price,
          weekend_price: rt.weekend_price,
          holiday_price: rt.holiday_price,
        }),
      });
      if (res.ok) {
        setSavedId(rt.id);
        setTimeout(() => setSavedId(null), 2000);
      }
    } finally {
      setSavingId(null);
    }
  };

  const addHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/staff/pricing/holidays', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: holName,
        start_date: holStart,
        end_date: holEnd,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setHolidays(data.holidays || []);
      setHolName('');
      setHolStart('');
      setHolEnd('');
    }
  };

  const deleteHoliday = async (id: number) => {
    const res = await fetch(`/api/staff/pricing/holidays/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      setHolidays(data.holidays || []);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">จัดการราคาและประเภทห้อง</h1>
        <p className="text-xs sm:text-sm text-[#57534E]">
          ตั้งราคาวันธรรมดา (จ.–พฤ.), วันหยุด (ศ.–อา.) และช่วงเทศกาล ราคาจะอัปเดตหน้าเว็บจองลูกค้าทันที
        </p>
      </div>

      {/* Room Types Pricing Cards */}
      <div className="space-y-4">
        {roomTypes.map((rt) => (
          <div
            key={rt.id}
            className="bg-white rounded-2xl border border-[#E7E2D8] p-5 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={rt.images[0]}
                  alt={rt.name}
                  className="w-16 h-16 rounded-xl object-cover"
                />
                <div>
                  <div className="text-xs font-medium text-[#B88A44]">{rt.name_en}</div>
                  <input
                    type="text"
                    value={rt.name}
                    onChange={(e) => updateLocal(rt.id, 'name', e.target.value)}
                    className="font-bold text-base text-[#1C1917] bg-transparent border-b border-transparent focus:border-[#1F4E46] focus:outline-none"
                  />
                  <div className="text-xs text-[#78716C] mt-0.5">
                    {rt.size_sqm} ตร.ม. · สูงสุด {rt.max_guests} ท่าน · {rt.bed_type}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={savingId === rt.id}
                onClick={() => saveRoomType(rt)}
                className="h-10 px-4 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {savedId === rt.id ? (
                  <>
                    <Check className="w-4 h-4" /> บันทึกแล้ว
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" /> บันทึกการเปลี่ยนแปลง
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-[#FAF8F5] rounded-xl p-3 border border-[#ECE7DE]">
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  ราคาวันธรรมดา (จ.–พฤ.)
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-sm font-bold text-[#78716C]">฿</span>
                  <input
                    type="number"
                    min={0}
                    value={rt.weekday_price}
                    onChange={(e) => updateLocal(rt.id, 'weekday_price', Number(e.target.value))}
                    className="w-full h-9 px-2 rounded-lg bg-white border border-[#DDD6CA] font-bold text-sm"
                  />
                </div>
              </div>

              <div className="bg-amber-50/60 rounded-xl p-3 border border-amber-200">
                <label className="block text-xs font-medium text-amber-900 mb-1">
                  ราคาวันหยุด (ศ.–อา.)
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-sm font-bold text-amber-800">฿</span>
                  <input
                    type="number"
                    min={0}
                    value={rt.weekend_price}
                    onChange={(e) => updateLocal(rt.id, 'weekend_price', Number(e.target.value))}
                    className="w-full h-9 px-2 rounded-lg bg-white border border-amber-300 font-bold text-sm"
                  />
                </div>
              </div>

              <div className="bg-rose-50/60 rounded-xl p-3 border border-rose-200">
                <label className="block text-xs font-medium text-rose-900 mb-1">
                  ราคาช่วงเทศกาล / วันหยุดพิเศษ
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-sm font-bold text-rose-800">฿</span>
                  <input
                    type="number"
                    min={0}
                    value={rt.holiday_price}
                    onChange={(e) => updateLocal(rt.id, 'holiday_price', Number(e.target.value))}
                    className="w-full h-9 px-2 rounded-lg bg-white border border-rose-300 font-bold text-sm"
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Holiday Periods Section */}
      <section className="bg-white rounded-2xl border border-[#E7E2D8] p-5 shadow-xs space-y-4">
        <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
          <CalendarHeart className="w-5 h-5 text-rose-600" />
          กำหนดช่วงเทศกาล (ใช้เรทราคาเทศกาลอัตโนมัติ)
        </h2>

        <form onSubmit={addHoliday} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs text-[#57534E] mb-1">ชื่อเทศกาล / ช่วงพิเศษ</label>
            <input
              type="text"
              required
              placeholder="เช่น เทศกาลสงกรานต์"
              value={holName}
              onChange={(e) => setHolName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs text-[#57534E] mb-1">วันเริ่มต้น</label>
            <input
              type="date"
              required
              value={holStart}
              onChange={(e) => setHolStart(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs text-[#57534E] mb-1">วันสิ้นสุด</label>
            <input
              type="date"
              required
              min={holStart}
              value={holEnd}
              onChange={(e) => setHolEnd(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white flex items-center justify-center cursor-pointer"
              title="เพิ่มช่วงเทศกาล"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </form>

        <div className="divide-y divide-[#F0ECE4]">
          {holidays.map((h) => (
            <div key={h.id} className="py-3 flex items-center justify-between gap-2 text-sm">
              <div>
                <div className="font-semibold text-[#1C1917]">{h.name}</div>
                <div className="text-xs text-[#78716C]">
                  {formatThaiDate(h.start_date)} – {formatThaiDate(h.end_date)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteHoliday(h.id)}
                className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                title="ลบ"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
