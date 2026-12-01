import { NextRequest, NextResponse } from 'next/server';
import { queryOne } from '@/lib/db';
import { setStaffSessionCookie, verifyPassword } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = (await req.json()) as {
      username?: string;
      password?: string;
    };

    if (!username?.trim() || !password) {
      return NextResponse.json({ error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' }, { status: 400 });
    }

    const user = await queryOne<{
      id: number;
      username: string;
      password_hash: string;
      display_name: string;
      role: 'admin' | 'receptionist';
    }>('SELECT * FROM staff_users WHERE username = $1', [username.trim()]);

    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }, { status: 401 });
    }

    const session = {
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      role: user.role,
    };

    await setStaffSessionCookie(session);
    return NextResponse.json({ staff: session });
  } catch (err) {
    console.error('POST /api/staff/login error:', err);
    return NextResponse.json({ error: 'ไม่สามารถเข้าสู่ระบบได้' }, { status: 500 });
  }
}
