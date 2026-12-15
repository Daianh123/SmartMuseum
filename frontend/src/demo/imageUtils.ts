/**
 * Client-side image compression for Vision APIs (/api/vision/classify & /api/chat/multimodal).
 * Resizes images larger than maxDim px to compact JPEG so upload & edge inference stay fast.
 */
export async function resizeImageForVision(
  input: Blob,
  filename: string,
  maxDim = 768,
  quality = 0.82
): Promise<{ blob: Blob; filename: string }> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { blob: input, filename };
  }
  // Skip tiny files already under 80 KB
  if (input.size > 0 && input.size <= 80 * 1024 && input.type === 'image/jpeg') {
    return { blob: input, filename };
  }

  let objectUrl: string | null = null;
  try {
    objectUrl = URL.createObjectURL(input);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl!;
    });

    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) return { blob: input, filename };

    const scale = Math.min(1, maxDim / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { blob: input, filename };

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
    );
    if (!outBlob || outBlob.size === 0 || outBlob.size >= input.size) {
      return { blob: input, filename };
    }
    const baseName = filename.replace(/\.[^.]+$/, '') || 'artifact';
    return { blob: outBlob, filename: `${baseName}.jpg` };
  } catch {
    return { blob: input, filename };
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
