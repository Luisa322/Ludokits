import { ArrowRight, Building2, MessageCircle } from 'lucide-react';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp';

interface AlliancesSectionProps {
  onRequestAlliance: () => void;
}

const AUDIENCE_SEGMENTS = [
  'IPS',
  'Centros terapéuticos',
  'Jardines infantiles',
  'Colegios',
  'Profesionales independientes',
];

const ALLIANCE_OFFERINGS = [
  {
    index: '01.',
    title: 'Catálogo institucional',
    description:
      'Acceso a nuestro portafolio completo de materiales didácticos, kits y recursos de apoyo clasificados por etapa y habilidad.',
  },
  {
    index: '02.',
    title: 'Adaptación o diseño a medida',
    description:
      'Posibilidad de adaptar o diseñar kits y materiales según orientaciones profesionales, objetivos terapéuticos o proyectos de aula.',
  },
  {
    index: '03.',
    title: 'Propuestas comerciales flexibles',
    description:
      'Esquemas de trabajo por compra institucional directa o propuestas comerciales por comisión.',
  },
  {
    index: '04.',
    title: 'Exhibición en vitrinas institucionales',
    description:
      'Muestra presencial de materiales seleccionados para acercar soluciones prácticas y confiables a las familias en tu sede.',
  },
  {
    index: '05.',
    title: 'Atención personalizada',
    description:
      'Acompañamiento directo para elegir recursos pertinentes y resolver requerimientos puntuales de cada equipo.',
  },
];

export function AlliancesSection({ onRequestAlliance }: AlliancesSectionProps) {
  const allianceWhatsAppUrl = buildGeneralWhatsAppUrl(
    'Hola LudoKits, quiero conocer más sobre las alianzas institucionales y propuestas de colaboración.'
  );

  return (
    <section id="alianzas" className="py-14 lg:py-20 bg-[#FAF9F6] border-b border-[#D9C7B4]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Narrative */}
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wide text-[#4A5A46] mb-2">
              Alianzas institucionales
            </p>
            <h2
              className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#33352F]"
              style={{ textWrap: 'balance' }}
            >
              Creemos en el poder de trabajar juntos
            </h2>

            <p className="mt-4 text-base text-[#33352F]/85 leading-relaxed">
              En LudoKits desarrollamos propuestas de colaboración para acercar materiales didácticos a las familias y complementar procesos pedagógicos y terapéuticos desde el juego consciente.
            </p>

            {/* Target Institutions */}
            <div className="mt-6 pt-5 border-t border-[#D9C7B4]/70">
              <p className="text-xs font-semibold text-[#33352F] mb-2.5 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#4A5A46]" aria-hidden="true" />
                <span>Dirigido a:</span>
              </p>
              <p className="text-sm text-[#33352F]/85 leading-relaxed">
                {AUDIENCE_SEGMENTS.join(' · ')}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onRequestAlliance}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FAF9F6] bg-[#33352F] hover:bg-[#4A5A46] transition-colors rounded-lg whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                <span>Quiero una alianza con LudoKits</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <a
                href={allianceWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#33352F] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] transition-colors rounded-lg whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <MessageCircle className="w-4 h-4 text-[#4A5A46]" aria-hidden="true" />
                <span>Escribir por WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Right Offerings Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {ALLIANCE_OFFERINGS.map((item, idx) => (
              <div
                key={item.index}
                className={`bg-[#F4F0E8] border border-[#D9C7B4]/80 rounded-xl p-6 ${
                  idx === ALLIANCE_OFFERINGS.length - 1 ? 'sm:col-span-2' : ''
                }`}
              >
                <span className="block text-xs font-semibold text-[#4A5A46] tabular-nums mb-1.5">
                  {item.index}
                </span>
                <h3 className="font-editorial text-lg font-semibold text-[#33352F]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#33352F]/80 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
