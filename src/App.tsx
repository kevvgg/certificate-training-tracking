import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  History,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  ComplianceRecord,
  ComplianceStatus,
  Employee,
  EnrichedRecord,
  RecordCategory,
  RenewalLog,
} from './types/tracking';
import { trackingService } from './services/trackingService';
import {
  CATEGORY_LABELS,
  STATUS_META,
  exportRecordsToCSV,
  formatCurrencyIDR,
  formatDateID,
  formatDaysLabel,
  getComplianceStatus,
  getDaysRemaining,
} from './utils/compliance';
import { StatCards } from './components/StatCards';
import { RecordModal } from './components/RecordModal';
import type { RecordFormPayload } from './components/RecordModal';
import { EmployeeModal } from './components/EmployeeModal';
import type { EmployeeFormPayload } from './components/EmployeeModal';

type TabKey = 'compliance' | 'employees' | 'history';

const THEME_STORAGE_KEY = 'ctt_theme_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('compliance');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [records, setRecords] = useState<ComplianceRecord[]>([]);
  const [renewalLogs, setRenewalLogs] = useState<RenewalLog[]>([]);

  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplianceStatus | 'all'>(
    'all'
  );
  const [categoryFilter, setCategoryFilter] = useState<RecordCategory | 'all'>(
    'all'
  );
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');

  // Modals
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [recordModalMode, setRecordModalMode] = useState<
    'create' | 'edit' | 'renew'
  >('create');
  const [selectedRecord, setSelectedRecord] = useState<ComplianceRecord | null>(
    null
  );

  const [employeeModalOpen, setEmployeeModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  }, [isDark]);

 const loadData = useCallback(async () => {
  setIsLoading(true);
  setApiError(null);
  try {
    const [empList, recList, logList] = await Promise.all([
      trackingService.listEmployees(),
      trackingService.listRecords(),
      trackingService.listRenewalLogs(),
    ]);
    setEmployees(empList);
    setRecords(recList);
    setRenewalLogs(logList);
  } catch (err) {
    setApiError(
      err instanceof Error ? err.message : 'Gagal memuat data dari server.'
    );
  } finally {
    setIsLoading(false);
  }
}, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const employeeMap = useMemo(() => {
    const map = new Map<string, Employee>();
    employees.forEach((emp) => map.set(emp.id, emp));
    return map;
  }, [employees]);

  const enrichedRecords = useMemo<EnrichedRecord[]>(() => {
    return records
      .map((rec) => {
        const employee = employeeMap.get(rec.employeeId);
        if (!employee) return null;
        const daysRemaining = getDaysRemaining(rec.expiryDate);
        const status = getComplianceStatus(daysRemaining);
        return {
          ...rec,
          employee,
          daysRemaining,
          status,
        };
      })
      .filter((item): item is EnrichedRecord => item !== null)
      .sort((a, b) => {
        // Prioritaskan yang paling mendesak (expired -> H-30 -> H-60 -> valid -> permanen)
        const valA = a.daysRemaining ?? Number.POSITIVE_INFINITY;
        const valB = b.daysRemaining ?? Number.POSITIVE_INFINITY;
        return valA - valB;
      });
  }, [records, employeeMap]);

  const departments = useMemo(() => {
    return Array.from(new Set(employees.map((e) => e.department))).sort();
  }, [employees]);
  

  const counts = useMemo(() => {
    const acc = { total: 0, expired: 0, critical: 0, warning: 0, valid: 0 };
    for (const r of enrichedRecords) {
      acc.total += 1;
      if (r.status === 'expired') acc.expired += 1;
      else if (r.status === 'critical') acc.critical += 1;
      else if (r.status === 'warning') acc.warning += 1;
      else if (r.status === 'valid') acc.valid += 1;
    }
    return acc;
  }, [enrichedRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRecords.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (
        departmentFilter !== 'all' &&
        r.employee.department !== departmentFilter
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          r.employee.name,
          r.employee.nik,
          r.employee.department,
          r.employee.site,
          r.title,
          r.certificateNumber,
          r.provider,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    enrichedRecords,
    searchQuery,
    statusFilter,
    categoryFilter,
    departmentFilter,
  ]);

  const recordCountByEmployee = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of records) {
      map.set(r.employeeId, (map.get(r.employeeId) ?? 0) + 1);
    }
    return map;
  }, [records]);

  // Actions
  const openCreateRecord = () => {
    if (isLoading) return;
    if (employees.length === 0) {
      alert('Tambahkan minimal 1 data karyawan terlebih dahulu.');
      setActiveTab('employees');
      setSelectedEmployee(null);
      setEmployeeModalOpen(true);
      return;
    }
    setSelectedRecord(null);
    setRecordModalMode('create');
    setRecordModalOpen(true);
  };

  const openEditRecord = (record: ComplianceRecord) => {
    setSelectedRecord(record);
    setRecordModalMode('edit');
    setRecordModalOpen(true);
  };

  const openRenewRecord = (record: ComplianceRecord) => {
    setSelectedRecord(record);
    setRecordModalMode('renew');
    setRecordModalOpen(true);
  };

  const handleSaveRecord = async (payload: RecordFormPayload) => {
  try {
    if (recordModalMode === 'renew' && selectedRecord) {
      await trackingService.renewRecord(selectedRecord.id, {
        certificateNumber: payload.certificateNumber,
        issueDate: payload.issueDate,
        expiryDate: payload.expiryDate,
        documentUrl: payload.documentUrl,
        renewalCost: payload.renewalCost,
        notes: payload.notes,
      });
    } else if (recordModalMode === 'edit' && selectedRecord) {
      await trackingService.saveRecord(payload, selectedRecord.id);
    } else {
      await trackingService.saveRecord(payload);
    }
    await loadData();
  } catch (err) {
    alert(err instanceof Error ? err.message : 'Gagal menyimpan data.');
    throw err;
  }
};

  const handleDeleteRecord = async (record: EnrichedRecord) => {
    const ok = window.confirm(
      `Hapus "${record.title}" milik ${record.employee.name}?`
    );
    if (!ok) return;

    try {
      await trackingService.deleteRecord(record.id);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus data.');
    }
  };

  const handleSaveEmployee = async (payload: EmployeeFormPayload) => {
  try {
    await trackingService.saveEmployee(payload, selectedEmployee?.id);
    await loadData();
  } catch (err) {
    alert(err instanceof Error ? err.message : 'Gagal menyimpan karyawan.');
    throw err;
  }
};

  const handleDeleteEmployee = async (emp: Employee) => {
    const totalDocs = recordCountByEmployee.get(emp.id) ?? 0;
    const ok = window.confirm(
      `Hapus karyawan ${emp.name}? (${totalDocs} dokumen terkait juga akan dihapus)`
    );
    if (!ok) return;

    try {
      await trackingService.deleteEmployee(emp.id);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus karyawan.');
    }
  };

  const handleResetDemo = async () => {
    const ok = window.confirm(
      'Reset seluruh data ke contoh awal? Data saat ini di database akan ditimpa.'
    );
    if (!ok) return;

    try {
      await trackingService.resetDemoData();
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal mereset data demo.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight sm:text-lg">
                Certificate & Training Tracker
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Build by kev the coder
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Ubah tema terang/gelap"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => void handleResetDemo()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
            <button
              type="button"
              onClick={() => exportRecordsToCSV(filteredRecords)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={openCreateRecord}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Tambah Item
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {apiError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <span>{apiError}</span>
            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {isLoading && (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            Memuat data dari Cloudflare D1...
          </div>
        )}
        <StatCards
          counts={counts}
          activeFilter={statusFilter}
          onSelectFilter={(filter) => {
            setStatusFilter(filter);
            setActiveTab('compliance');
          }}
        />

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800">
          <nav className="flex gap-1">
            {(
              [
                {
                  key: 'compliance',
                  label: `Tracking (${enrichedRecords.length})`,
                  icon: ShieldCheck,
                },
                {
                  key: 'employees',
                  label: `Karyawan (${employees.length})`,
                  icon: Users,
                },
                {
                  key: 'history',
                  label: `Riwayat Renewal (${renewalLogs.length})`,
                  icon: History,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {activeTab === 'employees' && (
            <button
              type="button"
              onClick={() => {
                setSelectedEmployee(null);
                setEmployeeModalOpen(true);
              }}
              className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Karyawan
            </button>
          )}
        </div>

        {/* Tab: Compliance Tracking */}
        {activeTab === 'compliance' && (
          <section className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama, NIK, sertifikat, nomor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">Semua Departemen</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as RecordCategory | 'all')
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">Semua Kategori</option>
                {(Object.keys(CATEGORY_LABELS) as RecordCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {CATEGORY_LABELS[key]}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as ComplianceStatus | 'all')
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">Semua Status</option>
                {(Object.keys(STATUS_META) as ComplianceStatus[]).map((key) => (
                  <option key={key} value={key}>
                    {STATUS_META[key].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                  <thead className="bg-slate-100/80 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Karyawan</th>
                      <th className="px-4 py-3">Sertifikat / Training</th>
                      <th className="px-4 py-3">Nomor & Provider</th>
                      <th className="px-4 py-3">Masa Berlaku</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Biaya Est.</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredRecords.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                        >
                          Tidak ada data yang cocok dengan filter saat ini.
                        </td>
                      </tr>
                    ) : (
                      filteredRecords.map((rec) => {
                        const meta = STATUS_META[rec.status];
                        return (
                          <tr
                            key={rec.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">
                                {rec.employee.name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {rec.employee.nik} &bull; {rec.employee.department} &bull;{' '}
                                {rec.employee.site}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {rec.title}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {CATEGORY_LABELS[rec.category]}
                                {rec.documentUrl && (
                                  <>
                                    {' '}
                                    &bull;{' '}
                                    <a
                                      href={rec.documentUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-0.5 text-indigo-600 hover:underline dark:text-indigo-400"
                                    >
                                      Dokumen
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-mono text-xs text-slate-700 dark:text-slate-200">
                                {rec.certificateNumber}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {rec.provider}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <div className="font-medium text-slate-800 dark:text-slate-200">
                                Exp: {formatDateID(rec.expiryDate)}
                              </div>
                              <div className="text-slate-500 dark:text-slate-400">
                                Terbit: {formatDateID(rec.issueDate)}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {formatDaysLabel(rec.daysRemaining)}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                              {rec.renewalCost > 0
                                ? formatCurrencyIDR(rec.renewalCost)
                                : '—'}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => openRenewRecord(rec)}
                                  title="Perpanjang (Renew)"
                                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  Renew
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditRecord(rec)}
                                  title="Edit"
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteRecord(rec)}
                                  title="Hapus"
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Tab: Employees */}
        {activeTab === 'employees' && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead className="bg-slate-100/80 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">NIK</th>
                    <th className="px-4 py-3">Nama & Email</th>
                    <th className="px-4 py-3">Departemen / Jabatan</th>
                    <th className="px-4 py-3">Site</th>
                    <th className="px-4 py-3">Item Terdaftar</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {employees.map((emp) => (
                    <tr
                      key={emp.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3 font-mono text-xs">{emp.nik}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{emp.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {emp.email || '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{emp.department}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {emp.position}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">{emp.site}</td>
                      <td className="px-4 py-3 text-xs font-medium">
                        {recordCountByEmployee.get(emp.id) ?? 0} dokumen
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                            emp.isActive
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {emp.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEmployee(emp);
                              setEmployeeModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Edit karyawan"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteEmployee(emp)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                            title="Hapus karyawan"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab: Renewal History */}
        {activeTab === 'history' && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead className="bg-slate-100/80 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Tanggal Diperpanjang</th>
                    <th className="px-4 py-3">Karyawan</th>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Nomor Sebelumnya</th>
                    <th className="px-4 py-3">Exp. Sebelumnya</th>
                    <th className="px-4 py-3">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {renewalLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                      >
                        Belum ada riwayat perpanjangan.
                      </td>
                    </tr>
                  ) : (
                    renewalLogs.map((log) => {
                      const emp = employeeMap.get(log.employeeId);
                      return (
                        <tr key={log.id}>
                          <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                            {new Intl.DateTimeFormat('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            }).format(new Date(log.renewedAt))}
                          </td>
                          <td className="px-4 py-3 font-medium">
                            {emp ? emp.name : '—'}
                          </td>
                          <td className="px-4 py-3">{log.title}</td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {log.previousCertificateNumber}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {formatDateID(log.previousExpiryDate)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                            {log.notes || '—'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <RecordModal
        isOpen={recordModalOpen}
        mode={recordModalMode}
        employees={employees}
        initialRecord={selectedRecord}
        onClose={() => setRecordModalOpen(false)}
        onSave={handleSaveRecord}
      />

      <EmployeeModal
        isOpen={employeeModalOpen}
        initialEmployee={selectedEmployee}
        onClose={() => setEmployeeModalOpen(false)}
        onSave={handleSaveEmployee}
      />
    </div>
  );
}