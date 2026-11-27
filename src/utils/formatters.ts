import type { SaleRecord } from '../types.ts';

const USD_INT_FORMATTER = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const USD_DEC_FORMATTER = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatUsd(amount: number, privacyMode = false): string {
  if (privacyMode) return '•••••';
  return amount % 1 === 0
    ? USD_INT_FORMATTER.format(amount)
    : USD_DEC_FORMATTER.format(amount);
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const normalized = iso.length === 10 ? `${iso}T12:00:00Z` : iso;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return '—';
  return SHORT_DATE_FORMATTER.format(date);
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return DATE_TIME_FORMATTER.format(date);
}

export function daysUntilDate(dateStr: string): number {
  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const target = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(target.getTime())) return 999;
  const diffMs = target.getTime() - todayUtc;
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatBillingCountdown(dateStr: string): string {
  const days = daysUntilDate(dateStr);
  if (days < 0) {
    const abs = Math.abs(days);
    return `vencida hace ${abs} ${abs === 1 ? 'día' : 'días'}`;
  }
  if (days === 0) return 'vence hoy';
  if (days === 1) return 'en 1 día';
  return `en ${days} días`;
}

export function getGreetingByHour(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function displayDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.host + (parsed.pathname !== '/' ? parsed.pathname : '');
  } catch {
    return url;
  }
}

export function displayRepoPath(url: string): string {
  try {
    const parsed = new URL(url);
    const cleanPath = parsed.pathname.replace(/\.git$/i, '').replace(/\/$/, '');
    return `${parsed.host}${cleanPath}`;
  } catch {
    return url;
  }
}

export function exportSalesToCsv(sales: SaleRecord[]): void {
  const headers = [
    'Fecha',
    'Proyecto',
    'Cliente',
    'Tipo',
    'Método',
    'Total (USD)',
    'Pagado (USD)',
    'Estado',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const statusLabels: Record<SaleRecord['status'], string> = {
    completed: 'Pagado',
    pending: 'Pendiente',
    refunded: 'Reembolsado',
  };

  const rows = sales.map((s) =>
    [
      formatShortDate(s.createdAt),
      s.siteName,
      s.customerName,
      s.projectType,
      s.paymentMethod,
      s.amountUsd.toFixed(2),
      s.paidAmountUsd.toFixed(2),
      statusLabels[s.status],
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lp-studio-ventas-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
