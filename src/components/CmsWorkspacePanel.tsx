import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Film,
  KeyRound,
  LogOut,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { CategoryId, Product } from '../types/catalog';
import { formatCOP } from '../utils/whatsapp';
import { getAspectRatioLabel } from '../utils/videoMetadata';
import { ProductImage } from './ProductImage';
import { ResolvedOriginalVideo } from './VideoGalleryPlayer';

interface CmsWorkspacePanelProps {
  ownerEmail: string;
  usesEnvPasscode: boolean;
  videos: ResolvedOriginalVideo[];
  products: Product[];
  overriddenBaseIds: Set<string>;
  onOpenNewVideo: () => void;
  onEditVideo: (video: ResolvedOriginalVideo) => void;
  onToggleVideoStatus: (video: ResolvedOriginalVideo) => Promise<void>;
  onToggleVideoFeatured: (video: ResolvedOriginalVideo) => Promise<void>;
  onMoveVideo: (videoId: string, direction: 'up' | 'down') => Promise<void>;
  onDeleteVideo: (videoId: string) => Promise<void>;
  onOpenNewProduct: () => void;
  onEditProduct: (product: Product) => void;
  onToggleProductStatus: (product: Product) => Promise<void>;
  onToggleProductFeatured: (product: Product) => Promise<void>;
  onDeleteOrRestoreProduct: (
    product: Product,
    mode: 'hide' | 'restore'
  ) => Promise<void>;
  onOpenChangePassword: () => void;
  onLogout: () => void;
}

type CmsTab = 'videos' | 'productos';

