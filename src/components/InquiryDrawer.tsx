import { useEffect } from 'react';
import { CreditCard, MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import { InquiryItem } from '../types/catalog';
import { buildInquiryListWhatsAppUrl, formatCOP } from '../utils/whatsapp';
import { ProductImage } from './ProductImage';

interface InquiryDrawerProps {
  isOpen: boolean;
  items: InquiryItem[];
  onClose: () => void;
  onOpenCheckout: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearAll: () => void;
}

export function InquiryDrawer({
  isOpen,
  items,
  onClose,
  onOpenCheckout,
  onUpdateQuantity,
  onRemoveItem,
  onClearAll,
}: InquiryDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => {
    const unitPrice = item.selectedPriceVariant
      ? item.selectedPriceVariant.price
      : item.product.price;
    return sum + unitPrice * item.quantity;
  }, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#33352F]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FAF9F6] border-l border-[#D9C7B4] w-full max-w-md h-full flex flex-col justify-between shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#D9C7B4]/70 flex items-center justify-between gap-4">
          <div>
            <h2
              id="inquiry-drawer-title"
              className="font-editorial text-xl font-semibold text-[#33352F]"
            >
              Mi coche de compras
            </h2>
            <p className="text-xs text-[#33352F]/70 mt-0.5">
              Paga en línea o coordina tu pedido por WhatsApp
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar lista de consulta"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Itemized List */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-14 text-center space-y-3">
              <p className="font-editorial text-lg font-semibold text-[#33352F]">
                Tu lista está vacía
              </p>
              <p className="text-sm text-[#33352F]/75 leading-relaxed max-w-xs mx-auto">
                Agrega los materiales didácticos o kits que te interesen para enviar una consulta unificada con todos los códigos por WhatsApp.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const unitPrice = item.selectedPriceVariant
                ? item.selectedPriceVariant.price
                : item.product.price;
              const optionSummary = [
                item.selectedPriceVariant?.label,
                item.selectedVariant,
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <div
                  key={item.key}
                  className="p-3.5 bg-[#F4F0E8] border border-[#D9C7B4]/70 rounded-xl flex gap-3.5"
                >
                  <div className="w-20 h-20 bg-[#FAF9F6] rounded-lg border border-[#D9C7B4]/60 p-1 shrink-0">
                    <ProductImage
                      src={item.product.image}
                      alt={item.product.imageAlt}
                      fit="contain"
                      className="w-full h-full"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#4A5A46] font-medium">
                          Código {item.product.code}
                        </p>
                        <h3 className="font-editorial text-base font-semibold text-[#33352F] leading-snug">
                          {item.product.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.key)}
                        aria-label={`Quitar ${item.product.name}`}
                        className="p-1.5 text-[#33352F]/60 hover:text-[#33352F] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {optionSummary && (
                      <p className="text-xs text-[#33352F]/75 mt-0.5">
                        {optionSummary}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#D9C7B4] bg-[#FAF9F6] rounded-lg">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.key, -1)}
                          aria-label={`Disminuir cantidad de ${item.product.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#33352F] hover:bg-[#E6DDCE]/60 rounded-l-lg cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold tabular-nums text-[#33352F]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.key, 1)}
                          aria-label={`Aumentar cantidad de ${item.product.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#33352F] hover:bg-[#E6DDCE]/60 rounded-r-lg cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span
                        translate="no"
                        className="notranslate text-sm font-semibold text-[#33352F] tabular-nums"
                      >
                        {formatCOP(unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-[#D9C7B4]/70 bg-[#F4F0E8] space-y-4">
          {items.length > 0 && (
            <>
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-[#33352F]/80">
                  Subtotal de referencia
                </span>
                <span
                  translate="no"
                  className="notranslate text-xl font-semibold text-[#33352F] tabular-nums"
                >
                  {formatCOP(subtotal)}
                </span>
              </div>
              <p className="text-xs text-[#33352F]/70 leading-relaxed">
                El costo de envío se calcula según tu ciudad al ir a pagar. Aceptamos Wompi (tarjetas, PSE, Nequi, Bancolombia), transferencia y Daviplata ({`Luisa Fernanda Nieto Mendoza`}).
              </p>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onOpenCheckout}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] transition-colors rounded-lg min-h-[46px] cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" aria-hidden="true" />
                  <span>Ir a pagar</span>
                </button>

                <a
                  href={buildInquiryListWhatsAppUrl(items)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#2D312C] bg-[#FAF9F6] hover:bg-[#E6DDCE] border border-[#D9C7B4] transition-colors rounded-lg min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4 text-[#3B5241]" aria-hidden="true" />
                  <span>Consultar por WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={onClearAll}
                  className="w-full py-2 text-xs font-medium text-[#33352F]/70 hover:text-[#33352F] cursor-pointer"
                >
                  Vaciar coche
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
