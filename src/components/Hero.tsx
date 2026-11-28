import { ArrowRight } from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import heroChildWoodenToys from '../assets/images/hero_child_wooden_toys_1795558903368.jpg';
import heroCreativeLearning from '../assets/images/hero_creative_learning_1795558902712.jpg';
import heroSensoryDiscovery from '../assets/images/hero_sensory_discovery_1795558902682.jpg';
import { AboutTabId } from './AboutModal';
import { ProductImage } from './ProductImage';

interface HeroProps {
  onOpenAbout: (tab?: AboutTabId) => void;
}

interface PillarItem {
  index: string;
  title: string;
  description: string;
  surfaceClass: string;
  accentColor: string;
  iconType: 'sensory' | 'play' | 'quality' | 'growth';
}

const PILLARS: PillarItem[] = [
  {
    index: '01.',
    title: 'Estimulación integral',
    description:
      'Actividades pensadas para acompañar cada etapa del desarrollo infantil con respeto y asombro.',
    surfaceClass: 'bg-[#FFFDF5] border-[#F2DC88]/80',
    accentColor: '#C5921E',
    iconType: 'sensory',
  },
  {
    index: '02.',
    title: 'Aprender jugando',
    description:
      'Experiencias cercanas y significativas que despiertan la curiosidad natural en casa o el aula.',
    surfaceClass: 'bg-[#FFF9F5] border-[#F2BCA0]/80',
    accentColor: '#C16F4B',
    iconType: 'play',
  },
  {
    index: '03.',
    title: 'Calidad y calidez',
    description:
      'Materiales nobles en madera, tela y texturas seleccionadas con criterio pedagógico.',
    surfaceClass: 'bg-[#F7FBFE] border-[#B2D3EB]/85',
    accentColor: '#3E7398',
    iconType: 'quality',
  },
  {
    index: '04.',
    title: 'Acompañamiento real',
    description:
      'Orientación confiable para familias, docentes y terapeutas comprometidos con la infancia.',
    surfaceClass: 'bg-[#F7FBF6] border-[#B6CEB2]/85',
    accentColor: '#3B5241',
    iconType: 'growth',
  },
];

function PillarMotif({
  type,
  color,
}: {
  type: PillarItem['iconType'];
  color: string;
}) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    className: 'w-5 h-5 shrink-0',
  };

  switch (type) {
    case 'sensory':
      return (
        <svg {...props}>
          <path d="M12 3.5l1.6 3.7 3.9.4-2.9 2.6.8 3.9L12 12.1l-3.4 2 .8-3.9-2.9-2.6 3.9-.4L12 3.5z" />
          <path d="M6 19.5c2-1.8 4-2.5 6-2.5s4 .7 6 2.5" />
        </svg>
      );
    case 'play':
      return (
        <svg {...props}>
          <rect x="4.5" y="12.5" width="6.5" height="6.5" rx="1.5" />
          <rect x="13" y="12.5" width="6.5" height="6.5" rx="1.5" />
          <rect x="8.8" y="5" width="6.5" height="6.5" rx="1.5" />
        </svg>
      );
    case 'quality':
      return (
        <svg {...props}>
          <path d="M4.5 16.5a7.5 7.5 0 0 1 15 0" />
          <path d="M7.5 16.5a4.5 4.5 0 0 1 9 0" />
          <path d="M10.5 16.5a1.5 1.5 0 0 1 3 0" />
        </svg>
      );
    case 'growth':
      return (
        <svg {...props}>
          <path d="M12 19.5V9.5" />
          <path d="M12 11c0-3 2.2-5 5-5 0 2.8-2 5-5 5z" />
          <path d="M12 13.5c0-2.4-1.8-4.2-4.2-4.2 0 2.3 1.6 4.2 4.2 4.2z" />
        </svg>
      );
  }
}

