import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, HeartHandshake, MessageCircle, Sparkles, X } from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp';
import { ProductImage } from './ProductImage';

export type AboutTabId = 'historia' | 'fundadora' | 'criterio';

interface AboutModalProps {
  isOpen: boolean;
  initialTab?: AboutTabId;
  onClose: () => void;
}

const ABOUT_TABS: { id: AboutTabId; label: string }[] = [
  { id: 'historia', label: 'Nuestra historia' },
  { id: 'fundadora', label: 'Luisa Nieto' },
  { id: 'criterio', label: 'Criterio pedagógico' },
];

export function AboutModal({
  isOpen,
  initialTab = 'historia',
  onClose,
}: AboutModalProps) {
  const [activeTab, setActiveTab] = useState<AboutTabId>(initialTab);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, initialTab, onClose]);

  if (!isOpen) return null;

  const whatsappUrl = buildGeneralWhatsAppUrl(
    'Hola LudoKits, acabo de conocer su historia y me gustaría recibir orientación para elegir materiales según la edad.'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#33352F]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FDFBF6] border border-[#E6DDCE] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-10 bg-[#FDFBF6]/95 backdrop-blur-xs px-6 py-4 border-b border-[#E6DDCE] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_INFO.logoSeal}
              alt="Logotipo LudoKits"
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#3B5241]">
                Sobre nosotros · LudoKits
              </p>
              <h2
                id="about-modal-title"
                className="font-editorial text-lg sm:text-xl font-semibold text-[#2D312C] truncate"
              >
                Aprender también es jugar
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pestaña sobre nosotros"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] text-[#2D312C] hover:bg-[#F4F0E8] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Internal Tabs */}
        <div className="px-6 pt-5 border-b border-[#E6DDCE]/80 bg-[#F4F0E8]/45">
          <div
            role="tablist"
            aria-label="Secciones sobre LudoKits"
            className="flex flex-wrap items-center gap-2 pb-4"
          >
            {ABOUT_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                    isSelected
                      ? 'bg-[#3B5241] text-[#FDFBF6] border-[#3B5241]'
                      : 'bg-[#FDFBF6] text-[#2D312C] border-[#D9C7B4] hover:bg-[#FCECA8]/45'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Tab Panel Content */}
        <div className="p-6 sm:p-8">
          {activeTab === 'historia' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-5 grid grid-cols-2 gap-3.5 items-stretch">
                <div className="bg-[#F4F0E8] border border-[#D9C7B4]/75 rounded-2xl overflow-hidden min-h-[220px]">
                  <ProductImage
                    src="/assets/products/lk27_arroz_colores.jpg"
                    alt="Niña explorando materiales sensoriales LudoKits"
                    title="Exploración sensorial"
                    fit="cover"
                    className="w-full h-full"
                  />
                </div>
                <div className="flex flex-col gap-3.5">
                  <div className="flex-1 bg-[#FFFDF5] border border-[#F2DC88]/80 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                    <img
                      src={BRAND_INFO.logoSeal}
                      alt="Emblema oficial de LudoKits"
                      referrerPolicy="no-referrer"
                      className="w-full max-w-[140px] h-auto object-contain"
                    />
                    <span className="mt-2 text-[11px] font-medium text-[#3B5241]">
                      Estimulación · Desarrollo · Aprendizaje
                    </span>
                  </div>
                  <div className="flex-1 bg-[#F4F0E8] border border-[#D9C7B4]/75 rounded-2xl overflow-hidden min-h-[120px]">
                    <ProductImage
                      src="/assets/products/lk10_tarjetas_contraste_3.jpg"
                      alt="Bebé observando tarjetas de alto contraste"
                      title="Estimulación temprana"
                      fit="cover"
                      className="w-full h-full"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center space-y-4">
                <h3 className="font-editorial text-2xl font-semibold text-[#2D312C]">
                  Un emprendimiento educativo colombiano nacido del juego real
                </h3>
                <p className="text-sm sm:text-base text-[#2D312C]/85 leading-relaxed">
                  LudoKits nace de la convicción de que el juego es una herramienta fundamental para acompañar el crecimiento de los niños. Más allá de entretener, cada experiencia lúdica bien pensada invita a explorar, preguntar, sentir y construir habilidades reales para la vida cotidiana.
                </p>
                <p className="text-sm sm:text-base text-[#2D312C]/85 leading-relaxed">
                  Seleccionamos y diseñamos materiales con intención pedagógica clara, pensando tanto en las familias que desean disfrutar tiempo significativo en casa como en docentes, terapeutas ocupacionales, fonoaudiólogos e instituciones educativas.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'fundadora' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-5 bg-[#FFFDF5] border border-[#F2DC88]/80 rounded-2xl p-6 text-center space-y-3">
                <img
                  src={BRAND_INFO.logoSeal}
                  alt="Emblema LudoKits"
                  referrerPolicy="no-referrer"
                  className="w-44 mx-auto h-auto object-contain"
                />
                <div className="pt-3 border-t border-[#E6DDCE]">
                  <p className="font-editorial text-xl font-semibold text-[#2D312C]">
                    {BRAND_INFO.founderFullName}
                  </p>
                  <p className="text-xs sm:text-sm text-[#3B5241] font-medium mt-1">
                    {BRAND_INFO.founderTitle}
                  </p>
                </div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <h3 className="font-editorial text-2xl font-semibold text-[#2D312C]">
                  Más de 10 años acompañando la primera infancia
                </h3>
                <p className="text-sm sm:text-base text-[#2D312C]/85 leading-relaxed">
                  Detrás de LudoKits está{' '}
                  <strong className="font-semibold text-[#2D312C]">
                    {BRAND_INFO.founder}
                  </strong>
                  , licenciada en Pedagogía Infantil con más de diez años de experiencia acompañando procesos de desarrollo, juego y aprendizaje en la infancia.
                </p>
                <p className="text-sm sm:text-base text-[#2D312C]/85 leading-relaxed">
                  Su propósito es acercar a cada hogar, jardín y consultorio recursos prácticos, seguros y amorosos, junto con ideas claras de uso para que madres, padres y cuidadores se sientan acompañados sin complicarse.
                </p>

                <div className="pt-3 grid grid-cols-2 gap-4">
                  <div className="p-4 bg-[#F7FBF6] border border-[#B6CEB2]/80 rounded-xl">
                    <p className="font-editorial text-lg font-semibold text-[#2D312C]">
                      +10 años
                    </p>
                    <p className="text-xs text-[#2D312C]/75 mt-0.5">
                      Trayectoria en pedagogía infantil
                    </p>
                  </div>
                  <div className="p-4 bg-[#F7FBFE] border border-[#B2D3EB]/80 rounded-xl">
                    <p className="font-editorial text-lg font-semibold text-[#2D312C]">
                      Atención cercana
                    </p>
                    <p className="text-xs text-[#2D312C]/75 mt-0.5">
                      Asesoría directa según etapa e interés
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'criterio' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-[#2D312C]">
                  Cómo elegimos y diseñamos cada experiencia LudoKits
                </h3>
                <p className="mt-2 text-sm sm:text-base text-[#2D312C]/80 leading-relaxed max-w-2xl">
                  Cada material del catálogo responde a una intención educativa concreta y está pensado para respetar el ritmo de cada niño.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 bg-[#FFFDF5] border border-[#F2DC88]/80 rounded-xl space-y-2">
                  <BookOpen className="w-5 h-5 text-[#C5921E]" aria-hidden="true" />
                  <h4 className="font-editorial text-lg font-semibold text-[#2D312C]">
                    Intención pedagógica
                  </h4>
                  <p className="text-sm text-[#2D312C]/80 leading-relaxed">
                    Organizamos el catálogo por etapas y habilidades (sensorial, motricidad fina, lógica, construcción, lenguaje y apoyo específico).
                  </p>
                </div>

                <div className="p-5 bg-[#FFF9F5] border border-[#F2BCA0]/80 rounded-xl space-y-2">
                  <Sparkles className="w-5 h-5 text-[#C16F4B]" aria-hidden="true" />
                  <h4 className="font-editorial text-lg font-semibold text-[#2D312C]">
                    Materiales amables
                  </h4>
                  <p className="text-sm text-[#2D312C]/80 leading-relaxed">
                    Priorizamos madera, texturas sensoriales, fichas durables y propuestas manipulativas que invitan a observar y crear sin pantallas.
                  </p>
                </div>

                <div className="p-5 bg-[#F7FBF6] border border-[#B6CEB2]/80 rounded-xl space-y-2">
                  <HeartHandshake className="w-5 h-5 text-[#3B5241]" aria-hidden="true" />
                  <h4 className="font-editorial text-lg font-semibold text-[#2D312C]">
                    Acompañamiento ético
                  </h4>
                  <p className="text-sm text-[#2D312C]/80 leading-relaxed">
                    Nuestros recursos acompañan el juego y el desarrollo infantil; no sustituyen una valoración ni una intervención profesional.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions inside Modal */}
          <div className="mt-8 pt-5 border-t border-[#E6DDCE] flex flex-wrap items-center justify-between gap-4">
            <a
              href="#catalogo"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors min-h-[44px]"
            >
              <span>Ir a la tienda y catálogo</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors min-h-[44px]"
            >
              <MessageCircle className="w-4 h-4 text-[#3B5241]" aria-hidden="true" />
              <span>Escribir por WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
