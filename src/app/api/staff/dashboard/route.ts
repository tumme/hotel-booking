import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getRooms, mapBookingRow, query, queryOne } from '@/lib/db';
import { getTodayISO } from '@/lib/pricing';

export async function GET(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || getTodayISO();

    const [rooms, arrivalRows, departureRows, occupiedRow, revRow] = await Promise.all([
      getRooms(),
      query(
        `SELECT b.*, r.room_number, rt.name as room_type_name
         FROM bookings b
         JOIN rooms r ON b.room_id = r.id
         JOIN room_types rt ON b.room_type_id = rt.id
         WHERE b.check_in = $1 AND b.booking_status IN ('confirmed', 'checked_in')
         ORDER BY b.booking_status ASC, r.room_number ASC`,
        [date]
      ),
      query(
        `SELECT b.*, r.room_number, rt.name as room_type_name
         FROM bookings b
         JOIN rooms r ON b.room_id = r.id
         JOIN room_types rt ON b.room_type_id = rt.id
         WHERE b.check_out = $1 AND b.booking_status IN ('checked_in', 'checked_out', 'confirmed')
         ORDER BY b.booking_status ASC, r.room_number ASC`,
        [date]
      ),
      queryOne<{ cnt: string }>(
        `SELECT COUNT(DISTINCT room_id)::text as cnt
         FROM bookings
         WHERE check_in <= $1 AND check_out > $1
           AND booking_status IN ('confirmed', 'checked_in')`,
        [date]
      ),
      queryOne<{ total: string; cash: string; promptpay: string; online: string }>(
        `SELECT
           COALESCE(SUM(amount), 0)::text as total,
           COALESCE(SUM(CASE WHEN method = 'cash' THEN amount ELSE 0 END), 0)::text as cash,
           COALESCE(SUM(CASE WHEN method = 'promptpay' THEN amount ELSE 0 END), 0)::text as promptpay,
           COALESCE(SUM(CASE WHEN method = 'online' THEN amount ELSE 0 END), 0)::text as online
         FROM payments
         WHERE SUBSTRING(paid_at, 1, 10) = $1`,
        [date]
      ),
    ]);

    const totalRooms = rooms.length;
    const maintenanceRooms = rooms.filter((r) => r.status === 'maintenance').length;
    const dirtyRooms = rooms.filter((r) => r.status === 'dirty').length;
    const occupiedCount = Number(occupiedRow?.cnt || 0);
    const sellableRooms = Math.max(1, totalRooms - maintenanceRooms);
    const availableRooms = Math.max(0, totalRooms - maintenanceRooms - occupiedCount);
    const occupancyRate = Math.round((occupiedCount / totalRooms) * 100);

    return NextResponse.json({
      date,
      stats: {
        totalRooms,
        sellableRooms,
        occupiedCount,
        availableRooms,
        maintenanceRooms,
        dirtyRooms,
        occupancyRate,
        arrivalsCount: arrivalRows.length,
        departuresCount: departureRows.length,
        todayRevenue: Number(revRow?.total || 0),
        todayRevenueByMethod: {
          cash: Number(revRow?.cash || 0),
          promptpay: Number(revRow?.promptpay || 0),
          online: Number(revRow?.online || 0),
        },
      },
      arrivals: arrivalRows.map((r) => mapBookingRow(r)),
      departures: departureRows.map((r) => mapBookingRow(r)),
    });
  } catch (err) {
    console.error('GET /api/staff/dashboard error:', err);
    return NextResponse.json({ error: 'ไม่สามารถโหลดข้อมูล Dashboard ได้' }, { status: 500 });
  }
}
