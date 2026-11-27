import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  GitBranch,
  Globe,
  KeyRound,
  Lock,
  Power,
  Settings,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AuthState,
  ManagedSite,
  PaymentMethod,
  SaleRecord,
  SaleStatus,
  SiteCategory,
  StudioSettings,
} from '../types.ts';
import { displayDomain, displayRepoPath, isSafeHttpUrl } from '../utils/formatters.ts';

const CATEGORIES: SiteCategory[] = [
  'Tienda online',
  'E-Commerce',
  'SaaS',
  'Landing Page',
  'Portal Corporativo',
  'Academia / Cursos',
  'Reservas',
];

const PAYMENT_METHODS: PaymentMethod[] = [
  'Binance',
  'Zelle',
  'Transferencia',
  'Tarjeta',
  'Stripe',
  'PayPal',
];

const LOCK_REASONS = [
  'Bloqueada por falta de mantenimiento',
  'Mantenimiento programado',
  'Falta de pago / Mensualidad vencida',
  'Revisión de seguridad',
  'Cierre temporal',
  'Actualización de inventario',
];

/* -------------------------------------------------------------------------- */
/* 1. Owner Auth Modal                                                        */
/* -------------------------------------------------------------------------- */
interface OwnerAuthModalProps {
  open: boolean;
  auth: AuthState;
  onClose: () => void;
  onAuthenticated: (token: string, auth: AuthState) => void;
}

