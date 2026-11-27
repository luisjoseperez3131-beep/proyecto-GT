import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import type {
  AuthState,
  HealthCheckSample,
  ManagedSite,
  MonthlyPaymentRecord,
  OperationalStatus,
  PaymentMethod,
  SaleRecord,
  SaleStatus,
  SiteCategory,
  StudioSettings,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BUNDLED_DATA_DIR = path.resolve(__dirname, 'data');
const BUNDLED_DATA_FILE = path.resolve(BUNDLED_DATA_DIR, 'lp-store.json');
const FALLBACK_DATA_DIR = path.join(os.tmpdir(), 'lp-studio-data');
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function isDirWritable(dir: string): boolean {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const probe = path.join(dir, `.write-test-${process.pid}`);
    fs.writeFileSync(probe, 'ok', 'utf8');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

let activeDataDir = isDirWritable(BUNDLED_DATA_DIR) ? BUNDLED_DATA_DIR : FALLBACK_DATA_DIR;
let activeDataFile = path.resolve(activeDataDir, 'lp-store.json');

interface OwnerCredential {
  ownerName: string;
  salt: string;
  passwordHash: string;
  claimedAt: string;
}

interface StoreData {
  sessionSecret?: string;
  ownerCredential: OwnerCredential | null;
  settings: StudioSettings;
  sites: ManagedSite[];
  sales: SaleRecord[];
  monthlyPayments: MonthlyPaymentRecord[];
}

function isoDaysAgo(daysAgo: number, hourOffset = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hourOffset, (daysAgo * 17) % 59, 0, 0);
  return d.toISOString();
}

function dateDaysFromNow(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function addOneMonthToDate(dateStr: string): string {
  const base = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    return dateDaysFromNow(30);
  }
  base.setUTCMonth(base.getUTCMonth() + 1);
  return base.toISOString().slice(0, 10);
}

function createInitialData(): StoreData {
  const settings: StudioSettings = {
    ownerFirstName: 'Luis',
    ownerFullName: 'Luis Perez',
    studioName: 'Lp Studio',
    tagline: 'Sic Parvis Magna',
  };

  const sites: ManagedSite[] = [
    {
      id: 'site-novashop',
      slug: 'novashop-store',
      name: 'Tienda Principal (Demo)',
      url: 'https://example.com',
      category: 'Tienda online',
      clientName: 'Cliente Demo 1',
      clientPhone: '+58 412 000 0001',
      monthlyFeeUsd: 120,
      publishedDate: dateDaysFromNow(-45),
      nextBillingDate: dateDaysFromNow(4),
      logoUrl: '',
      repoUrl: '',
      isOwner: true,
      ownerLabel: 'Luis Perez (Propietario)',
      isLocked: false,
      lockReason: 'Bloqueada por falta de mantenimiento',
      lockMessage: 'Esta página web está bloqueada temporalmente por falta de mantenimiento.',
      lockedAt: null,
      operationalStatus: 'operational',
      uptimePercent: 99.95,
      latencyMs: 138,
      lastHttpCode: 200,
      lastCheckedAt: isoDaysAgo(0, 14),
      monthlyTargetUsd: 4000,
      createdAt: isoDaysAgo(45),
      healthHistory: [
        { id: 'hc-1', checkedAt: isoDaysAgo(0, 14), statusCode: 200, latencyMs: 138, status: 'operational', note: 'HTTP 200 OK' },
      ],
    },
    {
      id: 'site-facturapro',
      slug: 'portal-saas-demo',
      name: 'Portal Corporativo (Demo)',
      url: 'https://www.iana.org',
      category: 'SaaS',
      clientName: 'Cliente Demo 2',
      clientPhone: '+58 414 000 0002',
      monthlyFeeUsd: 150,
      publishedDate: dateDaysFromNow(-60),
      nextBillingDate: dateDaysFromNow(6),
      logoUrl: '',
      repoUrl: '',
      isOwner: true,
      ownerLabel: 'Luis Perez (Propietario)',
      isLocked: false,
      lockReason: 'Bloqueada por falta de mantenimiento',
      lockMessage: 'Esta página web está bloqueada temporalmente por falta de mantenimiento.',
      lockedAt: null,
      operationalStatus: 'operational',
      uptimePercent: 99.98,
      latencyMs: 115,
      lastHttpCode: 200,
      lastCheckedAt: isoDaysAgo(0, 13),
      monthlyTargetUsd: 3500,
      createdAt: isoDaysAgo(60),
      healthHistory: [
        { id: 'hc-2', checkedAt: isoDaysAgo(0, 13), statusCode: 200, latencyMs: 115, status: 'operational', note: 'HTTP 200 OK' },
      ],
    },
    {
      id: 'site-landing-demo',
      slug: 'landing-demo',
      name: 'Catálogo Web (Demo)',
      url: 'https://example.org',
      category: 'Landing Page',
      clientName: 'Cliente Demo 3',
      clientPhone: '+58 424 000 0003',
      monthlyFeeUsd: 80,
      publishedDate: dateDaysFromNow(-22),
      nextBillingDate: dateDaysFromNow(22),
      logoUrl: '',
      repoUrl: '',
      isOwner: true,
      ownerLabel: 'Luis Perez (Propietario)',
      isLocked: false,
      lockReason: 'Bloqueada por falta de mantenimiento',
      lockMessage: 'Esta página web está bloqueada temporalmente por falta de mantenimiento.',
      lockedAt: null,
      operationalStatus: 'operational',
      uptimePercent: 99.5,
      latencyMs: 192,
      lastHttpCode: 200,
      lastCheckedAt: isoDaysAgo(0, 12),
      monthlyTargetUsd: 2000,
      createdAt: isoDaysAgo(22),
      healthHistory: [
        { id: 'hc-3', checkedAt: isoDaysAgo(0, 12), statusCode: 200, latencyMs: 192, status: 'operational', note: 'HTTP 200 OK' },
      ],
    },
  ];

  const sales: SaleRecord[] = [
    {
      id: 'sale-201',
      siteId: 'site-novashop',
      siteName: 'Tienda Principal (Demo)',
      projectType: 'Tienda online',
      customerName: 'Cliente Demo 1',
      customerEmail: 'cliente1@correo.com',
      productName: 'Desarrollo Tienda Online',
      amountUsd: 450,
      paidAmountUsd: 450,
      paymentMethod: 'Binance',
      status: 'completed',
      createdAt: isoDaysAgo(2, 14),
    },
    {
      id: 'sale-202',
      siteId: 'site-facturapro',
      siteName: 'Portal Corporativo (Demo)',
      projectType: 'SaaS',
      customerName: 'Cliente Demo 2',
      customerEmail: 'cliente2@correo.com',
      productName: 'Sistema Web + Hosting',
      amountUsd: 600,
      paidAmountUsd: 600,
      paymentMethod: 'Zelle',
      status: 'completed',
      createdAt: isoDaysAgo(5, 11),
    },
    {
      id: 'sale-203',
      siteId: 'site-landing-demo',
      siteName: 'Catálogo Web (Demo)',
      projectType: 'Landing Page',
      customerName: 'Cliente Demo 3',
      customerEmail: 'cliente3@correo.com',
      productName: 'Landing Page Comercial',
      amountUsd: 280,
      paidAmountUsd: 280,
      paymentMethod: 'Binance',
      status: 'completed',
      createdAt: isoDaysAgo(8, 16),
    },
  ];

  const monthlyPayments: MonthlyPaymentRecord[] = [
    {
      id: 'mp-1',
      siteId: 'site-landing-demo',
      siteName: 'Catálogo Web (Demo)',
      amountUsd: 80,
      paidAt: isoDaysAgo(3, 10),
      note: 'Mensualidad cobrada',
    },
  ];

  return {
    ownerCredential: null,
    settings,
    sites,
    sales,
    monthlyPayments,
  };
}

function normalizeSite(raw: Partial<ManagedSite>): ManagedSite {
  const now = new Date().toISOString();
  return {
    id: raw.id || `site-${crypto.randomUUID().slice(0, 8)}`,
    slug: raw.slug || 'sitio',
    name: raw.name || 'Sitio web',
    url: raw.url || 'https://example.com',
    category: (raw.category as SiteCategory) || 'Tienda online',
    clientName: raw.clientName || raw.ownerLabel || 'Sin cliente',
    clientPhone: raw.clientPhone || '—',
    monthlyFeeUsd: typeof raw.monthlyFeeUsd === 'number' ? raw.monthlyFeeUsd : 100,
    publishedDate: raw.publishedDate || (raw.createdAt ? raw.createdAt.slice(0, 10) : now.slice(0, 10)),
    nextBillingDate: raw.nextBillingDate || dateDaysFromNow(7),
    logoUrl: raw.logoUrl || '',
    repoUrl: raw.repoUrl || '',
    isOwner: typeof raw.isOwner === 'boolean' ? raw.isOwner : true,
    ownerLabel: raw.ownerLabel || 'Luis Perez (Propietario)',
    isLocked: Boolean(raw.isLocked),
    lockReason: raw.lockReason || 'Bloqueada por falta de mantenimiento',
    lockMessage: raw.lockMessage || 'Esta página web está bloqueada temporalmente por falta de mantenimiento.',
    lockedAt: raw.lockedAt ?? null,
    operationalStatus: raw.operationalStatus || 'operational',
    uptimePercent: typeof raw.uptimePercent === 'number' ? raw.uptimePercent : 100,
    latencyMs: typeof raw.latencyMs === 'number' ? raw.latencyMs : 120,
    lastHttpCode: raw.lastHttpCode ?? 200,
    lastCheckedAt: raw.lastCheckedAt || now,
    monthlyTargetUsd: typeof raw.monthlyTargetUsd === 'number' ? raw.monthlyTargetUsd : 3000,
    createdAt: raw.createdAt || now,
    healthHistory: Array.isArray(raw.healthHistory) ? raw.healthHistory : [],
  };
}

function normalizeSale(raw: Partial<SaleRecord>): SaleRecord {
  const amount = typeof raw.amountUsd === 'number' ? raw.amountUsd : 0;
  const status: SaleStatus = raw.status || 'completed';
  const paid =
    typeof raw.paidAmountUsd === 'number'
      ? raw.paidAmountUsd
      : status === 'completed'
        ? amount
        : 0;
  return {
    id: raw.id || `sale-${crypto.randomUUID().slice(0, 8)}`,
    siteId: raw.siteId || '',
    siteName: raw.siteName || 'Proyecto',
    projectType: raw.projectType || 'Tienda online',
    customerName: raw.customerName || 'Cliente',
    customerEmail: raw.customerEmail || '',
    productName: raw.productName || 'Proyecto web',
    amountUsd: amount,
    paidAmountUsd: paid,
    paymentMethod: raw.paymentMethod || 'Binance',
    status,
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

function readRawStoreFile(filePath: string): Partial<StoreData> | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as Partial<StoreData>;
  } catch {
    return null;
  }
}

function saveStore(data: StoreData): void {
  try {
    if (!fs.existsSync(activeDataDir)) {
      fs.mkdirSync(activeDataDir, { recursive: true });
    }
    const tmpFile = `${activeDataFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpFile, activeDataFile);
  } catch {
    // Fallback to OS temp directory if bundled data directory is read-only
    activeDataDir = FALLBACK_DATA_DIR;
    activeDataFile = path.resolve(activeDataDir, 'lp-store.json');
    if (!fs.existsSync(activeDataDir)) {
      fs.mkdirSync(activeDataDir, { recursive: true });
    }
    const tmpFile = `${activeDataFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpFile, activeDataFile);
  }
}

function loadStore(): StoreData {
  const defaults = createInitialData();
  const parsed =
    readRawStoreFile(activeDataFile) ??
    (activeDataFile !== BUNDLED_DATA_FILE ? readRawStoreFile(BUNDLED_DATA_FILE) : null);

  if (!parsed) {
    const initial: StoreData = {
      ...defaults,
      sessionSecret: crypto.randomBytes(32).toString('hex'),
    };
    saveStore(initial);
    return initial;
  }

  const hydrated: StoreData = {
    sessionSecret:
      typeof parsed.sessionSecret === 'string' && parsed.sessionSecret.length >= 32
        ? parsed.sessionSecret
        : crypto.randomBytes(32).toString('hex'),
    ownerCredential: parsed.ownerCredential ?? null,
    settings: parsed.settings
      ? {
          ownerFirstName: parsed.settings.ownerFirstName || 'Luis',
          ownerFullName: parsed.settings.ownerFullName || 'Luis Perez',
          studioName: parsed.settings.studioName || 'Lp Studio',
          tagline:
            !parsed.settings.tagline ||
            parsed.settings.tagline === 'La grandeza nace de pequeños comienzos'
              ? 'Sic Parvis Magna'
              : parsed.settings.tagline,
        }
      : defaults.settings,
    sites: Array.isArray(parsed.sites) ? parsed.sites.map(normalizeSite) : defaults.sites,
    sales: Array.isArray(parsed.sales) ? parsed.sales.map(normalizeSale) : defaults.sales,
    monthlyPayments: Array.isArray(parsed.monthlyPayments)
      ? parsed.monthlyPayments
      : defaults.monthlyPayments,
  };

  if (!parsed.sessionSecret || !fs.existsSync(activeDataFile)) {
    saveStore(hydrated);
  }
  return hydrated;
}

let store = loadStore();

const RUNTIME_SESSION_SECRET =
  process.env.LP_SESSION_SECRET && process.env.LP_SESSION_SECRET.length >= 16
    ? process.env.LP_SESSION_SECRET
    : store.sessionSecret || crypto.randomBytes(32).toString('hex');

// Auth helpers
function getEnvPasscode(): string {
  return (process.env.LP_OWNER_PASSCODE ?? '').trim();
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSessionToken(ownerName: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'lp-owner',
      ownerName,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { ownerName: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  if (!safeEqualStrings(sigB64, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: string;
      ownerName?: string;
      exp?: number;
    };
    if (decoded.sub !== 'lp-owner' || !decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return { ownerName: decoded.ownerName || store.settings.ownerFullName };
  } catch {
    return null;
  }
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function buildAuthState(req: Request): AuthState {
  const envPasscode = getEnvPasscode();
  const usesEnvPasscode = envPasscode.length > 0;
  const needsInitialClaim = !usesEnvPasscode && store.ownerCredential === null;
  const token = getBearerToken(req);
  const verified = token ? verifySessionToken(token) : null;

  return {
    isAuthenticated: Boolean(verified),
    needsInitialClaim,
    usesEnvPasscode,
    ownerName:
      verified?.ownerName ||
      store.ownerCredential?.ownerName ||
      store.settings.ownerFullName,
  };
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  const verified = token ? verifySessionToken(token) : null;
  if (!verified) {
    res.status(401).json({
      error: 'Autenticación de propietario requerida para realizar esta acción.',
    });
    return;
  }
  next();
}

// SSRF Protection helpers
function isBlockedIpAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((p) => Number.isNaN(p))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    return (
      normalized === '::1' ||
      normalized === '::' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80') ||
      normalized.startsWith('::ffff:127.') ||
      normalized.startsWith('::ffff:10.') ||
      normalized.startsWith('::ffff:169.254.') ||
      normalized.startsWith('::ffff:192.168.')
    );
  }
  return true;
}

async function validateExternalHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('La URL no tiene un formato válido.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Solo se permiten URLs con protocolo http:// o https://.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('No se permiten direcciones locales o internas.');
  }

  if (net.isIP(host) && isBlockedIpAddress(host)) {
    throw new Error('Dirección IP privada o reservada no permitida.');
  }

  try {
    const resolved = await dns.lookup(host, { all: true });
    if (resolved.length === 0 || resolved.some((entry) => isBlockedIpAddress(entry.address))) {
      throw new Error('El dominio resuelve a una dirección de red privada no permitida.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('no permitida')) {
      throw err;
    }
  }

  return parsed;
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || `sitio-${Date.now()}`
  );
}

const VALID_CATEGORIES: SiteCategory[] = [
  'Tienda online',
  'E-Commerce',
  'SaaS',
  'Landing Page',
  'Portal Corporativo',
  'Academia / Cursos',
  'Reservas',
];

const VALID_SALE_STATUSES: SaleStatus[] = ['completed', 'pending', 'refunded'];

const VALID_METHODS: PaymentMethod[] = [
  'Binance',
  'Zelle',
  'Tarjeta',
  'Transferencia',
  'PayPal',
  'Stripe',
];

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Lightweight in-memory login rate limiter (15 attempts / 60s per IP)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 15) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Auth endpoints
app.get('/api/auth/status', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ...buildAuthState(req),
    studioName: store.settings.studioName,
    ownerFullName: store.settings.ownerFullName,
    tagline: store.settings.tagline,
  });
});

