import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Video as VideoIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { OriginalVideoItem } from '../types/catalog';
import { parseExternalVideoUrl } from '../utils/videoEmbed';
import {
  formatVideoDuration,
  getAspectRatioCssValue,
} from '../utils/videoMetadata';

export interface ResolvedOriginalVideo extends OriginalVideoItem {
  resolvedMediaUrl?: string;
  resolvedThumbnailUrl?: string;
}

interface VideoGalleryPlayerProps {
  video: ResolvedOriginalVideo;
  autoPlaySignal?: number;
}

export function VideoGalleryPlayer({
  video,
  autoPlaySignal = 0,
}: VideoGalleryPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.durationSeconds ?? 0);
  const [measuredRatio, setMeasuredRatio] = useState<{
    width: number;
    height: number;
  } | null>(
    video.intrinsicWidth && video.intrinsicHeight
      ? { width: video.intrinsicWidth, height: video.intrinsicHeight }
      : null
  );
  const [hasMediaError, setHasMediaError] = useState(false);

  const mediaUrl = video.resolvedMediaUrl ?? video.videoUrl ?? '';
  const isBlobOrStaticNative =
    video.sourceType === 'local-file' || mediaUrl.startsWith('blob:');

  const parsedExternal =
    !isBlobOrStaticNative && mediaUrl ? parseExternalVideoUrl(mediaUrl) : null;

  const isNativeVideo =
    isBlobOrStaticNative || parsedExternal?.kind === 'native';

  const effectiveAspect =
    video.aspectRatio === 'auto' &&
    parsedExternal &&
    parsedExternal.kind !== 'invalid'
      ? parsedExternal.suggestedAspect
      : video.aspectRatio;

  const cssAspectRatio = getAspectRatioCssValue(
    effectiveAspect,
    measuredRatio?.width,
    measuredRatio?.height
  );

  const isPortrait =
    effectiveAspect === '9:16' ||
    effectiveAspect === '4:5' ||
    (effectiveAspect === 'auto' &&
      measuredRatio !== null &&
      measuredRatio.height > measuredRatio.width);

  // Reset player state when active video changes
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(video.durationSeconds ?? 0);
    setHasMediaError(false);
    setMeasuredRatio(
      video.intrinsicWidth && video.intrinsicHeight
        ? { width: video.intrinsicWidth, height: video.intrinsicHeight }
        : null
    );
  }, [
    video.id,
    mediaUrl,
    video.durationSeconds,
    video.intrinsicWidth,
    video.intrinsicHeight,
  ]);

  // Trigger playback when user explicitly picks a video from the gallery
  useEffect(() => {
    if (!autoPlaySignal || !isNativeVideo) return;
    const el = videoRef.current;
    if (!el) return;
    el.play().catch(() => {
      // Mobile browsers may require direct tap if unmuted; ignore silently
    });
  }, [autoPlaySignal, isNativeVideo]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused || el.ended) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    const next = !el.muted;
    el.muted = next;
    setIsMuted(next);
  };

  const handleSeek = (nextTime: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleFullscreen = () => {
    const videoEl = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    const containerEl = containerRef.current;

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }

    if (containerEl?.requestFullscreen) {
      containerEl.requestFullscreen().catch(() => {
        videoEl?.webkitEnterFullscreen?.();
      });
    } else if (videoEl?.webkitEnterFullscreen) {
      videoEl.webkitEnterFullscreen();
    }
  };

  const posterUrl = video.resolvedThumbnailUrl ?? video.thumbnailUrl;
  const safeDuration = duration > 0 ? duration : 0;
  const isEnded = safeDuration > 0 && currentTime >= safeDuration - 0.15;

  return (
    <div
      ref={containerRef}
      className="bg-gradient-to-br from-[#FAF7EE] via-[#FDFBF6] to-[#F3ECE0] flex flex-col justify-between"
    >
      {/* Adaptive Aspect-Ratio Stage (preserves 9:16 vertical, 4:5, 1:1, or 16:9 without distortion) */}
      <div className="p-3 sm:p-5 flex items-center justify-center">
        <div
          style={{ aspectRatio: cssAspectRatio }}
          className={`relative w-full overflow-hidden rounded-2xl border border-[#D9C7B4]/80 bg-[#242621] shadow-sm ${
            isPortrait
              ? 'max-w-[320px] sm:max-w-[360px] max-h-[72vh]'
              : 'max-w-full'
          }`}
        >
          {isNativeVideo && mediaUrl && !hasMediaError && (
            <>
              <video
                ref={videoRef}
                src={mediaUrl}
                poster={posterUrl}
                playsInline
                preload="metadata"
                onClick={togglePlay}
                onLoadedMetadata={(e) => {
                  const el = e.currentTarget;
                  if (el.videoWidth && el.videoHeight) {
                    setMeasuredRatio({
                      width: el.videoWidth,
                      height: el.videoHeight,
                    });
                  }
                  if (Number.isFinite(el.duration) && el.duration > 0) {
                    setDuration(el.duration);
                  }
                }}
                onTimeUpdate={(e) => {
                  setCurrentTime(e.currentTarget.currentTime);
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onError={() => setHasMediaError(true)}
                className="w-full h-full object-contain bg-[#1E201C] cursor-pointer"
              />

              {!isPlaying && (
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={
                    isEnded
                      ? `Volver a reproducir ${video.title}`
                      : `Reproducir ${video.title}`
                  }
                  className="absolute inset-0 flex items-center justify-center bg-[#1E201C]/20 hover:bg-[#1E201C]/30 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FAF9F6]"
                >
                  <span className="w-16 h-16 rounded-full bg-[#FDFBF6]/95 text-[#2D312C] shadow-lg flex items-center justify-center transition-transform duration-150 hover:scale-105">
                    {isEnded ? (
                      <RotateCcw className="w-7 h-7" aria-hidden="true" />
                    ) : (
                      <Play className="w-7 h-7 ml-0.5" aria-hidden="true" />
                    )}
                  </span>
                </button>
              )}
            </>
          )}

          {hasMediaError && (
            <div className="w-full h-full min-h-[240px] flex flex-col items-center justify-center p-6 text-center bg-[#F4F0E8] text-[#33352F]">
              <VideoIcon
                className="w-9 h-9 text-[#3B5241] mb-2.5"
                aria-hidden="true"
              />
              <p className="font-editorial text-base font-semibold">
                No pudimos reproducir este archivo aquí
              </p>
              <p className="mt-1 text-xs text-[#33352F]/75 max-w-xs">
                Verifica que el archivo esté en formato MP4 (H.264) o WebM, o reemplázalo con una nueva copia.
              </p>
            </div>
          )}

          {parsedExternal?.kind === 'youtube' && (
            <iframe
              src={parsedExternal.embedUrl}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          )}

          {parsedExternal?.kind === 'vimeo' && (
            <iframe
              src={parsedExternal.embedUrl}
              title={video.title}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          )}

          {parsedExternal?.kind === 'external' && (
            <div className="relative w-full h-full min-h-[280px] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F8D8DD]/45 via-[#FDFBF6] to-[#D3E7F5]/45 text-[#2D312C]">
              {posterUrl && (
                <img
                  src={posterUrl}
                  alt={video.thumbnailAlt ?? video.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-25"
                />
              )}
              <div className="relative z-10 max-w-xs space-y-3">
                <VideoIcon
                  className="w-9 h-9 mx-auto text-[#3B5241]"
                  aria-hidden="true"
                />
                <p className="font-editorial text-lg font-semibold">
                  {video.title}
                </p>
                <p className="text-xs text-[#33352F]/80 leading-relaxed">
                  Video alojado en {parsedExternal.platformLabel}. Ábrelo para verlo completo.
                </p>
                <a
                  href={parsedExternal.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors min-h-[44px]"
                >
                  <span>Abrir en {parsedExternal.platformLabel}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Custom Responsive Playback Bar for Native Video Files */}
      {isNativeVideo && !hasMediaError && (
        <div className="bg-[#FDFBF6] border-t border-[#D9C7B4]/75 px-4 sm:px-5 py-3 space-y-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[#33352F]/75 tabular-nums w-10 shrink-0">
              {formatVideoDuration(currentTime)}
            </span>

            <input
              type="range"
              min={0}
              max={safeDuration || 1}
              step={0.1}
              value={Math.min(currentTime, safeDuration || 1)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Progreso de reproducción"
              className="w-full h-2 accent-[#3B5241] cursor-pointer"
            />

            <span className="text-xs font-medium text-[#33352F]/75 tabular-nums w-10 text-right shrink-0">
              {safeDuration > 0
                ? formatVideoDuration(safeDuration)
                : video.durationLabel ?? '0:00'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors min-h-[42px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pausar</span>
                  </>
                ) : isEnded ? (
                  <>
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Repetir</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Reproducir</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar video'}
                aria-pressed={isMuted}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors min-h-[42px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isMuted ? 'Silenciado' : 'Sonido'}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Ver video en pantalla completa"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors min-h-[42px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
              <span>Pantalla completa</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
