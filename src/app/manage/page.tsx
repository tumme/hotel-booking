'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Search,
  XCircle,
} from 'lucide-react';
import { BookingPdfDownload } from '@/components/BookingPdfDownload';
import { GuestHeader } from '@/components/GuestHeader';
import { formatBaht, formatThaiDate } from '@/lib/pricing';
import type { Booking, BookingStatus, HotelSettings } from '@/lib/types';

const STATUS_BADGE: Record<BookingStatus, { label: string; cls: string }> = {
  confirmed: { label: 'ยืนยันการจองแล้ว', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  checked_in: { label: 'เช็กอินแล้ว', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  checked_out: { label: 'เช็กเอาต์แล้ว', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
  cancelled: { label: 'ยกเลิกแล้ว', cls: 'bg-red-50 text-red-700 border-red-200' },
  no_show: { label: 'ไม่มาเช็กอิน (No-show)', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
};

export default function ManageBookingPage() {
  const [bookingCode, setBookingCode] = useState('');
  const [phone, setPhone] = useState('');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [settings, setSettings] = useState<HotelSettings | null>(null);

  useEffect(() => {
    fetch('/api/hotel-settings')
      .then((r) => r.json())
      .then((d) => setSettings(d.settings || null))
      .catch(() => {});
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');
    setConfirmCancel(false);
    try {
      const res = await fetch('/api/bookings/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingCode, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ไม่พบการจอง');
      setBooking(data.booking);
    } catch (err) {
      setBooking(null);
      setError(err instanceof Error ? err.message : 'ไม่พบข้อมูลการจอง');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!booking) return;
    setCancelling(true);
    setError('');
    try {
      const res = await fetch('/api/bookings/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingCode: booking.booking_code, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ไม่สามารถยกเลิกได้');
      setBooking(data.booking);
      setConfirmCancel(false);
      setSuccessMsg('ยกเลิกการจองเรียบร้อยแล้ว');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      <GuestHeader />

      <main className="max-w-xl mx-auto w-full px-4 py-6 sm:py-10 space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">จัดการการจองของคุณ</h1>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            ค้นหาด้วยเลขการจองและเบอร์โทรศัพท์ เพื่อตรวจสอบรายละเอียดหรือยกเลิกการจองด้วยตนเอง
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="bg-white rounded-2xl border border-[#E7E2D8] p-4 sm:p-5 space-y-4 shadow-xs"
        >
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">เลขการจอง</label>
            <input
              type="text"
              required
              placeholder="เช่น BK-20261201-2001"
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              เบอร์โทรศัพท์ที่ใช้จอง
            </label>
            <input
              type="tel"
              required
              placeholder="เช่น 081-999-8877"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'กำลังค้นหา...' : 'ค้นหาการจอง'}</span>
          </button>

          <div className="text-[11px] text-[#78716C] text-center pt-1">
            ตัวอย่างทดสอบ:{' '}
            <button
              type="button"
              onClick={() => {
                setBookingCode('BK-20261201-2001');
                setPhone('081-999-8877');
              }}
              className="text-[#1F4E46] underline cursor-pointer"
            >
              BK-20261201-2001 / 081-999-8877
            </button>
          </div>
        </form>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        {booking && (
          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5 space-y-4 shadow-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-[#78716C]">เลขการจอง</div>
                <div className="text-lg font-bold text-[#1F4E46]">{booking.booking_code}</div>
              </div>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                  STATUS_BADGE[booking.booking_status].cls
                }`}
              >
                {STATUS_BADGE[booking.booking_status].label}
              </span>
            </div>

            <div className="bg-[#FAF8F5] rounded-xl p-3.5 border border-[#ECE7DE] space-y-1.5 text-sm">
              <div className="font-semibold text-[#1C1917]">
                {booking.room_type_name} (ห้อง {booking.room_number})
              </div>
              <div className="text-xs text-[#57534E] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#1F4E46]" />
                {formatThaiDate(booking.check_in)} – {formatThaiDate(booking.check_out)} (
                {booking.nights} คืน · {booking.guests_count} ท่าน)
              </div>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#57534E]">ชื่อผู้เข้าพัก</span>
                <span className="font-medium">{booking.guest_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">เบอร์โทร</span>
                <span className="font-medium">{booking.guest_phone}</span>
              </div>
              {booking.special_requests && (
                <div className="flex justify-between gap-3">
                  <span className="text-[#57534E]">คำขอพิเศษ</span>
                  <span className="font-medium text-right">{booking.special_requests}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#F0ECE4]">
                <span className="text-[#57534E]">ยอดรวม</span>
                <span className="font-bold text-[#1C1917]">{formatBaht(booking.total_price)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534E]">ชำระแล้ว</span>
                <span className="font-semibold text-emerald-700">
                  {formatBaht(booking.paid_amount)}
                </span>
              </div>
            </div>

            {booking.auto_cancel_time && booking.booking_status === 'confirmed' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  กรุณาเช็กอินก่อน {booking.auto_cancel_time} น. ของวันเข้าพัก
                  มิฉะนั้นการจองจะถูกยกเลิกอัตโนมัติ
                </span>
              </div>
            )}

            {settings && booking.booking_status !== 'cancelled' && (
              <div className="pt-2 border-t border-[#F0ECE4]">
                <BookingPdfDownload booking={booking} settings={settings} showPrint={false} />
              </div>
            )}

            {booking.booking_status === 'confirmed' && (
              <div className="pt-2 border-t border-[#F0ECE4]">
                {!confirmCancel ? (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="w-full h-11 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 font-semibold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    ยกเลิกการจองนี้
                  </button>
                ) : (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 space-y-3">
                    <p className="text-xs font-medium text-red-800">
                      ยืนยันการยกเลิกการจอง {booking.booking_code} ใช่หรือไม่?
                      เมื่อยกเลิกแล้วห้องพักจะถูกคืนสู่ระบบทันที
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(false)}
                        className="flex-1 h-10 rounded-xl bg-white border border-[#DDD6CA] text-xs font-semibold text-[#57534E] cursor-pointer"
                      >
                        เก็บการจองไว้
                      </button>
                      <button
                        type="button"
                        disabled={cancelling}
                        onClick={handleCancel}
                        className="flex-1 h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        {cancelling ? 'กำลังยกเลิก...' : 'ยืนยันยกเลิก'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
