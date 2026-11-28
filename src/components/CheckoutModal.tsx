import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Lock,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import { BRAND_INFO } from '../data/catalog';
import { InquiryItem } from '../types/catalog';
import {
  buildOrderWhatsAppConfirmationUrl,
  CheckoutCustomerPayload,
  CreatePaymentSessionResponse,
  createPaymentSession,
  DocumentType,
  fetchPaymentConfig,
  isSafeCheckoutHref,
  PaymentChannel,
  PaymentGatewayConfig,
  ShippingZoneId,
  ShippingZoneOption,
  verifyWompiTransaction,
  WompiTransactionStatusResponse,
} from '../utils/paymentApi';
import { formatCOP } from '../utils/whatsapp';
import { ProductImage } from './ProductImage';

interface CheckoutModalProps {
  isOpen: boolean;
  items: InquiryItem[];
  returningTransactionId?: string | null;
  onClose: () => void;
  onOrderCompleted: () => void;
  onClearReturningTransaction?: () => void;
}

const DEFAULT_SHIPPING_ZONES: ShippingZoneOption[] = [
  {
    id: 'bogota',
    label: 'Bogotá D.C.',
    description: 'Entrega urbana estimada de 1 a 2 días hábiles',
    costCop: 10000,
  },
  {
    id: 'principales',
    label: 'Ciudades principales',
    description: 'Medellín, Cali, Barranquilla, Bucaramanga, Cartagena y Eje Cafetero (2 a 4 días hábiles)',
    costCop: 15000,
  },
  {
    id: 'otras',
    label: 'Otras ciudades y municipios de Colombia',
    description: 'Envío nacional por transportadora (3 a 6 días hábiles)',
    costCop: 18000,
  },
  {
    id: 'recoger',
    label: 'Acordar entrega / recogida directa',
    description: 'Coordinación previa por WhatsApp sin costo adicional de envío',
    costCop: 0,
  },
];

