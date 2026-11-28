import { useMemo, useState } from 'react';
import { Check, Info, MessageCircle, Search, ShoppingCart, X } from 'lucide-react';
import { CATEGORIES, PRODUCTS as STATIC_PRODUCTS } from '../data/catalog';
import { CategoryId, Product } from '../types/catalog';
import { buildProductWhatsAppUrl, formatCOP } from '../utils/whatsapp';
import { CategoryIcon } from './CategoryIcon';
import { ProductImage } from './ProductImage';

interface CatalogSectionProps {
  products?: Product[];
  selectedCategory: CategoryId | 'todos';
  onCategoryChange: (category: CategoryId | 'todos') => void;
  onSelectProduct: (product: Product) => void;
  onAddToInquiry: (product: Product) => void;
}

interface CategoryTheme {
  banner: string;
  iconBox: string;
  tabInactive: string;
  tabActive: string;
  accentText: string;
}

const CATEGORY_THEMES: Record<CategoryId | 'todos', CategoryTheme> = {
  todos: {
    banner: 'bg-[#FDFBF6] border-[#D9C7B4]',
    iconBox: 'bg-[#F4F0E8] border-[#D9C7B4] text-[#3B5241]',
    tabInactive:
      'bg-[#FDFBF6] border-[#D9C7B4] text-[#2D312C] hover:bg-[#F4F0E8]',
    tabActive: 'bg-[#2D312C] border-[#2D312C] text-[#FDFBF6]',
    accentText: 'text-[#3B5241]',
  },
  'bebes-estimulacion-sensorial': {
    banner: 'bg-[#FFF3F5] border-[#F2C3CC]',
    iconBox: 'bg-[#FDFBF6] border-[#F2C3CC] text-[#9E4758]',
    tabInactive:
      'bg-[#FFF3F5] border-[#F2C3CC] text-[#2D312C] hover:bg-[#FCE3E8]',
    tabActive: 'bg-[#9E4758] border-[#9E4758] text-[#FDFBF6]',
    accentText: 'text-[#9E4758]',
  },
  'motricidad-fina-coordinacion': {
    banner: 'bg-[#F1F8F0] border-[#B6CEB2]',
    iconBox: 'bg-[#FDFBF6] border-[#B6CEB2] text-[#3B5241]',
    tabInactive:
      'bg-[#F1F8F0] border-[#B6CEB2] text-[#2D312C] hover:bg-[#E1EFE0]',
    tabActive: 'bg-[#3B5241] border-[#3B5241] text-[#FDFBF6]',
    accentText: 'text-[#3B5241]',
  },
  'pensamiento-logico-atencion': {
    banner: 'bg-[#EEF6FC] border-[#B2D3EB]',
    iconBox: 'bg-[#FDFBF6] border-[#B2D3EB] text-[#2E5D7E]',
    tabInactive:
      'bg-[#EEF6FC] border-[#B2D3EB] text-[#2D312C] hover:bg-[#DFEEF9]',
    tabActive: 'bg-[#35698E] border-[#35698E] text-[#FDFBF6]',
    accentText: 'text-[#2E5D7E]',
  },
  'construccion-imaginacion': {
    banner: 'bg-[#FFF9DC] border-[#EED37A]',
    iconBox: 'bg-[#FDFBF6] border-[#EED37A] text-[#8E670E]',
    tabInactive:
      'bg-[#FFF9DC] border-[#EED37A] text-[#2D312C] hover:bg-[#FCECA8]',
    tabActive: 'bg-[#8E670E] border-[#8E670E] text-[#FDFBF6]',
    accentText: 'text-[#8E670E]',
  },
  'lenguaje-letras-aprendizaje': {
    banner: 'bg-[#FFF2EA] border-[#F2BCA0]',
    iconBox: 'bg-[#FDFBF6] border-[#F2BCA0] text-[#9D4F2E]',
    tabInactive:
      'bg-[#FFF2EA] border-[#F2BCA0] text-[#2D312C] hover:bg-[#FCE3D4]',
    tabActive: 'bg-[#9D4F2E] border-[#9D4F2E] text-[#FDFBF6]',
    accentText: 'text-[#9D4F2E]',
  },
  'acompanamiento-terapeutico': {
    banner: 'bg-[#EDF8F6] border-[#A7D7CF]',
    iconBox: 'bg-[#FDFBF6] border-[#A7D7CF] text-[#265F59]',
    tabInactive:
      'bg-[#EDF8F6] border-[#A7D7CF] text-[#2D312C] hover:bg-[#DCF1ED]',
    tabActive: 'bg-[#265F59] border-[#265F59] text-[#FDFBF6]',
    accentText: 'text-[#265F59]',
  },
  'complementos-empaques': {
    banner: 'bg-[#F5F1FA] border-[#D2C2E6]',
    iconBox: 'bg-[#FDFBF6] border-[#D2C2E6] text-[#55426E]',
    tabInactive:
      'bg-[#F5F1FA] border-[#D2C2E6] text-[#2D312C] hover:bg-[#EAE2F5]',
    tabActive: 'bg-[#55426E] border-[#55426E] text-[#FDFBF6]',
    accentText: 'text-[#55426E]',
  },
};

