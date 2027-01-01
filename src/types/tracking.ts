export type RecordCategory = 'certification' | 'license' | 'training' | 'medical';

export type ComplianceStatus =
  | 'expired'
  | 'critical'
  | 'warning'
  | 'valid'
  | 'no_expiry';

export interface Employee {
  id: string;
  nik: string;
  name: string;
  department: string;
  position: string;
  site: string;
  email: string;
  isActive: boolean;
}

export interface ComplianceRecord {
  id: string;
  employeeId: string;
  category: RecordCategory;
  title: string;
  certificateNumber: string;
  provider: string;
  issueDate: string; // YYYY-MM-DD
  expiryDate: string | null; // null = permanen / tanpa expired
  documentUrl: string;
  renewalCost: number;
  notes: string;
  updatedAt: string; // ISO string
}

export interface RenewalLog {
  id: string;
  recordId: string;
  employeeId: string;
  title: string;
  previousCertificateNumber: string;
  previousIssueDate: string;
  previousExpiryDate: string | null;
  renewedAt: string; // ISO string
  notes: string;
}

export interface EnrichedRecord extends ComplianceRecord {
  employee: Employee;
  daysRemaining: number | null;
  status: ComplianceStatus;
}