'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Crown,
  Lock,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { GuestHeader } from '@/components/GuestHeader';
import { formatBaht, formatThaiDate } from '@/lib/pricing';
import {
  HOTEL_INFO,
  MEMBER_TIERS,
  type Member,
  type NightlyRate,
  type PaymentOption,
  type RoomType,
} from '@/lib/types';

interface SearchResultItem {
  roomType: RoomType;
  availableCount: number;
  nights: number;
  averageNightlyPrice: number;
  totalPrice: number;
  breakdown: NightlyRate[];
}

function BookContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const roomTypeId = searchParams.get('roomTypeId') || '';
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';
  const guests = Math.max(1, Number(searchParams.get('guests') || '2'));

  const [roomData, setRoomData] = useState<SearchResultItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form fields
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [paymentOption, setPaymentOption] = useState<PaymentOption>('pay_at_hotel_standard');

  // Online Card fields (simulated)
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // PromptPay QR
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Active member (for auto-fill & discount)
  const [member, setMember] = useState<Member | null>(null);

  useEffect(() => {
    fetch('/api/member/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.member) {
          setMember(d.member);
          setGuestName((prev) => prev || d.member.full_name || '');
          setGuestPhone((prev) => prev || d.member.phone || '');
          setGuestEmail((prev) => prev || d.member.email || '');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!roomTypeId || !checkIn || !checkOut) {
      setError('ข้อมูลการจองไม่ครบถ้วน กรุณาเลือกห้องใหม่อีกครั้ง');
      setLoading(false);
      return;
    }

    fetch(
      `/api/rooms/search?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}&guests=${guests}`
    )
      .then((r) => r.json())
      .then((data) => {
        const match = (data.results || []).find(
          (item: SearchResultItem) => item.roomType.id === roomTypeId
        );
        if (!match) {
          setError('ขออภัย ห้องประเภทนี้ไม่ว่างแล้วในช่วงวันที่เลือก');
        } else {
          setRoomData(match);
        }
      })
      .catch(() => setError('ไม่สามารถโหลดข้อมูลห้องได้'))
      .finally(() => setLoading(false));
  }, [roomTypeId, checkIn, checkOut, guests]);

  const memberTierInfo = member ? MEMBER_TIERS[member.tier] : null;
  const memberDiscount =
    roomData && memberTierInfo
      ? Math.round((roomData.totalPrice * memberTierInfo.discountPercent) / 100)
      : 0;
  const finalTotalPrice = roomData ? Math.max(0, roomData.totalPrice - memberDiscount) : 0;
  const pointsToEarn =
    memberTierInfo ? Math.floor((finalTotalPrice / 100) * memberTierInfo.pointsPer100) : 0;

  // Fetch PromptPay QR whenever PromptPay option or deposit option is selected
  useEffect(() => {
    if (!roomData) return;
    if (paymentOption === 'online_promptpay' || paymentOption === 'pay_at_hotel_deposit') {
      const amount =
        paymentOption === 'pay_at_hotel_deposit'
          ? Math.round(finalTotalPrice * 0.5)
          : finalTotalPrice;
      fetch(`/api/promptpay-qr?amount=${amount}&ref=${roomTypeId.toUpperCase()}`)
        .then((r) => r.json())
        .then((d) => setQrDataUrl(d.qrDataUrl || ''))
        .catch(() => {});
    }
  }, [paymentOption, roomData, roomTypeId, finalTotalPrice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomData) return;

    if (paymentOption === 'online_card') {
      if (cardNumber.replace(/\s/g, '').length < 12 || !cardExpiry || !cardCvv) {
        setError('กรุณากรอกข้อมูลบัตรเครดิต/เดบิตให้ครบถ้วน');
        return;
      }
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomTypeId,
          checkIn,
          checkOut,
          guestsCount: guests,
          guestName,
          guestPhone,
          guestEmail,
          specialRequests,
          paymentOption,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ไม่สามารถยืนยันการจองได้');
      }
      router.push(`/confirmation/${encodeURIComponent(data.booking.booking_code)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
      setSubmitting(false);
    }
  };

  const depositAmount = Math.round(finalTotalPrice * 0.5);
  const currentBookUrl = `/book?roomTypeId=${encodeURIComponent(roomTypeId)}&checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}&guests=${guests}`;

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      <GuestHeader />

      <main className="max-w-3xl mx-auto w-full px-4 py-6 sm:py-8 space-y-5">
        <Link
          href={`/search?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#57534E] hover:text-[#1F4E46]"
        >
          <ArrowLeft className="w-4 h-4" />
          กลับไปเลือกห้องพัก
        </Link>

        <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">กรอกข้อมูลและยืนยันการจอง</h1>

        {loading && (
          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-8 text-center text-sm text-[#78716C]">
            กำลังเตรียมข้อมูลการจอง...
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
            {error}
          </div>
        )}

        {roomData && (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Member Discount Banner or Join CTA */}
            {member && memberTierInfo ? (
              <div className="bg-[#FDF6E9] border border-[#EBD5AA] rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#7C561E]">
                  <Crown className="w-5 h-5 text-[#B88A44] shrink-0" />
                  <div>
                    <strong>{memberTierInfo.label}</strong> ({member.full_name}) · ลดทันที{' '}
                    <strong>
                      {memberTierInfo.discountPercent}% (-{formatBaht(memberDiscount)})
                    </strong>{' '}
                    และรับ <strong>+{pointsToEarn} แต้ม</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#EEF5F3] border border-[#CBE0D9] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[#1F4E46] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    เข้าสู่ระบบหรือสมัครสมาชิกฟรี รับส่วนลดทันที <strong>5% – 15%</strong>!
                  </span>
                </div>
                <Link
                  href={`/member?next=${encodeURIComponent(currentBookUrl)}`}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1F4E46] text-white text-xs font-semibold hover:bg-[#163A34]"
                >
                  เข้าสู่ระบบ / สมัครสมาชิก
                </Link>
              </div>
            )}

            {/* Booking Summary Card */}
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-4 sm:p-5 flex gap-4 items-center">
              <img
                src={roomData.roomType.images[0]}
                alt={roomData.roomType.name}
                className="w-24 h-24 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-[#B88A44]">{roomData.roomType.name_en}</div>
                <div className="font-bold text-base text-[#1C1917] truncate">
                  {roomData.roomType.name}
                </div>
                <div className="text-xs text-[#57534E] mt-1">
                  {formatThaiDate(checkIn)} – {formatThaiDate(checkOut)} ({roomData.nights} คืน ·{' '}
                  {guests} ท่าน)
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-lg font-bold text-[#1F4E46]">
                    {formatBaht(finalTotalPrice)}
                  </span>
                  {memberDiscount > 0 && (
                    <span className="text-xs text-[#78716C] line-through">
                      {formatBaht(roomData.totalPrice)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Guest Info Section */}
            <section className="bg-white rounded-2xl border border-[#E7E2D8] p-4 sm:p-6 space-y-4">
              <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#1F4E46] text-white text-xs flex items-center justify-center">
                  1
                </span>
                ข้อมูลผู้เข้าพัก
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                    ชื่อ-นามสกุลผู้เข้าพัก <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น คุณสมหญิง ใจดี"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                    เบอร์โทรศัพท์ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="08X-XXX-XXXX"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
                  />
                  <p className="text-[11px] text-[#78716C] mt-1">
                    ใช้คู่กับเลขการจองสำหรับตรวจสอบหรือยกเลิกการจอง
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                    อีเมล (สำหรับรับใบยืนยัน)
                  </label>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                    คำขอพิเศษ (ถ้ามี)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="เช่น ขอหมอนเพิ่ม, เช็กอินช้า, ห้องชั้นล่าง หรือแพ้อาหาร..."
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    className="w-full p-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
                  />
                </div>
              </div>
            </section>

            {/* Payment Method Section */}
            <section className="bg-white rounded-2xl border border-[#E7E2D8] p-4 sm:p-6 space-y-4">
              <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#1F4E46] text-white text-xs flex items-center justify-center">
                  2
                </span>
                เลือกวิธีชำระเงิน
              </h2>

              <div className="space-y-3">
                {/* Option A: Pay at Hotel (Standard) */}
                <label
                  className={`block rounded-2xl border-2 p-4 cursor-pointer transition ${
                    paymentOption === 'pay_at_hotel_standard'
                      ? 'border-[#1F4E46] bg-[#F4F9F7]'
                      : 'border-[#E7E2D8] hover:border-[#CFC7B9]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentOption"
                      checked={paymentOption === 'pay_at_hotel_standard'}
                      onChange={() => setPaymentOption('pay_at_hotel_standard')}
                      className="mt-1 accent-[#1F4E46]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#1C1917] flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-[#1F4E46]" />
                          Option A: จ่ายที่โรงแรม (ไม่ต้องชำระล่วงหน้า)
                        </span>
                        <span className="text-xs font-semibold text-[#1F4E46]">จ่ายวันนี้ ฿0</span>
                      </div>
                      <p className="text-xs text-[#57534E] mt-1">
                        ชำระเต็มจำนวน {formatBaht(finalTotalPrice)} ด้วยเงินสดหรือ PromptPay
                        ที่เคาน์เตอร์ในวันเช็กอิน
                      </p>
                      <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        ต้องเช็กอินก่อน 18:00 น. ไม่เช่นนั้นการจองจะถูกยกเลิกอัตโนมัติ
                      </div>
                    </div>
                  </div>
                </label>

                {/* Option B: Pay at Hotel (50% Deposit) */}
                <label
                  className={`block rounded-2xl border-2 p-4 cursor-pointer transition ${
                    paymentOption === 'pay_at_hotel_deposit'
                      ? 'border-[#1F4E46] bg-[#F4F9F7]'
                      : 'border-[#E7E2D8] hover:border-[#CFC7B9]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentOption"
                      checked={paymentOption === 'pay_at_hotel_deposit'}
                      onChange={() => setPaymentOption('pay_at_hotel_deposit')}
                      className="mt-1 accent-[#1F4E46]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#1C1917] flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-[#1F4E46]" />
                          Option B: จ่ายที่โรงแรม (มัดจำ 50% การันตีห้อง)
                        </span>
                        <span className="text-xs font-semibold text-[#1F4E46]">
                          มัดจำ {formatBaht(depositAmount)}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E] mt-1">
                        โอนมัดจำ 50% ผ่าน PromptPay เก็บห้องให้แม้เช็กอินหลัง 18:00 น. ชำระส่วนที่เหลือ{' '}
                        {formatBaht(finalTotalPrice - depositAmount)} ที่โรงแรม
                      </p>
                    </div>
                  </div>
                </label>

                {/* Option C1: Online PromptPay */}
                <label
                  className={`block rounded-2xl border-2 p-4 cursor-pointer transition ${
                    paymentOption === 'online_promptpay'
                      ? 'border-[#1F4E46] bg-[#F4F9F7]'
                      : 'border-[#E7E2D8] hover:border-[#CFC7B9]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentOption"
                      checked={paymentOption === 'online_promptpay'}
                      onChange={() => setPaymentOption('online_promptpay')}
                      className="mt-1 accent-[#1F4E46]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#1C1917] flex items-center gap-1.5">
                          <QrCode className="w-4 h-4 text-[#1F4E46]" />
                          Option C: จ่ายออนไลน์ด้วย PromptPay QR
                        </span>
                        <span className="text-xs font-semibold text-[#1F4E46]">
                          {formatBaht(finalTotalPrice)}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E] mt-1">
                        สแกนจ่ายเต็มจำนวนผ่านแอปธนาคาร ยืนยันห้องพักทันทีและเช็กอินได้ตลอดเวลา
                      </p>
                    </div>
                  </div>
                </label>

                {/* Option C2: Online Credit/Debit Card */}
                <label
                  className={`block rounded-2xl border-2 p-4 cursor-pointer transition ${
                    paymentOption === 'online_card'
                      ? 'border-[#1F4E46] bg-[#F4F9F7]'
                      : 'border-[#E7E2D8] hover:border-[#CFC7B9]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentOption"
                      checked={paymentOption === 'online_card'}
                      onChange={() => setPaymentOption('online_card')}
                      className="mt-1 accent-[#1F4E46]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#1C1917] flex items-center gap-1.5">
                          <CreditCard className="w-4 h-4 text-[#1F4E46]" />
                          Option C: จ่ายออนไลน์ด้วยบัตรเครดิต / เดบิต
                        </span>
                        <span className="text-xs font-semibold text-[#1F4E46]">
                          {formatBaht(finalTotalPrice)}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E] mt-1">
                        รองรับ Visa, Mastercard และ JCB ยืนยันสิทธิ์การเข้าพักทันที
                      </p>
                    </div>
                  </div>
                </label>
              </div>

              {/* PromptPay QR Preview Box */}
              {(paymentOption === 'online_promptpay' ||
                paymentOption === 'pay_at_hotel_deposit') && (
                <div className="bg-[#FAF8F5] border border-[#E7E2D8] rounded-2xl p-4 text-center space-y-2">
                  <div className="text-xs font-semibold text-[#1F4E46]">
                    สแกน PromptPay QR เพื่อชำระ{' '}
                    {formatBaht(
                      paymentOption === 'pay_at_hotel_deposit'
                        ? depositAmount
                        : finalTotalPrice
                    )}
                  </div>
                  {qrDataUrl && (
                    <img
                      src={qrDataUrl}
                      alt="PromptPay QR Code"
                      className="w-44 h-44 mx-auto rounded-xl border border-[#E7E2D8] bg-white p-1.5"
                    />
                  )}
                  <div className="text-[11px] text-[#57534E]">
                    ชื่อบัญชี: {HOTEL_INFO.promptPayName} · พร้อมเพย์ {HOTEL_INFO.promptPayId}
                  </div>
                  <div className="text-[11px] text-[#78716C]">
                    (โหมดจำลอง: กดปุ่ม &ldquo;ยืนยันการจอง&rdquo; ด้านล่างเพื่อจำลองการชำระสำเร็จ)
                  </div>
                </div>
              )}

              {/* Card Input Box */}
              {paymentOption === 'online_card' && (
                <div className="bg-[#FAF8F5] border border-[#E7E2D8] rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
                    <Lock className="w-3.5 h-3.5 text-[#1F4E46]" />
                    ข้อมูลบัตรเครดิต/เดบิต (โหมดทดสอบ)
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#57534E] mb-1">หมายเลขบัตร</label>
                    <input
                      type="text"
                      placeholder="4242 4242 4242 4242"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-white text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#57534E] mb-1">
                        วันหมดอายุ (MM/YY)
                      </label>
                      <input
                        type="text"
                        placeholder="12/28"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#57534E] mb-1">CVV</label>
                      <input
                        type="password"
                        maxLength={4}
                        placeholder="123"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-white text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Submit Bar */}
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
              <div className="text-center sm:text-left">
                <div className="text-xs text-[#78716C]">
                  ยอดสุทธิ ({roomData.nights} คืน
                  {memberDiscount > 0 ? ` · ลดสมาชิก -${formatBaht(memberDiscount)}` : ''})
                </div>
                <div className="text-2xl font-bold text-[#1F4E46]">
                  {formatBaht(finalTotalPrice)}
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 h-12 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'กำลังบันทึกการจอง...' : 'ยืนยันการจองห้องพัก'}</span>
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-sm text-[#78716C]">
          กำลังโหลดหน้าจองห้องพัก...
        </div>
      }
    >
      <BookContent />
    </Suspense>
  );
}