export function CatalogSection({
  products = STATIC_PRODUCTS,
  selectedCategory,
  onCategoryChange,
  onSelectProduct,
  onAddToInquiry,
}: CatalogSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'todos' || product.category === selectedCategory;

      if (!matchesCategory) return false;

      if (!q) return true;

      const categoryInfo = CATEGORIES.find((c) => c.id === product.category);
      const searchableText = [
        product.name,
        product.code,
        categoryInfo?.name ?? '',
        categoryInfo?.shortName ?? '',
        product.pedagogicalIntent,
        ...product.skills,
        ...product.benefits,
        ...(product.contents ?? []),
        ...(product.variants ?? []),
      ]
        .join(' ')
        .toLowerCase();

      return searchableText.includes(q);
    });
  }, [products, searchQuery, selectedCategory]);

  const groupedSections = useMemo(() => {
    const categoriesToRender =
      selectedCategory === 'todos'
        ? CATEGORIES
        : CATEGORIES.filter((cat) => cat.id === selectedCategory);

    return categoriesToRender
      .map((category) => ({
        category,
        products: filteredProducts.filter((p) => p.category === category.id),
      }))
      .filter((group) => group.products.length > 0);
  }, [filteredProducts, selectedCategory]);

  const handleQuickAdd = (product: Product) => {
    onAddToInquiry(product);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 1500);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    onCategoryChange('todos');
  };

  return (
    <section id="catalogo" className="py-14 lg:py-20 bg-[#FAF9F6] border-b border-[#D9C7B4]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#4A5A46] mb-2">
              Catálogo LudoKits 2026
            </p>
            <h2
              className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#33352F]"
              style={{ textWrap: 'balance' }}
            >
              Explora el catálogo por habilidad y etapa
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#33352F]/80 max-w-2xl">
              Explora por categoría o busca por nombre, código o tipo de material y haz clic en cualquier producto para abrir su ficha pedagógica completa.
            </p>
          </div>

          {/* Search Bar */}
          <div className="w-full lg:w-[400px] shrink-0">
            <label htmlFor="catalog-search" className="sr-only">
              Buscar productos por nombre, código o tipo de material
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#33352F]/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, código (LK24) o material..."
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg text-[#33352F] placeholder:text-[#33352F]/50 focus:outline-none focus:border-[#4A5A46] focus:bg-[#FAF9F6] transition-colors min-h-[44px]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#33352F]/60 hover:text-[#33352F] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Compact Pastel Category Filter Tabs + Result Count */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-10">
          <div
            role="tablist"
            aria-label="Categorías del catálogo LudoKits"
            className="flex flex-wrap items-center gap-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'todos'}
              aria-label={`Todas las categorías (${products.length} productos)`}
              onClick={() => onCategoryChange('todos')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                selectedCategory === 'todos'
                  ? CATEGORY_THEMES.todos.tabActive
                  : CATEGORY_THEMES.todos.tabInactive
              }`}
            >
              <CategoryIcon categoryId="todos" className="w-4 h-4 shrink-0" />
              <span>Todos</span>
            </button>

            {CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category.id;
              const categoryCount = products.filter(
                (p) => p.category === category.id
              ).length;
              const theme = CATEGORY_THEMES[category.id];
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`${category.name} (${categoryCount} productos)`}
                  onClick={() => onCategoryChange(category.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                    isSelected ? theme.tabActive : theme.tabInactive
                  }`}
                >
                  <CategoryIcon categoryId={category.id} className="w-4 h-4 shrink-0" />
                  <span>{category.keyword}</span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#33352F]/70 tabular-nums shrink-0">
            Precios en pesos colombianos · Mostrando {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'material' : 'materiales'}
          </p>
        </div>

        {/* Grouped Sections by Exact Catalog Category */}
        {groupedSections.length === 0 ? (
          <div className="py-16 px-6 bg-[#F4F0E8] border border-[#D9C7B4]/80 rounded-2xl text-center">
            <p className="font-editorial text-xl font-semibold text-[#33352F]">
              No encontramos materiales para esa búsqueda
            </p>
            <p className="mt-2 text-sm text-[#33352F]/75 max-w-md mx-auto">
              Prueba buscando otro nombre, código de referencia (LK24 o LK03) o tipo de material, o vuelve a ver todo el catálogo.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-6 inline-flex items-center px-5 py-2.5 text-sm font-semibold text-[#FAF9F6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <div className="space-y-14">
            {groupedSections.map(({ category, products }, sectionIndex) => (
              <div
                key={category.id}
                id={`categoria-${category.id}`}
                className={
                  sectionIndex > 0 ? 'pt-10 border-t border-[#D9C7B4]/70' : ''
                }
              >
                {/* Summarized Color-Coded Category Header */}
                <div
                  className={`mb-7 px-5 py-4 border rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    CATEGORY_THEMES[category.id].banner
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                        CATEGORY_THEMES[category.id].iconBox
                      }`}
                    >
                      <CategoryIcon categoryId={category.id} className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#2D312C]">
                        {category.keyword}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#2D312C]/80 mt-0.5">
                        {category.description}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                      CATEGORY_THEMES[category.id].accentText
                    }`}
                  >
                    {products.length}{' '}
                    {products.length === 1 ? 'producto' : 'productos'}
                  </span>
                </div>

                {/* Differentiated Therapeutic Notice inside Therapeutic Section */}
                {category.id === 'acompanamiento-terapeutico' && (
                  <div className="mb-7 p-4 sm:p-5 bg-[#E6DDCE]/55 border border-[#D9C7B4] rounded-xl flex items-start gap-3">
                    <Info
                      className="w-5 h-5 text-[#4A5A46] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-xs sm:text-sm text-[#33352F]/90 leading-relaxed">
                      <strong className="font-semibold">Uso específico bajo orientación profesional:</strong>{' '}
                      Estos materiales deben usarse únicamente según la orientación de un profesional. No reemplazan la valoración ni la terapia.
                    </p>
                  </div>
                )}

                {/* Product Grid for This Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                  {products.map((product) => {
                    const hasPriceVariants =
                      product.priceVariants && product.priceVariants.length > 0;
                    const isAdded = recentlyAddedId === product.id;

                    return (
                      <article
                        key={product.id}
                        className="bg-[#FAF9F6] border border-[#D9C7B4]/85 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div>
                          {/* Product Image */}
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className="block w-full aspect-[4/3] bg-[#F4F0E8] p-3 border-b border-[#D9C7B4]/60 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#4A5A46]"
                            aria-label={`Ver ficha pedagógica de ${product.name}, código ${product.code}`}
                          >
                            <ProductImage
                              src={product.image}
                              alt={product.imageAlt}
                              title={product.name}
                              fit="contain"
                              className="w-full h-full rounded-md"
                            />
                          </button>

                          {/* Product Body (Essential basics only; full detail inside modal) */}
                          <div className="p-5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-xs text-[#33352F]/65">
                              <span className="inline-flex items-center gap-1.5 truncate">
                                <CategoryIcon
                                  categoryId={product.category}
                                  className="w-3.5 h-3.5 text-[#4A5A46] shrink-0"
                                />
                                <span>{product.code}</span>
                              </span>
                              {product.recommendedAge && (
                                <span className="shrink-0 text-[#4A5A46] font-medium">
                                  {product.recommendedAge}
                                </span>
                              )}
                            </div>

                            <div className="flex items-start justify-between gap-3">
                              <h4 className="font-editorial text-lg font-semibold text-[#33352F] leading-snug">
                                <button
                                  type="button"
                                  onClick={() => onSelectProduct(product)}
                                  className="text-left hover:text-[#4A5A46] transition-colors cursor-pointer"
                                >
                                  {product.name}
                                </button>
                              </h4>

                              <span
                                translate="no"
                                className="notranslate text-base font-semibold text-[#33352F] tabular-nums whitespace-nowrap shrink-0"
                              >
                                {hasPriceVariants
                                  ? `Desde ${formatCOP(product.price)}`
                                  : formatCOP(product.price)}
                              </span>
                            </div>

                            <p className="text-xs sm:text-sm text-[#33352F]/75 leading-relaxed line-clamp-2">
                              {product.pedagogicalIntent}
                            </p>
                          </div>
                        </div>

                        {/* Minimal Card Footer Actions (WhatsApp primary) */}
                        <div className="px-4 sm:px-5 pb-5 pt-3 flex items-center gap-2 border-t border-[#D9C7B4]/40">
                          <a
                            href={buildProductWhatsAppUrl(
                              product,
                              product.variants?.[0],
                              product.priceVariants?.[0]
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#FAF9F6] bg-[#3B5241] hover:bg-[#2D312C] transition-colors rounded-lg whitespace-nowrap min-h-[42px]"
                          >
                            <MessageCircle
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Consultar por WhatsApp</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className="inline-flex items-center justify-center px-3 py-2.5 text-xs font-medium text-[#33352F] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] transition-colors rounded-lg whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
                          >
                            Ver ficha
                          </button>

                          <button
                            type="button"
                            onClick={() => handleQuickAdd(product)}
                            aria-label={`Agregar ${product.name} a mi lista de consulta`}
                            title={
                              isAdded
                                ? 'Agregado a tu lista'
                                : 'Agregar a mi lista de consulta'
                            }
                            className={`inline-flex items-center justify-center w-[42px] h-[42px] rounded-lg border transition-colors shrink-0 cursor-pointer ${
                              isAdded
                                ? 'bg-[#3B5241] border-[#3B5241] text-[#FAF9F6]'
                                : 'bg-[#FAF9F6] border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8]'
                            }`}
                          >
                            {isAdded ? (
                              <Check className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
