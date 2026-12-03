import { NextRequest, NextResponse } from 'next/server';
import { getStaffSession } from '@/lib/auth';
import { getMemberById, nowTimestamp, query } from '@/lib/db';
import type { MemberTier } from '@/lib/types';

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
    const memberId = Number(id);
    const existing = await getMemberById(memberId);
    if (!existing) {
      return NextResponse.json({ error: 'ไม่พบข้อมูลสมาชิก' }, { status: 404 });
    }

    const body = (await req.json()) as {
      tier?: MemberTier;
      points?: number;
      full_name?: string;
    };

    const nextTier: MemberTier =
      body.tier && ['silver', 'gold', 'platinum'].includes(body.tier)
        ? body.tier
        : existing.tier;
    const nextPoints =
      typeof body.points === 'number' && !Number.isNaN(body.points)
        ? Math.max(0, Math.round(body.points))
        : existing.points;
    const nextName = body.full_name?.trim() || existing.full_name;

    await query(
      'UPDATE members SET tier = $1, points = $2, full_name = $3, updated_at = $4 WHERE id = $5',
      [nextTier, nextPoints, nextName, nowTimestamp(), memberId]
    );

    const updated = await getMemberById(memberId);
    return NextResponse.json({ member: updated });
  } catch (err) {
    console.error('PATCH /api/staff/members/[id] error:', err);
    return NextResponse.json({ error: 'ไม่สามารถอัปเดตข้อมูลสมาชิกได้' }, { status: 500 });
  }
}
