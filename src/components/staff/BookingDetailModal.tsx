'use client';

import { useEffect, useState } from 'react';
import {
  Banknote,
  Calendar,
  CheckCircle2,
  CreditCard,
  LogIn,
  LogOut,
  Phone,
  QrCode,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { formatBaht, formatThaiDate } from '@/lib/pricing';
import type { Booking, BookingStatus, PaymentMethod } from '@/lib/types';

interface BookingDetailModalProps {
  bookingId: number | null;
  onClose: () => void;
  onUpdated: () => void;
}

const STATUS_LABELS: Record<BookingStatus, { text: string; cls: string }> = {
  confirmed: { text: 'ยืนยันแล้ว (รอเช็กอิน)', cls: 'bg-emerald-100 text-emerald-800' },
  checked_in: { text: 'เช็กอินแล้ว (กำลังเข้าพัก)', cls: 'bg-blue-100 text-blue-800' },
  checked_out: { text: 'เช็กเอาต์แล้ว', cls: 'bg-stone-200 text-stone-700' },
  cancelled: { text: 'ยกเลิกแล้ว', cls: 'bg-red-100 text-red-800' },
  no_show: { text: 'ไม่มาเช็กอิน (No-show)', cls: 'bg-amber-100 text-amber-800' },
};

const METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'เงินสด',
  promptpay: 'PromptPay',
  online: 'ออนไลน์',
};

