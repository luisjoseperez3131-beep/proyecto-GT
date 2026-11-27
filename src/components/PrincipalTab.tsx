import { memo } from 'react';
import { Plus } from 'lucide-react';
import { LpUnchartedLogo } from './LpUnchartedLogo.tsx';
import type { DashboardAnalytics, StudioSettings } from '../types.ts';
import { formatUsd, getGreetingByHour } from '../utils/formatters.ts';

interface PrincipalTabProps {
  settings: StudioSettings;
  analytics: DashboardAnalytics;
  privacyMode: boolean;
  onNewSale: () => void;
  onNavigateTab: (tab: 'resumen' | 'paginas') => void;
}

export const PrincipalTab = memo(function PrincipalTab({
  settings,
  analytics,
  privacyMode,
  onNewSale,
  onNavigateTab,
}: PrincipalTabProps) {
  return (
    <div className="space-y-5">
      {/* Hero Greeting Card */}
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
            onClick={onNewSale}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Registrar una venta
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('paginas')}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#191E29] dark:text-slate-200 dark:hover:bg-[#222836] whitespace-nowrap shrink-0"
          >
            Ver mis páginas
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('resumen')}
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
  );
});
