'use client';

import Link from 'next/link';
import { CalendarCheck2, ShieldCheck, Sun } from 'lucide-react';
import { HOTEL_INFO } from '@/lib/types';

export function GuestHeader() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E7E2D8]">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#1F4E46] text-[#F5E6C8] flex items-center justify-center shrink-0 shadow-sm">
            <Sun className="w-5 h-5" />
          </div>
          <div className="leading-tight truncate">
            <div className="font-semibold text-[#1C1917] text-sm sm:text-base truncate">
              {HOTEL_INFO.name}
            </div>
            <div className="text-[11px] text-[#78716C] hidden sm:block">
              {HOTEL_INFO.nameEn}
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/manage"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-[#1F4E46] bg-[#EEF5F3] hover:bg-[#DFECE8] transition"
          >
            <CalendarCheck2 className="w-4 h-4" />
            <span>จัดการการจอง</span>
          </Link>
          <Link
            href="/staff"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-[#57534E] hover:bg-[#F3EFE8] border border-[#E7E2D8] transition"
            title="เข้าสู่ระบบหลังบ้านพนักงาน"
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden sm:inline">พนักงาน</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
