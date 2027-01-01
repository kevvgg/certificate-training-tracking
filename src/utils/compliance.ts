import type {
  ComplianceStatus,
  EnrichedRecord,
  RecordCategory,
} from '../types/tracking';

export const CATEGORY_LABELS: Record<RecordCategory, string> = {
  certification: 'Sertifikasi',
  license: 'Lisensi',
  training: 'Training',
  medical: 'MCU / Medis',
};

export const STATUS_META: Record<
  ComplianceStatus,
  { label: string; badgeClass: string }
> = {
  expired: {
    label: 'Expired',
    badgeClass:
      'bg-rose-100 text-rose-700 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30',
  },
  critical: {
    label: 'Kritis (≤30 hr)',
    badgeClass:
      'bg-amber-100 text-amber-800 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  },
  warning: {
    label: 'Perhatian (≤60 hr)',
    badgeClass:
      'bg-yellow-100 text-yellow-800 ring-yellow-600/20 dark:bg-yellow-500/15 dark:text-yellow-300 dark:ring-yellow-500/30',
  },
  valid: {
    label: 'Valid',
    badgeClass:
      'bg-emerald-100 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  },
  no_expiry: {
    label: 'Permanen',
    badgeClass:
      'bg-slate-200 text-slate-700 ring-slate-500/20 dark:bg-slate-700/60 dark:text-slate-300 dark:ring-slate-500/30',
  },
};

export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(): string {
  return toLocalDateString(new Date());
}

export function addDaysISO(offsetDays: number): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return toLocalDateString(date);
}

function parseLocalDate(dateStr: string): Date | null {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [year, month, day] = parts;
  const parsed = new Date(year, month - 1, day);
  parsed.setHours(0, 0, 0, 0);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function getDaysRemaining(expiryDate: string | null): number | null {
  if (!expiryDate) return null;
  const target = parseLocalDate(expiryDate);
  if (!target) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getComplianceStatus(
  daysRemaining: number | null
): ComplianceStatus {
  if (daysRemaining === null) return 'no_expiry';
  if (daysRemaining < 0) return 'expired';
  if (daysRemaining <= 30) return 'critical';
  if (daysRemaining <= 60) return 'warning';
  return 'valid';
}

export function formatDateID(dateStr: string | null): string {
  if (!dateStr) return '—';
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function formatCurrencyIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDaysLabel(daysRemaining: number | null): string {
  if (daysRemaining === null) return 'Tanpa Expired';
  if (daysRemaining < 0) return `Lewat ${Math.abs(daysRemaining)} hari`;
  if (daysRemaining === 0) return 'Habis hari ini';
  return `${daysRemaining} hari lagi`;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRecordsToCSV(records: EnrichedRecord[]): void {
  const headers = [
    'NIK',
    'Nama Karyawan',
    'Departemen',
    'Jabatan',
    'Site/Lokasi',
    'Kategori',
    'Judul Sertifikat/Training',
    'Nomor Sertifikat',
    'Lembaga Penerbit',
    'Tanggal Terbit',
    'Tanggal Expired',
    'Sisa Hari',
    'Status',
    'Biaya Renewal (IDR)',
    'Link Dokumen',
    'Catatan',
  ];

  const rows = records.map((r) => [
    r.employee.nik,
    r.employee.name,
    r.employee.department,
    r.employee.position,
    r.employee.site,
    CATEGORY_LABELS[r.category],
    r.title,
    r.certificateNumber,
    r.provider,
    r.issueDate,
    r.expiryDate ?? 'Permanen',
    r.daysRemaining === null ? '' : r.daysRemaining,
    STATUS_META[r.status].label,
    r.renewalCost,
    r.documentUrl,
    r.notes,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `compliance-tracking-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}