import { Lock } from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import { AboutTabId } from './AboutModal';

interface FooterProps {
  onOpenAbout: (tab?: AboutTabId) => void;
  onOpenCmsAccess?: () => void;
  isAdminAuthenticated?: boolean;
}

export function Footer({
  onOpenAbout,
  onOpenCmsAccess,
  isAdminAuthenticated = false,
}: FooterProps) {
  return (
    <footer className="bg-[#33352F] text-[#FAF9F6]/90 py-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#FAF9F6]/15">
          <div className="md:col-span-5">
            <div className="inline-flex items-center gap-3.5">
              <div className="bg-[#FAF9F6] rounded-xl p-2 shrink-0">
                <img
                  src={BRAND_INFO.logoSeal}
                  alt="Logotipo LudoKits"
                  referrerPolicy="no-referrer"
                  className="h-12 w-auto object-contain"
                />
              </div>
              <div>
                <p className="font-editorial text-2xl font-semibold text-[#FAF9F6]">
                  {BRAND_INFO.name}
                </p>
                <p className="text-sm text-[#FAF9F6]/80">
                  {BRAND_INFO.slogan}
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs text-[#FAF9F6]/65 leading-relaxed max-w-sm">
              Material didáctico y kits educativos seleccionados y diseñados con intención pedagógica en Colombia.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2 text-sm">
            <p className="text-xs font-semibold text-[#A8B5A0] mb-2">
              Navegación
            </p>
            <ul className="space-y-1.5">
              <li>
                <a href="#catalogo" className="hover:text-[#FAF9F6] text-[#FAF9F6]/75 transition-colors">
                  Catálogo de productos
                </a>
              </li>
              <li>
                <a href="#kits" className="hover:text-[#FAF9F6] text-[#FAF9F6]/75 transition-colors">
                  Kits educativos
                </a>
              </li>
              <li>
                <a href="#consejos" className="hover:text-[#FAF9F6] text-[#FAF9F6]/75 transition-colors">
                  Videos y consejos pedagógicos
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAbout('historia')}
                  className="hover:text-[#FAF9F6] text-[#FAF9F6]/75 transition-colors cursor-pointer text-left"
                >
                  Sobre nosotros
                </button>
              </li>
              <li>
                <a href="#alianzas" className="hover:text-[#FAF9F6] text-[#FAF9F6]/75 transition-colors">
                  Alianzas institucionales
                </a>
              </li>
              <li>
                <a href="#preguntas-frecuentes" className="hover:text-[#FAF9F6] text-[#FAF9F6]/75 transition-colors">
                  Preguntas frecuentes y pagos
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2 text-sm">
            <p className="text-xs font-semibold text-[#A8B5A0] mb-2">
              Canales oficiales
            </p>
            <ul className="space-y-1.5 text-[#FAF9F6]/75">
              <li>WhatsApp: {BRAND_INFO.whatsappInternational}</li>
              <li>Instagram: {BRAND_INFO.instagramHandle}</li>
              <li>TikTok: {BRAND_INFO.tiktokHandle}</li>
            </ul>
            {onOpenCmsAccess && (
              <div className="pt-3">
                <button
                  type="button"
                  onClick={onOpenCmsAccess}
                  className="inline-flex items-center gap-1.5 text-xs text-[#FAF9F6]/70 hover:text-[#FAF9F6] transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {isAdminAuthenticated
                      ? 'Ir al CMS activo'
                      : 'Acceso administradora CMS'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FAF9F6]/65">
          <p>
            Los materiales de LudoKits acompañan el juego y el desarrollo infantil; no sustituyen una valoración ni intervención profesional.
          </p>
          <p className="shrink-0">
            © 2026 LudoKits · Colombia
          </p>
        </div>
      </div>
    </footer>
  );
}

