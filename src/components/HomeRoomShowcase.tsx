'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BedDouble, Images, Maximize2, Users } from 'lucide-react';
import { RoomGalleryLightbox } from '@/components/RoomGalleryLightbox';
import { formatBaht } from '@/lib/pricing';
import type { RoomType } from '@/lib/types';

export function HomeRoomShowcase({
  roomTypes,
  today,
  defaultOut,
}: {
  roomTypes: RoomType[];
  today: string;
  defaultOut: string;
}) {
  const [lightboxRoom, setLightboxRoom] = useState<RoomType | null>(null);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {roomTypes.map((rt) => (
          <div
            key={rt.id}
            className="bg-white rounded-2xl overflow-hidden border border-[#E7E2D8] shadow-xs flex flex-col"
          >
            <button
              type="button"
              onClick={() => setLightboxRoom(rt)}
              className="relative h-52 overflow-hidden bg-[#EAE5DC] text-left group cursor-pointer"
            >
              <img
                src={rt.images[0]}
                alt={rt.name}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition" />

              <span className="absolute top-2.5 left-2.5 bg-black/65 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                <Images className="w-3.5 h-3.5" />
                ดูรูปทั้งหมด ({rt.images.length})
              </span>

              <div className="absolute bottom-2.5 right-2.5 bg-black/75 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1 rounded-lg">
                เริ่มต้น {formatBaht(rt.weekday_price)}/คืน
              </div>
            </button>

            <div className="p-4 flex-1 flex flex-col">
              <div className="text-[11px] font-medium text-[#B88A44]">{rt.name_en}</div>
              <h3 className="font-bold text-base text-[#1C1917] mt-0.5">{rt.name}</h3>
              <p className="text-xs text-[#57534E] mt-1.5 line-clamp-2 leading-relaxed">
                {rt.description}
              </p>

              <div className="flex flex-wrap gap-2 mt-3 text-[11px] text-[#57534E]">
                <span className="inline-flex items-center gap-1 bg-[#FAF8F5] px-2 py-1 rounded-lg border border-[#ECE7DE]">
                  <Maximize2 className="w-3 h-3 text-[#1F4E46]" /> {rt.size_sqm} ตร.ม.
                </span>
                <span className="inline-flex items-center gap-1 bg-[#FAF8F5] px-2 py-1 rounded-lg border border-[#ECE7DE]">
                  <Users className="w-3 h-3 text-[#1F4E46]" /> สูงสุด {rt.max_guests} ท่าน
                </span>
                <span className="inline-flex items-center gap-1 bg-[#FAF8F5] px-2 py-1 rounded-lg border border-[#ECE7DE]">
                  <BedDouble className="w-3 h-3 text-[#1F4E46]" />{' '}
                  {rt.bed_type.split('(')[0].trim()}
                </span>
              </div>

              <div className="mt-4 pt-3 border-t border-[#F0ECE4] flex items-center justify-between">
                <div className="text-xs text-[#78716C]">
                  วันหยุด {formatBaht(rt.weekend_price)} · เทศกาล {formatBaht(rt.holiday_price)}
                </div>
                <Link
                  href={`/search?checkIn=${today}&checkOut=${defaultOut}&guests=${Math.min(2, rt.max_guests)}`}
                  className="text-xs font-semibold text-[#1F4E46] hover:text-[#163A34]"
                >
                  เลือกวันพัก →
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      <RoomGalleryLightbox
        open={Boolean(lightboxRoom)}
        images={lightboxRoom?.images || []}
        title={lightboxRoom?.name}
        onClose={() => setLightboxRoom(null)}
      />
    </>
  );
}
