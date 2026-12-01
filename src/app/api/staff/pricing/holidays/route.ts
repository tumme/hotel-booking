import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getHolidayPeriods, query } from '@/lib/db';

export async function POST(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { name, start_date, end_date } = (await req.json()) as {
      name?: string;
      start_date?: string;
      end_date?: string;
    };

    if (!name?.trim() || !start_date || !end_date || end_date < start_date) {
      return NextResponse.json(
        { error: 'กรุณากรอกชื่อเทศกาลและช่วงวันที่ให้ถูกต้อง' },
        { status: 400 }
      );
    }

    await query(
      'INSERT INTO holiday_periods (name, start_date, end_date) VALUES ($1, $2, $3)',
      [name.trim(), start_date, end_date]
    );

    return NextResponse.json({ holidays: await getHolidayPeriods() }, { status: 201 });
  } catch (err) {
    console.error('POST /api/staff/pricing/holidays error:', err);
    return NextResponse.json({ error: 'ไม่สามารถเพิ่มช่วงเทศกาลได้' }, { status: 500 });
  }
}
