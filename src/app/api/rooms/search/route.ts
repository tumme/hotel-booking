import { NextRequest, NextResponse } from 'next/server';
import { getAvailableRoomsForDates, getHolidayPeriods, getRoomTypes } from '@/lib/db';
import { calculateStayPricing, getTodayISO } from '@/lib/pricing';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const checkIn = searchParams.get('checkIn') || '';
    const checkOut = searchParams.get('checkOut') || '';
    const guests = Math.max(1, Number(searchParams.get('guests') || '2'));

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      return NextResponse.json(
        { error: 'กรุณาเลือกวันเช็กอินและวันเช็กเอาต์ให้ถูกต้อง' },
        { status: 400 }
      );
    }

    const today = getTodayISO();
    if (checkIn < today) {
      return NextResponse.json(
        { error: 'ไม่สามารถเลือกวันเช็กอินย้อนหลังได้' },
        { status: 400 }
      );
    }

    const [roomTypes, holidays, availableRooms] = await Promise.all([
      getRoomTypes(),
      getHolidayPeriods(),
      getAvailableRoomsForDates(checkIn, checkOut),
    ]);

    const results = roomTypes
      .filter((rt) => rt.max_guests >= guests)
      .map((rt) => {
        const matchingRooms = availableRooms.filter((r) => r.room_type_id === rt.id);
        const pricing = calculateStayPricing(checkIn, checkOut, rt, holidays);
        return {
          roomType: rt,
          availableCount: matchingRooms.length,
          nights: pricing.nights,
          averageNightlyPrice: pricing.averageNightlyPrice,
          totalPrice: pricing.totalPrice,
          breakdown: pricing.breakdown,
        };
      })
      .filter((item) => item.availableCount > 0);

    return NextResponse.json({
      checkIn,
      checkOut,
      guests,
      results,
    });
  } catch (err) {
    console.error('GET /api/rooms/search error:', err);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการค้นหาห้องว่าง' }, { status: 500 });
  }
}
