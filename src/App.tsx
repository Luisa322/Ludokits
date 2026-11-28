/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AboutModal, AboutTabId } from './components/AboutModal';
import { AboutSection } from './components/AboutSection';
import { AlliancesSection } from './components/AlliancesSection';
import { CatalogSection } from './components/CatalogSection';
import { CheckoutModal } from './components/CheckoutModal';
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
import {
  CategoryId,
  InquiryItem,
  PedagogicalTip,
  PriceVariant,
  Product,
} from './types/catalog';

const STORAGE_KEY = 'ludokits_inquiry_list_v1';

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'todos'>('todos');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedTip, setSelectedTip] = useState<PedagogicalTip | null>(null);
  const [requestedVideoId, setRequestedVideoId] = useState<string | null>(null);
  const [availableVideoTipIds, setAvailableVideoTipIds] = useState<string[]>([]);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [returningTransactionId, setReturningTransactionId] = useState<string | null>(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [aboutTab, setAboutTab] = useState<AboutTabId>('historia');
  const [contactProfile, setContactProfile] = useState<
    'familia' | 'alianza' | 'profesional'
  >('familia');

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const wompiTxId = params.get('id');
      const wompiRef = params.get('wompi_ref');
      if (wompiTxId && /^[a-zA-Z0-9_-]{4,80}$/.test(wompiTxId)) {
        setReturningTransactionId(wompiTxId);
        setIsCheckoutOpen(true);
      }
      if (wompiTxId || wompiRef) {
        params.delete('id');
        params.delete('wompi_ref');
        params.delete('env');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, document.title, nextUrl);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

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
            onSelectProduct={setSelectedProduct}
            onAddToInquiry={(product) => handleAddToInquiry(product)}
          />
        </RevealSection>

        <RevealSection>
          <CatalogSection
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

      <Footer onOpenAbout={handleOpenAbout} />

      <AboutModal
        isOpen={isAboutOpen}
        initialTab={aboutTab}
        onClose={() => setIsAboutOpen(false)}
      />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={setSelectedProduct}
        onAddToInquiry={handleAddToInquiry}
      />

      <TipArticleModal
        tip={selectedTip}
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
        onOpenCheckout={() => {
          setIsInquiryOpen(false);
          setIsCheckoutOpen(true);
        }}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearAll={handleClearAll}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        items={inquiryItems}
        returningTransactionId={returningTransactionId}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderCompleted={handleClearAll}
        onClearReturningTransaction={() => setReturningTransactionId(null)}
      />
    </div>
  );
}