export function BookingDetailModal({
  bookingId,
  onClose,
  onUpdated,
}: BookingDetailModalProps) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [payNote, setPayNote] = useState('');
  const [error, setError] = useState('');

  const fetchBooking = async (id: number) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/staff/bookings/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'โหลดข้อมูลไม่สำเร็จ');
      setBooking(data.booking);
      const rem = Math.max(0, data.booking.total_price - data.booking.paid_amount);
      setPayAmount(rem > 0 ? String(rem) : '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (bookingId) {
      fetchBooking(bookingId);
    } else {
      setBooking(null);
    }
  }, [bookingId]);

  if (!bookingId) return null;

  const updateStatus = async (status: BookingStatus) => {
    if (!booking) return;
    setActionLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/staff/bookings/${booking.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_status: status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'อัปเดตไม่สำเร็จ');
      setBooking(data.booking);
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setActionLoading(false);
    }
  };

  const recordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || !payAmount) return;
    setActionLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/staff/bookings/${booking.id}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(payAmount),
          method: payMethod,
          note: payNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'บันทึกการรับเงินไม่สำเร็จ');
      setBooking(data.booking);
      const rem = Math.max(0, data.booking.total_price - data.booking.paid_amount);
      setPayAmount(rem > 0 ? String(rem) : '');
      setPayNote('');
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setActionLoading(false);
    }
  };

  const remaining = booking ? Math.max(0, booking.total_price - booking.paid_amount) : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-end"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg h-full overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#E7E2D8] px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-[#78716C]">รายละเอียดการจอง</div>
            <div className="font-bold text-lg text-[#1F4E46]">
              {booking?.booking_code || 'กำลังโหลด...'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#F3EFE8] hover:bg-[#E7E2D8] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 flex-1">
          {loading && <div className="text-center py-10 text-sm text-[#78716C]">กำลังโหลด...</div>}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
              {error}
            </div>
          )}

          {booking && (
            <>
              {/* Status & Quick Check-in / Check-out */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                      STATUS_LABELS[booking.booking_status].cls
                    }`}
                  >
                    {STATUS_LABELS[booking.booking_status].text}
                  </span>
                  <span className="text-xs text-[#78716C]">
                    ช่องทาง:{' '}
                    {booking.source === 'web'
                      ? 'เว็บจองออนไลน์'
                      : booking.source === 'walk_in'
                      ? 'Walk-in'
                      : 'โทรศัพท์'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {booking.booking_status === 'confirmed' && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => updateStatus('checked_in')}
                      className="h-12 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      เช็กอิน (Check-in)
                    </button>
                  )}

                  {booking.booking_status === 'checked_in' && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => updateStatus('checked_out')}
                      className="h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer col-span-2"
                    >
                      <LogOut className="w-4 h-4" />
                      เช็กเอาต์ (Check-out) · ตั้งห้องรอทำความสะอาด
                    </button>
                  )}

                  {booking.booking_status === 'confirmed' && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => updateStatus('cancelled')}
                      className="h-12 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      ยกเลิก / No-show
                    </button>
                  )}
                </div>
              </div>

              {/* Room & Guest Info */}
              <div className="bg-[#FAF8F5] rounded-2xl border border-[#E7E2D8] p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base text-[#1C1917]">
                    ห้อง {booking.room_number} · {booking.room_type_name}
                  </span>
                  <span className="text-xs font-medium bg-white px-2.5 py-1 rounded-lg border border-[#E7E2D8]">
                    {booking.nights} คืน · {booking.guests_count} ท่าน
                  </span>
                </div>
                <div className="text-xs text-[#57534E] flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#1F4E46]" />
                  {formatThaiDate(booking.check_in)} – {formatThaiDate(booking.check_out)}
                </div>
                <div className="border-t border-[#EAE5DC] pt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#78716C]" />
                    <span className="font-medium text-[#1C1917]">{booking.guest_name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#78716C]" />
                    <span>{booking.guest_phone}</span>
                  </div>
                </div>
                {booking.special_requests && (
                  <div className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-2.5">
                    <strong>คำขอพิเศษ:</strong> {booking.special_requests}
                  </div>
                )}
              </div>

              {/* Payment Summary */}
              <div className="bg-white rounded-2xl border border-[#E7E2D8] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-[#1C1917]">สรุปการชำระเงิน</h3>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      booking.payment_status === 'paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : booking.payment_status === 'partial'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {booking.payment_status === 'paid'
                      ? 'ชำระครบแล้ว'
                      : booking.payment_status === 'partial'
                      ? 'ชำระบางส่วน'
                      : 'ยังไม่ชำระ'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-[#FAF8F5] rounded-xl p-2.5">
                    <div className="text-[11px] text-[#78716C]">ยอดรวม</div>
                    <div className="font-bold text-sm">{formatBaht(booking.total_price)}</div>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-2.5">
                    <div className="text-[11px] text-emerald-700">ชำระแล้ว</div>
                    <div className="font-bold text-sm text-emerald-800">
                      {formatBaht(booking.paid_amount)}
                    </div>
                  </div>
                  <div className="bg-amber-50 rounded-xl p-2.5">
                    <div className="text-[11px] text-amber-800">คงเหลือ</div>
                    <div className="font-bold text-sm text-amber-900">{formatBaht(remaining)}</div>
                  </div>
                </div>

                {/* Record Payment Form */}
                <form onSubmit={recordPayment} className="pt-3 border-t border-[#F0ECE4] space-y-3">
                  <div className="text-xs font-semibold text-[#1C1917]">บันทึกการรับเงินเพิ่ม</div>

                  <div className="grid grid-cols-3 gap-2">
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
                          className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                            payMethod === m.id
                              ? 'border-[#1F4E46] bg-[#EEF5F3] text-[#1F4E46]'
                              : 'border-[#DDD6CA] text-[#57534E]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      required
                      placeholder="จำนวนเงิน (บาท)"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="flex-1 h-11 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm font-medium"
                    />
                    {remaining > 0 && (
                      <button
                        type="button"
                        onClick={() => setPayAmount(String(remaining))}
                        className="px-3 h-11 rounded-xl bg-[#F3EFE8] text-xs font-medium text-[#57534E] hover:bg-[#E7E2D8] cursor-pointer"
                      >
                        เต็มยอดค้าง
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    placeholder="หมายเหตุ (เช่น รับเงินสดตอนเช็กอิน)"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-xs"
                  />

                  <button
                    type="submit"
                    disabled={actionLoading || !payAmount}
                    className="w-full h-11 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    บันทึกการรับเงิน
                  </button>
                </form>

                {/* Payment History */}
                {booking.payments && booking.payments.length > 0 && (
                  <div className="pt-3 border-t border-[#F0ECE4] space-y-2">
                    <div className="text-xs font-semibold text-[#57534E]">ประวัติการรับเงิน</div>
                    {booking.payments.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between text-xs bg-[#FAF8F5] px-3 py-2 rounded-xl"
                      >
                        <div>
                          <span className="font-semibold text-[#1C1917]">
                            {METHOD_LABELS[p.method]}
                          </span>
                          {p.note && <span className="text-[#78716C]"> · {p.note}</span>}
                          <div className="text-[10px] text-[#78716C]">
                            {p.paid_at} ({p.recorded_by})
                          </div>
                        </div>
                        <span className="font-bold text-emerald-700">+{formatBaht(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
