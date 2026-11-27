import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Activity,
  Bell,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  Plus,
  Power,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { IntroSplash } from './components/IntroSplash.tsx';
import { LpUnchartedLogo } from './components/LpUnchartedLogo.tsx';
import {
  LockPreviewModal,
  LockSiteModal,
  OwnerAuthModal,
  SaleFormModal,
  SettingsModal,
  SiteFormModal,
} from './components/SiteModals.tsx';
import {
  LockBadge,
  OperationalBadge,
  OwnershipBadge,
  SaleStatusBadge,
} from './components/StatusIndicator.tsx';
import type {
  AuthState,
  DashboardPayload,
  ManagedSite,
  MonthlyPaymentRecord,
  PaymentMethod,
  SaleRecord,
  SaleStatus,
  SiteCategory,
  StudioSettings,
} from './types.ts';
import {
  daysUntilDate,
  displayDomain,
  exportSalesToCsv,
  formatBillingCountdown,
  formatShortDate,
  formatUsd,
  getGreetingByHour,
  isSafeHttpUrl,
} from './utils/formatters.ts';

type NavTab = 'principal' | 'resumen' | 'paginas' | 'ventas';

const NAV_TABS: { id: NavTab; label: string }[] = [
  { id: 'principal', label: 'Principal' },
  { id: 'resumen', label: 'Resumen' },
  { id: 'paginas', label: 'Mis páginas' },
  { id: 'ventas', label: 'Ventas' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('principal');
  const [darkMode, setDarkMode] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [sites, setSites] = useState<ManagedSite[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [monthlyPayments, setMonthlyPayments] = useState<MonthlyPaymentRecord[]>([]);
  const [settings, setSettings] = useState<StudioSettings>({
    ownerFirstName: 'Luis',
    ownerFullName: 'Luis Perez',
    studioName: 'Lp Studio',
    tagline: 'Sic Parvis Magna',
  });
  const [auth, setAuth] = useState<AuthState>({
    isAuthenticated: false,
    needsInitialClaim: false,
    usesEnvPasscode: false,
    ownerName: 'Luis Perez',
  });
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [showIntro, setShowIntro] = useState(true);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  // Entry gate state
  const [gatePasscode, setGatePasscode] = useState('');
  const [gateConfirm, setGateConfirm] = useState('');
  const [gateShowPass, setGateShowPass] = useState(false);
  const [gateError, setGateError] = useState('');
  const [gateSubmitting, setGateSubmitting] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Filters
  const [siteSearch, setSiteSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState<'all' | 'active' | 'locked' | 'owned'>('all');
  const [saleSearch, setSaleSearch] = useState('');
  const [saleYearFilter, setSaleYearFilter] = useState<string>('all');

  // Interactive states
  const [checkingSiteIds, setCheckingSiteIds] = useState<Record<string, boolean>>({});
  const [payingSiteIds, setPayingSiteIds] = useState<Record<string, boolean>>({});

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [siteModalOpen, setSiteModalOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<ManagedSite | null>(null);
  const [lockModalSite, setLockModalSite] = useState<ManagedSite | null>(null);
  const [previewModalSite, setPreviewModalSite] = useState<ManagedSite | null>(null);
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const showFeedback = useCallback((type: 'success' | 'error', text: string) => {
    setFeedbackBanner({ type, text });
  }, []);

  useEffect(() => {
    if (!feedbackBanner) return;
    const t = setTimeout(() => setFeedbackBanner(null), 4000);
    return () => clearTimeout(t);
  }, [feedbackBanner]);

  const checkAuthStatus = useCallback(async () => {
    setAuthChecking(true);
    try {
      const headers: Record<string, string> = {};
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/auth/status', { headers });
      if (res.ok) {
        const data = (await res.json()) as AuthState & {
          studioName?: string;
          ownerFullName?: string;
          tagline?: string;
        };
        setAuth({
          isAuthenticated: data.isAuthenticated,
          needsInitialClaim: data.needsInitialClaim,
          usesEnvPasscode: data.usesEnvPasscode,
          ownerName: data.ownerName,
        });
        setSettings((prev) => ({
          ...prev,
          studioName: data.studioName || prev.studioName,
          ownerFullName: data.ownerFullName || prev.ownerFullName,
          tagline: data.tagline || prev.tagline,
        }));
      }
    } catch {
      // ignore transient boot error
    } finally {
      setAuthChecking(false);
    }
  }, [authToken]);

  const fetchDashboard = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setAuthToken(null);
        setAuth((prev) => ({ ...prev, isAuthenticated: false }));
        return;
      }
      if (!res.ok) {
        throw new Error('No se pudo cargar la información del servidor.');
      }
      const data = (await res.json()) as DashboardPayload;
      setSites(data.sites);
      setSales(data.sales);
      setMonthlyPayments(data.monthlyPayments || []);
      if (data.settings) setSettings(data.settings);
      setAuth(data.auth);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Error inesperado al cargar los datos.'
      );
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  useEffect(() => {
    if (authToken) {
      fetchDashboard();
    }
  }, [authToken, fetchDashboard]);

  async function handleGateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGateError('');

    if (auth.needsInitialClaim) {
      if (gatePasscode.length < 6) {
        setGateError('La clave debe tener al menos 6 caracteres.');
        return;
      }
      if (gatePasscode !== gateConfirm) {
        setGateError('Las claves no coinciden.');
        return;
      }
    }

    setGateSubmitting(true);
    try {
      const endpoint = auth.needsInitialClaim ? '/api/auth/claim' : '/api/auth/login';
      const payload = auth.needsInitialClaim
        ? { ownerName: settings.ownerFullName || 'Luis Perez', passcode: gatePasscode }
        : { passcode: gatePasscode };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setGateError(data.error || 'Clave incorrecta.');
        return;
      }
      setGatePasscode('');
      setGateConfirm('');
      setAuth(data.auth);
      setAuthToken(data.token);
    } catch {
      setGateError('Error de conexión con el servidor.');
    } finally {
      setGateSubmitting(false);
    }
  }

  function requireAuthOrRun(action: () => void) {
    if (!auth.isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    action();
  }

  function authHeaders(): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    return headers;
  }

  async function handleSaveSite(payload: {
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
    isOwner: boolean;
    ownerLabel: string;
  }): Promise<string | null> {
    const isEdit = Boolean(payload.id);
    const endpoint = isEdit ? `/api/sites/${payload.id}` : '/api/sites';
    const method = isEdit ? 'PATCH' : 'POST';

    try {
      const res = await fetch(endpoint, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.status === 401) {
        setAuth((prev) => ({ ...prev, isAuthenticated: false }));
        setAuthToken(null);
        setAuthModalOpen(true);
        return data.error || 'Inicia sesión como propietario.';
      }
      if (!res.ok) {
        return data.error || 'No se pudo guardar la página.';
      }
      if (isEdit) {
        setSites((prev) => prev.map((s) => (s.id === data.id ? data : s)));
        showFeedback('success', `Página "${data.name}" actualizada.`);
      } else {
        setSites((prev) => [data, ...prev]);
        showFeedback('success', `Página "${data.name}" agregada a ${settings.studioName}.`);
      }
      return null;
    } catch {
      return 'Error de conexión con el servidor.';
    }
  }

  async function handleDeleteSite(siteId: string) {
    if (!auth.isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch(`/api/sites/${siteId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) {
        showFeedback('error', 'No se pudo eliminar la página.');
        return;
      }
      setSites((prev) => prev.filter((s) => s.id !== siteId));
      showFeedback('success', 'Página eliminada correctamente.');
    } catch {
      showFeedback('error', 'Error de conexión al eliminar.');
    }
  }

  async function handlePayMonthly(site: ManagedSite) {
    if (!auth.isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    setPayingSiteIds((prev) => ({ ...prev, [site.id]: true }));
    try {
      const res = await fetch(`/api/sites/${site.id}/pay-monthly`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ amountUsd: site.monthlyFeeUsd }),
      });
      const data = await res.json();
      if (!res.ok) {
        showFeedback('error', data.error || 'No se pudo registrar la mensualidad.');
        return;
      }
      setSites((prev) => prev.map((s) => (s.id === data.site.id ? data.site : s)));
      setMonthlyPayments((prev) => [data.payment, ...prev]);
      showFeedback(
        'success',
        `Mensualidad de ${site.name} registrada. Próximo pago: ${formatShortDate(
          data.site.nextBillingDate
        )}.`
      );
    } catch {
      showFeedback('error', 'Error de conexión al registrar pago.');
    } finally {
      setPayingSiteIds((prev) => ({ ...prev, [site.id]: false }));
    }
  }

  async function handleToggleLock(
    siteId: string,
    locked: boolean,
    lockReason: string,
    lockMessage: string
  ): Promise<string | null> {
    try {
      const res = await fetch(`/api/sites/${siteId}/toggle-lock`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ locked, lockReason, lockMessage }),
      });
      const data = await res.json();
      if (!res.ok) {
        return data.error || 'No se pudo cambiar el estado de bloqueo.';
      }
      setSites((prev) => prev.map((s) => (s.id === data.id ? data : s)));
      showFeedback(
        'success',
        data.isLocked
          ? `"${data.name}" apagada y bloqueada correctamente.`
          : `"${data.name}" encendida y activa nuevamente.`
      );
      return null;
    } catch {
      return 'Error de conexión con el servidor.';
    }
  }

  async function handleCheckSiteHealth(siteId: string) {
    if (!auth.isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    setCheckingSiteIds((prev) => ({ ...prev, [siteId]: true }));
    try {
      const res = await fetch(`/api/sites/${siteId}/health-check`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        showFeedback('error', data.error || 'Error al comprobar funcionamiento.');
        return;
      }
      setSites((prev) => prev.map((s) => (s.id === data.id ? data : s)));
      showFeedback(
        'success',
        `Funcionamiento de "${data.name}": ${data.latencyMs} ms (${
          data.lastHttpCode ? `HTTP ${data.lastHttpCode}` : 'Sin respuesta'
        }).`
      );
    } catch {
      showFeedback('error', 'No se pudo ejecutar la comprobación.');
    } finally {
      setCheckingSiteIds((prev) => ({ ...prev, [siteId]: false }));
    }
  }

  async function handleSaveSale(payload: {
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
  }): Promise<string | null> {
    const isEdit = Boolean(payload.id);
    const endpoint = isEdit ? `/api/sales/${payload.id}` : '/api/sales';
    const method = isEdit ? 'PATCH' : 'POST';

    try {
      const res = await fetch(endpoint, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        return data.error || 'No se pudo guardar la venta.';
      }
      if (isEdit) {
        setSales((prev) => prev.map((s) => (s.id === data.id ? data : s)));
        showFeedback('success', 'Registro de venta actualizado.');
      } else {
        setSales((prev) => [data, ...prev]);
        showFeedback('success', `Venta registrada en ${data.siteName}.`);
      }
      return null;
    } catch {
      return 'Error de conexión con el servidor.';
    }
  }

  async function handleDeleteSale(saleId: string) {
    if (!auth.isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch(`/api/sales/${saleId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) {
        showFeedback('error', 'No se pudo eliminar la venta.');
        return;
      }
      setSales((prev) => prev.filter((s) => s.id !== saleId));
      showFeedback('success', 'Venta eliminada del historial.');
    } catch {
      showFeedback('error', 'Error de conexión al eliminar venta.');
    }
  }

  async function handleSaveSettings(next: StudioSettings): Promise<string | null> {
    if (!auth.isAuthenticated) {
      setAuthModalOpen(true);
      return 'Inicia sesión para guardar ajustes.';
    }
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify(next),
      });
      const data = await res.json();
      if (!res.ok) return data.error || 'No se pudieron guardar los ajustes.';
      setSettings(data);
      showFeedback('success', 'Ajustes del estudio actualizados.');
      return null;
    } catch {
      return 'Error de conexión al guardar ajustes.';
    }
  }

  // Computed analytics matching the video screens
  const analytics = useMemo(() => {
    const activeSites = sites.filter((s) => !s.isLocked);
    const lockedSites = sites.filter((s) => s.isLocked);
    const monthlyRecurringUsd = activeSites.reduce((sum, s) => sum + (s.monthlyFeeUsd || 0), 0);

    const overdueSites = activeSites.filter((s) => daysUntilDate(s.nextBillingDate) < 0);
    const upcomingSites = activeSites
      .filter((s) => {
        const days = daysUntilDate(s.nextBillingDate);
        return days >= 0 && days <= 14;
      })
      .sort((a, b) => daysUntilDate(a.nextBillingDate) - daysUntilDate(b.nextBillingDate));

    const thisWeekCount = activeSites.filter((s) => {
      const days = daysUntilDate(s.nextBillingDate);
      return days <= 7;
    }).length;

    const now = new Date();
    const currentMonthPrefix = now.toISOString().slice(0, 7);
    const collectedMonthlyThisMonth = monthlyPayments
      .filter((m) => m.paidAt.startsWith(currentMonthPrefix))
      .reduce((sum, m) => sum + m.amountUsd, 0);
    const collectedSalesThisMonth = sales
      .filter((s) => s.createdAt.startsWith(currentMonthPrefix) && s.status !== 'refunded')
      .reduce((sum, s) => sum + s.paidAmountUsd, 0);
    const collectedThisMonthUsd = collectedMonthlyThisMonth + collectedSalesThisMonth;

    const validSales = sales.filter((s) => s.status !== 'refunded');
    const totalSoldUsd = validSales.reduce((sum, s) => sum + s.amountUsd, 0);
    const totalCollectedSalesUsd = validSales.reduce((sum, s) => sum + s.paidAmountUsd, 0);
    const pendingSales = validSales.filter(
      (s) => s.amountUsd - s.paidAmountUsd > 0.01 || s.status === 'pending'
    );
    const pendingSalesUsd = pendingSales.reduce(
      (sum, s) => sum + Math.max(0, s.amountUsd - s.paidAmountUsd),
      0
    );
    const avgTicketUsd = validSales.length > 0 ? totalSoldUsd / validSales.length : 0;

    return {
      activeSites,
      lockedSites,
      monthlyRecurringUsd,
      overdueSites,
      upcomingSites,
      thisWeekCount,
      collectedThisMonthUsd,
      totalSoldUsd,
      totalCollectedSalesUsd,
      pendingSales,
      pendingSalesUsd,
      avgTicketUsd,
      totalSalesCount: validSales.length,
    };
  }, [sites, sales, monthlyPayments]);

  const filteredSites = useMemo(() => {
    const q = siteSearch.trim().toLowerCase();
    return sites.filter((s) => {
      if (siteFilter === 'active' && s.isLocked) return false;
      if (siteFilter === 'locked' && !s.isLocked) return false;
      if (siteFilter === 'owned' && !s.isOwner) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.clientName.toLowerCase().includes(q) ||
        s.url.toLowerCase().includes(q)
      );
    });
  }, [sites, siteSearch, siteFilter]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const s of sales) {
      years.add(s.createdAt.slice(0, 4));
    }
    return Array.from(years).sort().reverse();
  }, [sales]);

  const filteredSales = useMemo(() => {
    const q = saleSearch.trim().toLowerCase();
    return sales.filter((s) => {
      if (saleYearFilter !== 'all' && !s.createdAt.startsWith(saleYearFilter)) return false;
      if (!q) return true;
      return (
        s.siteName.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.productName.toLowerCase().includes(q)
      );
    });
  }, [sales, saleSearch, saleYearFilter]);

  const introLayer = (
    <AnimatePresence>
      {showIntro && (
        <IntroSplash
          studioName={settings.studioName}
          ownerFullName={settings.ownerFullName}
          tagline={settings.tagline}
          onComplete={handleIntroComplete}
        />
      )}
    </AnimatePresence>
  );

  if (authChecking) {
    return (
      <>
        {introLayer}
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900 dark:bg-[#0B0D12] dark:text-slate-100">
          <div className="flex items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span>Cargando {settings.studioName}...</span>
          </div>
        </div>
      </>
    );
  }

  if (!auth.isAuthenticated || !authToken) {
    return (
      <>
        {introLayer}
        <div className="relative flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10 text-slate-900 transition-colors duration-150 dark:bg-[#0B0D12] dark:text-slate-100">
          <button
            type="button"
            onClick={() => setDarkMode((v) => !v)}
            title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#161B24] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800/80 dark:bg-[#131720]">
            <div className="flex items-center gap-3">
              <LpUnchartedLogo size="md" className="shrink-0" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {settings.studioName}
                </span>
                <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                By {settings.ownerFullName} · <span className="italic">{settings.tagline}</span>
              </p>
            </div>
          </div>

          <div className="mt-7">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {auth.needsInitialClaim ? 'Configura tu clave de ingreso' : 'Acceso al panel'}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {auth.needsInitialClaim
                ? 'Crea tu clave personal antes de entrar. Se solicitará cada vez que abras este panel.'
                : 'Ingresa tu clave personal para administrar tus páginas, ventas y bloqueos.'}
            </p>
          </div>

          <form onSubmit={handleGateSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {auth.needsInitialClaim ? 'Nueva clave de ingreso (mín. 6 caracteres)' : 'Clave de ingreso'}
              </label>
              <div className="relative mt-1.5">
                <input
                  type={gateShowPass ? 'text' : 'password'}
                  required
                  minLength={auth.needsInitialClaim ? 6 : 1}
                  value={gatePasscode}
                  onChange={(e) => setGatePasscode(e.target.value)}
                  placeholder="••••••••"
                  autoFocus
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setGateShowPass((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Mostrar u ocultar clave"
                >
                  {gateShowPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {auth.needsInitialClaim && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Confirmar clave de ingreso
                </label>
                <input
                  type={gateShowPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={gateConfirm}
                  onChange={(e) => setGateConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
                />
              </div>
            )}

            {gateError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                {gateError}
              </div>
            )}

            <button
              type="submit"
              disabled={gateSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {gateSubmitting
                ? 'Verificando...'
                : auth.needsInitialClaim
                  ? 'Guardar clave y entrar'
                  : 'Entrar al panel'}
            </button>
          </form>
        </div>
      </div>
      </>
    );
  }

  return (
    <>
      {introLayer}
      <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-150 dark:bg-[#0B0D12] dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#0F1218]/95">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-3">
          {/* Brand Left Zone */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('principal')}
              className="shrink-0 rounded-full transition-transform hover:scale-105 focus:outline-none"
              aria-label="Ir a Principal"
            >
              <LpUnchartedLogo size="md" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap">
                  {settings.studioName}
                </span>
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                By {settings.ownerFullName} · GESTIÓN DE SOFTWARE
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                Sincronizado · se guarda automáticamente
              </p>
            </div>
          </div>

          {/* Nav Tabs + Utility Icons Right Zone */}
          <div className="flex flex-wrap items-center gap-3">
            <nav
              className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#161B24]"
              aria-label="Secciones del panel"
            >
              {NAV_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#242B38] dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {/* Utility Controls: Privacy Eye, Theme Sun/Moon, Alerts Bell, Settings, Owner Auth */}
            <div className="relative flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPrivacyMode((v) => !v)}
                title={privacyMode ? 'Mostrar montos' : 'Ocultar montos'}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#161B24] dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {privacyMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((v) => !v)}
                title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#161B24] dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen((v) => !v)}
                  title="Alertas de cobro"
                  className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#161B24] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Bell className="h-4 w-4" />
                  {(analytics.overdueSites.length > 0 || analytics.upcomingSites.length > 0) && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-500" />
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-800 dark:bg-[#151922]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        Alertas de cobro
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotificationsOpen(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-3 space-y-2 text-xs">
                      {analytics.overdueSites.length === 0 &&
                      analytics.upcomingSites.length === 0 ? (
                        <p className="text-slate-500 dark:text-slate-400">
                          Todas tus mensualidades están al día.
                        </p>
                      ) : (
                        <>
                          {analytics.overdueSites.map((s) => (
                            <div
                              key={s.id}
                              className="rounded-lg bg-red-500/10 p-2 text-red-700 dark:text-red-300"
                            >
                              <div className="font-semibold">{s.name}</div>
                              <div>{formatBillingCountdown(s.nextBillingDate)}</div>
                            </div>
                          ))}
                          {analytics.upcomingSites.map((s) => (
                            <div
                              key={s.id}
                              className="rounded-lg bg-slate-100 p-2 text-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
                            >
                              <div className="font-semibold">{s.name}</div>
                              <div>Vence {formatBillingCountdown(s.nextBillingDate)}</div>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSettingsModalOpen(true)}
                title="Ajustes del panel"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#161B24] dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Settings className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthToken(null);
                  setSites([]);
                  setSales([]);
                  setMonthlyPayments([]);
                  setAuth((prev) => ({ ...prev, isAuthenticated: false }));
                }}
                title="Bloquear panel y salir"
                className="flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#161B24] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto w-full max-w-[1360px] space-y-6 px-5 py-7">

        {/* Action Feedback Banner */}
        {feedbackBanner && (
          <div
            className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-xs font-medium ${
              feedbackBanner.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
            }`}
          >
            <span>{feedbackBanner.text}</span>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="rounded p-1 hover:bg-black/10"
              aria-label="Cerrar aviso"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-6">
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131720]" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131720]"
                />
              ))}
            </div>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center dark:border-red-900/50 dark:bg-[#131720]">
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">{loadError}</p>
            <button
              type="button"
              onClick={fetchDashboard}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-white dark:text-slate-900"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <>
            {/* ============================================================ */}
            {/* TAB 1: PRINCIPAL                                             */}
            {/* ============================================================ */}
            {activeTab === 'principal' && (
              <div className="space-y-5">
                {/* Hero Greeting Card matching video */}
                <section className="rounded-2xl border border-slate-200 bg-white p-8 md:p-11 dark:border-slate-800/80 dark:bg-[#131720]">
                  <div className="flex items-center gap-3.5">
                    <LpUnchartedLogo size="lg" className="shrink-0" />
                    <span className="font-display text-base font-semibold text-slate-700 dark:text-slate-300">
                      {settings.studioName}
                    </span>
                  </div>

                  <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
                    Hola {settings.ownerFirstName}!
                  </h1>

                  <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
                    {settings.studioName} está listo para facturar y controlar tus sitios
                  </p>

                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    <span className="italic font-medium text-slate-700 dark:text-slate-200">
                      By {settings.ownerFullName}
                    </span>{' '}
                    — {settings.tagline}
                  </p>

                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    {getGreetingByHour()}, {analytics.thisWeekCount}{' '}
                    {analytics.thisWeekCount === 1
                      ? 'cobro vence esta semana.'
                      : 'cobros vencen esta semana.'}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        requireAuthOrRun(() => {
                          setEditingSale(null);
                          setSaleModalOpen(true);
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Registrar una venta
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('paginas')}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#191E29] dark:text-slate-200 dark:hover:bg-[#222836] whitespace-nowrap shrink-0"
                    >
                      Ver mis páginas
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('resumen')}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#191E29] dark:text-slate-200 dark:hover:bg-[#222836] whitespace-nowrap shrink-0"
                    >
                      Ver resumen
                    </button>
                  </div>
                </section>

                {/* 4 KPI Strip below Hero */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Páginas activas
                    </div>
                    <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {analytics.activeSites.length}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Ingreso mensual
                    </div>
                    <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatUsd(analytics.monthlyRecurringUsd, privacyMode)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Cobros vencidos
                    </div>
                    <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {analytics.overdueSites.length}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Por cobrar en ventas
                    </div>
                    <div className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatUsd(analytics.pendingSalesUsd, privacyMode)}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 2: RESUMEN                                               */}
            {/* ============================================================ */}
            {activeTab === 'resumen' && (
              <div className="space-y-5">
                {/* 5 KPI Strip */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Sitios publicados
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {sites.length}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {analytics.activeSites.length} activas · {analytics.lockedSites.length} suspendidas
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Ingreso mensual recurrente
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatUsd(analytics.monthlyRecurringUsd, privacyMode)}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Suma de mensualidades de sitios activos
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Mensualidades vencidas
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {analytics.overdueSites.length}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {analytics.overdueSites.length === 0 ? 'Todo al día' : 'Pendiente de cobro'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Cobrado este mes
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatUsd(analytics.collectedThisMonthUsd, privacyMode)}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Mensualidades + abonos de ventas
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Saldo pendiente de ventas
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatUsd(analytics.pendingSalesUsd, privacyMode)}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {analytics.pendingSales.length} proyectos
                    </p>
                  </div>
                </section>

                {/* Panel 1: Mensualidades vencidas */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/80 dark:bg-[#131720]">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Mensualidades vencidas
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Sitios activos cuya fecha de próximo pago ya pasó. Desde aquí puedes registrar el pago o suspender el sitio.
                  </p>

                  {analytics.overdueSites.length === 0 ? (
                    <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-5 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0E1117] dark:text-slate-400">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      <span>No hay mensualidades vencidas.</span>
                    </div>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <th className="py-2.5 pr-4">Sitio</th>
                            <th className="px-4 py-2.5">Cliente</th>
                            <th className="px-4 py-2.5">Vencimiento</th>
                            <th className="px-4 py-2.5 text-right">Mensualidad</th>
                            <th className="py-2.5 pl-4 text-right">Acciones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {analytics.overdueSites.map((site) => (
                            <tr key={site.id}>
                              <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                                {site.name}
                              </td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                {site.clientName}
                              </td>
                              <td className="px-4 py-3 font-medium text-red-600 dark:text-red-400">
                                {formatBillingCountdown(site.nextBillingDate)}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                                {formatUsd(site.monthlyFeeUsd, privacyMode)}
                              </td>
                              <td className="py-3 pl-4 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={Boolean(payingSiteIds[site.id])}
                                    onClick={() => handlePayMonthly(site)}
                                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                  >
                                    Registrar pago
                                  </button>
                                  {site.isOwner && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        requireAuthOrRun(() => setLockModalSite(site))
                                      }
                                      className="rounded-lg border border-red-200 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-500/20 dark:border-red-900/50 dark:text-red-400"
                                    >
                                      Suspender
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* Panel 2: Próximos cobros (14 días) */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/80 dark:bg-[#131720]">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Próximos cobros (14 días)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Mensualidades que vencen pronto.
                  </p>

                  {analytics.upcomingSites.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0E1117] dark:text-slate-400">
                      No hay cobros programados en los próximos 14 días.
                    </div>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <th className="py-2.5 pr-4">Sitio</th>
                            <th className="px-4 py-2.5">Cliente</th>
                            <th className="px-4 py-2.5">Vence</th>
                            <th className="px-4 py-2.5 text-right">Mensualidad</th>
                            <th className="py-2.5 pl-4 text-right"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {analytics.upcomingSites.map((site) => (
                            <tr key={site.id}>
                              <td className="py-3.5 pr-4 font-semibold text-slate-900 dark:text-white">
                                {site.name}
                              </td>
                              <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">
                                {site.clientName}
                              </td>
                              <td className="px-4 py-3.5 font-medium text-amber-600 dark:text-amber-400 tabular-nums">
                                {formatBillingCountdown(site.nextBillingDate)}
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                                {formatUsd(site.monthlyFeeUsd, privacyMode)}
                              </td>
                              <td className="py-3.5 pl-4 text-right">
                                <button
                                  type="button"
                                  disabled={Boolean(payingSiteIds[site.id])}
                                  onClick={() => handlePayMonthly(site)}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#191E29] dark:text-slate-200 dark:hover:bg-[#222836] whitespace-nowrap"
                                >
                                  {payingSiteIds[site.id] ? 'Guardando...' : 'Registrar pago'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* Panel 3: Ventas con saldo pendiente */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800/80 dark:bg-[#131720]">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Ventas con saldo pendiente
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Proyectos vendidos que aún no se han pagado completos.
                  </p>

                  {analytics.pendingSales.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0E1117] dark:text-slate-400">
                      Ninguna venta con saldo pendiente.
                    </div>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <th className="py-2.5 pr-4">Proyecto</th>
                            <th className="px-4 py-2.5">Cliente</th>
                            <th className="px-4 py-2.5 text-right">Total</th>
                            <th className="px-4 py-2.5 text-right">Pagado</th>
                            <th className="px-4 py-2.5 text-right">Pendiente</th>
                            <th className="py-2.5 pl-4 text-right"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {analytics.pendingSales.map((sale) => (
                            <tr key={sale.id}>
                              <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                                {sale.siteName}
                              </td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                {sale.customerName}
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                {formatUsd(sale.amountUsd, privacyMode)}
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                {formatUsd(sale.paidAmountUsd, privacyMode)}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-semibold text-amber-600 tabular-nums dark:text-amber-400">
                                {formatUsd(sale.amountUsd - sale.paidAmountUsd, privacyMode)}
                              </td>
                              <td className="py-3 pl-4 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    requireAuthOrRun(() => {
                                      setEditingSale(sale);
                                      setSaleModalOpen(true);
                                    })
                                  }
                                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                  Actualizar abono
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 3: MIS PÁGINAS (3-COLUMN CARDS GRID)                     */}
            {/* ============================================================ */}
            {activeTab === 'paginas' && (
              <div className="space-y-5">
                {/* Header & Filter Bar */}
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="flex items-baseline gap-2.5">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Mis páginas
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {filteredSites.length} de {sites.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={siteFilter}
                      onChange={(e) =>
                        setSiteFilter(e.target.value as 'all' | 'active' | 'locked' | 'owned')
                      }
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#131720] dark:text-slate-200"
                    >
                      <option value="all">Todas</option>
                      <option value="active">Activas</option>
                      <option value="locked">Apagadas / Bloqueadas</option>
                      <option value="owned">Solo las que soy dueño</option>
                    </select>

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="search"
                        value={siteSearch}
                        onChange={(e) => setSiteSearch(e.target.value)}
                        placeholder="Buscar página o cliente..."
                        className="w-56 rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#131720] dark:text-white"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        requireAuthOrRun(() => {
                          setEditingSite(null);
                          setSiteModalOpen(true);
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Nueva página
                    </button>
                  </div>
                </div>

                {/* Cards Grid */}
                {filteredSites.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-[#131720]">
                    <Globe className="mx-auto h-8 w-8 text-slate-400" />
                    <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                      No hay páginas para mostrar
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Agrega el enlace de tu primera página web para administrarla aquí.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        requireAuthOrRun(() => {
                          setEditingSite(null);
                          setSiteModalOpen(true);
                        })
                      }
                      className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-white dark:text-slate-950"
                    >
                      Agregar página
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {filteredSites.map((site) => {
                      const safeHref = isSafeHttpUrl(site.url) ? site.url : '#';
                      const isChecking = Boolean(checkingSiteIds[site.id]);
                      const isPaying = Boolean(payingSiteIds[site.id]);
                      const initials = site.name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() || '')
                        .join('');

                      return (
                        <article
                          key={site.id}
                          className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#131720]"
                        >
                          <div>
                            {/* Top URL bar */}
                            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 text-[11px] dark:border-slate-800/70">
                              <a
                                href={safeHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 font-mono text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 truncate"
                              >
                                <span className="truncate">{site.url}</span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleCheckSiteHealth(site.id)}
                                  disabled={isChecking}
                                  title="Comprobar funcionamiento en vivo"
                                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                >
                                  <RefreshCw
                                    className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPreviewModalSite(site)}
                                  title="Código de bloqueo e integración"
                                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Visual Logo / Preview Box */}
                            <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden border-b border-slate-100 bg-slate-900 dark:border-slate-800/70 dark:bg-[#0B0D12]">
                              {site.logoUrl && isSafeHttpUrl(site.logoUrl) ? (
                                <img
                                  src={site.logoUrl}
                                  alt={site.name}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex flex-col items-center justify-center px-6 text-center">
                                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/80 font-display text-2xl font-bold tracking-tight text-white">
                                    {initials || 'LP'}
                                  </div>
                                  <span className="mt-2.5 font-mono text-[11px] text-slate-400">
                                    {displayDomain(site.url)}
                                  </span>
                                </div>
                              )}

                              {site.isLocked && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 px-5 text-center backdrop-blur-[2px]">
                                  <Lock className="h-6 w-6 text-red-400" />
                                  <span className="mt-2 text-xs font-semibold text-white">
                                    {site.lockReason || 'Bloqueada por falta de mantenimiento'}
                                  </span>
                                  <span className="mt-1 line-clamp-2 max-w-[260px] text-[11px] leading-relaxed text-red-300">
                                    {site.lockMessage ||
                                      'Esta página web está bloqueada temporalmente por falta de mantenimiento.'}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Card Info */}
                            <div className="p-5">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                                  {site.name}
                                </h3>
                                <LockBadge isLocked={site.isLocked} />
                              </div>

                              <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                                <OperationalBadge status={site.operationalStatus} />
                                <span className="font-mono tabular-nums">{site.latencyMs} ms</span>
                                <span aria-hidden="true">·</span>
                                <OwnershipBadge isOwner={site.isOwner} />
                              </div>

                              <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                                <div className="flex items-center justify-between gap-2">
                                  <span>Cliente: {site.clientName}</span>
                                  <span className="font-mono text-[11px]">{site.clientPhone}</span>
                                </div>
                                <div>Tipo: {site.category}</div>
                              </div>

                              <div className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800/70">
                                <div className="flex items-baseline justify-between">
                                  <span className="text-xs text-slate-500 dark:text-slate-400">
                                    Mensualidad
                                  </span>
                                  <span className="font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                                    {formatUsd(site.monthlyFeeUsd, privacyMode)}
                                  </span>
                                </div>
                                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                                  <span>Publicado: {formatShortDate(site.publishedDate)}</span>
                                  <span>Próximo pago: {formatShortDate(site.nextBillingDate)}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Card Footer 4 Action Buttons */}
                          <div className="grid grid-cols-4 gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800/70">
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-center rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                            >
                              Visitar
                            </a>

                            <button
                              type="button"
                              disabled={isPaying}
                              onClick={() => handlePayMonthly(site)}
                              className="flex items-center justify-center rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                            >
                              {isPaying ? '...' : 'Pagar'}
                            </button>

                            <button
                              type="button"
                              disabled={!site.isOwner}
                              onClick={() => requireAuthOrRun(() => setLockModalSite(site))}
                              title={
                                site.isOwner
                                  ? site.isLocked
                                    ? 'Encender página'
                                    : 'Apagar / bloquear página'
                                  : 'Solo el propietario puede apagar esta web'
                              }
                              className={`flex items-center justify-center rounded-lg border px-2 py-1.5 text-xs font-medium whitespace-nowrap ${
                                !site.isOwner
                                  ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
                                  : site.isLocked
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400'
                                    : 'border-red-500/30 bg-red-500/10 text-red-700 hover:bg-red-500/20 dark:text-red-400'
                              }`}
                            >
                              {!site.isOwner
                                ? 'Solo dueño'
                                : site.isLocked
                                  ? 'Encender'
                                  : 'Apagar web'}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                requireAuthOrRun(() => {
                                  setEditingSite(site);
                                  setSiteModalOpen(true);
                                })
                              }
                              className="flex items-center justify-center rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                            >
                              Editar
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* TAB 4: VENTAS                                                */}
            {/* ============================================================ */}
            {activeTab === 'ventas' && (
              <div className="space-y-5">
                {/* 5 KPI Cards matching video */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Proyectos vendidos
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {analytics.totalSalesCount}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Histórico
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total vendido
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatUsd(analytics.totalSoldUsd, privacyMode)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Ganado
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatUsd(analytics.totalCollectedSalesUsd, privacyMode)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Por cobrar
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatUsd(analytics.pendingSalesUsd, privacyMode)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Ticket promedio
                    </div>
                    <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatUsd(analytics.avgTicketUsd, privacyMode)}
                    </div>
                  </div>
                </section>

                {/* Sales Table Panel */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#131720]">
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-200 px-6 py-4 lg:flex-row lg:items-center dark:border-slate-800">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Registro de ventas
                    </h2>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <select
                        value={saleYearFilter}
                        onChange={(e) => setSaleYearFilter(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0E1117] dark:text-slate-200"
                      >
                        <option value="all">Todos los años</option>
                        {availableYears.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>

                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="search"
                          value={saleSearch}
                          onChange={(e) => setSaleSearch(e.target.value)}
                          placeholder="Buscar proyecto o cliente..."
                          className="w-52 rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0E1117] dark:text-white"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={filteredSales.length === 0}
                        onClick={() => exportSalesToCsv(filteredSales)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        Exportar CSV
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          requireAuthOrRun(() => {
                            setEditingSale(null);
                            setSaleModalOpen(true);
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Registrar venta
                      </button>
                    </div>
                  </div>

                  {filteredSales.length === 0 ? (
                    <div className="p-12 text-center">
                      <CreditCard className="mx-auto h-8 w-8 text-slate-400" />
                      <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                        No hay ventas registradas
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Registra tu primera venta o ajusta los filtros de búsqueda.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <th className="px-6 py-3.5">Fecha</th>
                            <th className="px-4 py-3.5">Proyecto</th>
                            <th className="px-4 py-3.5">Cliente</th>
                            <th className="px-4 py-3.5">Tipo</th>
                            <th className="px-4 py-3.5">Método</th>
                            <th className="px-4 py-3.5 text-right">Total</th>
                            <th className="px-4 py-3.5 text-right">Pagado</th>
                            <th className="px-4 py-3.5">Estado</th>
                            <th className="px-6 py-3.5 text-right"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {filteredSales.map((sale) => (
                            <tr
                              key={sale.id}
                              className="hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                            >
                              <td className="px-6 py-3.5 text-slate-500 tabular-nums whitespace-nowrap dark:text-slate-400">
                                {formatShortDate(sale.createdAt)}
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap dark:text-white">
                                {sale.siteName}
                              </td>
                              <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                                {sale.customerName}
                              </td>
                              <td className="px-4 py-3.5 text-slate-500 dark:text-slate-400">
                                {sale.projectType}
                              </td>
                              <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                                {sale.paymentMethod}
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap dark:text-white">
                                {formatUsd(sale.amountUsd, privacyMode)}
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap dark:text-white">
                                {formatUsd(sale.paidAmountUsd, privacyMode)}
                              </td>
                              <td className="px-4 py-3.5">
                                <SaleStatusBadge status={sale.status} />
                              </td>
                              <td className="px-6 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    requireAuthOrRun(() => {
                                      setEditingSale(sale);
                                      setSaleModalOpen(true);
                                    })
                                  }
                                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                  Editar
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <OwnerAuthModal
        open={authModalOpen}
        auth={auth}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(token, nextAuth) => {
          setAuthToken(token);
          setAuth(nextAuth);
          showFeedback('success', `Bienvenido, ${nextAuth.ownerName}.`);
        }}
      />

      <SettingsModal
        open={settingsModalOpen}
        settings={settings}
        auth={auth}
        authToken={authToken}
        onClose={() => setSettingsModalOpen(false)}
        onSaveSettings={handleSaveSettings}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <SiteFormModal
        open={siteModalOpen}
        site={editingSite}
        onClose={() => {
          setSiteModalOpen(false);
          setEditingSite(null);
        }}
        onSave={handleSaveSite}
        onDelete={handleDeleteSite}
      />

      <LockSiteModal
        open={Boolean(lockModalSite)}
        site={lockModalSite}
        onClose={() => setLockModalSite(null)}
        onConfirmLock={handleToggleLock}
      />

      <LockPreviewModal
        open={Boolean(previewModalSite)}
        site={previewModalSite}
        onClose={() => setPreviewModalSite(null)}
      />

      <SaleFormModal
        open={saleModalOpen}
        sites={sites}
        sale={editingSale}
        onClose={() => {
          setSaleModalOpen(false);
          setEditingSale(null);
        }}
        onSave={handleSaveSale}
        onDelete={handleDeleteSale}
      />
      </div>
    </>
  );
}
