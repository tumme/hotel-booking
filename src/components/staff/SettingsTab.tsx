'use client';

import { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Save,
  Search,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { HotelSettings } from '@/lib/types';

function resizeImageFile(
  file: File,
  maxDim: number,
  mimeType: 'image/png' | 'image/jpeg',
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('อ่านไฟล์รูปไม่สำเร็จ'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์ไม่ใช่รูปภาพที่รองรับ'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL(mimeType, quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SettingsTab({
  onSaved,
}: {
  onSaved?: (settings: HotelSettings) => void;
}) {
  const [settings, setSettings] = useState<HotelSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/staff/settings')
      .then((r) => r.json())
      .then((d) => setSettings(d.settings || null))
      .catch(() => setError('ไม่สามารถโหลดการตั้งค่าโรงแรมได้'));
  }, []);

  const update = <K extends keyof HotelSettings>(field: K, val: HotelSettings[K]) => {
    setSettings((prev) => (prev ? { ...prev, [field]: val } : prev));
  };

  const handleLogoUpload = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    try {
      // Preserve transparency with PNG for logos
      const dataUrl = await resizeImageFile(file, 400, 'image/png');
      update('logo_url', dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'อัปโหลดโลโก้ไม่สำเร็จ');
    }
  };

  const handleHeroUpload = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    try {
      const dataUrl = await resizeImageFile(file, 1400, 'image/jpeg', 0.82);
      update('hero_image', dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'อัปโหลดรูปหน้าปกไม่สำเร็จ');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/staff/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'บันทึกไม่สำเร็จ');
      setSettings(data.settings);
      onSaved?.(data.settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <div className="text-sm text-[#78716C] py-8">กำลังโหลดการตั้งค่าโรงแรม...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
            ตั้งค่าโรงแรม โลโก้ และ SEO
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E]">
            ปรับแต่งชื่อโรงแรม โลโก้ รูปปก ข้อมูลติดต่อ พร้อมเพย์ และการตั้งค่า SEO สำหรับ Google และโซเชียล
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-11 px-6 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white font-semibold text-sm flex items-center gap-2 shadow-xs cursor-pointer"
        >
          {saved ? (
            <>
              <Check className="w-4 h-4" /> บันทึกแล้ว
            </>
          ) : (
            <>
              <Save className="w-4 h-4" /> {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
          {error}
        </div>
      )}

      {/* Brand Identity: Logo & Hotel Name */}
      <section className="bg-white rounded-2xl border border-[#E7E2D8] p-5 sm:p-6 space-y-5 shadow-xs">
        <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
          <Building2 className="w-5 h-5 text-[#1F4E46]" />
          แบรนด์โรงแรม (โลโก้ & ชื่อโรงแรม)
        </h2>

        {/* Live Header Preview */}
        <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DE] p-4">
          <div className="text-[11px] text-[#78716C] mb-2">ตัวอย่างแถบด้านบนหน้าเว็บลูกค้า:</div>
          <div className="bg-white rounded-xl border border-[#E7E2D8] px-4 py-3 flex items-center gap-3">
            {settings.logo_url ? (
              <img
                src={settings.logo_url}
                alt="Hotel Logo Preview"
                className="w-10 h-10 rounded-xl object-contain bg-white border border-[#E7E2D8] p-0.5 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#1F4E46] text-[#F5E6C8] flex items-center justify-center shrink-0">
                <Sun className="w-5 h-5" />
              </div>
            )}
            <div className="leading-tight">
              <div className="font-bold text-sm text-[#1C1917]">{settings.name}</div>
              <div className="text-[11px] text-[#78716C]">{settings.name_en}</div>
            </div>
          </div>
        </div>

        {/* Logo Upload & URL */}
        <div className="space-y-2.5">
          <label className="block text-xs font-semibold text-[#57534E]">โลโก้โรงแรม (Logo)</label>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="h-10 px-4 rounded-xl bg-[#EEF5F3] hover:bg-[#DFECE8] text-[#1F4E46] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition">
              <Upload className="w-4 h-4" />
              <span>อัปโหลดไฟล์โลโก้ (PNG / JPG)</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  handleLogoUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>

            {settings.logo_url && (
              <button
                type="button"
                onClick={() => update('logo_url', '')}
                className="h-10 px-3.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                ลบโลโก้ (ใช้ไอคอนเริ่มต้น)
              </button>
            )}
          </div>
          <input
            type="text"
            placeholder="หรือวางลิงก์ URL รูปโลโก้ (https://...)"
            value={settings.logo_url.startsWith('data:') ? '' : settings.logo_url}
            onChange={(e) => update('logo_url', e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-xs"
          />
        </div>

        {/* Hotel Names & Tagline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              ชื่อโรงแรม (ภาษาไทย) *
            </label>
            <input
              type="text"
              required
              value={settings.name}
              onChange={(e) => update('name', e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              ชื่อโรงแรม (ภาษาอังกฤษ)
            </label>
            <input
              type="text"
              value={settings.name_en}
              onChange={(e) => update('name_en', e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#57534E] mb-1.5">
              สโลแกน / คำโปรยหน้าแรก
            </label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => update('tagline', e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
        </div>
      </section>

      {/* Hero Cover Image */}
      <section className="bg-white rounded-2xl border border-[#E7E2D8] p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[#1F4E46]" />
            รูปหน้าปกโรงแรม (Hero Banner)
          </h2>
          <label className="h-9 px-3.5 rounded-xl bg-[#EEF5F3] hover:bg-[#DFECE8] text-[#1F4E46] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>เปลี่ยนรูปปก</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                handleHeroUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        </div>
        <div className="h-44 rounded-2xl overflow-hidden border border-[#E7E2D8] bg-[#FAF8F5]">
          <img
            src={settings.hero_image}
            alt="Hero Preview"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Contact, Hours & PromptPay */}
      <section className="bg-white rounded-2xl border border-[#E7E2D8] p-5 sm:p-6 space-y-4 shadow-xs">
        <h2 className="font-bold text-base text-[#1C1917]">ข้อมูลติดต่อ เวลาเช็กอิน และพร้อมเพย์</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#57534E] mb-1">ที่อยู่โรงแรม</label>
            <input
              type="text"
              value={settings.address}
              onChange={(e) => update('address', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">เบอร์โทรศัพท์</label>
            <input
              type="text"
              value={settings.phone}
              onChange={(e) => update('phone', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">LINE ID</label>
            <input
              type="text"
              value={settings.line_id}
              onChange={(e) => update('line_id', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">เวลาเช็กอิน</label>
            <input
              type="text"
              value={settings.check_in_time}
              onChange={(e) => update('check_in_time', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">เวลาเช็กเอาต์</label>
            <input
              type="text"
              value={settings.check_out_time}
              onChange={(e) => update('check_out_time', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">
              หมายเลข PromptPay (เบอร์โทร/เลขนิติบุคคล)
            </label>
            <input
              type="text"
              value={settings.promptpay_id}
              onChange={(e) => update('promptpay_id', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">
              ชื่อบัญชี PromptPay
            </label>
            <input
              type="text"
              value={settings.promptpay_name}
              onChange={(e) => update('promptpay_name', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>
        </div>
      </section>

      {/* SEO & Social Sharing Section */}
      <section className="bg-white rounded-2xl border border-[#E7E2D8] p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#1F4E46]" />
            ตั้งค่า SEO (Google Search & แชร์ลิงก์ LINE / Facebook)
          </h2>
          <div className="flex items-center gap-2 text-[11px]">
            <a
              href="/robots.txt"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8F5] border border-[#E7E2D8] text-[#57534E] hover:text-[#1F4E46]"
            >
              robots.txt <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8F5] border border-[#E7E2D8] text-[#57534E] hover:text-[#1F4E46]"
            >
              sitemap.xml <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Live Google Search Snippet Preview */}
        <div className="bg-[#FAF8F5] rounded-2xl border border-[#ECE7DE] p-4 space-y-2">
          <div className="text-[11px] font-medium text-[#78716C] flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5" /> ตัวอย่างการแสดงผลบน Google Search:
          </div>
          <div className="bg-white rounded-xl border border-[#E7E2D8] p-4 space-y-1">
            <div className="text-xs text-[#57534E] truncate">
              {settings.seo_site_url || 'https://hotel-booking-ochre-ten.vercel.app'}
            </div>
            <div className="text-base font-semibold text-[#1a0dab] leading-snug line-clamp-1">
              {settings.seo_title || `${settings.name} | จองห้องพักออนไลน์`}
            </div>
            <div className="text-xs text-[#4d5156] leading-relaxed line-clamp-2">
              {settings.seo_description || settings.tagline}
            </div>
          </div>
        </div>

        {/* SEO Fields */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[#57534E]">
                Meta Title (หัวข้อที่แสดงบน Google และแท็บเบราว์เซอร์)
              </label>
              <span
                className={`text-[11px] ${
                  settings.seo_title.length > 60 ? 'text-amber-600 font-semibold' : 'text-[#78716C]'
                }`}
              >
                {settings.seo_title.length} / 60 ตัวอักษร
              </span>
            </div>
            <input
              type="text"
              placeholder={`${settings.name} | จองห้องพักออนไลน์ราคาดีที่สุด`}
              value={settings.seo_title}
              onChange={(e) => update('seo_title', e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[#57534E]">
                Meta Description (คำอธิบายเว็บไซต์บน Google)
              </label>
              <span
                className={`text-[11px] ${
                  settings.seo_description.length > 160
                    ? 'text-amber-600 font-semibold'
                    : 'text-[#78716C]'
                }`}
              >
                {settings.seo_description.length} / 160 ตัวอักษร
              </span>
            </div>
            <textarea
              rows={3}
              placeholder="คำอธิบายจุดเด่นโรงแรม ทำเล และข้อเสนอจองตรง..."
              value={settings.seo_description}
              onChange={(e) => update('seo_description', e.target.value)}
              className="w-full p-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">
              คำค้นหา (Keywords — คั่นด้วยเครื่องหมายจุลภาค ,)
            </label>
            <input
              type="text"
              placeholder="จองโรงแรม, บูทีคโฮเทล, ที่พักเชียงใหม่, ที่พักนิมมาน"
              value={settings.seo_keywords}
              onChange={(e) => update('seo_keywords', e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">
                URL หลักของเว็บไซต์ (Site URL / Canonical)
              </label>
              <input
                type="url"
                placeholder="https://hotel-booking-ochre-ten.vercel.app"
                value={settings.seo_site_url}
                onChange={(e) => update('seo_site_url', e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">
                Google Search Console Verification Code
              </label>
              <input
                type="text"
                placeholder="เช่น google-site-verification token"
                value={settings.seo_google_verification}
                onChange={(e) => update('seo_google_verification', e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">
              URL รูปภาพแชร์โซเชียล (OG Image สำหรับ LINE / Facebook · แนะนำ 1200×630px)
            </label>
            <input
              type="text"
              placeholder="เว้นว่างไว้เพื่อใช้รูปปกหน้าแรก (/images/hero.jpg) หรือวาง https://..."
              value={settings.seo_og_image}
              onChange={(e) => update('seo_og_image', e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
            />
          </div>

          <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#FAF8F5] border border-[#ECE7DE] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.seo_allow_indexing}
              onChange={(e) => update('seo_allow_indexing', e.target.checked)}
              className="w-4 h-4 accent-[#1F4E46]"
            />
            <div>
              <div className="text-sm font-semibold text-[#1C1917]">
                อนุญาตให้ Google และ Search Engine เก็บดัชนีเว็บไซต์ (Index)
              </div>
              <div className="text-[11px] text-[#78716C]">
                ระบบจะปิดกั้นหน้าหลังบ้าน (/staff) และ API ไม่ให้ติด Google ให้อัตโนมัติอยู่แล้ว
              </div>
            </div>
          </label>
        </div>
      </section>
    </form>
  );
}
