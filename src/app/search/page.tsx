'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BedDouble,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Expand,
  Images,
  Info,
  Maximize2,
  Users,
  X,
} from 'lucide-react';
import { GuestHeader } from '@/components/GuestHeader';
import { RoomGalleryLightbox } from '@/components/RoomGalleryLightbox';
import { SearchBox } from '@/components/SearchBox';
import {
  addDays,
  formatBaht,
  formatThaiDate,
  formatThaiShortDate,
  getTodayISO,
} from '@/lib/pricing';
import type { NightlyRate, RoomType } from '@/lib/types';

interface SearchResultItem {
  roomType: RoomType;
  availableCount: number;
  nights: number;
  averageNightlyPrice: number;
  totalPrice: number;
  breakdown: NightlyRate[];
}

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const today = getTodayISO();

  const checkIn = searchParams.get('checkIn') || today;
  const checkOut = searchParams.get('checkOut') || addDays(today, 2);
  const guests = Math.max(1, Number(searchParams.get('guests') || '2'));

  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDetail, setSelectedDetail] = useState<SearchResultItem | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [expandedRateId, setExpandedRateId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetch(
      `/api/rooms/search?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}&guests=${guests}`
    )
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'เกิดข้อผิดพลาด');
        if (active) setResults(data.results || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [checkIn, checkOut, guests]);

  const handleSelectBook = (roomTypeId: string) => {
    const params = new URLSearchParams({
      roomTypeId,
      checkIn,
      checkOut,
      guests: String(guests),
    });
    router.push(`/book?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      <GuestHeader />

      <main className="max-w-5xl mx-auto w-full px-4 py-5 sm:py-8 space-y-6">
        <SearchBox
          key={`${checkIn}-${checkOut}-${guests}`}
          initialCheckIn={checkIn}
          initialCheckOut={checkOut}
          initialGuests={guests}
          compact
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-[#1C1917]">
              ห้องพักที่ว่างในช่วงวันที่เลือก
            </h1>
            <p className="text-xs sm:text-sm text-[#57534E] mt-0.5">
              {formatThaiDate(checkIn)} – {formatThaiDate(checkOut)} · ผู้เข้าพัก {guests} ท่าน
            </p>
          </div>
          {!loading && !error && (
            <span className="text-xs font-medium bg-[#EEF5F3] text-[#1F4E46] px-3 py-1.5 rounded-full">
              พบ {results.length} ประเภทห้องที่ว่าง
            </span>
          )}
        </div>

        {loading && (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-[#E7E2D8] p-4 animate-pulse h-48"
              />
            ))}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
            {error}
          </div>
        )}

        {!loading && !error && results.length === 0 && (
          <div className="bg-white rounded-2xl border border-[#E7E2D8] p-8 text-center">
            <p className="font-semibold text-[#1C1917]">
              ขออภัย ไม่มีห้องพักว่างในช่วงวันที่หรือจำนวนผู้เข้าพักที่เลือก
            </p>
            <p className="text-xs text-[#78716C] mt-1">
              ลองเปลี่ยนวันเข้าพัก หรือลดจำนวนผู้เข้าพักต่อห้อง (สูงสุด 4 ท่านสำหรับ Family Suite)
            </p>
          </div>
        )}

        <div className="space-y-4">
          {results.map((item) => {
            const { roomType } = item;
            const isExpanded = expandedRateId === roomType.id;
            return (
              <article
                key={roomType.id}
                className="bg-white rounded-2xl border border-[#E7E2D8] shadow-xs overflow-hidden flex flex-col sm:flex-row"
              >
                {/* Room Photo */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDetail(item);
                    setActivePhotoIdx(0);
                  }}
                  className="sm:w-72 h-52 sm:h-auto relative overflow-hidden bg-[#EAE5DC] shrink-0 text-left cursor-pointer group"
                >
                  <img
                    src={roomType.images[0]}
                    alt={roomType.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <span className="absolute top-3 left-3 bg-[#1F4E46] text-white text-xs font-semibold px-2.5 py-1 rounded-lg shadow-sm">
                    ว่าง {item.availableCount} ห้อง
                  </span>
                  <span className="absolute bottom-3 right-3 bg-black/70 text-white text-[11px] font-medium px-2.5 py-1 rounded-lg backdrop-blur-sm inline-flex items-center gap-1.5">
                    <Images className="w-3.5 h-3.5" />
                    ดูรูป ({roomType.images.length})
                  </span>
                </button>

                {/* Room Info */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-medium text-[#B88A44]">
                          {roomType.name_en}
                        </span>
                        <h2 className="text-lg font-bold text-[#1C1917]">{roomType.name}</h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDetail(item);
                          setActivePhotoIdx(0);
                        }}
                        className="text-xs font-medium text-[#1F4E46] inline-flex items-center gap-1 bg-[#EEF5F3] px-2.5 py-1.5 rounded-lg hover:bg-[#DFECE8] shrink-0 cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5" />
                        รายละเอียดห้อง
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-2.5 text-xs text-[#57534E]">
                      <span className="inline-flex items-center gap-1 bg-[#FAF8F5] px-2.5 py-1 rounded-lg border border-[#ECE7DE]">
                        <Maximize2 className="w-3.5 h-3.5 text-[#1F4E46]" /> {roomType.size_sqm} ตร.ม.
                      </span>
                      <span className="inline-flex items-center gap-1 bg-[#FAF8F5] px-2.5 py-1 rounded-lg border border-[#ECE7DE]">
                        <BedDouble className="w-3.5 h-3.5 text-[#1F4E46]" /> {roomType.bed_type}
                      </span>
                      <span className="inline-flex items-center gap-1 bg-[#FAF8F5] px-2.5 py-1 rounded-lg border border-[#ECE7DE]">
                        <Users className="w-3.5 h-3.5 text-[#1F4E46]" /> สูงสุด {roomType.max_guests} ท่าน
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {roomType.amenities.slice(0, 4).map((a) => (
                        <span
                          key={a}
                          className="text-[11px] text-[#57534E] inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3 text-[#1F4E46]" /> {a}
                        </span>
                      ))}
                      {roomType.amenities.length > 4 && (
                        <span className="text-[11px] text-[#78716C]">
                          +{roomType.amenities.length - 4} รายการ
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pricing & CTA */}
                  <div className="pt-3 border-t border-[#F0ECE4]">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <div className="text-xs text-[#78716C]">
                          เฉลี่ย{' '}
                          <span className="font-semibold text-[#1C1917]">
                            {formatBaht(item.averageNightlyPrice)}
                          </span>{' '}
                          / คืน
                        </div>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span className="text-2xl font-bold text-[#1F4E46]">
                            {formatBaht(item.totalPrice)}
                          </span>
                          <span className="text-xs text-[#78716C]">
                            รวม {item.nights} คืน (รวมอาหารเช้า)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRateId(isExpanded ? null : roomType.id)
                          }
                          className="text-[11px] text-[#B88A44] font-medium inline-flex items-center gap-0.5 mt-1 cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              ซ่อนรายละเอียดราคาแต่ละคืน <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              ดูราคาแต่ละคืน <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectBook(roomType.id)}
                        className="w-full sm:w-auto px-6 h-11 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white font-semibold text-sm shadow-sm transition cursor-pointer"
                      >
                        เลือกจองห้องนี้
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 bg-[#FAF8F5] rounded-xl p-3 border border-[#ECE7DE] space-y-1.5 text-xs">
                        {item.breakdown.map((b) => (
                          <div key={b.date} className="flex items-center justify-between">
                            <span className="text-[#57534E]">
                              คืนวันที่ {formatThaiShortDate(b.date)}{' '}
                              <span className="text-[11px] text-[#78716C]">({b.label})</span>
                            </span>
                            <span className="font-medium text-[#1C1917]">
                              {formatBaht(b.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>

      {/* Room Detail Modal */}
      {selectedDetail && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedDetail(null)}
        >
          <div
            className="bg-white w-full sm:max-w-xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-60 sm:h-72 bg-[#1C1917] shrink-0 group">
              <img
                src={selectedDetail.roomType.images[activePhotoIdx] || selectedDetail.roomType.images[0]}
                alt={selectedDetail.roomType.name}
                onClick={() => setLightboxOpen(true)}
                className="w-full h-full object-cover cursor-zoom-in"
              />
              <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />

              <span className="absolute top-3 left-3 bg-black/65 backdrop-blur-sm text-white text-xs font-medium px-2.5 py-1 rounded-lg">
                {activePhotoIdx + 1} / {selectedDetail.roomType.images.length}
              </span>

              <div className="absolute top-3 right-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="h-9 px-3 rounded-full bg-black/65 hover:bg-black/80 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Expand className="w-3.5 h-3.5" />
                  เต็มจอ
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDetail(null)}
                  className="w-9 h-9 rounded-full bg-black/65 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {selectedDetail.roomType.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIdx(
                        (i) =>
                          (i - 1 + selectedDetail.roomType.images.length) %
                          selectedDetail.roomType.images.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                    aria-label="รูปก่อนหน้า"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIdx(
                        (i) => (i + 1) % selectedDetail.roomType.images.length
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                    aria-label="รูปถัดไป"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip inside Modal */}
            {selectedDetail.roomType.images.length > 1 && (
              <div className="px-4 py-2.5 bg-[#FAF8F5] border-b border-[#ECE7DE] flex gap-2 overflow-x-auto shrink-0">
                {selectedDetail.roomType.images.map((img, idx) => (
                  <button
                    key={`${img.slice(0, 32)}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`w-16 h-11 rounded-lg overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                      idx === activePhotoIdx
                        ? 'border-[#1F4E46] opacity-100'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`รูปที่ ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="p-5 overflow-y-auto space-y-4">
              <div>
                <div className="text-xs font-medium text-[#B88A44]">
                  {selectedDetail.roomType.name_en}
                </div>
                <h3 className="text-xl font-bold text-[#1C1917]">
                  {selectedDetail.roomType.name}
                </h3>
                <p className="text-sm text-[#57534E] mt-1.5 leading-relaxed">
                  {selectedDetail.roomType.description}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-[#FAF8F5] rounded-xl p-3 border border-[#ECE7DE]">
                  <Maximize2 className="w-4 h-4 text-[#1F4E46] mx-auto mb-1" />
                  <div className="text-xs font-semibold">{selectedDetail.roomType.size_sqm} ตร.ม.</div>
                  <div className="text-[10px] text-[#78716C]">ขนาดห้อง</div>
                </div>
                <div className="bg-[#FAF8F5] rounded-xl p-3 border border-[#ECE7DE]">
                  <Users className="w-4 h-4 text-[#1F4E46] mx-auto mb-1" />
                  <div className="text-xs font-semibold">
                    {selectedDetail.roomType.max_guests} ท่าน
                  </div>
                  <div className="text-[10px] text-[#78716C]">ผู้เข้าพักสูงสุด</div>
                </div>
                <div className="bg-[#FAF8F5] rounded-xl p-3 border border-[#ECE7DE]">
                  <BedDouble className="w-4 h-4 text-[#1F4E46] mx-auto mb-1" />
                  <div className="text-xs font-semibold truncate">
                    {selectedDetail.roomType.bed_type.split(' ')[1] || 'เตียงใหญ่'}
                  </div>
                  <div className="text-[10px] text-[#78716C]">ประเภทเตียง</div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-[#1C1917] mb-2">รายละเอียดเตียง</h4>
                <p className="text-xs text-[#57534E] bg-[#FAF8F5] px-3 py-2 rounded-xl border border-[#ECE7DE]">
                  {selectedDetail.roomType.bed_type}
                </p>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-[#1C1917] mb-2">
                  สิ่งอำนวยความสะดวกในห้อง
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {selectedDetail.roomType.amenities.map((amenity) => (
                    <div
                      key={amenity}
                      className="flex items-center gap-2 text-xs text-[#44403C]"
                    >
                      <Check className="w-3.5 h-3.5 text-[#1F4E46] shrink-0" />
                      <span>{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#ECE7DE] bg-[#FAF8F5] flex items-center justify-between gap-3 shrink-0">
              <div>
                <div className="text-xs text-[#78716C]">ราคารวม {selectedDetail.nights} คืน</div>
                <div className="text-xl font-bold text-[#1F4E46]">
                  {formatBaht(selectedDetail.totalPrice)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSelectBook(selectedDetail.roomType.id)}
                className="px-6 h-11 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white font-semibold text-sm cursor-pointer"
              >
                จองห้องนี้เลย
              </button>
            </div>
          </div>
        </div>
      )}

      <RoomGalleryLightbox
        open={lightboxOpen && Boolean(selectedDetail)}
        images={selectedDetail?.roomType.images || []}
        title={selectedDetail?.roomType.name}
        initialIndex={activePhotoIdx}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-sm text-[#78716C]">
          กำลังค้นหาห้องว่าง...
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
