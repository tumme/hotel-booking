import { NextRequest, NextResponse } from 'next/server';
import { verifyPassword } from '@/lib/auth';
import { mapMemberRow, normalizePhone, queryOne } from '@/lib/db';
import { setMemberSessionCookie } from '@/lib/member-auth';

export async function POST(req: NextRequest) {
  try {
    const { identifier, password } = (await req.json()) as {
      identifier?: string;
      password?: string;
    };

    const raw = identifier?.trim() || '';
    if (!raw || !password) {
      return NextResponse.json(
        { error: 'กรุณากรอกเบอร์โทรศัพท์หรืออีเมล และรหัสผ่าน' },
        { status: 400 }
      );
    }

    const digits = normalizePhone(raw);
    const lower = raw.toLowerCase();

    const row = await queryOne(
      `SELECT * FROM members WHERE phone = $1 OR (email != '' AND LOWER(email) = $2)`,
      [digits, lower]
    );

    if (!row || !verifyPassword(password, String(row.password_hash))) {
      return NextResponse.json(
        { error: 'เบอร์โทร/อีเมล หรือรหัสผ่านไม่ถูกต้อง' },
        { status: 401 }
      );
    }

    const member = mapMemberRow(row);
    await setMemberSessionCookie({
      id: member.id,
      member_code: member.member_code,
      full_name: member.full_name,
      phone: member.phone,
      tier: member.tier,
    });

    return NextResponse.json({ member });
  } catch (err) {
    console.error('POST /api/member/login error:', err);
    return NextResponse.json({ error: 'ไม่สามารถเข้าสู่ระบบได้' }, { status: 500 });
  }
}