app.post('/api/auth/claim', (req: Request, res: Response) => {
  if (getEnvPasscode().length > 0 || store.ownerCredential !== null) {
    res.status(409).json({
      error: 'La clave de propietario ya fue configurada. Inicia sesión con ella.',
    });
    return;
  }

  const body = req.body as { ownerName?: unknown; passcode?: unknown };
  const ownerName =
    typeof body.ownerName === 'string' && body.ownerName.trim().length > 0
      ? body.ownerName.trim().slice(0, 60)
      : store.settings.ownerFullName;
  const passcode = typeof body.passcode === 'string' ? body.passcode : '';

  if (passcode.length < 6 || passcode.length > 128) {
    res.status(400).json({
      error: 'La clave de propietario debe tener entre 6 y 128 caracteres.',
    });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(passcode, salt);

  store.ownerCredential = {
    ownerName,
    salt,
    passwordHash,
    claimedAt: new Date().toISOString(),
  };
  saveStore(store);

  const token = signSessionToken(ownerName);
  res.status(201).json({
    token,
    auth: {
      isAuthenticated: true,
      needsInitialClaim: false,
      usesEnvPasscode: false,
      ownerName,
    } satisfies AuthState,
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkLoginRateLimit(clientIp)) {
    res.status(429).json({
      error: 'Demasiados intentos fallidos. Espera un minuto antes de volver a intentar.',
    });
    return;
  }

  const body = req.body as { passcode?: unknown };
  const passcode = typeof body.passcode === 'string' ? body.passcode : '';
  if (!passcode) {
    res.status(400).json({ error: 'Ingresa tu clave de propietario.' });
    return;
  }

  const envPasscode = getEnvPasscode();
  let isValid = false;
  const ownerName = store.ownerCredential?.ownerName || store.settings.ownerFullName;

  if (envPasscode.length > 0) {
    isValid = safeEqualStrings(passcode, envPasscode);
  } else if (store.ownerCredential) {
    const computed = hashPassword(passcode, store.ownerCredential.salt);
    isValid = safeEqualStrings(computed, store.ownerCredential.passwordHash);
  } else {
    res.status(409).json({
      error: 'Primero configura una clave de propietario inicial.',
    });
    return;
  }

  if (!isValid) {
    res.status(401).json({ error: 'Clave de propietario incorrecta.' });
    return;
  }

  loginAttempts.delete(clientIp);
  const token = signSessionToken(ownerName);
  res.json({
    token,
    auth: {
      isAuthenticated: true,
      needsInitialClaim: false,
      usesEnvPasscode: envPasscode.length > 0,
      ownerName,
    } satisfies AuthState,
  });
});

app.post('/api/auth/change-passcode', requireOwnerAuth, (req: Request, res: Response) => {
  if (getEnvPasscode().length > 0) {
    res.status(409).json({
      error: 'La clave está definida mediante variable de entorno LP_OWNER_PASSCODE.',
    });
    return;
  }
  const body = req.body as { currentPasscode?: unknown; newPasscode?: unknown };
  const currentPasscode = typeof body.currentPasscode === 'string' ? body.currentPasscode : '';
  const newPasscode = typeof body.newPasscode === 'string' ? body.newPasscode : '';

  if (store.ownerCredential) {
    const computed = hashPassword(currentPasscode, store.ownerCredential.salt);
    if (!safeEqualStrings(computed, store.ownerCredential.passwordHash)) {
      res.status(401).json({ error: 'La clave actual es incorrecta.' });
      return;
    }
  }

  if (newPasscode.length < 6 || newPasscode.length > 128) {
    res.status(400).json({ error: 'La nueva clave debe tener entre 6 y 128 caracteres.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(newPasscode, salt);
  store.ownerCredential = {
    ownerName: store.ownerCredential?.ownerName || store.settings.ownerFullName,
    salt,
    passwordHash,
    claimedAt: new Date().toISOString(),
  };
  saveStore(store);
  res.json({ updated: true });
});

// Dashboard read endpoint (Protected by entry passcode)
app.get('/api/dashboard', requireOwnerAuth, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    sites: store.sites,
    sales: store.sales,
    monthlyPayments: store.monthlyPayments,
    settings: store.settings,
    auth: buildAuthState(req),
  });
});

// Update studio settings
app.patch('/api/settings', requireOwnerAuth, (req: Request, res: Response) => {
  const body = req.body as Partial<StudioSettings>;
  if (typeof body.ownerFirstName === 'string' && body.ownerFirstName.trim()) {
    store.settings.ownerFirstName = body.ownerFirstName.trim().slice(0, 40);
  }
  if (typeof body.ownerFullName === 'string' && body.ownerFullName.trim()) {
    store.settings.ownerFullName = body.ownerFullName.trim().slice(0, 60);
  }
  if (typeof body.studioName === 'string' && body.studioName.trim()) {
    store.settings.studioName = body.studioName.trim().slice(0, 60);
  }
  if (typeof body.tagline === 'string' && body.tagline.trim()) {
    store.settings.tagline = body.tagline.trim().slice(0, 120);
  }
  saveStore(store);
  res.json(store.settings);
});

// Create managed site
app.post('/api/sites', requireOwnerAuth, async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
  const category = VALID_CATEGORIES.includes(body.category as SiteCategory)
    ? (body.category as SiteCategory)
    : 'Tienda online';
  const clientName =
    typeof body.clientName === 'string' && body.clientName.trim()
      ? body.clientName.trim().slice(0, 80)
      : 'Cliente propio';
  const clientPhone =
    typeof body.clientPhone === 'string' && body.clientPhone.trim()
      ? body.clientPhone.trim().slice(0, 40)
      : '—';
  const monthlyFeeUsd =
    typeof body.monthlyFeeUsd === 'number' && Number.isFinite(body.monthlyFeeUsd) && body.monthlyFeeUsd >= 0
      ? Number(body.monthlyFeeUsd.toFixed(2))
      : 100;
  const publishedDate =
    typeof body.publishedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.publishedDate)
      ? body.publishedDate
      : new Date().toISOString().slice(0, 10);
  const nextBillingDate =
    typeof body.nextBillingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.nextBillingDate)
      ? body.nextBillingDate
      : dateDaysFromNow(30);
  const rawLogoUrl = typeof body.logoUrl === 'string' ? body.logoUrl.trim() : '';
  let logoUrl = '';
  if (rawLogoUrl) {
    try {
      const validLogo = await validateExternalHttpUrl(rawLogoUrl);
      logoUrl = validLogo.toString();
    } catch {
      logoUrl = '';
    }
  }

  const rawRepoUrl = typeof body.repoUrl === 'string' ? body.repoUrl.trim() : '';
  let repoUrl = '';
  if (rawRepoUrl) {
    try {
      const validRepo = await validateExternalHttpUrl(rawRepoUrl);
      repoUrl = validRepo.toString().replace(/\/$/, '');
    } catch (err) {
      res.status(400).json({
        error:
          err instanceof Error
            ? `Repositorio inválido: ${err.message}`
            : 'La URL del repositorio no es válida.',
      });
      return;
    }
  }

  const isOwner = typeof body.isOwner === 'boolean' ? body.isOwner : Boolean(repoUrl);
  const ownerLabel =
    typeof body.ownerLabel === 'string' && body.ownerLabel.trim()
      ? body.ownerLabel.trim().slice(0, 80)
      : isOwner
        ? `${store.settings.ownerFullName} (Propietario)`
        : 'Terceros (Solo gestión)';

  if (name.length < 2) {
    res.status(400).json({ error: 'El nombre de la página debe tener al menos 2 caracteres.' });
    return;
  }

  let validatedUrl: URL;
  try {
    validatedUrl = await validateExternalHttpUrl(rawUrl);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'URL inválida.' });
    return;
  }

  const baseSlug = slugify(name);
  let slug = baseSlug;
  let counter = 2;
  while (store.sites.some((s) => s.slug === slug)) {
    slug = `${baseSlug}-${counter++}`;
  }

  const now = new Date().toISOString();
  const newSite: ManagedSite = {
    id: `site-${crypto.randomUUID().slice(0, 8)}`,
    slug,
    name,
    url: validatedUrl.toString().replace(/\/$/, ''),
    category,
    clientName,
    clientPhone,
    monthlyFeeUsd,
    publishedDate,
    nextBillingDate,
    logoUrl,
    repoUrl,
    isOwner,
    ownerLabel,
    isLocked: false,
    lockReason: 'Bloqueada por falta de mantenimiento',
    lockMessage: 'Esta página web está bloqueada temporalmente por falta de mantenimiento.',
    lockedAt: null,
    operationalStatus: 'operational',
    uptimePercent: 100,
    latencyMs: 120,
    lastHttpCode: 200,
    lastCheckedAt: now,
    monthlyTargetUsd: Math.max(monthlyFeeUsd * 10, 2000),
    createdAt: now,
    healthHistory: [
      {
        id: `hc-${crypto.randomUUID().slice(0, 6)}`,
        checkedAt: now,
        statusCode: 200,
        latencyMs: 120,
        status: 'operational',
        note: 'Registro inicial',
      },
    ],
  };

  store.sites.unshift(newSite);
  saveStore(store);
  res.status(201).json(newSite);
});

