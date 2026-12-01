import { NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getHolidayPeriods, getRoomTypes } from '@/lib/db';

export async function GET() {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [roomTypes, holidays] = await Promise.all([getRoomTypes(), getHolidayPeriods()]);
  return NextResponse.json({ roomTypes, holidays });
}
