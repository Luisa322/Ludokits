import { ChangeEvent, DragEvent, FormEvent, useEffect, useState } from 'react';
import {
  Film,
  Image as ImageIcon,
  Link as LinkIcon,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORIES, PRODUCTS as STATIC_PRODUCTS } from '../data/catalog';
import {
  CategoryId,
  CmsPublishStatus,
  OriginalVideoItem,
  Product,
  VideoAspectRatio,
} from '../types/catalog';
import { uploadCmsMedia } from '../utils/cmsApi';
import { parseExternalVideoUrl } from '../utils/videoEmbed';
import {
  getAspectRatioCssValue,
  getAspectRatioLabel,
  inspectVideoBlob,
} from '../utils/videoMetadata';
import { ResolvedOriginalVideo } from './VideoGalleryPlayer';

export interface VideoSavePayload {
  existingId?: string;
  item: OriginalVideoItem;
}

interface VideoUploadModalProps {
  isOpen: boolean;
  editingVideo: ResolvedOriginalVideo | null;
  authToken: string;
  products?: Product[];
  onClose: () => void;
  onSave: (payload: VideoSavePayload) => Promise<void>;
}

const ASPECT_OPTIONS: { value: VideoAspectRatio; label: string }[] = [
  { value: 'auto', label: 'Original automático' },
  { value: '9:16', label: 'Vertical 9:16 (Reels / TikTok)' },
  { value: '4:5', label: 'Vertical 4:5' },
  { value: '1:1', label: 'Cuadrado 1:1' },
  { value: '16:9', label: 'Horizontal 16:9' },
];