// Update managed site
app.patch('/api/sites/:id', requireOwnerAuth, async (req: Request, res: Response) => {
  const site = store.sites.find((s) => s.id === req.params.id);
  if (!site) {
    res.status(404).json({ error: 'Página no encontrada.' });
    return;
  }

  const body = req.body as Record<string, unknown>;
  if (typeof body.name === 'string' && body.name.trim().length >= 2) {
    site.name = body.name.trim().slice(0, 80);
  }
  if (typeof body.url === 'string' && body.url.trim()) {
    try {
      const parsed = await validateExternalHttpUrl(body.url.trim());
      site.url = parsed.toString().replace(/\/$/, '');
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'URL inválida.' });
      return;
    }
  }
  if (VALID_CATEGORIES.includes(body.category as SiteCategory)) {
    site.category = body.category as SiteCategory;
  }
  if (typeof body.clientName === 'string' && body.clientName.trim()) {
    site.clientName = body.clientName.trim().slice(0, 80);
  }
  if (typeof body.clientPhone === 'string') {
    site.clientPhone = body.clientPhone.trim().slice(0, 40) || '—';
  }
  if (typeof body.monthlyFeeUsd === 'number' && Number.isFinite(body.monthlyFeeUsd) && body.monthlyFeeUsd >= 0) {
    site.monthlyFeeUsd = Number(body.monthlyFeeUsd.toFixed(2));
  }
  if (typeof body.publishedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.publishedDate)) {
    site.publishedDate = body.publishedDate;
  }
  if (typeof body.nextBillingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.nextBillingDate)) {
    site.nextBillingDate = body.nextBillingDate;
  }
  if (typeof body.logoUrl === 'string') {
    const trimmedLogo = body.logoUrl.trim();
    if (!trimmedLogo) {
      site.logoUrl = '';
    } else {
      try {
        const validLogo = await validateExternalHttpUrl(trimmedLogo);
        site.logoUrl = validLogo.toString();
      } catch {
        // ignore invalid logo url
      }
    }
  }
  if (typeof body.repoUrl === 'string') {
    const trimmedRepo = body.repoUrl.trim();
    if (!trimmedRepo) {
      site.repoUrl = '';
      if (site.isLocked) {
        site.isLocked = false;
        site.lockedAt = null;
      }
    } else {
      try {
        const validRepo = await validateExternalHttpUrl(trimmedRepo);
        site.repoUrl = validRepo.toString().replace(/\/$/, '');
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? `Repositorio inválido: ${err.message}`
              : 'La URL del repositorio no es válida.',
        });
        return;
      }
    }
  }
  if (typeof body.isOwner === 'boolean') {
    site.isOwner = body.isOwner;
    if (!site.isOwner) {
      site.isLocked = false;
      site.lockedAt = null;
    }
  }
  if (typeof body.ownerLabel === 'string' && body.ownerLabel.trim()) {
    site.ownerLabel = body.ownerLabel.trim().slice(0, 80);
  }

  saveStore(store);
  res.json(site);
});

