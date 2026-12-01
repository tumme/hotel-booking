import { NextRequest, NextResponse } from 'next/server';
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
import type { PaymentOption, PaymentStatus } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      roomTypeId,
      checkIn,
      checkOut,
      guestsCount,
      guestName,
      guestPhone,
      guestEmail = '',
      specialRequests = '',
      paymentOption,
    } = body as {
      roomTypeId: string;
      checkIn: string;
      checkOut: string;
      guestsCount: number;
      guestName: string;
      guestPhone: string;
      guestEmail?: string;
      specialRequests?: string;
      paymentOption: PaymentOption;
    };

    if (!roomTypeId || !checkIn || !checkOut || checkOut <= checkIn) {
      return NextResponse.json({ error: 'ข้อมูลวันเข้าพักหรือประเภทห้องไม่ถูกต้อง' }, { status: 400 });
    }
    if (!guestName?.trim() || !guestPhone?.trim()) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อและเบอร์โทรศัพท์ให้ครบถ้วน' }, { status: 400 });
    }

    const roomType = (await getRoomTypes()).find((rt) => rt.id === roomTypeId);
    if (!roomType) {
      return NextResponse.json({ error: 'ไม่พบประเภทห้องที่เลือก' }, { status: 404 });
    }

    const guests = Math.max(1, Number(guestsCount || 1));
    if (guests > roomType.max_guests) {
      return NextResponse.json(
        { error: `ห้องนี้รองรับผู้เข้าพักสูงสุด ${roomType.max_guests} ท่าน` },
        { status: 400 }
      );
    }

    const availableRooms = await getAvailableRoomsForDates(checkIn, checkOut, roomTypeId);
    if (availableRooms.length === 0) {
      return NextResponse.json(
        { error: 'ขออภัย ห้องประเภทนี้เต็มแล้วในช่วงวันที่เลือก กรุณาเลือกห้องหรือวันอื่น' },
        { status: 409 }
      );
    }

    const assignedRoom = availableRooms[0];
    const holidays = await getHolidayPeriods();
    const pricing = calculateStayPricing(checkIn, checkOut, roomType, holidays);

    let paymentStatus: PaymentStatus = 'unpaid';
    let paidAmount = 0;
    let autoCancelTime: string | null = null;
    let paymentMethod: 'online' | 'promptpay' | null = null;
    let paymentNote = '';

    switch (paymentOption) {
      case 'pay_at_hotel_standard':
        paymentStatus = 'unpaid';
        paidAmount = 0;
        autoCancelTime = '18:00';
        break;
      case 'pay_at_hotel_deposit':
        paymentStatus = 'partial';
        paidAmount = Math.round(pricing.totalPrice * 0.5);
        autoCancelTime = null;
        paymentMethod = 'promptpay';
        paymentNote = 'มัดจำ 50% ยืนยันสิทธิ์เช็กอินหลัง 18:00 น.';
        break;
      case 'online_card':
        paymentStatus = 'paid';
        paidAmount = pricing.totalPrice;
        autoCancelTime = null;
        paymentMethod = 'online';
        paymentNote = 'ชำระเต็มจำนวนผ่านบัตรเครดิต/เดบิตออนไลน์';
        break;
      case 'online_promptpay':
        paymentStatus = 'paid';
        paidAmount = pricing.totalPrice;
        autoCancelTime = null;
        paymentMethod = 'promptpay';
        paymentNote = 'ชำระเต็มจำนวนผ่าน PromptPay QR ออนไลน์';
        break;
      default:
        return NextResponse.json({ error: 'วิธีชำระเงินไม่ถูกต้อง' }, { status: 400 });
    }

    const bookingCode = generateBookingCode();
    const ts = nowTimestamp();

    const inserted = await queryOne<{ id: number }>(
      `INSERT INTO bookings (
        booking_code, room_id, room_type_id, guest_name, guest_phone, guest_email,
        guests_count, special_requests, check_in, check_out, nights, total_price,
        nightly_breakdown, payment_option, payment_status, paid_amount,
        booking_status, source, auto_cancel_time, created_at, updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'confirmed','web',$17,$18,$19)
      RETURNING id`,
      [
        bookingCode,
        assignedRoom.id,
        roomType.id,
        guestName.trim(),
        guestPhone.trim(),
        guestEmail.trim(),
        guests,
        specialRequests.trim(),
        checkIn,
        checkOut,
        pricing.nights,
        pricing.totalPrice,
        JSON.stringify(pricing.breakdown),
        paymentOption,
        paymentStatus,
        paidAmount,
        autoCancelTime,
        ts,
        ts,
      ]
    );

    const bookingId = inserted!.id;

    if (paidAmount > 0 && paymentMethod) {
      await query(
        `INSERT INTO payments (booking_id, amount, method, note, paid_at, recorded_by)
         VALUES ($1, $2, $3, $4, $5, 'ระบบออนไลน์')`,
        [bookingId, paidAmount, paymentMethod, paymentNote, ts]
      );
    }

    const created = await getBookingById(bookingId);
    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/bookings error:', err);
    return NextResponse.json({ error: 'ไม่สามารถบันทึกการจองได้ กรุณาลองใหม่อีกครั้ง' }, { status: 500 });
  }
}
