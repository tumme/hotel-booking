'use client';

import { useEffect, useState } from 'react';
import {
  BedDouble,
  CalendarHeart,
  Check,
  ImagePlus,
  Link2,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatThaiDate } from '@/lib/pricing';
import { RoomGalleryLightbox } from '@/components/RoomGalleryLightbox';
import type { HolidayPeriod, Room, RoomType } from '@/lib/types';

type SubTab = 'room_types' | 'rooms' | 'holidays';

/**
 * Compresses an uploaded image file client-side to a JPEG data URL (max 1200px)
 * so it stores cleanly in PostgreSQL and works reliably on Vercel serverless.
 */
function compressImageToDataUrl(file: File, maxWidth = 1200, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('อ่านไฟล์รูปไม่สำเร็จ'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์ไม่ใช่รูปภาพที่รองรับ'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PricingTab({ onUpdated }: { onUpdated?: () => void }) {
  const [subTab, setSubTab] = useState<SubTab>('room_types');
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [holidays, setHolidays] = useState<HolidayPeriod[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Per-room-type temporary inputs for adding photo URL or amenity
  const [photoUrlInputs, setPhotoUrlInputs] = useState<Record<string, string>>({});
  const [amenityInputs, setAmenityInputs] = useState<Record<string, string>>({});
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);
  const [previewGallery, setPreviewGallery] = useState<{
    images: string[];
    title: string;
    index: number;
  } | null>(null);

  // Create new room type modal
  const [showNewTypeModal, setShowNewTypeModal] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeNameEn, setNewTypeNameEn] = useState('');
  const [newTypeSize, setNewTypeSize] = useState(32);
  const [newTypeGuests, setNewTypeGuests] = useState(2);
  const [newTypeBed, setNewTypeBed] = useState('1 เตียงคิงไซส์ (6 ฟุต)');
  const [newTypeWeekday, setNewTypeWeekday] = useState(1600);
  const [newTypeWeekend, setNewTypeWeekend] = useState(2000);
  const [newTypeHoliday, setNewTypeHoliday] = useState(2500);

  // Add individual room form
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newRoomFloor, setNewRoomFloor] = useState(1);
  const [newRoomTypeId, setNewRoomTypeId] = useState('standard');
  const [newRoomNotes, setNewRoomNotes] = useState('');

  // New holiday form
  const [holName, setHolName] = useState('');
  const [holStart, setHolStart] = useState('');
  const [holEnd, setHolEnd] = useState('');

  const loadAll = () => {
    Promise.all([
      fetch('/api/staff/pricing').then((r) => r.json()),
      fetch('/api/staff/rooms').then((r) => r.json()),
    ]).then(([pData, rData]) => {
      setRoomTypes(pData.roomTypes || []);
      setHolidays(pData.holidays || []);
      setRooms(rData.rooms || []);
      if (pData.roomTypes?.length > 0) {
        setNewRoomTypeId((prev) => prev || pData.roomTypes[0].id);
      }
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateLocalType = <K extends keyof RoomType>(id: string, field: K, value: RoomType[K]) => {
    setRoomTypes((prev) => prev.map((rt) => (rt.id === id ? { ...rt, [field]: value } : rt)));
  };

  const handlePhotoFilesUpload = async (roomTypeId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingFor(roomTypeId);
    setErrorMsg('');
    try {
      const compressed: string[] = [];
      for (const file of Array.from(files)) {
        const dataUrl = await compressImageToDataUrl(file);
        compressed.push(dataUrl);
      }
      const target = roomTypes.find((r) => r.id === roomTypeId);
      if (!target) return;
      const nextImages = [...target.images, ...compressed];
      updateLocalType(roomTypeId, 'images', nextImages);

      // Auto-save immediately so staff doesn't lose uploaded photos
      await saveRoomType({ ...target, images: nextImages });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'อัปโหลดรูปไม่สำเร็จ');
    } finally {
      setUploadingFor(null);
    }
  };

  const handleAddPhotoUrl = async (rt: RoomType) => {
    const url = (photoUrlInputs[rt.id] || '').trim();
    if (!url) return;
    const nextImages = [...rt.images, url];
    updateLocalType(rt.id, 'images', nextImages);
    setPhotoUrlInputs((prev) => ({ ...prev, [rt.id]: '' }));
    await saveRoomType({ ...rt, images: nextImages });
  };

  const handleSetCoverPhoto = async (rt: RoomType, idx: number) => {
    if (idx === 0) return;
    const nextImages = [rt.images[idx], ...rt.images.filter((_, i) => i !== idx)];
    updateLocalType(rt.id, 'images', nextImages);
    await saveRoomType({ ...rt, images: nextImages });
  };

  const handleRemovePhoto = async (rt: RoomType, idx: number) => {
    if (rt.images.length <= 1) {
      setErrorMsg('ต้องมีรูปภาพอย่างน้อย 1 รูปต่อประเภทห้อง');
      return;
    }
    const nextImages = rt.images.filter((_, i) => i !== idx);
    updateLocalType(rt.id, 'images', nextImages);
    await saveRoomType({ ...rt, images: nextImages });
  };

  const handleAddAmenity = (rt: RoomType) => {
    const val = (amenityInputs[rt.id] || '').trim();
    if (!val) return;
    updateLocalType(rt.id, 'amenities', [...rt.amenities, val]);
    setAmenityInputs((prev) => ({ ...prev, [rt.id]: '' }));
  };

  const handleRemoveAmenity = (rt: RoomType, idx: number) => {
    updateLocalType(
      rt.id,
      'amenities',
      rt.amenities.filter((_, i) => i !== idx)
    );
  };

  const saveRoomType = async (rt: RoomType) => {
    setSavingId(rt.id);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/staff/pricing/room-types/${rt.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: rt.name,
          name_en: rt.name_en,
          description: rt.description,
          size_sqm: rt.size_sqm,
          bed_type: rt.bed_type,
          max_guests: rt.max_guests,
          amenities: rt.amenities,
          images: rt.images,
          weekday_price: rt.weekday_price,
          weekend_price: rt.weekend_price,
          holiday_price: rt.holiday_price,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'บันทึกไม่สำเร็จ');
      setRoomTypes((prev) => prev.map((r) => (r.id === rt.id ? data.roomType : r)));
      setSavedId(rt.id);
      onUpdated?.();
      setTimeout(() => setSavedId(null), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setSavingId(null);
    }
  };

  const createRoomType = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = await fetch('/api/staff/pricing/room-types', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newTypeName,
        name_en: newTypeNameEn,
        size_sqm: newTypeSize,
        max_guests: newTypeGuests,
        bed_type: newTypeBed,
        weekday_price: newTypeWeekday,
        weekend_price: newTypeWeekend,
        holiday_price: newTypeHoliday,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'ไม่สามารถเพิ่มประเภทห้องได้');
      return;
    }
    setRoomTypes(data.roomTypes || []);
    setShowNewTypeModal(false);
    setNewTypeName('');
    setNewTypeNameEn('');
    onUpdated?.();
  };

  const createRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = await fetch('/api/staff/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        room_number: newRoomNumber,
        floor: newRoomFloor,
        room_type_id: newRoomTypeId,
        notes: newRoomNotes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'เพิ่มห้องไม่สำเร็จ');
      return;
    }
    setRooms(data.rooms || []);
    setNewRoomNumber('');
    setNewRoomNotes('');
    onUpdated?.();
  };

  const updateRoomField = async (room: Room, patch: Partial<Room>) => {
    setErrorMsg('');
    const res = await fetch(`/api/staff/rooms/${room.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'แก้ไขห้องไม่สำเร็จ');
      return;
    }
    setRooms((prev) => prev.map((r) => (r.id === room.id ? data.room : r)));
    onUpdated?.();
  };

  const deleteRoom = async (room: Room) => {
    if (!confirm(`ยืนยันการลบห้อง ${room.room_number}?`)) return;
    setErrorMsg('');
    const res = await fetch(`/api/staff/rooms/${room.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'ไม่สามารถลบห้องได้');
      return;
    }
    setRooms(data.rooms || []);
    onUpdated?.();
  };

  const addHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/staff/pricing/holidays', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: holName,
        start_date: holStart,
        end_date: holEnd,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setHolidays(data.holidays || []);
      setHolName('');
      setHolStart('');
      setHolEnd('');
    }
  };

  const deleteHoliday = async (id: number) => {
    const res = await fetch(`/api/staff/pricing/holidays/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      setHolidays(data.holidays || []);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1C1917]">
            จัดการห้อง รูปภาพ และราคา
          </h1>
          <p className="text-xs sm:text-sm text-[#57534E]">
            เพิ่ม/แก้ไขรูปห้องพัก รายละเอียด สิ่งอำนวยความสะดวก หมายเลขห้อง และราคาแต่ละช่วงเวลา
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'room_types', label: `ประเภทห้อง & รูปภาพ (${roomTypes.length})` },
              { id: 'rooms', label: `หมายเลขห้อง (${rooms.length})` },
              { id: 'holidays', label: `ช่วงเทศกาล (${holidays.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSubTab(t.id);
                setErrorMsg('');
              }}
              className={`h-10 px-4 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                subTab === t.id
                  ? 'bg-[#1F4E46] text-white border-[#1F4E46]'
                  : 'bg-white text-[#57534E] border-[#DDD6CA] hover:bg-[#FAF8F5]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-3.5 text-sm flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SUBTAB 1: Room Types, Photos, Details, Amenities, Prices */}
      {subTab === 'room_types' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowNewTypeModal(true)}
              className="h-10 px-4 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              เพิ่มประเภทห้องใหม่
            </button>
          </div>

          {roomTypes.map((rt) => (
            <div
              key={rt.id}
              className="bg-white rounded-2xl border border-[#E7E2D8] p-5 shadow-xs space-y-5"
            >
              {/* Header + Save */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#F0ECE4]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 min-w-[240px]">
                  <div>
                    <label className="block text-[11px] text-[#78716C] mb-0.5">
                      ชื่อประเภทห้อง (ไทย)
                    </label>
                    <input
                      type="text"
                      value={rt.name}
                      onChange={(e) => updateLocalType(rt.id, 'name', e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF8F5] border border-[#DDD6CA] font-bold text-sm text-[#1C1917]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#78716C] mb-0.5">
                      ชื่อภาษาอังกฤษ
                    </label>
                    <input
                      type="text"
                      value={rt.name_en}
                      onChange={(e) => updateLocalType(rt.id, 'name_en', e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF8F5] border border-[#DDD6CA] text-sm text-[#57534E]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={savingId === rt.id}
                  onClick={() => saveRoomType(rt)}
                  className="h-10 px-5 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 sm:mt-4"
                >
                  {savedId === rt.id ? (
                    <>
                      <Check className="w-4 h-4" /> บันทึกแล้ว
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> บันทึกทั้งหมด
                    </>
                  )}
                </button>
              </div>

              {/* Photo Gallery Manager */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#1C1917] flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-[#1F4E46]" />
                    รูปภาพห้องพัก ({rt.images.length} รูป)
                  </div>

                  <label className="h-9 px-3.5 rounded-xl bg-[#EEF5F3] hover:bg-[#DFECE8] text-[#1F4E46] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingFor === rt.id ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปจากเครื่อง'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingFor === rt.id}
                      onChange={(e) => {
                        handlePhotoFilesUpload(rt.id, e.target.files);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Thumbnails Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {rt.images.map((img, idx) => (
                    <div
                      key={`${rt.id}-img-${idx}`}
                      className="group relative rounded-xl overflow-hidden border border-[#E7E2D8] bg-[#FAF8F5] aspect-video"
                    >
                      <img
                        src={img}
                        alt={`${rt.name} ${idx + 1}`}
                        onClick={() =>
                          setPreviewGallery({ images: rt.images, title: rt.name, index: idx })
                        }
                        className="w-full h-full object-cover cursor-zoom-in"
                      />
                      {idx === 0 && (
                        <span className="absolute top-1.5 left-1.5 bg-[#1F4E46] text-white text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-current" /> รูปปก
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-1.5 flex items-center justify-end gap-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSetCoverPhoto(rt, idx)}
                            className="px-2 py-1 rounded-md bg-white/90 hover:bg-white text-[10px] font-semibold text-[#1C1917] cursor-pointer"
                            title="ตั้งเป็นรูปปก"
                          >
                            ตั้งปก
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(rt, idx)}
                          className="p-1 rounded-md bg-red-600/90 hover:bg-red-600 text-white cursor-pointer"
                          title="ลบรูป"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Image via URL */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      placeholder="หรือวาง URL รูปภาพ (https://...)"
                      value={photoUrlInputs[rt.id] || ''}
                      onChange={(e) =>
                        setPhotoUrlInputs((prev) => ({ ...prev, [rt.id]: e.target.value }))
                      }
                      className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddPhotoUrl(rt)}
                    className="h-9 px-3.5 rounded-xl border border-[#1F4E46] text-[#1F4E46] hover:bg-[#EEF5F3] text-xs font-semibold cursor-pointer"
                  >
                    + เพิ่มจากลิงก์
                  </button>
                </div>
              </div>

              {/* Room Specs & Description */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-[#F0ECE4]">
                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-[#57534E] mb-1">ขนาดห้อง (ตร.ม.)</label>
                  <input
                    type="number"
                    min={10}
                    value={rt.size_sqm}
                    onChange={(e) => updateLocalType(rt.id, 'size_sqm', Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF8F5] border border-[#DDD6CA] text-sm"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-[#57534E] mb-1">
                    ผู้เข้าพักสูงสุด (ท่าน)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={rt.max_guests}
                    onChange={(e) => updateLocalType(rt.id, 'max_guests', Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF8F5] border border-[#DDD6CA] text-sm"
                  />
                </div>
                <div className="sm:col-span-6">
                  <label className="block text-[11px] text-[#57534E] mb-1">ประเภทเตียง</label>
                  <input
                    type="text"
                    value={rt.bed_type}
                    onChange={(e) => updateLocalType(rt.id, 'bed_type', e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF8F5] border border-[#DDD6CA] text-sm"
                  />
                </div>
                <div className="sm:col-span-12">
                  <label className="block text-[11px] text-[#57534E] mb-1">รายละเอียดห้องพัก</label>
                  <textarea
                    rows={2}
                    value={rt.description}
                    onChange={(e) => updateLocalType(rt.id, 'description', e.target.value)}
                    className="w-full p-3 rounded-xl bg-[#FAF8F5] border border-[#DDD6CA] text-xs"
                  />
                </div>
              </div>

              {/* Amenities Tags */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#57534E]">สิ่งอำนวยความสะดวก</div>
                <div className="flex flex-wrap gap-1.5">
                  {rt.amenities.map((a, idx) => (
                    <span
                      key={`${a}-${idx}`}
                      className="inline-flex items-center gap-1 bg-[#FAF8F5] border border-[#E7E2D8] text-xs text-[#44403C] px-2.5 py-1 rounded-lg"
                    >
                      {a}
                      <button
                        type="button"
                        onClick={() => handleRemoveAmenity(rt, idx)}
                        className="text-[#A8A29E] hover:text-red-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2 max-w-md">
                  <input
                    type="text"
                    placeholder="เพิ่มสิ่งอำนวยความสะดวก เช่น อ่างจากุซซี่"
                    value={amenityInputs[rt.id] || ''}
                    onChange={(e) =>
                      setAmenityInputs((prev) => ({ ...prev, [rt.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddAmenity(rt);
                      }
                    }}
                    className="flex-1 h-9 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddAmenity(rt)}
                    className="h-9 px-3 rounded-xl bg-[#F3EFE8] hover:bg-[#E7E2D8] text-xs font-semibold text-[#1C1917] cursor-pointer"
                  >
                    + เพิ่ม
                  </button>
                </div>
              </div>

              {/* Pricing Tiers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#F0ECE4]">
                <div className="bg-[#FAF8F5] rounded-xl p-3 border border-[#ECE7DE]">
                  <label className="block text-xs font-medium text-[#57534E] mb-1">
                    ราคาวันธรรมดา (จ.–พฤ.)
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-[#78716C]">฿</span>
                    <input
                      type="number"
                      min={0}
                      value={rt.weekday_price}
                      onChange={(e) =>
                        updateLocalType(rt.id, 'weekday_price', Number(e.target.value))
                      }
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[#DDD6CA] font-bold text-sm"
                    />
                  </div>
                </div>

                <div className="bg-amber-50/60 rounded-xl p-3 border border-amber-200">
                  <label className="block text-xs font-medium text-amber-900 mb-1">
                    ราคาวันหยุด (ศ.–อา.)
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-amber-800">฿</span>
                    <input
                      type="number"
                      min={0}
                      value={rt.weekend_price}
                      onChange={(e) =>
                        updateLocalType(rt.id, 'weekend_price', Number(e.target.value))
                      }
                      className="w-full h-9 px-2 rounded-lg bg-white border border-amber-300 font-bold text-sm"
                    />
                  </div>
                </div>

                <div className="bg-rose-50/60 rounded-xl p-3 border border-rose-200">
                  <label className="block text-xs font-medium text-rose-900 mb-1">
                    ราคาช่วงเทศกาล / วันหยุดพิเศษ
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-rose-800">฿</span>
                    <input
                      type="number"
                      min={0}
                      value={rt.holiday_price}
                      onChange={(e) =>
                        updateLocalType(rt.id, 'holiday_price', Number(e.target.value))
                      }
                      className="w-full h-9 px-2 rounded-lg bg-white border border-rose-300 font-bold text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 2: Individual Rooms Management */}
      {subTab === 'rooms' && (
        <div className="space-y-5">
          <form
            onSubmit={createRoom}
            className="bg-white rounded-2xl border border-[#E7E2D8] p-5 shadow-xs space-y-4"
          >
            <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
              <BedDouble className="w-5 h-5 text-[#1F4E46]" />
              เพิ่มหมายเลขห้องพักใหม่
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">เลขห้อง *</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น 304"
                  value={newRoomNumber}
                  onChange={(e) => setNewRoomNumber(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">ชั้น</label>
                <input
                  type="number"
                  min={1}
                  value={newRoomFloor}
                  onChange={(e) => setNewRoomFloor(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs text-[#57534E] mb-1">ประเภทห้อง</label>
                <select
                  value={newRoomTypeId}
                  onChange={(e) => setNewRoomTypeId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                >
                  {roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs text-[#57534E] mb-1">หมายเหตุ</label>
                <input
                  type="text"
                  placeholder="เช่น วิวสวนฝั่งทิศตะวันออก"
                  value={newRoomNotes}
                  onChange={(e) => setNewRoomNotes(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div className="sm:col-span-1">
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white flex items-center justify-center cursor-pointer"
                  title="เพิ่มห้อง"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-[#E7E2D8] overflow-x-auto shadow-xs">
            <table className="w-full text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#E7E2D8] text-xs text-[#57534E]">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">เลขห้อง</th>
                  <th className="text-left px-4 py-3 font-semibold">ชั้น</th>
                  <th className="text-left px-4 py-3 font-semibold">ประเภทห้อง</th>
                  <th className="text-left px-4 py-3 font-semibold">หมายเหตุ</th>
                  <th className="text-right px-4 py-3 font-semibold">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {rooms.map((room) => (
                  <tr key={room.id} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-2.5 font-bold text-[#1C1917]">{room.room_number}</td>
                    <td className="px-4 py-2.5 text-[#57534E]">ชั้น {room.floor}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={room.room_type_id}
                        onChange={(e) =>
                          updateRoomField(room, { room_type_id: e.target.value })
                        }
                        className="h-9 px-2.5 rounded-lg border border-[#DDD6CA] bg-white text-xs"
                      >
                        {roomTypes.map((rt) => (
                          <option key={rt.id} value={rt.id}>
                            {rt.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        defaultValue={room.notes}
                        onBlur={(e) => {
                          if (e.target.value !== room.notes) {
                            updateRoomField(room, { notes: e.target.value });
                          }
                        }}
                        placeholder="เพิ่มหมายเหตุ..."
                        className="w-full h-9 px-2.5 rounded-lg border border-transparent hover:border-[#DDD6CA] focus:border-[#1F4E46] focus:bg-white bg-transparent text-xs"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteRoom(room)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        title="ลบห้อง"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 3: Holiday Periods */}
      {subTab === 'holidays' && (
        <section className="bg-white rounded-2xl border border-[#E7E2D8] p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-base text-[#1C1917] flex items-center gap-2">
            <CalendarHeart className="w-5 h-5 text-rose-600" />
            กำหนดช่วงเทศกาล (ใช้เรทราคาเทศกาลอัตโนมัติ)
          </h2>

          <form onSubmit={addHoliday} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs text-[#57534E] mb-1">ชื่อเทศกาล / ช่วงพิเศษ</label>
              <input
                type="text"
                required
                placeholder="เช่น เทศกาลสงกรานต์"
                value={holName}
                onChange={(e) => setHolName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs text-[#57534E] mb-1">วันเริ่มต้น</label>
              <input
                type="date"
                required
                value={holStart}
                onChange={(e) => setHolStart(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs text-[#57534E] mb-1">วันสิ้นสุด</label>
              <input
                type="date"
                required
                min={holStart}
                value={holEnd}
                onChange={(e) => setHolEnd(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
              />
            </div>
            <div className="sm:col-span-1">
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white flex items-center justify-center cursor-pointer"
                title="เพิ่มช่วงเทศกาล"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#F0ECE4]">
            {holidays.map((h) => (
              <div key={h.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                <div>
                  <div className="font-semibold text-[#1C1917]">{h.name}</div>
                  <div className="text-xs text-[#78716C]">
                    {formatThaiDate(h.start_date)} – {formatThaiDate(h.end_date)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteHoliday(h.id)}
                  className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                  title="ลบ"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal: Create New Room Type */}
      {showNewTypeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowNewTypeModal(false)}
        >
          <form
            onSubmit={createRoomType}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#1C1917]">เพิ่มประเภทห้องพักใหม่</h3>
              <button
                type="button"
                onClick={() => setShowNewTypeModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#F3EFE8] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">ชื่อประเภทห้อง (ไทย) *</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น ห้องพูลวิลล่าส่วนตัว"
                  value={newTypeName}
                  onChange={(e) => setNewTypeName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">ชื่อภาษาอังกฤษ</label>
                <input
                  type="text"
                  placeholder="เช่น Private Pool Villa"
                  value={newTypeNameEn}
                  onChange={(e) => setNewTypeNameEn(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">ขนาดห้อง (ตร.ม.)</label>
                <input
                  type="number"
                  min={10}
                  value={newTypeSize}
                  onChange={(e) => setNewTypeSize(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">ผู้เข้าพักสูงสุด</label>
                <input
                  type="number"
                  min={1}
                  value={newTypeGuests}
                  onChange={(e) => setNewTypeGuests(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">ประเภทเตียง</label>
                <input
                  type="text"
                  value={newTypeBed}
                  onChange={(e) => setNewTypeBed(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">วันธรรมดา (฿)</label>
                <input
                  type="number"
                  min={0}
                  value={newTypeWeekday}
                  onChange={(e) => setNewTypeWeekday(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">วันหยุด (฿)</label>
                <input
                  type="number"
                  min={0}
                  value={newTypeWeekend}
                  onChange={(e) => setNewTypeWeekend(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">ช่วงเทศกาล (฿)</label>
                <input
                  type="number"
                  min={0}
                  value={newTypeHoliday}
                  onChange={(e) => setNewTypeHoliday(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewTypeModal(false)}
                className="h-10 px-4 rounded-xl border border-[#DDD6CA] text-xs font-semibold text-[#57534E] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-[#1F4E46] hover:bg-[#163A34] text-white text-xs font-semibold cursor-pointer"
              >
                สร้างประเภทห้อง
              </button>
            </div>
          </form>
        </div>
      )}

      <RoomGalleryLightbox
        open={Boolean(previewGallery)}
        images={previewGallery?.images || []}
        title={previewGallery?.title}
        initialIndex={previewGallery?.index || 0}
        onClose={() => setPreviewGallery(null)}
      />
    </div>
  );
}
