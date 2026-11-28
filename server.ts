import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { BRAND_INFO, PRODUCTS } from './src/data/catalog.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

interface ShippingZoneConfig {
  id: 'bogota' | 'principales' | 'otras' | 'recoger';
  label: string;
  description: string;
  costCop: number;
}

const SHIPPING_ZONES: ShippingZoneConfig[] = [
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

type PaymentChannel = 'wompi' | 'nequi_daviplata' | 'transferencia';
type DocumentType = 'CC' | 'CE' | 'NIT' | 'TI' | 'PP';
type OrderStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

interface OrderLineItem {
  productId: string;
  code: string;
  name: string;
  quantity: number;
  unitPriceCop: number;
  lineTotalCop: number;
  selectedPriceVariantLabel?: string;
  selectedVariant?: string;
}

interface StoredOrder {
  reference: string;
  status: OrderStatus;
  paymentChannel: PaymentChannel;
  items: OrderLineItem[];
  subtotalCop: number;
  shippingCop: number;
  totalCop: number;
  amountInCents: number;
  shippingZoneId: ShippingZoneConfig['id'];
  shippingZoneLabel: string;
  cityName: string;
  createdAt: number;
  wompiTransactionId?: string;
}

const MAX_STORED_ORDERS = 500;
const orderStore = new Map<string, StoredOrder>();

function rememberOrder(order: StoredOrder): void {
  if (orderStore.size >= MAX_STORED_ORDERS) {
    const oldestKey = orderStore.keys().next().value;
    if (oldestKey) {
      orderStore.delete(oldestKey);
    }
  }
  orderStore.set(order.reference, order);
}

function getWompiConfig() {
  const publicKey = (process.env.WOMPI_PUBLIC_KEY ?? '').trim();
  const privateKey = (process.env.WOMPI_PRIVATE_KEY ?? '').trim();
  const integritySecret = (process.env.WOMPI_INTEGRITY_SECRET ?? '').trim();
  const eventsSecret = (process.env.WOMPI_EVENTS_SECRET ?? '').trim();

  const isSandbox =
    publicKey.startsWith('pub_test_') ||
    privateKey.startsWith('prv_test_') ||
    process.env.WOMPI_ENV === 'sandbox';

  const configured = Boolean(publicKey && integritySecret);
  const apiBaseUrl = isSandbox
    ? 'https://sandbox.wompi.co/v1'
    : 'https://production.wompi.co/v1';

  return {
    publicKey,
    privateKey,
    integritySecret,
    eventsSecret,
    isSandbox,
    configured,
    apiBaseUrl,
  };
}

function resolveAppOrigin(req: Request): string {
  const configuredAppUrl = (process.env.APP_URL ?? '').trim();
  if (configuredAppUrl && configuredAppUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(configuredAppUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fallback to request headers
    }
  }

  const forwardedProto = String(req.headers['x-forwarded-proto'] ?? '')
    .split(',')[0]
    .trim();
  const proto = forwardedProto === 'https' || forwardedProto === 'http'
    ? forwardedProto
    : req.protocol || 'http';
  const rawHost = String(req.headers['x-forwarded-host'] ?? req.headers.host ?? `localhost:${PORT}`)
    .split(',')[0]
    .trim();
  const safeHost = rawHost.replace(/[^a-zA-Z0-9.:-]/g, '');
  return `${proto}://${safeHost}`;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function safeTimingEqualHex(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (normA.length === 0 || normA.length !== normB.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(normA, 'utf8'), Buffer.from(normB, 'utf8'));
  } catch {
    return false;
  }
}

function getNestedValue(obj: unknown, dottedPath: string): string {
  const parts = dottedPath.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || typeof current !== 'object') return '';
    current = (current as Record<string, unknown>)[part];
  }
  if (current === null || current === undefined) return '';
  return String(current);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // 1. Public payment gateway configuration (never exposes secrets)
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const wompi = getWompiConfig();
    res.json({
      wompiConfigured: wompi.configured,
      wompiEnvironment: wompi.isSandbox ? 'sandbox' : 'production',
      shippingZones: SHIPPING_ZONES,
      directPayment: {
        whatsappDisplay: BRAND_INFO.whatsappDisplay,
        founderFullName: BRAND_INFO.founderFullName,
        methods: BRAND_INFO.paymentMethods,
      },
    });
  });

  // 2. Authoritative server-side order & payment session creation
  app.post('/api/payments/create-session', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      items?: unknown;
      customer?: Record<string, unknown>;
      paymentChannel?: unknown;
    };

    const paymentChannel: PaymentChannel =
      body.paymentChannel === 'nequi_daviplata' ||
      body.paymentChannel === 'transferencia' ||
      body.paymentChannel === 'wompi'
        ? body.paymentChannel
        : 'wompi';

    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
      res.status(400).json({ error: 'Agrega al menos un producto válido para iniciar el pago.' });
      return;
    }

    const lineItems: OrderLineItem[] = [];
    for (const rawItem of body.items) {
      if (!rawItem || typeof rawItem !== 'object') {
        res.status(400).json({ error: 'Formato de producto inválido.' });
        return;
      }

      const itemObj = rawItem as Record<string, unknown>;
      const productId = sanitizeText(itemObj.productId, 40);
      const quantity = Number(itemObj.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        res.status(400).json({ error: 'Cantidad de producto inválida (debe estar entre 1 y 99).' });
        return;
      }

      const catalogProduct = PRODUCTS.find((p) => p.id === productId);
      if (!catalogProduct) {
        res.status(400).json({ error: `Producto no encontrado en el catálogo (${productId}).` });
        return;
      }

      const requestedPriceLabel = sanitizeText(itemObj.selectedPriceVariantLabel, 120);
      const requestedVariant = sanitizeText(itemObj.selectedVariant, 120);

      let unitPriceCop = catalogProduct.price;
      let resolvedPriceVariantLabel: string | undefined;

      if (catalogProduct.priceVariants && catalogProduct.priceVariants.length > 0) {
        const matchedPriceVariant = requestedPriceLabel
          ? catalogProduct.priceVariants.find((pv) => pv.label === requestedPriceLabel)
          : catalogProduct.priceVariants[0];
        if (!matchedPriceVariant) {
          res.status(400).json({ error: `Presentación inválida para ${catalogProduct.name}.` });
          return;
        }
        unitPriceCop = matchedPriceVariant.price;
        resolvedPriceVariantLabel = matchedPriceVariant.label;
      }

      let resolvedVariant: string | undefined;
      if (requestedVariant && catalogProduct.variants?.includes(requestedVariant)) {
        resolvedVariant = requestedVariant;
      } else if (catalogProduct.variants && catalogProduct.variants.length > 0) {
        resolvedVariant = catalogProduct.variants[0];
      }

      lineItems.push({
        productId: catalogProduct.id,
        code: catalogProduct.code,
        name: catalogProduct.name,
        quantity,
        unitPriceCop,
        lineTotalCop: unitPriceCop * quantity,
        selectedPriceVariantLabel: resolvedPriceVariantLabel,
        selectedVariant: resolvedVariant,
      });
    }

    const customer = body.customer ?? {};
    const fullName = sanitizeText(customer.fullName, 120);
    const email = sanitizeText(customer.email, 160).toLowerCase();
    const phone = sanitizeText(customer.phone, 25);
    const rawDocType = sanitizeText(customer.documentType, 10).toUpperCase();
    const documentType: DocumentType =
      rawDocType === 'CC' ||
      rawDocType === 'CE' ||
      rawDocType === 'NIT' ||
      rawDocType === 'TI' ||
      rawDocType === 'PP'
        ? rawDocType
        : 'CC';
    const documentNumber = sanitizeText(customer.documentNumber, 30);
    const cityZoneId = sanitizeText(customer.cityZone, 30);
    const cityName = sanitizeText(customer.cityName, 80);
    const address = sanitizeText(customer.address, 200);

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Ingresa tu nombre completo.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({ error: 'Ingresa un número de celular / WhatsApp válido.' });
      return;
    }
    if (documentNumber.length < 4) {
      res.status(400).json({ error: 'Ingresa tu número de documento para el comprobante.' });
      return;
    }

    const shippingZone = SHIPPING_ZONES.find((z) => z.id === cityZoneId);
    if (!shippingZone) {
      res.status(400).json({ error: 'Selecciona una zona de envío válida.' });
      return;
    }
    if (cityName.length < 2) {
      res.status(400).json({ error: 'Ingresa tu ciudad o municipio de destino.' });
      return;
    }
    if (shippingZone.id !== 'recoger' && address.length < 5) {
      res.status(400).json({ error: 'Ingresa la dirección de entrega.' });
      return;
    }

    const subtotalCop = lineItems.reduce((sum, item) => sum + item.lineTotalCop, 0);
    const shippingCop = shippingZone.costCop;
    const totalCop = subtotalCop + shippingCop;
    const amountInCents = totalCop * 100;

    const reference = `LK-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const order: StoredOrder = {
      reference,
      status: 'PENDING',
      paymentChannel,
      items: lineItems,
      subtotalCop,
      shippingCop,
      totalCop,
      amountInCents,
      shippingZoneId: shippingZone.id,
      shippingZoneLabel: shippingZone.label,
      cityName,
      createdAt: Date.now(),
    };
    rememberOrder(order);

    const wompi = getWompiConfig();
    if (paymentChannel === 'wompi') {
      if (!wompi.configured) {
        res.json({
          order,
          wompiCheckout: {
            configured: false,
            environment: wompi.isSandbox ? 'sandbox' : 'production',
            message:
              'La pasarela Wompi aún no tiene llaves configuradas en Secrets (WOMPI_PUBLIC_KEY y WOMPI_INTEGRITY_SECRET). Puedes usar Nequi, Daviplata o Transferencia inmediata.',
          },
        });
        return;
      }

      const signatureIntegrity = crypto
        .createHash('sha256')
        .update(`${reference}${amountInCents}COP${wompi.integritySecret}`)
        .digest('hex');

      const appOrigin = resolveAppOrigin(req);
      const redirectUrl = `${appOrigin}/?wompi_ref=${encodeURIComponent(reference)}`;

      const checkoutParams = new URLSearchParams({
        'public-key': wompi.publicKey,
        currency: 'COP',
        'amount-in-cents': String(amountInCents),
        reference,
        'signature:integrity': signatureIntegrity,
        'redirect-url': redirectUrl,
        'customer-data:email': email,
        'customer-data:full-name': fullName,
        'customer-data:phone-number': phone.replace(/\D/g, ''),
        'customer-data:legal-id': documentNumber,
        'customer-data:legal-id-type': documentType,
      });

      res.json({
        order,
        wompiCheckout: {
          configured: true,
          environment: wompi.isSandbox ? 'sandbox' : 'production',
          checkoutUrl: `https://checkout.wompi.co/p/?${checkoutParams.toString()}`,
          reference,
          amountInCents,
          currency: 'COP',
          redirectUrl,
        },
      });
      return;
    }

    res.json({
      order,
      directTransfer: {
        reference,
        totalCop,
        accountNumber: BRAND_INFO.whatsappDisplay,
        holderName: BRAND_INFO.founderFullName,
      },
    });
  });

  // 3. Verify Wompi transaction status by transaction ID (?id= from Wompi redirect)
  app.get('/api/payments/wompi-status', async (req: Request, res: Response) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!/^[a-zA-Z0-9_-]{4,80}$/.test(rawId)) {
      res.status(400).json({ error: 'ID de transacción inválido.' });
      return;
    }

    const wompi = getWompiConfig();
    if (!wompi.configured) {
      res.status(503).json({
        error: 'Pasarela Wompi no configurada en el servidor.',
      });
      return;
    }

    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (wompi.privateKey) {
        headers.Authorization = `Bearer ${wompi.privateKey}`;
      }

      const apiRes = await fetch(
        `${wompi.apiBaseUrl}/transactions/${encodeURIComponent(rawId)}`,
        { headers }
      );
      if (!apiRes.ok) {
        res.status(apiRes.status === 404 ? 404 : 502).json({
          error: 'No se pudo consultar la transacción en Wompi.',
        });
        return;
      }

      const payload = (await apiRes.json()) as {
        data?: {
          id?: string;
          reference?: string;
          status?: OrderStatus;
          status_message?: string;
          amount_in_cents?: number;
          currency?: string;
          payment_method_type?: string;
        };
      };

      const tx = payload.data;
      if (!tx || !tx.reference) {
        res.status(502).json({ error: 'Respuesta incompleta desde Wompi.' });
        return;
      }

      const stored = orderStore.get(tx.reference);
      if (stored) {
        if (
          typeof tx.amount_in_cents === 'number' &&
          tx.amount_in_cents !== stored.amountInCents
        ) {
          stored.status = 'ERROR';
          res.status(400).json({
            error: 'El monto reportado no coincide con el total del pedido.',
          });
          return;
        }
        stored.status = tx.status ?? 'PENDING';
        stored.wompiTransactionId = tx.id;
      }

      res.json({
        id: tx.id,
        reference: tx.reference,
        status: tx.status ?? 'PENDING',
        statusMessage: tx.status_message ?? null,
        amountInCents: tx.amount_in_cents ?? stored?.amountInCents ?? 0,
        currency: tx.currency ?? 'COP',
        paymentMethodType: tx.payment_method_type ?? null,
        orderTotalCop: stored?.totalCop ?? Math.round((tx.amount_in_cents ?? 0) / 100),
      });
    } catch {
      res.status(502).json({ error: 'Error conectando con la API de Wompi.' });
    }
  });

  // 4. Wompi Webhook receiver (verifies cryptographic event checksum when WOMPI_EVENTS_SECRET is set)
  app.post('/api/payments/wompi-webhook', (req: Request, res: Response) => {
    const wompi = getWompiConfig();
    const event = (req.body ?? {}) as {
      event?: string;
      data?: { transaction?: { id?: string; reference?: string; status?: OrderStatus; amount_in_cents?: number } };
      signature?: { checksum?: string; properties?: string[] };
      timestamp?: number;
    };

    if (!wompi.eventsSecret) {
      res.status(503).json({ error: 'WOMPI_EVENTS_SECRET no configurado.' });
      return;
    }

    const checksum = event.signature?.checksum;
    const properties = event.signature?.properties;
    const timestamp = event.timestamp;

    if (!checksum || !Array.isArray(properties) || typeof timestamp !== 'number') {
      res.status(400).json({ error: 'Firma de evento incompleta.' });
      return;
    }

    const concatenatedValues = properties
      .map((prop) => getNestedValue(event.data, prop))
      .join('');
    const computedChecksum = crypto
      .createHash('sha256')
      .update(`${concatenatedValues}${timestamp}${wompi.eventsSecret}`)
      .digest('hex');

    if (!safeTimingEqualHex(computedChecksum, checksum)) {
      res.status(401).json({ error: 'Firma de evento inválida.' });
      return;
    }

    const tx = event.data?.transaction;
    if (tx?.reference) {
      const stored = orderStore.get(tx.reference);
      if (stored && tx.status) {
        if (
          typeof tx.amount_in_cents === 'number' &&
          tx.amount_in_cents === stored.amountInCents
        ) {
          stored.status = tx.status;
          stored.wompiTransactionId = tx.id;
        }
      }
    }

    res.json({ received: true });
  });

  // 5. Public non-PII order status lookup
  app.get('/api/payments/order/:reference', (req: Request, res: Response) => {
    const reference = sanitizeText(req.params.reference, 50);
    const stored = orderStore.get(reference);
    if (!stored) {
      res.status(404).json({ error: 'Pedido no encontrado.' });
      return;
    }

    res.json({
      reference: stored.reference,
      status: stored.status,
      paymentChannel: stored.paymentChannel,
      subtotalCop: stored.subtotalCop,
      shippingCop: stored.shippingCop,
      totalCop: stored.totalCop,
      shippingZoneLabel: stored.shippingZoneLabel,
      createdAt: stored.createdAt,
    });
  });

  if (IS_PRODUCTION) {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LudoKits server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
