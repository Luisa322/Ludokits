import { VideoAspectRatio } from '../types/catalog';

export type ParsedVideoSource =
  | {
      kind: 'youtube';
      embedUrl: string;
      originalUrl: string;
      suggestedAspect: VideoAspectRatio;
    }
  | {
      kind: 'vimeo';
      embedUrl: string;
      originalUrl: string;
      suggestedAspect: VideoAspectRatio;
    }
  | {
      kind: 'native';
      mediaUrl: string;
      originalUrl: string;
      suggestedAspect: VideoAspectRatio;
    }
  | {
      kind: 'external';
      platformLabel: string;
      originalUrl: string;
      suggestedAspect: VideoAspectRatio;
    }
  | { kind: 'invalid'; reason: string };

export function parseExternalVideoUrl(rawUrl: string): ParsedVideoSource {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { kind: 'invalid', reason: 'Ingresa el enlace o ruta del video.' };
  }

  // Allow relative local static paths placed in /public/videos/...
  if (trimmed.startsWith('/')) {
    if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(trimmed)) {
      return {
        kind: 'native',
        mediaUrl: trimmed,
        originalUrl: trimmed,
        suggestedAspect: 'auto',
      };
    }
    return {
      kind: 'invalid',
      reason: 'Usa un archivo de video válido (.mp4, .mov, .webm o .m4v).',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      kind: 'invalid',
      reason: 'El enlace no es válido. Usa una URL que comience con https:// o una ruta como /videos/archivo.mp4',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      kind: 'invalid',
      reason: 'Solo se permiten enlaces http:// o https://.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;

  // YouTube (standard, share, shorts, embed)
  if (
    host === 'youtu.be' ||
    host === 'www.youtu.be' ||
    host.endsWith('youtube.com')
  ) {
    let videoId: string | null = null;
    const isShorts = path.startsWith('/shorts/');
    if (host.includes('youtu.be')) {
      videoId = path.replace(/^\/+/, '').split('/')[0] || null;
    } else if (path.startsWith('/watch')) {
      videoId = parsed.searchParams.get('v');
    } else if (isShorts) {
      videoId = path.replace('/shorts/', '').split('/')[0] || null;
    } else if (path.startsWith('/embed/')) {
      videoId = path.replace('/embed/', '').split('/')[0] || null;
    }

    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        kind: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        originalUrl: trimmed,
        suggestedAspect: isShorts ? '9:16' : '16:9',
      };
    }
  }

  // Vimeo
  if (host.endsWith('vimeo.com')) {
    const match = path.match(/\/(\d+)/);
    if (match?.[1]) {
      return {
        kind: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
        originalUrl: trimmed,
        suggestedAspect: '16:9',
      };
    }
  }

  // Direct video file
  if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(path)) {
    return {
      kind: 'native',
      mediaUrl: trimmed,
      originalUrl: trimmed,
      suggestedAspect: 'auto',
    };
  }

  // Instagram / TikTok / other social video link
  let platformLabel = 'enlace externo';
  let suggestedAspect: VideoAspectRatio = '16:9';
  if (host.includes('instagram.com')) {
    platformLabel = 'Instagram Reels';
    suggestedAspect = '9:16';
  } else if (host.includes('tiktok.com')) {
    platformLabel = 'TikTok';
    suggestedAspect = '9:16';
  }

  return {
    kind: 'external',
    platformLabel,
    originalUrl: trimmed,
    suggestedAspect,
  };
}
