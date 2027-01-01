import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldAlert,
} from 'lucide-react';
import type { ComplianceStatus } from '../types/tracking';

interface StatCardsProps {
  counts: {
    total: number;
    expired: number;
    critical: number;
    warning: number;
    valid: number;
  };
  activeFilter: ComplianceStatus | 'all';
  onSelectFilter: (filter: ComplianceStatus | 'all') => void;
}

export function StatCards({
  counts,
  activeFilter,
  onSelectFilter,
}: StatCardsProps) {
  const cards: Array<{
    key: ComplianceStatus | 'all';
    label: string;
    value: number;
    sublabel: string;
    icon: typeof FileCheck2;
    accent: string;
    activeRing: string;
  }> = [
    {
      key: 'all',
      label: 'Total Dokumen',
      value: counts.total,
      sublabel: 'Semua item aktif',
      icon: FileCheck2,
      accent: 'text-indigo-600 dark:text-indigo-400',
      activeRing: 'ring-2 ring-indigo-500 border-indigo-500',
    },
    {
      key: 'expired',
      label: 'Expired',
      value: counts.expired,
      sublabel: 'Wajib tindak lanjut',
      icon: ShieldAlert,
      accent: 'text-rose-600 dark:text-rose-400',
      activeRing: 'ring-2 ring-rose-500 border-rose-500',
    },
    {
      key: 'critical',
      label: 'Kritis (≤ 30 Hr)',
      value: counts.critical,
      sublabel: 'Prioritas renewal',
      icon: AlertTriangle,
      accent: 'text-amber-600 dark:text-amber-400',
      activeRing: 'ring-2 ring-amber-500 border-amber-500',
    },
    {
      key: 'warning',
      label: 'Perhatian (≤ 60 Hr)',
      value: counts.warning,
      sublabel: 'Mulai jadwalkan',
      icon: Clock,
      accent: 'text-yellow-600 dark:text-yellow-400',
      activeRing: 'ring-2 ring-yellow-500 border-yellow-500',
    },
    {
      key: 'valid',
      label: 'Valid (> 60 Hr)',
      value: counts.valid,
      sublabel: 'Status aman',
      icon: CheckCircle2,
      accent: 'text-emerald-600 dark:text-emerald-400',
      activeRing: 'ring-2 ring-emerald-500 border-emerald-500',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeFilter === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelectFilter(card.key)}
            className={`rounded-xl border bg-white p-4 text-left shadow-xs transition hover:shadow-sm dark:bg-slate-900 ${
              isActive
                ? card.activeRing
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {card.label}
              </span>
              <Icon className={`h-4 w-4 ${card.accent}`} />
            </div>
            <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {card.value}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {card.sublabel}
            </div>
          </button>
        );
      })}
    </div>
  );
}