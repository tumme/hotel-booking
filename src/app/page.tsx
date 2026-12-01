import Link from 'next/link';
import {
  BedDouble,
  Car,
  Clock,
  Coffee,
  MapPin,
  Maximize2,
  Phone,
  Sparkles,
  Star,
  Users,
  Waves,
  Wifi,
} from 'lucide-react';
import { GuestHeader } from '@/components/GuestHeader';
import { SearchBox } from '@/components/SearchBox';
import { getHotelSettings, getRoomTypes } from '@/lib/db';
import { addDays, formatBaht, getTodayISO } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

const HIGHLIGHTS = [
  { icon: Waves, title: 'สระว่ายน้ำกลางสวน', desc: 'ระบบเกลือ เปิดบริการ 07:00–21:00 น.' },
  { icon: Coffee, title: 'อาหารเช้าฟรีทุกห้อง', desc: 'เมนูไทย-นานาชาติและกาแฟดริปเชียงใหม่' },
  { icon: Wifi, title: 'Wi-Fi ความเร็วสูง', desc: 'ครอบคลุมทุกห้องพักและพื้นที่ส่วนกลาง' },
  { icon: Car, title: 'ที่จอดรถส่วนตัวฟรี', desc: 'มีระบบรักษาความปลอดภัย 24 ชั่วโมง' },
  { icon: MapPin, title: 'ทำเลใจกลางนิมมานฯ', desc: 'เดินถึงคาเฟ่และร้านอาหารชื่อดังใน 3 นาที' },
  { icon: Sparkles, title: 'บูทีคส่วนตัว 15 ห้อง', desc: 'เงียบสงบ เป็นส่วนตัว ดูแลอย่างใกล้ชิด' },
];

export default async function HomePage() {
  const [roomTypes, settings] = await Promise.all([getRoomTypes(), getHotelSettings()]);
  const today = getTodayISO();
  const defaultOut = addDays(today, 2);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <GuestHeader initialSettings={settings} />

      {/* Hero Section */}
      <section className="relative">
        <div className="relative h-[340px] sm:h-[420px] w-full overflow-hidden">
          <img
            src={settings.hero_image || '/images/hero.jpg'}
            alt={settings.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/15" />

          <div className="absolute inset-0 max-w-5xl mx-auto px-4 flex flex-col justify-end pb-14 sm:pb-16 text-white">
            <div className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium w-fit mb-3">
              <Star className="w-3.5 h-3.5 text-[#FBBF24] fill-[#FBBF24]" />
              <span>4.9 (320+ รีวิว) · บูทีคโฮเทล</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
              {settings.name}
            </h1>
            <p className="text-sm sm:text-base text-white/90 mt-1.5 max-w-xl">
              {settings.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/85 mt-3">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {settings.address}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> เช็กอิน {settings.check_in_time} · เช็กเอาต์{' '}
                {settings.check_out_time}
              </span>
            </div>
          </div>
        </div>

        {/* Floating Search Box */}
        <div className="max-w-5xl mx-auto px-4 -mt-10 relative z-10">
          <SearchBox initialCheckIn={today} initialCheckOut={defaultOut} initialGuests={2} />
        </div>
      </section>

      {/* Highlights */}
      <section className="max-w-5xl mx-auto w-full px-4 py-10 sm:py-12">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B88A44]">
            Why Stay With Us
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1C1917] mt-0.5">
            จุดเด่นของโรงแรม
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-2xl p-4 border border-[#E7E2D8] shadow-xs flex flex-col gap-2"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EEF5F3] text-[#1F4E46] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-[#1C1917]">{item.title}</h3>
                  <p className="text-xs text-[#78716C] mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Room Types Showcase */}
      <section className="max-w-5xl mx-auto w-full px-4 pb-12">
        <div className="flex items-end justify-between gap-2 mb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B88A44]">
              Accommodations
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1C1917] mt-0.5">
              ประเภทห้องพักของเรา
            </h2>
          </div>
          <Link
            href={`/search?checkIn=${today}&checkOut=${defaultOut}&guests=2`}
            className="text-xs sm:text-sm font-semibold text-[#1F4E46] hover:underline"
          >
            เช็กห้องว่างทั้งหมด →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {roomTypes.map((rt) => (
            <div
              key={rt.id}
              className="bg-white rounded-2xl overflow-hidden border border-[#E7E2D8] shadow-xs flex flex-col"
            >
              <div className="relative h-48 overflow-hidden bg-[#EAE5DC]">
                <img
                  src={rt.images[0]}
                  alt={rt.name}
                  className="w-full h-full object-cover hover:scale-105 transition duration-500"
                />
                <div className="absolute bottom-2.5 right-2.5 bg-black/70 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1 rounded-lg">
                  เริ่มต้น {formatBaht(rt.weekday_price)}/คืน
                </div>
              </div>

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
                    <BedDouble className="w-3 h-3 text-[#1F4E46]" /> {rt.bed_type.split('(')[0].trim()}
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
      </section>

      {/* Hotel Info Footer */}
      <footer className="mt-auto bg-[#1C1917] text-[#E7E2D8]">
        <div className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <h3 className="font-bold text-white text-base">{settings.name}</h3>
            <p className="text-xs text-[#A8A29E] mt-1">{settings.address}</p>
            <div className="flex flex-wrap gap-4 mt-3 text-xs text-[#D6D3D1]">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#B88A44]" /> {settings.phone}
              </span>
              <span>LINE: {settings.line_id}</span>
            </div>
          </div>
          <div className="sm:text-right flex flex-col sm:items-end justify-between gap-2 text-xs text-[#A8A29E]">
            <div>
              เช็กอิน {settings.check_in_time} น. · เช็กเอาต์ {settings.check_out_time} น.
            </div>
            <div className="flex items-center gap-3">
              <Link href="/manage" className="text-[#F5E6C8] hover:underline">
                จัดการการจอง
              </Link>
              <span>·</span>
              <Link href="/staff" className="text-[#F5E6C8] hover:underline">
                ระบบหลังบ้านพนักงาน
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