export function OwnerAuthModal({
  open,
  auth,
  onClose,
  onAuthenticated,
}: OwnerAuthModalProps) {
  const [ownerName, setOwnerName] = useState('Luis Perez');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setPasscode('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint = auth.needsInitialClaim ? '/api/auth/claim' : '/api/auth/login';
      const payload = auth.needsInitialClaim ? { ownerName, passcode } : { passcode };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo verificar el acceso.');
        return;
      }
      onAuthenticated(data.token, data.auth);
      onClose();
    } catch {
      setError('Error de conexión con el servidor.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#151922]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {auth.needsInitialClaim
                  ? 'Configurar clave de propietario'
                  : 'Acceso de propietario'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {auth.needsInitialClaim
                  ? 'Protege tus páginas, ventas y apagado remoto.'
                  : 'Ingresa tu clave personal para realizar cambios.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {auth.needsInitialClaim && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nombre del propietario
              </label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {auth.needsInitialClaim ? 'Crea una clave (mín. 6 caracteres)' : 'Clave de propietario'}
            </label>
            <input
              type="password"
              required
              minLength={auth.needsInitialClaim ? 6 : 1}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              autoFocus
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              {submitting
                ? 'Verificando...'
                : auth.needsInitialClaim
                  ? 'Guardar y activar'
                  : 'Entrar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Add / Edit Site Modal                                                   */
/* -------------------------------------------------------------------------- */
interface SiteFormModalProps {
  open: boolean;
  site: ManagedSite | null;
  onClose: () => void;
  onSave: (payload: {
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
  }) => Promise<string | null>;
  onDelete?: (siteId: string) => Promise<void>;
}

export function SiteFormModal({
  open,
  site,
  onClose,
  onSave,
  onDelete,
}: SiteFormModalProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('https://');
  const [category, setCategory] = useState<SiteCategory>('Tienda online');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [monthlyFeeUsd, setMonthlyFeeUsd] = useState('100');
  const [publishedDate, setPublishedDate] = useState('');
  const [nextBillingDate, setNextBillingDate] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [isOwner, setIsOwner] = useState(true);
  const [ownerLabel, setOwnerLabel] = useState('Luis Perez (Propietario)');
  const [copiedGuard, setCopiedGuard] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (open) {
      const today = new Date().toISOString().slice(0, 10);
      const nextMonth = new Date();
      nextMonth.setDate(nextMonth.getDate() + 30);
      const nextMonthStr = nextMonth.toISOString().slice(0, 10);

      if (site) {
        setName(site.name);
        setUrl(site.url);
        setCategory(site.category);
        setClientName(site.clientName);
        setClientPhone(site.clientPhone);
        setMonthlyFeeUsd(String(site.monthlyFeeUsd));
        setPublishedDate(site.publishedDate || today);
        setNextBillingDate(site.nextBillingDate || nextMonthStr);
        setLogoUrl(site.logoUrl || '');
        setRepoUrl(site.repoUrl || '');
        setIsOwner(site.isOwner);
        setOwnerLabel(site.ownerLabel);
      } else {
        setName('');
        setUrl('https://');
        setCategory('Tienda online');
        setClientName('');
        setClientPhone('');
        setMonthlyFeeUsd('100');
        setPublishedDate(today);
        setNextBillingDate(nextMonthStr);
        setLogoUrl('');
        setRepoUrl('');
        setIsOwner(true);
        setOwnerLabel('Luis Perez (Propietario)');
      }
      setCopiedGuard(false);
      setError('');
      setConfirmDelete(false);
    }
  }, [open, site]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSafeHttpUrl(url.trim())) {
      setError('Ingresa una URL válida que comience con https:// o http://');
      return;
    }
    const cleanRepoUrl = repoUrl.trim();
    if (cleanRepoUrl && !isSafeHttpUrl(cleanRepoUrl)) {
      setError('La URL del repositorio debe comenzar con https:// o http://');
      return;
    }
    setError('');
    setSaving(true);
    const errMsg = await onSave({
      id: site?.id,
      name: name.trim(),
      url: url.trim(),
      category,
      clientName: clientName.trim() || 'Cliente propio',
      clientPhone: clientPhone.trim() || '—',
      monthlyFeeUsd: Number(monthlyFeeUsd) || 0,
      publishedDate,
      nextBillingDate,
      logoUrl: logoUrl.trim(),
      repoUrl: cleanRepoUrl,
      isOwner,
      ownerLabel: ownerLabel.trim() || (isOwner ? 'Luis Perez (Propietario)' : 'Terceros'),
    });
    setSaving(false);
    if (errMsg) {
      setError(errMsg);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#151922]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {site ? 'Editar página web' : 'Nueva página web'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Pega el enlace de tu página, datos del cliente, mensualidad y propiedad.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nombre de la página
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Mi Tienda Online"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tipo / Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SiteCategory)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Enlace (URL) de la página web
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://tusitio.vercel.app"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Cliente
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Nombre cliente"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Teléfono
              </label>
              <input
                type="text"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="+58 412 000 0000"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Mensualidad (USD)
              </label>
              <input
                type="number"
                min={0}
                step="1"
                value={monthlyFeeUsd}
                onChange={(e) => setMonthlyFeeUsd(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Fecha de publicación
              </label>
              <input
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Próximo pago de mensualidad
              </label>
              <input
                type="date"
                value={nextBillingDate}
                onChange={(e) => setNextBillingDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              URL de imagen o logo (opcional)
            </label>
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://.../logo.png"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3.5 dark:border-slate-800 dark:bg-[#0E1117]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                    Repositorio de la página (para bloqueo)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Agrega el enlace del repositorio para habilitar el bloqueo por falta de mantenimiento.
                  </p>
                </div>
              </div>
              {repoUrl.trim() && isSafeHttpUrl(repoUrl.trim()) ? (
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                  Vinculado
                </span>
              ) : (
                <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap">
                  Requerido para bloquear
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                URL del repositorio (GitHub, GitLab o Bitbucket)
              </label>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setRepoUrl(val);
                  if (val.trim() && isSafeHttpUrl(val.trim()) && !isOwner) {
                    setIsOwner(true);
                    setOwnerLabel('Luis Perez (Propietario)');
                  }
                }}
                placeholder="https://github.com/luis-perez/mi-pagina"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#151922] dark:text-white"
              />
            </div>

            {site && repoUrl.trim() && isSafeHttpUrl(repoUrl.trim()) && typeof window !== 'undefined' && (
              <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#151922]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                    Script para pegar en el &lt;head&gt; de este repositorio:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const tag = `<script src="${window.location.origin}/api/public/guard/${site.slug}.js" defer></script>`;
                      navigator.clipboard.writeText(tag).then(() => {
                        setCopiedGuard(true);
                        setTimeout(() => setCopiedGuard(false), 1800);
                      });
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    {copiedGuard ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedGuard ? 'Copiado' : 'Copiar script'}
                  </button>
                </div>
                <pre className="mt-1.5 overflow-x-auto font-mono text-[10px] text-slate-600 dark:text-slate-400">
                  {`<script src="${window.location.origin}/api/public/guard/${site.slug}.js" defer></script>`}
                </pre>
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
              <input
                type="checkbox"
                checked={isOwner}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setIsOwner(checked);
                  setOwnerLabel(checked ? 'Luis Perez (Propietario)' : 'Terceros (Solo gestión)');
                }}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">
                  Soy dueño de esta página (habilita Apagar / Bloquear web)
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Necesitas ser propietario y tener el repositorio vinculado para bloquear el acceso desde Lp Studio.
                </p>
              </div>
            </label>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div>
              {site && onDelete && (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onDelete(site.id);
                        onClose();
                      }}
                      className="rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700"
                    >
                      Confirmar eliminación
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar página
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                {saving ? 'Guardando...' : site ? 'Guardar cambios' : 'Agregar página'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Lock / Apagar Web Modal                                                 */
/* -------------------------------------------------------------------------- */
interface LockSiteModalProps {
  open: boolean;
  site: ManagedSite | null;
  onClose: () => void;
  onConfirmLock: (
    siteId: string,
    locked: boolean,
    lockReason: string,
    lockMessage: string
  ) => Promise<string | null>;
  onOpenEditSite?: (site: ManagedSite) => void;
}

export function LockSiteModal({
  open,
  site,
  onClose,
  onConfirmLock,
  onOpenEditSite,
}: LockSiteModalProps) {
  const [lockReason, setLockReason] = useState(LOCK_REASONS[0]);
  const [lockMessage, setLockMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && site) {
      setLockReason(site.lockReason || LOCK_REASONS[0]);
      setLockMessage(
        site.lockMessage ||
          'Esta página web está bloqueada temporalmente por falta de mantenimiento.'
      );
      setError('');
    }
  }, [open, site]);

  if (!open || !site) return null;

  const targetLocked = !site.isLocked;
  const missingRepo = targetLocked && !site.repoUrl;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!site) return;
    setError('');
    setSubmitting(true);
    const errMsg = await onConfirmLock(site.id, targetLocked, lockReason, lockMessage);
    setSubmitting(false);
    if (errMsg) {
      setError(errMsg);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#151922]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                targetLocked ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
              }`}
            >
              {targetLocked ? <Lock className="h-5 w-5" /> : <Power className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {targetLocked ? 'Apagar / Bloquear página' : 'Encender / Desbloquear página'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {site.name} · {displayDomain(site.url)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!site.isOwner ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="h-4 w-4" />
                Bloqueo restringido
              </div>
              <p className="mt-1">
                No figuras como propietario de este sitio. Solo puedes apagar o bloquear las páginas de las cuales eres dueño.
              </p>
            </div>
            {onOpenEditSite && (
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenEditSite(site);
                  }}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                >
                  Ir a Editar
                </button>
              </div>
            )}
          </div>
        ) : missingRepo ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
              <div className="flex items-center gap-2 font-semibold">
                <GitBranch className="h-4 w-4" />
                Repositorio requerido para bloquear
              </div>
              <p className="mt-1 leading-relaxed">
                Antes de bloquear temporalmente esta página, agrega el enlace de su repositorio en la sección <strong>Editar página web</strong>.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Cancelar
              </button>
              {onOpenEditSite && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenEditSite(site);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  Agregar repositorio en Editar
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {targetLocked ? (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Motivo del bloqueo
                  </label>
                  <select
                    value={lockReason}
                    onChange={(e) => setLockReason(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
                  >
                    {LOCK_REASONS.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Mensaje visible para los visitantes
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={lockMessage}
                    onChange={(e) => setLockMessage(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
                  />
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0E1117] dark:text-slate-300">
                La página volverá a quedar activa de inmediato para todos los visitantes.
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-lg px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 disabled:opacity-50 ${
                  targetLocked
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {submitting
                  ? 'Aplicando...'
                  : targetLocked
                    ? 'Confirmar bloqueo'
                    : 'Encender página'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Lock Screen Preview & Integration Modal                                 */
/* -------------------------------------------------------------------------- */
interface LockPreviewModalProps {
  open: boolean;
  site: ManagedSite | null;
  onClose: () => void;
}

export function LockPreviewModal({ open, site, onClose }: LockPreviewModalProps) {
  const [copiedType, setCopiedType] = useState<'script' | 'api' | null>(null);

  if (!open || !site) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const scriptTag = `<script src="${origin}/api/public/guard/${site.slug}.js" defer></script>`;
  const apiUrl = `${origin}/api/public/status/${site.slug}`;

  function copyText(text: string, type: 'script' | 'api') {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1800);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#151922]">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Vista previa de bloqueo e integración
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Conecta este código en tu web para que se apague automáticamente al bloquearla aquí.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="bg-slate-100 p-6 dark:bg-[#0B0D12]">
          <div className="overflow-hidden rounded-xl border border-slate-300 bg-slate-900 text-white dark:border-slate-700">
            <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-slate-400">
              <Globe className="h-3.5 w-3.5 text-slate-500" />
              <span className="font-mono truncate">{site.url}</span>
              <span className="ml-auto font-medium text-red-400">
                {site.isLocked ? 'Apagada actualmente' : 'Vista simulada'}
              </span>
            </div>
            <div className="flex min-h-[200px] flex-col items-center justify-center px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                <Lock className="h-6 w-6" />
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-red-400">
                {site.lockReason || 'Bloqueada por falta de mantenimiento'}
              </p>
              <h4 className="mt-2 text-xl font-bold text-white">
                {site.name} — Bloqueada por falta de mantenimiento
              </h4>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
                {site.lockMessage ||
                  'Esta página web está bloqueada temporalmente por falta de mantenimiento.'}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-200 px-6 py-5 dark:border-slate-800">
          {site.repoUrl && isSafeHttpUrl(site.repoUrl) && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0E1117]">
              <div className="flex items-center gap-2 min-w-0">
                <GitBranch className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="truncate font-mono text-slate-700 dark:text-slate-300">
                  {displayRepoPath(site.repoUrl)}
                </span>
              </div>
              <a
                href={site.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0"
              >
                Abrir repo
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                1. Script automático (pegar en &lt;head&gt; de tu web)
              </span>
              <button
                type="button"
                onClick={() => copyText(scriptTag, 'script')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
              >
                {copiedType === 'script' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedType === 'script' ? 'Copiado' : 'Copiar script'}
              </button>
            </div>
            <pre className="mt-1.5 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0E1117] dark:text-slate-300">
              {scriptTag}
            </pre>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                2. Endpoint JSON de estado
              </span>
              <button
                type="button"
                onClick={() => copyText(apiUrl, 'api')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
              >
                {copiedType === 'api' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedType === 'api' ? 'Copiado' : 'Copiar URL'}
              </button>
            </div>
            <pre className="mt-1.5 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0E1117] dark:text-slate-300">
              GET {apiUrl}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Register / Edit Sale Modal                                              */
/* -------------------------------------------------------------------------- */
interface SaleFormModalProps {
  open: boolean;
  sites: ManagedSite[];
  sale: SaleRecord | null;
  onClose: () => void;
  onSave: (payload: {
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
  }) => Promise<string | null>;
  onDelete?: (saleId: string) => Promise<void>;
}

export function SaleFormModal({
  open,
  sites,
  sale,
  onClose,
  onSave,
  onDelete,
}: SaleFormModalProps) {
  const [siteId, setSiteId] = useState('');
  const [customSiteName, setCustomSiteName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [projectType, setProjectType] = useState('Tienda online');
  const [productName, setProductName] = useState('');
  const [amountUsd, setAmountUsd] = useState('');
  const [paidAmountUsd, setPaidAmountUsd] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Binance');
  const [status, setStatus] = useState<SaleStatus>('completed');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (sale) {
        setSiteId(sale.siteId);
        setCustomSiteName(sale.siteName);
        setCustomerName(sale.customerName);
        setCustomerEmail(sale.customerEmail);
        setProjectType(sale.projectType || 'Tienda online');
        setProductName(sale.productName);
        setAmountUsd(String(sale.amountUsd));
        setPaidAmountUsd(String(sale.paidAmountUsd));
        setPaymentMethod(sale.paymentMethod);
        setStatus(sale.status);
      } else {
        const firstSite = sites[0];
        setSiteId(firstSite?.id || 'custom');
        setCustomSiteName(firstSite?.name || '');
        setCustomerName('');
        setCustomerEmail('');
        setProjectType(firstSite?.category || 'Tienda online');
        setProductName('');
        setAmountUsd('');
        setPaidAmountUsd('');
        setPaymentMethod('Binance');
        setStatus('completed');
      }
      setError('');
    }
  }, [open, sites, sale]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const total = Number(amountUsd);
    const paid = paidAmountUsd === '' ? (status === 'completed' ? total : 0) : Number(paidAmountUsd);
    if (!Number.isFinite(total) || total <= 0) {
      setError('Ingresa un total válido mayor a 0.');
      return;
    }
    if (!Number.isFinite(paid) || paid < 0) {
      setError('El monto pagado no puede ser negativo.');
      return;
    }
    const matchedSite = sites.find((s) => s.id === siteId);
    setError('');
    setSaving(true);
    const errMsg = await onSave({
      id: sale?.id,
      siteId,
      siteName: matchedSite?.name || customSiteName.trim() || 'Proyecto web',
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      productName: productName.trim() || projectType,
      projectType,
      amountUsd: total,
      paidAmountUsd: Math.min(total, paid),
      paymentMethod,
      status,
    });
    setSaving(false);
    if (errMsg) {
      setError(errMsg);
    } else {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#151922]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {sale ? 'Editar registro de venta' : 'Registrar nueva venta'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Registra el total, lo pagado y el método de cobro.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Página / Proyecto
              </label>
              <select
                value={siteId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSiteId(id);
                  const found = sites.find((s) => s.id === id);
                  if (found) {
                    setCustomSiteName(found.name);
                    setProjectType(found.category);
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
                <option value="custom">Otro proyecto externo</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tipo de proyecto
              </label>
              <select
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {siteId === 'custom' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nombre del proyecto
              </label>
              <input
                type="text"
                required
                value={customSiteName}
                onChange={(e) => setCustomSiteName(e.target.value)}
                placeholder="Ej. Tienda Nueva"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Cliente
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nombre del cliente"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Concepto / Servicio
              </label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Ej. Desarrollo tienda online"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Total venta (USD)
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={amountUsd}
                onChange={(e) => {
                  setAmountUsd(e.target.value);
                  if (status === 'completed') setPaidAmountUsd(e.target.value);
                }}
                placeholder="450"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Pagado hasta ahora (USD)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={paidAmountUsd}
                onChange={(e) => setPaidAmountUsd(e.target.value)}
                placeholder="450"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Método de pago
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Estado
              </label>
              <select
                value={status}
                onChange={(e) => {
                  const next = e.target.value as SaleStatus;
                  setStatus(next);
                  if (next === 'completed' && amountUsd) {
                    setPaidAmountUsd(amountUsd);
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              >
                <option value="completed">Pagado</option>
                <option value="pending">Pendiente</option>
                <option value="refunded">Reembolsado</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <div>
              {sale && onDelete && (
                <button
                  type="button"
                  onClick={async () => {
                    await onDelete(sale.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eliminar
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                {saving ? 'Guardando...' : sale ? 'Guardar cambios' : 'Registrar venta'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Studio Settings Modal ("Ajustes" from video)                            */
/* -------------------------------------------------------------------------- */
interface SettingsModalProps {
  open: boolean;
  settings: StudioSettings;
  auth: AuthState;
  authToken: string | null;
  onClose: () => void;
  onSaveSettings: (next: StudioSettings) => Promise<string | null>;
  onOpenAuth: () => void;
}

export function SettingsModal({
  open,
  settings,
  auth,
  authToken,
  onClose,
  onSaveSettings,
  onOpenAuth,
}: SettingsModalProps) {
  const [ownerFirstName, setOwnerFirstName] = useState(settings.ownerFirstName);
  const [ownerFullName, setOwnerFullName] = useState(settings.ownerFullName);
  const [studioName, setStudioName] = useState(settings.studioName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [showPassChange, setShowPassChange] = useState(false);
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passError, setPassError] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    if (open) {
      setOwnerFirstName(settings.ownerFirstName);
      setOwnerFullName(settings.ownerFullName);
      setStudioName(settings.studioName);
      setTagline(settings.tagline);
      setError('');
      setShowPassChange(false);
      setCurrentPasscode('');
      setNewPasscode('');
      setPassMsg('');
      setPassError('');
    }
  }, [open, settings]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const err = await onSaveSettings({
      ownerFirstName: ownerFirstName.trim() || 'Luis',
      ownerFullName: ownerFullName.trim() || 'Luis Perez',
      studioName: studioName.trim() || 'Lp Studio',
      tagline: tagline.trim() || 'Sic Parvis Magna',
    });
    setSaving(false);
    if (err) setError(err);
    else onClose();
  }

  async function handlePasscodeChange() {
    setPassError('');
    setPassMsg('');
    if (newPasscode.length < 6) {
      setPassError('La nueva clave debe tener al menos 6 caracteres.');
      return;
    }
    setChangingPass(true);
    try {
      const res = await fetch('/api/auth/change-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ currentPasscode, newPasscode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPassError(data.error || 'No se pudo actualizar la clave.');
        return;
      }
      setPassMsg('Clave de ingreso actualizada correctamente.');
      setCurrentPasscode('');
      setNewPasscode('');
      setShowPassChange(false);
    } catch {
      setPassError('Error de conexión con el servidor.');
    } finally {
      setChangingPass(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#151922]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Ajustes</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personalización del estudio y seguridad
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Saludo (Hola ...)
              </label>
              <input
                type="text"
                value={ownerFirstName}
                onChange={(e) => setOwnerFirstName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Firma (By ...)
              </label>
              <input
                type="text"
                value={ownerFullName}
                onChange={(e) => setOwnerFullName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Nombre del estudio
            </label>
            <input
              type="text"
              value={studioName}
              onChange={(e) => setStudioName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Frase del panel principal
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0E1117]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-slate-900 dark:text-white">
                  Clave de ingreso al panel
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {auth.usesEnvPasscode
                    ? 'Configurada mediante variable de entorno'
                    : auth.isAuthenticated
                      ? 'Protegido con clave personal'
                      : 'Sesión bloqueada'}
                </div>
              </div>
              {!auth.isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-slate-900"
                >
                  {auth.needsInitialClaim ? 'Crear clave' : 'Iniciar sesión'}
                </button>
              ) : (
                !auth.usesEnvPasscode && (
                  <button
                    type="button"
                    onClick={() => setShowPassChange((v) => !v)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#151922] dark:text-slate-200"
                  >
                    {showPassChange ? 'Ocultar' : 'Cambiar clave'}
                  </button>
                )
              )}
            </div>

            {showPassChange && (
              <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
                <input
                  type="password"
                  value={currentPasscode}
                  onChange={(e) => setCurrentPasscode(e.target.value)}
                  placeholder="Clave actual"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#151922] dark:text-white"
                />
                <input
                  type="password"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  placeholder="Nueva clave (mín. 6 caracteres)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#151922] dark:text-white"
                />
                {passError && <p className="text-[11px] text-red-500">{passError}</p>}
                <button
                  type="button"
                  disabled={changingPass}
                  onClick={handlePasscodeChange}
                  className="w-full rounded-lg bg-slate-900 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900"
                >
                  {changingPass ? 'Actualizando...' : 'Actualizar clave'}
                </button>
              </div>
            )}

            {passMsg && <p className="mt-2 text-[11px] text-emerald-500">{passMsg}</p>}
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cerrar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              {saving ? 'Guardando...' : 'Guardar ajustes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