// Delete managed site
app.delete('/api/sites/:id', requireOwnerAuth, (req: Request, res: Response) => {
  const idx = store.sites.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Página no encontrada.' });
    return;
  }
  store.sites.splice(idx, 1);
  saveStore(store);
  res.json({ deleted: true });
});

// Register monthly payment for a site & advance nextBillingDate by 1 month
app.post('/api/sites/:id/pay-monthly', requireOwnerAuth, (req: Request, res: Response) => {
  const site = store.sites.find((s) => s.id === req.params.id);
  if (!site) {
    res.status(404).json({ error: 'Página no encontrada.' });
    return;
  }
  const body = req.body as { amountUsd?: unknown; note?: unknown };
  const amountUsd =
    typeof body.amountUsd === 'number' && Number.isFinite(body.amountUsd) && body.amountUsd > 0
      ? Number(body.amountUsd.toFixed(2))
      : site.monthlyFeeUsd;

  const payment: MonthlyPaymentRecord = {
    id: `mp-${crypto.randomUUID().slice(0, 8)}`,
    siteId: site.id,
    siteName: site.name,
    amountUsd,
    paidAt: new Date().toISOString(),
    note:
      typeof body.note === 'string' && body.note.trim()
        ? body.note.trim().slice(0, 80)
        : 'Mensualidad cobrada',
  };

  site.nextBillingDate = addOneMonthToDate(site.nextBillingDate);
  store.monthlyPayments.unshift(payment);
  saveStore(store);
  res.status(201).json({ site, payment });
});

