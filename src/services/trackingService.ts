import type { ComplianceRecord, Employee, RenewalLog } from '../types/tracking';

export interface RenewPayload {
  certificateNumber: string;
  issueDate: string;
  expiryDate: string | null;
  documentUrl: string;
  renewalCost: number;
  notes: string;
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, { ...init, headers });
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const serverMessage =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Permintaan gagal (${response.status}).`;
    throw new Error(serverMessage);
  }

  return data as T;
}

export const trackingService = {
  async listEmployees(): Promise<Employee[]> {
    return apiRequest<Employee[]>('/api/employees');
  },

  async saveEmployee(
    input: Omit<Employee, 'id'>,
    id?: string
  ): Promise<Employee> {
    if (id) {
      return apiRequest<Employee>(`/api/employees/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(input),
      });
    }
    return apiRequest<Employee>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async deleteEmployee(id: string): Promise<void> {
    await apiRequest<{ ok: boolean }>(
      `/api/employees/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  async listRecords(): Promise<ComplianceRecord[]> {
    return apiRequest<ComplianceRecord[]>('/api/records');
  },

  async saveRecord(
    input: Omit<ComplianceRecord, 'id' | 'updatedAt'>,
    id?: string
  ): Promise<ComplianceRecord> {
    if (id) {
      return apiRequest<ComplianceRecord>(
        `/api/records/${encodeURIComponent(id)}`,
        {
          method: 'PUT',
          body: JSON.stringify(input),
        }
      );
    }
    return apiRequest<ComplianceRecord>('/api/records', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async deleteRecord(id: string): Promise<void> {
    await apiRequest<{ ok: boolean }>(
      `/api/records/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  async renewRecord(
    id: string,
    payload: RenewPayload
  ): Promise<ComplianceRecord> {
    return apiRequest<ComplianceRecord>(
      `/api/records/${encodeURIComponent(id)}/renew`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  async listRenewalLogs(): Promise<RenewalLog[]> {
    return apiRequest<RenewalLog[]>('/api/renewals');
  },

  async resetDemoData(): Promise<void> {
    await apiRequest<{ ok: boolean }>('/api/reset-demo', {
      method: 'POST',
    });
  },
};