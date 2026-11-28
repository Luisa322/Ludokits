import { ArrowUpRight } from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import { AboutTabId } from './AboutModal';

interface AboutSectionProps {
  onOpenAbout: (tab?: AboutTabId) => void;
}

export function AboutSection({ onOpenAbout }: AboutSectionProps) {
  return (
    <section
      id="sobre-nosotros"
      className="py-10 lg:py-12 bg-[#F4F0E8] border-b border-[#D9C7B4]/60"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FDFBF6] border border-[#E6DDCE] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <img
              src={BRAND_INFO.logoSeal}
              alt="Emblema LudoKits"
              referrerPolicy="no-referrer"
              className="h-14 sm:h-16 w-auto object-contain shrink-0"
            />
            <div>
              <p className="text-xs font-semibold text-[#3B5241] mb-1">
                Sobre nosotros · {BRAND_INFO.founder}
              </p>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#2D312C]">
                Aprender también es jugar
              </h2>
              <p className="mt-1 text-sm text-[#2D312C]/80 max-w-xl">
                Conoce la historia detrás de LudoKits, nuestra experiencia de más de 10 años en pedagogía infantil y cómo elegimos cada material.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAbout('historia')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
            >
              <span>Nuestra historia</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onOpenAbout('fundadora')}
              className="inline-flex items-center px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#FFF4C8] hover:bg-[#FCECA8] border border-[#EBD27B] rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
            >
              <span>Luisa Nieto</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenAbout('criterio')}
              className="inline-flex items-center px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
            >
              <span>Criterio pedagógico</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