// Lock / Unlock site (Strictly enforced for owner sites only)
app.post('/api/sites/:id/toggle-lock', requireOwnerAuth, (req: Request, res: Response) => {
  const site = store.sites.find((s) => s.id === req.params.id);
  if (!site) {
    res.status(404).json({ error: 'Página no encontrada.' });
    return;
  }

  if (!site.isOwner) {
    res.status(403).json({
      error: 'Acción denegada: solo puedes apagar o bloquear páginas de las cuales eres dueño.',
    });
    return;
  }

  const body = req.body as {
    locked?: unknown;
    lockReason?: unknown;
    lockMessage?: unknown;
  };

  const nextLocked = typeof body.locked === 'boolean' ? body.locked : !site.isLocked;
  if (nextLocked && !site.repoUrl) {
    res.status(400).json({
      error:
        'Debes agregar el repositorio de la página en Editar antes de poder bloquearla.',
    });
    return;
  }

  site.isLocked = nextLocked;
  if (typeof body.lockReason === 'string' && body.lockReason.trim()) {
    site.lockReason = body.lockReason.trim().slice(0, 80);
  } else if (nextLocked && !site.lockReason) {
    site.lockReason = 'Bloqueada por falta de mantenimiento';
  }
  if (typeof body.lockMessage === 'string' && body.lockMessage.trim()) {
    site.lockMessage = body.lockMessage.trim().slice(0, 320);
  } else if (nextLocked && !site.lockMessage) {
    site.lockMessage = 'Esta página web está bloqueada temporalmente por falta de mantenimiento.';
  }
  site.lockedAt = nextLocked ? new Date().toISOString() : null;

  saveStore(store);
  res.json(site);
});

