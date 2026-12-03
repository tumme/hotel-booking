'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  BedDouble,
  CalendarDays,
  Crown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Settings,
  Sun,
  Tag,
  UserPlus,
} from 'lucide-react';
import { BookingDetailModal } from '@/components/staff/BookingDetailModal';
import { CalendarTab } from '@/components/staff/CalendarTab';
import { DashboardTab } from '@/components/staff/DashboardTab';
import { MembersTab } from '@/components/staff/MembersTab';
import { PricingTab } from '@/components/staff/PricingTab';
import { ReportsTab } from '@/components/staff/ReportsTab';
import { RoomStatusTab } from '@/components/staff/RoomStatusTab';
import { SettingsTab } from '@/components/staff/SettingsTab';
import { WalkInTab } from '@/components/staff/WalkInTab';
import { HOTEL_INFO, type Room, type StaffSession } from '@/lib/types';

type TabId =
  | 'dashboard'
  | 'calendar'
  | 'walkin'
  | 'rooms'
  | 'pricing'
  | 'members'
  | 'reports'
  | 'settings';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard วันนี้', icon: LayoutDashboard },
  { id: 'calendar', label: 'ปฏิทินห้องพัก', icon: CalendarDays },
  { id: 'walkin', label: 'จอง Walk-in', icon: UserPlus },
  { id: 'rooms', label: 'สถานะห้อง', icon: BedDouble },
  { id: 'pricing', label: 'จัดการห้อง & ราคา', icon: Tag },
  { id: 'members', label: 'สมาชิก (Members)', icon: Crown },
  { id: 'reports', label: 'รายงาน', icon: BarChart3 },
  { id: 'settings', label: 'ตั้งค่าโรงแรม', icon: Settings },
];

export default function StaffBackofficePage() {
  const router = useRouter();
  const [staff, setStaff] = useState<StaffSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [walkInPreset, setWalkInPreset] = useState<{ room?: Room; date?: string } | null>(null);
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

  useEffect(() => {
    fetch('/api/staff/me')
      .then((res) => {
        if (!res.ok) throw new Error('unauth');
        return res.json();
      })
      .then((d) => setStaff(d.staff))
      .catch(() => {
        router.replace('/staff/login');
      })
      .finally(() => setCheckingAuth(false));
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/staff/logout', { method: 'POST' });
    router.replace('/staff/login');
  };

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-sm text-[#78716C]">
        กำลังตรวจสอบสิทธิ์พนักงาน...
      </div>
    );
  }

  if (!staff) return null;

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col md:flex-row">
      {/* Tablet / Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-60 lg:w-64 bg-[#1C1917] text-[#E7E2D8] flex-col shrink-0 sticky top-0 h-screen">
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          {brand.logo_url ? (
            <img
              src={brand.logo_url}
              alt={brand.name}
              className="w-10 h-10 rounded-xl object-contain bg-white p-0.5 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-[#1F4E46] text-[#F5E6C8] flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="font-bold text-sm text-white truncate">{brand.name}</div>
            <div className="text-[11px] text-[#A8A29E]">Front Desk Tablet</div>
          </div>
        </div>

        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'walkin') setWalkInPreset(null);
                }}
                className={`w-full h-12 px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#1F4E46] text-white shadow-sm'
                    : 'text-[#D6D3D1] hover:bg-white/10'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <div className="text-xs text-[#A8A29E] truncate">{staff.display_name}</div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex-1 h-9 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center justify-center gap-1.5 text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              หน้าลูกค้า
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
              title="ออกจากระบบ"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile / Portrait-Tablet Top Header + Horizontal Tabs */}
      <header className="md:hidden sticky top-0 z-30 bg-[#1C1917] text-white">
        <div className="px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {brand.logo_url ? (
              <img
                src={brand.logo_url}
                alt={brand.name}
                className="w-7 h-7 rounded-lg object-contain bg-white p-0.5 shrink-0"
              />
            ) : (
              <Sun className="w-5 h-5 text-[#F5E6C8] shrink-0" />
            )}
            <span className="font-bold text-sm truncate">{brand.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/" className="text-xs text-[#F5E6C8] px-2 py-1 rounded bg-white/10">
              หน้าลูกค้า
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="p-1.5 rounded bg-red-500/20 text-red-200"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex overflow-x-auto px-2 pb-2 gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 h-9 px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 ${
                  active ? 'bg-[#1F4E46] text-white' : 'bg-white/10 text-[#D6D3D1]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-x-hidden">
        {activeTab === 'dashboard' && (
          <DashboardTab
            refreshKey={refreshKey}
            onSelectBooking={(id) => setSelectedBookingId(id)}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarTab
            refreshKey={refreshKey}
            onSelectBooking={(id) => setSelectedBookingId(id)}
            onQuickWalkIn={(room, date) => {
              setWalkInPreset({ room, date });
              setActiveTab('walkin');
            }}
          />
        )}

        {activeTab === 'walkin' && (
          <WalkInTab
            preset={walkInPreset}
            onCreated={(id) => {
              triggerRefresh();
              setSelectedBookingId(id);
            }}
          />
        )}

        {activeTab === 'rooms' && (
          <RoomStatusTab refreshKey={refreshKey} onUpdated={triggerRefresh} />
        )}

        {activeTab === 'pricing' && <PricingTab onUpdated={triggerRefresh} />}

        {activeTab === 'members' && <MembersTab />}

        {activeTab === 'reports' && <ReportsTab refreshKey={refreshKey} />}

        {activeTab === 'settings' && (
          <SettingsTab
            onSaved={(s) => setBrand({ name: s.name, logo_url: s.logo_url || '' })}
          />
        )}
      </main>

      {/* Shared Booking Detail Drawer */}
      <BookingDetailModal
        bookingId={selectedBookingId}
        onClose={() => setSelectedBookingId(null)}
        onUpdated={triggerRefresh}
      />
    </div>
  );
}
