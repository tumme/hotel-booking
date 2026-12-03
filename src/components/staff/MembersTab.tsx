'use client';

import { useEffect, useState } from 'react';
import { Check, Crown, Save, Search, Users } from 'lucide-react';
import { formatBaht } from '@/lib/pricing';
import { MEMBER_TIERS, type Member, type MemberTier } from '@/lib/types';

export function MembersTab() {
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | MemberTier>('all');
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  useEffect(() => {
    fetch('/api/staff/members')
      .then((r) => r.json())
      .then((d) => setMembers(d.members || []));
  }, []);

  const updateLocal = <K extends keyof Member>(id: number, field: K, val: Member[K]) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, [field]: val } : m)));
  };

  const saveMember = async (m: Member) => {
    setSavingId(m.id);
    try {
      const res = await fetch(`/api/staff/members/${m.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tier: m.tier,
          points: m.points,
          full_name: m.full_name,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMembers((prev) => prev.map((row) => (row.id === m.id ? data.member : row)));
        setSavedId(m.id);
        setTimeout(() => setSavedId(null), 1800);
      }
    } finally {
      setSavingId(null);
    }
  };

  const filtered = members.filter((m) => {
    if (tierFilter !== 'all' && m.tier !== tierFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      m.full_name.toLowerCase().includes(q) ||
      m.phone.includes(q) ||
      m.member_code.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q)
    );
  });

  const counts = {
    all: members.length,
    silver: members.filter((m) => m.tier === 'silver').length,
    gold: members.filter((m) => m.tier === 'gold').length,
    platinum: members.filter((m) => m.tier === 'platinum').length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">จัดการสมาชิก (Members)</h1>
          <p className="text-xs sm:text-sm text-[#57534E]">
            ดูรายชื่อสมาชิก ยอดเข้าพักสะสม และปรับระดับสมาชิกหรือแต้มสะสมได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${counts.all})` },
              { id: 'silver', label: `Silver (${counts.silver})` },
              { id: 'gold', label: `Gold (${counts.gold})` },
              { id: 'platinum', label: `Platinum (${counts.platinum})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTierFilter(f.id)}
              className={`h-9 px-3.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                tierFilter === f.id
                  ? 'bg-[#1F4E46] text-white border-[#1F4E46]'
                  : 'bg-white text-[#57534E] border-[#DDD6CA]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="ค้นหาชื่อ, เบอร์โทร, อีเมล หรือรหัสสมาชิก..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#DDD6CA] bg-white text-sm"
        />
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-[#E7E2D8] overflow-x-auto shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-[#FAF8F5] border-b border-[#E7E2D8] text-xs text-[#57534E]">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">สมาชิก</th>
              <th className="text-left px-4 py-3 font-semibold">เบอร์โทร / อีเมล</th>
              <th className="text-left px-4 py-3 font-semibold">ระดับสมาชิก</th>
              <th className="text-right px-4 py-3 font-semibold">แต้มสะสม</th>
              <th className="text-right px-4 py-3 font-semibold">เข้าพัก / ยอดสะสม</th>
              <th className="text-right px-4 py-3 font-semibold">บันทึก</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0ECE4]">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#78716C]">
                  <Users className="w-6 h-6 mx-auto mb-1 opacity-40" />
                  ไม่พบข้อมูลสมาชิก
                </td>
              </tr>
            )}
            {filtered.map((m) => (
              <tr key={m.id} className="hover:bg-[#FAF8F5]">
                <td className="px-4 py-3">
                  <div className="font-bold text-[#1C1917] flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-[#B88A44]" />
                    {m.full_name}
                  </div>
                  <div className="text-[11px] text-[#78716C]">{m.member_code}</div>
                </td>
                <td className="px-4 py-3 text-xs text-[#57534E]">
                  <div className="font-medium text-[#1C1917]">{m.phone}</div>
                  {m.email && <div>{m.email}</div>}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={m.tier}
                    onChange={(e) => updateLocal(m.id, 'tier', e.target.value as MemberTier)}
                    className="h-9 px-2.5 rounded-lg border border-[#DDD6CA] bg-white text-xs font-semibold"
                  >
                    <option value="silver">
                      Silver (ลด {MEMBER_TIERS.silver.discountPercent}%)
                    </option>
                    <option value="gold">
                      Gold (ลด {MEMBER_TIERS.gold.discountPercent}%)
                    </option>
                    <option value="platinum">
                      Platinum (ลด {MEMBER_TIERS.platinum.discountPercent}%)
                    </option>
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <input
                    type="number"
                    min={0}
                    value={m.points}
                    onChange={(e) => updateLocal(m.id, 'points', Number(e.target.value))}
                    className="w-24 h-9 px-2.5 rounded-lg border border-[#DDD6CA] bg-white text-right text-xs font-bold"
                  />
                </td>
                <td className="px-4 py-3 text-right text-xs">
                  <div className="font-semibold text-[#1C1917]">{m.total_stays} ครั้ง</div>
                  <div className="text-[#78716C]">{formatBaht(m.total_spent)}</div>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    disabled={savingId === m.id}
                    onClick={() => saveMember(m)}
                    className="h-9 px-3 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {savedId === m.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> แล้ว
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" /> บันทึก
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
