import { memo } from 'react';
import { CreditCard, Plus, Search } from 'lucide-react';
import { SaleStatusBadge } from './StatusIndicator.tsx';
import type { DashboardAnalytics, SaleRecord } from '../types.ts';
import { exportSalesToCsv, formatShortDate, formatUsd } from '../utils/formatters.ts';

interface SalesTabProps {
  analytics: DashboardAnalytics;
  filteredSales: SaleRecord[];
  availableYears: string[];
  saleSearch: string;
  saleYearFilter: string;
  privacyMode: boolean;
  onSaleSearchChange: (value: string) => void;
  onSaleYearFilterChange: (value: string) => void;
  onNewSale: () => void;
  onEditSale: (sale: SaleRecord) => void;
}

export const SalesTab = memo(function SalesTab({
  analytics,
  filteredSales,
  availableYears,
  saleSearch,
  saleYearFilter,
  privacyMode,
  onSaleSearchChange,
  onSaleYearFilterChange,
  onNewSale,
  onEditSale,
}: SalesTabProps) {
  return (
    <div className="space-y-5">
      {/* 5 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Proyectos vendidos
          </div>
          <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {analytics.totalSalesCount}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Histórico</p>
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
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Ganado</div>
          <div className="mt-2.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {formatUsd(analytics.totalCollectedSalesUsd, privacyMode)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#131720]">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Por cobrar</div>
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
              onChange={(e) => onSaleYearFilterChange(e.target.value)}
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
                onChange={(e) => onSaleSearchChange(e.target.value)}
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
              onClick={onNewSale}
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
                        onClick={() => onEditSale(sale)}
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
  );
});
