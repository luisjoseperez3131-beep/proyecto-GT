export type OperationalStatus = 'operational' | 'degraded' | 'down';

export type SiteCategory =
  | 'Tienda online'
  | 'E-Commerce'
  | 'SaaS'
  | 'Landing Page'
  | 'Portal Corporativo'
  | 'Academia / Cursos'
  | 'Reservas';

export type SaleStatus = 'completed' | 'pending' | 'refunded';

export type PaymentMethod =
  | 'Binance'
  | 'Zelle'
  | 'Tarjeta'
  | 'Transferencia'
  | 'PayPal'
  | 'Stripe';

export interface HealthCheckSample {
  id: string;
  checkedAt: string;
  statusCode: number | null;
  latencyMs: number;
  status: OperationalStatus;
  note: string;
}

export interface ManagedSite {
  id: string;
  slug: string;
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
  isLocked: boolean;
  lockReason: string;
  lockMessage: string;
  lockedAt: string | null;
  operationalStatus: OperationalStatus;
  uptimePercent: number;
  latencyMs: number;
  lastHttpCode: number | null;
  lastCheckedAt: string;
  monthlyTargetUsd: number;
  createdAt: string;
  healthHistory: HealthCheckSample[];
}

export interface SaleRecord {
  id: string;
  siteId: string;
  siteName: string;
  projectType: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  amountUsd: number;
  paidAmountUsd: number;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
  createdAt: string;
}

export interface MonthlyPaymentRecord {
  id: string;
  siteId: string;
  siteName: string;
  amountUsd: number;
  paidAt: string;
  note: string;
}

export interface StudioSettings {
  ownerFirstName: string;
  ownerFullName: string;
  studioName: string;
  tagline: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  needsInitialClaim: boolean;
  usesEnvPasscode: boolean;
  ownerName: string;
}

export interface DashboardPayload {
  sites: ManagedSite[];
  sales: SaleRecord[];
  monthlyPayments: MonthlyPaymentRecord[];
  settings: StudioSettings;
  auth: AuthState;
}

export interface DashboardAnalytics {
  activeSites: ManagedSite[];
  lockedSites: ManagedSite[];
  monthlyRecurringUsd: number;
  overdueSites: ManagedSite[];
  upcomingSites: ManagedSite[];
  thisWeekCount: number;
  collectedThisMonthUsd: number;
  totalSoldUsd: number;
  totalCollectedSalesUsd: number;
  pendingSales: SaleRecord[];
  pendingSalesUsd: number;
  avgTicketUsd: number;
  totalSalesCount: number;
}

export type MasterSiteStatus = 'activo' | 'apagado';

export interface MasterControlledSite {
  id: string;
  businessName: string;
  url: string;
  status: MasterSiteStatus;
  lockMessage: string;
  updatedAt: string;
}

export interface MasterClientsDocument {
  version: number;
  updatedAt: string;
  defaultLockMessage: string;
  clientes: MasterControlledSite[];
}

