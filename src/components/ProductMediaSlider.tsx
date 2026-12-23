import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileCode2 } from 'lucide-react';
import { ProductItem } from '../types/nexio';
import { ProductArtwork } from './Artworks';

interface ProductMediaSliderProps {
  product: ProductItem;
  aspectClass?: string;
  showThumbnails?: boolean;
  onOpen?: () => void;
}

export const ProductMediaSlider: React.FC<ProductMediaSliderProps> = ({
  product,
  aspectClass = 'aspect-[16/10]',
  showThumbnails = false,
  onOpen,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const photos = (product.images ?? []).slice(0, 6);
  const hasPhotos = photos.length > 0;
  const totalSlides = hasPhotos ? photos.length : 1;

  const scrollToSlide = (nextIdx: number) => {
    const container = scrollRef.current;
    if (!container) return;
    const clamped = Math.max(0, Math.min(totalSlides - 1, nextIdx));
    container.scrollTo({
      left: clamped * container.clientWidth,
      behavior: 'smooth',
    });
    setActiveIndex(clamped);
  };

  const handleScroll = () => {
    const container = scrollRef.current;
    if (!container || container.clientWidth === 0) return;
    const idx = Math.round(container.scrollLeft / container.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < totalSlides) {
      setActiveIndex(idx);
    }
  };

  return (
    <div className="space-y-2">
      <div className={`relative w-full ${aspectClass} bg-slate-900 overflow-hidden select-none group`}>
        {!hasPhotos ? (
          <div
            onClick={onOpen}
            className={`w-full h-full ${onOpen ? 'cursor-pointer' : ''}`}
          >
            <ProductArtwork variant={product.artwork} />
          </div>
        ) : (
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="w-full h-full flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {photos.map((src, idx) => (
              <div
                key={`${product.id}-img-${idx}`}
                onClick={onOpen}
                className={`w-full h-full shrink-0 snap-center bg-slate-950 ${
                  onOpen ? 'cursor-pointer' : ''
                }`}
              >
                <img
                  src={src}
                  alt={`${product.title} - Foto ${idx + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        )}

        {/* Deliverable file indicator on bottom-left */}
        {product.deliverableFile && (
          <span className="pointer-events-none absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 backdrop-blur-sm text-amber-300 border border-amber-400/35 text-[9px] font-bold inline-flex items-center gap-1">
            <FileCode2 className="w-2.5 h-2.5" />
            File Siap
          </span>
        )}

        {/* Multi-photo controls (Left / Right arrows + Dots + Counter) */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                scrollToSlide(activeIndex === 0 ? totalSlides - 1 : activeIndex - 1);
              }}
              aria-label="Foto sebelumnya"
              className="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                scrollToSlide(activeIndex === totalSlides - 1 ? 0 : activeIndex + 1);
              }}
              aria-label="Foto berikutnya"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <span className="pointer-events-none absolute bottom-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold tabular-nums">
              {activeIndex + 1}/{totalSlides}
            </span>

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1">
              {photos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Lihat foto ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    scrollToSlide(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex ? 'w-3.5 bg-amber-400' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Optional Thumbnail Strip for Product Detail Modal */}
      {showThumbnails && hasPhotos && photos.length > 1 && (
        <div className="px-4 pt-1 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((src, idx) => (
            <button
              key={`thumb-${idx}`}
              type="button"
              onClick={() => scrollToSlide(idx)}
              className={`w-12 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
                idx === activeIndex
                  ? 'border-amber-400 ring-2 ring-amber-400/30'
                  : 'border-slate-200 opacity-75 hover:opacity-100'
              }`}
            >
              <img src={src} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