// Shared SSRF-safe live HTTP health check helper
async function performSiteHealthCheck(site: ManagedSite): Promise<ManagedSite> {
  const validatedUrl = await validateExternalHttpUrl(site.url);

  const startedAt = Date.now();
  let statusCode: number | null = null;
  let status: OperationalStatus = 'operational';
  let note = 'HTTP 200 OK';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(validatedUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'LpStudio-Monitor/1.0',
      },
    });
    statusCode = response.status;
    const elapsed = Date.now() - startedAt;

    if (statusCode >= 500) {
      status = 'down';
      note = `Error del servidor (${statusCode})`;
    } else if (statusCode >= 400) {
      status = 'degraded';
      note = `Respuesta HTTP ${statusCode}`;
    } else if (elapsed > 1200) {
      status = 'degraded';
      note = `Latencia elevada (${elapsed} ms)`;
    } else {
      status = 'operational';
      note = `HTTP ${statusCode} OK`;
    }
  } catch (err) {
    status = 'down';
    statusCode = null;
    note =
      err instanceof Error && err.name === 'AbortError'
        ? 'Tiempo de espera agotado (>5s)'
        : 'Sin conexión con el servidor destino';
  } finally {
    clearTimeout(timeoutId);
  }

  const latencyMs = Math.max(1, Date.now() - startedAt);
  const now = new Date().toISOString();

  const sample: HealthCheckSample = {
    id: `hc-${crypto.randomUUID().slice(0, 6)}`,
    checkedAt: now,
    statusCode,
    latencyMs,
    status,
    note,
  };

  site.healthHistory = [sample, ...site.healthHistory].slice(0, 20);
  site.latencyMs = latencyMs;
  site.lastHttpCode = statusCode;
  site.operationalStatus = status;
  site.lastCheckedAt = now;

  const healthyCount = site.healthHistory.filter((h) => h.status !== 'down').length;
  site.uptimePercent = Number(((healthyCount / site.healthHistory.length) * 100).toFixed(2));

  return site;
}

