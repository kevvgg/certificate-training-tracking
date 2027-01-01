CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  nik TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  position TEXT NOT NULL,
  site TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS compliance_records (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  certificate_number TEXT NOT NULL,
  provider TEXT NOT NULL,
  issue_date TEXT NOT NULL,
  expiry_date TEXT,
  document_url TEXT NOT NULL DEFAULT '',
  renewal_cost INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS renewal_logs (
  id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  title TEXT NOT NULL,
  previous_certificate_number TEXT NOT NULL,
  previous_issue_date TEXT NOT NULL,
  previous_expiry_date TEXT,
  renewed_at TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (record_id) REFERENCES compliance_records(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_records_employee_id ON compliance_records(employee_id);
CREATE INDEX IF NOT EXISTS idx_records_expiry_date ON compliance_records(expiry_date);
CREATE INDEX IF NOT EXISTS idx_renewals_record_id ON renewal_logs(record_id);