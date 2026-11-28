import type { MasterClientsDocument, MasterControlledSite, MasterSiteStatus } from '../types.ts';
import { isSafeHttpUrl } from './formatters.ts';

export const DEFAULT_MASTER_LOCK_MESSAGE = 'Página no disponible por falta de mantenimiento';
const GITHUB_PAT_STORAGE_KEY = 'lp_studio_github_pat_v1';
const GITHUB_OWNER_FALLBACK_KEY = 'lp_studio_github_owner_fallback_v1';
const CLIENTS_FILE_PATH = 'clientes.json';

export interface GitHubEnvConfig {
  owner: string;
  repo: string;
  branch: string;
  ownerFromEnv: boolean;
  repoFromEnv: boolean;
  branchFromEnv: boolean;
}

export function getGitHubConfig(): GitHubEnvConfig {
  const envOwner = (import.meta.env.VITE_GITHUB_OWNER || '').trim();
  const envRepo = (import.meta.env.VITE_GITHUB_REPO || '').trim();
  const envBranch = (import.meta.env.VITE_GITHUB_BRANCH || '').trim();

  let fallbackOwner = '';
  try {
    fallbackOwner = (window.localStorage.getItem(GITHUB_OWNER_FALLBACK_KEY) || '').trim();
  } catch {
    fallbackOwner = '';
  }

  return {
    owner: envOwner || fallbackOwner,
    repo: envRepo || 'proyecto-GT',
    branch: envBranch || 'main',
    ownerFromEnv: Boolean(envOwner),
    repoFromEnv: Boolean(envRepo),
    branchFromEnv: Boolean(envBranch),
  };
}

