'use client';

import { useRef, useState } from 'react';
import { Download, Loader2, Printer } from 'lucide-react';
import { formatBaht, formatThaiDate, formatThaiShortDate } from '@/lib/pricing';
import type { Booking, BookingStatus, HotelSettings, PaymentOption } from '@/lib/types';

const PAYMENT_OPTION_LABELS: Record<PaymentOption, string> = {
  pay_at_hotel_standard: 'จ่ายที่โรงแรม (Option A — ไม่ต้องชำระล่วงหน้า)',
  pay_at_hotel_deposit: 'จ่ายที่โรงแรม (Option B — มัดจำ 50% แล้ว)',
  online_card: 'จ่ายออนไลน์ด้วยบัตรเครดิต/เดบิต (Option C)',
  online_promptpay: 'จ่ายออนไลน์ด้วย PromptPay QR (Option C)',
};

const STATUS_TEXT: Record<BookingStatus, string> = {
  confirmed: 'ยืนยันการจองแล้ว',
  checked_in: 'เช็กอินแล้ว',
  checked_out: 'เช็กเอาต์แล้ว',
  cancelled: 'ยกเลิกแล้ว',
  no_show: 'ไม่มาเช็กอิน',
};

export function BookingPdfDownload({
  booking,
  settings,
  showPrint = true,
}: {
  booking: Booking;
  settings: HotelSettings;
  showPrint?: boolean;
}) {
  const voucherRef = useRef<HTMLDivElement | null>(null);
  const [generating, setGenerating] = useState(false);

  const remaining = Math.max(0, booking.total_price - booking.paid_amount);

  const handleDownloadPdf = async () => {
    if (!voucherRef.current) return;
    setGenerating(true);
    try {
      const [{ toPng }, { jsPDF }] = await Promise.all([
        import('html-to-image'),
        import('jspdf'),
      ]);

      // Wait for webfonts to be fully loaded before snapshotting
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const dataUrl = await toPng(voucherRef.current, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('ไม่สามารถสร้างรูปภาพสำหรับ PDF ได้'));
        img.src = dataUrl;
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const maxW = pageW - margin * 2;
      const maxH = pageH - margin * 2;

      const ratio = Math.min(maxW / img.width, maxH / img.height);
      const renderW = img.width * ratio;
      const renderH = img.height * ratio;
      const offsetX = (pageW - renderW) / 2;

      pdf.addImage(dataUrl, 'PNG', offsetX, margin, renderW, renderH);
      pdf.save(`Booking-${booking.booking_code}.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert('ไม่สามารถสร้างไฟล์ PDF ได้ กรุณาลองกดพิมพ์เป็น PDF แทน');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2.5 print:hidden">
        <button
          type="button"
          disabled={generating}
          onClick={handleDownloadPdf}
          className="flex-1 min-w-[200px] h-11 px-5 rounded-xl bg-[#B88A44] hover:bg-[#A17736] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
        >
          {generating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>กำลังสร้างไฟล์ PDF...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>ดาวน์โหลดใบยืนยัน (PDF)</span>
            </>
          )}
        </button>

        {showPrint && (
          <button
            type="button"
            onClick={() => window.print()}
            className="h-11 px-4 rounded-xl bg-white border border-[#DDD6CA] hover:bg-[#FAF8F5] text-[#44403C] font-semibold text-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์</span>
          </button>
        )}
      </div>

      {/* Hidden A4-proportioned Thai PDF Voucher Template */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-10000px',
          top: 0,
          width: '794px',
          backgroundColor: '#ffffff',
          color: '#1C1917',
          fontFamily: 'var(--font-prompt), system-ui, sans-serif',
        }}
      >
        <div
          ref={voucherRef}
          style={{
            width: '794px',
            padding: '40px 44px',
            backgroundColor: '#ffffff',
            color: '#1C1917',
            boxSizing: 'border-box',
          }}
        >
          {/* Header Banner */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '2px solid #1F4E46',
              paddingBottom: '20px',
              marginBottom: '24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={settings.name}
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '12px',
                    objectFit: 'contain',
                    border: '1px solid #E7E2D8',
                    padding: '4px',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '12px',
                    backgroundColor: '#1F4E46',
                    color: '#F5E6C8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '22px',
                    fontWeight: 700,
                  }}
                >
                  ☀
                </div>
              )}
              <div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#1C1917' }}>
                  {settings.name}
                </div>
                <div style={{ fontSize: '12px', color: '#78716C' }}>{settings.name_en}</div>
                <div style={{ fontSize: '11px', color: '#57534E', marginTop: '3px' }}>
                  {settings.address} · โทร. {settings.phone}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#B88A44',
                  letterSpacing: '0.08em',
                }}
              >
                BOOKING CONFIRMATION
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#1F4E46' }}>
                ใบยืนยันการจองห้องพัก
              </div>
            </div>
          </div>

          {/* Booking Code Strip */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: '#F4F9F7',
              border: '1px solid #CBE0D9',
              borderRadius: '14px',
              padding: '16px 22px',
              marginBottom: '20px',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', color: '#57534E' }}>เลขที่การจอง (Booking Code)</div>
              <div
                style={{
                  fontSize: '24px',
                  fontWeight: 700,
                  color: '#1F4E46',
                  letterSpacing: '0.03em',
                }}
              >
                {booking.booking_code}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '11px', color: '#57534E' }}>สถานะการจอง</div>
              <div
                style={{
                  display: 'inline-block',
                  marginTop: '4px',
                  padding: '4px 14px',
                  borderRadius: '999px',
                  backgroundColor: '#1F4E46',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                {STATUS_TEXT[booking.booking_status]}
              </div>
            </div>
          </div>

          {/* Auto-cancel warning for Option A */}
          {booking.auto_cancel_time && (
            <div
              style={{
                backgroundColor: '#FFFBEB',
                border: '1px solid #F59E0B',
                borderRadius: '12px',
                padding: '12px 16px',
                marginBottom: '20px',
                fontSize: '12px',
                color: '#78350F',
                lineHeight: 1.6,
              }}
            >
              <strong>เงื่อนไขสำคัญ:</strong> กรุณาเช็กอินก่อนเวลา{' '}
              <strong>{booking.auto_cancel_time} น.</strong> ของวันที่{' '}
              <strong>{formatThaiDate(booking.check_in)}</strong>{' '}
              ไม่เช่นนั้นการจองจะถูกยกเลิกอัตโนมัติ (โทรแจ้งล่วงหน้าได้ที่ {settings.phone})
            </div>
          )}

          {/* 2-Column Info Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              marginBottom: '22px',
            }}
          >
            <div
              style={{
                backgroundColor: '#FAF8F5',
                border: '1px solid #E7E2D8',
                borderRadius: '12px',
                padding: '16px',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#1F4E46', marginBottom: '10px' }}>
                ข้อมูลห้องพักและวันเข้าพัก
              </div>
              <div style={{ fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>
                {booking.room_type_name}
              </div>
              <div style={{ fontSize: '12px', color: '#57534E', marginBottom: '8px' }}>
                หมายเลขห้อง: <strong>ห้อง {booking.room_number}</strong> · ผู้เข้าพัก{' '}
                {booking.guests_count} ท่าน
              </div>
              <div style={{ fontSize: '12px', color: '#1C1917', lineHeight: 1.7 }}>
                <div>
                  เช็กอิน: <strong>{formatThaiDate(booking.check_in)}</strong> (ตั้งแต่{' '}
                  {settings.check_in_time} น.)
                </div>
                <div>
                  เช็กเอาต์: <strong>{formatThaiDate(booking.check_out)}</strong> (ก่อน{' '}
                  {settings.check_out_time} น.)
                </div>
                <div>
                  จำนวนคืน: <strong>{booking.nights} คืน</strong>
                </div>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#FAF8F5',
                border: '1px solid #E7E2D8',
                borderRadius: '12px',
                padding: '16px',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#1F4E46', marginBottom: '10px' }}>
                ข้อมูลผู้เข้าพัก
              </div>
              <div style={{ fontSize: '12px', color: '#1C1917', lineHeight: 1.8 }}>
                <div>
                  ชื่อ-นามสกุล: <strong>{booking.guest_name}</strong>
                </div>
                <div>
                  เบอร์โทรศัพท์: <strong>{booking.guest_phone}</strong>
                </div>
                {booking.guest_email && <div>อีเมล: {booking.guest_email}</div>}
                {booking.special_requests && (
                  <div style={{ marginTop: '6px', color: '#57534E' }}>
                    คำขอพิเศษ: {booking.special_requests}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Nightly Rate Breakdown */}
          {booking.nightly_breakdown && booking.nightly_breakdown.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#1C1917', marginBottom: '8px' }}>
                รายละเอียดค่าห้องพักแต่ละคืน
              </div>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '12px',
                  border: '1px solid #E7E2D8',
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#FAF8F5', color: '#57534E' }}>
                    <th style={{ textAlign: 'left', padding: '8px 12px', borderBottom: '1px solid #E7E2D8' }}>
                      วันที่เข้าพัก
                    </th>
                    <th style={{ textAlign: 'left', padding: '8px 12px', borderBottom: '1px solid #E7E2D8' }}>
                      ประเภทเรทราคา
                    </th>
                    <th style={{ textAlign: 'right', padding: '8px 12px', borderBottom: '1px solid #E7E2D8' }}>
                      ราคา
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {booking.nightly_breakdown.map((n) => (
                    <tr key={n.date}>
                      <td style={{ padding: '7px 12px', borderBottom: '1px solid #F0ECE4' }}>
                        คืนวันที่ {formatThaiShortDate(n.date)}
                      </td>
                      <td style={{ padding: '7px 12px', borderBottom: '1px solid #F0ECE4', color: '#57534E' }}>
                        {n.label}
                      </td>
                      <td style={{ padding: '7px 12px', borderBottom: '1px solid #F0ECE4', textAlign: 'right', fontWeight: 600 }}>
                        {formatBaht(n.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Payment Summary */}
          <div
            style={{
              border: '1px solid #E7E2D8',
              borderRadius: '12px',
              padding: '16px 20px',
              marginBottom: '22px',
              fontSize: '13px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ color: '#57534E' }}>วิธีชำระเงิน</span>
              <span style={{ fontWeight: 600 }}>
                {PAYMENT_OPTION_LABELS[booking.payment_option]}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ color: '#57534E' }}>ราคารวมทั้งหมด ({booking.nights} คืน)</span>
              <span style={{ fontWeight: 700, fontSize: '15px' }}>
                {formatBaht(booking.total_price)}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{ color: '#57534E' }}>ชำระแล้ว</span>
              <span style={{ fontWeight: 700, color: '#047857' }}>
                {formatBaht(booking.paid_amount)}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: '8px',
                borderTop: '1px dashed #DDD6CA',
                fontWeight: 700,
              }}
            >
              <span>ยอดค้างชำระที่โรงแรม</span>
              <span style={{ color: remaining > 0 ? '#B88A44' : '#047857', fontSize: '15px' }}>
                {formatBaht(remaining)}
              </span>
            </div>
          </div>

          {/* Footer Policies */}
          <div
            style={{
              borderTop: '1px solid #E7E2D8',
              paddingTop: '14px',
              fontSize: '11px',
              color: '#57534E',
              lineHeight: 1.7,
            }}
          >
            <div style={{ fontWeight: 700, color: '#1C1917', marginBottom: '4px' }}>
              เงื่อนไขการเข้าพัก
            </div>
            <div>
              • เวลาเช็กอินตั้งแต่ {settings.check_in_time} น. และเช็กเอาต์ไม่เกิน{' '}
              {settings.check_out_time} น. กรุณาแสดงใบยืนยันนี้พร้อมบัตรประชาชนตอนเช็กอิน
            </div>
            <div>
              • ติดต่อสอบถามเพิ่มเติม โทร. {settings.phone} หรือ LINE: {settings.line_id}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
