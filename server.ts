import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = import.meta.dirname;
const CMS_DATA_DIR = path.resolve(ROOT_DIR, 'cms-data');
const VIDEOS_UPLOAD_DIR = path.resolve(CMS_DATA_DIR, 'uploads', 'videos');
const IMAGES_UPLOAD_DIR = path.resolve(CMS_DATA_DIR, 'uploads', 'images');
const ADMIN_AUTH_FILE = path.resolve(CMS_DATA_DIR, 'admin.json');
const VIDEOS_DATA_FILE = path.resolve(CMS_DATA_DIR, 'videos.json');
const PRODUCTS_DATA_FILE = path.resolve(CMS_DATA_DIR, 'products.json');

const OWNER_EMAIL = (process.env.ADMIN_EMAIL || 'luinieto17@gmail.com')
  .trim()
  .toLowerCase();
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const VALID_CATEGORIES = new Set([
  'bebes-estimulacion-sensorial',
  'motricidad-fina-coordinacion',
  'pensamiento-logico-atencion',
  'construccion-imaginacion',
  'lenguaje-letras-aprendizaje',
  'acompanamiento-terapeutico',
  'complementos-empaques',
]);

const VALID_ASPECT_RATIOS = new Set(['auto', '9:16', '4:5', '1:1', '16:9']);
const VALID_SOURCE_TYPES = new Set(['static', 'local-file', 'external-url']);

const VIDEO_EXT_BY_MIME: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-m4v': '.m4v',
  'video/ogg': '.ogg',
};

const IMAGE_EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v', '.ogg']);
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

interface AdminCredentialRecord {
  email: string;
  salt: string;
  hash: string;
  createdAt: number;
  updatedAt: number;
}

interface CmsVideoRecord {
  id: string;
  title: string;
  summary: string;
  categoryId: string;
  stageLabel: string;
  aspectRatio: string;
  intrinsicWidth?: number;
  intrinsicHeight?: number;
  durationSeconds?: number;
  durationLabel?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  thumbnailAlt?: string;
  relatedTipId?: string;
  relatedProductCodes: string[];
  sourceType: string;
  createdAt: number;
  updatedAt: number;
  status: 'published' | 'draft';
  featured: boolean;
  sortOrder: number;
}

interface CmsProductsStore {
  overrides: Record<string, Record<string, unknown>>;
  customProducts: Record<string, unknown>[];
  hiddenIds: string[];
}

interface SessionPayload {
  email: string;
  exp: number;
  nonce: string;
}

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureCmsDirectories(): void {
  fs.mkdirSync(VIDEOS_UPLOAD_DIR, { recursive: true });
  fs.mkdirSync(IMAGES_UPLOAD_DIR, { recursive: true });
}

function isWithinDirectory(targetPath: string, baseDir: string): boolean {
  const resolvedTarget = path.resolve(targetPath);
  const resolvedBase = path.resolve(baseDir);
  return resolvedTarget.startsWith(resolvedBase + path.sep);
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  ensureCmsDirectories();
  const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, filePath);
}