export function CheckoutModal({
  isOpen,
  items,
  returningTransactionId,
  onClose,
  onOrderCompleted,
  onClearReturningTransaction,
}: CheckoutModalProps) {
  const [config, setConfig] = useState<PaymentGatewayConfig | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [documentType, setDocumentType] = useState<DocumentType>('CC');
  const [documentNumber, setDocumentNumber] = useState('');
  const [cityZone, setCityZone] = useState<ShippingZoneId>('bogota');
  const [cityName, setCityName] = useState('Bogotá');
  const [address, setAddress] = useState('');
  const [paymentChannel, setPaymentChannel] = useState<PaymentChannel>('wompi');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionResult, setSessionResult] =
    useState<CreatePaymentSessionResponse | null>(null);

  const [txVerification, setTxVerification] =
    useState<WompiTransactionStatusResponse | null>(null);
  const [isVerifyingTx, setIsVerifyingTx] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetchPaymentConfig()
      .then((data) => {
        if (!cancelled) setConfig(data);
      })
      .catch(() => {
        // Fallback to default shipping zones if config fetch fails
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !returningTransactionId) return;
    let cancelled = false;
    setIsVerifyingTx(true);
    setErrorMessage(null);

    verifyWompiTransaction(returningTransactionId)
      .then((tx) => {
        if (cancelled) return;
        setTxVerification(tx);
        if (tx.status === 'APPROVED') {
          onOrderCompleted();
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'No se pudo validar el estado del pago.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsVerifyingTx(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, returningTransactionId, onOrderCompleted]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const shippingZones = config?.shippingZones ?? DEFAULT_SHIPPING_ZONES;
  const activeZone =
    shippingZones.find((z) => z.id === cityZone) ?? shippingZones[0];

  const subtotalCop = useMemo(
    () =>
      items.reduce((sum, item) => {
        const unitPrice = item.selectedPriceVariant
          ? item.selectedPriceVariant.price
          : item.product.price;
        return sum + unitPrice * item.quantity;
      }, 0),
    [items]
  );

  const shippingCop = activeZone.costCop;
  const totalCop = subtotalCop + shippingCop;

  if (!isOpen) return null;

  const customerPayload: CheckoutCustomerPayload = {
    fullName: fullName.trim(),
    email: email.trim(),
    phone: phone.trim(),
    documentType,
    documentNumber: documentNumber.trim(),
    cityZone,
    cityName: cityName.trim(),
    address: address.trim(),
  };

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === label ? null : prev));
      }, 2200);
    } catch {
      // Clipboard blocked in restricted browsers
    }
  };

  const handleSubmit = async (
    e: FormEvent,
    overrideChannel?: PaymentChannel
  ) => {
    e.preventDefault();
    setErrorMessage(null);
    const chosenChannel = overrideChannel ?? paymentChannel;

    if (items.length === 0) {
      setErrorMessage('Tu coche de compras está vacío.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createPaymentSession(
        items,
        customerPayload,
        chosenChannel
      );
      setSessionResult(result);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar la orden de pago.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSwitchDirectPayment = async (channel: 'nequi_daviplata' | 'transferencia') => {
    setPaymentChannel(channel);
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const result = await createPaymentSession(items, customerPayload, channel);
      setSessionResult(result);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el medio de pago.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    if (txVerification) {
      setTxVerification(null);
      onClearReturningTransaction?.();
    }
    onClose();
  };

  const safeWompiUrl = isSafeCheckoutHref(sessionResult?.wompiCheckout?.checkoutUrl)
    ? sessionResult?.wompiCheckout?.checkoutUrl
    : undefined;

  const channelLabel =
    sessionResult?.order.paymentChannel === 'nequi_daviplata'
      ? 'Nequi / Daviplata'
      : sessionResult?.order.paymentChannel === 'transferencia'
        ? 'Transferencia bancaria'
        : 'Pasarela en línea Wompi';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#33352F]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseModal();
      }}
    >
      <div className="bg-[#FDFBF6] border border-[#D9C7B4] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-[#FDFBF6]/95 backdrop-blur-xs px-5 sm:px-7 py-4 border-b border-[#D9C7B4]/75 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#CFE0CC]/60 border border-[#B6CEB2] flex items-center justify-center text-[#3B5241] shrink-0">
              <Lock className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="checkout-modal-title"
                className="font-editorial text-xl sm:text-2xl font-semibold text-[#2D312C]"
              >
                Pasarela de pago LudoKits
              </h2>
              <p className="text-xs text-[#33352F]/75">
                Cálculo verificado en pesos colombianos (COP) · Pagos seguros en Colombia
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Cerrar pasarela de pago"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* RETURN VERIFICATION STATE (after Wompi redirect) */}
        {(isVerifyingTx || txVerification) && (
          <div className="p-6 sm:p-8 space-y-6">
            {isVerifyingTx ? (
              <div className="py-10 text-center space-y-3">
                <Clock className="w-10 h-10 mx-auto text-[#3B5241] animate-pulse" />
                <h3 className="font-editorial text-xl font-semibold text-[#2D312C]">
                  Verificando el estado de tu pago...
                </h3>
                <p className="text-sm text-[#33352F]/75">
                  Confirmando la transacción directamente con la pasarela Wompi.
                </p>
              </div>
            ) : txVerification ? (
              <div className="max-w-lg mx-auto bg-[#FAF7EE] border border-[#D9C7B4] rounded-2xl p-6 space-y-5 text-center">
                {txVerification.status === 'APPROVED' ? (
                  <CheckCircle2 className="w-12 h-12 mx-auto text-[#3B5241]" />
                ) : txVerification.status === 'PENDING' ? (
                  <Clock className="w-12 h-12 mx-auto text-[#8E670E]" />
                ) : (
                  <XCircle className="w-12 h-12 mx-auto text-[#9E4758]" />
                )}

                <div className="space-y-1.5">
                  <h3 className="font-editorial text-2xl font-semibold text-[#2D312C]">
                    {txVerification.status === 'APPROVED'
                      ? '¡Pago aprobado con éxito!'
                      : txVerification.status === 'PENDING'
                        ? 'Pago en validación'
                        : 'Pago no completado'}
                  </h3>
                  <p className="text-sm text-[#33352F]/80">
                    Referencia: <strong className="text-[#2D312C]">{txVerification.reference}</strong>
                  </p>
                  {txVerification.orderTotalCop > 0 && (
                    <p
                      translate="no"
                      className="notranslate text-lg font-semibold text-[#3B5241] tabular-nums"
                    >
                      {formatCOP(txVerification.orderTotalCop)} COP
                    </p>
                  )}
                  {txVerification.statusMessage && (
                    <p className="text-xs text-[#33352F]/75">
                      {txVerification.statusMessage}
                    </p>
                  )}
                </div>

                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-5 py-2.5 text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors min-h-[44px] cursor-pointer"
                  >
                    Volver a la tienda
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* CHECKOUT FORM OR CREATED ORDER STEP */}
        {!isVerifyingTx && !txVerification && (
          <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* LEFT / TOP: Order Summary */}
            <div className="lg:col-span-5 lg:order-2 bg-[#FAF7EE] border border-[#D9C7B4]/90 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-lg font-semibold text-[#2D312C]">
                  Resumen de tu compra
                </h3>
                <span className="text-xs font-medium text-[#33352F]/75 tabular-nums">
                  {items.reduce((acc, i) => acc + i.quantity, 0)} unidades
                </span>
              </div>

              <div className="divide-y divide-[#D9C7B4]/55 max-h-64 overflow-y-auto pr-1">
                {items.map((item) => {
                  const unitPrice = item.selectedPriceVariant
                    ? item.selectedPriceVariant.price
                    : item.product.price;
                  return (
                    <div key={item.key} className="py-3 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-[#FDFBF6] border border-[#D9C7B4]/65 p-1 shrink-0">
                        <ProductImage
                          src={item.product.image}
                          alt={item.product.imageAlt}
                          fit="contain"
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#2D312C] truncate">
                          {item.quantity}x {item.product.name}
                        </p>
                        <p className="text-[11px] text-[#33352F]/70 truncate">
                          {item.product.code}
                          {item.selectedPriceVariant
                            ? ` · ${item.selectedPriceVariant.label}`
                            : ''}
                          {item.selectedVariant
                            ? ` · ${item.selectedVariant}`
                            : ''}
                        </p>
                      </div>
                      <span
                        translate="no"
                        className="notranslate text-xs font-semibold text-[#2D312C] tabular-nums shrink-0"
                      >
                        {formatCOP(unitPrice * item.quantity)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#D9C7B4]/75 space-y-2 text-sm">
                <div className="flex items-center justify-between text-[#33352F]/80">
                  <span>Subtotal productos</span>
                  <span translate="no" className="notranslate font-medium tabular-nums">
                    {formatCOP(sessionResult ? sessionResult.order.subtotalCop : subtotalCop)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#33352F]/80">
                  <span>Envío ({activeZone.label})</span>
                  <span translate="no" className="notranslate font-medium tabular-nums">
                    {(sessionResult ? sessionResult.order.shippingCop : shippingCop) === 0
                      ? 'Sin costo ($0)'
                      : formatCOP(sessionResult ? sessionResult.order.shippingCop : shippingCop)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#D9C7B4]/70 flex items-baseline justify-between">
                  <span className="font-semibold text-[#2D312C]">Total a pagar</span>
                  <span
                    translate="no"
                    className="notranslate text-xl font-semibold text-[#3B5241] tabular-nums"
                  >
                    {formatCOP(sessionResult ? sessionResult.order.totalCop : totalCop)}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-start gap-2 text-[11px] text-[#33352F]/75 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#3B5241] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  El total y la referencia de orden se calculan y validan en el servidor antes de procesar el pago.
                </span>
              </div>
            </div>

            {/* RIGHT / MAIN: Form OR Payment Execution */}
            <div className="lg:col-span-7 lg:order-1">
              {!sessionResult ? (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-4">
                    <h3 className="font-editorial text-lg font-semibold text-[#2D312C]">
                      1. Datos del comprador y envío
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="checkout-fullname"
                          className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                        >
                          Nombre completo *
                        </label>
                        <input
                          id="checkout-fullname"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ej: Laura Martínez"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-email"
                          className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                        >
                          Correo electrónico *
                        </label>
                        <input
                          id="checkout-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="tu@correo.com"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-phone"
                          className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                        >
                          Celular / WhatsApp *
                        </label>
                        <input
                          id="checkout-phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Ej: 310 555 1234"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label
                            htmlFor="checkout-doctype"
                            className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                          >
                            Tipo *
                          </label>
                          <select
                            id="checkout-doctype"
                            value={documentType}
                            onChange={(e) =>
                              setDocumentType(e.target.value as DocumentType)
                            }
                            className="w-full px-2.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                          >
                            <option value="CC">C.C.</option>
                            <option value="CE">C.E.</option>
                            <option value="NIT">NIT</option>
                            <option value="TI">T.I.</option>
                            <option value="PP">Pas.</option>
                          </select>
                        </div>

                        <div className="col-span-2">
                          <label
                            htmlFor="checkout-docnumber"
                            className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                          >
                            Número de documento *
                          </label>
                          <input
                            id="checkout-docnumber"
                            type="text"
                            required
                            value={documentNumber}
                            onChange={(e) => setDocumentNumber(e.target.value)}
                            placeholder="Ej: 1020304050"
                            className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-zone"
                          className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                        >
                          Zona de envío *
                        </label>
                        <select
                          id="checkout-zone"
                          value={cityZone}
                          onChange={(e) => {
                            const nextZone = e.target.value as ShippingZoneId;
                            setCityZone(nextZone);
                            if (nextZone === 'bogota') setCityName('Bogotá');
                            else if (cityName === 'Bogotá') setCityName('');
                          }}
                          className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                        >
                          {shippingZones.map((zone) => (
                            <option key={zone.id} value={zone.id}>
                              {zone.label} ({zone.costCop === 0 ? '$0' : formatCOP(zone.costCop)})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-city"
                          className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                        >
                          Ciudad o municipio *
                        </label>
                        <input
                          id="checkout-city"
                          type="text"
                          required
                          value={cityName}
                          onChange={(e) => setCityName(e.target.value)}
                          placeholder="Ej: Medellín"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                        />
                      </div>
                    </div>

                    {cityZone !== 'recoger' && (
                      <div>
                        <label
                          htmlFor="checkout-address"
                          className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                        >
                          Dirección de entrega (barrio, apartamento u observaciones) *
                        </label>
                        <input
                          id="checkout-address"
                          type="text"
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Ej: Calle 85 # 14-20, Apto 302"
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                        />
                      </div>
                    )}
                  </div>

                  {/* Payment Method Selector */}
                  <div className="pt-4 border-t border-[#D9C7B4]/70 space-y-3">
                    <h3 className="font-editorial text-lg font-semibold text-[#2D312C]">
                      2. Elige tu medio de pago
                    </h3>

                    <div className="space-y-2.5">
                      <label
                        className={`flex items-start gap-3.5 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          paymentChannel === 'wompi'
                            ? 'bg-[#F1F8F0] border-[#3B5241]'
                            : 'bg-[#FAF9F6] border-[#D9C7B4] hover:border-[#3B5241]/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentChannel"
                          value="wompi"
                          checked={paymentChannel === 'wompi'}
                          onChange={() => setPaymentChannel('wompi')}
                          className="mt-1 accent-[#3B5241]"
                        />
                        <CreditCard
                          className="w-5 h-5 text-[#3B5241] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#2D312C]">
                            Pasarela en línea Wompi Colombia
                          </p>
                          <p className="text-xs text-[#33352F]/75 mt-0.5">
                            Tarjetas débito/crédito (Visa, Mastercard, Amex), PSE, Nequi y Botón Bancolombia.
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex items-start gap-3.5 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          paymentChannel === 'nequi_daviplata'
                            ? 'bg-[#F1F8F0] border-[#3B5241]'
                            : 'bg-[#FAF9F6] border-[#D9C7B4] hover:border-[#3B5241]/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentChannel"
                          value="nequi_daviplata"
                          checked={paymentChannel === 'nequi_daviplata'}
                          onChange={() => setPaymentChannel('nequi_daviplata')}
                          className="mt-1 accent-[#3B5241]"
                        />
                        <Smartphone
                          className="w-5 h-5 text-[#3B5241] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#2D312C]">
                            Nequi o Daviplata directo
                          </p>
                          <p className="text-xs text-[#33352F]/75 mt-0.5">
                            Pago inmediato a la llave {BRAND_INFO.whatsappDisplay} ({BRAND_INFO.founderFullName}) con referencia de pedido.
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex items-start gap-3.5 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          paymentChannel === 'transferencia'
                            ? 'bg-[#F1F8F0] border-[#3B5241]'
                            : 'bg-[#FAF9F6] border-[#D9C7B4] hover:border-[#3B5241]/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentChannel"
                          value="transferencia"
                          checked={paymentChannel === 'transferencia'}
                          onChange={() => setPaymentChannel('transferencia')}
                          className="mt-1 accent-[#3B5241]"
                        />
                        <Building2
                          className="w-5 h-5 text-[#3B5241] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#2D312C]">
                            Transferencia bancaria
                          </p>
                          <p className="text-xs text-[#33352F]/75 mt-0.5">
                            Genera tu referencia de pedido y recibe los datos bancarios para transferir sin comisión.
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {errorMessage && (
                    <p
                      className="text-xs sm:text-sm font-medium text-[#9E4758]"
                      role="alert"
                    >
                      {errorMessage}
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="px-4 py-2.5 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors min-h-[44px] cursor-pointer"
                    >
                      Seguir comprando
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting || items.length === 0}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] disabled:opacity-50 rounded-xl transition-colors min-h-[46px] cursor-pointer"
                    >
                      <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {isSubmitting
                          ? 'Generando orden segura...'
                          : `Continuar al pago · ${formatCOP(totalCop)}`}
                      </span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-5">
                  <button
                    type="button"
                    onClick={() => {
                      setSessionResult(null);
                      setErrorMessage(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B5241] hover:text-[#2D312C] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Modificar datos o medio de pago</span>
                  </button>

                  <div className="p-5 bg-[#FAF7EE] border border-[#D9C7B4] rounded-2xl space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#3B5241]">
                          Orden registrada · {channelLabel}
                        </p>
                        <h3 className="font-editorial text-xl font-semibold text-[#2D312C]">
                          Referencia {sessionResult.order.reference}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(
                            'reference',
                            sessionResult.order.reference
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg cursor-pointer"
                      >
                        {copiedField === 'reference' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#3B5241]" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#3B5241]" />
                            <span>Copiar referencia</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* WOMPI ACTIVE CHECKOUT */}
                    {sessionResult.order.paymentChannel === 'wompi' &&
                      sessionResult.wompiCheckout?.configured &&
                      safeWompiUrl && (
                        <div className="space-y-4 pt-2 border-t border-[#D9C7B4]/60">
                          <p className="text-sm text-[#33352F]/85 leading-relaxed">
                            Tu orden quedó firmada criptográficamente por el monto exacto de{' '}
                            <strong translate="no" className="notranslate">
                              {formatCOP(sessionResult.order.totalCop)} COP
                            </strong>
                            . Haz clic abajo para pagar con tarjeta, PSE, Nequi o Botón Bancolombia en Wompi.
                          </p>

                          <a
                            href={safeWompiUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-xl transition-colors min-h-[48px]"
                          >
                            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Ir a pagar en Wompi de forma segura</span>
                            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                          </a>

                          <p className="text-xs text-[#33352F]/70">
                            Al finalizar tu pago en Wompi volverás automáticamente a LudoKits con la confirmación de tu transacción.
                          </p>
                        </div>
                      )}

                    {/* WOMPI KEYS PENDING */}
                    {sessionResult.order.paymentChannel === 'wompi' &&
                      !sessionResult.wompiCheckout?.configured && (
                        <div className="space-y-4 pt-2 border-t border-[#D9C7B4]/60">
                          <div className="p-4 rounded-xl bg-[#FFF9DC]/70 border border-[#EED37A] text-xs sm:text-sm text-[#2D312C] space-y-1.5">
                            <p className="font-semibold">
                              Pasarela Wompi lista para activar
                            </p>
                            <p className="text-[#33352F]/85 leading-relaxed">
                              Para activar cobros con tarjeta y PSE desde Wompi, agrega{' '}
                              <code className="font-mono text-xs">WOMPI_PUBLIC_KEY</code> y{' '}
                              <code className="font-mono text-xs">WOMPI_INTEGRITY_SECRET</code> en Configuración → Secrets.
                            </p>
                          </div>

                          <p className="text-xs sm:text-sm text-[#33352F]/80">
                            Mientras tanto, puedes completar este pedido de inmediato por Nequi, Daviplata o Transferencia:
                          </p>

                          <div className="flex flex-wrap gap-2.5">
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() =>
                                void handleSwitchDirectPayment('nequi_daviplata')
                              }
                              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors min-h-[44px] cursor-pointer"
                            >
                              <Smartphone className="w-4 h-4" aria-hidden="true" />
                              <span>Pagar por Nequi / Daviplata</span>
                            </button>

                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() =>
                                void handleSwitchDirectPayment('transferencia')
                              }
                              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg transition-colors min-h-[44px] cursor-pointer"
                            >
                              <Building2 className="w-4 h-4 text-[#3B5241]" aria-hidden="true" />
                              <span>Transferencia bancaria</span>
                            </button>
                          </div>
                        </div>
                      )}

                    {/* DIRECT NEQUI / DAVIPLATA / TRANSFER */}
                    {(sessionResult.order.paymentChannel === 'nequi_daviplata' ||
                      sessionResult.order.paymentChannel === 'transferencia') && (
                      <div className="space-y-4 pt-2 border-t border-[#D9C7B4]/60">
                        <div className="p-4 rounded-xl bg-[#FDFBF6] border border-[#D9C7B4]/80 space-y-2 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-[#33352F]/75">
                              Llave Nequi / Daviplata
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[#2D312C] tabular-nums">
                                {BRAND_INFO.whatsappDisplay}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopy(
                                    'account',
                                    BRAND_INFO.whatsappDisplay.replace(/\s+/g, '')
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#3B5241] bg-[#F4F0E8] hover:bg-[#E6DDCE] rounded-md cursor-pointer"
                              >
                                {copiedField === 'account' ? 'Copiado' : 'Copiar'}
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-[#33352F]/75">
                              Titular de la cuenta
                            </span>
                            <span className="font-semibold text-[#2D312C]">
                              {BRAND_INFO.founderFullName}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-[#33352F]/75">
                              Valor exacto a transferir
                            </span>
                            <span
                              translate="no"
                              className="notranslate font-semibold text-[#3B5241] tabular-nums"
                            >
                              {formatCOP(sessionResult.order.totalCop)} COP
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <a
                            href={buildOrderWhatsAppConfirmationUrl(
                              sessionResult.order,
                              customerPayload,
                              channelLabel
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-xl transition-colors min-h-[46px]"
                          >
                            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Enviar comprobante por WhatsApp</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => {
                              onOrderCompleted();
                              setSessionResult(null);
                              onClose();
                            }}
                            className="px-4 py-3 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-xl transition-colors min-h-[46px] cursor-pointer"
                          >
                            Ya realicé el pago
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
