'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, Wrench } from 'lucide-react';
import type { Room, RoomStatus } from '@/lib/types';

const STATUS_META: Record<
  RoomStatus,
  { label: string; badgeCls: string; activeCls: string }
> = {
  clean: {
    label: 'สะอาด',
    badgeCls: 'bg-emerald-100 text-emerald-800',
    activeCls: 'bg-emerald-600 text-white border-emerald-600',
  },
  dirty: {
    label: 'รอทำความสะอาด',
    badgeCls: 'bg-amber-100 text-amber-900',
    activeCls: 'bg-amber-500 text-white border-amber-500',
  },
  maintenance: {
    label: 'ปิดซ่อม',
    badgeCls: 'bg-red-100 text-red-800',
    activeCls: 'bg-red-600 text-white border-red-600',
  },
};

export function RoomStatusTab({
  refreshKey,
  onUpdated,
}: {
  refreshKey: number;
  onUpdated: () => void;
}) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [filter, setFilter] = useState<'all' | RoomStatus>('all');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const load = () => {
    fetch('/api/staff/rooms')
      .then((r) => r.json())
      .then((d) => setRooms(d.rooms || []));
  };

  useEffect(() => {
    load();
  }, [refreshKey]);

  const setStatus = async (roomId: number, status: RoomStatus) => {
    setUpdatingId(roomId);
    try {
      const res = await fetch(`/api/staff/rooms/${roomId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = await res.json();
        setRooms((prev) => prev.map((r) => (r.id === roomId ? data.room : r)));
        onUpdated();
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const counts = {
    all: rooms.length,
    clean: rooms.filter((r) => r.status === 'clean').length,
    dirty: rooms.filter((r) => r.status === 'dirty').length,
    maintenance: rooms.filter((r) => r.status === 'maintenance').length,
  };

  const visible = filter === 'all' ? rooms : rooms.filter((r) => r.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
            สถานะห้องพัก (15 ห้อง)
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E]">
            แตะเปลี่ยนสถานะได้ทันที · ห้องที่ตั้งเป็น &ldquo;ปิดซ่อม&rdquo; จะถูกปิดการขายบนหน้าเว็บลูกค้าอัตโนมัติ
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${counts.all})` },
              { id: 'clean', label: `สะอาด (${counts.clean})` },
              { id: 'dirty', label: `รอทำความสะอาด (${counts.dirty})` },
              { id: 'maintenance', label: `ปิดซ่อม (${counts.maintenance})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`h-9 px-3.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                filter === f.id
                  ? 'bg-[#1F4E46] text-white border-[#1F4E46]'
                  : 'bg-white text-[#57534E] border-[#DDD6CA]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((room) => (
          <div
            key={room.id}
            className="bg-white rounded-2xl border border-[#E7E2D8] p-4 shadow-xs space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-lg font-bold text-[#1C1917]">ห้อง {room.room_number}</div>
                <div className="text-xs text-[#78716C]">
                  ชั้น {room.floor} · {room.room_type_name}
                </div>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  STATUS_META[room.status].badgeCls
                }`}
              >
                {STATUS_META[room.status].label}
              </span>
            </div>

            {room.notes && (
              <div className="text-xs text-[#57534E] bg-[#FAF8F5] rounded-xl px-3 py-2 border border-[#ECE7DE]">
                {room.notes}
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <button
                type="button"
                disabled={updatingId === room.id}
                onClick={() => setStatus(room.id, 'clean')}
                className={`h-10 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                  room.status === 'clean'
                    ? STATUS_META.clean.activeCls
                    : 'border-[#DDD6CA] text-[#57534E] hover:bg-emerald-50'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                สะอาด
              </button>
              <button
                type="button"
                disabled={updatingId === room.id}
                onClick={() => setStatus(room.id, 'dirty')}
                className={`h-10 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                  room.status === 'dirty'
                    ? STATUS_META.dirty.activeCls
                    : 'border-[#DDD6CA] text-[#57534E] hover:bg-amber-50'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                รอทำความสะอาด
              </button>
              <button
                type="button"
                disabled={updatingId === room.id}
                onClick={() => setStatus(room.id, 'maintenance')}
                className={`h-10 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                  room.status === 'maintenance'
                    ? STATUS_META.maintenance.activeCls
                    : 'border-[#DDD6CA] text-[#57534E] hover:bg-red-50'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                ปิดซ่อม
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
