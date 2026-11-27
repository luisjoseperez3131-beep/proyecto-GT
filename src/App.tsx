import {
  Suspense,
  lazy,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Bell,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { IntroSplash } from './components/IntroSplash.tsx';
import { LpUnchartedLogo } from './components/LpUnchartedLogo.tsx';
import { PrincipalTab } from './components/PrincipalTab.tsx';
import type {
  AuthState,
  DashboardAnalytics,
  DashboardPayload,
  ManagedSite,
  MonthlyPaymentRecord,
  PaymentMethod,
  SaleRecord,
  SaleStatus,
  SiteCategory,
  StudioSettings,
} from './types.ts';
import { daysUntilDate, formatBillingCountdown, formatShortDate } from './utils/formatters.ts';

const loadResumenTab = () =>
  import('./components/ResumenTab.tsx').then((m) => ({ default: m.ResumenTab }));
const loadSitesTab = () =>
  import('./components/SitesTab.tsx').then((m) => ({ default: m.SitesTab }));
const loadSalesTab = () =>
  import('./components/SalesTab.tsx').then((m) => ({ default: m.SalesTab }));
const loadSiteModals = () => import('./components/SiteModals.tsx');

const ResumenTab = lazy(loadResumenTab);
const SitesTab = lazy(loadSitesTab);
const SalesTab = lazy(loadSalesTab);

const OwnerAuthModal = lazy(() =>
  loadSiteModals().then((m) => ({ default: m.OwnerAuthModal }))
);
const SettingsModal = lazy(() =>
  loadSiteModals().then((m) => ({ default: m.SettingsModal }))
);
const SiteFormModal = lazy(() =>
  loadSiteModals().then((m) => ({ default: m.SiteFormModal }))
);
const LockSiteModal = lazy(() =>
  loadSiteModals().then((m) => ({ default: m.LockSiteModal }))
);
const LockPreviewModal = lazy(() =>
  loadSiteModals().then((m) => ({ default: m.LockPreviewModal }))
);
const SaleFormModal = lazy(() =>
  loadSiteModals().then((m) => ({ default: m.SaleFormModal }))
);

type NavTab = 'principal' | 'resumen' | 'paginas' | 'ventas';

const NAV_TABS: { id: NavTab; label: string }[] = [
  { id: 'principal', label: 'Principal' },
  { id: 'resumen', label: 'Resumen' },
  { id: 'paginas', label: 'Mis páginas' },
  { id: 'ventas', label: 'Ventas' },
];

function TabSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131720]"
          />
        ))}
      </div>
      <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131720]" />
    </div>
  );
}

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
  const [authBootError, setAuthBootError] = useState('');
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

  const deferredSiteSearch = useDeferredValue(siteSearch);
  const deferredSaleSearch = useDeferredValue(saleSearch);

  // Interactive states
  const [checkingSiteIds, setCheckingSiteIds] = useState<Record<string, boolean>>({});
  const [checkingAll, setCheckingAll] = useState(false);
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
    setAuthBootError('');
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetch('/api/auth/status', { cache: 'no-store' });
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
          setAuthChecking(false);
          return;
        }
      } catch {
        // retry once on cold start
      }
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 450));
      }
    }
    setAuthBootError('No se pudo verificar el estado de acceso. Reintenta en unos segundos.');
    setAuthChecking(false);
  }, []);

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
    void checkAuthStatus();
  }, [checkAuthStatus]);

  useEffect(() => {
    if (authToken) {
      void fetchDashboard();
    }
  }, [authToken, fetchDashboard]);

  async function handleGateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGateError('');

    if (authBootError) {
      await checkAuthStatus();
      return;
    }

    if (auth.needsInitialClaim) {
      if (gatePasscode.length < 6) {
        setGateError('La clave debe tener al menos 6 caracteres.');
        return;
      }
      if (gatePasscode !== gateConfirm) {
        setGateError('Las claves no coinciden.');
        return;
      }
    } else if (!gatePasscode) {
      setGateError('Ingresa tu clave de ingreso.');
      return;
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
      const rawText = await res.text();
      let data: { error?: string; token?: string; auth?: AuthState } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        setGateError(`Respuesta inesperada del servidor (HTTP ${res.status}).`);
        return;
      }
      if (!res.ok || !data.token || !data.auth) {
        if (res.status === 409) {
          await checkAuthStatus();
        }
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

  const requireAuthOrRun = useCallback(
    (action: () => void) => {
      if (!auth.isAuthenticated) {
        setAuthModalOpen(true);
        return;
      }
      action();
    },
    [auth.isAuthenticated]
  );

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    return headers;
  }, [authToken]);

  const handleSaveSite = useCallback(
    async (payload: {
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
    }): Promise<string | null> => {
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
    },
    [authHeaders, settings.studioName, showFeedback]
  );

  const handleDeleteSite = useCallback(
    async (siteId: string) => {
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
    },
    [auth.isAuthenticated, authHeaders, showFeedback]
  );

  const handlePayMonthly = useCallback(
    async (site: ManagedSite) => {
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
    },
    [auth.isAuthenticated, authHeaders, showFeedback]
  );

  const handleToggleLock = useCallback(
    async (
      siteId: string,
      locked: boolean,
      lockReason: string,
      lockMessage: string
    ): Promise<string | null> => {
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
            ? `"${data.name}" apagada y bloqueada por falta de mantenimiento.`
            : `"${data.name}" encendida y activa nuevamente.`
        );
        return null;
      } catch {
        return 'Error de conexión con el servidor.';
      }
    },
    [authHeaders, showFeedback]
  );

  const handleCheckSiteHealth = useCallback(
    async (siteId: string) => {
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
    },
    [auth.isAuthenticated, authHeaders, showFeedback]
  );

  const handleCheckAllHealth = useCallback(async () => {
    if (!auth.isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    setCheckingAll(true);
    try {
      const res = await fetch('/api/sites/health-check-all', {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        showFeedback('error', data.error || 'No se pudieron comprobar los sitios.');
        return;
      }
      if (Array.isArray(data.sites)) {
        setSites(data.sites);
        showFeedback('success', `Se comprobó el funcionamiento de ${data.sites.length} páginas.`);
      }
    } catch {
      showFeedback('error', 'Error de conexión al comprobar las páginas.');
    } finally {
      setCheckingAll(false);
    }
  }, [auth.isAuthenticated, authHeaders, showFeedback]);

  const handleSaveSale = useCallback(
    async (payload: {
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
    }): Promise<string | null> => {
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
    },
    [authHeaders, showFeedback]
  );

  const handleDeleteSale = useCallback(
    async (saleId: string) => {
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
    },
    [auth.isAuthenticated, authHeaders, showFeedback]
  );

  const handleSaveSettings = useCallback(
    async (next: StudioSettings): Promise<string | null> => {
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
    },
    [auth.isAuthenticated, authHeaders, showFeedback]
  );

  const handleOpenNewSale = useCallback(() => {
    requireAuthOrRun(() => {
      setEditingSale(null);
      setSaleModalOpen(true);
    });
  }, [requireAuthOrRun]);

  const handleOpenEditSale = useCallback(
    (sale: SaleRecord) => {
      requireAuthOrRun(() => {
        setEditingSale(sale);
        setSaleModalOpen(true);
      });
    },
    [requireAuthOrRun]
  );

  const handleOpenNewSite = useCallback(() => {
    requireAuthOrRun(() => {
      setEditingSite(null);
      setSiteModalOpen(true);
    });
  }, [requireAuthOrRun]);

  const handleOpenEditSite = useCallback(
    (site: ManagedSite) => {
      requireAuthOrRun(() => {
        setEditingSite(site);
        setSiteModalOpen(true);
      });
    },
    [requireAuthOrRun]
  );

  const handleOpenLockModal = useCallback(
    (site: ManagedSite) => {
      requireAuthOrRun(() => setLockModalSite(site));
    },
    [requireAuthOrRun]
  );

  const analytics = useMemo<DashboardAnalytics>(() => {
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

    const thisWeekCount = activeSites.filter((s) => daysUntilDate(s.nextBillingDate) <= 7).length;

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
    const q = deferredSiteSearch.trim().toLowerCase();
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
  }, [sites, deferredSiteSearch, siteFilter]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const s of sales) {
      years.add(s.createdAt.slice(0, 4));
    }
    return Array.from(years).sort().reverse();
  }, [sales]);

  const filteredSales = useMemo(() => {
    const q = deferredSaleSearch.trim().toLowerCase();
    return sales.filter((s) => {
      if (saleYearFilter !== 'all' && !s.createdAt.startsWith(saleYearFilter)) return false;
      if (!q) return true;
      return (
        s.siteName.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.productName.toLowerCase().includes(q)
      );
    });
  }, [sales, deferredSaleSearch, saleYearFilter]);

  const preloadTabChunk = useCallback((tab: NavTab) => {
    if (tab === 'resumen') void loadResumenTab();
    else if (tab === 'paginas') void loadSitesTab();
    else if (tab === 'ventas') void loadSalesTab();
  }, []);

  const anyModalOpen =
    authModalOpen ||
    settingsModalOpen ||
    siteModalOpen ||
    Boolean(lockModalSite) ||
    Boolean(previewModalSite) ||
    saleModalOpen;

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
                  {auth.needsInitialClaim
                    ? 'Nueva clave de ingreso (mín. 6 caracteres)'
                    : 'Clave de ingreso'}
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={gateShowPass ? 'text' : 'password'}
                    required
                    value={gatePasscode}
                    onChange={(e) => setGatePasscode(e.target.value)}
                    placeholder="••••••••"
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
                    value={gateConfirm}
                    onChange={(e) => setGateConfirm(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0E1117] dark:text-white"
                  />
                </div>
              )}

              {(gateError || authBootError) && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  {gateError || authBootError}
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
                  : authBootError
                    ? 'Reintentar conexión'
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
                      onMouseEnter={() => preloadTabChunk(tab.id)}
                      onFocus={() => preloadTabChunk(tab.id)}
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

              {/* Utility Controls */}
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
                  onMouseEnter={() => void loadSiteModals()}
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
            <TabSkeleton />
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
            <Suspense fallback={<TabSkeleton />}>
              {activeTab === 'principal' && (
                <PrincipalTab
                  settings={settings}
                  analytics={analytics}
                  privacyMode={privacyMode}
                  onNewSale={handleOpenNewSale}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'resumen' && (
                <ResumenTab
                  totalSitesCount={sites.length}
                  analytics={analytics}
                  privacyMode={privacyMode}
                  payingSiteIds={payingSiteIds}
                  onPayMonthly={handlePayMonthly}
                  onOpenLockModal={handleOpenLockModal}
                  onEditSale={handleOpenEditSale}
                />
              )}

              {activeTab === 'paginas' && (
                <SitesTab
                  totalSitesCount={sites.length}
                  filteredSites={filteredSites}
                  siteSearch={siteSearch}
                  siteFilter={siteFilter}
                  privacyMode={privacyMode}
                  checkingSiteIds={checkingSiteIds}
                  checkingAll={checkingAll}
                  payingSiteIds={payingSiteIds}
                  onSearchChange={setSiteSearch}
                  onFilterChange={setSiteFilter}
                  onNewSite={handleOpenNewSite}
                  onCheckAllHealth={handleCheckAllHealth}
                  onCheckHealth={handleCheckSiteHealth}
                  onPreviewLock={setPreviewModalSite}
                  onPayMonthly={handlePayMonthly}
                  onOpenLockModal={handleOpenLockModal}
                  onEditSite={handleOpenEditSite}
                />
              )}

              {activeTab === 'ventas' && (
                <SalesTab
                  analytics={analytics}
                  filteredSales={filteredSales}
                  availableYears={availableYears}
                  saleSearch={saleSearch}
                  saleYearFilter={saleYearFilter}
                  privacyMode={privacyMode}
                  onSaleSearchChange={setSaleSearch}
                  onSaleYearFilterChange={setSaleYearFilter}
                  onNewSale={handleOpenNewSale}
                  onEditSale={handleOpenEditSale}
                />
              )}
            </Suspense>
          )}
        </main>

        {/* Lazy-loaded Modals (only mounted when opened) */}
        {anyModalOpen && (
          <Suspense fallback={null}>
            {authModalOpen && (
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
            )}

            {settingsModalOpen && (
              <SettingsModal
                open={settingsModalOpen}
                settings={settings}
                auth={auth}
                authToken={authToken}
                onClose={() => setSettingsModalOpen(false)}
                onSaveSettings={handleSaveSettings}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}

            {siteModalOpen && (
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
            )}

            {lockModalSite && (
              <LockSiteModal
                open={Boolean(lockModalSite)}
                site={lockModalSite}
                onClose={() => setLockModalSite(null)}
                onConfirmLock={handleToggleLock}
                onOpenEditSite={handleOpenEditSite}
              />
            )}

            {previewModalSite && (
              <LockPreviewModal
                open={Boolean(previewModalSite)}
                site={previewModalSite}
                onClose={() => setPreviewModalSite(null)}
              />
            )}

            {saleModalOpen && (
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
            )}
          </Suspense>
        )}
      </div>
    </>
  );
}
