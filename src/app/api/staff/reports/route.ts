import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getRooms, query } from '@/lib/db';
import { addDays, getTodayISO } from '@/lib/pricing';

export async function GET(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const today = getTodayISO();
    const endDate = searchParams.get('endDate') || today;
    const startDate = searchParams.get('startDate') || addDays(endDate, -6);

    const dates: string[] = [];
    let cur = startDate;
    let guard = 0;
    while (cur <= endDate && guard < 62) {
      dates.push(cur);
      cur = addDays(cur, 1);
      guard++;
    }

    const [rooms, revRows, bookingsInRange] = await Promise.all([
      getRooms(),
      query<{
        day: string;
        cash: string;
        promptpay: string;
        online: string;
        total: string;
      }>(
        `SELECT
           SUBSTRING(paid_at, 1, 10) as day,
           COALESCE(SUM(CASE WHEN method = 'cash' THEN amount ELSE 0 END), 0)::text as cash,
           COALESCE(SUM(CASE WHEN method = 'promptpay' THEN amount ELSE 0 END), 0)::text as promptpay,
           COALESCE(SUM(CASE WHEN method = 'online' THEN amount ELSE 0 END), 0)::text as online,
           COALESCE(SUM(amount), 0)::text as total
         FROM payments
         WHERE SUBSTRING(paid_at, 1, 10) >= $1 AND SUBSTRING(paid_at, 1, 10) <= $2
         GROUP BY SUBSTRING(paid_at, 1, 10)`,
        [startDate, endDate]
      ),
      query<{ room_id: number; check_in: string; check_out: string }>(
        `SELECT room_id, check_in, check_out
         FROM bookings
         WHERE check_in <= $1 AND check_out > $2
           AND booking_status IN ('confirmed', 'checked_in', 'checked_out')`,
        [endDate, startDate]
      ),
    ]);

    const totalRooms = rooms.length;
    const revMap = new Map(revRows.map((r) => [r.day, r]));

    const daily = dates.map((day) => {
      const rev = revMap.get(day);
      const occupiedSet = new Set<number>();
      for (const b of bookingsInRange) {
        if (b.check_in <= day && b.check_out > day) {
          occupiedSet.add(Number(b.room_id));
        }
      }
      const occupiedRooms = occupiedSet.size;
      const occupancyRate = Math.round((occupiedRooms / totalRooms) * 100);
      return {
        date: day,
        cash: Number(rev?.cash || 0),
        promptpay: Number(rev?.promptpay || 0),
        online: Number(rev?.online || 0),
        totalRevenue: Number(rev?.total || 0),
        occupiedRooms,
        totalRooms,
        occupancyRate,
      };
    });

    const summary = {
      totalRevenue: daily.reduce((s, d) => s + d.totalRevenue, 0),
      totalCash: daily.reduce((s, d) => s + d.cash, 0),
      totalPromptPay: daily.reduce((s, d) => s + d.promptpay, 0),
      totalOnline: daily.reduce((s, d) => s + d.online, 0),
      avgOccupancyRate:
        daily.length > 0
          ? Math.round(daily.reduce((s, d) => s + d.occupancyRate, 0) / daily.length)
          : 0,
    };

    return NextResponse.json({
      startDate,
      endDate,
      totalRooms,
      summary,
      daily,
    });
  } catch (err) {
    console.error('GET /api/staff/reports error:', err);
    return NextResponse.json({ error: 'ไม่สามารถโหลดรายงานได้' }, { status: 500 });
  }
}
