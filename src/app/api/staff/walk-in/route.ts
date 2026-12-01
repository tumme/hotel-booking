import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import {
  generateBookingCode,
  getAvailableRoomsForDates,
  getBookingById,
  getHolidayPeriods,
  getRoomTypes,
  nowTimestamp,
  query,
  queryOne,
} from '@/lib/db';
import { calculateStayPricing } from '@/lib/pricing';
import type { BookingSource, BookingStatus, PaymentMethod, PaymentStatus } from '@/lib/types';

export async function GET(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const checkIn = searchParams.get('checkIn') || '';
  const checkOut = searchParams.get('checkOut') || '';

  if (!checkIn || !checkOut || checkOut <= checkIn) {
    return NextResponse.json({ error: 'วันที่ไม่ถูกต้อง' }, { status: 400 });
  }

  const [availableRooms, roomTypes, holidays] = await Promise.all([
    getAvailableRoomsForDates(checkIn, checkOut),
    getRoomTypes(),
    getHolidayPeriods(),
  ]);

  const pricingByType: Record<
    string,
    { nights: number; totalPrice: number; averageNightlyPrice: number }
  > = {};
  for (const rt of roomTypes) {
    const p = calculateStayPricing(checkIn, checkOut, rt, holidays);
    pricingByType[rt.id] = {
      nights: p.nights,
      totalPrice: p.totalPrice,
      averageNightlyPrice: p.averageNightlyPrice,
    };
  }

  return NextResponse.json({
    availableRooms,
    roomTypes,
    pricingByType,
  });
}

export async function POST(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      roomId?: number;
      roomTypeId: string;
      checkIn: string;
      checkOut: string;
      guestsCount: number;
      guestName: string;
      guestPhone: string;
      guestEmail?: string;
      specialRequests?: string;
      source: BookingSource;
      checkInNow?: boolean;
      initialPaymentAmount?: number;
      initialPaymentMethod?: PaymentMethod;
    };

    if (!body.roomTypeId || !body.checkIn || !body.checkOut || body.checkOut <= body.checkIn) {
      return NextResponse.json({ error: 'กรุณาระบุวันเข้าพักและประเภทห้องให้ถูกต้อง' }, { status: 400 });
    }
    if (!body.guestName?.trim() || !body.guestPhone?.trim()) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อและเบอร์โทรลูกค้า' }, { status: 400 });
    }

    const availableRooms = await getAvailableRoomsForDates(
      body.checkIn,
      body.checkOut,
      body.roomTypeId
    );
    const chosenRoom = body.roomId
      ? availableRooms.find((r) => r.id === Number(body.roomId))
      : availableRooms[0];

    if (!chosenRoom) {
      return NextResponse.json({ error: 'ห้องที่เลือกไม่ว่างในช่วงวันที่กำหนด' }, { status: 409 });
    }

    const roomType = (await getRoomTypes()).find((rt) => rt.id === body.roomTypeId);
    if (!roomType) {
      return NextResponse.json({ error: 'ไม่พบประเภทห้อง' }, { status: 404 });
    }

    const holidays = await getHolidayPeriods();
    const pricing = calculateStayPricing(body.checkIn, body.checkOut, roomType, holidays);

    const payAmt = Math.max(0, Math.round(Number(body.initialPaymentAmount || 0)));
    let paymentStatus: PaymentStatus = 'unpaid';
    if (payAmt >= pricing.totalPrice) paymentStatus = 'paid';
    else if (payAmt > 0) paymentStatus = 'partial';

    const bookingStatus: BookingStatus = body.checkInNow ? 'checked_in' : 'confirmed';
    const source: BookingSource = body.source === 'phone' ? 'phone' : 'walk_in';
    const bookingCode = generateBookingCode();
    const ts = nowTimestamp();

    const inserted = await queryOne<{ id: number }>(
      `INSERT INTO bookings (
        booking_code, room_id, room_type_id, guest_name, guest_phone, guest_email,
        guests_count, special_requests, check_in, check_out, nights, total_price,
        nightly_breakdown, payment_option, payment_status, paid_amount,
        booking_status, source, auto_cancel_time, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'pay_at_hotel_standard',$14,$15,$16,$17,NULL,$18,$19)
      RETURNING id`,
      [
        bookingCode,
        chosenRoom.id,
        roomType.id,
        body.guestName.trim(),
        body.guestPhone.trim(),
        (body.guestEmail || '').trim(),
        Math.max(1, Number(body.guestsCount || 2)),
        (body.specialRequests || '').trim(),
        body.checkIn,
        body.checkOut,
        pricing.nights,
        pricing.totalPrice,
        JSON.stringify(pricing.breakdown),
        paymentStatus,
        payAmt,
        bookingStatus,
        source,
        ts,
        ts,
      ]
    );

    const bookingId = inserted!.id;

    if (payAmt > 0) {
      const method: PaymentMethod = body.initialPaymentMethod || 'cash';
      await query(
        `INSERT INTO payments (booking_id, amount, method, note, paid_at, recorded_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          bookingId,
          payAmt,
          method,
          source === 'walk_in' ? 'ชำระตอนจอง Walk-in' : 'รับชำระตอนจองทางโทรศัพท์',
          ts,
          staff.display_name,
        ]
      );
    }

    const created = await getBookingById(bookingId);
    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/staff/walk-in error:', err);
    return NextResponse.json({ error: 'ไม่สามารถบันทึกการจอง Walk-in ได้' }, { status: 500 });
  }
}
