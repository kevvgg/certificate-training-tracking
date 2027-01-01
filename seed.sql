INSERT OR IGNORE INTO employees (id, nik, name, department, position, site, email, is_active) VALUES
  ('emp-1', 'EMP-001', 'Budi Santoso', 'Operations', 'Supervisor Produksi', 'Site Utama', 'budi.santoso@contoh.co.id', 1),
  ('emp-2', 'EMP-002', 'Siti Rahma', 'HSE', 'Safety Officer', 'Site Utama', 'siti.rahma@contoh.co.id', 1),
  ('emp-3', 'EMP-003', 'Andi Wijaya', 'Maintenance', 'Teknisi Alat Berat', 'Site B', 'andi.wijaya@contoh.co.id', 1),
  ('emp-4', 'EMP-004', 'Dewi Lestari', 'HRGA', 'HR Compliance Specialist', 'Head Office', 'dewi.lestari@contoh.co.id', 1),
  ('emp-5', 'EMP-005', 'Rizky Pratama', 'Operations', 'Operator Unit', 'Site B', 'rizky.pratama@contoh.co.id', 1);

INSERT OR IGNORE INTO compliance_records (
  id, employee_id, category, title, certificate_number, provider,
  issue_date, expiry_date, document_url, renewal_cost, notes, updated_at
) VALUES
  ('rec-1', 'emp-1', 'certification', 'POP (Pengawas Operasional Pertama)', 'POP-2024-08812', 'LSP Pertambangan', date('now', '-700 days'), date('now', '+18 days'), 'https://drive.google.com', 4500000, 'Jadwalkan refreshment minggu depan.', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('rec-2', 'emp-1', 'license', 'SIMPER (Surat Izin Mengemudi Perusahaan)', 'SMPR-A-1042', 'HSE Internal', date('now', '-380 days'), date('now', '-12 days'), '', 0, 'Segera blokir akses unit sampai uji ulang selesai.', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('rec-3', 'emp-2', 'certification', 'Ahli K3 Umum (AK3U)', 'AK3U-KEMNAKER-5521', 'Kemnaker RI', date('now', '-950 days'), date('now', '+45 days'), 'https://drive.google.com', 6000000, 'Siapkan berkas perpanjangan SKP.', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('rec-4', 'emp-3', 'license', 'SIO Operator Forklift Kelas II', 'SIO-FL-77219', 'PJK3 Mitra Mandiri', date('now', '-200 days'), date('now', '+165 days'), 'https://drive.google.com', 2750000, '', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('rec-5', 'emp-3', 'medical', 'Medical Check-Up (MCU) Tahunan', 'MCU-2026-0311', 'Klinik Medika Utama', date('now', '-350 days'), date('now', '+15 days'), '', 950000, 'Slot MCU dijadwalkan di shift pagi.', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('rec-6', 'emp-4', 'training', 'Induksi K3 & Leadership Dasar', 'TRN-HR-2026-019', 'Internal Academy', date('now', '-120 days'), NULL, '', 0, 'Training wajib satu kali untuk karyawan tetap.', strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  ('rec-7', 'emp-5', 'training', 'Basic Fire Fighting & First Aid (P3K)', 'P3K-2025-9940', 'Damkar & PMI', date('now', '-310 days'), date('now', '+55 days'), '', 1500000, 'Ikut batch Q1.', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

INSERT OR IGNORE INTO renewal_logs (
  id, record_id, employee_id, title, previous_certificate_number,
  previous_issue_date, previous_expiry_date, renewed_at, notes
) VALUES
  ('ren-1', 'rec-4', 'emp-3', 'SIO Operator Forklift Kelas II', 'SIO-FL-61004', date('now', '-1300 days'), date('now', '-205 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-200 days'), 'Perpanjangan rutin 3 tahunan lulus uji praktik.');