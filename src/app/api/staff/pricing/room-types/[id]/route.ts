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
      description?: string;
      size_sqm?: number;
      bed_type?: string;
      max_guests?: number;
      weekday_price?: number;
      weekend_price?: number;
      holiday_price?: number;
    };

    const existing = (await getRoomTypes()).find((rt) => rt.id === id);
    if (!existing) {
      return NextResponse.json({ error: 'ไม่พบประเภทห้อง' }, { status: 404 });
    }

    await query(
      `UPDATE room_types
       SET name = $1, description = $2, size_sqm = $3, bed_type = $4, max_guests = $5,
           weekday_price = $6, weekend_price = $7, holiday_price = $8
       WHERE id = $9`,
      [
        body.name?.trim() || existing.name,
        typeof body.description === 'string' ? body.description.trim() : existing.description,
        Number(body.size_sqm ?? existing.size_sqm),
        body.bed_type?.trim() || existing.bed_type,
        Number(body.max_guests ?? existing.max_guests),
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
    return NextResponse.json({ error: 'ไม่สามารถอัปเดตราคาห้องได้' }, { status: 500 });
  }
}
