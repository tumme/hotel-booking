import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getRooms, query } from '@/lib/db';

export async function GET() {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rooms = await getRooms();
  return NextResponse.json({ rooms });
}

export async function POST(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { room_number, floor, room_type_id, notes = '' } = (await req.json()) as {
      room_number?: string;
      floor?: number;
      room_type_id?: string;
      notes?: string;
    };

    const num = room_number?.trim();
    if (!num || !room_type_id) {
      return NextResponse.json({ error: 'กรุณาระบุหมายเลขห้องและประเภทห้อง' }, { status: 400 });
    }

    const existing = await getRooms();
    if (existing.some((r) => r.room_number.toLowerCase() === num.toLowerCase())) {
      return NextResponse.json({ error: `หมายเลขห้อง ${num} มีอยู่ในระบบแล้ว` }, { status: 409 });
    }

    await query(
      `INSERT INTO rooms (room_number, floor, room_type_id, status, notes)
       VALUES ($1, $2, $3, 'clean', $4)`,
      [num, Math.max(1, Number(floor || 1)), room_type_id, notes.trim()]
    );

    const rooms = await getRooms();
    return NextResponse.json({ rooms }, { status: 201 });
  } catch (err) {
    console.error('POST /api/staff/rooms error:', err);
    return NextResponse.json({ error: 'ไม่สามารถเพิ่มห้องพักได้' }, { status: 500 });
  }
}
