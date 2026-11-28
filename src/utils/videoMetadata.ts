import { VideoAspectRatio } from '../types/catalog';

export interface ExtractedVideoInfo {
  width: number;
  height: number;
  durationSeconds: number;
  durationLabel: string;
  detectedAspectRatio: VideoAspectRatio;
  thumbnailBlob?: Blob;
}

export function formatVideoDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0:00';
  const safe = Math.floor(totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function detectVideoAspectRatio(
  width: number,
  height: number
): VideoAspectRatio {
  if (!width || !height) return '9:16';
  const ratio = width / height;

  // Vertical Reels/TikTok/Shorts (9:16 ≈ 0.5625)
  if (ratio <= 0.68) return '9:16';
  // Portrait feed (4:5 = 0.8)
  if (ratio <= 0.9) return '4:5';
  // Square (1:1 = 1.0)
  if (ratio <= 1.15) return '1:1';
  // Landscape (16:9 ≈ 1.778)
  return '16:9';
}

export function getAspectRatioCssValue(
  aspectRatio: VideoAspectRatio,
  intrinsicWidth?: number,
  intrinsicHeight?: number
): string {
  if (
    aspectRatio === 'auto' &&
    intrinsicWidth &&
    intrinsicHeight &&
    intrinsicWidth > 0 &&
    intrinsicHeight > 0
  ) {
    return `${intrinsicWidth} / ${intrinsicHeight}`;
  }

  switch (aspectRatio) {
    case '9:16':
      return '9 / 16';
    case '4:5':
      return '4 / 5';
    case '1:1':
      return '1 / 1';
    case '16:9':
      return '16 / 9';
    case 'auto':
    default:
      return '9 / 16';
  }
}

export function getAspectRatioLabel(aspectRatio: VideoAspectRatio): string {
  switch (aspectRatio) {
    case '9:16':
      return 'Vertical 9:16';
    case '4:5':
      return 'Vertical 4:5';
    case '1:1':
      return 'Cuadrado 1:1';
    case '16:9':
      return 'Horizontal 16:9';
    case 'auto':
    default:
      return 'Proporción original';
  }
}

/**
 * Reads natural dimensions, duration, and captures an attractive poster frame
 * from a user-selected video File or Blob without loading the entire file into memory.
 */
export async function inspectVideoBlob(
  file: Blob
): Promise<ExtractedVideoInfo> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        reject(new Error('Tiempo de espera agotado al leer el video.'));
      }, 15000);

      video.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('No fue posible reproducir o leer este archivo de video.'));
      };
    });

    const width = video.videoWidth || 1080;
    const height = video.videoHeight || 1920;
    const durationSeconds = Number.isFinite(video.duration) ? video.duration : 0;
    const detectedAspectRatio = detectVideoAspectRatio(width, height);

    let thumbnailBlob: Blob | undefined;
    try {
      const seekTime =
        durationSeconds > 1.2
          ? Math.min(1.2, durationSeconds * 0.2)
          : Math.max(0, durationSeconds * 0.15);

      await new Promise<void>((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          resolve();
        };

        const seekTimer = window.setTimeout(done, 2500);
        video.onseeked = () => {
          window.clearTimeout(seekTimer);
          done();
        };
        video.currentTime = seekTime;
      });

      const maxEdge = 960;
      const scale = Math.min(1, maxEdge / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        thumbnailBlob = await new Promise<Blob | undefined>((resolve) => {
          canvas.toBlob(
            (blob) => resolve(blob ?? undefined),
            'image/jpeg',
            0.86
          );
        });
      }
    } catch {
      // Optional thumbnail capture failure should never block video upload
      thumbnailBlob = undefined;
    }

    return {
      width,
      height,
      durationSeconds,
      durationLabel: formatVideoDuration(durationSeconds),
      detectedAspectRatio,
      thumbnailBlob,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
