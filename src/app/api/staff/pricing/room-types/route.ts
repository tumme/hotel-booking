import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getRoomTypes, query } from '@/lib/db';

export async function POST(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      id?: string;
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

    const name = body.name?.trim();
    const nameEn = body.name_en?.trim() || name || 'New Room';
    if (!name) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อประเภทห้อง' }, { status: 400 });
    }

    const slug = (
      body.id?.trim() ||
      nameEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') ||
      `room-${Date.now()}`
    ).slice(0, 40);

    const existing = await getRoomTypes();
    if (existing.some((rt) => rt.id === slug)) {
      return NextResponse.json({ error: 'รหัสประเภทห้องนี้มีอยู่แล้ว กรุณาใช้ชื่ออื่น' }, { status: 409 });
    }

    const images =
      Array.isArray(body.images) && body.images.length > 0
        ? body.images
        : ['/images/standard.jpg'];
    const amenities = Array.isArray(body.amenities)
      ? body.amenities.filter((a) => typeof a === 'string' && a.trim())
      : ['Wi-Fi ความเร็วสูง', 'เครื่องปรับอากาศ', 'อาหารเช้า'];

    await query(
      `INSERT INTO room_types (
        id, name, name_en, description, size_sqm, bed_type, max_guests,
        amenities, images, weekday_price, weekend_price, holiday_price, sort_order
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        slug,
        name,
        nameEn,
        (body.description || '').trim() || 'ห้องพักตกแต่งอบอุ่น พร้อมสิ่งอำนวยความสะดวกครบครัน',
        Math.max(10, Number(body.size_sqm || 30)),
        (body.bed_type || '').trim() || '1 เตียงคิงไซส์',
        Math.max(1, Number(body.max_guests || 2)),
        JSON.stringify(amenities),
        JSON.stringify(images),
        Math.max(0, Math.round(Number(body.weekday_price || 1500))),
        Math.max(0, Math.round(Number(body.weekend_price || 1800))),
        Math.max(0, Math.round(Number(body.holiday_price || 2200))),
        existing.length + 1,
      ]
    );

    const roomTypes = await getRoomTypes();
    return NextResponse.json({ roomTypes }, { status: 201 });
  } catch (err) {
    console.error('POST /api/staff/pricing/room-types error:', err);
    return NextResponse.json({ error: 'ไม่สามารถเพิ่มประเภทห้องได้' }, { status: 500 });
  }
}
