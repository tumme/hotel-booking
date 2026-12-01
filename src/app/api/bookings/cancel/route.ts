import { NextRequest, NextResponse } from 'next/server';
import { getBookingByCode, getBookingById, normalizePhone, nowTimestamp, query } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { bookingCode, phone } = (await req.json()) as {
      bookingCode?: string;
      phone?: string;
    };

    if (!bookingCode?.trim() || !phone?.trim()) {
      return NextResponse.json({ error: 'กรุณาระบุเลขการจองและเบอร์โทรศัพท์' }, { status: 400 });
    }

    const booking = await getBookingByCode(bookingCode);
    if (!booking || normalizePhone(booking.guest_phone) !== normalizePhone(phone)) {
      return NextResponse.json({ error: 'ไม่พบข้อมูลการจอง' }, { status: 404 });
    }

    if (booking.booking_status !== 'confirmed') {
      return NextResponse.json(
        { error: 'ไม่สามารถยกเลิกการจองนี้ได้ เนื่องจากสถานะไม่ใช่รอยืนยันเข้าพัก' },
        { status: 400 }
      );
    }

    await query(
      `UPDATE bookings SET booking_status = 'cancelled', updated_at = $1 WHERE id = $2`,
      [nowTimestamp(), booking.id]
    );

    const updated = await getBookingById(booking.id);
    return NextResponse.json({ booking: updated });
  } catch (err) {
    console.error('POST /api/bookings/cancel error:', err);
    return NextResponse.json({ error: 'ไม่สามารถยกเลิกการจองได้' }, { status: 500 });
  }
}
