import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getRooms, query, queryOne } from '@/lib/db';
import type { RoomStatus } from '@/lib/types';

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
    const roomId = Number(id);
    const { status, notes, room_number, floor, room_type_id } = (await req.json()) as {
      status?: RoomStatus;
      notes?: string;
      room_number?: string;
      floor?: number;
      room_type_id?: string;
    };

    const existing = (await getRooms()).find((r) => r.id === roomId);
    if (!existing) {
      return NextResponse.json({ error: 'ไม่พบห้องพัก' }, { status: 404 });
    }

    const nextStatus =
      status && ['clean', 'dirty', 'maintenance'].includes(status) ? status : existing.status;
    const nextNotes = typeof notes === 'string' ? notes.trim() : existing.notes;
    const nextNumber = room_number?.trim() || existing.room_number;
    const nextFloor = floor ? Math.max(1, Number(floor)) : existing.floor;
    const nextTypeId = room_type_id?.trim() || existing.room_type_id;

    await query(
      `UPDATE rooms
       SET room_number = $1, floor = $2, room_type_id = $3, status = $4, notes = $5
       WHERE id = $6`,
      [nextNumber, nextFloor, nextTypeId, nextStatus, nextNotes, roomId]
    );

    const updated = (await getRooms()).find((r) => r.id === roomId);
    return NextResponse.json({ room: updated });
  } catch (err) {
    console.error('PATCH /api/staff/rooms/[id] error:', err);
    return NextResponse.json({ error: 'ไม่สามารถอัปเดตข้อมูลห้องได้' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await getStaffSession();
  if (!staff) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const roomId = Number(id);

    const bookingCount = await queryOne<{ c: string }>(
      'SELECT COUNT(*)::text as c FROM bookings WHERE room_id = $1',
      [roomId]
    );
    if (Number(bookingCount?.c || 0) > 0) {
      return NextResponse.json(
        { error: 'ไม่สามารถลบห้องที่มีประวัติการจองได้ (แนะนำให้ตั้งสถานะเป็น "ปิดซ่อม" แทน)' },
        { status: 409 }
      );
    }

    await query('DELETE FROM rooms WHERE id = $1', [roomId]);
    const rooms = await getRooms();
    return NextResponse.json({ rooms });
  } catch (err) {
    console.error('DELETE /api/staff/rooms/[id] error:', err);
    return NextResponse.json({ error: 'ไม่สามารถลบห้องพักได้' }, { status: 500 });
  }
}