// Parallel health check across all registered sites
app.post('/api/sites/health-check-all', requireOwnerAuth, async (_req: Request, res: Response) => {
  await Promise.allSettled(store.sites.map((site) => performSiteHealthCheck(site)));
  saveStore(store);
  res.json({ sites: store.sites });
});

// Real server-side HTTP health check with SSRF protection
app.post('/api/sites/:id/health-check', requireOwnerAuth, async (req: Request, res: Response) => {
  const site = store.sites.find((s) => s.id === req.params.id);
  if (!site) {
    res.status(404).json({ error: 'Página no encontrada.' });
    return;
  }

  try {
    await performSiteHealthCheck(site);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'URL inválida.' });
    return;
  }

  saveStore(store);
  res.json(site);
});

// Create sale record
app.post('/api/sales', requireOwnerAuth, (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  const siteId = typeof body.siteId === 'string' ? body.siteId : '';
  const site = store.sites.find((s) => s.id === siteId);

  const siteName =
    site?.name ||
    (typeof body.siteName === 'string' && body.siteName.trim()
      ? body.siteName.trim().slice(0, 80)
      : '');

  if (!siteName) {
    res.status(400).json({ error: 'Selecciona o indica el proyecto o página web.' });
    return;
  }

  const customerName =
    typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 80) : '';
  const customerEmail =
    typeof body.customerEmail === 'string' ? body.customerEmail.trim().slice(0, 120) : '';
  const productName =
    typeof body.productName === 'string' && body.productName.trim()
      ? body.productName.trim().slice(0, 100)
      : site?.category || 'Proyecto web';
  const projectType =
    typeof body.projectType === 'string' && body.projectType.trim()
      ? body.projectType.trim().slice(0, 50)
      : site?.category || 'Tienda online';
  const amountUsd =
    typeof body.amountUsd === 'number' && Number.isFinite(body.amountUsd) && body.amountUsd > 0
      ? Number(body.amountUsd.toFixed(2))
      : 0;
  const rawPaid =
    typeof body.paidAmountUsd === 'number' && Number.isFinite(body.paidAmountUsd) && body.paidAmountUsd >= 0
      ? Number(body.paidAmountUsd.toFixed(2))
      : amountUsd;

  const paidAmountUsd = Math.min(amountUsd, rawPaid);
  const paymentMethod = VALID_METHODS.includes(body.paymentMethod as PaymentMethod)
    ? (body.paymentMethod as PaymentMethod)
    : 'Binance';

  let status: SaleStatus = VALID_SALE_STATUSES.includes(body.status as SaleStatus)
    ? (body.status as SaleStatus)
    : paidAmountUsd >= amountUsd
      ? 'completed'
      : 'pending';

  if (status === 'completed' && paidAmountUsd < amountUsd) {
    status = 'pending';
  }

  if (customerName.length < 2 || amountUsd <= 0) {
    res.status(400).json({
      error: 'Completa el cliente y un monto total mayor a cero.',
    });
    return;
  }

  const newSale: SaleRecord = {
    id: `sale-${crypto.randomUUID().slice(0, 8)}`,
    siteId: site?.id || 'custom',
    siteName,
    projectType,
    customerName,
    customerEmail,
    productName,
    amountUsd,
    paidAmountUsd,
    paymentMethod,
    status,
    createdAt: new Date().toISOString(),
  };

  store.sales.unshift(newSale);
  saveStore(store);
  res.status(201).json(newSale);
});

