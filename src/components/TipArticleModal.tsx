import { useEffect, useMemo } from 'react';
import { ArrowUpRight, BookOpen, MessageCircle, Play, X } from 'lucide-react';
import { BRAND_INFO, CATEGORIES, PRODUCTS as STATIC_PRODUCTS } from '../data/catalog';
import { PedagogicalTip, Product } from '../types/catalog';
import { buildGeneralWhatsAppUrl, formatCOP } from '../utils/whatsapp';
import { CategoryIcon } from './CategoryIcon';
import { ProductImage } from './ProductImage';

interface TipArticleModalProps {
  tip: PedagogicalTip | null;
  products?: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onWatchRelatedVideo?: (tipId: string) => void;
}

export function TipArticleModal({
  tip,
  products = STATIC_PRODUCTS,
  onClose,
  onSelectProduct,
  onWatchRelatedVideo,
}: TipArticleModalProps) {
  useEffect(() => {
    if (!tip) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tip, onClose]);

  const relatedProducts = useMemo(() => {
    if (!tip) return [];
    return tip.relatedProductCodes
      .map((code) => products.find((product) => product.code === code))
      .filter((product): product is Product => Boolean(product));
  }, [tip, products]);

  if (!tip) return null;

  const category = CATEGORIES.find((item) => item.id === tip.categoryId);
  const whatsappUrl = buildGeneralWhatsAppUrl(
    `Hola LudoKits, acabo de leer la guía "${tip.title}" y me gustaría recibir orientación para elegir materiales adecuados.`
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#33352F]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tip-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <article className="bg-[#FAF9F6] border border-[#D9C7B4] rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Sticky Modal Header with LudoKits Brand Mark */}
        <div className="sticky top-0 z-10 bg-[#FAF9F6]/95 backdrop-blur-xs px-6 py-3.5 border-b border-[#D9C7B4]/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_INFO.logoSeal}
              alt="LudoKits"
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain shrink-0"
            />
            <div className="flex items-center gap-1.5 text-xs text-[#33352F]/75 truncate">
              <CategoryIcon
                categoryId={tip.categoryId}
                className="w-4 h-4 text-[#4A5A46] shrink-0"
              />
              <span className="font-semibold text-[#33352F] truncate">
                {category?.shortName ?? 'Consejo pedagógico'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{tip.stageLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{tip.readingTime}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía pedagógica"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Article Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <header className="space-y-4">
            <h2
              id="tip-modal-title"
              className="font-editorial text-2xl sm:text-3xl font-semibold text-[#33352F] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              {tip.title}
            </h2>

            <div className="aspect-[16/9] bg-[#F4F0E8] border border-[#D9C7B4]/70 rounded-xl overflow-hidden">
              <ProductImage
                src={tip.image}
                alt={tip.imageAlt}
                title={tip.title}
                fit="cover"
                className="w-full h-full"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#4A5A46] font-medium flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Orientación pedagógica LudoKits · {BRAND_INFO.founder}</span>
              </p>

              {onWatchRelatedVideo && (
                <button
                  type="button"
                  onClick={() => onWatchRelatedVideo(tip.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#33352F] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-[#4A5A46]" aria-hidden="true" />
                  <span>Ver video de este consejo</span>
                </button>
              )}
            </div>
          </header>

          <p className="text-base text-[#33352F]/90 leading-relaxed">
            {tip.introduction}
          </p>

          {/* Practical Steps */}
          <div className="space-y-4 pt-2 border-t border-[#D9C7B4]/60">
            <h3 className="font-editorial text-xl font-semibold text-[#33352F]">
              Cómo aplicarlo en el juego diario
            </h3>
            <ol className="space-y-4">
              {tip.practicalSteps.map((step) => (
                <li
                  key={step.heading}
                  className="p-4 sm:p-5 bg-[#F4F0E8] border border-[#D9C7B4]/75 rounded-xl"
                >
                  <h4 className="font-editorial text-base sm:text-lg font-semibold text-[#33352F]">
                    {step.heading}
                  </h4>
                  <p className="mt-1.5 text-sm sm:text-base text-[#33352F]/85 leading-relaxed">
                    {step.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* Grounded Closing & Professional Disclaimer */}
          <div className="p-4 bg-[#E6DDCE]/55 border border-[#D9C7B4] rounded-xl space-y-2">
            <p className="text-sm font-medium text-[#33352F] leading-relaxed">
              {tip.closingNote}
            </p>
            <p className="text-xs text-[#33352F]/75 leading-relaxed">
              Nota pedagógica: los materiales de LudoKits acompañan el juego, la exploración y el desarrollo cotidiano; no sustituyen una valoración ni una intervención profesional.
            </p>
          </div>

          {/* Suggested Catalog Materials */}
          {relatedProducts.length > 0 && (
            <div className="pt-4 border-t border-[#D9C7B4]/60 space-y-3">
              <h3 className="font-editorial text-xl font-semibold text-[#33352F]">
                Materiales LudoKits sugeridos en esta guía
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {relatedProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="p-3 bg-[#F4F0E8] hover:bg-[#E6DDCE]/75 border border-[#D9C7B4]/80 rounded-xl flex items-center gap-3 text-left transition-colors cursor-pointer min-h-[68px]"
                  >
                    <div className="w-14 h-14 bg-[#FAF9F6] border border-[#D9C7B4]/60 rounded-lg p-1 shrink-0">
                      <ProductImage
                        src={product.image}
                        alt={product.imageAlt}
                        title={product.name}
                        fit="contain"
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#33352F] truncate">
                        {product.name}
                      </p>
                      <p
                        translate="no"
                        className="notranslate text-xs text-[#4A5A46] font-semibold tabular-nums mt-0.5"
                      >
                        {product.code} · {formatCOP(product.price)}
                      </p>
                      <p className="text-xs text-[#33352F]/70 truncate mt-0.5">
                        {product.pedagogicalIntent}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 text-[#4A5A46] shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Consultation CTA */}
          <div className="pt-4 border-t border-[#D9C7B4]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs sm:text-sm text-[#33352F]/80">
              ¿Buscas orientación según la edad o etapa de tu hijo o grupo? Escríbenos por WhatsApp.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#FAF9F6] bg-[#33352F] hover:bg-[#4A5A46] transition-colors rounded-lg whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Consultar por WhatsApp</span>
            </a>
          </div>
        </div>
      </article>
    </div>
  );
}
