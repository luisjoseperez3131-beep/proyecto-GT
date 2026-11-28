import type {
  AuthState,
  DashboardPayload,
  HealthCheckSample,
  ManagedSite,
  MonthlyPaymentRecord,
  OperationalStatus,
  PaymentMethod,
  SaleRecord,
  SaleStatus,
  SiteCategory,
  StudioSettings,
} from '../types.ts';
import { isSafeHttpUrl } from './formatters.ts';

const LOCAL_STORE_KEY = 'lp_studio_vault_v1';

interface LocalOwnerCredential {
  ownerName: string;
  salt: string;
  passwordHash: string;
  claimedAt: string;
}

interface LocalVaultData {
  ownerCredential: LocalOwnerCredential | null;
  settings: StudioSettings;
  sites: ManagedSite[];
  sales: SaleRecord[];
  monthlyPayments: MonthlyPaymentRecord[];
}

export interface SiteSavePayload {
  id?: string;
  name: string;
  url: string;
  category: SiteCategory;
  clientName: string;
  clientPhone: string;
  monthlyFeeUsd: number;
  publishedDate: string;
  nextBillingDate: string;
  logoUrl: string;
  repoUrl: string;
  isOwner: boolean;
  ownerLabel: string;
}

export interface SaleSavePayload {
  id?: string;
  siteId: string;
  siteName: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  projectType: string;
  amountUsd: number;
  paidAmountUsd: number;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
}

export interface AuthStatusResponse extends AuthState {
  studioName: string;
  ownerFullName: string;
  tagline: string;
}

type BackendMode = 'unknown' | 'server' | 'local';
let backendMode: BackendMode = 'unknown';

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

function createInitialVault(): LocalVaultData {
  return {
    ownerCredential: null,
    settings: {
      ownerFirstName: 'Luis',
      ownerFullName: 'Luis Perez',
      studioName: 'Lp Studio',
      tagline: 'Sic Parvis Magna',
    },
    sites: [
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
          {
            id: 'hc-1',
            checkedAt: isoDaysAgo(0, 14),
            statusCode: 200,
            latencyMs: 138,
            status: 'operational',
            note: 'HTTP 200 OK',
          },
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
          {
            id: 'hc-2',
            checkedAt: isoDaysAgo(0, 13),
            statusCode: 200,
            latencyMs: 115,
            status: 'operational',
            note: 'HTTP 200 OK',
          },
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
          {
            id: 'hc-3',
            checkedAt: isoDaysAgo(0, 12),
            statusCode: 200,
            latencyMs: 192,
            status: 'operational',
            note: 'HTTP 200 OK',
          },
        ],
      },
    ],
    sales: [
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
    ],
    monthlyPayments: [
      {
        id: 'mp-1',
        siteId: 'site-landing-demo',
        siteName: 'Catálogo Web (Demo)',
        amountUsd: 80,
        paidAt: isoDaysAgo(3, 10),
        note: 'Mensualidad cobrada',
      },
    ],
  };
}

function readLocalVault(): LocalVaultData {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) {
      const initial = createInitialVault();
      window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalVaultData>;
    const defaults = createInitialVault();
    return {
      ownerCredential: parsed.ownerCredential ?? null,
      settings: parsed.settings ?? defaults.settings,
      sites: Array.isArray(parsed.sites) ? parsed.sites : defaults.sites,
      sales: Array.isArray(parsed.sales) ? parsed.sales : defaults.sales,
      monthlyPayments: Array.isArray(parsed.monthlyPayments)
        ? parsed.monthlyPayments
        : defaults.monthlyPayments,
    };
  } catch {
    return createInitialVault();
  }
}

