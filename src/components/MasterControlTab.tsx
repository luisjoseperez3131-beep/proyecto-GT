import { memo, useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type { MasterClientsDocument, MasterControlledSite, MasterSiteStatus } from '../types.ts';
import { isSafeHttpUrl } from '../utils/formatters.ts';
import {
  clearStoredGitHubPat,
  DEFAULT_MASTER_LOCK_MESSAGE,
  getGitHubConfig,
  getStoredGitHubPat,
  loadOrInitClientsFromGitHub,
  saveClientsToGitHub,
  saveLocalOwnerFallback,
  saveStoredGitHubPat,
} from '../utils/githubClients.ts';

interface MasterControlTabProps {
  onFeedback: (type: 'success' | 'error', text: string) => void;
}

export const MasterControlTab = memo(function MasterControlTab({
  onFeedback,
}: MasterControlTabProps) {
  const [config, setConfig] = useState(() => getGitHubConfig());
  const [savedPat, setSavedPat] = useState(() => getStoredGitHubPat());
  const [patInput, setPatInput] = useState('');
  const [ownerInput, setOwnerInput] = useState(() => getGitHubConfig().owner);
  const [showPat, setShowPat] = useState(false);
  const [connectionOpen, setConnectionOpen] = useState(() => !getStoredGitHubPat());

  const [doc, setDoc] = useState<MasterClientsDocument>({
    version: 1,
    updatedAt: new Date().toISOString(),
    defaultLockMessage: DEFAULT_MASTER_LOCK_MESSAGE,
    clientes: [],
  });
  const [fileSha, setFileSha] = useState<string | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [savingRemote, setSavingRemote] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // New page form state
  const [businessName, setBusinessName] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  const [newStatus, setNewStatus] = useState<MasterSiteStatus>('activo');
  const [lockMessage, setLockMessage] = useState(DEFAULT_MASTER_LOCK_MESSAGE);
  const [formError, setFormError] = useState('');

  // Filter & inline edit
  const [searchQuery, setSearchQuery] = useState('');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingMessageText, setEditingMessageText] = useState('');
  const [busySiteId, setBusySiteId] = useState<string | null>(null);

  const syncFromGitHub = useCallback(
    async (patOverride?: string, cfgOverride?: ReturnType<typeof getGitHubConfig>) => {
      const activePat = (patOverride ?? savedPat).trim();
      const activeConfig = cfgOverride ?? config;
      if (!activePat || !activeConfig.owner) {
        return;
      }
      setLoadingRemote(true);
      setSyncError('');
      try {
        const result = await loadOrInitClientsFromGitHub(activePat, activeConfig);
        setDoc(result.document);
        setLockMessage(result.document.defaultLockMessage || DEFAULT_MASTER_LOCK_MESSAGE);
        setFileSha(result.sha);
        setLastSyncedAt(new Date().toISOString());
        if (result.createdAutomatically) {
          onFeedback('success', 'Se creó clientes.json automáticamente en tu repositorio.');
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'No se pudo conectar con GitHub.';
        setSyncError(msg);
      } finally {
        setLoadingRemote(false);
      }
    },
    [config, onFeedback, savedPat]
  );

  useEffect(() => {
    if (savedPat && config.owner) {
      void syncFromGitHub();
    }
  }, [savedPat, config.owner, syncFromGitHub]);

  async function persistDocument(
    nextDoc: MasterClientsDocument,
    commitMessage: string,
    successNotice: string
  ): Promise<boolean> {
    if (!savedPat) {
      setConnectionOpen(true);
      setSyncError('Primero pega y guarda tu llave de GitHub (github_pat_...) en este dispositivo.');
      return false;
    }
    if (!config.owner) {
      setConnectionOpen(true);
      setSyncError('Indica el usuario dueño del repositorio (VITE_GITHUB_OWNER).');
      return false;
    }

    setSavingRemote(true);
    setSyncError('');
    try {
      const saved = await saveClientsToGitHub(
        savedPat,
        config,
        nextDoc,
        fileSha,
        commitMessage
      );
      setDoc(saved.document);
      setFileSha(saved.sha);
      setLastSyncedAt(new Date().toISOString());
      onFeedback('success', successNotice);
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Error al guardar clientes.json en GitHub.';
      setSyncError(msg);
      onFeedback('error', msg);
      return false;
    } finally {
      setSavingRemote(false);
    }
  }

  async function handleSaveConnection(e: React.FormEvent) {
    e.preventDefault();
    setSyncError('');

    if (!config.ownerFromEnv) {
      saveLocalOwnerFallback(ownerInput);
    }
    const nextConfig = getGitHubConfig();
    setConfig(nextConfig);

    const candidatePat = patInput.trim() || savedPat;
    if (!candidatePat) {
      setSyncError('Pega tu llave personal de GitHub (github_pat_...).');
      return;
    }
    saveStoredGitHubPat(candidatePat);
    setSavedPat(candidatePat);
    setPatInput('');
    setConnectionOpen(false);
    await syncFromGitHub(candidatePat, nextConfig);
    onFeedback('success', 'Llave de GitHub guardada únicamente en este dispositivo.');
  }

  function handleRemovePat() {
    clearStoredGitHubPat();
    setSavedPat('');
    setPatInput('');
    setFileSha(null);
    setSyncError('');
    setConnectionOpen(true);
    onFeedback('success', 'Llave eliminada de este dispositivo.');
  }

  async function handleAddSite(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    const cleanName = businessName.trim();
    const cleanUrl = pageUrl.trim().replace(/\/$/, '');
    const cleanMessage = lockMessage.trim() || DEFAULT_MASTER_LOCK_MESSAGE;

    if (cleanName.length < 2) {
      setFormError('Ingresa el nombre del negocio (ej: Dresli Fashion).');
      return;
    }
    if (!isSafeHttpUrl(cleanUrl)) {
      setFormError('Ingresa una URL válida que comience con https:// o http://');
      return;
    }

    const newSite: MasterControlledSite = {
      id: `cli-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      businessName: cleanName.slice(0, 100),
      url: cleanUrl,
      status: newStatus,
      lockMessage: cleanMessage,
      updatedAt: new Date().toISOString(),
    };

    const nextDoc: MasterClientsDocument = {
      ...doc,
      defaultLockMessage: cleanMessage,
      clientes: [newSite, ...doc.clientes],
    };

    const ok = await persistDocument(
      nextDoc,
      `feat(clientes): agregar ${newSite.businessName} (${newSite.status})`,
      `"${newSite.businessName}" agregada y guardada en clientes.json.`
    );
    if (ok) {
      setBusinessName('');
      setPageUrl('');
      setNewStatus('activo');
    }
  }

  async function handleToggleStatus(site: MasterControlledSite) {
    const nextStatus: MasterSiteStatus = site.status === 'activo' ? 'apagado' : 'activo';
    setBusySiteId(site.id);
    const nextDoc: MasterClientsDocument = {
      ...doc,
      clientes: doc.clientes.map((item) =>
        item.id === site.id
          ? {
              ...item,
              status: nextStatus,
              lockMessage: item.lockMessage || doc.defaultLockMessage || DEFAULT_MASTER_LOCK_MESSAGE,
              updatedAt: new Date().toISOString(),
            }
          : item
      ),
    };

    await persistDocument(
      nextDoc,
      `chore(clientes): ${site.businessName} -> ${nextStatus}`,
      `"${site.businessName}" marcada como ${nextStatus === 'activo' ? 'Activo' : 'Apagado'} en GitHub.`
    );
    setBusySiteId(null);
  }

  async function handleSaveDefaultMessage() {
    const cleanMessage = lockMessage.trim() || DEFAULT_MASTER_LOCK_MESSAGE;
    setLockMessage(cleanMessage);
    const nextDoc: MasterClientsDocument = {
      ...doc,
      defaultLockMessage: cleanMessage,
    };
    await persistDocument(
      nextDoc,
      'chore(clientes): actualizar mensaje de bloqueo predeterminado',
      'Mensaje de bloqueo guardado en clientes.json.'
    );
  }

  async function handleSaveRowMessage(siteId: string) {
    const clean = editingMessageText.trim() || DEFAULT_MASTER_LOCK_MESSAGE;
    setBusySiteId(siteId);
    const nextDoc: MasterClientsDocument = {
      ...doc,
      clientes: doc.clientes.map((item) =>
        item.id === siteId ? { ...item, lockMessage: clean, updatedAt: new Date().toISOString() } : item
      ),
    };
    const ok = await persistDocument(
      nextDoc,
      'chore(clientes): personalizar mensaje de bloqueo',
      'Aviso de bloqueo actualizado en GitHub.'
    );
    setBusySiteId(null);
    if (ok) {
      setEditingMessageId(null);
    }
  }

  async function handleDeleteSite(site: MasterControlledSite) {
    setBusySiteId(site.id);
    const nextDoc: MasterClientsDocument = {
      ...doc,
      clientes: doc.clientes.filter((item) => item.id !== site.id),
    };
    await persistDocument(
      nextDoc,
      `chore(clientes): quitar ${site.businessName}`,
      `"${site.businessName}" eliminada de clientes.json.`
    );
    setBusySiteId(null);
  }

  const filteredClientes = doc.clientes.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.businessName.toLowerCase().includes(q) ||
      item.url.toLowerCase().includes(q)
    );
  });

  const activeCount = doc.clientes.filter((c) => c.status === 'activo').length;
  const lockedCount = doc.clientes.filter((c) => c.status === 'apagado').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Panel Maestro de Control de Páginas
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-mono">
              <GitBranch className="h-3.5 w-3.5" />
              {config.owner || 'sin-usuario'}/{config.repo}
            </span>
            <span aria-hidden="true">·</span>
            <span>Rama {config.branch}</span>
            <span aria-hidden="true">·</span>
            <span>Archivo clientes.json</span>
            {lastSyncedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  Sincronizado
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedPat && config.owner && (
            <button
              type="button"
              disabled={loadingRemote || savingRemote}
              onClick={() => void syncFromGitHub()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#131720] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingRemote ? 'animate-spin' : ''}`} />
              {loadingRemote ? 'Cargando...' : 'Sincronizar'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setConnectionOpen((v) => !v)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131720] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <KeyRound className="h-3.5 w-3.5" />
            {savedPat ? 'Llave GitHub' : 'Conectar GitHub'}
          </button>
        </div>
      </div>

      {/* Discreet GitHub PAT & Vercel Env Config Panel */}
      {connectionOpen && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Conexión segura a GitHub
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Lee <span className="font-mono">VITE_GITHUB_OWNER</span>,{' '}
                <span className="font-mono">VITE_GITHUB_REPO</span> y{' '}
                <span className="font-mono">VITE_GITHUB_BRANCH</span> desde Vercel. Tu token se guarda
                únicamente en el <span className="font-mono">localStorage</span> de este dispositivo.
              </p>
            </div>
            {savedPat && (
              <button
                type="button"
                onClick={handleRemovePat}
                className="text-xs font-medium text-red-600 hover:underline dark:text-red-400"
              >
                Borrar llave guardada
              </button>
            )}
          </div>

          <form onSubmit={handleSaveConnection} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Usuario GitHub {config.ownerFromEnv ? '(Vercel)' : ''}
              </label>
              <input
                type="text"
                value={config.ownerFromEnv ? config.owner : ownerInput}
                disabled={config.ownerFromEnv}
                onChange={(e) => setOwnerInput(e.target.value)}
                placeholder="tu-usuario-github"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-[#0E1117] dark:text-white dark:disabled:bg-slate-900 dark:disabled:text-slate-400"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Repositorio y rama
              </label>
              <div className="mt-1.5 flex h-[34px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0E1117] dark:text-slate-400 truncate">
                {config.repo} · {config.branch}
              </div>
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Llave personal (github_pat_...)
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPat ? 'text' : 'password'}
                  value={patInput}
                  onChange={(e) => setPatInput(e.target.value)}
                  placeholder={savedPat ? 'Llave guardada en este dispositivo' : 'github_pat_...'}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPat((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Mostrar u ocultar llave"
                >
                  {showPat ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-end md:col-span-2">
              <button
                type="submit"
                className="w-full min-h-[34px] rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 whitespace-nowrap"
              >
                Guardar llave
              </button>
            </div>
          </form>
        </section>
      )}

      {syncError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {syncError}
        </div>
      )}

      {/* Add Controlled Page + Lock Message Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/80 dark:bg-[#131720]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Agregar página al control maestro
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {activeCount} activas · {lockedCount} apagadas
          </span>
        </div>

        <form onSubmit={handleAddSite} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nombre del negocio
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => {
                  setBusinessName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Ej: Dresli Fashion"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>

            <div className="md:col-span-5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                URL de la página
              </label>
              <input
                type="url"
                required
                value={pageUrl}
                onChange={(e) => {
                  setPageUrl(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="https://vercel.app"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>

            <div className="md:col-span-3">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Estado inicial
              </span>
              <div className="mt-1.5 flex h-[42px] items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 dark:border-slate-700 dark:bg-[#0E1117]">
                <span
                  className={`text-xs font-semibold ${
                    newStatus === 'activo'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {newStatus === 'activo' ? 'Activo' : 'Apagado'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={newStatus === 'activo'}
                  aria-label="Cambiar estado inicial"
                  onClick={() =>
                    setNewStatus((prev) => (prev === 'activo' ? 'apagado' : 'activo'))
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                    newStatus === 'activo'
                      ? 'bg-emerald-600'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      newStatus === 'activo' ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800/70 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Mensaje de bloqueo
              </label>
              <input
                type="text"
                value={lockMessage}
                onChange={(e) => setLockMessage(e.target.value)}
                placeholder={DEFAULT_MASTER_LOCK_MESSAGE}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 md:col-span-4">
              <button
                type="button"
                disabled={savingRemote || !savedPat}
                onClick={() => void handleSaveDefaultMessage()}
                className="min-h-[42px] rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Guardar aviso
              </button>

              <button
                type="submit"
                disabled={savingRemote}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                {savingRemote ? 'Guardando...' : 'Agregar página'}
              </button>
            </div>
          </div>

          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>
          )}
        </form>
      </section>

      {/* Controlled Pages List */}
      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#131720]">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-4 dark:border-slate-800/70 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Lista de páginas controladas
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cada cambio en el interruptor se guarda automáticamente en clientes.json.
            </p>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar negocio o URL..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white sm:w-60"
            />
          </div>
        </div>

        {filteredClientes.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {doc.clientes.length === 0
                ? 'Aún no hay páginas en clientes.json'
                : 'No hay resultados para esa búsqueda'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {savedPat
                ? 'Agrega una página arriba para crear o actualizar clientes.json en GitHub.'
                : 'Conecta tu llave de GitHub arriba para sincronizar con proyecto-GT.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {filteredClientes.map((site) => {
              const isActivo = site.status === 'activo';
              const isBusy = busySiteId === site.id || savingRemote;
              const safeUrl = isSafeHttpUrl(site.url) ? site.url : '#';
              const isEditingMsg = editingMessageId === site.id;

              return (
                <div
                  key={site.id}
                  className="flex flex-col justify-between gap-4 px-6 py-4 md:flex-row md:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {site.businessName}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs text-blue-600 hover:underline dark:text-blue-400 truncate"
                      >
                        <span className="truncate">{site.url}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>

                    {isEditingMsg ? (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={editingMessageText}
                          onChange={(e) => setEditingMessageText(e.target.value)}
                          className="min-w-[260px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveRowMessage(site.id)}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-slate-950"
                        >
                          Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMessageId(null)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="truncate">
                          Aviso: {site.lockMessage || DEFAULT_MASTER_LOCK_MESSAGE}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMessageId(site.id);
                            setEditingMessageText(site.lockMessage || DEFAULT_MASTER_LOCK_MESSAGE);
                          }}
                          className="text-blue-600 hover:underline dark:text-blue-400 shrink-0"
                        >
                          Editar aviso
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Interactive Status Switch + Delete */}
                  <div className="flex items-center justify-between gap-4 md:justify-end shrink-0">
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-semibold w-14 text-right ${
                          isActivo
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {isActivo ? 'Activo' : 'Apagado'}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        disabled={isBusy}
                        aria-checked={isActivo}
                        aria-label={`Estado de ${site.businessName}`}
                        onClick={() => void handleToggleStatus(site)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:opacity-50 ${
                          isActivo ? 'bg-emerald-600' : 'bg-red-500/80'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            isActivo ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteSite(site)}
                      title="Eliminar página de clientes.json"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:border-slate-800 dark:hover:border-red-900/50 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                      aria-label={`Eliminar ${site.businessName}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
});
