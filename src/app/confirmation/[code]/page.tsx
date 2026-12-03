import Link from 'next/link';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Home,
  Phone,
  Receipt,
  User,
} from 'lucide-react';
import { BookingPdfDownload } from '@/components/BookingPdfDownload';
import { GuestHeader } from '@/components/GuestHeader';
import { getBookingByCode, getHotelSettings } from '@/lib/db';
import { formatBaht, formatThaiDate } from '@/lib/pricing';
import type { PaymentOption } from '@/lib/types';

export const dynamic = 'force-dynamic';

const PAYMENT_OPTION_LABELS: Record<PaymentOption, string> = {
  pay_at_hotel_standard: 'จ่ายที่โรงแรม (Option A — ไม่ต้องชำระล่วงหน้า)',
  pay_at_hotel_deposit: 'จ่ายที่โรงแรม (Option B — มัดจำ 50% แล้ว)',
  online_card: 'จ่ายออนไลน์ด้วยบัตรเครดิต/เดบิต (Option C)',
  online_promptpay: 'จ่ายออนไลน์ด้วย PromptPay QR (Option C)',
};

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [booking, settings] = await Promise.all([
    getBookingByCode(decodeURIComponent(code)),
    getHotelSettings(),
  ]);

  if (!booking) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
        <GuestHeader initialSettings={settings} />
        <main className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="text-xl font-bold text-[#1C1917]">ไม่พบข้อมูลการจองนี้</h1>
          <p className="text-sm text-[#57534E]">
            กรุณาตรวจสอบเลขการจอง หรือค้นหาใหม่ที่หน้าจัดการการจอง
          </p>
          <Link
            href="/manage"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F4E46] text-white text-sm font-semibold"
          >
            ไปหน้าจัดการการจอง
          </Link>
        </main>
      </div>
    );
  }

  const remaining = Math.max(0, booking.total_price - booking.paid_amount);

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      <GuestHeader initialSettings={settings} />

      <main className="max-w-2xl mx-auto w-full px-4 py-6 sm:py-10 space-y-5">
        {/* Success Hero Card */}
        <div className="bg-white rounded-3xl border border-[#E7E2D8] p-6 text-center shadow-xs">
          <div className="w-14 h-14 rounded-full bg-[#E6F4EE] text-[#1F4E46] flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">ยืนยันการจองสำเร็จ!</h1>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            ขอบคุณที่เลือกพักกับ {settings.name} กรุณาเก็บเลขการจองไว้แสดงตอนเช็กอิน
          </p>

          <div className="mt-4 inline-block bg-[#FAF8F5] border-2 border-dashed border-[#1F4E46]/40 rounded-2xl px-6 py-3">
            <div className="text-[11px] text-[#78716C] uppercase tracking-wider">เลขการจอง</div>
            <div className="text-2xl font-bold tracking-wide text-[#1F4E46] mt-0.5 select-all">
              {booking.booking_code}
            </div>
          </div>

          <div className="mt-5 max-w-md mx-auto">
            <BookingPdfDownload booking={booking} settings={settings} />
          </div>
        </div>

        {/* Auto-cancel warning for Option A */}
        {booking.auto_cancel_time && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-amber-950 space-y-1">
              <div className="font-bold">เงื่อนไขสำคัญสำหรับการชำระที่โรงแรม (Option A)</div>
              <p>
                กรุณาเช็กอินก่อนเวลา <strong>{booking.auto_cancel_time} น.</strong> ของวันที่{' '}
                <strong>{formatThaiDate(booking.check_in)}</strong>{' '}
                ไม่เช่นนั้นการจองจะถูกยกเลิกอัตโนมัติ หากคาดว่าจะมาถึงช้ากว่าเวลาดังกล่าว กรุณาโทรแจ้งโรงแรมที่{' '}
                {settings.phone}
              </p>
            </div>
          </div>
        )}

        {/* Booking Details Summary */}
        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5 space-y-4">
          <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#1F4E46]" />
            สรุปรายละเอียดการจอง
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="bg-[#FAF8F5] rounded-xl p-3 border border-[#ECE7DE]">
              <div className="text-[11px] text-[#78716C]">ประเภทห้องพัก</div>
              <div className="font-semibold text-[#1C1917] mt-0.5">{booking.room_type_name}</div>
              <div className="text-xs text-[#1F4E46] mt-0.5">
                หมายเลขห้องที่จัดสรร: ห้อง {booking.room_number}
              </div>
            </div>

            <div className="bg-[#FAF8F5] rounded-xl p-3 border border-[#ECE7DE]">
              <div className="text-[11px] text-[#78716C] flex items-center gap-1">
                <Calendar className="w-3 h-3" /> วันเข้าพัก – วันเช็กเอาต์
              </div>
              <div className="font-semibold text-[#1C1917] mt-0.5">
                {formatThaiDate(booking.check_in)} – {formatThaiDate(booking.check_out)}
              </div>
              <div className="text-xs text-[#57534E] mt-0.5">
                {booking.nights} คืน · ผู้เข้าพัก {booking.guests_count} ท่าน
              </div>
            </div>
          </div>

          <div className="border-t border-[#F0ECE4] pt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-[#57534E] inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-[#78716C]" /> ผู้เข้าพัก
              </span>
              <span className="font-medium text-[#1C1917]">{booking.guest_name}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#57534E] inline-flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-[#78716C]" /> เบอร์โทรศัพท์
              </span>
              <span className="font-medium text-[#1C1917]">{booking.guest_phone}</span>
            </div>
            {booking.guest_email && (
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">อีเมล</span>
                <span className="font-medium text-[#1C1917]">{booking.guest_email}</span>
              </div>
            )}
            {booking.special_requests && (
              <div className="flex justify-between gap-2">
                <span className="text-[#57534E]">คำขอพิเศษ</span>
                <span className="font-medium text-[#1C1917] text-right">
                  {booking.special_requests}
                </span>
              </div>
            )}
          </div>

          <div className="border-t border-[#F0ECE4] pt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-[#57534E]">วิธีชำระเงิน</span>
              <span className="font-medium text-[#1C1917] text-right">
                {PAYMENT_OPTION_LABELS[booking.payment_option]}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#57534E]">ราคารวมสุทธิ</span>
              <span className="font-bold text-[#1C1917]">{formatBaht(booking.total_price)}</span>
            </div>
            {(booking.member_discount || 0) > 0 && (
              <div className="flex justify-between gap-2 text-emerald-700">
                <span>ส่วนลดสมาชิก</span>
                <span className="font-semibold">-{formatBaht(booking.member_discount || 0)}</span>
              </div>
            )}
            {(booking.points_earned || 0) > 0 && (
              <div className="flex justify-between gap-2 text-[#B88A44]">
                <span>แต้มสะสมที่ได้รับ</span>
                <span className="font-semibold">+{booking.points_earned} แต้ม</span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-[#57534E]">ชำระแล้ว</span>
              <span className="font-semibold text-emerald-700">
                {formatBaht(booking.paid_amount)}
              </span>
            </div>
            {remaining > 0 && (
              <div className="flex justify-between gap-2 pt-1 border-t border-dashed border-[#E7E2D8]">
                <span className="font-semibold text-[#1C1917]">ยอดค้างชำระที่โรงแรม</span>
                <span className="font-bold text-[#B88A44]">{formatBaht(remaining)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Check-in & Cancellation Policies */}
        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-5 space-y-2 text-xs text-[#57534E]">
          <div className="font-bold text-sm text-[#1C1917] flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#1F4E46]" />
            เงื่อนไขการเข้าพักและการยกเลิก
          </div>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              เวลาเช็กอินตั้งแต่ {settings.check_in_time} น. และเช็กเอาต์ไม่เกิน{' '}
              {settings.check_out_time} น.
            </li>
            <li>
              กรณีเลือกชำระที่โรงแรมแบบไม่มีมัดจำ ต้องเช็กอินก่อน 18:00 น.
              มิฉะนั้นระบบขอสงวนสิทธิ์ยกเลิกการจองอัตโนมัติ
            </li>
            <li>
              สามารถดูหรือยกเลิกการจองด้วยตนเองได้ที่หน้า &ldquo;จัดการการจอง&rdquo; โดยใช้เลขการจองและเบอร์โทร
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/manage"
            className="h-11 rounded-xl border border-[#1F4E46] text-[#1F4E46] font-semibold text-sm flex items-center justify-center hover:bg-[#EEF5F3] transition"
          >
            จัดการ / ยกเลิกการจอง
          </Link>
          <Link
            href="/"
            className="h-11 rounded-xl bg-[#1F4E46] text-white font-semibold text-sm flex items-center justify-center gap-1.5 hover:bg-[#163A34] transition"
          >
            <Home className="w-4 h-4" />
            กลับสู่หน้าแรก
          </Link>
        </div>
      </main>
    </div>
  );
}
