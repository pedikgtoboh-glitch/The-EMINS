export const AVATAR_MAX_DIM = 900;
export const AVATAR_QUALITY = 0.92;

export function compressImageToDataUrl(
  file: File,
  maxDim: number = AVATAR_MAX_DIM,
  quality: number = AVATAR_QUALITY,
  onReady: (dataUrl: string) => void
) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const targetMax = Math.max(maxDim, 900);
      const scale = Math.min(1, targetMax / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const finalQuality = Math.min(0.95, Math.max(quality, 0.9));
      onReady(canvas.toDataURL('image/jpeg', finalQuality));
    };
    img.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

