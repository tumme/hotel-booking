import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getRoomTypes, query } from '@/lib/db';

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
    const body = (await req.json()) as {
      name?: string;
      name_en?: string;
      description?: string;
      size_sqm?: number;
      bed_type?: string;
      max_guests?: number;
      amenities?: string[];
      images?: string[];
      weekday_price?: number;
      weekend_price?: number;
      holiday_price?: number;
    };

    const existing = (await getRoomTypes()).find((rt) => rt.id === id);
    if (!existing) {
      return NextResponse.json({ error: 'ไม่พบประเภทห้อง' }, { status: 404 });
    }

    const nextAmenities = Array.isArray(body.amenities)
      ? body.amenities.map((s) => s.trim()).filter(Boolean)
      : existing.amenities;

    const nextImages = Array.isArray(body.images)
      ? body.images.map((s) => s.trim()).filter(Boolean)
      : existing.images;

    await query(
      `UPDATE room_types
       SET name = $1, name_en = $2, description = $3, size_sqm = $4, bed_type = $5,
           max_guests = $6, amenities = $7, images = $8,
           weekday_price = $9, weekend_price = $10, holiday_price = $11
       WHERE id = $12`,
      [
        body.name?.trim() || existing.name,
        body.name_en?.trim() || existing.name_en,
        typeof body.description === 'string' ? body.description.trim() : existing.description,
        Math.max(10, Number(body.size_sqm ?? existing.size_sqm)),
        body.bed_type?.trim() || existing.bed_type,
        Math.max(1, Number(body.max_guests ?? existing.max_guests)),
        JSON.stringify(nextAmenities),
        JSON.stringify(nextImages.length > 0 ? nextImages : ['/images/standard.jpg']),
        Math.max(0, Math.round(Number(body.weekday_price ?? existing.weekday_price))),
        Math.max(0, Math.round(Number(body.weekend_price ?? existing.weekend_price))),
        Math.max(0, Math.round(Number(body.holiday_price ?? existing.holiday_price))),
        id,
      ]
    );

    const updated = (await getRoomTypes()).find((rt) => rt.id === id);
    return NextResponse.json({ roomType: updated });
  } catch (err) {
    console.error('PATCH /api/staff/pricing/room-types/[id] error:', err);
    return NextResponse.json({ error: 'ไม่สามารถอัปเดตข้อมูลประเภทห้องได้' }, { status: 500 });
  }
}