// Update sale record (for editing or paying off balance)
app.patch('/api/sales/:id', requireOwnerAuth, (req: Request, res: Response) => {
  const sale = store.sales.find((s) => s.id === req.params.id);
  if (!sale) {
    res.status(404).json({ error: 'Venta no encontrada.' });
    return;
  }

  const body = req.body as Record<string, unknown>;
  if (typeof body.customerName === 'string' && body.customerName.trim().length >= 2) {
    sale.customerName = body.customerName.trim().slice(0, 80);
  }
  if (typeof body.projectType === 'string' && body.projectType.trim()) {
    sale.projectType = body.projectType.trim().slice(0, 50);
  }
  if (typeof body.productName === 'string' && body.productName.trim()) {
    sale.productName = body.productName.trim().slice(0, 100);
  }
  if (typeof body.amountUsd === 'number' && Number.isFinite(body.amountUsd) && body.amountUsd > 0) {
    sale.amountUsd = Number(body.amountUsd.toFixed(2));
  }
  if (typeof body.paidAmountUsd === 'number' && Number.isFinite(body.paidAmountUsd) && body.paidAmountUsd >= 0) {
    sale.paidAmountUsd = Math.min(sale.amountUsd, Number(body.paidAmountUsd.toFixed(2)));
  }
  if (VALID_METHODS.includes(body.paymentMethod as PaymentMethod)) {
    sale.paymentMethod = body.paymentMethod as PaymentMethod;
  }
  if (VALID_SALE_STATUSES.includes(body.status as SaleStatus)) {
    sale.status = body.status as SaleStatus;
    if (sale.status === 'completed') {
      sale.paidAmountUsd = sale.amountUsd;
    }
  } else {
    sale.status = sale.paidAmountUsd >= sale.amountUsd ? 'completed' : 'pending';
  }

  saveStore(store);
  res.json(sale);
});

// Delete sale record
app.delete('/api/sales/:id', requireOwnerAuth, (req: Request, res: Response) => {
  const idx = store.sales.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Venta no encontrada.' });
    return;
  }
  store.sales.splice(idx, 1);
  saveStore(store);
  res.json({ deleted: true });
});

// Public read-only status endpoint so external owned websites can enforce lock state
app.get('/api/public/status/:slug', (req: Request, res: Response) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  const site = store.sites.find((s) => s.slug === req.params.slug);
  if (!site) {
    res.status(404).json({ error: 'Sitio no encontrado' });
    return;
  }
  res.json({
    slug: site.slug,
    name: site.name,
    isLocked: site.isLocked,
    lockReason: site.isLocked ? site.lockReason : null,
    lockMessage: site.isLocked ? site.lockMessage : null,
    lockedAt: site.lockedAt,
    operationalStatus: site.operationalStatus,
  });
});

// Public safe DOM script for external sites (uses textContent only, zero innerHTML)
app.get('/api/public/guard/:slug.js', (req: Request, res: Response) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  const slug = String(req.params.slug || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const hostOrigin = `${req.protocol}://${req.get('host')}`;

  const script = `(function(){
  var slug = ${JSON.stringify(slug)};
  var endpoint = ${JSON.stringify(hostOrigin)} + "/api/public/status/" + encodeURIComponent(slug);
  fetch(endpoint).then(function(r){ return r.ok ? r.json() : null; }).then(function(data){
    if(!data || !data.isLocked) return;
    var overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#0f172a;color:#f8fafc;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,sans-serif;";
    var box = document.createElement("div");
    box.style.cssText = "max-width:460px;width:100%;background:#1e293b;border:1px solid #334155;border-radius:12px;padding:32px;text-align:center;";
    var badge = document.createElement("div");
    badge.style.cssText = "font-size:12px;font-weight:600;color:#f87171;margin-bottom:12px;text-transform:uppercase;letter-spacing:0.06em;";
    badge.textContent = data.lockReason || "Bloqueada por falta de mantenimiento";
    var title = document.createElement("h1");
    title.style.cssText = "font-size:22px;font-weight:700;margin:0 0 12px 0;color:#ffffff;";
    title.textContent = data.name + " — Bloqueada por falta de mantenimiento";
    var msg = document.createElement("p");
    msg.style.cssText = "font-size:15px;line-height:1.6;margin:0;color:#cbd5e1;";
    msg.textContent = data.lockMessage || "Esta página web está bloqueada temporalmente por falta de mantenimiento.";
    box.appendChild(badge);
    box.appendChild(title);
    box.appendChild(msg);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";
  }).catch(function(){});
})();`;

  res.send(script);
});

// Ensure API errors always return JSON rather than HTML
app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message =
    err instanceof Error && err.message
      ? 'Solicitud inválida o error interno del servidor.'
      : 'Error interno del servidor.';
  res.status(500).json({ error: message });
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(
      express.static(distDir, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lp Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Lp Studio server:', err);
  process.exit(1);
});
