import type { ComplianceRecord, Employee, RenewalLog } from '../types/tracking';
import {
  SEED_EMPLOYEES,
  SEED_RECORDS,
  SEED_RENEWALS,
} from '../data/seedData';

const STORAGE_KEYS = {
  seeded: 'ctt_seeded_v1',
  employees: 'ctt_employees_v1',
  records: 'ctt_records_v1',
  renewals: 'ctt_renewals_v1',
} as const;

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function ensureSeeded(): void {
  if (localStorage.getItem(STORAGE_KEYS.seeded) === 'true') return;
  writeStorage(STORAGE_KEYS.employees, SEED_EMPLOYEES);
  writeStorage(STORAGE_KEYS.records, SEED_RECORDS);
  writeStorage(STORAGE_KEYS.renewals, SEED_RENEWALS);
  localStorage.setItem(STORAGE_KEYS.seeded, 'true');
}

export interface RenewPayload {
  certificateNumber: string;
  issueDate: string;
  expiryDate: string | null;
  documentUrl: string;
  renewalCost: number;
  notes: string;
}

export const trackingService = {
  async listEmployees(): Promise<Employee[]> {
    ensureSeeded();
    return readStorage<Employee[]>(STORAGE_KEYS.employees, []);
  },

  async saveEmployee(
    input: Omit<Employee, 'id'>,
    id?: string
  ): Promise<Employee> {
    ensureSeeded();
    const employees = readStorage<Employee[]>(STORAGE_KEYS.employees, []);
    if (id) {
      const idx = employees.findIndex((e) => e.id === id);
      if (idx === -1) throw new Error('Data karyawan tidak ditemukan.');
      const updated: Employee = { ...input, id };
      employees[idx] = updated;
      writeStorage(STORAGE_KEYS.employees, employees);
      return updated;
    }
    const created: Employee = { ...input, id: generateId('emp') };
    writeStorage(STORAGE_KEYS.employees, [...employees, created]);
    return created;
  },

  async deleteEmployee(id: string): Promise<void> {
    ensureSeeded();
    const employees = readStorage<Employee[]>(STORAGE_KEYS.employees, []);
    const records = readStorage<ComplianceRecord[]>(STORAGE_KEYS.records, []);
    const renewals = readStorage<RenewalLog[]>(STORAGE_KEYS.renewals, []);
    writeStorage(
      STORAGE_KEYS.employees,
      employees.filter((e) => e.id !== id)
    );
    writeStorage(
      STORAGE_KEYS.records,
      records.filter((r) => r.employeeId !== id)
    );
    writeStorage(
      STORAGE_KEYS.renewals,
      renewals.filter((l) => l.employeeId !== id)
    );
  },

  async listRecords(): Promise<ComplianceRecord[]> {
    ensureSeeded();
    return readStorage<ComplianceRecord[]>(STORAGE_KEYS.records, []);
  },

  async saveRecord(
    input: Omit<ComplianceRecord, 'id' | 'updatedAt'>,
    id?: string
  ): Promise<ComplianceRecord> {
    ensureSeeded();
    const records = readStorage<ComplianceRecord[]>(STORAGE_KEYS.records, []);
    const now = new Date().toISOString();
    if (id) {
      const idx = records.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error('Data sertifikasi tidak ditemukan.');
      const updated: ComplianceRecord = { ...input, id, updatedAt: now };
      records[idx] = updated;
      writeStorage(STORAGE_KEYS.records, records);
      return updated;
    }
    const created: ComplianceRecord = {
      ...input,
      id: generateId('rec'),
      updatedAt: now,
    };
    writeStorage(STORAGE_KEYS.records, [created, ...records]);
    return created;
  },

  async deleteRecord(id: string): Promise<void> {
    ensureSeeded();
    const records = readStorage<ComplianceRecord[]>(STORAGE_KEYS.records, []);
    const renewals = readStorage<RenewalLog[]>(STORAGE_KEYS.renewals, []);
    writeStorage(
      STORAGE_KEYS.records,
      records.filter((r) => r.id !== id)
    );
    writeStorage(
      STORAGE_KEYS.renewals,
      renewals.filter((l) => l.recordId !== id)
    );
  },

  async renewRecord(
    id: string,
    payload: RenewPayload
  ): Promise<ComplianceRecord> {
    ensureSeeded();
    const records = readStorage<ComplianceRecord[]>(STORAGE_KEYS.records, []);
    const renewals = readStorage<RenewalLog[]>(STORAGE_KEYS.renewals, []);
    const idx = records.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Data sertifikasi tidak ditemukan.');

    const current = records[idx];
    const now = new Date().toISOString();

    const newLog: RenewalLog = {
      id: generateId('ren'),
      recordId: current.id,
      employeeId: current.employeeId,
      title: current.title,
      previousCertificateNumber: current.certificateNumber,
      previousIssueDate: current.issueDate,
      previousExpiryDate: current.expiryDate,
      renewedAt: now,
      notes: payload.notes,
    };

    const updated: ComplianceRecord = {
      ...current,
      certificateNumber: payload.certificateNumber,
      issueDate: payload.issueDate,
      expiryDate: payload.expiryDate,
      documentUrl: payload.documentUrl,
      renewalCost: payload.renewalCost,
      notes: payload.notes,
      updatedAt: now,
    };

    records[idx] = updated;
    writeStorage(STORAGE_KEYS.records, records);
    writeStorage(STORAGE_KEYS.renewals, [newLog, ...renewals]);
    return updated;
  },

  async listRenewalLogs(): Promise<RenewalLog[]> {
    ensureSeeded();
    return readStorage<RenewalLog[]>(STORAGE_KEYS.renewals, []);
  },

  async resetDemoData(): Promise<void> {
    writeStorage(STORAGE_KEYS.employees, SEED_EMPLOYEES);
    writeStorage(STORAGE_KEYS.records, SEED_RECORDS);
    writeStorage(STORAGE_KEYS.renewals, SEED_RENEWALS);
    localStorage.setItem(STORAGE_KEYS.seeded, 'true');
  },
};