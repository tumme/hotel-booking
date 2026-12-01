import { NextResponse } from 'next/server';
import { getRoomTypes } from '@/lib/db';

export async function GET() {
  try {
    const roomTypes = await getRoomTypes();
    return NextResponse.json({ roomTypes });
  } catch (err) {
    console.error('GET /api/room-types error:', err);
    return NextResponse.json({ error: 'ไม่สามารถโหลดข้อมูลประเภทห้องได้' }, { status: 500 });
  }
}
