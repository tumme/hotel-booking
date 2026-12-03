'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Award,
  Calendar,
  CheckCircle2,
  Crown,
  Gift,
  LogOut,
  Receipt,
  Save,
  Sparkles,
  User,
} from 'lucide-react';
import { GuestHeader } from '@/components/GuestHeader';
import { formatBaht, formatThaiDate } from '@/lib/pricing';
import {
  MEMBER_TIERS,
  type Booking,
  type BookingStatus,
  type Member,
  type MemberTier,
} from '@/lib/types';

const TIER_CARD_STYLES: Record<MemberTier, string> = {
  silver: 'from-[#475569] via-[#64748B] to-[#334155] text-white',
  gold: 'from-[#9A6F2E] via-[#C69749] to-[#7C561E] text-white',
  platinum: 'from-[#1C1917] via-[#374151] to-[#0F172A] text-[#F5E6C8]',
};

const BOOKING_STATUS_BADGE: Record<BookingStatus, { label: string; cls: string }> = {
  confirmed: { label: 'ยืนยันแล้ว', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  checked_in: { label: 'เช็กอินแล้ว', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  checked_out: { label: 'เช็กเอาต์แล้ว', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
  cancelled: { label: 'ยกเลิกแล้ว', cls: 'bg-red-50 text-red-700 border-red-200' },
  no_show: { label: 'ไม่มาเช็กอิน', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
};

function MemberContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '';

  const [loading, setLoading] = useState(true);
  const [member, setMember] = useState<Member | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Login form
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Profile edit
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadMember = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/member/me');
      if (res.ok) {
        const data = await res.json();
        setMember(data.member);
        setBookings(data.bookings || []);
        setEditName(data.member.full_name);
        setEditEmail(data.member.email || '');
      } else {
        setMember(null);
        setBookings([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMember();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/member/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: loginId, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
      if (nextUrl) {
        router.push(nextUrl);
        return;
      }
      await loadMember();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/member/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regName,
          phone: regPhone,
          email: regEmail,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'สมัครสมาชิกไม่สำเร็จ');
      if (nextUrl) {
        router.push(nextUrl);
        return;
      }
      await loadMember();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await fetch('/api/member/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: editName, email: editEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'บันทึกไม่สำเร็จ');
      setMember(data.member);
      setSuccessMsg('อัปเดตข้อมูลสมาชิกเรียบร้อยแล้ว');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/member/logout', { method: 'POST' });
    setMember(null);
    setBookings([]);
    router.refresh();
  };

  const tierInfo = member ? MEMBER_TIERS[member.tier] : null;
  const nextTier =
    member?.tier === 'silver'
      ? { name: 'Gold Member', target: MEMBER_TIERS.gold.minSpent }
      : member?.tier === 'gold'
      ? { name: 'Platinum Member', target: MEMBER_TIERS.platinum.minSpent }
      : null;

  const progressPct =
    member && nextTier ? Math.min(100, Math.round((member.total_spent / nextTier.target) * 100)) : 100;

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      <GuestHeader />

      <main className="max-w-3xl mx-auto w-full px-4 py-6 sm:py-10 space-y-6">
        {loading && (
          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-10 text-center text-sm text-[#78716C]">
            กำลังโหลดข้อมูลสมาชิก...
          </div>
        )}

        {/* Logged-out View: Login / Register */}
        {!loading && !member && (
          <div className="max-w-md mx-auto space-y-5">
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FDF6E9] border border-[#EBD5AA] text-[#9A6F2E] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                สิทธิพิเศษสำหรับสมาชิก
              </div>
              <h1 className="text-2xl font-bold text-[#1C1917]">สมาชิกโรงแรม</h1>
              <p className="text-xs sm:text-sm text-[#57534E]">
                สมัครฟรี รับส่วนลดทันที <strong>5% – 15%</strong> สะสมแต้ม และดูประวัติการจองทั้งหมดได้ในที่เดียว
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E7E2D8] p-5 sm:p-6 shadow-xs space-y-5">
              {/* Mode Toggle */}
              <div className="grid grid-cols-2 gap-1.5 bg-[#FAF8F5] p-1 rounded-2xl border border-[#ECE7DE]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError('');
                  }}
                  className={`h-10 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-[#1F4E46] text-white shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  เข้าสู่ระบบ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setError('');
                  }}
                  className={`h-10 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-[#1F4E46] text-white shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  สมัครสมาชิกฟรี
                </button>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs">
                  {error}
                </div>
              )}

              {authMode === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                      เบอร์โทรศัพท์ หรือ อีเมล
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="เช่น 081-999-8877"
                      value={loginId}
                      onChange={(e) => setLoginId(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                      รหัสผ่าน
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#1F4E46]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-11 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white font-semibold text-sm cursor-pointer"
                  >
                    {submitting ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบสมาชิก'}
                  </button>

                  <div className="bg-[#FAF8F5] rounded-xl p-3 border border-[#ECE7DE] text-[11px] text-[#57534E] space-y-1">
                    <div className="font-semibold text-[#1C1917]">บัญชีสมาชิกตัวอย่าง (คลิกเพื่อกรอก):</div>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginId('081-999-8877');
                        setLoginPassword('1234');
                      }}
                      className="text-[#1F4E46] underline block cursor-pointer"
                    >
                      Gold Member: 081-999-8877 / รหัส 1234
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginId('082-345-6789');
                        setLoginPassword('1234');
                      }}
                      className="text-[#1F4E46] underline block cursor-pointer"
                    >
                      Silver Member: 082-345-6789 / รหัส 1234
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      ชื่อ-นามสกุล *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="เช่น คุณสมหญิง ใจดี"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      เบอร์โทรศัพท์ *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="08X-XXX-XXXX"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      อีเมล (ไม่บังคับ)
                    </label>
                    <input
                      type="email"
                      placeholder="name@example.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      ตั้งรหัสผ่าน (อย่างน้อย 4 ตัวอักษร) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      placeholder="••••"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-11 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white font-semibold text-sm cursor-pointer"
                  >
                    {submitting ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิกฟรี · รับส่วนลด 5%'}
                  </button>
                </form>
              )}
            </div>

            {/* Tier Perks Summary */}
            <div className="bg-white rounded-2xl border border-[#E7E2D8] p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#1C1917] flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#B88A44]" />
                ระดับสมาชิกและสิทธิพิเศษ
              </div>
              {(['silver', 'gold', 'platinum'] as const).map((t) => (
                <div key={t} className="flex items-start gap-2 text-[#57534E]">
                  <Crown className="w-3.5 h-3.5 text-[#B88A44] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#1C1917]">{MEMBER_TIERS[t].label}:</strong>{' '}
                    {MEMBER_TIERS[t].perk}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Logged-in View: Member Card + Bookings + Profile */}
        {!loading && member && tierInfo && (
          <>
            {/* Digital Member Card */}
            <div
              className={`rounded-3xl p-5 sm:p-7 bg-gradient-to-br shadow-lg space-y-5 ${
                TIER_CARD_STYLES[member.tier]
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider opacity-85">
                    <Crown className="w-4 h-4" />
                    {tierInfo.label}
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold mt-1">{member.full_name}</h1>
                  <div className="text-xs opacity-80 mt-0.5">
                    รหัสสมาชิก {member.member_code} · โทร. {member.phone}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  ออกจากระบบ
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-3">
                  <div className="text-[11px] opacity-80">แต้มสะสม</div>
                  <div className="text-xl font-bold mt-0.5">
                    {member.points.toLocaleString('th-TH')}
                  </div>
                </div>
                <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-3">
                  <div className="text-[11px] opacity-80">ส่วนลดสมาชิก</div>
                  <div className="text-xl font-bold mt-0.5">{tierInfo.discountPercent}%</div>
                </div>
                <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-3">
                  <div className="text-[11px] opacity-80">เข้าพักสะสม</div>
                  <div className="text-xl font-bold mt-0.5">{member.total_stays} ครั้ง</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs opacity-90 flex items-center justify-between gap-2">
                  <span>{tierInfo.perk}</span>
                </div>
                {nextTier && (
                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-[11px] opacity-85">
                      <span>ยอดใช้จ่ายสะสม {formatBaht(member.total_spent)}</span>
                      <span>
                        อีก {formatBaht(Math.max(0, nextTier.target - member.total_spent))} สู่{' '}
                        {nextTier.name}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full bg-white rounded-full transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick CTA to Book */}
            <div className="bg-[#EEF5F3] border border-[#CBE0D9] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-[#1F4E46] flex items-center gap-2">
                <Award className="w-5 h-5 shrink-0" />
                <span>
                  จองห้องพักครั้งถัดไป ระบบจะหักส่วนลดสมาชิก{' '}
                  <strong>{tierInfo.discountPercent}%</strong> ให้อัตโนมัติทันที!
                </span>
              </div>
              <Link
                href="/"
                className="px-4 py-2 rounded-xl bg-[#1F4E46] text-white text-xs font-semibold hover:bg-[#163A34]"
              >
                ค้นหาห้องว่าง →
              </Link>
            </div>

            {/* My Bookings History */}
            <section className="bg-white rounded-2xl border border-[#E7E2D8] overflow-hidden shadow-xs">
              <div className="px-5 py-4 border-b border-[#F0ECE4] flex items-center justify-between">
                <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#1F4E46]" />
                  ประวัติการจองของฉัน ({bookings.length})
                </h2>
              </div>

              <div className="divide-y divide-[#F0ECE4]">
                {bookings.length === 0 && (
                  <div className="p-8 text-center text-sm text-[#78716C]">
                    ยังไม่มีประวัติการจองห้องพัก
                  </div>
                )}

                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#1F4E46]">{b.booking_code}</span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            BOOKING_STATUS_BADGE[b.booking_status].cls
                          }`}
                        >
                          {BOOKING_STATUS_BADGE[b.booking_status].label}
                        </span>
                      </div>
                      <div className="font-semibold text-sm text-[#1C1917]">
                        {b.room_type_name} (ห้อง {b.room_number})
                      </div>
                      <div className="text-xs text-[#57534E] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#78716C]" />
                        {formatThaiDate(b.check_in)} – {formatThaiDate(b.check_out)} ({b.nights}{' '}
                        คืน)
                      </div>
                      {(b.member_discount || 0) > 0 && (
                        <div className="text-[11px] text-emerald-700">
                          ประหยัดส่วนลดสมาชิก {formatBaht(b.member_discount || 0)} · ได้รับ +
                          {b.points_earned || 0} แต้ม
                        </div>
                      )}
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <div className="font-bold text-base text-[#1C1917]">
                        {formatBaht(b.total_price)}
                      </div>
                      <Link
                        href={`/confirmation/${encodeURIComponent(b.booking_code)}`}
                        className="px-3.5 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#EEF5F3] border border-[#E7E2D8] text-xs font-semibold text-[#1F4E46]"
                      >
                        ดูใบยืนยัน / PDF
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Profile Edit */}
            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-2xl border border-[#E7E2D8] p-5 space-y-4 shadow-xs"
            >
              <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
                <User className="w-4 h-4 text-[#1F4E46]" />
                แก้ไขข้อมูลส่วนตัว
              </h2>

              {successMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {successMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#57534E] mb-1">ชื่อ-นามสกุล</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#57534E] mb-1">อีเมล</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="h-10 px-5 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {savingProfile ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

export default function MemberPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-sm text-[#78716C]">
          กำลังโหลดหน้าสมาชิก...
        </div>
      }
    >
      <MemberContent />
    </Suspense>
  );
}
