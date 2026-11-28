import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Eye,
  Film,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { BRAND_INFO, CATEGORIES, PRODUCTS } from '../data/catalog';
import { PEDAGOGICAL_TIPS } from '../data/pedagogicalTips';
import { ORIGINAL_VIDEOS } from '../data/pedagogicalVideos';
import {
  CategoryId,
  OriginalVideoItem,
  PedagogicalTip,
  Product,
} from '../types/catalog';
import { saveDevVideoList, uploadDevMediaBlob } from '../utils/devVideoApi';
import {
  getAspectRatioCssValue,
  getAspectRatioLabel,
} from '../utils/videoMetadata';
import {
  deleteStoredVideo,
  getAllStoredVideos,
  saveStoredVideo,
  StoredVideoRecord,
} from '../utils/videoStorage';
import { buildProductWhatsAppUrl } from '../utils/whatsapp';
import { CategoryIcon } from './CategoryIcon';
import { ProductImage } from './ProductImage';
import {
  ResolvedOriginalVideo,
  VideoGalleryPlayer,
} from './VideoGalleryPlayer';
import { VideoSavePayload, VideoUploadModal } from './VideoUploadModal';

interface PedagogicalTipsSectionProps {
  onSelectTip: (tip: PedagogicalTip) => void;
  onSelectProduct: (product: Product) => void;
  requestedVideoId?: string | null;
  onHandledVideoRequest?: () => void;
  onAvailableVideoTipIdsChange?: (tipIds: string[]) => void;
}

const VIDEO_FILTER_CATEGORIES: (CategoryId | 'todos')[] = [
  'todos',
  'bebes-estimulacion-sensorial',
  'motricidad-fina-coordinacion',
  'pensamiento-logico-atencion',
  'construccion-imaginacion',
  'lenguaje-letras-aprendizaje',
  'acompanamiento-terapeutico',
];

const VIDEO_TAB_THEMES: Record<
  CategoryId | 'todos',
  { inactive: string; active: string }
> = {
  todos: {
    inactive:
      'bg-[#FDFBF6] border-[#D9C7B4] text-[#2D312C] hover:bg-[#F4F0E8]',
    active: 'bg-[#2D312C] border-[#2D312C] text-[#FDFBF6]',
  },
  'bebes-estimulacion-sensorial': {
    inactive:
      'bg-[#FFF3F5] border-[#F2C3CC] text-[#2D312C] hover:bg-[#FCE3E8]',
    active: 'bg-[#9E4758] border-[#9E4758] text-[#FDFBF6]',
  },
  'motricidad-fina-coordinacion': {
    inactive:
      'bg-[#F1F8F0] border-[#B6CEB2] text-[#2D312C] hover:bg-[#E1EFE0]',
    active: 'bg-[#3B5241] border-[#3B5241] text-[#FDFBF6]',
  },
  'pensamiento-logico-atencion': {
    inactive:
      'bg-[#EEF6FC] border-[#B2D3EB] text-[#2D312C] hover:bg-[#DFEEF9]',
    active: 'bg-[#35698E] border-[#35698E] text-[#FDFBF6]',
  },
  'construccion-imaginacion': {
    inactive:
      'bg-[#FFF9DC] border-[#EED37A] text-[#2D312C] hover:bg-[#FCECA8]',
    active: 'bg-[#8E670E] border-[#8E670E] text-[#FDFBF6]',
  },
  'lenguaje-letras-aprendizaje': {
    inactive:
      'bg-[#FFF2EA] border-[#F2BCA0] text-[#2D312C] hover:bg-[#FCE3D4]',
    active: 'bg-[#9D4F2E] border-[#9D4F2E] text-[#FDFBF6]',
  },
  'acompanamiento-terapeutico': {
    inactive:
      'bg-[#EDF8F6] border-[#A7D7CF] text-[#2D312C] hover:bg-[#DCF1ED]',
    active: 'bg-[#265F59] border-[#265F59] text-[#FDFBF6]',
  },
  'complementos-empaques': {
    inactive:
      'bg-[#F5F1FA] border-[#D2C2E6] text-[#2D312C] hover:bg-[#EAE2F5]',
    active: 'bg-[#55426E] border-[#55426E] text-[#FDFBF6]',
  },
};

