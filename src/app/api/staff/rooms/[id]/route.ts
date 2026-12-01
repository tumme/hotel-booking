import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getRooms, query } from '@/lib/db';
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
    const { status, notes } = (await req.json()) as {
      status?: RoomStatus;
      notes?: string;
    };

    if (status && ['clean', 'dirty', 'maintenance'].includes(status)) {
      await query('UPDATE rooms SET status = $1 WHERE id = $2', [status, roomId]);
    }
    if (typeof notes === 'string') {
      await query('UPDATE rooms SET notes = $1 WHERE id = $2', [notes.trim(), roomId]);
    }

    const updated = (await getRooms()).find((r) => r.id === roomId);
    if (!updated) {
      return NextResponse.json({ error: 'ไม่พบห้องพัก' }, { status: 404 });
    }
    return NextResponse.json({ room: updated });
  } catch (err) {
    console.error('PATCH /api/staff/rooms/[id] error:', err);
    return NextResponse.json({ error: 'ไม่สามารถอัปเดตสถานะห้องได้' }, { status: 500 });
  }
}
