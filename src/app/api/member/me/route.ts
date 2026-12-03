import { NextRequest, NextResponse } from 'next/server';
import { getMemberById, mapBookingRow, nowTimestamp, query } from '@/lib/db';
import { getMemberSession, setMemberSessionCookie } from '@/lib/member-auth';

export async function GET() {
  const session = await getMemberSession();
  if (!session) {
    return NextResponse.json({ member: null, bookings: [] }, { status: 401 });
  }

  const member = await getMemberById(session.id);
  if (!member) {
    return NextResponse.json({ member: null, bookings: [] }, { status: 401 });
  }

  const bookingRows = await query(
    `SELECT b.*, r.room_number, rt.name as room_type_name
     FROM bookings b
     JOIN rooms r ON b.room_id = r.id
     JOIN room_types rt ON b.room_type_id = rt.id
     WHERE b.member_id = $1
        OR REGEXP_REPLACE(b.guest_phone, '[^0-9]', '', 'g') = $2
     ORDER BY b.created_at DESC`,
    [member.id, member.phone]
  );

  return NextResponse.json({
    member,
    bookings: bookingRows.map((r) => mapBookingRow(r)),
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getMemberSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { fullName, email } = (await req.json()) as {
      fullName?: string;
      email?: string;
    };

    const existing = await getMemberById(session.id);
    if (!existing) {
      return NextResponse.json({ error: 'ไม่พบข้อมูลสมาชิก' }, { status: 404 });
    }

    const nextName = fullName?.trim() || existing.full_name;
    const nextEmail = typeof email === 'string' ? email.trim().toLowerCase() : existing.email;

    await query(
      'UPDATE members SET full_name = $1, email = $2, updated_at = $3 WHERE id = $4',
      [nextName, nextEmail, nowTimestamp(), existing.id]
    );

    const updated = (await getMemberById(existing.id))!;
    await setMemberSessionCookie({
      id: updated.id,
      member_code: updated.member_code,
      full_name: updated.full_name,
      phone: updated.phone,
      tier: updated.tier,
    });

    return NextResponse.json({ member: updated });
  } catch (err) {
    console.error('PATCH /api/member/me error:', err);
    return NextResponse.json({ error: 'ไม่สามารถอัปเดตข้อมูลสมาชิกได้' }, { status: 500 });
  }
}