export function Hero({ onOpenAbout }: HeroProps) {
  return (
    <section
      id="inicio"
      className="relative overflow-hidden bg-[#FDFBF6] border-b border-[#E6DDCE]"
    >
      {/* Subtle, airy pastel organic shapes in the background (warm cream + butter, sky, peach, rose, sage) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Top-left warm butter yellow organic wash */}
        <svg
          viewBox="0 0 520 420"
          className="absolute -top-28 -left-24 w-[440px] sm:w-[540px] text-[#FCECA8]/50"
          fill="currentColor"
        >
          <path d="M392.4,66.2C448.1,109.7,491.3,174.5,484.8,236.2C478.3,297.8,422.1,356.3,353.5,382.7C284.9,409.1,203.8,403.5,134.9,368.1C66.1,332.7,9.5,267.5,5.1,197.8C0.8,128.1,48.6,53.9,117.6,23.2C186.6,-7.5,276.8,5.3,392.4,66.2Z" />
        </svg>

        {/* Top-right soft sky blue organic wash */}
        <svg
          viewBox="0 0 540 460"
          className="absolute -top-20 -right-24 w-[460px] sm:w-[580px] text-[#D3E7F5]/55"
          fill="currentColor"
        >
          <path d="M446.5,86.7C499.4,138.9,520.9,224.2,494.6,294.7C468.2,365.2,394.1,420.9,313.8,434.2C233.5,447.6,147.2,418.7,88.6,363.2C30,307.6,-0.7,225.4,19.4,155.3C39.6,85.2,110.5,27.3,190.4,11.8C270.4,-3.8,359.3,23.2,446.5,86.7Z" />
        </svg>

        {/* Mid-bottom gentle peach & rose organic wash */}
        <svg
          viewBox="0 0 500 320"
          className="hidden lg:block absolute bottom-8 left-[36%] w-[420px] text-[#FAD4BC]/35"
          fill="currentColor"
        >
          <path d="M368.2,45.8C432.6,78.1,478.1,148.2,464.3,209.6C450.5,271,377.4,323.7,295.4,317.8C213.3,311.9,122.4,247.3,68.6,177.2C14.8,107.1,-1.8,31.6,41.7,6.7C85.2,-18.2,188.9,7.5,263.4,17.2C337.9,26.9,303.8,13.5,368.2,45.8Z" />
        </svg>

        {/* Subtle soft rose accent top-center */}
        <div className="hidden md:block absolute top-16 left-[44%] w-52 h-52 rounded-full bg-[#F8D8DD]/35 blur-2xl" />
      </div>

      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-14 lg:pt-12 lg:pb-20">
        {/* Split Hero: Brand Identity & Story Left + Joyful Childhood Photography Collage Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Prominent LudoKits Emblem + Warm Editorial Story */}
          <div className="lg:col-span-6 flex flex-col justify-center animate-enter">
            {/* Prominent Brand Logo Frame with Subtle Pastel Rainbow Arch */}
            <div className="mb-6 inline-flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-[#FFFDF8] border border-[#E6DDCE] rounded-3xl p-4 sm:pr-7 shadow-xs self-start relative">
              <div className="relative bg-gradient-to-br from-[#FFF8DC] via-[#FDFBF6] to-[#EBF4FA] border border-[#EAE0CF] rounded-2xl px-4 py-3 flex items-center justify-center shrink-0">
                <img
                  src={BRAND_INFO.logoSeal}
                  alt="Emblema oficial LudoKits: Estimulación, Desarrollo y Aprendizaje"
                  referrerPolicy="no-referrer"
                  className="h-20 sm:h-24 w-auto object-contain"
                />
              </div>

              <div className="space-y-1">
                <p className="font-editorial text-xl sm:text-2xl font-semibold text-[#2D312C] leading-snug">
                  LudoKits
                </p>
                <p className="text-xs sm:text-sm text-[#3B5241] font-medium">
                  Estimulación · Desarrollo · Aprendizaje
                </p>
                <p className="text-xs text-[#2D312C]/70">
                  Pedagogía Infantil · Por {BRAND_INFO.founder}
                </p>
              </div>
            </div>

            <h1
              className="font-editorial text-[#2D312C] font-semibold tracking-tight leading-[1.08] max-w-xl"
              style={{
                fontSize: 'clamp(2.35rem, 4.2vw, 3.6rem)',
                textWrap: 'balance',
              }}
            >
              Jugar es la primera forma de aprender.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[#2D312C]/85 leading-relaxed max-w-xl">
              <strong className="font-semibold text-[#2D312C]">
                Pequeños juegos, grandes descubrimientos.
              </strong>{' '}
              En LudoKits encontrarás materiales didácticos y experiencias de juego que acompañan a los niños en sus primeros aprendizajes, despertando su curiosidad, creatividad y ganas de explorar.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#kits"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] transition-colors duration-150 rounded-xl whitespace-nowrap shrink-0 min-h-[46px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5241]"
              >
                <span>Explorar nuestros kits</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => onOpenAbout('historia')}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm sm:text-base font-semibold text-[#2D312C] bg-[#FFF4C8] hover:bg-[#FCECA8] border border-[#EBD27B] transition-colors duration-150 rounded-xl whitespace-nowrap shrink-0 min-h-[46px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5241] cursor-pointer"
              >
                <span>Conoce LudoKits</span>
              </button>
            </div>
          </div>

          {/* Right Column: Joyful Childhood Discovery Photo Collage + Delicate Playful Accents */}
          <div className="lg:col-span-6 relative animate-enter-delay-1">
            {/* Subtle pastel rainbow arch accent (upper-right background) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 180 100"
              fill="none"
              className="hidden sm:block pointer-events-none absolute -top-7 right-6 w-36 h-20 z-0 animate-float-slow"
            >
              <path
                d="M16 90 A74 74 0 0 1 164 90"
                stroke="#FAD4BC"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M28 90 A62 62 0 0 1 152 90"
                stroke="#FCECA8"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M40 90 A50 50 0 0 1 140 90"
                stroke="#D3E7F5"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M52 90 A38 38 0 0 1 128 90"
                stroke="#CFE0CC"
                strokeWidth="7"
                strokeLinecap="round"
              />
            </svg>

            {/* Delicate floating stars (butter yellow & soft rose) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              className="pointer-events-none absolute -top-4 left-6 w-7 h-7 z-20 animate-float-gentle"
              fill="#F7DF83"
              stroke="#C5921E"
              strokeWidth="1.2"
            >
              <path d="M16 3l3.1 7.6 8.2.7-6.2 5.4 1.9 8-7-4.3-7 4.3 1.9-8-6.2-5.4 8.2-.7L16 3z" />
            </svg>

            <svg
              aria-hidden="true"
              viewBox="0 0 28 28"
              className="pointer-events-none absolute -bottom-3 right-10 w-6 h-6 z-20 animate-float-slow"
              fill="#F8D8DD"
              stroke="#C77B88"
              strokeWidth="1.2"
            >
              <path d="M14 2.5L16.4 11.6 25.5 14 16.4 16.4 14 25.5 11.6 16.4 2.5 14 11.6 11.6 14 2.5z" />
            </svg>

            {/* Organic Photo Mosaic (zero product SKU labels or store badges) */}
            <div className="relative z-10 grid grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
              {/* Left Stack (7 cols): 2 warm horizontal discovery scenes */}
              <div className="col-span-7 flex flex-col gap-3.5 sm:gap-4">
                <div className="p-1.5 bg-[#FFFDF7] border border-[#F2DC88]/90 rounded-tl-[44px] rounded-tr-[20px] rounded-br-[40px] rounded-bl-[20px] shadow-xs">
                  <div className="aspect-[4/3] overflow-hidden rounded-tl-[38px] rounded-tr-[14px] rounded-br-[34px] rounded-bl-[14px] bg-[#FCECA8]/35">
                    <ProductImage
                      src={heroChildWoodenToys}
                      alt="Niño sonriendo mientras apila aros de madera en tonos pastel suaves"
                      title="Juego libre en madera"
                      fit="cover"
                      className="w-full h-full"
                    />
                  </div>
                </div>

                <div className="p-1.5 bg-[#F8FCFF] border border-[#B2D3EB]/90 rounded-tl-[20px] rounded-tr-[40px] rounded-br-[20px] rounded-bl-[40px] shadow-xs">
                  <div className="aspect-[4/3] overflow-hidden rounded-tl-[14px] rounded-tr-[34px] rounded-br-[14px] rounded-bl-[34px] bg-[#D3E7F5]/35">
                    <ProductImage
                      src={heroSensoryDiscovery}
                      alt="Dos niños compartiendo y explorando encajables y materiales de madera en una mesa"
                      title="Exploración compartida"
                      fit="cover"
                      className="w-full h-full"
                    />
                  </div>
                </div>
              </div>

              {/* Right Tall Arch Portrait (5 cols) */}
              <div className="col-span-5 flex flex-col justify-between gap-3.5 sm:gap-4">
                <div className="flex-1 p-1.5 bg-[#FFF7F9] border border-[#F2C3CC]/90 rounded-t-full rounded-b-[28px] shadow-xs flex flex-col">
                  <div className="flex-1 min-h-[240px] sm:min-h-[300px] overflow-hidden rounded-t-full rounded-b-[22px] bg-[#F8D8DD]/35">
                    <ProductImage
                      src={heroCreativeLearning}
                      alt="Niña aprendiendo conteo con cuentas de madera pastel y tarjetas ilustradas"
                      title="Aprendizaje cotidiano"
                      fit="cover"
                      className="w-full h-full"
                    />
                  </div>
                </div>

                {/* Delicate organic botanical/playful accent card at bottom-right */}
                <div className="bg-[#F4FAF3] border border-[#B6CEB2]/85 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-xs">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 28 28"
                    fill="none"
                    className="w-7 h-7 shrink-0"
                  >
                    <circle cx="14" cy="14" r="12" fill="#CFE0CC" fillOpacity="0.65" />
                    <path
                      d="M14 19.5V10.5M14 12c0-2.2 1.7-3.8 3.8-3.8 0 2.1-1.5 3.8-3.8 3.8zM14 14.2c0-1.9-1.4-3.2-3.2-3.2 0 1.8 1.2 3.2 3.2 3.2z"
                      stroke="#3B5241"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <p className="text-xs font-medium text-[#2D312C] leading-snug">
                    Juego respetuoso pensado para hogar, aula y terapia
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Warm Pastel Pedagogical Pillars */}
        <div className="mt-12 lg:mt-16 pt-10 border-t border-[#E6DDCE] animate-enter-delay-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
            {PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                className={`border rounded-2xl p-5 transition-transform duration-150 hover:-translate-y-0.5 ${pillar.surfaceClass}`}
              >
                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <span
                    className="text-xs font-semibold tabular-nums"
                    style={{ color: pillar.accentColor }}
                  >
                    {pillar.index}
                  </span>
                  <PillarMotif type={pillar.iconType} color={pillar.accentColor} />
                </div>
                <h2 className="font-editorial text-lg font-semibold text-[#2D312C]">
                  {pillar.title}
                </h2>
                <p className="mt-1.5 text-sm text-[#2D312C]/80 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