export function saveLocalOwnerFallback(owner: string): void {
  try {
    const clean = owner.trim();
    if (clean) {
      window.localStorage.setItem(GITHUB_OWNER_FALLBACK_KEY, clean);
    } else {
      window.localStorage.removeItem(GITHUB_OWNER_FALLBACK_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredGitHubPat(): string {
  try {
    return (window.localStorage.getItem(GITHUB_PAT_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveStoredGitHubPat(token: string): void {
  try {
    const clean = token.trim();
    if (clean) {
      window.localStorage.setItem(GITHUB_PAT_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(GITHUB_PAT_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredGitHubPat(): void {
  try {
    window.localStorage.removeItem(GITHUB_PAT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeUtf8Base64(base64: string): string {
  const cleaned = base64.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function createEmptyClientsDocument(): MasterClientsDocument {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    defaultLockMessage: DEFAULT_MASTER_LOCK_MESSAGE,
    clientes: [],
  };
}

function normalizeStatus(value: unknown): MasterSiteStatus {
  if (value === 'apagado' || value === false || value === 'inactive' || value === 'locked') {
    return 'apagado';
  }
  return 'activo';
}

function normalizeControlledSite(
  raw: Record<string, unknown>,
  fallbackMessage: string
): MasterControlledSite | null {
  const businessName = String(raw.businessName || raw.nombre || raw.name || '').trim();
  const url = String(raw.url || raw.link || '').trim();
  if (!businessName || !isSafeHttpUrl(url)) {
    return null;
  }
  const status = normalizeStatus(
    raw.status !== undefined ? raw.status : raw.activo !== undefined ? raw.activo : true
  );
  const lockMessage = String(raw.lockMessage || raw.mensajeBloqueo || '').trim() || fallbackMessage;
  const id =
    String(raw.id || '').trim() ||
    `cli-${Math.random().toString(36).slice(2, 10)}`;
  const updatedAt = String(raw.updatedAt || '').trim() || new Date().toISOString();

  return {
    id,
    businessName: businessName.slice(0, 100),
    url: url.replace(/\/$/, ''),
    status,
    lockMessage,
    updatedAt,
  };
}

export function parseClientsDocument(rawText: string): MasterClientsDocument {
  if (!rawText.trim()) {
    return createEmptyClientsDocument();
  }
  const parsed = JSON.parse(rawText) as unknown;

  if (Array.isArray(parsed)) {
    const items = parsed
      .map((item) =>
        item && typeof item === 'object'
          ? normalizeControlledSite(item as Record<string, unknown>, DEFAULT_MASTER_LOCK_MESSAGE)
          : null
      )
      .filter((item): item is MasterControlledSite => item !== null);
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      defaultLockMessage: DEFAULT_MASTER_LOCK_MESSAGE,
      clientes: items,
    };
  }

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const defaultLockMessage =
      String(obj.defaultLockMessage || obj.mensajeBloqueo || '').trim() ||
      DEFAULT_MASTER_LOCK_MESSAGE;
    const rawList = Array.isArray(obj.clientes)
      ? obj.clientes
      : Array.isArray(obj.sites)
        ? obj.sites
        : [];
    const items = rawList
      .map((item) =>
        item && typeof item === 'object'
          ? normalizeControlledSite(item as Record<string, unknown>, defaultLockMessage)
          : null
      )
      .filter((item): item is MasterControlledSite => item !== null);

    return {
      version: typeof obj.version === 'number' ? obj.version : 1,
      updatedAt: String(obj.updatedAt || '') || new Date().toISOString(),
      defaultLockMessage,
      clientes: items,
    };
  }

  return createEmptyClientsDocument();
}

function buildContentsEndpoint(config: GitHubEnvConfig): string {
  const owner = encodeURIComponent(config.owner.trim());
  const repo = encodeURIComponent(config.repo.trim());
  return `https://api.github.com/repos/${owner}/${repo}/contents/${CLIENTS_FILE_PATH}`;
}

function githubHeaders(pat: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${pat}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function validateGitHubReady(pat: string, config: GitHubEnvConfig): void {
  if (!pat) {
    throw new Error('Pega tu token de GitHub (github_pat_...) en "Configurar Llave de GitHub".');
  }
  if (!config.owner) {
    throw new Error(
      'Falta configurar VITE_GITHUB_OWNER en Vercel o indicar el usuario dueño del repositorio.'
    );
  }
  if (!config.repo) {
    throw new Error('Falta configurar VITE_GITHUB_REPO.');
  }
}

async function readGitHubTechnicalError(res: Response, operation: string): Promise<string> {
  const raw = await res.text().catch(() => '');
  let detail = raw.trim();
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as {
        message?: string;
        errors?: unknown;
        documentation_url?: string;
      };
      const parts: string[] = [];
      if (parsed.message) {
        parts.push(parsed.message);
      }
      if (parsed.errors !== undefined) {
        parts.push(JSON.stringify(parsed.errors));
      }
      if (parsed.documentation_url) {
        parts.push(`(${parsed.documentation_url})`);
      }
      if (parts.length > 0) {
        detail = parts.join(' — ');
      }
    } catch {
      // keep raw response text
    }
  }
  return `GitHub ${operation} · HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}: ${detail || 'Sin mensaje en respuesta'}`;
}

export interface GitHubClientsLoadResult {
  document: MasterClientsDocument;
  sha: string | null;
  createdAutomatically: boolean;
}

async function fetchExistingFileInfo(
  pat: string,
  config: GitHubEnvConfig
): Promise<{ exists: boolean; sha: string | null; rawText: string }> {
  const url = `${buildContentsEndpoint(config)}?ref=${encodeURIComponent(config.branch)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: githubHeaders(pat),
    cache: 'no-store',
  });

  if (res.status === 404) {
    return { exists: false, sha: null, rawText: '' };
  }

  if (!res.ok) {
    throw new Error(await readGitHubTechnicalError(res, 'GET contents/clientes.json'));
  }

  const data = (await res.json()) as {
    sha?: string;
    content?: string;
    download_url?: string;
  };

  let rawText = '';
  if (typeof data.content === 'string' && data.content.length > 0) {
    rawText = decodeUtf8Base64(data.content);
  } else if (data.download_url && isSafeHttpUrl(data.download_url)) {
    const rawRes = await fetch(data.download_url, { cache: 'no-store' });
    if (rawRes.ok) {
      rawText = await rawRes.text();
    }
  }

  return {
    exists: true,
    sha: data.sha || null,
    rawText,
  };
}

export async function loadOrInitClientsFromGitHub(
  pat: string,
  config: GitHubEnvConfig
): Promise<GitHubClientsLoadResult> {
  validateGitHubReady(pat, config);

  const info = await fetchExistingFileInfo(pat, config);
  if (!info.exists) {
    const initialDoc = createEmptyClientsDocument();
    const saved = await saveClientsToGitHub(
      pat,
      config,
      initialDoc,
      'chore: crear clientes.json inicial desde panel privado'
    );
    return {
      document: saved.document,
      sha: saved.sha,
      createdAutomatically: true,
    };
  }

  return {
    document: parseClientsDocument(info.rawText),
    sha: info.sha,
    createdAutomatically: false,
  };
}

export async function saveClientsToGitHub(
  pat: string,
  config: GitHubEnvConfig,
  document: MasterClientsDocument,
  commitMessage?: string
): Promise<{ document: MasterClientsDocument; sha: string }> {
  validateGitHubReady(pat, config);

  // Always run GET first to check if clientes.json exists and obtain its latest sha
  const existing = await fetchExistingFileInfo(pat, config);

  const nextDoc: MasterClientsDocument = {
    version: document.version || 1,
    updatedAt: new Date().toISOString(),
    defaultLockMessage: document.defaultLockMessage.trim() || DEFAULT_MASTER_LOCK_MESSAGE,
    clientes: document.clientes,
  };

  const serialized = `${JSON.stringify(nextDoc, null, 2)}\n`;
  const encodedContent = encodeUtf8Base64(serialized);
  const endpoint = buildContentsEndpoint(config);

  const payload: Record<string, string> = {
    message: commitMessage || `chore: actualizar clientes.json (${nextDoc.clientes.length} páginas)`,
    content: encodedContent,
    branch: config.branch,
  };
  if (existing.exists && existing.sha) {
    payload.sha = existing.sha;
  }

  const res = await fetch(endpoint, {
    method: 'PUT',
    headers: {
      ...githubHeaders(pat),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(await readGitHubTechnicalError(res, 'PUT contents/clientes.json'));
  }

  const data = (await res.json()) as { content?: { sha?: string } };
  return {
    document: nextDoc,
    sha: data.content?.sha || existing.sha || '',
  };
}
