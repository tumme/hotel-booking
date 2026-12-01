import { NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';

export async function GET() {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ staff: null }, { status: 401 });
  }
  return NextResponse.json({ staff });
}
