/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutModal, AboutTabId } from './components/AboutModal';
import { AboutSection } from './components/AboutSection';
import { AlliancesSection } from './components/AlliancesSection';
import { CatalogSection } from './components/CatalogSection';
import { CmsAuthModal } from './components/CmsAuthModal';
import { ContactSection } from './components/ContactSection';
import { FeaturedKitsSection } from './components/FeaturedKitsSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { InquiryDrawer } from './components/InquiryDrawer';
import { PedagogicalTipsSection } from './components/PedagogicalTipsSection';
import { ProductModal } from './components/ProductModal';
import { PurchaseAndFaqSection } from './components/PurchaseAndFaqSection';
import { RevealSection } from './components/RevealSection';
import { TipArticleModal } from './components/TipArticleModal';
import { PRODUCTS as STATIC_PRODUCTS } from './data/catalog';
import {
  CategoryId,
  InquiryItem,
  OriginalVideoItem,
  PedagogicalTip,
  PriceVariant,
  Product,
  ProductCmsData,
} from './types/catalog';
import {
  CmsAuthStatus,
  createCmsProduct,
  createCmsVideo,
  deleteCmsVideo,
  deleteOrRestoreCmsProduct,
  fetchCmsAdminState,
  fetchCmsAuthStatus,
  fetchCmsPublicState,
  reorderCmsVideos,
  updateCmsProduct,
  updateCmsVideo,
} from './utils/cmsApi';
import {
  EMPTY_PRODUCT_CMS_DATA,
  mergeCatalogProducts,
} from './utils/cmsProducts';

