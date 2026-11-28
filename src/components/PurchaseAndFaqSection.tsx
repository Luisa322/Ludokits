import { useState } from 'react';
import { ChevronDown, CreditCard, MessageCircle, Truck } from 'lucide-react';
import { BRAND_INFO, FAQS } from '../data/catalog';

export function PurchaseAndFaqSection() {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQS[0].id);

  return (
    <section id="preguntas-frecuentes" className="py-14 lg:py-20 bg-[#E6DDCE]/45 border-b border-[#D9C7B4]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Commercial Information Column */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#4A5A46] mb-2">
                Información comercial
              </p>
              <h2
                className="font-editorial text-2xl sm:text-3xl font-semibold text-[#33352F]"
                style={{ textWrap: 'balance' }}
              >
                Condiciones de compra y envíos
              </h2>
            </div>

            <div className="bg-[#FAF9F6] border border-[#D9C7B4] rounded-2xl p-6 space-y-5">
              <div className="flex items-start gap-3.5">
                <MessageCircle className="w-5 h-5 text-[#4A5A46] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-editorial text-base font-semibold text-[#33352F]">
                    ¿Cómo realizo la compra?
                  </h3>
                  <p className="mt-1 text-sm text-[#33352F]/80 leading-relaxed">
                    Agrega tus materiales a «Mi coche de compras» y haz clic en «Ir a pagar» para pagar en línea con Wompi, Nequi, Daviplata o transferencia, o escríbenos por WhatsApp al{' '}
                    <span className="font-semibold text-[#33352F] tabular-nums">
                      {BRAND_INFO.whatsappDisplay}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#D9C7B4]/60 flex items-start gap-3.5">
                <CreditCard className="w-5 h-5 text-[#4A5A46] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-editorial text-base font-semibold text-[#33352F]">
                    Métodos de pago
                  </h3>
                  <ul className="mt-1.5 space-y-1 text-sm text-[#33352F]/80">
                    {BRAND_INFO.paymentMethods.map((method) => (
                      <li key={method}>• {method}</li>
                    ))}
                  </ul>
                  <p className="mt-2.5 text-xs text-[#33352F]/75">
                    Llave Nequi o Daviplata: <span className="font-semibold tabular-nums">{BRAND_INFO.whatsappDisplay}</span> · Titular de la cuenta:{' '}
                    <span className="font-semibold">{BRAND_INFO.founderFullName}</span>.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#D9C7B4]/60 flex items-start gap-3.5">
                <Truck className="w-5 h-5 text-[#4A5A46] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-editorial text-base font-semibold text-[#33352F]">
                    Costo de envío
                  </h3>
                  <p className="mt-1 text-sm text-[#33352F]/80 leading-relaxed">
                    Todos los valores del catálogo están expresados en pesos colombianos. {BRAND_INFO.shippingPolicy} Te confirmamos la tarifa y el tiempo estimado al momento de gestionar tu pedido por WhatsApp.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* FAQ Accordion Column */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wide text-[#4A5A46] mb-2">
              Preguntas frecuentes
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#33352F] mb-6">
              Resolvemos tus inquietudes
            </h2>

            <div className="space-y-3">
              {FAQS.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="bg-[#FAF9F6] border border-[#D9C7B4] rounded-xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F4F0E8]/70 transition-colors cursor-pointer min-h-[52px]"
                    >
                      <span className="font-editorial text-base sm:text-lg font-medium text-[#33352F]">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#4A5A46] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 pt-1 text-sm text-[#33352F]/85 leading-relaxed border-t border-[#D9C7B4]/40">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
