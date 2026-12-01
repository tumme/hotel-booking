import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getHolidayPeriods, getRooms, mapBookingRow, query } from '@/lib/db';
import { addDays, getTodayISO } from '@/lib/pricing';

export async function GET(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get('startDate') || addDays(getTodayISO(), -1);
    const days = Math.min(31, Math.max(7, Number(searchParams.get('days') || '14')));
    const endDate = addDays(startDate, days);

    const [rooms, holidays, bookingRows] = await Promise.all([
      getRooms(),
      getHolidayPeriods(),
      query(
        `SELECT b.*, r.room_number, rt.name as room_type_name
         FROM bookings b
         JOIN rooms r ON b.room_id = r.id
         JOIN room_types rt ON b.room_type_id = rt.id
         WHERE b.booking_status IN ('confirmed', 'checked_in', 'checked_out')
           AND b.check_in < $1
           AND b.check_out > $2
         ORDER BY b.check_in ASC`,
        [endDate, startDate]
      ),
    ]);

    const dates: string[] = [];
    for (let i = 0; i < days; i++) {
      dates.push(addDays(startDate, i));
    }

    return NextResponse.json({
      startDate,
      endDate,
      days,
      dates,
      rooms,
      holidays,
      bookings: bookingRows.map((r) => mapBookingRow(r)),
    });
  } catch (err) {
    console.error('GET /api/staff/calendar error:', err);
    return NextResponse.json({ error: 'ไม่สามารถโหลดปฏิทินห้องได้' }, { status: 500 });
  }
}
