import { useState } from 'react';
import { Menu, ShoppingCart, X } from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import { AboutTabId } from './AboutModal';

interface HeaderProps {
  inquiryCount: number;
  onOpenInquiry: () => void;
  onOpenAbout: (tab?: AboutTabId) => void;
}

const NAV_ITEMS: (
  | { kind: 'link'; href: string; label: string }
  | { kind: 'about'; label: string }
)[] = [
  { kind: 'link', href: '#catalogo', label: 'Catálogo' },
  { kind: 'link', href: '#kits', label: 'Kits' },
  { kind: 'link', href: '#consejos', label: 'Consejos' },
  { kind: 'about', label: 'Sobre nosotros' },
  { kind: 'link', href: '#contacto', label: 'Contacto' },
];

export function Header({
  inquiryCount,
  onOpenInquiry,
  onOpenAbout,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#FDFBF6]/95 backdrop-blur-sm border-b border-[#E6DDCE]/85">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 lg:px-8 h-[74px] flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Authentic LudoKits logo emblem + wordmark */}
        <a
          href="#inicio"
          className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B5241] rounded-md"
        >
          <img
            src={BRAND_INFO.logoSeal}
            alt="Logotipo LudoKits"
            referrerPolicy="no-referrer"
            className="h-12 sm:h-13 w-auto object-contain shrink-0"
          />
          <span className="font-editorial text-2xl sm:text-[26px] font-semibold tracking-tight text-[#2D312C]">
            LudoKits
          </span>
        </a>

        {/* Zone 2: 5 concise single-line text navigation items (store prioritized) */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-[#2D312C]/80"
        >
          {NAV_ITEMS.map((item) =>
            item.kind === 'about' ? (
              <button
                key={item.label}
                type="button"
                onClick={() => onOpenAbout('historia')}
                className="hover:text-[#2D312C] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#CFE0CC] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B5241] rounded-sm cursor-pointer"
              >
                {item.label}
              </button>
            ) : (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#2D312C] transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#CFE0CC] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B5241] rounded-sm"
              >
                {item.label}
              </a>
            )
          )}
        </nav>

        {/* Zone 3: 1 primary action (plus mobile menu button on small viewports) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenInquiry}
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] transition-colors duration-150 rounded-xl whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5241] cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Mi coche de compras</span>
            {inquiryCount > 0 && (
              <span className="tabular-nums font-semibold text-[#FAF9F6]">
                ({inquiryCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Menú móvil"
          className="md:hidden border-t border-[#D9C7B4]/60 bg-[#FAF9F6] px-4 py-4"
        >
          <ul className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.label}>
                {item.kind === 'about' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAbout('historia');
                    }}
                    className="w-full text-left block px-3 py-3 text-base font-medium text-[#33352F] hover:bg-[#F4F0E8] rounded-lg transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                ) : (
                  <a
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-3 text-base font-medium text-[#33352F] hover:bg-[#F4F0E8] rounded-lg transition-colors"
                  >
                    {item.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
