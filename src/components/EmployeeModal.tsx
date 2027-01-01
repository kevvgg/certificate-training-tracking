import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Employee } from '../types/tracking';

export interface EmployeeFormPayload {
  nik: string;
  name: string;
  department: string;
  position: string;
  site: string;
  email: string;
  isActive: boolean;
}

interface EmployeeModalProps {
  isOpen: boolean;
  initialEmployee: Employee | null;
  onClose: () => void;
  onSave: (payload: EmployeeFormPayload) => Promise<void>;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

export function EmployeeModal({
  isOpen,
  initialEmployee,
  onClose,
  onSave,
}: EmployeeModalProps) {
  const [nik, setNik] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [site, setSite] = useState('Site Utama');
  const [email, setEmail] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialEmployee) {
      setNik(initialEmployee.nik);
      setName(initialEmployee.name);
      setDepartment(initialEmployee.department);
      setPosition(initialEmployee.position);
      setSite(initialEmployee.site);
      setEmail(initialEmployee.email);
      setIsActive(initialEmployee.isActive);
    } else {
      setNik('');
      setName('');
      setDepartment('');
      setPosition('');
      setSite('Site Utama');
      setEmail('');
      setIsActive(true);
    }
  }, [isOpen, initialEmployee]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSave({
        nik: nik.trim(),
        name: name.trim(),
        department: department.trim(),
        position: position.trim(),
        site: site.trim(),
        email: email.trim(),
        isActive,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {initialEmployee ? 'Edit Data Karyawan' : 'Tambah Karyawan Baru'}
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                NIK
              </label>
              <input
                type="text"
                required
                placeholder="EMP-006"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                placeholder="Nama karyawan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Departemen
              </label>
              <input
                type="text"
                required
                placeholder="Operations / HSE / HRGA"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Jabatan
              </label>
              <input
                type="text"
                required
                placeholder="Supervisor / Officer / Teknisi"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Site / Lokasi
              </label>
              <input
                type="text"
                required
                placeholder="Site Utama / Head Office"
                value={site}
                onChange={(e) => setSite(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Email (untuk notifikasi nanti)
              </label>
              <input
                type="email"
                placeholder="nama@perusahaan.co.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-slate-300"
            />
            Karyawan masih aktif
          </label>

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
              {submitting ? 'Menyimpan...' : 'Simpan Karyawan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}