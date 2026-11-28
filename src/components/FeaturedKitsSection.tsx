import { useState } from 'react';
import { Check, Eye, MessageCircle, ShoppingCart } from 'lucide-react';
import { BRAND_INFO, PRODUCTS as STATIC_PRODUCTS } from '../data/catalog';
import { Product } from '../types/catalog';
import { buildProductWhatsAppUrl, formatCOP } from '../utils/whatsapp';
import { ProductImage } from './ProductImage';

interface FeaturedKitsSectionProps {
  products?: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToInquiry: (product: Product) => void;
}

export function FeaturedKitsSection({
  products = STATIC_PRODUCTS,
  onSelectProduct,
  onAddToInquiry,
}: FeaturedKitsSectionProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const featuredKits = products.filter((p) => p.isFeaturedKit);

  const handleQuickAdd = (kit: Product) => {
    onAddToInquiry(kit);
    setRecentlyAddedId(kit.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === kit.id ? null : prev));
    }, 1500);
  };

  return (
    <section id="kits" className="py-14 lg:py-20 bg-[#F4F0E8] border-b border-[#D9C7B4]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="flex items-start gap-4">
            <img
              src={BRAND_INFO.logoSeal}
              alt="Sello LudoKits"
              referrerPolicy="no-referrer"
              className="hidden sm:block h-14 w-auto object-contain shrink-0 mt-0.5"
            />
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#4A5A46] mb-1.5">
                Diseñados por LudoKits
              </p>
              <h2
                className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#33352F]"
                style={{ textWrap: 'balance' }}
              >
                Kits educativos con intención pedagógica
              </h2>
            </div>
          </div>
          <p className="text-sm sm:text-base text-[#33352F]/80 max-w-md">
            Propuestas integrales creadas por LudoKits con materiales seleccionados y modo de uso para acompañar el juego en familia o en consulta.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {featuredKits.map((kit) => (
            <article
              key={kit.id}
              className="bg-[#FAF9F6] border border-[#D9C7B4]/80 rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => onSelectProduct(kit)}
                  className="flex w-full aspect-[4/3] bg-[#E6DDCE]/35 p-4 items-center justify-center border-b border-[#D9C7B4]/60 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#4A5A46]"
                  aria-label={`Ver ficha completa de ${kit.name}`}
                >
                  <ProductImage
                    src={kit.image}
                    alt={kit.imageAlt}
                    title={kit.name}
                    fit="contain"
                    className="w-full h-full rounded-lg"
                  />
                </button>

                <div className="p-6 sm:p-7 space-y-3">
                  <div className="flex items-center justify-between gap-4 text-xs text-[#33352F]/70">
                    <span>
                      Código {kit.code}
                      {kit.recommendedAge ? ` · ${kit.recommendedAge}` : ''}
                    </span>
                    <span className="font-semibold text-[#4A5A46]">Kit propio LudoKits</span>
                  </div>

                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-editorial text-2xl font-semibold text-[#33352F]">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(kit)}
                        className="text-left hover:text-[#4A5A46] transition-colors cursor-pointer"
                      >
                        {kit.name}
                      </button>
                    </h3>
                    <span
                      translate="no"
                      className="notranslate text-xl font-semibold text-[#33352F] tabular-nums shrink-0"
                    >
                      {formatCOP(kit.price)}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base text-[#33352F]/80 leading-relaxed">
                    {kit.pedagogicalIntent}
                  </p>
                </div>
              </div>

              <div className="px-6 sm:px-7 pb-6 sm:pb-7 pt-3 flex flex-wrap items-center gap-3 border-t border-[#D9C7B4]/40">
                <a
                  href={buildProductWhatsAppUrl(kit)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FAF9F6] bg-[#3B5241] hover:bg-[#2D312C] transition-colors rounded-lg whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Consultar por WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => onSelectProduct(kit)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#33352F] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] transition-colors rounded-lg whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[#4A5A46] shrink-0" aria-hidden="true" />
                  <span>Ver ficha completa</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickAdd(kit)}
                  aria-label={`Agregar ${kit.name} a mi consulta`}
                  title={
                    recentlyAddedId === kit.id
                      ? 'Agregado a tu lista'
                      : 'Agregar a mi lista de consulta'
                  }
                  className={`inline-flex items-center justify-center w-[44px] h-[44px] border transition-colors rounded-lg shrink-0 cursor-pointer ${
                    recentlyAddedId === kit.id
                      ? 'bg-[#3B5241] border-[#3B5241] text-[#FAF9F6]'
                      : 'bg-[#FAF9F6] border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8]'
                  }`}
                >
                  {recentlyAddedId === kit.id ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