export function PedagogicalTipsSection({
  onSelectTip,
  onSelectProduct,
  requestedVideoId,
  onHandledVideoRequest,
  onAvailableVideoTipIdsChange,
}: PedagogicalTipsSectionProps) {
  const isDevEnvironment = import.meta.env.DEV;
  const [previewPublished, setPreviewPublished] = useState(false);
  const isPublishedView = !isDevEnvironment || previewPublished;

  const [publishedVideos, setPublishedVideos] =
    useState<OriginalVideoItem[]>(ORIGINAL_VIDEOS);
  const [storedRecords, setStoredRecords] = useState<StoredVideoRecord[]>([]);
  const [isLoaded, setIsLoaded] = useState(!isDevEnvironment);

  const [videoCategoryFilter, setVideoCategoryFilter] = useState<
    CategoryId | 'todos'
  >('todos');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(
    ORIGINAL_VIDEOS[0]?.id ?? null
  );
  const [autoPlaySignal, setAutoPlaySignal] = useState(0);

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] =
    useState<ResolvedOriginalVideo | null>(null);

  const objectUrlsRef = useRef<string[]>([]);

  const loadStoredVideos = useCallback(async () => {
    if (!isDevEnvironment) {
      setIsLoaded(true);
      return;
    }
    const records = await getAllStoredVideos();
    setStoredRecords(records);
    setIsLoaded(true);
  }, [isDevEnvironment]);

  useEffect(() => {
    void loadStoredVideos();
  }, [loadStoredVideos]);

  const resolvedStoredVideos = useMemo<ResolvedOriginalVideo[]>(() => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current = [];

    if (!isDevEnvironment) return [];

    return storedRecords.map((rec) => {
      let resolvedMediaUrl = rec.item.videoUrl;
      let resolvedThumbnailUrl = rec.item.thumbnailUrl;

      if (rec.videoBlob) {
        resolvedMediaUrl = URL.createObjectURL(rec.videoBlob);
        objectUrlsRef.current.push(resolvedMediaUrl);
      }
      if (rec.thumbnailBlob) {
        resolvedThumbnailUrl = URL.createObjectURL(rec.thumbnailBlob);
        objectUrlsRef.current.push(resolvedThumbnailUrl);
      }

      return {
        ...rec.item,
        resolvedMediaUrl,
        resolvedThumbnailUrl,
      };
    });
  }, [storedRecords, isDevEnvironment]);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
    };
  }, []);

  const allVideos = useMemo<ResolvedOriginalVideo[]>(() => {
    const staticEntries: ResolvedOriginalVideo[] = publishedVideos.map(
      (item) => ({
        ...item,
        resolvedMediaUrl: item.videoUrl,
        resolvedThumbnailUrl: item.thumbnailUrl,
      })
    );

    if (isPublishedView) {
      return staticEntries;
    }

    const staticIds = new Set(staticEntries.map((item) => item.id));
    const localOnlyEntries = resolvedStoredVideos.filter(
      (item) => !staticIds.has(item.id)
    );

    return [...staticEntries, ...localOnlyEntries];
  }, [publishedVideos, resolvedStoredVideos, isPublishedView]);

  useEffect(() => {
    const tipIds = allVideos
      .map((v) => v.relatedTipId)
      .filter((id): id is string => Boolean(id));
    onAvailableVideoTipIdsChange?.(tipIds);
  }, [allVideos, onAvailableVideoTipIdsChange]);

  const visibleFilterCategories = useMemo(() => {
    const present = new Set(allVideos.map((v) => v.categoryId));
    const available = VIDEO_FILTER_CATEGORIES.filter(
      (catId) => catId === 'todos' || present.has(catId)
    );
    return available.length > 2 ? available : [];
  }, [allVideos]);

  const filteredVideos = useMemo(() => {
    if (videoCategoryFilter === 'todos') return allVideos;
    return allVideos.filter((v) => v.categoryId === videoCategoryFilter);
  }, [allVideos, videoCategoryFilter]);

  const activeVideo = useMemo(() => {
    if (allVideos.length === 0) return null;
    return (
      filteredVideos.find((v) => v.id === activeVideoId) ??
      allVideos.find((v) => v.id === activeVideoId) ??
      filteredVideos[0] ??
      allVideos[0]
    );
  }, [allVideos, filteredVideos, activeVideoId]);

  useEffect(() => {
    if (!requestedVideoId) return;
    const target = allVideos.find(
      (v) => v.id === requestedVideoId || v.relatedTipId === requestedVideoId
    );
    if (target) {
      setVideoCategoryFilter('todos');
      setActiveVideoId(target.id);
      setAutoPlaySignal((n) => n + 1);
    }
    onHandledVideoRequest?.();
  }, [requestedVideoId, allVideos, onHandledVideoRequest]);

  const handleSaveVideo = async (payload: VideoSavePayload) => {
    const existingPublished = payload.existingId
      ? publishedVideos.find((v) => v.id === payload.existingId)
      : undefined;
    const existingRecord = payload.existingId
      ? storedRecords.find((r) => r.id === payload.existingId)
      : undefined;

    if (isDevEnvironment) {
      try {
        let finalVideoUrl = payload.item.videoUrl;
        let finalSourceType = payload.item.sourceType;
        let finalThumbnailUrl = payload.item.thumbnailUrl;

        if (payload.videoBlob) {
          finalVideoUrl = await uploadDevMediaBlob(
            payload.item.id,
            'video',
            payload.videoBlob
          );
          finalSourceType = 'static';
        } else if (
          payload.keepExistingVideoBlob &&
          existingPublished?.videoUrl
        ) {
          finalVideoUrl = existingPublished.videoUrl;
          finalSourceType = existingPublished.sourceType;
        } else if (
          payload.keepExistingVideoBlob &&
          existingRecord?.videoBlob
        ) {
          finalVideoUrl = await uploadDevMediaBlob(
            payload.item.id,
            'video',
            existingRecord.videoBlob
          );
          finalSourceType = 'static';
        }

        if (payload.thumbnailBlob) {
          finalThumbnailUrl = await uploadDevMediaBlob(
            payload.item.id,
            'thumb',
            payload.thumbnailBlob
          );
        } else if (payload.keepExistingThumbnailBlob) {
          if (existingPublished?.thumbnailUrl) {
            finalThumbnailUrl = existingPublished.thumbnailUrl;
          } else if (existingRecord?.thumbnailBlob) {
            finalThumbnailUrl = await uploadDevMediaBlob(
              payload.item.id,
              'thumb',
              existingRecord.thumbnailBlob
            );
          }
        }

        const nextItem: OriginalVideoItem = {
          ...payload.item,
          videoUrl: finalVideoUrl,
          thumbnailUrl: finalThumbnailUrl,
          sourceType: finalSourceType,
          intrinsicWidth:
            payload.item.intrinsicWidth ??
            existingPublished?.intrinsicWidth ??
            existingRecord?.item.intrinsicWidth,
          intrinsicHeight:
            payload.item.intrinsicHeight ??
            existingPublished?.intrinsicHeight ??
            existingRecord?.item.intrinsicHeight,
          durationSeconds:
            payload.item.durationSeconds ??
            existingPublished?.durationSeconds ??
            existingRecord?.item.durationSeconds,
          durationLabel:
            payload.item.durationLabel ??
            existingPublished?.durationLabel ??
            existingRecord?.item.durationLabel,
        };

        const existsInPublished = publishedVideos.some(
          (v) => v.id === nextItem.id
        );
        const nextList = existsInPublished
          ? publishedVideos.map((v) => (v.id === nextItem.id ? nextItem : v))
          : [nextItem, ...publishedVideos];

        await saveDevVideoList(nextList);
        setPublishedVideos(nextList);

        if (existingRecord) {
          await deleteStoredVideo(existingRecord.id);
          await loadStoredVideos();
        }

        setVideoCategoryFilter('todos');
        setActiveVideoId(nextItem.id);
        return;
      } catch {
        // Fallback to local browser IndexedDB if dev middleware is unreachable
      }
    }

    const finalVideoBlob = payload.keepExistingVideoBlob
      ? existingRecord?.videoBlob
      : payload.videoBlob;

    const finalThumbnailBlob = payload.keepExistingThumbnailBlob
      ? existingRecord?.thumbnailBlob
      : payload.thumbnailBlob;

    const itemToSave: OriginalVideoItem = {
      ...payload.item,
      intrinsicWidth:
        payload.item.intrinsicWidth ?? existingRecord?.item.intrinsicWidth,
      intrinsicHeight:
        payload.item.intrinsicHeight ?? existingRecord?.item.intrinsicHeight,
      durationSeconds:
        payload.item.durationSeconds ?? existingRecord?.item.durationSeconds,
      durationLabel:
        payload.item.durationLabel ?? existingRecord?.item.durationLabel,
    };

    await saveStoredVideo({
      id: itemToSave.id,
      item: itemToSave,
      videoBlob: finalVideoBlob,
      thumbnailBlob: finalThumbnailBlob,
    });

    await loadStoredVideos();
    setVideoCategoryFilter('todos');
    setActiveVideoId(itemToSave.id);
  };

  const handleDeleteVideo = async (videoId: string) => {
    const isInPublished = publishedVideos.some((v) => v.id === videoId);
    if (isDevEnvironment && isInPublished) {
      const nextList = publishedVideos.filter((v) => v.id !== videoId);
      await saveDevVideoList(nextList);
      setPublishedVideos(nextList);
      if (activeVideoId === videoId) {
        setActiveVideoId(nextList[0]?.id ?? storedRecords[0]?.id ?? null);
      }
      return;
    }

    await deleteStoredVideo(videoId);
    const updated = await getAllStoredVideos();
    setStoredRecords(updated);
    if (activeVideoId === videoId) {
      setActiveVideoId(publishedVideos[0]?.id ?? updated[0]?.id ?? null);
    }
  };

  const handleSelectVideoFromGrid = (video: ResolvedOriginalVideo) => {
    setActiveVideoId(video.id);
    setAutoPlaySignal((n) => n + 1);
    const playerStage = document.getElementById('reproductor-ludokits');
    playerStage?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleWatchVideoForTip = (tipId: string) => {
    const match = allVideos.find((v) => v.relatedTipId === tipId);
    if (!match) return;
    setVideoCategoryFilter('todos');
    setActiveVideoId(match.id);
    setAutoPlaySignal((n) => n + 1);
    document
      .getElementById('videos-consejos')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeCategoryInfo = activeVideo
    ? CATEGORIES.find((c) => c.id === activeVideo.categoryId)
    : undefined;

  const activeLinkedProduct = activeVideo?.relatedProductCodes[0]
    ? PRODUCTS.find((p) => p.code === activeVideo.relatedProductCodes[0])
    : undefined;

  return (
    <section
      id="consejos"
      aria-labelledby="consejos-heading"
      className="relative overflow-hidden py-14 lg:py-20 bg-gradient-to-b from-[#FDFBF6] via-[#FAF6EE] to-[#FDFBF6] border-b border-[#E6DDCE]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FCECA8]/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -left-24 w-72 h-72 rounded-full bg-[#D3E7F5]/30 blur-3xl"
      />

      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* PART 1: VIDEOS LUDOKITS */}
        <div id="videos-consejos" className="scroll-mt-24">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#3B5241] mb-2">
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="w-4 h-4 text-[#D9A72A] shrink-0"
                >
                  <path
                    d="M10 2.2l1.8 4.4 4.7.4-3.6 3.1 1.1 4.6L10 12.2l-4 2.5 1.1-4.6L3.5 7l4.7-.4L10 2.2z"
                    fill="#FCECA8"
                    stroke="#C5921E"
                    strokeWidth="1.2"
                  />
                </svg>
                <span>Videos LudoKits</span>
              </div>
              <h2
                id="consejos-heading"
                className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#2D312C]"
                style={{ textWrap: 'balance' }}
              >
                Experiencias reales de juego en video
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#33352F]/80 leading-relaxed">
                Observa nuestros materiales didácticos en acción con grabaciones reales en formato vertical y horizontal.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={BRAND_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
              >
                <span>Instagram {BRAND_INFO.instagramHandle}</span>
                <ExternalLink
                  className="w-3.5 h-3.5 text-[#3B5241]"
                  aria-hidden="true"
                />
              </a>

              <a
                href={BRAND_INFO.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
              >
                <span>TikTok {BRAND_INFO.tiktokHandle}</span>
                <ExternalLink
                  className="w-3.5 h-3.5 text-[#3B5241]"
                  aria-hidden="true"
                />
              </a>

              {isDevEnvironment && !previewPublished && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVideo(null);
                      setIsUploadModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Subir video</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewPublished(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#3B5241]" aria-hidden="true" />
                    <span>Vista publicada</span>
                  </button>
                </>
              )}

              {isDevEnvironment && previewPublished && (
                <button
                  type="button"
                  onClick={() => setPreviewPublished(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#3B5241]" aria-hidden="true" />
                  <span>Subir videos</span>
                </button>
              )}
            </div>
          </div>

          {/* EMPTY STATE */}
          {isLoaded && allVideos.length === 0 && (
            <>
              {isPublishedView ? (
                <div className="rounded-2xl border border-[#D9C7B4]/80 bg-[#FDFBF6] px-6 py-7 text-center">
                  <p className="text-sm sm:text-base text-[#33352F]/80">
                    Muy pronto publicaremos aquí nuevos videos de nuestros materiales LudoKits en acción.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#D9C7B4]/90 bg-[#FDFBF6] px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#2D312C]">
                      Aún no hay videos en la galería publicada
                    </p>
                    <p className="text-xs sm:text-sm text-[#33352F]/75">
                      Los videos que subas aquí se guardan en el proyecto para que al publicar aparezcan únicamente los videos.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVideo(null);
                      setIsUploadModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-xl transition-colors min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Subir video</span>
                  </button>
                </div>
              )}
            </>
          )}

          {/* POPULATED VIDEO GALLERY */}
          {allVideos.length > 0 && (
            <div className="space-y-8">
              {visibleFilterCategories.length > 0 && (
                <div
                  role="tablist"
                  aria-label="Filtrar videos por habilidad"
                  className="flex flex-wrap items-center gap-2"
                >
                  {visibleFilterCategories.map((catId) => {
                    const isSelected = videoCategoryFilter === catId;
                    const catInfo =
                      catId === 'todos'
                        ? null
                        : CATEGORIES.find((c) => c.id === catId);
                    const label =
                      catId === 'todos' ? 'Todos' : catInfo?.keyword ?? catId;
                    const theme = VIDEO_TAB_THEMES[catId];

                    return (
                      <button
                        key={catId}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => {
                          setVideoCategoryFilter(catId);
                          if (
                            catId !== 'todos' &&
                            activeVideo &&
                            activeVideo.categoryId !== catId
                          ) {
                            const match = allVideos.find(
                              (v) => v.categoryId === catId
                            );
                            if (match) setActiveVideoId(match.id);
                          }
                        }}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                          isSelected ? theme.active : theme.inactive
                        }`}
                      >
                        <CategoryIcon
                          categoryId={catId}
                          className="w-4 h-4 shrink-0"
                        />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredVideos.length === 0 ? (
                <div className="p-8 rounded-2xl border border-[#D9C7B4] bg-[#FDFBF6] text-center space-y-3">
                  <p className="font-editorial text-lg font-semibold text-[#2D312C]">
                    No hay videos en esta categoría
                  </p>
                  <button
                    type="button"
                    onClick={() => setVideoCategoryFilter('todos')}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors min-h-[42px] cursor-pointer"
                  >
                    Ver todos los videos
                  </button>
                </div>
              ) : (
                <>
                  {activeVideo && (
                    <div
                      id="reproductor-ludokits"
                      className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-[#D9C7B4] bg-[#FDFBF6] overflow-hidden shadow-xs scroll-mt-24"
                    >
                      <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-[#D9C7B4]/75">
                        <VideoGalleryPlayer
                          video={activeVideo}
                          autoPlaySignal={autoPlaySignal}
                        />
                      </div>

                      <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-6">
                        <div className="space-y-4">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#33352F]/75">
                            <CategoryIcon
                              categoryId={activeVideo.categoryId}
                              className="w-4 h-4 text-[#3B5241] shrink-0"
                            />
                            <span className="font-semibold text-[#3B5241]">
                              {activeCategoryInfo?.keyword ?? 'LudoKits'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{activeVideo.stageLabel}</span>
                            {activeVideo.durationLabel && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {activeVideo.durationLabel}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>
                              {getAspectRatioLabel(activeVideo.aspectRatio)}
                            </span>
                          </div>

                          <div>
                            <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#2D312C] leading-snug">
                              {activeVideo.title}
                            </h3>
                            <p className="mt-2 text-sm text-[#33352F]/80 leading-relaxed">
                              {activeVideo.summary}
                            </p>
                          </div>

                          {activeLinkedProduct && (
                            <div className="p-3.5 rounded-2xl bg-[#FAF7EE] border border-[#D9C7B4]/80 space-y-3">
                              <div className="flex items-center gap-3">
                                <div className="w-14 h-14 rounded-xl bg-[#FDFBF6] border border-[#D9C7B4]/70 p-1 shrink-0">
                                  <ProductImage
                                    src={activeLinkedProduct.image}
                                    alt={activeLinkedProduct.imageAlt}
                                    title={activeLinkedProduct.name}
                                    fit="contain"
                                    className="w-full h-full"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[11px] font-semibold text-[#3B5241]">
                                    Material en este video ·{' '}
                                    {activeLinkedProduct.code}
                                  </p>
                                  <p className="text-sm font-semibold text-[#2D312C] truncate">
                                    {activeLinkedProduct.name}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <a
                                  href={buildProductWhatsAppUrl(
                                    activeLinkedProduct
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors min-h-[40px] whitespace-nowrap"
                                >
                                  <MessageCircle
                                    className="w-3.5 h-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>Consultar por WhatsApp</span>
                                </a>

                                <button
                                  type="button"
                                  onClick={() =>
                                    onSelectProduct(activeLinkedProduct)
                                  }
                                  className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg transition-colors min-h-[40px] whitespace-nowrap cursor-pointer"
                                >
                                  <span>Ver ficha</span>
                                  <ArrowRight
                                    className="w-3.5 h-3.5 text-[#3B5241]"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {!isPublishedView && (
                          <div className="pt-4 border-t border-[#D9C7B4]/70 flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingVideo(activeVideo);
                                setIsUploadModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors min-h-[40px] whitespace-nowrap cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#3B5241]" aria-hidden="true" />
                              <span>Editar o reemplazar</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteVideo(activeVideo.id)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#9E4758] hover:bg-[#FFF3F5] border border-transparent hover:border-[#F2C3CC] rounded-lg transition-colors min-h-[40px] whitespace-nowrap cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Quitar</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {filteredVideos.length > 1 || !isPublishedView ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-editorial text-lg sm:text-xl font-semibold text-[#2D312C]">
                          Galería de videos LudoKits
                        </h3>
                        <span className="text-xs text-[#33352F]/70 tabular-nums">
                          {filteredVideos.length}{' '}
                          {filteredVideos.length === 1 ? 'video' : 'videos'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                        {filteredVideos.map((video) => {
                          const isActive = activeVideo?.id === video.id;
                          const catInfo = CATEGORIES.find(
                            (c) => c.id === video.categoryId
                          );
                          const cardAspectCss = getAspectRatioCssValue(
                            video.aspectRatio,
                            video.intrinsicWidth,
                            video.intrinsicHeight
                          );
                          const thumbUrl =
                            video.resolvedThumbnailUrl ?? video.thumbnailUrl;
                          const mediaUrl =
                            video.resolvedMediaUrl ?? video.videoUrl;

                          return (
                            <article
                              key={video.id}
                              className={`rounded-2xl border overflow-hidden transition-all duration-150 bg-[#FDFBF6] ${
                                isActive
                                  ? 'border-[#3B5241] ring-2 ring-[#3B5241]/25 shadow-sm'
                                  : 'border-[#D9C7B4]/85 hover:border-[#3B5241]/60 hover:-translate-y-0.5 shadow-xs'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectVideoFromGrid(video)}
                                aria-label={`Reproducir ${video.title}`}
                                style={{ aspectRatio: cardAspectCss }}
                                className="group relative w-full overflow-hidden bg-[#242621] block cursor-pointer"
                              >
                                {thumbUrl ? (
                                  <img
                                    src={thumbUrl}
                                    alt={video.thumbnailAlt ?? video.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                  />
                                ) : mediaUrl &&
                                  (video.sourceType === 'local-file' ||
                                    video.sourceType === 'static') ? (
                                  <video
                                    src={mediaUrl}
                                    preload="metadata"
                                    muted
                                    playsInline
                                    className="w-full h-full object-cover pointer-events-none"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-[#FCECA8]/50 via-[#FDFBF6] to-[#CFE0CC]/55 flex flex-col items-center justify-center p-4 text-center">
                                    <Film
                                      className="w-8 h-8 text-[#3B5241] mb-2"
                                      aria-hidden="true"
                                    />
                                    <span className="text-xs font-medium text-[#2D312C]">
                                      {video.title}
                                    </span>
                                  </div>
                                )}

                                <div className="absolute inset-0 bg-gradient-to-t from-[#1E201C]/55 via-transparent to-[#1E201C]/15 flex items-center justify-center">
                                  <span
                                    className={`w-12 h-12 rounded-full flex items-center justify-center shadow-md transition-transform duration-150 group-hover:scale-105 ${
                                      isActive
                                        ? 'bg-[#3B5241] text-[#FDFBF6]'
                                        : 'bg-[#FDFBF6]/95 text-[#2D312C]'
                                    }`}
                                  >
                                    <Play
                                      className="w-5 h-5 ml-0.5"
                                      aria-hidden="true"
                                    />
                                  </span>
                                </div>

                                {video.durationLabel && (
                                  <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-[#1E201C]/75 text-[#FDFBF6] text-[11px] font-medium tabular-nums">
                                    {video.durationLabel}
                                  </span>
                                )}
                              </button>

                              <div className="p-4 space-y-2.5">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#33352F]/75">
                                  <CategoryIcon
                                    categoryId={video.categoryId}
                                    className="w-3.5 h-3.5 text-[#3B5241] shrink-0"
                                  />
                                  <span className="font-semibold text-[#3B5241]">
                                    {catInfo?.keyword ?? 'Video'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{video.stageLabel}</span>
                                </div>

                                <h4 className="font-editorial text-base font-semibold text-[#2D312C] leading-snug line-clamp-2">
                                  {video.title}
                                </h4>

                                <div className="pt-2 border-t border-[#D9C7B4]/55 flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSelectVideoFromGrid(video)
                                    }
                                    className="text-xs font-semibold text-[#3B5241] hover:text-[#2D312C] cursor-pointer min-h-[36px]"
                                  >
                                    {isActive ? 'Reproduciendo ahora' : 'Ver video'}
                                  </button>

                                  {!isPublishedView && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingVideo(video);
                                        setIsUploadModalOpen(true);
                                      }}
                                      aria-label={`Editar o reemplazar ${video.title}`}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] rounded-lg transition-colors cursor-pointer min-h-[34px]"
                                    >
                                      <Pencil className="w-3 h-3" aria-hidden="true" />
                                      <span>Reemplazar</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </>
              )}

              <p className="text-xs text-[#33352F]/75 leading-relaxed">
                Estos videos acompañan el juego cotidiano en casa, aula o terapia; no sustituyen una valoración ni una intervención profesional.
              </p>
            </div>
          )}
        </div>

        {/* PART 2: EDITORIAL BLOG / GUÍAS PEDAGÓGICAS ESCRITAS */}
        <div
          id="guias-pedagogicas"
          className="pt-10 border-t border-[#D9C7B4]/75 scroll-mt-24"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-[#3B5241] mb-1.5">
                Blog · Lectura para familias y docentes
              </p>
              <h3
                className="font-editorial text-2xl sm:text-3xl font-semibold text-[#2D312C]"
                style={{ textWrap: 'balance' }}
              >
                Guías prácticas paso a paso
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#33352F]/75 max-w-md">
              Artículos breves escritos con criterio pedagógico para aprovechar cada material LudoKits según la etapa infantil.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {PEDAGOGICAL_TIPS.map((tip) => {
              const category = CATEGORIES.find((c) => c.id === tip.categoryId);
              const hasVideo = allVideos.some((v) => v.relatedTipId === tip.id);

              return (
                <article
                  key={tip.id}
                  className="bg-[#FDFBF6] border border-[#D9C7B4]/85 rounded-2xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 shadow-xs"
                >
                  <div className="aspect-[16/10] bg-[#F4F0E8] border-b border-[#D9C7B4]/60 overflow-hidden">
                    <ProductImage
                      src={tip.image}
                      alt={tip.imageAlt}
                      title={tip.title}
                      fit="cover"
                      className="w-full h-full"
                    />
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#33352F]/75">
                        <CategoryIcon
                          categoryId={tip.categoryId}
                          className="w-4 h-4 text-[#3B5241] shrink-0"
                        />
                        <span className="font-semibold text-[#3B5241]">
                          {category?.shortName ?? 'Pedagogía'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{tip.stageLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{tip.readingTime}</span>
                      </div>

                      <h4 className="font-editorial text-xl font-semibold text-[#2D312C] leading-snug">
                        {tip.title}
                      </h4>

                      <p className="text-sm text-[#33352F]/80 leading-relaxed">
                        {tip.excerpt}
                      </p>

                      <p className="text-xs text-[#33352F]/70 pt-1">
                        Materiales mencionados:{' '}
                        <span className="font-semibold text-[#2D312C]">
                          {tip.relatedProductCodes.join(' · ')}
                        </span>
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#D9C7B4]/55 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectTip(tip)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
                      >
                        <span>Leer guía práctica</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>

                      {hasVideo && (
                        <button
                          type="button"
                          onClick={() => handleWatchVideoForTip(tip.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 text-[#3B5241]" aria-hidden="true" />
                          <span>Ver video</span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {!isPublishedView && (
        <VideoUploadModal
          isOpen={isUploadModalOpen}
          editingVideo={editingVideo}
          onClose={() => {
            setIsUploadModalOpen(false);
            setEditingVideo(null);
          }}
          onSave={handleSaveVideo}
        />
      )}
    </section>
  );
}
