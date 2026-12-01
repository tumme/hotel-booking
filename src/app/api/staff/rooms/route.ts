import { NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getRooms } from '@/lib/db';

export async function GET() {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rooms = await getRooms();
  return NextResponse.json({ rooms });
}
