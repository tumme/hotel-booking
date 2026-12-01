import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getBookingById, nowTimestamp, query } from '@/lib/db';
import type { PaymentMethod, PaymentStatus } from '@/lib/types';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const bookingId = Number(id);
    const existing = await getBookingById(bookingId);
    if (!existing) {
      return NextResponse.json({ error: 'ไม่พบข้อมูลการจอง' }, { status: 404 });
    }

    const { amount, method, note = '' } = (await req.json()) as {
      amount: number;
      method: PaymentMethod;
      note?: string;
    };

    const payAmt = Math.round(Number(amount));
    if (!payAmt || payAmt <= 0) {
      return NextResponse.json({ error: 'กรุณาระบุจำนวนเงินที่ถูกต้อง' }, { status: 400 });
    }
    if (!['cash', 'promptpay', 'online'].includes(method)) {
      return NextResponse.json({ error: 'วิธีชำระเงินไม่ถูกต้อง' }, { status: 400 });
    }

    const ts = nowTimestamp();

    await query(
      `INSERT INTO payments (booking_id, amount, method, note, paid_at, recorded_by)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [bookingId, payAmt, method, note.trim(), ts, staff.display_name]
    );

    const newPaidAmount = existing.paid_amount + payAmt;
    let newPaymentStatus: PaymentStatus = 'partial';
    if (newPaidAmount >= existing.total_price) {
      newPaymentStatus = 'paid';
    } else if (newPaidAmount <= 0) {
      newPaymentStatus = 'unpaid';
    }

    await query(
      'UPDATE bookings SET paid_amount = $1, payment_status = $2, updated_at = $3 WHERE id = $4',
      [newPaidAmount, newPaymentStatus, ts, bookingId]
    );

    const updated = await getBookingById(bookingId);
    return NextResponse.json({ booking: updated }, { status: 201 });
  } catch (err) {
    console.error('POST /api/staff/bookings/[id]/payments error:', err);
    return NextResponse.json({ error: 'ไม่สามารถบันทึกการรับเงินได้' }, { status: 500 });
  }
}
