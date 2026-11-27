import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Power,
  RotateCcw,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type { OperationalStatus, SaleStatus } from '../types.ts';

export function OperationalBadge({ status }: { status: OperationalStatus }) {
  if (status === 'operational') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Operativa
      </span>
    );
  }
  if (status === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Lenta
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap shrink-0">
      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
      Caída
    </span>
  );
}

export function LockBadge({ isLocked }: { isLocked: boolean }) {
  if (isLocked) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap shrink-0">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        Apagada
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
      <Power className="h-3.5 w-3.5" aria-hidden="true" />
      Activa
    </span>
  );
}

export function OwnershipBadge({ isOwner }: { isOwner: boolean }) {
  if (isOwner) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0">
        <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        Propio
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
      <Users className="h-3.5 w-3.5" aria-hidden="true" />
      Terceros
    </span>
  );
}

export function SaleStatusBadge({ status }: { status: SaleStatus }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Pagado
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Pendiente
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-500/15 px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
      Reembolsado
    </span>
  );
}
