import { memo } from 'react';
import {
  Activity,
  ExternalLink,
  Eye,
  GitBranch,
  Globe,
  Lock,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { LockBadge, OperationalBadge, OwnershipBadge } from './StatusIndicator.tsx';
import type { ManagedSite } from '../types.ts';
import {
  displayDomain,
  displayRepoPath,
  formatShortDate,
  formatUsd,
  isSafeHttpUrl,
} from '../utils/formatters.ts';

interface SiteCardProps {
  site: ManagedSite;
  privacyMode: boolean;
  isChecking: boolean;
  isPaying: boolean;
  onCheckHealth: (siteId: string) => void;
  onPreviewLock: (site: ManagedSite) => void;
  onPayMonthly: (site: ManagedSite) => void;
  onOpenLockModal: (site: ManagedSite) => void;
  onEditSite: (site: ManagedSite) => void;
}

const SiteCard = memo(function SiteCard({
  site,
  privacyMode,
  isChecking,
  isPaying,
  onCheckHealth,
  onPreviewLock,
  onPayMonthly,
  onOpenLockModal,
  onEditSite,
}: SiteCardProps) {
  const safeHref = isSafeHttpUrl(site.url) ? site.url : '#';
  const initials = site.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#131720]">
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
              onClick={() => onCheckHealth(site.id)}
              disabled={isChecking}
              title="Comprobar funcionamiento en vivo"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onPreviewLock(site)}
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
              loading="lazy"
              decoding="async"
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
            <div className="flex items-center gap-1.5 pt-0.5 text-[11px]">
              <GitBranch className="h-3 w-3 text-slate-400 shrink-0" />
              {site.repoUrl && isSafeHttpUrl(site.repoUrl) ? (
                <a
                  href={site.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate font-mono text-blue-600 hover:underline dark:text-blue-400"
                >
                  {displayRepoPath(site.repoUrl)}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onEditSite(site)}
                  className="text-amber-600 hover:underline dark:text-amber-400"
                >
                  Agregar repositorio en Editar para bloquear
                </button>
              )}
            </div>
          </div>

          <div className="mt-3.5 border-t border-slate-100 pt-3 dark:border-slate-800/70">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">Mensualidad</span>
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
          onClick={() => onPayMonthly(site)}
          className="flex items-center justify-center rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          {isPaying ? '...' : 'Pagar'}
        </button>

        <button
          type="button"
          disabled={!site.isOwner}
          onClick={() => onOpenLockModal(site)}
          title={
            !site.isOwner
              ? 'Solo el propietario puede apagar esta web'
              : !site.repoUrl
                ? 'Agrega el repositorio en Editar para bloquear'
                : site.isLocked
                  ? 'Encender página'
                  : 'Apagar / bloquear página'
          }
          className={`flex items-center justify-center rounded-lg border px-2 py-1.5 text-xs font-medium whitespace-nowrap ${
            !site.isOwner
              ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
              : site.isLocked
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400'
                : !site.repoUrl
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400'
                  : 'border-red-500/30 bg-red-500/10 text-red-700 hover:bg-red-500/20 dark:text-red-400'
          }`}
        >
          {!site.isOwner
            ? 'Solo dueño'
            : site.isLocked
              ? 'Encender'
              : !site.repoUrl
                ? 'Vincular repo'
                : 'Apagar web'}
        </button>

        <button
          type="button"
          onClick={() => onEditSite(site)}
          className="flex items-center justify-center rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          Editar
        </button>
      </div>
    </article>
  );
});

interface SitesTabProps {
  totalSitesCount: number;
  filteredSites: ManagedSite[];
  siteSearch: string;
  siteFilter: 'all' | 'active' | 'locked' | 'owned';
  privacyMode: boolean;
  checkingSiteIds: Record<string, boolean>;
  checkingAll: boolean;
  payingSiteIds: Record<string, boolean>;
  onSearchChange: (value: string) => void;
  onFilterChange: (value: 'all' | 'active' | 'locked' | 'owned') => void;
  onNewSite: () => void;
  onCheckAllHealth: () => void;
  onCheckHealth: (siteId: string) => void;
  onPreviewLock: (site: ManagedSite) => void;
  onPayMonthly: (site: ManagedSite) => void;
  onOpenLockModal: (site: ManagedSite) => void;
  onEditSite: (site: ManagedSite) => void;
}

export const SitesTab = memo(function SitesTab({
  totalSitesCount,
  filteredSites,
  siteSearch,
  siteFilter,
  privacyMode,
  checkingSiteIds,
  checkingAll,
  payingSiteIds,
  onSearchChange,
  onFilterChange,
  onNewSite,
  onCheckAllHealth,
  onCheckHealth,
  onPreviewLock,
  onPayMonthly,
  onOpenLockModal,
  onEditSite,
}: SitesTabProps) {
  return (
    <div className="space-y-5">
      {/* Header & Filter Bar */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Mis páginas
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {filteredSites.length} de {totalSitesCount}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={siteFilter}
            onChange={(e) =>
              onFilterChange(e.target.value as 'all' | 'active' | 'locked' | 'owned')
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
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar página o cliente..."
              className="w-56 rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#131720] dark:text-white"
            />
          </div>

          {totalSitesCount > 0 && (
            <button
              type="button"
              disabled={checkingAll}
              onClick={onCheckAllHealth}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#131720] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Activity className={`h-3.5 w-3.5 ${checkingAll ? 'animate-pulse text-blue-500' : ''}`} />
              {checkingAll ? 'Comprobando...' : 'Comprobar todas'}
            </button>
          )}

          <button
            type="button"
            onClick={onNewSite}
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
            onClick={onNewSite}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-slate-950"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar página
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredSites.map((site) => (
            <SiteCard
              key={site.id}
              site={site}
              privacyMode={privacyMode}
              isChecking={Boolean(checkingSiteIds[site.id]) || checkingAll}
              isPaying={Boolean(payingSiteIds[site.id])}
              onCheckHealth={onCheckHealth}
              onPreviewLock={onPreviewLock}
              onPayMonthly={onPayMonthly}
              onOpenLockModal={onOpenLockModal}
              onEditSite={onEditSite}
            />
          ))}
        </div>
      )}
    </div>
  );
});
