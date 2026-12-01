import { NextRequest, NextResponse } from 'next/server';
import { getBookingByCode, normalizePhone } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { bookingCode, phone } = (await req.json()) as {
      bookingCode?: string;
      phone?: string;
    };

    if (!bookingCode?.trim() || !phone?.trim()) {
      return NextResponse.json(
        { error: 'กรุณากรอกเลขการจองและเบอร์โทรศัพท์' },
        { status: 400 }
      );
    }

    const booking = await getBookingByCode(bookingCode);
    if (!booking || normalizePhone(booking.guest_phone) !== normalizePhone(phone)) {
      return NextResponse.json(
        { error: 'ไม่พบข้อมูลการจองที่ตรงกับเลขการจองและเบอร์โทรนี้' },
        { status: 404 }
      );
    }

    return NextResponse.json({ booking });
  } catch (err) {
    console.error('POST /api/bookings/lookup error:', err);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการค้นหาการจอง' }, { status: 500 });
  }
}
