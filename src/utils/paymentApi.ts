import { InquiryItem } from '../types/catalog';
import { formatCOP, WHATSAPP_NUMBER } from './whatsapp';

export type ShippingZoneId = 'bogota' | 'principales' | 'otras' | 'recoger';
export type PaymentChannel = 'wompi' | 'nequi_daviplata' | 'transferencia';
export type DocumentType = 'CC' | 'CE' | 'NIT' | 'TI' | 'PP';

export interface ShippingZoneOption {
  id: ShippingZoneId;
  label: string;
  description: string;
  costCop: number;
}

export interface PaymentGatewayConfig {
  wompiConfigured: boolean;
  wompiEnvironment: 'sandbox' | 'production';
  shippingZones: ShippingZoneOption[];
  directPayment: {
    whatsappDisplay: string;
    founderFullName: string;
    methods: string[];
  };
}

export interface CheckoutCustomerPayload {
  fullName: string;
  email: string;
  phone: string;
  documentType: DocumentType;
  documentNumber: string;
  cityZone: ShippingZoneId;
  cityName: string;
  address: string;
}

export interface CreatedOrderSummary {
  reference: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
  paymentChannel: PaymentChannel;
  subtotalCop: number;
  shippingCop: number;
  totalCop: number;
  amountInCents: number;
  shippingZoneId: ShippingZoneId;
  shippingZoneLabel: string;
  cityName: string;
  createdAt: number;
  items: {
    productId: string;
    code: string;
    name: string;
    quantity: number;
    unitPriceCop: number;
    lineTotalCop: number;
    selectedPriceVariantLabel?: string;
    selectedVariant?: string;
  }[];
}

export interface CreatePaymentSessionResponse {
  order: CreatedOrderSummary;
  wompiCheckout?: {
    configured: boolean;
    environment: 'sandbox' | 'production';
    checkoutUrl?: string;
    reference?: string;
    amountInCents?: number;
    currency?: string;
    redirectUrl?: string;
    message?: string;
  };
  directTransfer?: {
    reference: string;
    totalCop: number;
    accountNumber: string;
    holderName: string;
  };
}

export interface WompiTransactionStatusResponse {
  id: string;
  reference: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
  statusMessage: string | null;
  amountInCents: number;
  currency: string;
  paymentMethodType: string | null;
  orderTotalCop: number;
}

export async function fetchPaymentConfig(): Promise<PaymentGatewayConfig> {
  const res = await fetch('/api/payments/config');
  if (!res.ok) {
    throw new Error('No fue posible cargar la configuración de pagos.');
  }
  return (await res.json()) as PaymentGatewayConfig;
}

export async function createPaymentSession(
  items: InquiryItem[],
  customer: CheckoutCustomerPayload,
  paymentChannel: PaymentChannel
): Promise<CreatePaymentSessionResponse> {
  const payloadItems = items.map((item) => ({
    productId: item.product.id,
    quantity: item.quantity,
    selectedPriceVariantLabel: item.selectedPriceVariant?.label,
    selectedVariant: item.selectedVariant,
  }));

  const res = await fetch('/api/payments/create-session', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: payloadItems,
      customer,
      paymentChannel,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as CreatePaymentSessionResponse & {
    error?: string;
  };

  if (!res.ok) {
    throw new Error(data.error ?? 'No fue posible iniciar la orden de pago.');
  }

  return data;
}

export async function verifyWompiTransaction(
  transactionId: string
): Promise<WompiTransactionStatusResponse> {
  const params = new URLSearchParams({ id: transactionId });
  const res = await fetch(`/api/payments/wompi-status?${params.toString()}`);
  const data = (await res.json().catch(() => ({}))) as WompiTransactionStatusResponse & {
    error?: string;
  };

  if (!res.ok) {
    throw new Error(data.error ?? 'No se pudo verificar el estado de la transacción.');
  }
  return data;
}

export function isSafeCheckoutHref(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'checkout.wompi.co';
  } catch {
    return false;
  }
}

export function buildOrderWhatsAppConfirmationUrl(
  order: CreatedOrderSummary,
  customer: CheckoutCustomerPayload,
  channelLabel: string
): string {
  const lines = [
    `Hola LudoKits, acabo de registrar mi pedido ${order.reference}:`,
    '',
    ...order.items.map((item) => {
      const opts = [item.selectedPriceVariantLabel, item.selectedVariant]
        .filter(Boolean)
        .join(' · ');
      const optText = opts ? ` (${opts})` : '';
      return `• ${item.quantity}x ${item.name}${optText} — ${item.code} (${formatCOP(item.lineTotalCop)})`;
    }),
    '',
    `Subtotal: ${formatCOP(order.subtotalCop)}`,
    `Envío (${order.shippingZoneLabel}): ${order.shippingCop === 0 ? 'Acordado ($0)' : formatCOP(order.shippingCop)}`,
    `Total pedido: ${formatCOP(order.totalCop)}`,
    `Medio de pago elegido: ${channelLabel}`,
    '',
    'Datos de entrega:',
    `• Nombre: ${customer.fullName}`,
    `• Documento: ${customer.documentType} ${customer.documentNumber}`,
    `• Ciudad: ${customer.cityName}`,
    ...(customer.address ? [`• Dirección: ${customer.address}`] : []),
    `• Teléfono: ${customer.phone}`,
    '',
    'Adjunto mi comprobante para confirmar el despacho. ¡Gracias!',
  ];

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}
