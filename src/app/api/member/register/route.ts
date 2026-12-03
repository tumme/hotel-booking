import { NextRequest, NextResponse } from 'next/server';
import { hashPassword } from '@/lib/auth';
import {
  generateMemberCode,
  getMemberById,
  normalizePhone,
  nowTimestamp,
  query,
  queryOne,
} from '@/lib/db';
import { setMemberSessionCookie } from '@/lib/member-auth';

export async function POST(req: NextRequest) {
  try {
    const { fullName, phone, email = '', password } = (await req.json()) as {
      fullName?: string;
      phone?: string;
      email?: string;
      password?: string;
    };

    const cleanName = fullName?.trim() || '';
    const cleanPhone = normalizePhone(phone || '');
    const cleanEmail = email?.trim().toLowerCase() || '';

    if (!cleanName || cleanPhone.length < 9) {
      return NextResponse.json(
        { error: 'กรุณากรอกชื่อ-นามสกุล และเบอร์โทรศัพท์ให้ครบถ้วน' },
        { status: 400 }
      );
    }
    if (!password || password.length < 4) {
      return NextResponse.json(
        { error: 'กรุณาตั้งรหัสผ่านอย่างน้อย 4 ตัวอักษร' },
        { status: 400 }
      );
    }

    const existing = await queryOne('SELECT id FROM members WHERE phone = $1', [cleanPhone]);
    if (existing) {
      return NextResponse.json(
        { error: 'เบอร์โทรศัพท์นี้เป็นสมาชิกอยู่แล้ว กรุณาเข้าสู่ระบบ' },
        { status: 409 }
      );
    }

    const ts = nowTimestamp();
    const memberCode = generateMemberCode();
    const inserted = await queryOne<{ id: number }>(
      `INSERT INTO members (
        member_code, full_name, phone, email, password_hash, tier, points, total_stays, total_spent, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, 'silver', 0, 0, 0, $6, $6)
      RETURNING id`,
      [memberCode, cleanName, cleanPhone, cleanEmail, hashPassword(password), ts]
    );

    const memberId = inserted!.id;

    // Auto-link any previous guest bookings that match this phone number
    await query(
      `UPDATE bookings
       SET member_id = $1
       WHERE member_id IS NULL
         AND REGEXP_REPLACE(guest_phone, '[^0-9]', '', 'g') = $2`,
      [memberId, cleanPhone]
    );

    const member = (await getMemberById(memberId))!;
    await setMemberSessionCookie({
      id: member.id,
      member_code: member.member_code,
      full_name: member.full_name,
      phone: member.phone,
      tier: member.tier,
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (err) {
    console.error('POST /api/member/register error:', err);
    return NextResponse.json({ error: 'ไม่สามารถสมัครสมาชิกได้ กรุณาลองใหม่อีกครั้ง' }, { status: 500 });
  }
}