function writeLocalVault(data: LocalVaultData): void {
  try {
    window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(byteCount = 16): string {
  const bytes = new Uint8Array(byteCount);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteCount; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

async function hashLocalPasscode(passcode: string, salt: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(passcode),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derived = await window.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: enc.encode(salt),
        iterations: 100_000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(derived));
  }
  // Fallback deterministic mixing only when subtle crypto is unavailable on insecure origins
  let h1 = 0x811c9dc5;
  const input = `${salt}:${passcode}`;
  for (let i = 0; i < input.length; i += 1) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function makeLocalId(prefix: string): string {
  return `${prefix}-${randomHex(4)}`;
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown> | null> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function getAuthStatus(): Promise<AuthStatusResponse> {
  if (backendMode !== 'local') {
    try {
      const res = await fetch('/api/auth/status', { cache: 'no-store' });
      const data = await parseJsonSafe(res);
      if (res.ok && data && typeof data.needsInitialClaim === 'boolean') {
        backendMode = 'server';
        return {
          isAuthenticated: Boolean(data.isAuthenticated),
          needsInitialClaim: Boolean(data.needsInitialClaim),
          usesEnvPasscode: Boolean(data.usesEnvPasscode),
          ownerName: String(data.ownerName || 'Luis Perez'),
          studioName: String(data.studioName || 'Lp Studio'),
          ownerFullName: String(data.ownerFullName || 'Luis Perez'),
          tagline: String(data.tagline || 'Sic Parvis Magna'),
        };
      }
    } catch {
      // Static host / offline fallback below
    }
    backendMode = 'local';
  }

  const vault = readLocalVault();
  return {
    isAuthenticated: false,
    needsInitialClaim: vault.ownerCredential === null,
    usesEnvPasscode: false,
    ownerName: vault.ownerCredential?.ownerName || vault.settings.ownerFullName,
    studioName: vault.settings.studioName,
    ownerFullName: vault.settings.ownerFullName,
    tagline: vault.settings.tagline,
  };
}

export async function claimPasscode(
  ownerName: string,
  passcode: string
): Promise<{ token: string; auth: AuthState }> {
  if (backendMode === 'unknown') {
    await getAuthStatus();
  }

  if (backendMode === 'server') {
    const res = await fetch('/api/auth/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ownerName, passcode }),
    });
    const data = await parseJsonSafe(res);
    if (data) {
      if (!res.ok) {
        throw new Error(String(data.error || 'No se pudo guardar la clave.'));
      }
      return {
        token: String(data.token),
        auth: data.auth as AuthState,
      };
    }
    backendMode = 'local';
  }

  if (passcode.length < 6 || passcode.length > 128) {
    throw new Error('La clave de propietario debe tener entre 6 y 128 caracteres.');
  }
  const vault = readLocalVault();
  if (vault.ownerCredential !== null) {
    throw new Error('La clave de propietario ya fue configurada. Inicia sesión con ella.');
  }

  const cleanOwner = ownerName.trim().slice(0, 60) || vault.settings.ownerFullName;
  const salt = randomHex(16);
  const passwordHash = await hashLocalPasscode(passcode, salt);
  vault.ownerCredential = {
    ownerName: cleanOwner,
    salt,
    passwordHash,
    claimedAt: new Date().toISOString(),
  };
  writeLocalVault(vault);

  return {
    token: `local-session-${randomHex(16)}`,
    auth: {
      isAuthenticated: true,
      needsInitialClaim: false,
      usesEnvPasscode: false,
      ownerName: cleanOwner,
    },
  };
}

export async function loginPasscode(
  passcode: string
): Promise<{ token: string; auth: AuthState }> {
  if (backendMode === 'unknown') {
    await getAuthStatus();
  }

  if (backendMode === 'server') {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const data = await parseJsonSafe(res);
    if (data) {
      if (!res.ok) {
        throw new Error(String(data.error || 'Clave de propietario incorrecta.'));
      }
      return {
        token: String(data.token),
        auth: data.auth as AuthState,
      };
    }
    backendMode = 'local';
  }

  if (!passcode) {
    throw new Error('Ingresa tu clave de propietario.');
  }
  const vault = readLocalVault();
  if (!vault.ownerCredential) {
    throw new Error('Primero configura una clave de propietario inicial.');
  }
  const computed = await hashLocalPasscode(passcode, vault.ownerCredential.salt);
  if (!constantTimeEqual(computed, vault.ownerCredential.passwordHash)) {
    throw new Error('Clave de propietario incorrecta.');
  }

  return {
    token: `local-session-${randomHex(16)}`,
    auth: {
      isAuthenticated: true,
      needsInitialClaim: false,
      usesEnvPasscode: false,
      ownerName: vault.ownerCredential.ownerName,
    },
  };
}

export async function changePasscode(
  token: string | null,
  currentPasscode: string,
  newPasscode: string
): Promise<void> {
  if (backendMode === 'unknown') {
    await getAuthStatus();
  }

  if (backendMode === 'server') {
    const res = await fetch('/api/auth/change-passcode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ currentPasscode, newPasscode }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(String(data?.error || 'No se pudo actualizar la clave.'));
    }
    return;
  }

  const vault = readLocalVault();
  if (vault.ownerCredential) {
    const computed = await hashLocalPasscode(currentPasscode, vault.ownerCredential.salt);
    if (!constantTimeEqual(computed, vault.ownerCredential.passwordHash)) {
      throw new Error('La clave actual es incorrecta.');
    }
  }
  if (newPasscode.length < 6 || newPasscode.length > 128) {
    throw new Error('La nueva clave debe tener entre 6 y 128 caracteres.');
  }
  const salt = randomHex(16);
  const passwordHash = await hashLocalPasscode(newPasscode, salt);
  vault.ownerCredential = {
    ownerName: vault.ownerCredential?.ownerName || vault.settings.ownerFullName,
    salt,
    passwordHash,
    claimedAt: new Date().toISOString(),
  };
  writeLocalVault(vault);
}

function serverHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function fetchDashboardData(token: string): Promise<DashboardPayload> {
  if (backendMode === 'server') {
    const res = await fetch('/api/dashboard', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401) {
      const err = new Error('UNAUTHORIZED');
      throw err;
    }
    if (!res.ok) {
      throw new Error('No se pudo cargar la información del servidor.');
    }
    return (await res.json()) as DashboardPayload;
  }

  const vault = readLocalVault();
  return {
    sites: vault.sites,
    sales: vault.sales,
    monthlyPayments: vault.monthlyPayments,
    settings: vault.settings,
    auth: {
      isAuthenticated: true,
      needsInitialClaim: vault.ownerCredential === null,
      usesEnvPasscode: false,
      ownerName: vault.ownerCredential?.ownerName || vault.settings.ownerFullName,
    },
  };
}

export async function saveStudioSettings(
  token: string | null,
  next: StudioSettings
): Promise<StudioSettings> {
  if (backendMode === 'server') {
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: serverHeaders(token),
      body: JSON.stringify(next),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data) throw new Error(String(data?.error || 'No se pudieron guardar los ajustes.'));
    return data as unknown as StudioSettings;
  }

  const vault = readLocalVault();
  vault.settings = {
    ownerFirstName: next.ownerFirstName.trim() || 'Luis',
    ownerFullName: next.ownerFullName.trim() || 'Luis Perez',
    studioName: next.studioName.trim() || 'Lp Studio',
    tagline: next.tagline.trim() || 'Sic Parvis Magna',
  };
  writeLocalVault(vault);
  return vault.settings;
}

export async function saveManagedSite(
  token: string | null,
  payload: SiteSavePayload
): Promise<ManagedSite> {
  if (backendMode === 'server') {
    const isEdit = Boolean(payload.id);
    const res = await fetch(isEdit ? `/api/sites/${payload.id}` : '/api/sites', {
      method: isEdit ? 'PATCH' : 'POST',
      headers: serverHeaders(token),
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res);
    if (res.status === 401) {
      throw new Error('UNAUTHORIZED:' + String(data?.error || 'Inicia sesión como propietario.'));
    }
    if (!res.ok || !data) {
      throw new Error(String(data?.error || 'No se pudo guardar la página.'));
    }
    return data as unknown as ManagedSite;
  }

  const vault = readLocalVault();
  if (payload.name.trim().length < 2) {
    throw new Error('El nombre de la página debe tener al menos 2 caracteres.');
  }
  if (!isSafeHttpUrl(payload.url)) {
    throw new Error('Ingresa una URL válida que comience con https:// o http://');
  }
  if (payload.repoUrl && !isSafeHttpUrl(payload.repoUrl)) {
    throw new Error('La URL del repositorio debe comenzar con https:// o http://');
  }

  if (payload.id) {
    const idx = vault.sites.findIndex((s) => s.id === payload.id);
    if (idx === -1) throw new Error('Página no encontrada.');
    const existing = vault.sites[idx];
    const cleanRepo = payload.repoUrl.trim().replace(/\/$/, '');
    const updated: ManagedSite = {
      ...existing,
      name: payload.name.trim().slice(0, 80),
      url: payload.url.trim().replace(/\/$/, ''),
      category: payload.category,
      clientName: payload.clientName.trim() || 'Cliente propio',
      clientPhone: payload.clientPhone.trim() || '—',
      monthlyFeeUsd: Number(payload.monthlyFeeUsd) || 0,
      publishedDate: payload.publishedDate,
      nextBillingDate: payload.nextBillingDate,
      logoUrl: payload.logoUrl.trim(),
      repoUrl: cleanRepo,
      isOwner: payload.isOwner,
      ownerLabel: payload.ownerLabel,
      isLocked: !payload.isOwner || !cleanRepo ? false : existing.isLocked,
      lockedAt: !payload.isOwner || !cleanRepo ? null : existing.lockedAt,
    };
    vault.sites[idx] = updated;
    writeLocalVault(vault);
    return updated;
  }

  const baseSlug = slugify(payload.name);
  let slug = baseSlug;
  let counter = 2;
  while (vault.sites.some((s) => s.slug === slug)) {
    slug = `${baseSlug}-${counter++}`;
  }
  const now = new Date().toISOString();
  const created: ManagedSite = {
    id: makeLocalId('site'),
    slug,
    name: payload.name.trim().slice(0, 80),
    url: payload.url.trim().replace(/\/$/, ''),
    category: payload.category,
    clientName: payload.clientName.trim() || 'Cliente propio',
    clientPhone: payload.clientPhone.trim() || '—',
    monthlyFeeUsd: Number(payload.monthlyFeeUsd) || 0,
    publishedDate: payload.publishedDate,
    nextBillingDate: payload.nextBillingDate,
    logoUrl: payload.logoUrl.trim(),
    repoUrl: payload.repoUrl.trim().replace(/\/$/, ''),
    isOwner: payload.isOwner,
    ownerLabel: payload.ownerLabel,
    isLocked: false,
    lockReason: 'Bloqueada por falta de mantenimiento',
    lockMessage: 'Esta página web está bloqueada temporalmente por falta de mantenimiento.',
    lockedAt: null,
    operationalStatus: 'operational',
    uptimePercent: 100,
    latencyMs: 120,
    lastHttpCode: 200,
    lastCheckedAt: now,
    monthlyTargetUsd: Math.max((Number(payload.monthlyFeeUsd) || 0) * 10, 2000),
    createdAt: now,
    healthHistory: [
      {
        id: makeLocalId('hc'),
        checkedAt: now,
        statusCode: 200,
        latencyMs: 120,
        status: 'operational',
        note: 'Registro inicial',
      },
    ],
  };
  vault.sites.unshift(created);
  writeLocalVault(vault);
  return created;
}

export async function deleteManagedSite(token: string | null, siteId: string): Promise<void> {
  if (backendMode === 'server') {
    const res = await fetch(`/api/sites/${siteId}`, {
      method: 'DELETE',
      headers: serverHeaders(token),
    });
    if (!res.ok) throw new Error('No se pudo eliminar la página.');
    return;
  }

  const vault = readLocalVault();
  vault.sites = vault.sites.filter((s) => s.id !== siteId);
  writeLocalVault(vault);
}

export async function paySiteMonthly(
  token: string | null,
  site: ManagedSite
): Promise<{ site: ManagedSite; payment: MonthlyPaymentRecord }> {
  if (backendMode === 'server') {
    const res = await fetch(`/api/sites/${site.id}/pay-monthly`, {
      method: 'POST',
      headers: serverHeaders(token),
      body: JSON.stringify({ amountUsd: site.monthlyFeeUsd }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data) throw new Error(String(data?.error || 'No se pudo registrar la mensualidad.'));
    return data as unknown as { site: ManagedSite; payment: MonthlyPaymentRecord };
  }

  const vault = readLocalVault();
  const idx = vault.sites.findIndex((s) => s.id === site.id);
  if (idx === -1) throw new Error('Página no encontrada.');
  const target = vault.sites[idx];
  const payment: MonthlyPaymentRecord = {
    id: makeLocalId('mp'),
    siteId: target.id,
    siteName: target.name,
    amountUsd: target.monthlyFeeUsd,
    paidAt: new Date().toISOString(),
    note: 'Mensualidad cobrada',
  };
  target.nextBillingDate = addOneMonthToDate(target.nextBillingDate);
  vault.monthlyPayments.unshift(payment);
  writeLocalVault(vault);
  return { site: target, payment };
}

export async function toggleSiteLock(
  token: string | null,
  siteId: string,
  locked: boolean,
  lockReason: string,
  lockMessage: string
): Promise<ManagedSite> {
  if (backendMode === 'server') {
    const res = await fetch(`/api/sites/${siteId}/toggle-lock`, {
      method: 'POST',
      headers: serverHeaders(token),
      body: JSON.stringify({ locked, lockReason, lockMessage }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data) throw new Error(String(data?.error || 'No se pudo cambiar el estado de bloqueo.'));
    return data as unknown as ManagedSite;
  }

  const vault = readLocalVault();
  const idx = vault.sites.findIndex((s) => s.id === siteId);
  if (idx === -1) throw new Error('Página no encontrada.');
  const target = vault.sites[idx];
  if (!target.isOwner) {
    throw new Error(
      'Acción denegada: solo puedes apagar o bloquear páginas de las cuales eres dueño.'
    );
  }
  if (locked && !target.repoUrl) {
    throw new Error(
      'Debes agregar el repositorio de la página en Editar antes de poder bloquearla.'
    );
  }
  target.isLocked = locked;
  target.lockReason = lockReason.trim() || 'Bloqueada por falta de mantenimiento';
  target.lockMessage =
    lockMessage.trim() || 'Esta página web está bloqueada temporalmente por falta de mantenimiento.';
  target.lockedAt = locked ? new Date().toISOString() : null;
  writeLocalVault(vault);
  return target;
}

async function runBrowserHealthProbe(site: ManagedSite): Promise<ManagedSite> {
  const startedAt = performance.now();
  let status: OperationalStatus = 'operational';
  let statusCode: number | null = 200;
  let note = 'Accesible desde navegador';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    await fetch(site.url, { mode: 'no-cors', signal: controller.signal, cache: 'no-store' });
    const elapsed = Math.max(1, Math.round(performance.now() - startedAt));
    if (elapsed > 1500) {
      status = 'degraded';
      note = `Latencia elevada (${elapsed} ms)`;
    }
  } catch (err) {
    status = 'down';
    statusCode = null;
    note =
      err instanceof Error && err.name === 'AbortError'
        ? 'Tiempo de espera agotado (>5s)'
        : 'Sin conexión con el servidor destino';
  } finally {
    clearTimeout(timer);
  }

  const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
  const now = new Date().toISOString();
  const sample: HealthCheckSample = {
    id: makeLocalId('hc'),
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

export async function checkSingleSiteHealth(
  token: string | null,
  siteId: string
): Promise<ManagedSite> {
  if (backendMode === 'server') {
    const res = await fetch(`/api/sites/${siteId}/health-check`, {
      method: 'POST',
      headers: serverHeaders(token),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data) throw new Error(String(data?.error || 'Error al comprobar funcionamiento.'));
    return data as unknown as ManagedSite;
  }

  const vault = readLocalVault();
  const idx = vault.sites.findIndex((s) => s.id === siteId);
  if (idx === -1) throw new Error('Página no encontrada.');
  const updated = await runBrowserHealthProbe(vault.sites[idx]);
  writeLocalVault(vault);
  return updated;
}

export async function checkAllSitesHealth(token: string | null): Promise<ManagedSite[]> {
  if (backendMode === 'server') {
    const res = await fetch('/api/sites/health-check-all', {
      method: 'POST',
      headers: serverHeaders(token),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data) throw new Error(String(data?.error || 'No se pudieron comprobar los sitios.'));
    return (data.sites as ManagedSite[]) || [];
  }

  const vault = readLocalVault();
  await Promise.allSettled(vault.sites.map((site) => runBrowserHealthProbe(site)));
  writeLocalVault(vault);
  return vault.sites;
}

export async function saveSaleRecord(
  token: string | null,
  payload: SaleSavePayload
): Promise<SaleRecord> {
  if (backendMode === 'server') {
    const isEdit = Boolean(payload.id);
    const res = await fetch(isEdit ? `/api/sales/${payload.id}` : '/api/sales', {
      method: isEdit ? 'PATCH' : 'POST',
      headers: serverHeaders(token),
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data) throw new Error(String(data?.error || 'No se pudo guardar la venta.'));
    return data as unknown as SaleRecord;
  }

  const vault = readLocalVault();
  if (payload.id) {
    const idx = vault.sales.findIndex((s) => s.id === payload.id);
    if (idx === -1) throw new Error('Venta no encontrada.');
    const paid =
      payload.status === 'completed'
        ? payload.amountUsd
        : Math.min(payload.amountUsd, payload.paidAmountUsd);
    const updated: SaleRecord = {
      ...vault.sales[idx],
      siteId: payload.siteId,
      siteName: payload.siteName,
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      productName: payload.productName,
      projectType: payload.projectType,
      amountUsd: payload.amountUsd,
      paidAmountUsd: paid,
      paymentMethod: payload.paymentMethod,
      status: payload.status,
    };
    vault.sales[idx] = updated;
    writeLocalVault(vault);
    return updated;
  }

  const paid = Math.min(payload.amountUsd, payload.paidAmountUsd);
  const status =
    payload.status === 'completed' && paid < payload.amountUsd ? 'pending' : payload.status;
  const created: SaleRecord = {
    id: makeLocalId('sale'),
    siteId: payload.siteId,
    siteName: payload.siteName,
    projectType: payload.projectType,
    customerName: payload.customerName,
    customerEmail: payload.customerEmail,
    productName: payload.productName,
    amountUsd: payload.amountUsd,
    paidAmountUsd: paid,
    paymentMethod: payload.paymentMethod,
    status,
    createdAt: new Date().toISOString(),
  };
  vault.sales.unshift(created);
  writeLocalVault(vault);
  return created;
}

export async function deleteSaleRecord(token: string | null, saleId: string): Promise<void> {
  if (backendMode === 'server') {
    const res = await fetch(`/api/sales/${saleId}`, {
      method: 'DELETE',
      headers: serverHeaders(token),
    });
    if (!res.ok) throw new Error('No se pudo eliminar la venta.');
    return;
  }

  const vault = readLocalVault();
  vault.sales = vault.sales.filter((s) => s.id !== saleId);
  writeLocalVault(vault);
}
