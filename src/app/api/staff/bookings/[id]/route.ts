import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getBookingById, nowTimestamp, query } from '@/lib/db';
import type { BookingStatus } from '@/lib/types';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const booking = await getBookingById(Number(id));
  if (!booking) {
    return NextResponse.json({ error: 'ไม่พบข้อมูลการจอง' }, { status: 404 });
  }
  return NextResponse.json({ booking });
}

export async function PATCH(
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

    const body = (await req.json()) as {
      booking_status?: BookingStatus;
      special_requests?: string;
    };

    const ts = nowTimestamp();

    if (body.booking_status) {
      await query(
        'UPDATE bookings SET booking_status = $1, updated_at = $2 WHERE id = $3',
        [body.booking_status, ts, bookingId]
      );

      if (body.booking_status === 'checked_out') {
        await query(
          "UPDATE rooms SET status = 'dirty' WHERE id = $1 AND status != 'maintenance'",
          [existing.room_id]
        );
      }
    }

    if (typeof body.special_requests === 'string') {
      await query(
        'UPDATE bookings SET special_requests = $1, updated_at = $2 WHERE id = $3',
        [body.special_requests, ts, bookingId]
      );
    }

    const updated = await getBookingById(bookingId);
    return NextResponse.json({ booking: updated });
  } catch (err) {
    console.error('PATCH /api/staff/bookings/[id] error:', err);
    return NextResponse.json({ error: 'ไม่สามารถอัปเดตการจองได้' }, { status: 500 });
  }
}
