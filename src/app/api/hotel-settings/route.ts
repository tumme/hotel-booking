import { NextResponse } from 'next/server';
import { getHotelSettings } from '@/lib/db';

export async function GET() {
  try {
    const settings = await getHotelSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    console.error('GET /api/hotel-settings error:', err);
    return NextResponse.json({ error: 'ไม่สามารถโหลดข้อมูลโรงแรมได้' }, { status: 500 });
  }
}
