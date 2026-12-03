'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck2, Crown, ShieldCheck, Sun, User } from 'lucide-react';
import { HOTEL_INFO, type HotelSettings, type Member } from '@/lib/types';

export function GuestHeader({
  initialSettings,
}: {
  initialSettings?: Pick<HotelSettings, 'name' | 'name_en' | 'logo_url'>;
}) {
  const [brand, setBrand] = useState({
    name: initialSettings?.name || HOTEL_INFO.name,
    name_en: initialSettings?.name_en || HOTEL_INFO.nameEn,
    logo_url: initialSettings?.logo_url || '',
  });
  const [member, setMember] = useState<Member | null>(null);

  useEffect(() => {
    if (!initialSettings) {
      fetch('/api/hotel-settings')
        .then((r) => r.json())
        .then((d) => {
          if (d.settings) {
            setBrand({
              name: d.settings.name,
              name_en: d.settings.name_en,
              logo_url: d.settings.logo_url || '',
            });
          }
        })
        .catch(() => {});
    }

    fetch('/api/member/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.member) setMember(d.member);
      })
      .catch(() => {});
  }, [initialSettings]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E7E2D8]">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          {brand.logo_url ? (
            <img
              src={brand.logo_url}
              alt={brand.name}
              className="w-9 h-9 rounded-xl object-contain bg-white border border-[#E7E2D8] p-0.5 shrink-0 shadow-xs"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-[#1F4E46] text-[#F5E6C8] flex items-center justify-center shrink-0 shadow-sm">
              <Sun className="w-5 h-5" />
            </div>
          )}
          <div className="leading-tight truncate">
            <div className="font-semibold text-[#1C1917] text-sm sm:text-base truncate">
              {brand.name}
            </div>
            <div className="text-[11px] text-[#78716C] hidden sm:block">{brand.name_en}</div>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/member"
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition ${
              member
                ? 'bg-[#FDF6E9] text-[#9A6F2E] border border-[#EBD5AA] hover:bg-[#F9ECCF]'
                : 'bg-[#1F4E46] text-white hover:bg-[#163A34]'
            }`}
          >
            {member ? (
              <>
                <Crown className="w-4 h-4 shrink-0" />
                <span className="max-w-[90px] sm:max-w-[130px] truncate">
                  {member.full_name}
                </span>
              </>
            ) : (
              <>
                <User className="w-4 h-4 shrink-0" />
                <span>สมาชิก</span>
              </>
            )}
          </Link>

          <Link
            href="/manage"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-[#1F4E46] bg-[#EEF5F3] hover:bg-[#DFECE8] transition"
            title="ค้นหา / ยกเลิกการจอง"
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span className="hidden sm:inline">จัดการการจอง</span>
          </Link>

          <Link
            href="/staff"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-[#57534E] hover:bg-[#F3EFE8] border border-[#E7E2D8] transition"
            title="เข้าสู่ระบบหลังบ้านพนักงาน"
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden md:inline">พนักงาน</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