export function VideoUploadModal({
  isOpen,
  editingVideo,
  authToken,
  products = STATIC_PRODUCTS,
  onClose,
  onSave,
}: VideoUploadModalProps) {
  const isEditing = Boolean(editingVideo);

  const [inputMode, setInputMode] = useState<'file' | 'url'>('file');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>(
    'bebes-estimulacion-sensorial'
  );
  const [stageLabel, setStageLabel] = useState('1 a 3 años');
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>('auto');
  const [productCode, setProductCode] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [status, setStatus] = useState<CmsPublishStatus>('published');
  const [featured, setFeatured] = useState(false);

  const [selectedVideoFile, setSelectedVideoFile] = useState<File | undefined>();
  const [selectedVideoName, setSelectedVideoName] = useState<string>('');
  const [existingVideoUrl, setExistingVideoUrl] = useState<string | undefined>();
  const [intrinsicSize, setIntrinsicSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [durationInfo, setDurationInfo] = useState<{
    seconds?: number;
    label?: string;
  }>({});

  const [selectedThumbBlob, setSelectedThumbBlob] = useState<Blob | undefined>();
  const [selectedThumbName, setSelectedThumbName] = useState<string>('thumb.jpg');
  const [existingThumbUrl, setExistingThumbUrl] = useState<string | undefined>();
  const [thumbPreviewUrl, setThumbPreviewUrl] = useState<string | undefined>();

  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (editingVideo) {
      const isUploadedFile =
        editingVideo.sourceType === 'local-file' ||
        Boolean(editingVideo.videoUrl?.startsWith('/cms-media/'));
      setInputMode(isUploadedFile ? 'file' : 'url');
      setTitle(editingVideo.title);
      setSummary(editingVideo.summary);
      setCategoryId(editingVideo.categoryId);
      setStageLabel(editingVideo.stageLabel);
      setAspectRatio(editingVideo.aspectRatio);
      setProductCode(editingVideo.relatedProductCodes[0] ?? '');
      setExternalUrl(editingVideo.videoUrl ?? '');
      setStatus(editingVideo.status ?? 'published');
      setFeatured(Boolean(editingVideo.featured));

      setSelectedVideoFile(undefined);
      setExistingVideoUrl(editingVideo.videoUrl);
      setSelectedVideoName(
        editingVideo.videoUrl ? 'Archivo de video actual en el CMS' : ''
      );
      setIntrinsicSize(
        editingVideo.intrinsicWidth && editingVideo.intrinsicHeight
          ? {
              width: editingVideo.intrinsicWidth,
              height: editingVideo.intrinsicHeight,
            }
          : null
      );
      setDurationInfo({
        seconds: editingVideo.durationSeconds,
        label: editingVideo.durationLabel,
      });

      setSelectedThumbBlob(undefined);
      setExistingThumbUrl(
        editingVideo.resolvedThumbnailUrl ?? editingVideo.thumbnailUrl
      );
      setThumbPreviewUrl(
        editingVideo.resolvedThumbnailUrl ?? editingVideo.thumbnailUrl
      );
    } else {
      setInputMode('file');
      setTitle('');
      setSummary('');
      setCategoryId('bebes-estimulacion-sensorial');
      setStageLabel('1 a 3 años');
      setAspectRatio('auto');
      setProductCode('');
      setExternalUrl('');
      setStatus('published');
      setFeatured(false);
      setSelectedVideoFile(undefined);
      setExistingVideoUrl(undefined);
      setSelectedVideoName('');
      setIntrinsicSize(null);
      setDurationInfo({});
      setSelectedThumbBlob(undefined);
      setExistingThumbUrl(undefined);
      setThumbPreviewUrl(undefined);
    }
    setErrorMessage(null);
  }, [isOpen, editingVideo]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (thumbPreviewUrl && thumbPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(thumbPreviewUrl);
      }
    };
  }, [thumbPreviewUrl]);

  if (!isOpen) return null;

  const processVideoFile = async (file: File) => {
    if (
      !file.type.startsWith('video/') &&
      !/\.(mp4|mov|webm|m4v)$/i.test(file.name)
    ) {
      setErrorMessage(
        'Selecciona un archivo de video válido (MP4, MOV, WebM o M4V).'
      );
      return;
    }

    setErrorMessage(null);
    setIsAnalyzing(true);

    try {
      const info = await inspectVideoBlob(file);
      setSelectedVideoFile(file);
      setSelectedVideoName(file.name);
      setIntrinsicSize({ width: info.width, height: info.height });
      setDurationInfo({
        seconds: info.durationSeconds,
        label: info.durationLabel,
      });
      setAspectRatio(info.detectedAspectRatio);

      if (!title.trim()) {
        const cleanBase = file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim();
        if (cleanBase) {
          setTitle(cleanBase.charAt(0).toUpperCase() + cleanBase.slice(1));
        }
      }

      if (info.thumbnailBlob && !selectedThumbBlob) {
        setSelectedThumbBlob(info.thumbnailBlob);
        setSelectedThumbName('poster.jpg');
        const preview = URL.createObjectURL(info.thumbnailBlob);
        setThumbPreviewUrl((prev) => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return preview;
        });
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'No pudimos procesar el archivo de video.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleVideoInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processVideoFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processVideoFile(file);
  };

  const handleThumbInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('La miniatura debe ser una imagen JPG, PNG o WebP.');
      return;
    }
    setErrorMessage(null);
    setSelectedThumbBlob(file);
    setSelectedThumbName(file.name);
    const preview = URL.createObjectURL(file);
    setThumbPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return preview;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMessage('Escribe un título para identificar este video.');
      return;
    }

    let sourceType: OriginalVideoItem['sourceType'] = 'static';
    let finalVideoUrl = existingVideoUrl;
    let finalAspect = aspectRatio;

    if (inputMode === 'file') {
      if (!selectedVideoFile && !existingVideoUrl) {
        setErrorMessage(
          'Selecciona o arrastra tu archivo de video antes de guardar.'
        );
        return;
      }
      sourceType = 'static';
    } else {
      const parsed = parseExternalVideoUrl(externalUrl);
      if (parsed.kind === 'invalid') {
        setErrorMessage(parsed.reason);
        return;
      }
      finalVideoUrl = parsed.originalUrl;
      sourceType = finalVideoUrl.startsWith('/') ? 'static' : 'external-url';
      if (finalAspect === 'auto') {
        finalAspect = parsed.suggestedAspect;
      }
    }

    setIsSaving(true);
    try {
      if (inputMode === 'file' && selectedVideoFile) {
        finalVideoUrl = await uploadCmsMedia(
          authToken,
          selectedVideoFile,
          'video',
          selectedVideoFile.name
        );
      }

      let finalThumbUrl = existingThumbUrl;
      if (selectedThumbBlob) {
        finalThumbUrl = await uploadCmsMedia(
          authToken,
          selectedThumbBlob,
          'image',
          selectedThumbName
        );
      }

      const matchedProduct = productCode
        ? products.find((p) => p.code === productCode)
        : undefined;

      const id = editingVideo?.id ?? `ludokits-video-${Date.now()}`;
      const item: OriginalVideoItem = {
        id,
        title: cleanTitle,
        summary:
          summary.trim() ||
          'Experiencia real de juego y exploración con materiales LudoKits.',
        categoryId,
        stageLabel: stageLabel.trim() || 'Todas las edades',
        aspectRatio: finalAspect,
        intrinsicWidth: intrinsicSize?.width,
        intrinsicHeight: intrinsicSize?.height,
        durationSeconds: durationInfo.seconds,
        durationLabel: durationInfo.label,
        videoUrl: finalVideoUrl,
        thumbnailUrl: finalThumbUrl,
        thumbnailAlt: cleanTitle,
        relatedProductCodes: matchedProduct ? [matchedProduct.code] : [],
        sourceType,
        createdAt: editingVideo?.createdAt ?? Date.now(),
        status,
        featured,
        sortOrder: editingVideo?.sortOrder,
      };

      await onSave({
        existingId: editingVideo?.id,
        item,
      });
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar el video en el CMS.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const previewCssAspect = getAspectRatioCssValue(
    aspectRatio,
    intrinsicSize?.width,
    intrinsicSize?.height
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#33352F]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-upload-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FDFBF6] border border-[#D9C7B4] rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 z-10 bg-[#FDFBF6]/95 backdrop-blur-xs px-5 sm:px-6 py-4 border-b border-[#D9C7B4]/70 flex items-center justify-between gap-4">
          <div>
            <h2
              id="video-upload-modal-title"
              className="font-editorial text-xl sm:text-2xl font-semibold text-[#2D312C]"
            >
              {isEditing
                ? 'Actualizar o reemplazar video en el CMS'
                : 'Subir video al CMS de LudoKits'}
            </h2>
            <p className="text-xs sm:text-sm text-[#33352F]/75 mt-0.5">
              Se guarda en el servidor manteniendo su proporción original (9:16, 4:5, 1:1 o 16:9).
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de video"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
          <div className="inline-flex p-1 bg-[#F4F0E8] border border-[#D9C7B4]/80 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setInputMode('file')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                inputMode === 'file'
                  ? 'bg-[#3B5241] text-[#FDFBF6]'
                  : 'text-[#33352F]/80 hover:text-[#2D312C]'
              }`}
            >
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Subir archivo propio</span>
            </button>

            <button
              type="button"
              onClick={() => setInputMode('url')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                inputMode === 'url'
                  ? 'bg-[#3B5241] text-[#FDFBF6]'
                  : 'text-[#33352F]/80 hover:text-[#2D312C]'
              }`}
            >
              <LinkIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Enlace o ruta</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 space-y-4">
              {inputMode === 'file' ? (
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center text-center p-5 rounded-2xl border-2 border-dashed transition-colors cursor-pointer min-h-[168px] ${
                    isDragging
                      ? 'bg-[#FCECA8]/35 border-[#3B5241]'
                      : 'bg-[#FAF7EE] border-[#D9C7B4] hover:border-[#3B5241]/70 hover:bg-[#F4F0E8]/70'
                  }`}
                >
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    onChange={handleVideoInputChange}
                    className="sr-only"
                  />
                  <span className="w-11 h-11 rounded-full bg-[#CFE0CC]/65 text-[#3B5241] flex items-center justify-center mb-2.5">
                    {isEditing ? (
                      <RefreshCw className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Film className="w-5 h-5" aria-hidden="true" />
                    )}
                  </span>
                  <span className="text-sm font-semibold text-[#2D312C]">
                    {isAnalyzing
                      ? 'Analizando formato y miniatura...'
                      : selectedVideoName
                        ? selectedVideoName
                        : isEditing
                          ? 'Toca para reemplazar el video'
                          : 'Elige o arrastra tu video aquí'}
                  </span>
                  <span className="mt-1 text-xs text-[#33352F]/70">
                    MP4, MOV o WebM · Detecta 9:16 y 16:9 automáticamente
                  </span>
                </label>
              ) : (
                <div>
                  <label
                    htmlFor="video-url-input"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Ruta (/videos/archivo.mp4) o enlace *
                  </label>
                  <input
                    id="video-url-input"
                    type="text"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="/videos/ludobaby.mp4 o https://..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] placeholder:text-[#33352F]/45 focus:outline-none focus:border-[#3B5241]"
                  />
                  <p className="mt-1.5 text-[11px] text-[#33352F]/70 leading-relaxed">
                    Compatible con archivos MP4/WebM en tu carpeta pública, YouTube Shorts, YouTube o Vimeo.
                  </p>
                </div>
              )}

              {/* Thumbnail Preview + Custom Cover Upload */}
              <div className="p-3.5 bg-[#FAF7EE] border border-[#D9C7B4]/80 rounded-2xl space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#2D312C]">
                    Miniatura y proporción
                  </span>
                  <span className="text-[#3B5241] font-medium">
                    {getAspectRatioLabel(aspectRatio)}
                  </span>
                </div>

                <div className="flex justify-center bg-[#F4F0E8] rounded-xl p-2 border border-[#D9C7B4]/60">
                  <div
                    style={{ aspectRatio: previewCssAspect }}
                    className="w-full max-w-[170px] max-h-[210px] rounded-lg overflow-hidden bg-[#E6DDCE]/60 flex items-center justify-center relative"
                  >
                    {thumbPreviewUrl ? (
                      <img
                        src={thumbPreviewUrl}
                        alt="Vista previa de la miniatura"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="p-3 text-center text-[#33352F]/65 space-y-1">
                        <ImageIcon
                          className="w-6 h-6 mx-auto text-[#3B5241]/70"
                          aria-hidden="true"
                        />
                        <p className="text-[11px]">
                          Se generará al cargar el video o sube una portada
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg transition-colors cursor-pointer min-h-[40px]">
                  <ImageIcon className="w-3.5 h-3.5 text-[#3B5241]" aria-hidden="true" />
                  <span>
                    {thumbPreviewUrl
                      ? 'Cambiar imagen de miniatura'
                      : 'Subir miniatura personalizada'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleThumbInputChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="md:col-span-7 space-y-4">
              <div>
                <label
                  htmlFor="upload-video-title"
                  className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                >
                  Título del video *
                </label>
                <input
                  id="upload-video-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Explorando el Kit LudoBaby en casa"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] placeholder:text-[#33352F]/45 focus:outline-none focus:border-[#3B5241]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="upload-video-category"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Área / Habilidad
                  </label>
                  <select
                    id="upload-video-category"
                    value={categoryId}
                    onChange={(e) =>
                      setCategoryId(e.target.value as CategoryId)
                    }
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.keyword} · {cat.shortName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="upload-video-stage"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Etapa o contexto
                  </label>
                  <input
                    id="upload-video-stage"
                    type="text"
                    value={stageLabel}
                    onChange={(e) => setStageLabel(e.target.value)}
                    placeholder="Ej: Juego en familia"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] placeholder:text-[#33352F]/45 focus:outline-none focus:border-[#3B5241]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="upload-video-aspect"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Formato / Proporción
                  </label>
                  <select
                    id="upload-video-aspect"
                    value={aspectRatio}
                    onChange={(e) =>
                      setAspectRatio(e.target.value as VideoAspectRatio)
                    }
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  >
                    {ASPECT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="upload-video-product"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Material LudoKits (opcional)
                  </label>
                  <select
                    id="upload-video-product"
                    value={productCode}
                    onChange={(e) => setProductCode(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  >
                    <option value="">Ninguno en específico</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.code}>
                        {p.code} · {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
                <div>
                  <label
                    htmlFor="upload-video-status"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Estado de publicación
                  </label>
                  <select
                    id="upload-video-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as CmsPublishStatus)
                    }
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  >
                    <option value="published">Publicado (visible al público)</option>
                    <option value="draft">Borrador (solo para ti)</option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 text-xs sm:text-sm text-[#2D312C] cursor-pointer sm:pt-5">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#3B5241]"
                  />
                  <span>Destacar video en la galería</span>
                </label>
              </div>

              <div>
                <label
                  htmlFor="upload-video-summary"
                  className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                >
                  Descripción de la experiencia de juego (opcional)
                </label>
                <textarea
                  id="upload-video-summary"
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Cuenta brevemente qué material se muestra y cómo acompañarlo en casa o en el aula."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] placeholder:text-[#33352F]/45 focus:outline-none focus:border-[#3B5241] resize-none"
                />
              </div>
            </div>
          </div>

          {errorMessage && (
            <p className="text-xs sm:text-sm font-medium text-[#9E4758]" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="pt-4 border-t border-[#D9C7B4]/70 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors min-h-[44px] cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isAnalyzing || isSaving}
              className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] disabled:opacity-50 rounded-lg transition-colors min-h-[44px] cursor-pointer"
            >
              {isSaving
                ? 'Subiendo y guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Guardar en el CMS'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
