import { memo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { DashboardAnalytics, ManagedSite, SaleRecord } from '../types.ts';
import { formatBillingCountdown, formatUsd } from '../utils/formatters.ts';

interface ResumenTabProps {
  totalSitesCount: number;
  analytics: DashboardAnalytics;
  privacyMode: boolean;
  payingSiteIds: Record<string, boolean>;
  onPayMonthly: (site: ManagedSite) => void;
  onOpenLockModal: (site: ManagedSite) => void;
  onEditSale: (sale: SaleRecord) => void;
}

export const ResumenTab = memo(function ResumenTab({
  totalSitesCount,
  analytics,
  privacyMode,
  payingSiteIds,
  onPayMonthly,
  onOpenLockModal,
  onEditSale,
}: ResumenTabProps) {
  return (
    <div className="space-y-5">
      {/* 5 KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Sitios publicados
          </div>
          <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {totalSitesCount}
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
                          onClick={() => onPayMonthly(site)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          Registrar pago
                        </button>
                        {site.isOwner && (
                          <button
                            type="button"
                            onClick={() => onOpenLockModal(site)}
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
                        onClick={() => onPayMonthly(site)}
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
                        onClick={() => onEditSale(sale)}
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
  );
});
