import { useEffect, useState } from 'react';
import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

interface ImageZoomModalProps {
  open: boolean;
  src: string;
  title?: string;
  onClose: () => void;
}

export function ImageZoomModal({ open, src, title, onClose }: ImageZoomModalProps) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setZoom(1);
  }, [src, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(2))));
      if (e.key === '-') setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !src) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Paparan Gambar Penuh'}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#CBE6F7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="min-w-0">
            <h4 className="font-editorial font-bold text-sm sm:text-base text-[#1E293B] truncate">
              {title || 'Paparan Gambar Resolusi Tinggi'}
            </h4>
            <p className="text-[11px] text-slate-500">
              Klik gambar atau guna butang +/- untuk zoom (Zum semasa: {Math.round(zoom * 100)}%)
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
              disabled={zoom <= 1}
              title="Kecilkan (Zoom Out)"
              className="p-2 rounded-xl border border-[#CBE6F7] text-[#0284C7] hover:bg-[#E8F4FC] disabled:opacity-40 cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Saiz Asal"
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{Math.round(zoom * 100)}%</span>
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(2))))}
              disabled={zoom >= 3}
              title="Besarkan (Zoom In)"
              className="p-2 rounded-xl border border-[#CBE6F7] text-[#0284C7] hover:bg-[#E8F4FC] disabled:opacity-40 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ml-1 inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#0F172A] p-4 flex items-center justify-center min-h-[300px]">
          <img
            src={src}
            alt={title || 'Gambar Keluarga'}
            referrerPolicy="no-referrer"
            onClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
              transition: 'transform 180ms ease-out',
            }}
            className={`max-h-[74vh] max-w-full object-contain rounded-xl select-none ${
              zoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
