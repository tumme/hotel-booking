'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface RoomGalleryLightboxProps {
  images: string[];
  title?: string;
  initialIndex?: number;
  open: boolean;
  onClose: () => void;
}

export function RoomGalleryLightbox({
  images,
  title,
  initialIndex = 0,
  open,
  onClose,
}: RoomGalleryLightboxProps) {
  const [idx, setIdx] = useState(initialIndex);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setIdx(Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1)));
    }
  }, [open, initialIndex, images.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIdx((i) => (i + 1) % images.length);
      if (e.key === 'ArrowLeft') setIdx((i) => (i - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, images.length, onClose]);

  if (!open || images.length === 0) return null;

  const goPrev = () => setIdx((i) => (i - 1 + images.length) % images.length);
  const goNext = () => setIdx((i) => (i + 1) % images.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-sm flex flex-col select-none"
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between px-4 sm:px-6 h-14 text-white shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          {title && <div className="font-semibold text-sm sm:text-base truncate">{title}</div>}
          <div className="text-xs text-white/70">
            รูปที่ {idx + 1} จาก {images.length}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
          aria-label="ปิดหน้าต่างดูรูป"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Image Stage */}
      <div
        className="flex-1 relative flex items-center justify-center px-3 sm:px-14 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {images.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            className="absolute left-2 sm:left-4 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition cursor-pointer"
            aria-label="รูปก่อนหน้า"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={images[idx]}
          alt={title ? `${title} รูปที่ ${idx + 1}` : `รูปที่ ${idx + 1}`}
          className="max-h-[72vh] max-w-full rounded-xl object-contain shadow-2xl transition-opacity duration-200"
        />

        {images.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            className="absolute right-2 sm:right-4 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition cursor-pointer"
            aria-label="รูปถัดไป"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Thumbnail Strip */}
      {images.length > 1 && (
        <div
          className="px-4 py-3.5 shrink-0 flex justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex gap-2 overflow-x-auto max-w-full pb-1">
            {images.map((img, i) => (
              <button
                key={`${img.slice(0, 32)}-${i}`}
                type="button"
                onClick={() => setIdx(i)}
                className={`relative w-16 h-12 sm:w-20 sm:h-14 rounded-lg overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                  i === idx
                    ? 'border-white scale-105 opacity-100'
                    : 'border-transparent opacity-55 hover:opacity-90'
                }`}
              >
                <img src={img} alt={`thumbnail ${i + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