export function CmsWorkspacePanel({
  ownerEmail,
  usesEnvPasscode,
  videos,
  products,
  overriddenBaseIds,
  onOpenNewVideo,
  onEditVideo,
  onToggleVideoStatus,
  onToggleVideoFeatured,
  onMoveVideo,
  onDeleteVideo,
  onOpenNewProduct,
  onEditProduct,
  onToggleProductStatus,
  onToggleProductFeatured,
  onDeleteOrRestoreProduct,
  onOpenChangePassword,
  onLogout,
}: CmsWorkspacePanelProps) {
  const [activeTab, setActiveTab] = useState<CmsTab>('videos');
  const [videoSearch, setVideoSearch] = useState('');
  const [videoStatusFilter, setVideoStatusFilter] = useState<
    'all' | 'published' | 'draft'
  >('all');
  const [confirmDeleteVideoId, setConfirmDeleteVideoId] = useState<
    string | null
  >(null);

  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<
    CategoryId | 'all'
  >('all');
  const [productStatusFilter, setProductStatusFilter] = useState<
    'all' | 'published' | 'draft' | 'featured'
  >('all');
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<
    string | null
  >(null);

  const publishedVideosCount = videos.filter(
    (v) => v.status !== 'draft'
  ).length;
  const draftVideosCount = videos.filter((v) => v.status === 'draft').length;

  const publishedProductsCount = products.filter(
    (p) => p.status !== 'draft'
  ).length;
  const draftProductsCount = products.filter(
    (p) => p.status === 'draft'
  ).length;

  const filteredVideos = useMemo(() => {
    const q = videoSearch.trim().toLowerCase();
    return videos.filter((v) => {
      const status = v.status ?? 'published';
      if (videoStatusFilter !== 'all' && status !== videoStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.summary.toLowerCase().includes(q) ||
        v.stageLabel.toLowerCase().includes(q)
      );
    });
  }, [videos, videoSearch, videoStatusFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const status = p.status ?? 'published';
      if (
        productCategoryFilter !== 'all' &&
        p.category !== productCategoryFilter
      ) {
        return false;
      }
      if (productStatusFilter === 'published' && status !== 'published') {
        return false;
      }
      if (productStatusFilter === 'draft' && status !== 'draft') {
        return false;
      }
      if (productStatusFilter === 'featured' && !p.isFeaturedKit) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.pedagogicalIntent.toLowerCase().includes(q)
      );
    });
  }, [products, productSearch, productCategoryFilter, productStatusFilter]);

  return (
    <div className="mb-10 rounded-3xl border border-[#B6CEB2] bg-[#FDFBF6] shadow-xs overflow-hidden">
      {/* Studio Top Bar */}
      <div className="px-5 sm:px-7 py-4 bg-[#F1F8F0] border-b border-[#B6CEB2]/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#3B5241]">
            CMS privado de LudoKits · Sesión activa ({ownerEmail})
          </p>
          <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#2D312C]">
            Gestor de espacio de grabación y catálogo
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex p-1 bg-[#FDFBF6] border border-[#D9C7B4] rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('videos')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                activeTab === 'videos'
                  ? 'bg-[#3B5241] text-[#FDFBF6]'
                  : 'text-[#2D312C] hover:bg-[#F4F0E8]'
              }`}
            >
              <Film className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Videos ({videos.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('productos')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                activeTab === 'productos'
                  ? 'bg-[#3B5241] text-[#FDFBF6]'
                  : 'text-[#2D312C] hover:bg-[#F4F0E8]'
              }`}
            >
              <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Productos ({products.length})</span>
            </button>
          </div>

          {!usesEnvPasscode && (
            <button
              type="button"
              onClick={onOpenChangePassword}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#3B5241]" aria-hidden="true" />
              <span>Cambiar clave</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#9E4758] bg-[#FDFBF6] hover:bg-[#FFF3F5] border border-[#F2C3CC] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {/* TAB 1: VIDEOS CMS */}
      {activeTab === 'videos' && (
        <div className="p-5 sm:p-7 space-y-5">
          {/* Metrics + Primary Action */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#D9C7B4]/65">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#33352F]/80 tabular-nums">
              <span>
                <strong className="font-semibold text-[#2D312C]">
                  {publishedVideosCount}
                </strong>{' '}
                publicados
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-[#2D312C]">
                  {draftVideosCount}
                </strong>{' '}
                borradores
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Los borradores solo son visibles para ti mientras inicias sesión
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenNewVideo}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Subir video</span>
            </button>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#33352F]/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={videoSearch}
                onChange={(e) => setVideoSearch(e.target.value)}
                placeholder="Buscar grabación por título o etapa..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF7EE] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241] min-h-[40px]"
              />
            </div>

            <div className="inline-flex p-1 bg-[#F4F0E8] border border-[#D9C7B4]/75 rounded-lg gap-1 self-start">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'published', label: 'Publicados' },
                  { id: 'draft', label: 'Borradores' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVideoStatusFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    videoStatusFilter === opt.id
                      ? 'bg-[#FDFBF6] text-[#2D312C] shadow-xs'
                      : 'text-[#33352F]/75 hover:text-[#2D312C]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Videos Table / List */}
          {filteredVideos.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#FAF7EE] border border-[#D9C7B4]/80 text-center space-y-3">
              <p className="font-editorial text-lg font-semibold text-[#2D312C]">
                {videos.length === 0
                  ? 'Todavía no has subido grabaciones a tu CMS'
                  : 'No hay videos que coincidan con el filtro'}
              </p>
              <p className="text-xs sm:text-sm text-[#33352F]/75 max-w-md mx-auto">
                Sube tus propios videos en formato vertical 9:16 o horizontal 16:9 desde tu celular o computador.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#D9C7B4]/65 border border-[#D9C7B4]/80 rounded-2xl bg-[#FAF7EE] overflow-hidden">
              {filteredVideos.map((video, idx) => {
                const cat = CATEGORIES.find((c) => c.id === video.categoryId);
                const isPublished = video.status !== 'draft';
                const thumbUrl = video.resolvedThumbnailUrl ?? video.thumbnailUrl;
                const mediaUrl = video.resolvedMediaUrl ?? video.videoUrl;
                const isConfirming = confirmDeleteVideoId === video.id;

                return (
                  <div
                    key={video.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FDFBF6] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-16 rounded-xl bg-[#242621] border border-[#D9C7B4] overflow-hidden shrink-0 flex items-center justify-center">
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={video.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : mediaUrl ? (
                          <video
                            src={mediaUrl}
                            preload="metadata"
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Film className="w-5 h-5 text-[#FAF9F6]" />
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#33352F]/75">
                          <span
                            className={`font-semibold ${
                              isPublished ? 'text-[#3B5241]' : 'text-[#8E670E]'
                            }`}
                          >
                            {isPublished ? 'Publicado' : 'Borrador'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{cat?.keyword ?? 'LudoKits'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{getAspectRatioLabel(video.aspectRatio)}</span>
                          {video.durationLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {video.durationLabel}
                              </span>
                            </>
                          )}
                        </div>
                        <p className="font-editorial text-base font-semibold text-[#2D312C] truncate">
                          {video.title}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void onMoveVideo(video.id, 'up')}
                        disabled={idx === 0}
                        aria-label={`Subir orden de ${video.title}`}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] bg-[#FDFBF6] text-[#2D312C] hover:bg-[#F4F0E8] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void onMoveVideo(video.id, 'down')}
                        disabled={idx === filteredVideos.length - 1}
                        aria-label={`Bajar orden de ${video.title}`}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] bg-[#FDFBF6] text-[#2D312C] hover:bg-[#F4F0E8] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void onToggleVideoFeatured(video)}
                        aria-pressed={Boolean(video.featured)}
                        title="Destacar video"
                        className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer min-h-[36px] ${
                          video.featured
                            ? 'bg-[#FFF9DC] border-[#EED37A] text-[#8E670E]'
                            : 'bg-[#FDFBF6] border-[#D9C7B4] text-[#33352F]/75 hover:bg-[#F4F0E8]'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Destacado</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void onToggleVideoStatus(video)}
                        className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer min-h-[36px] ${
                          isPublished
                            ? 'bg-[#F1F8F0] border-[#B6CEB2] text-[#3B5241]'
                            : 'bg-[#FFF9DC] border-[#EED37A] text-[#8E670E]'
                        }`}
                      >
                        {isPublished ? (
                          <>
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Publicado</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Borrador</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditVideo(video)}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg transition-colors min-h-[36px] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#3B5241]" aria-hidden="true" />
                        <span>Editar</span>
                      </button>

                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteVideoId(null);
                              void onDeleteVideo(video.id);
                            }}
                            className="px-2.5 py-2 text-xs font-semibold text-[#FDFBF6] bg-[#9E4758] rounded-lg cursor-pointer min-h-[36px]"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteVideoId(null)}
                            className="px-2 py-2 text-xs text-[#33352F] bg-[#F4F0E8] rounded-lg cursor-pointer min-h-[36px]"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteVideoId(video.id)}
                          aria-label={`Eliminar ${video.title}`}
                          className="w-9 h-9 inline-flex items-center justify-center text-[#9E4758] hover:bg-[#FFF3F5] border border-transparent hover:border-[#F2C3CC] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRODUCTS CMS */}
      {activeTab === 'productos' && (
        <div className="p-5 sm:p-7 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#D9C7B4]/65">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#33352F]/80 tabular-nums">
              <span>
                <strong className="font-semibold text-[#2D312C]">
                  {publishedProductsCount}
                </strong>{' '}
                publicados
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-[#2D312C]">
                  {draftProductsCount}
                </strong>{' '}
                ocultos / borradores
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenNewProduct}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Nuevo producto</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search
                className="w-4 h-4 text-[#33352F]/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Buscar producto por nombre o código..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF7EE] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241] min-h-[40px]"
              />
            </div>

            <div className="md:col-span-4">
              <select
                value={productCategoryFilter}
                onChange={(e) =>
                  setProductCategoryFilter(e.target.value as CategoryId | 'all')
                }
                aria-label="Filtrar productos por categoría"
                className="w-full px-3 py-2 text-sm bg-[#FAF7EE] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241] min-h-[40px]"
              >
                <option value="all">Todas las categorías</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.keyword}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={productStatusFilter}
                onChange={(e) =>
                  setProductStatusFilter(
                    e.target.value as 'all' | 'published' | 'draft' | 'featured'
                  )
                }
                aria-label="Filtrar productos por estado"
                className="w-full px-3 py-2 text-sm bg-[#FAF7EE] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241] min-h-[40px]"
              >
                <option value="all">Todos los estados</option>
                <option value="published">Publicados</option>
                <option value="draft">Ocultos / Borradores</option>
                <option value="featured">Kits destacados</option>
              </select>
            </div>
          </div>

          <div className="max-h-[460px] overflow-y-auto divide-y divide-[#D9C7B4]/65 border border-[#D9C7B4]/80 rounded-2xl bg-[#FAF7EE]">
            {filteredProducts.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#33352F]/75">
                No encontramos productos con esos filtros.
              </div>
            ) : (
              filteredProducts.map((product) => {
                const cat = CATEGORIES.find((c) => c.id === product.category);
                const isPublished = product.status !== 'draft';
                const isModifiedBase =
                  !product.isCustom && overriddenBaseIds.has(product.id);
                const isConfirming = confirmDeleteProductId === product.id;

                return (
                  <div
                    key={product.id}
                    className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 hover:bg-[#FDFBF6] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-14 h-14 rounded-xl bg-[#FDFBF6] border border-[#D9C7B4] p-1 shrink-0">
                        <ProductImage
                          src={product.image}
                          alt={product.imageAlt}
                          title={product.name}
                          fit="contain"
                          className="w-full h-full"
                        />
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#33352F]/75">
                          <span className="font-semibold text-[#2D312C]">
                            {product.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{cat?.keyword ?? product.category}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            translate="no"
                            className="notranslate font-semibold text-[#2D312C] tabular-nums"
                          >
                            {formatCOP(product.price)}
                          </span>
                          {product.isCustom && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#3B5241] font-medium">
                                Creado en CMS
                              </span>
                            </>
                          )}
                        </div>
                        <p className="font-editorial text-base font-semibold text-[#2D312C] truncate">
                          {product.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void onToggleProductFeatured(product)}
                        aria-pressed={Boolean(product.isFeaturedKit)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer min-h-[36px] ${
                          product.isFeaturedKit
                            ? 'bg-[#FFF9DC] border-[#EED37A] text-[#8E670E]'
                            : 'bg-[#FDFBF6] border-[#D9C7B4] text-[#33352F]/75 hover:bg-[#F4F0E8]'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Kit destacado</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void onToggleProductStatus(product)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer min-h-[36px] ${
                          isPublished
                            ? 'bg-[#F1F8F0] border-[#B6CEB2] text-[#3B5241]'
                            : 'bg-[#FFF9DC] border-[#EED37A] text-[#8E670E]'
                        }`}
                      >
                        {isPublished ? (
                          <>
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Publicado</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Oculto</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditProduct(product)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg transition-colors min-h-[36px] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#3B5241]" aria-hidden="true" />
                        <span>Editar</span>
                      </button>

                      {isModifiedBase && (
                        <button
                          type="button"
                          onClick={() =>
                            void onDeleteOrRestoreProduct(product, 'restore')
                          }
                          title="Restaurar ficha original"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#35698E] bg-[#EEF6FC] hover:bg-[#DFEEF9] border border-[#B2D3EB] rounded-lg cursor-pointer min-h-[36px]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Restaurar</span>
                        </button>
                      )}

                      {product.isCustom &&
                        (isConfirming ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteProductId(null);
                                void onDeleteOrRestoreProduct(product, 'hide');
                              }}
                              className="px-2.5 py-1.5 text-xs font-semibold text-[#FDFBF6] bg-[#9E4758] rounded-lg cursor-pointer min-h-[36px]"
                            >
                              Eliminar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProductId(null)}
                              className="px-2 py-1.5 text-xs text-[#33352F] bg-[#F4F0E8] rounded-lg cursor-pointer min-h-[36px]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteProductId(product.id)
                            }
                            aria-label={`Eliminar ${product.name}`}
                            className="w-9 h-9 inline-flex items-center justify-center text-[#9E4758] hover:bg-[#FFF3F5] border border-transparent hover:border-[#F2C3CC] rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
