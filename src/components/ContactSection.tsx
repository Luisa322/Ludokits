import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Instagram, MessageCircle, Send } from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp';

interface ContactSectionProps {
  defaultInquiryType?: 'familia' | 'alianza' | 'profesional';
}

export function ContactSection({
  defaultInquiryType = 'familia',
}: ContactSectionProps) {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [profile, setProfile] = useState<'familia' | 'alianza' | 'profesional'>(
    defaultInquiryType
  );
  const [message, setMessage] = useState('');
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setProfile(defaultInquiryType);
  }, [defaultInquiryType]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !city.trim() || !message.trim()) {
      setErrorMessage('Por favor completa tu nombre, ciudad y mensaje para preparar la consulta.');
      return;
    }
    setErrorMessage(null);

    const profileLabel =
      profile === 'alianza'
        ? 'Institución / Jardín / Colegio / IPS'
        : profile === 'profesional'
          ? 'Terapeuta / Docente independiente'
          : 'Familia / Compra personal';

    const composed = [
      `Hola LudoKits, soy ${name.trim()} (${city.trim()}).`,
      `Perfil: ${profileLabel}`,
      `Consulta: ${message.trim()}`,
    ].join('\n');

    const waUrl = buildGeneralWhatsAppUrl(composed);
    setSubmittedUrl(waUrl);
  };

  return (
    <section id="contacto" className="py-14 lg:py-20 bg-[#FAF9F6]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Direct Channels */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#4A5A46] mb-2">
                Contacto directo
              </p>
              <h2
                className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#33352F]"
                style={{ textWrap: 'balance' }}
              >
                Conversemos sobre lo que necesitas
              </h2>
              <p className="mt-3 text-base text-[#33352F]/80 leading-relaxed">
                Resolvemos dudas sobre edades recomendadas, disponibilidad de materiales, envíos en Colombia y propuestas institucionales.
              </p>
            </div>

            <div className="space-y-3">
              <a
                href={buildGeneralWhatsAppUrl(
                  'Hola LudoKits, me gustaría recibir asesoría sobre sus materiales didácticos.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="p-4 bg-[#F4F0E8] hover:bg-[#E6DDCE]/70 border border-[#D9C7B4] rounded-xl flex items-center justify-between gap-4 transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <MessageCircle className="w-5 h-5 text-[#4A5A46] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-[#33352F]/70">WhatsApp Colombia</p>
                    <p className="text-base font-semibold text-[#33352F] tabular-nums">
                      {BRAND_INFO.whatsappInternational}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#4A5A46]">
                  Escribir →
                </span>
              </a>

              <a
                href={BRAND_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-4 bg-[#F4F0E8] hover:bg-[#E6DDCE]/70 border border-[#D9C7B4] rounded-xl flex items-center justify-between gap-4 transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <Instagram className="w-5 h-5 text-[#4A5A46] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-[#33352F]/70">Instagram</p>
                    <p className="text-base font-semibold text-[#33352F]">
                      {BRAND_INFO.instagramHandle}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#4A5A46]">
                  Seguir →
                </span>
              </a>

              <a
                href={BRAND_INFO.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-4 bg-[#F4F0E8] hover:bg-[#E6DDCE]/70 border border-[#D9C7B4] rounded-xl flex items-center justify-between gap-4 transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <svg
                    className="w-5 h-5 text-[#4A5A46] shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                  </svg>
                  <div>
                    <p className="text-xs text-[#33352F]/70">TikTok</p>
                    <p className="text-base font-semibold text-[#33352F]">
                      {BRAND_INFO.tiktokHandle}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#4A5A46]">
                  Ver videos →
                </span>
              </a>
            </div>
          </div>

          {/* Consultation Form */}
          <div className="lg:col-span-7 bg-[#F4F0E8] border border-[#D9C7B4] rounded-2xl p-6 sm:p-8">
            <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#33352F]">
              Formulario de consulta
            </h3>
            <p className="mt-1 text-sm text-[#33352F]/75">
              Cuéntanos qué estás buscando y prepara tu mensaje directo para nuestro WhatsApp.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-[#33352F] mb-1.5"
                  >
                    Nombre completo
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Carolina Gómez"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#33352F] placeholder:text-[#33352F]/45 focus:outline-none focus:border-[#4A5A46] min-h-[44px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-city"
                    className="block text-xs font-semibold text-[#33352F] mb-1.5"
                  >
                    Ciudad de destino
                  </label>
                  <input
                    id="contact-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ej. Bogotá, Medellín, Cali..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#33352F] placeholder:text-[#33352F]/45 focus:outline-none focus:border-[#4A5A46] min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-profile"
                  className="block text-xs font-semibold text-[#33352F] mb-1.5"
                >
                  Tipo de consulta
                </label>
                <select
                  id="contact-profile"
                  value={profile}
                  onChange={(e) =>
                    setProfile(
                      e.target.value as 'familia' | 'alianza' | 'profesional'
                    )
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#33352F] focus:outline-none focus:border-[#4A5A46] min-h-[44px]"
                >
                  <option value="familia">
                    Familia / Asesoría de compra y edades
                  </option>
                  <option value="profesional">
                    Terapeuta / Fonoaudiólogo / Docente independiente
                  </option>
                  <option value="alianza">
                    Alianza institucional (IPS, centro terapéutico, jardín o colegio)
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-[#33352F] mb-1.5"
                >
                  Mensaje o códigos de interés
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Cuéntanos la edad del niño, los códigos de producto que te interesan o la propuesta de alianza para tu institución..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#33352F] placeholder:text-[#33352F]/45 focus:outline-none focus:border-[#4A5A46]"
                />
              </div>

              {errorMessage && (
                <p role="alert" className="text-xs font-medium text-[#7F2E2E]">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#FAF9F6] bg-[#33352F] hover:bg-[#4A5A46] transition-colors rounded-lg min-h-[44px] cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Preparar consulta para WhatsApp</span>
              </button>

              {submittedUrl && (
                <div className="mt-4 p-4 bg-[#FAF9F6] border border-[#4A5A46]/50 rounded-xl space-y-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-5 h-5 text-[#4A5A46] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-sm text-[#33352F]">
                      Tu mensaje está listo. Haz clic en el botón para abrir la conversación directa en WhatsApp con LudoKits.
                    </p>
                  </div>
                  <a
                    href={submittedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FAF9F6] bg-[#4A5A46] hover:bg-[#33352F] transition-colors rounded-lg min-h-[42px]"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Abrir WhatsApp (+57 322 289 6693)</span>
                  </a>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