const STORAGE_KEY = 'ludokits_inquiry_list_v1';

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'todos'>('todos');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedTip, setSelectedTip] = useState<PedagogicalTip | null>(null);
  const [requestedVideoId, setRequestedVideoId] = useState<string | null>(null);
  const [availableVideoTipIds, setAvailableVideoTipIds] = useState<string[]>([]);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [aboutTab, setAboutTab] = useState<AboutTabId>('historia');
  const [contactProfile, setContactProfile] = useState<
    'familia' | 'alianza' | 'profesional'
  >('familia');

  // CMS Auth state (token kept strictly in React memory, never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<CmsAuthStatus>({
    isConfigured: true,
    usesEnvPasscode: false,
    authenticated: false,
    ownerEmail: 'luinieto17@gmail.com',
    adminEmail: null,
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'change-password'>('login');

  // CMS Content State
  const [cmsVideos, setCmsVideos] = useState<OriginalVideoItem[]>([]);
  const [productCmsData, setProductCmsData] = useState<ProductCmsData>(
    EMPTY_PRODUCT_CMS_DATA
  );
  const [isCmsLoaded, setIsCmsLoaded] = useState(false);

  const loadCmsData = useCallback(async (token: string | null) => {
    try {
      const status = await fetchCmsAuthStatus(token);
      setAuthStatus(status);
      if (token && status.authenticated) {
        const adminData = await fetchCmsAdminState(token);
        setCmsVideos(adminData.videos);
        setProductCmsData(adminData.products);
      } else {
        if (token && !status.authenticated) {
          setAuthToken(null);
        }
        const publicData = await fetchCmsPublicState();
        setCmsVideos(publicData.videos);
        setProductCmsData(publicData.products);
      }
    } catch {
      // Preserve static catalog seamlessly if offline
    } finally {
      setIsCmsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void loadCmsData(authToken);
  }, [authToken, loadCmsData]);

  const publicProducts = useMemo(
    () =>
      mergeCatalogProducts(STATIC_PRODUCTS, productCmsData, {
        includeDrafts: false,
      }),
    [productCmsData]
  );

  const allCmsProducts = useMemo(
    () =>
      mergeCatalogProducts(STATIC_PRODUCTS, productCmsData, {
        includeDrafts: true,
      }),
    [productCmsData]
  );

  const overriddenBaseIds = useMemo(
    () => new Set(Object.keys(productCmsData.overrides ?? {})),
    [productCmsData]
  );

  const [inquiryItems, setInquiryItems] = useState<InquiryItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as InquiryItem[];
      }
    } catch {
      // Ignore storage read errors in restricted environments
    }
    return [];
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(inquiryItems));
    } catch {
      // Ignore storage write errors
    }
  }, [inquiryItems]);

  const totalInquiryCount = inquiryItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const handleAddToInquiry = useCallback(
    (
      product: Product,
      selectedVariant?: string,
      selectedPriceVariant?: PriceVariant
    ) => {
      const resolvedVariant = selectedVariant ?? product.variants?.[0];
      const resolvedPriceVariant =
        selectedPriceVariant ?? product.priceVariants?.[0];
      const itemKey = `${product.id}::${resolvedVariant ?? ''}::${
        resolvedPriceVariant?.label ?? ''
      }`;

      setInquiryItems((prev) => {
        const existingIndex = prev.findIndex((item) => item.key === itemKey);
        if (existingIndex >= 0) {
          return prev.map((item, idx) =>
            idx === existingIndex
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        }
        return [
          ...prev,
          {
            key: itemKey,
            product,
            quantity: 1,
            selectedVariant: resolvedVariant,
            selectedPriceVariant: resolvedPriceVariant,
          },
        ];
      });
    },
    []
  );

  const handleUpdateQuantity = useCallback((key: string, delta: number) => {
    setInquiryItems((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setInquiryItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleClearAll = useCallback(() => {
    setInquiryItems([]);
  }, []);

  const handleRequestAlliance = useCallback(() => {
    setContactProfile('alianza');
    const contactEl = document.getElementById('contacto');
    contactEl?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleWatchRelatedVideo = useCallback((tipId: string) => {
    setSelectedTip(null);
    setRequestedVideoId(tipId);
    const videosEl = document.getElementById('videos-consejos');
    videosEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleOpenAbout = useCallback((tab: AboutTabId = 'historia') => {
    setAboutTab(tab);
    setIsAboutOpen(true);
  }, []);

  // CMS Mutations (strictly owner-authenticated)
  const handleSaveCmsVideo = useCallback(
    async (item: OriginalVideoItem, existingId?: string) => {
      if (!authToken) {
        setAuthModalMode('login');
        setIsAuthModalOpen(true);
        throw new Error('Inicia sesión como administradora para guardar cambios.');
      }
      if (existingId) {
        await updateCmsVideo(authToken, existingId, item);
      } else {
        await createCmsVideo(authToken, item);
      }
      await loadCmsData(authToken);
    },
    [authToken, loadCmsData]
  );

  const handleDeleteCmsVideo = useCallback(
    async (videoId: string) => {
      if (!authToken) return;
      await deleteCmsVideo(authToken, videoId);
      await loadCmsData(authToken);
    },
    [authToken, loadCmsData]
  );

  const handleReorderCmsVideos = useCallback(
    async (orderedIds: string[]) => {
      if (!authToken) return;
      const updated = await reorderCmsVideos(authToken, orderedIds);
      setCmsVideos(updated);
    },
    [authToken]
  );

  const handleSaveCmsProduct = useCallback(
    async (payload: Omit<Product, 'id'>, existingId?: string) => {
      if (!authToken) {
        setAuthModalMode('login');
        setIsAuthModalOpen(true);
        throw new Error('Inicia sesión como administradora para guardar productos.');
      }
      if (existingId) {
        const nextProducts = await updateCmsProduct(authToken, existingId, payload);
        setProductCmsData(nextProducts);
      } else {
        const result = await createCmsProduct(authToken, payload);
        setProductCmsData(result.products);
      }
    },
    [authToken]
  );

  const handleToggleCmsProductStatus = useCallback(
    async (product: Product) => {
      if (!authToken) return;
      const nextStatus = product.status === 'draft' ? 'published' : 'draft';
      const nextProducts = await updateCmsProduct(authToken, product.id, {
        status: nextStatus,
      });
      setProductCmsData(nextProducts);
    },
    [authToken]
  );

  const handleToggleCmsProductFeatured = useCallback(
    async (product: Product) => {
      if (!authToken) return;
      const nextProducts = await updateCmsProduct(authToken, product.id, {
        isFeaturedKit: !product.isFeaturedKit,
      });
      setProductCmsData(nextProducts);
    },
    [authToken]
  );

  const handleDeleteOrRestoreCmsProduct = useCallback(
    async (product: Product, mode: 'hide' | 'restore') => {
      if (!authToken) return;
      const nextProducts = await deleteOrRestoreCmsProduct(
        authToken,
        product.id,
        mode
      );
      setProductCmsData(nextProducts);
    },
    [authToken]
  );

  const isAdminAuthenticated = Boolean(authToken && authStatus.authenticated);

  const handleOpenCmsFromFooter = useCallback(() => {
    if (isAdminAuthenticated) {
      document
        .getElementById('videos-consejos')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      setAuthModalMode('login');
      setIsAuthModalOpen(true);
    }
  }, [isAdminAuthenticated]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF6] text-[#33352F]">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#33352F] focus:text-[#FAF9F6] focus:rounded-lg focus:text-sm focus:font-medium"
      >
        Saltar al contenido principal
      </a>

      <Header
        inquiryCount={totalInquiryCount}
        onOpenInquiry={() => setIsInquiryOpen(true)}
        onOpenAbout={handleOpenAbout}
      />

      <main id="contenido-principal" className="flex-1">
        <Hero onOpenAbout={handleOpenAbout} />

        <RevealSection>
          <FeaturedKitsSection
            products={publicProducts}
            onSelectProduct={setSelectedProduct}
            onAddToInquiry={(product) => handleAddToInquiry(product)}
          />
        </RevealSection>

        <RevealSection>
          <CatalogSection
            products={publicProducts}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onSelectProduct={setSelectedProduct}
            onAddToInquiry={(product) => handleAddToInquiry(product)}
          />
        </RevealSection>

        <RevealSection>
          <PedagogicalTipsSection
            onSelectTip={setSelectedTip}
            onSelectProduct={setSelectedProduct}
            requestedVideoId={requestedVideoId}
            onHandledVideoRequest={() => setRequestedVideoId(null)}
            onAvailableVideoTipIdsChange={setAvailableVideoTipIds}
            cmsVideos={cmsVideos}
            products={publicProducts}
            allCmsProducts={allCmsProducts}
            overriddenBaseIds={overriddenBaseIds}
            isCmsLoaded={isCmsLoaded}
            isAdminAuthenticated={isAdminAuthenticated}
            adminEmail={authStatus.adminEmail ?? authStatus.ownerEmail}
            usesEnvPasscode={authStatus.usesEnvPasscode}
            authToken={authToken}
            onOpenAdminLogin={() => {
              setAuthModalMode('login');
              setIsAuthModalOpen(true);
            }}
            onOpenChangePassword={() => {
              setAuthModalMode('change-password');
              setIsAuthModalOpen(true);
            }}
            onLogoutAdmin={() => {
              setAuthToken(null);
            }}
            onSaveCmsVideo={handleSaveCmsVideo}
            onDeleteCmsVideo={handleDeleteCmsVideo}
            onReorderCmsVideos={handleReorderCmsVideos}
            onSaveCmsProduct={handleSaveCmsProduct}
            onToggleCmsProductStatus={handleToggleCmsProductStatus}
            onToggleCmsProductFeatured={handleToggleCmsProductFeatured}
            onDeleteOrRestoreCmsProduct={handleDeleteOrRestoreCmsProduct}
          />
        </RevealSection>

        <RevealSection>
          <AboutSection onOpenAbout={handleOpenAbout} />
        </RevealSection>

        <RevealSection>
          <AlliancesSection onRequestAlliance={handleRequestAlliance} />
        </RevealSection>

        <RevealSection>
          <PurchaseAndFaqSection />
        </RevealSection>

        <RevealSection>
          <ContactSection defaultInquiryType={contactProfile} />
        </RevealSection>
      </main>

      <Footer
        onOpenAbout={handleOpenAbout}
        onOpenCmsAccess={handleOpenCmsFromFooter}
        isAdminAuthenticated={isAdminAuthenticated}
      />

      <AboutModal
        isOpen={isAboutOpen}
        initialTab={aboutTab}
        onClose={() => setIsAboutOpen(false)}
      />

      <ProductModal
        product={selectedProduct}
        products={publicProducts}
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={setSelectedProduct}
        onAddToInquiry={handleAddToInquiry}
      />

      <TipArticleModal
        tip={selectedTip}
        products={publicProducts}
        onClose={() => setSelectedTip(null)}
        onSelectProduct={(product) => {
          setSelectedTip(null);
          setSelectedProduct(product);
        }}
        onWatchRelatedVideo={
          selectedTip && availableVideoTipIds.includes(selectedTip.id)
            ? handleWatchRelatedVideo
            : undefined
        }
      />

      <InquiryDrawer
        isOpen={isInquiryOpen}
        items={inquiryItems}
        onClose={() => setIsInquiryOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearAll={handleClearAll}
      />

      <CmsAuthModal
        isOpen={isAuthModalOpen}
        authStatus={authStatus}
        authToken={authToken}
        initialMode={authModalMode}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthenticated={(token, email) => {
          setAuthToken(token);
          setAuthStatus((prev) => ({
            ...prev,
            isConfigured: true,
            authenticated: true,
            adminEmail: email,
          }));
        }}
      />
    </div>
  );
}