function sanitizeSafeUrl(
  rawUrl: unknown,
  options: { allowRelative?: boolean } = { allowRelative: true }
): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  if (options.allowRelative && trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('..')) {
      return undefined;
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function sanitizeString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

function sanitizeStringArray(value: unknown, maxItems = 30, maxLen = 200): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const entry of value) {
    if (typeof entry === 'string') {
      const cleaned = entry.trim().slice(0, maxLen);
      if (cleaned) result.push(cleaned);
    }
    if (result.length >= maxItems) break;
  }
  return result;
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function readAdminRecord(): AdminCredentialRecord | null {
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  return readJsonFile<AdminCredentialRecord | null>(ADMIN_AUTH_FILE, null);
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPasswordAgainstRecord(password: string, record: AdminCredentialRecord): boolean {
  const computed = crypto.scryptSync(password, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function signSessionToken(email: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload: SessionPayload = {
    email,
    exp: expiresAt,
    nonce: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return { token: `${encoded}.${sig}`, expiresAt };
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      !parsed ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now() ||
      parsed.email.toLowerCase() !== OWNER_EMAIL
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Debes iniciar sesión como administradora.' });
    return;
  }
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Tu sesión expiró o no es válida. Inicia sesión de nuevo.' });
    return;
  }
  next();
}

function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 0, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= 10) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

function clearFailedLogins(ip: string): void {
  loginAttempts.delete(ip);
}

function readVideos(): CmsVideoRecord[] {
  const items = readJsonFile<CmsVideoRecord[]>(VIDEOS_DATA_FILE, []);
  return [...items].sort((a, b) => {
    const orderA = typeof a.sortOrder === 'number' ? a.sortOrder : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.sortOrder === 'number' ? b.sortOrder : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

function writeVideos(items: CmsVideoRecord[]): void {
  writeJsonAtomic(VIDEOS_DATA_FILE, items);
}

function readProductsStore(): CmsProductsStore {
  const data = readJsonFile<CmsProductsStore>(PRODUCTS_DATA_FILE, {
    overrides: {},
    customProducts: [],
    hiddenIds: [],
  });
  return {
    overrides: data.overrides || {},
    customProducts: Array.isArray(data.customProducts) ? data.customProducts : [],
    hiddenIds: Array.isArray(data.hiddenIds) ? data.hiddenIds : [],
  };
}

function writeProductsStore(store: CmsProductsStore): void {
  writeJsonAtomic(PRODUCTS_DATA_FILE, store);
}

function tryDeleteUnusedCmsMedia(mediaUrl: string | undefined, allVideos: CmsVideoRecord[], productsStore: CmsProductsStore): void {
  if (!mediaUrl || !mediaUrl.startsWith('/cms-media/')) return;

  const isStillUsedInVideos = allVideos.some(
    (v) => v.videoUrl === mediaUrl || v.thumbnailUrl === mediaUrl
  );
  if (isStillUsedInVideos) return;

  const isUsedInProducts =
    Object.values(productsStore.overrides).some(
      (p) =>
        p.image === mediaUrl ||
        (Array.isArray(p.gallery) && p.gallery.includes(mediaUrl))
    ) ||
    productsStore.customProducts.some(
      (p) =>
        p.image === mediaUrl ||
        (Array.isArray(p.gallery) && p.gallery.includes(mediaUrl))
    );
  if (isUsedInProducts) return;

  let targetPath: string | null = null;
  if (mediaUrl.startsWith('/cms-media/videos/')) {
    const fileName = path.basename(mediaUrl.slice('/cms-media/videos/'.length));
    const candidate = path.resolve(VIDEOS_UPLOAD_DIR, fileName);
    if (isWithinDirectory(candidate, VIDEOS_UPLOAD_DIR)) {
      targetPath = candidate;
    }
  } else if (mediaUrl.startsWith('/cms-media/images/')) {
    const fileName = path.basename(mediaUrl.slice('/cms-media/images/'.length));
    const candidate = path.resolve(IMAGES_UPLOAD_DIR, fileName);
    if (isWithinDirectory(candidate, IMAGES_UPLOAD_DIR)) {
      targetPath = candidate;
    }
  }

  if (targetPath && fs.existsSync(targetPath)) {
    try {
      fs.unlinkSync(targetPath);
    } catch {
      // Ignore cleanup errors
    }
  }
}

function sanitizeVideoInput(
  raw: Record<string, unknown>,
  existing?: CmsVideoRecord
): { ok: true; record: CmsVideoRecord } | { ok: false; error: string } {
  const title = sanitizeString(raw.title, 140);
  if (!title) {
    return { ok: false, error: 'El título del video es obligatorio.' };
  }

  const categoryId = sanitizeString(
    raw.categoryId,
    80,
    existing?.categoryId || 'bebes-estimulacion-sensorial'
  );
  if (!VALID_CATEGORIES.has(categoryId)) {
    return { ok: false, error: 'La categoría seleccionada no es válida.' };
  }

  const aspectRatio = sanitizeString(raw.aspectRatio, 16, existing?.aspectRatio || 'auto');
  if (!VALID_ASPECT_RATIOS.has(aspectRatio)) {
    return { ok: false, error: 'La proporción del video no es válida.' };
  }

  const videoUrl = sanitizeSafeUrl(raw.videoUrl);
  if (!videoUrl) {
    return {
      ok: false,
      error: 'Debes subir un archivo de video o ingresar una URL válida (http/https o /videos/...).',
    };
  }

  const thumbnailUrl = sanitizeSafeUrl(raw.thumbnailUrl);
  const requestedSource = sanitizeString(raw.sourceType, 32, 'static');
  const sourceType = VALID_SOURCE_TYPES.has(requestedSource)
    ? requestedSource
    : videoUrl.startsWith('/')
      ? 'static'
      : 'external-url';

  const status = raw.status === 'draft' ? 'draft' : 'published';
  const now = Date.now();

  const record: CmsVideoRecord = {
    id: existing?.id || sanitizeString(raw.id, 80) || `ludokits-video-${now}`,
    title,
    summary:
      sanitizeString(raw.summary, 600) ||
      'Experiencia real de juego y exploración con materiales LudoKits.',
    categoryId,
    stageLabel: sanitizeString(raw.stageLabel, 80) || 'Todas las edades',
    aspectRatio,
    intrinsicWidth:
      typeof raw.intrinsicWidth === 'number' && Number.isFinite(raw.intrinsicWidth) && raw.intrinsicWidth > 0
        ? Math.round(raw.intrinsicWidth)
        : existing?.intrinsicWidth,
    intrinsicHeight:
      typeof raw.intrinsicHeight === 'number' && Number.isFinite(raw.intrinsicHeight) && raw.intrinsicHeight > 0
        ? Math.round(raw.intrinsicHeight)
        : existing?.intrinsicHeight,
    durationSeconds:
      typeof raw.durationSeconds === 'number' && Number.isFinite(raw.durationSeconds) && raw.durationSeconds > 0
        ? Number(raw.durationSeconds)
        : existing?.durationSeconds,
    durationLabel: sanitizeString(raw.durationLabel, 24) || existing?.durationLabel,
    videoUrl,
    thumbnailUrl,
    thumbnailAlt: sanitizeString(raw.thumbnailAlt, 180) || title,
    relatedTipId: sanitizeString(raw.relatedTipId, 80) || undefined,
    relatedProductCodes: sanitizeStringArray(raw.relatedProductCodes, 10, 32),
    sourceType,
    createdAt: existing?.createdAt || (typeof raw.createdAt === 'number' ? raw.createdAt : now),
    updatedAt: now,
    status,
    featured: Boolean(raw.featured),
    sortOrder:
      typeof raw.sortOrder === 'number' && Number.isFinite(raw.sortOrder)
        ? Math.round(raw.sortOrder)
        : existing?.sortOrder ?? 0,
  };

  return { ok: true, record };
}

function sanitizeProductPayload(
  raw: Record<string, unknown>,
  options: { requireFull: boolean; existingId?: string }
): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  const code = sanitizeString(raw.code, 32);
  const name = sanitizeString(raw.name, 140);
  const category = sanitizeString(raw.category, 80);

  if (options.requireFull) {
    if (!code) return { ok: false, error: 'El código del producto es obligatorio.' };
    if (!name) return { ok: false, error: 'El nombre del producto es obligatorio.' };
    if (!VALID_CATEGORIES.has(category)) {
      return { ok: false, error: 'La categoría del producto no es válida.' };
    }
  } else if (category && !VALID_CATEGORIES.has(category)) {
    return { ok: false, error: 'La categoría del producto no es válida.' };
  }

  const priceNum = Number(raw.price);
  if (raw.price !== undefined && (!Number.isFinite(priceNum) || priceNum < 0)) {
    return { ok: false, error: 'El precio debe ser un número mayor o igual a 0.' };
  }

  const image = raw.image !== undefined ? sanitizeSafeUrl(raw.image) : undefined;
  if (options.requireFull && !image) {
    return { ok: false, error: 'La imagen principal del producto es obligatoria.' };
  }

  const galleryRaw = Array.isArray(raw.gallery) ? raw.gallery : [];
  const gallery = galleryRaw
    .map((u) => sanitizeSafeUrl(u))
    .filter((u): u is string => Boolean(u))
    .slice(0, 8);

  let priceVariants: { label: string; price: number }[] | undefined;
  if (Array.isArray(raw.priceVariants)) {
    priceVariants = raw.priceVariants
      .filter((pv): pv is { label: unknown; price: unknown } => Boolean(pv && typeof pv === 'object'))
      .map((pv) => ({
        label: sanitizeString(pv.label, 80),
        price: Math.max(0, Math.round(Number(pv.price) || 0)),
      }))
      .filter((pv) => pv.label.length > 0)
      .slice(0, 8);
  }

  const cleaned: Record<string, unknown> = {
    updatedAt: Date.now(),
  };

  if (options.existingId) cleaned.id = options.existingId;
  if (code) cleaned.code = code;
  if (name) cleaned.name = name;
  if (category) cleaned.category = category;
  if (raw.price !== undefined) cleaned.price = Math.round(priceNum);
  if (priceVariants !== undefined) cleaned.priceVariants = priceVariants;
  if (raw.recommendedAge !== undefined) {
    const age = sanitizeString(raw.recommendedAge, 80);
    cleaned.recommendedAge = age || undefined;
  }
  if (raw.pedagogicalIntent !== undefined) {
    cleaned.pedagogicalIntent = sanitizeString(raw.pedagogicalIntent, 500);
  }
  if (raw.skills !== undefined) {
    cleaned.skills = sanitizeStringArray(raw.skills, 12, 80);
  }
  if (raw.benefits !== undefined) {
    cleaned.benefits = sanitizeStringArray(raw.benefits, 12, 220);
  }
  if (raw.contents !== undefined) {
    cleaned.contents = sanitizeStringArray(raw.contents, 20, 120);
  }
  if (raw.variantsLabel !== undefined) {
    const label = sanitizeString(raw.variantsLabel, 80);
    cleaned.variantsLabel = label || undefined;
  }
  if (raw.variants !== undefined) {
    cleaned.variants = sanitizeStringArray(raw.variants, 16, 80);
  }
  if (raw.safetyNotice !== undefined) {
    const notice = sanitizeString(raw.safetyNotice, 400);
    cleaned.safetyNotice = notice || undefined;
  }
  if (raw.isTherapeutic !== undefined) cleaned.isTherapeutic = Boolean(raw.isTherapeutic);
  if (raw.isFeaturedKit !== undefined) cleaned.isFeaturedKit = Boolean(raw.isFeaturedKit);
  if (image) cleaned.image = image;
  if (raw.gallery !== undefined) cleaned.gallery = gallery;
  if (raw.imageAlt !== undefined) {
    cleaned.imageAlt = sanitizeString(raw.imageAlt, 200) || name || 'Material LudoKits';
  }
  if (raw.status !== undefined) {
    cleaned.status = raw.status === 'draft' ? 'draft' : 'published';
  }

  return { ok: true, data: cleaned };
}

async function createServer(): Promise<void> {
  ensureCmsDirectories();

  const app = express();
  app.set('trust proxy', 1);

  // Serve CMS-uploaded media with Range request support and nosniff protection
  app.use(
    '/cms-media/videos',
    express.static(VIDEOS_UPLOAD_DIR, {
      fallthrough: false,
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );
  app.use(
    '/cms-media/images',
    express.static(IMAGES_UPLOAD_DIR, {
      fallthrough: false,
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  app.use('/api/cms/auth', express.json({ limit: '16kb' }));
  app.use('/api/cms/videos', express.json({ limit: '1mb' }));
  app.use('/api/cms/products', express.json({ limit: '1mb' }));

  // Auth status endpoint
  app.get('/api/cms/auth/status', (req: Request, res: Response) => {
    const envPasscode = getEnvPasscode();
    const adminRecord = readAdminRecord();
    const isConfigured = Boolean(envPasscode || adminRecord);
    const token = extractBearerToken(req);
    const session = token ? verifySessionToken(token) : null;

    res.json({
      isConfigured,
      usesEnvPasscode: Boolean(envPasscode),
      authenticated: Boolean(session),
      ownerEmail: OWNER_EMAIL,
      adminEmail: session?.email ?? null,
    });
  });

  // One-time admin password setup (only available when unclaimed and no env passcode)
  app.post('/api/cms/auth/setup', (req: Request, res: Response) => {
    if (getEnvPasscode() || fs.existsSync(ADMIN_AUTH_FILE)) {
      res.status(409).json({
        error: 'La cuenta de administradora ya está configurada.',
      });
      return;
    }

    const emailInput = sanitizeString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (emailInput !== OWNER_EMAIL) {
      res.status(403).json({
        error: `Solo el correo autorizado (${OWNER_EMAIL}) puede configurar este CMS.`,
      });
      return;
    }

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'La clave debe tener entre 8 y 128 caracteres.',
      });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const now = Date.now();
    const record: AdminCredentialRecord = {
      email: OWNER_EMAIL,
      salt,
      hash,
      createdAt: now,
      updatedAt: now,
    };

    try {
      ensureCmsDirectories();
      fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), {
        encoding: 'utf8',
        flag: 'wx',
      });
    } catch {
      res.status(409).json({
        error: 'La cuenta de administradora ya fue registrada.',
      });
      return;
    }

    const session = signSessionToken(OWNER_EMAIL);
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      email: OWNER_EMAIL,
    });
  });

  // Login endpoint
  app.post('/api/cms/auth/login', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    const rateCheck = checkLoginRateLimit(clientIp);
    if (!rateCheck.allowed) {
      res.status(429).json({
        error: `Demasiados intentos. Espera ${rateCheck.retryAfterSec} segundos antes de intentar nuevamente.`,
      });
      return;
    }

    const emailInput = sanitizeString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const envPasscode = getEnvPasscode();
    const adminRecord = readAdminRecord();

    if (!envPasscode && !adminRecord) {
      res.status(400).json({
        error: 'Aún no se ha configurado la clave del CMS.',
      });
      return;
    }

    if (emailInput !== OWNER_EMAIL || !password) {
      recordFailedLogin(clientIp);
      res.status(401).json({
        error: 'Correo o clave incorrectos. Solo la administradora autorizada puede acceder.',
      });
      return;
    }

    const isValid = envPasscode
      ? timingSafeCompareStrings(password, envPasscode)
      : adminRecord
        ? verifyPasswordAgainstRecord(password, adminRecord)
        : false;

    if (!isValid) {
      recordFailedLogin(clientIp);
      res.status(401).json({
        error: 'Correo o clave incorrectos. Solo la administradora autorizada puede acceder.',
      });
      return;
    }

    clearFailedLogins(clientIp);
    const session = signSessionToken(OWNER_EMAIL);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      email: OWNER_EMAIL,
    });
  });

  // Change password (when not controlled by ADMIN_PASSCODE env var)
  app.post('/api/cms/auth/change-password', requireAdmin, (req: Request, res: Response) => {
    if (getEnvPasscode()) {
      res.status(400).json({
        error: 'La clave está definida en la configuración del servidor (ADMIN_PASSCODE).',
      });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    const adminRecord = readAdminRecord();
    if (!adminRecord || !verifyPasswordAgainstRecord(currentPassword, adminRecord)) {
      res.status(401).json({ error: 'La clave actual no es correcta.' });
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({
        error: 'La nueva clave debe tener entre 8 y 128 caracteres.',
      });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    writeJsonAtomic(ADMIN_AUTH_FILE, {
      ...adminRecord,
      salt,
      hash,
      updatedAt: Date.now(),
    });

    res.json({ ok: true });
  });

  // Public storefront read endpoint (ONLY published content)
  app.get('/api/cms/public', (_req: Request, res: Response) => {
    const videos = readVideos().filter((v) => v.status !== 'draft');
    const productsStore = readProductsStore();

    res.json({
      videos,
      products: productsStore,
    });
  });

  // Admin full state endpoint (includes drafts and hidden products)
  app.get('/api/cms/admin/state', requireAdmin, (_req: Request, res: Response) => {
    const videos = readVideos();
    const productsStore = readProductsStore();

    res.json({
      videos,
      products: productsStore,
    });
  });

  // Binary media upload endpoint (videos & images)
  app.post(
    '/api/cms/upload',
    requireAdmin,
    express.raw({
      type: ['video/*', 'image/*', 'application/octet-stream'],
      limit: '250mb',
    }),
    async (req: Request, res: Response) => {
      try {
        const buffer = req.body;
        if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
          res.status(400).json({ error: 'No recibimos ningún archivo para guardar.' });
          return;
        }

        const kindHeader = sanitizeString(req.headers['x-media-kind'], 16).toLowerCase();
        const contentType = sanitizeString(req.headers['content-type'], 120)
          .split(';')[0]
          .toLowerCase();
        const extHint = sanitizeString(req.headers['x-file-ext'], 16).toLowerCase();

        const isImage =
          kindHeader === 'image' || contentType.startsWith('image/');

        if (isImage) {
          if (buffer.length > 15 * 1024 * 1024) {
            res.status(413).json({
              error: 'La imagen supera el límite de 15 MB.',
            });
            return;
          }
          const ext =
            IMAGE_EXT_BY_MIME[contentType] ||
            (ALLOWED_IMAGE_EXTS.has(extHint) ? extHint : '');
          if (!ext) {
            res.status(400).json({
              error: 'Formato de imagen no compatible. Usa JPG, PNG o WebP.',
            });
            return;
          }

          const filename = `${crypto.randomUUID()}${ext}`;
          const targetPath = path.resolve(IMAGES_UPLOAD_DIR, filename);
          if (!isWithinDirectory(targetPath, IMAGES_UPLOAD_DIR)) {
            res.status(400).json({ error: 'Ruta de destino inválida.' });
            return;
          }

          await fs.promises.writeFile(targetPath, buffer);
          res.status(201).json({ url: `/cms-media/images/${filename}` });
          return;
        }

        // Video upload
        const ext =
          VIDEO_EXT_BY_MIME[contentType] ||
          (ALLOWED_VIDEO_EXTS.has(extHint) ? extHint : '');
        if (!ext) {
          res.status(400).json({
            error: 'Formato de video no compatible. Usa MP4, MOV, WebM o M4V.',
          });
          return;
        }

        const filename = `${crypto.randomUUID()}${ext}`;
        const targetPath = path.resolve(VIDEOS_UPLOAD_DIR, filename);
        if (!isWithinDirectory(targetPath, VIDEOS_UPLOAD_DIR)) {
          res.status(400).json({ error: 'Ruta de destino inválida.' });
          return;
        }

        await fs.promises.writeFile(targetPath, buffer);
        res.status(201).json({ url: `/cms-media/videos/${filename}` });
      } catch {
        res.status(500).json({
          error: 'No pudimos guardar el archivo multimedia en el servidor.',
        });
      }
    }
  );

  // Create video
  app.post('/api/cms/videos', requireAdmin, (req: Request, res: Response) => {
    const videos = readVideos();
    const minOrder = videos.reduce(
      (min, item) => (typeof item.sortOrder === 'number' ? Math.min(min, item.sortOrder) : min),
      0
    );

    const sanitized = sanitizeVideoInput(req.body as Record<string, unknown>);
    if (!sanitized.ok) {
      res.status(400).json({ error: sanitized.error });
      return;
    }

    const newRecord: CmsVideoRecord = {
      ...sanitized.record,
      sortOrder:
        typeof req.body?.sortOrder === 'number'
          ? sanitized.record.sortOrder
          : minOrder - 1,
    };

    const next = [newRecord, ...videos.filter((v) => v.id !== newRecord.id)];
    writeVideos(next);
    res.status(201).json({ video: newRecord });
  });

  // Reorder videos
  app.patch('/api/cms/videos/reorder', requireAdmin, (req: Request, res: Response) => {
    const orderedIds: string[] = Array.isArray(req.body?.orderedIds)
      ? req.body.orderedIds.filter((id: unknown): id is string => typeof id === 'string')
      : [];

    if (orderedIds.length === 0) {
      res.status(400).json({ error: 'Se requiere la lista ordenada de IDs.' });
      return;
    }

    const videos = readVideos();
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, idx) => orderMap.set(id, idx));

    const updated = videos.map((video, idx) => ({
      ...video,
      sortOrder: orderMap.has(video.id) ? (orderMap.get(video.id) as number) : orderedIds.length + idx,
    }));
    updated.sort((a, b) => a.sortOrder - b.sortOrder);

    writeVideos(updated);
    res.json({ videos: updated });
  });

  // Update video
  app.put('/api/cms/videos/:id', requireAdmin, (req: Request, res: Response) => {
    const targetId = sanitizeString(req.params.id, 80);
    const videos = readVideos();
    const existing = videos.find((v) => v.id === targetId);
    if (!existing) {
      res.status(404).json({ error: 'No encontramos el video especificado.' });
      return;
    }

    const sanitized = sanitizeVideoInput(req.body as Record<string, unknown>, existing);
    if (!sanitized.ok) {
      res.status(400).json({ error: sanitized.error });
      return;
    }

    const updated = videos.map((v) => (v.id === targetId ? sanitized.record : v));
    writeVideos(updated);

    const productsStore = readProductsStore();
    if (existing.videoUrl && existing.videoUrl !== sanitized.record.videoUrl) {
      tryDeleteUnusedCmsMedia(existing.videoUrl, updated, productsStore);
    }
    if (existing.thumbnailUrl && existing.thumbnailUrl !== sanitized.record.thumbnailUrl) {
      tryDeleteUnusedCmsMedia(existing.thumbnailUrl, updated, productsStore);
    }

    res.json({ video: sanitized.record });
  });

  // Delete video
  app.delete('/api/cms/videos/:id', requireAdmin, (req: Request, res: Response) => {
    const targetId = sanitizeString(req.params.id, 80);
    const videos = readVideos();
    const existing = videos.find((v) => v.id === targetId);
    if (!existing) {
      res.status(404).json({ error: 'No encontramos el video especificado.' });
      return;
    }

    const remaining = videos.filter((v) => v.id !== targetId);
    writeVideos(remaining);

    const productsStore = readProductsStore();
    tryDeleteUnusedCmsMedia(existing.videoUrl, remaining, productsStore);
    tryDeleteUnusedCmsMedia(existing.thumbnailUrl, remaining, productsStore);

    res.json({ ok: true });
  });

  // Create custom product
  app.post('/api/cms/products', requireAdmin, (req: Request, res: Response) => {
    const id = `lk-custom-${Date.now()}`;
    const sanitized = sanitizeProductPayload(req.body as Record<string, unknown>, {
      requireFull: true,
      existingId: id,
    });
    if (!sanitized.ok) {
      res.status(400).json({ error: sanitized.error });
      return;
    }

    const productData = {
      ...sanitized.data,
      id,
      isCustom: true,
      status: sanitized.data.status || 'published',
      skills: Array.isArray(sanitized.data.skills) ? sanitized.data.skills : [],
      benefits: Array.isArray(sanitized.data.benefits) ? sanitized.data.benefits : [],
      pedagogicalIntent:
        typeof sanitized.data.pedagogicalIntent === 'string' &&
        sanitized.data.pedagogicalIntent
          ? sanitized.data.pedagogicalIntent
          : 'Material didáctico diseñado para acompañar el aprendizaje infantil.',
    };

    const store = readProductsStore();
    store.customProducts = [productData, ...store.customProducts];
    writeProductsStore(store);

    res.status(201).json({ product: productData, products: store });
  });

  // Update existing (static override or custom) product
  app.put('/api/cms/products/:id', requireAdmin, (req: Request, res: Response) => {
    const productId = sanitizeString(req.params.id, 80);
    if (!productId) {
      res.status(400).json({ error: 'ID de producto inválido.' });
      return;
    }

    const store = readProductsStore();
    const customIndex = store.customProducts.findIndex((p) => p.id === productId);
    const sanitized = sanitizeProductPayload(req.body as Record<string, unknown>, {
      requireFull: customIndex >= 0,
      existingId: productId,
    });

    if (!sanitized.ok) {
      res.status(400).json({ error: sanitized.error });
      return;
    }

    if (customIndex >= 0) {
      const prev = store.customProducts[customIndex];
      store.customProducts[customIndex] = {
        ...prev,
        ...sanitized.data,
        id: productId,
        isCustom: true,
      };
    } else {
      const prevOverride = store.overrides[productId] || {};
      store.overrides[productId] = {
        ...prevOverride,
        ...sanitized.data,
        id: productId,
      };
    }

    if (sanitized.data.status === 'published') {
      store.hiddenIds = store.hiddenIds.filter((id) => id !== productId);
    } else if (sanitized.data.status === 'draft') {
      if (!store.hiddenIds.includes(productId)) {
        store.hiddenIds.push(productId);
      }
    }

    writeProductsStore(store);
    res.json({ products: store });
  });

  // Delete custom product OR reset/hide static product override
  app.delete('/api/cms/products/:id', requireAdmin, (req: Request, res: Response) => {
    const productId = sanitizeString(req.params.id, 80);
    const mode = sanitizeString(req.query.mode as string, 24);
    const store = readProductsStore();
    const videos = readVideos();

    const customMatch = store.customProducts.find((p) => p.id === productId);
    if (customMatch) {
      store.customProducts = store.customProducts.filter((p) => p.id !== productId);
      store.hiddenIds = store.hiddenIds.filter((id) => id !== productId);
      writeProductsStore(store);

      if (typeof customMatch.image === 'string') {
        tryDeleteUnusedCmsMedia(customMatch.image, videos, store);
      }
      if (Array.isArray(customMatch.gallery)) {
        customMatch.gallery.forEach((img) => {
          if (typeof img === 'string') tryDeleteUnusedCmsMedia(img, videos, store);
        });
      }
      res.json({ products: store });
      return;
    }

    if (mode === 'restore') {
      delete store.overrides[productId];
      store.hiddenIds = store.hiddenIds.filter((id) => id !== productId);
      writeProductsStore(store);
      res.json({ products: store });
      return;
    }

    // Hide base catalog product
    if (!store.hiddenIds.includes(productId)) {
      store.hiddenIds.push(productId);
    }
    writeProductsStore(store);
    res.json({ products: store });
  });

  // Mount Vite dev middleware in dev or serve production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LudoKits server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start LudoKits server:', err);
  process.exit(1);
});
