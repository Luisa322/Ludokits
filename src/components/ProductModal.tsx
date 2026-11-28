import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Check, MessageCircle, Plus, X } from 'lucide-react';
import { BRAND_INFO, CATEGORIES, PRODUCTS as STATIC_PRODUCTS } from '../data/catalog';
import { PriceVariant, Product } from '../types/catalog';
import { buildProductWhatsAppUrl, formatCOP } from '../utils/whatsapp';
import { CategoryIcon } from './CategoryIcon';
import { ProductImage } from './ProductImage';

interface ProductModalProps {
  product: Product | null;
  products?: Product[];
  onClose: () => void;
  onSelectProduct?: (product: Product) => void;
  onAddToInquiry: (
    product: Product,
    selectedVariant?: string,
    selectedPriceVariant?: PriceVariant
  ) => void;
}

export function ProductModal({
  product,
  products = STATIC_PRODUCTS,
  onClose,
  onSelectProduct,
  onAddToInquiry,
}: ProductModalProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<string | undefined>(
    undefined
  );
  const [selectedPriceVariant, setSelectedPriceVariant] = useState<
    PriceVariant | undefined
  >(undefined);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActiveImageIndex(0);
    setSelectedVariant(product.variants?.[0]);
    setSelectedPriceVariant(product.priceVariants?.[0]);
    setAddedFeedback(false);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (item) => item.id !== product.id && item.category === product.category
      )
      .slice(0, 2);
  }, [product, products]);

  if (!product) return null;

  const images =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [product.image];
  const categoryName =
    CATEGORIES.find((c) => c.id === product.category)?.name ?? '';
  const displayPrice = selectedPriceVariant
    ? selectedPriceVariant.price
    : product.price;

  const handleAdd = () => {
    onAddToInquiry(product, selectedVariant, selectedPriceVariant);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#33352F]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FAF9F6] border border-[#D9C7B4] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Modal Top Header with LudoKits Brand Mark */}
        <div className="sticky top-0 z-10 bg-[#FAF9F6]/95 backdrop-blur-xs px-6 py-3.5 border-b border-[#D9C7B4]/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_INFO.logoSeal}
              alt="LudoKits"
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain shrink-0"
            />
            <div className="inline-flex items-center gap-1.5 text-xs text-[#33352F]/70 truncate">
              <span className="font-semibold text-[#33352F]">
                Ficha pedagógica
              </span>
              <span aria-hidden="true">·</span>
              <span>Código {product.code}</span>
              <span aria-hidden="true">·</span>
              <CategoryIcon
                categoryId={product.category}
                className="w-3.5 h-3.5 text-[#4A5A46] shrink-0"
              />
              <span className="truncate">{categoryName}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha de producto"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contiguous Product Content */}
        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="aspect-[4/3] bg-[#F4F0E8] border border-[#D9C7B4]/70 rounded-xl p-4 flex items-center justify-center">
              <ProductImage
                src={images[activeImageIndex]}
                alt={product.imageAlt}
                title={product.name}
                fit="contain"
                className="w-full h-full rounded-lg"
              />
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-2.5">
                {images.map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`Ver fotografía ${idx + 1} de ${product.name}`}
                    className={`aspect-square rounded-lg p-1 bg-[#F4F0E8] border transition-colors cursor-pointer ${
                      activeImageIndex === idx
                        ? 'border-[#33352F] ring-1 ring-[#33352F]'
                        : 'border-[#D9C7B4] hover:border-[#4A5A46]'
                    }`}
                  >
                    <ProductImage
                      src={imgUrl}
                      alt={`${product.name} vista ${idx + 1}`}
                      fit="cover"
                      className="w-full h-full rounded"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Related Complementary Materials */}
            {relatedProducts.length > 0 && onSelectProduct && (
              <div className="pt-4 border-t border-[#D9C7B4]/60">
                <p className="text-xs font-semibold text-[#4A5A46] mb-2.5">
                  Materiales complementarios en esta área
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {relatedProducts.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectProduct(rel)}
                      className="p-2.5 bg-[#F4F0E8] hover:bg-[#E6DDCE]/70 border border-[#D9C7B4]/70 rounded-xl flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <div className="w-12 h-12 bg-[#FAF9F6] rounded-lg border border-[#D9C7B4]/60 p-1 shrink-0">
                        <ProductImage
                          src={rel.image}
                          alt={rel.imageAlt}
                          fit="contain"
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#33352F] truncate">
                          {rel.name}
                        </p>
                        <p
                          translate="no"
                          className="notranslate text-[11px] text-[#4A5A46] font-medium tabular-nums"
                        >
                          {rel.code} · {formatCOP(rel.price)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Purchase & Pedagogical Module */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <h2
                id="product-modal-title"
                className="font-editorial text-2xl sm:text-3xl font-semibold text-[#33352F]"
              >
                {product.name}
              </h2>

              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-4">
                <span
                  translate="no"
                  className="notranslate text-2xl font-semibold text-[#33352F] tabular-nums"
                >
                  {formatCOP(displayPrice)}
                </span>
                {product.recommendedAge && (
                  <span className="text-sm font-medium text-[#4A5A46]">
                    Edad recomendada: {product.recommendedAge}
                  </span>
                )}
              </div>
            </div>

            {/* Educational Intention Highlight Box */}
            <div className="p-4 bg-[#F4F0E8] border border-[#D9C7B4]/80 rounded-xl space-y-1.5">
              <p className="text-xs font-semibold text-[#4A5A46] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>¿Para qué sirve? · Intención educativa</span>
              </p>
              <p className="text-sm font-medium text-[#33352F] leading-relaxed">
                {product.pedagogicalIntent}
              </p>
              <p className="text-xs text-[#33352F]/75 pt-1">
                Habilidades clave: {product.skills.join(' · ')}
              </p>
            </div>

            {/* Price Variants (e.g. Tela mágica 1 unidad vs 3 unidades) */}
            {product.priceVariants && product.priceVariants.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-[#33352F] mb-2">
                  Presentación disponible:
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.priceVariants.map((pv) => {
                    const active = selectedPriceVariant?.label === pv.label;
                    return (
                      <button
                        key={pv.label}
                        type="button"
                        onClick={() => setSelectedPriceVariant(pv)}
                        className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer min-h-[40px] ${
                          active
                            ? 'bg-[#33352F] text-[#FAF9F6] border-[#33352F]'
                            : 'bg-[#F4F0E8] text-[#33352F] border-[#D9C7B4] hover:bg-[#E6DDCE]'
                        }`}
                      >
                        <span translate="no" className="notranslate">
                          {pv.label} · {formatCOP(pv.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Motifs / Color Variants */}
            {product.variants && product.variants.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-[#33352F] mb-2">
                  {product.variantsLabel ?? 'Opciones disponibles'}:
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const active = selectedVariant === variant;
                    return (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer min-h-[40px] ${
                          active
                            ? 'bg-[#A8B5A0]/35 text-[#33352F] border-[#4A5A46]'
                            : 'bg-[#F4F0E8] text-[#33352F] border-[#D9C7B4] hover:bg-[#E6DDCE]'
                        }`}
                      >
                        {variant}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pedagogical Benefits */}
            <div className="pt-2 border-t border-[#D9C7B4]/60">
              <h3 className="font-editorial text-lg font-semibold text-[#33352F] mb-2.5">
                ¿Qué puede favorecer?
              </h3>
              <ul className="space-y-2 text-sm text-[#33352F]/85 leading-relaxed">
                {product.benefits.map((benefit, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-[#4A5A46] font-bold" aria-hidden="true">
                      •
                    </span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contents if applicable */}
            {product.contents && product.contents.length > 0 && (
              <div className="pt-2 border-t border-[#D9C7B4]/60">
                <h3 className="font-editorial text-lg font-semibold text-[#33352F] mb-2.5">
                  Contenido del producto
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm text-[#33352F]/85">
                  {product.contents.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#4A5A46]" aria-hidden="true">
                        –
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Safety or Professional Orientation Notice */}
            {product.safetyNotice && (
              <div className="p-4 bg-[#E6DDCE]/70 border border-[#D9C7B4] rounded-xl flex items-start gap-3">
                <AlertTriangle
                  className="w-5 h-5 text-[#4A5A46] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-xs sm:text-sm text-[#33352F] leading-relaxed">
                  {product.safetyNotice}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-3 flex flex-col sm:flex-row gap-3">
              <a
                href={buildProductWhatsAppUrl(
                  product,
                  selectedVariant,
                  selectedPriceVariant
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#FAF9F6] bg-[#33352F] hover:bg-[#4A5A46] transition-colors rounded-lg min-h-[46px]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Consultar por WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#33352F] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] transition-colors rounded-lg min-h-[46px] cursor-pointer"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4 text-[#4A5A46]" aria-hidden="true" />
                    <span>Agregado</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Agregar a mi consulta</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-xs text-[#33352F]/70 leading-relaxed">
              Compra directa por WhatsApp (+57 322 289 6693). Pagos por transferencia bancaria, efectivo, Nequi o Daviplata. El costo de envío depende de tu ciudad de destino.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
