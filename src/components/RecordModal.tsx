import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  ComplianceRecord,
  Employee,
  RecordCategory,
} from '../types/tracking';
import {
  CATEGORY_LABELS,
  formatDateID,
  getTodayISO,
} from '../utils/compliance';

export interface RecordFormPayload {
  employeeId: string;
  category: RecordCategory;
  title: string;
  certificateNumber: string;
  provider: string;
  issueDate: string;
  expiryDate: string | null;
  documentUrl: string;
  renewalCost: number;
  notes: string;
}

interface RecordModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit' | 'renew';
  employees: Employee[];
  initialRecord: ComplianceRecord | null;
  onClose: () => void;
  onSave: (payload: RecordFormPayload) => Promise<void>;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

export function RecordModal({
  isOpen,
  mode,
  employees,
  initialRecord,
  onClose,
  onSave,
}: RecordModalProps) {
  const [employeeId, setEmployeeId] = useState('');
  const [category, setCategory] = useState<RecordCategory>('certification');
  const [title, setTitle] = useState('');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [provider, setProvider] = useState('');
  const [issueDate, setIssueDate] = useState(getTodayISO());
  const [hasExpiry, setHasExpiry] = useState(true);
  const [expiryDate, setExpiryDate] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [renewalCost, setRenewalCost] = useState('0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'create') {
      setEmployeeId(employees[0]?.id ?? '');
      setCategory('certification');
      setTitle('');
      setCertificateNumber('');
      setProvider('');
      setIssueDate(getTodayISO());
      setHasExpiry(true);
      setExpiryDate('');
      setDocumentUrl('');
      setRenewalCost('0');
      setNotes('');
    } else if (initialRecord) {
      setEmployeeId(initialRecord.employeeId);
      setCategory(initialRecord.category);
      setTitle(initialRecord.title);
      setProvider(initialRecord.provider);
      setRenewalCost(String(initialRecord.renewalCost));
      setHasExpiry(initialRecord.expiryDate !== null);

      if (mode === 'renew') {
        setCertificateNumber('');
        setIssueDate(getTodayISO());
        setExpiryDate('');
        setDocumentUrl('');
        setNotes('');
      } else {
        setCertificateNumber(initialRecord.certificateNumber);
        setIssueDate(initialRecord.issueDate);
        setExpiryDate(initialRecord.expiryDate ?? '');
        setDocumentUrl(initialRecord.documentUrl);
        setNotes(initialRecord.notes);
      }
    }
  }, [isOpen, mode, initialRecord, employees]);

  if (!isOpen) return null;

  const isRenew = mode === 'renew';
  const heading =
    mode === 'create'
      ? 'Tambah Sertifikat / Training'
      : mode === 'renew'
        ? 'Perpanjang (Renew) Sertifikat'
        : 'Edit Sertifikat / Training';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const numericCost = Number(renewalCost);
    setSubmitting(true);
    try {
      await onSave({
        employeeId,
        category,
        title: title.trim(),
        certificateNumber: certificateNumber.trim(),
        provider: provider.trim(),
        issueDate,
        expiryDate: hasExpiry && expiryDate ? expiryDate : null,
        documentUrl: documentUrl.trim(),
        renewalCost: Number.isFinite(numericCost) && numericCost >= 0 ? numericCost : 0,
        notes: notes.trim(),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Tutup modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {isRenew && initialRecord && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <div className="font-semibold">Data sebelumnya (otomatis disimpan ke Riwayat Renewal):</div>
              <div className="mt-1">
                {initialRecord.title} &bull; No:{' '}
                <span className="font-mono">{initialRecord.certificateNumber}</span>{' '}
                &bull; Expired: {formatDateID(initialRecord.expiryDate)}
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Karyawan
              </label>
              <select
                required
                disabled={isRenew}
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className={`${INPUT_CLASS} disabled:opacity-60`}
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nik} — {emp.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Kategori
              </label>
              <select
                disabled={isRenew}
                value={category}
                onChange={(e) => setCategory(e.target.value as RecordCategory)}
                className={`${INPUT_CLASS} disabled:opacity-60`}
              >
                {(Object.keys(CATEGORY_LABELS) as RecordCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {CATEGORY_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Nama Sertifikasi / Lisensi / Training
            </label>
            <input
              type="text"
              required
              disabled={isRenew}
              placeholder="Contoh: POP, SIMPER, SIO Forklift, MCU Tahunan"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`${INPUT_CLASS} disabled:opacity-60`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Nomor Sertifikat {isRenew ? '(Baru)' : ''}
              </label>
              <input
                type="text"
                required
                placeholder="Misal: POP-2027-00123"
                value={certificateNumber}
                onChange={(e) => setCertificateNumber(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Lembaga Penerbit / Provider
              </label>
              <input
                type="text"
                required
                placeholder="Misal: Kemnaker RI / LSP / Internal"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Tanggal Terbit {isRenew ? '(Baru)' : ''}
              </label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Tanggal Expired {isRenew ? '(Baru)' : ''}
                </label>
                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={!hasExpiry}
                    onChange={(e) => setHasExpiry(!e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Permanen
                </label>
              </div>
              <input
                type="date"
                disabled={!hasExpiry}
                required={hasExpiry}
                value={hasExpiry ? expiryDate : ''}
                onChange={(e) => setExpiryDate(e.target.value)}
                className={`${INPUT_CLASS} disabled:opacity-50`}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Estimasi Biaya Renewal (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={renewalCost}
                onChange={(e) => setRenewalCost(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Link Dokumen (opsional)
              </label>
              <input
                type="url"
                placeholder="https://drive.google.com/..."
                value={documentUrl}
                onChange={(e) => setDocumentUrl(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              Catatan
            </label>
            <textarea
              rows={2}
              placeholder="Catatan tambahan, jadwal kelas, atau tindak lanjut..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting
                ? 'Menyimpan...'
                : isRenew
                  ? 'Simpan Perpanjangan'
                  : 'Simpan Data'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}