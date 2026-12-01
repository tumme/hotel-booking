'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Lock, ShieldCheck, Sun, User } from 'lucide-react';
import { HOTEL_INFO } from '@/lib/types';

export default function StaffLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('staff');
  const [password, setPassword] = useState('1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [brand, setBrand] = useState({ name: HOTEL_INFO.name, logo_url: '' });

  useEffect(() => {
    fetch('/api/hotel-settings')
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setBrand({ name: d.settings.name, logo_url: d.settings.logo_url || '' });
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/staff/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
      router.push('/staff');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#1F4E46]"
        >
          <ArrowLeft className="w-4 h-4" />
          กลับไปหน้าเว็บจองลูกค้า
        </Link>

        <div className="bg-white rounded-3xl border border-[#E7E2D8] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            {brand.logo_url ? (
              <img
                src={brand.logo_url}
                alt={brand.name}
                className="w-14 h-14 rounded-2xl object-contain bg-white border border-[#E7E2D8] p-1 mx-auto shadow-sm"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#1F4E46] text-[#F5E6C8] flex items-center justify-center mx-auto shadow-sm">
                <Sun className="w-7 h-7" />
              </div>
            )}
            <h1 className="text-xl font-bold text-[#1C1917]">ระบบหลังบ้านพนักงาน</h1>
            <p className="text-xs text-[#78716C]">{brand.name} · Front Desk Tablet</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                ชื่อผู้ใช้ (Username)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-12 pl-10 pr-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                รหัสผ่าน (Password)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 pl-10 pr-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบหลังบ้าน'}</span>
            </button>
          </form>

          <div className="bg-[#FAF8F5] rounded-2xl p-3.5 border border-[#ECE7DE] text-xs text-[#57534E] space-y-1">
            <div className="font-semibold text-[#1C1917]">บัญชีทดสอบสำหรับพนักงาน:</div>
            <div className="flex justify-between">
              <span>พนักงานต้อนรับ:</span>
              <code className="font-semibold text-[#1F4E46]">staff / 1234</code>
            </div>
            <div className="flex justify-between">
              <span>ผู้จัดการ:</span>
              <code className="font-semibold text-[#1F4E46]">admin / admin1234</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
