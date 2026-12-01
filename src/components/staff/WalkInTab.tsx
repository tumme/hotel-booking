'use client';

import { useEffect, useState } from 'react';
import { Banknote, CheckCircle2, CreditCard, PhoneCall, QrCode, UserPlus } from 'lucide-react';
import { addDays, formatBaht, getTodayISO } from '@/lib/pricing';
import type { BookingSource, PaymentMethod, Room, RoomType } from '@/lib/types';

interface WalkInPreset {
  room?: Room;
  date?: string;
}

export function WalkInTab({
  preset,
  onCreated,
}: {
  preset?: WalkInPreset | null;
  onCreated: (bookingId: number) => void;
}) {
  const today = getTodayISO();
  const [source, setSource] = useState<BookingSource>('walk_in');
  const [checkIn, setCheckIn] = useState(preset?.date || today);
  const [checkOut, setCheckOut] = useState(addDays(preset?.date || today, 1));
  const [roomTypeId, setRoomTypeId] = useState(preset?.room?.room_type_id || 'standard');
  const [roomId, setRoomId] = useState<string>(preset?.room ? String(preset.room.id) : '');
  const [guestsCount, setGuestsCount] = useState(2);

  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [checkInNow, setCheckInNow] = useState((preset?.date || today) === today);
  const [payNow, setPayNow] = useState(true);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');

  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [pricingByType, setPricingByType] = useState<
    Record<string, { nights: number; totalPrice: number; averageNightlyPrice: number }>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successCode, setSuccessCode] = useState('');

  useEffect(() => {
    if (preset?.date) {
      setCheckIn(preset.date);
      setCheckOut(addDays(preset.date, 1));
      setCheckInNow(preset.date === today);
    }
    if (preset?.room) {
      setRoomTypeId(preset.room.room_type_id);
      setRoomId(String(preset.room.id));
    }
  }, [preset, today]);

  useEffect(() => {
    if (!checkIn || !checkOut || checkOut <= checkIn) return;
    fetch(
      `/api/staff/walk-in?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`
    )
      .then((r) => r.json())
      .then((d) => {
        setAvailableRooms(d.availableRooms || []);
        setRoomTypes(d.roomTypes || []);
        setPricingByType(d.pricingByType || {});
      });
  }, [checkIn, checkOut]);

  const roomsForSelectedType = availableRooms.filter((r) => r.room_type_id === roomTypeId);
  const currentPricing = pricingByType[roomTypeId];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccessCode('');
    try {
      const res = await fetch('/api/staff/walk-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomTypeId,
          roomId: roomId ? Number(roomId) : undefined,
          checkIn,
          checkOut,
          guestsCount,
          guestName,
          guestPhone,
          guestEmail,
          specialRequests,
          source,
          checkInNow,
          initialPaymentAmount: payNow && currentPricing ? currentPricing.totalPrice : 0,
          initialPaymentMethod: payMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'บันทึกไม่สำเร็จ');
      setSuccessCode(data.booking.booking_code);
      setGuestName('');
      setGuestPhone('');
      setGuestEmail('');
      setSpecialRequests('');
      onCreated(data.booking.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
          จอง Walk-in / รับจองทางโทรศัพท์
        </h1>
        <p className="text-xs sm:text-sm text-[#57534E]">
          สำหรับพนักงานสร้างการจองให้ลูกค้าที่หน้าเคาน์เตอร์หรือโทรเข้ามาจอง
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
          {error}
        </div>
      )}
      {successCode && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          สร้างการจองสำเร็จ เลขการจอง: <strong>{successCode}</strong>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#E7E2D8] p-5 sm:p-6 space-y-5 shadow-xs"
      >
        {/* Source Toggle */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSource('walk_in')}
            className={`h-12 rounded-xl border-2 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ${
              source === 'walk_in'
                ? 'border-[#1F4E46] bg-[#EEF5F3] text-[#1F4E46]'
                : 'border-[#E7E2D8] text-[#57534E]'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            ลูกค้า Walk-in หน้าเคาน์เตอร์
          </button>
          <button
            type="button"
            onClick={() => setSource('phone')}
            className={`h-12 rounded-xl border-2 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer ${
              source === 'phone'
                ? 'border-[#1F4E46] bg-[#EEF5F3] text-[#1F4E46]'
                : 'border-[#E7E2D8] text-[#57534E]'
            }`}
          >
            <PhoneCall className="w-4 h-4" />
            รับจองทางโทรศัพท์ / LINE
          </button>
        </div>

        {/* Dates & Room */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">วันเช็กอิน</label>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => {
                const v = e.target.value;
                setCheckIn(v);
                if (v >= checkOut) setCheckOut(addDays(v, 1));
              }}
              required
              className="w-full h-11 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">วันเช็กเอาต์</label>
            <input
              type="date"
              min={addDays(checkIn, 1)}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              required
              className="w-full h-11 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">ผู้เข้าพัก</label>
            <select
              value={guestsCount}
              onChange={(e) => setGuestsCount(Number(e.target.value))}
              className="w-full h-11 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} ท่าน
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">ประเภทห้อง</label>
            <select
              value={roomTypeId}
              onChange={(e) => {
                setRoomTypeId(e.target.value);
                setRoomId('');
              }}
              className="w-full h-11 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            >
              {roomTypes.map((rt) => {
                const cnt = availableRooms.filter((r) => r.room_type_id === rt.id).length;
                const price = pricingByType[rt.id]?.totalPrice;
                return (
                  <option key={rt.id} value={rt.id}>
                    {rt.name} (ว่าง {cnt} ห้อง{price ? ` · ${formatBaht(price)}` : ''})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              ระบุหมายเลขห้องที่ว่าง
            </label>
            <select
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            >
              <option value="">จัดสรรห้องว่างอัตโนมัติ</option>
              {roomsForSelectedType.map((r) => (
                <option key={r.id} value={r.id}>
                  ห้อง {r.room_number} ({r.status === 'clean' ? 'สะอาด' : 'รอทำความสะอาด'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Guest Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F0ECE4]">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              ชื่อ-นามสกุลลูกค้า *
            </label>
            <input
              type="text"
              required
              placeholder="ชื่อลูกค้า"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              เบอร์โทรศัพท์ *
            </label>
            <input
              type="tel"
              required
              placeholder="08X-XXX-XXXX"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              คำขอพิเศษ / หมายเหตุ
            </label>
            <input
              type="text"
              placeholder="เช่น ขอเตียงเสริม หรือเข้าพักดึก"
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
        </div>

        {/* Immediate Check-in & Payment */}
        <div className="bg-[#FAF8F5] rounded-2xl p-4 border border-[#E7E2D8] space-y-3">
          <label className="flex items-center gap-2.5 text-sm font-medium text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={checkInNow}
              onChange={(e) => setCheckInNow(e.target.checked)}
              className="w-4 h-4 accent-[#1F4E46]"
            />
            เช็กอินเข้าพักทันที (ตั้งสถานะเป็นเช็กอินแล้ว)
          </label>

          <label className="flex items-center gap-2.5 text-sm font-medium text-[#1C1917] cursor-pointer">
            <input
              type="checkbox"
              checked={payNow}
              onChange={(e) => setPayNow(e.target.checked)}
              className="w-4 h-4 accent-[#1F4E46]"
            />
            รับชำระเงินทันทีเต็มจำนวน{' '}
            {currentPricing ? `(${formatBaht(currentPricing.totalPrice)})` : ''}
          </label>

          {payNow && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              {(
                [
                  { id: 'cash', label: 'เงินสด', icon: Banknote },
                  { id: 'promptpay', label: 'PromptPay', icon: QrCode },
                  { id: 'online', label: 'ออนไลน์', icon: CreditCard },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPayMethod(m.id)}
                    className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      payMethod === m.id
                        ? 'border-[#1F4E46] bg-white text-[#1F4E46]'
                        : 'border-[#DDD6CA] text-[#57534E]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 pt-2">
          <div>
            <div className="text-xs text-[#78716C]">
              ยอดรวม ({currentPricing?.nights || 1} คืน)
            </div>
            <div className="text-2xl font-bold text-[#1F4E46]">
              {currentPricing ? formatBaht(currentPricing.totalPrice) : '-'}
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting || roomsForSelectedType.length === 0}
            className="px-7 h-12 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] disabled:opacity-50 text-white font-semibold text-sm cursor-pointer"
          >
            {submitting
              ? 'กำลังบันทึก...'
              : roomsForSelectedType.length === 0
              ? 'ห้องประเภทนี้เต็ม'
              : 'บันทึกการจอง Walk-in'}
          </button>
        </div>
      </form>
    </div>
  );
}
