import { InquiryItem, PriceVariant, Product } from '../types/catalog';

export const WHATSAPP_NUMBER = '573222896693';

export function formatCOP(amount: number): string {
  const formattedNumber = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$${formattedNumber}`;
}

export function buildProductWhatsAppUrl(
  product: Product,
  selectedVariant?: string,
  selectedPriceVariant?: PriceVariant
): string {
  const unitPrice = selectedPriceVariant ? selectedPriceVariant.price : product.price;
  const parts = [
    `Hola LudoKits, quiero consultar disponibilidad y realizar pedido de:`,
    `• Producto: ${product.name}`,
    `• Código: ${product.code}`,
    `• Valor de referencia: ${formatCOP(unitPrice)}`,
  ];

  if (selectedPriceVariant) {
    parts.push(`• Presentación: ${selectedPriceVariant.label}`);
  }
  if (selectedVariant) {
    parts.push(`• Opción / motivo: ${selectedVariant}`);
  }

  parts.push('', 'Quedo atento(a) a la confirmación y al costo de envío según mi ciudad. ¡Gracias!');

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(parts.join('\n'))}`;
}

export function buildInquiryListWhatsAppUrl(items: InquiryItem[]): string {
  const total = items.reduce((acc, item) => {
    const unitPrice = item.selectedPriceVariant
      ? item.selectedPriceVariant.price
      : item.product.price;
    return acc + unitPrice * item.quantity;
  }, 0);

  const lines = [
    'Hola LudoKits, me gustaría consultar disponibilidad para los siguientes materiales:',
    '',
    ...items.map((item) => {
      const unitPrice = item.selectedPriceVariant
        ? item.selectedPriceVariant.price
        : item.product.price;
      const optionParts = [
        item.selectedPriceVariant?.label,
        item.selectedVariant,
      ].filter(Boolean);
      const optionText = optionParts.length > 0 ? ` (${optionParts.join(' · ')})` : '';
      return `• ${item.quantity}x ${item.product.name}${optionText} — Código: ${item.product.code} (${formatCOP(unitPrice * item.quantity)})`;
    }),
    '',
    `Subtotal de referencia: ${formatCOP(total)}`,
    'Quedo atento(a) para confirmar disponibilidad, medio de pago y costo de envío según mi ciudad.',
  ];

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildGeneralWhatsAppUrl(customMessage: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(customMessage)}`;
}
