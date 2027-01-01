type RecordCategory = 'certification' | 'license' | 'training' | 'medical';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = unknown>(): Promise<{ results: T[] }>;
  first<T = unknown>(): Promise<T | null>;
  run(): Promise<{ meta?: { changes?: number } }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB: D1Database;
}

interface EmployeeRow {
  id: string;
  nik: string;
  name: string;
  department: string;
  position: string;
  site: string;
  email: string;
  is_active: number;
}

interface RecordRow {
  id: string;
  employee_id: string;
  category: RecordCategory;
  title: string;
  certificate_number: string;
  provider: string;
  issue_date: string;
  expiry_date: string | null;
  document_url: string;
  renewal_cost: number;
  notes: string;
  updated_at: string;
}

interface RenewalLogRow {
  id: string;
  record_id: string;
  employee_id: string;
  title: string;
  previous_certificate_number: string;
  previous_issue_date: string;
  previous_expiry_date: string | null;
  renewed_at: string;
  notes: string;
}

const VALID_CATEGORIES = new Set<RecordCategory>([
  'certification',
  'license',
  'training',
  'medical',
]);

function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function mapEmployee(row: EmployeeRow) {
  return {
    id: row.id,
    nik: row.nik,
    name: row.name,
    department: row.department,
    position: row.position,
    site: row.site,
    email: row.email ?? '',
    isActive: Boolean(row.is_active),
  };
}

function mapRecord(row: RecordRow) {
  return {
    id: row.id,
    employeeId: row.employee_id,
    category: row.category,
    title: row.title,
    certificateNumber: row.certificate_number,
    provider: row.provider,
    issueDate: row.issue_date,
    expiryDate: row.expiry_date ?? null,
    documentUrl: row.document_url ?? '',
    renewalCost: Number(row.renewal_cost ?? 0),
    notes: row.notes ?? '',
    updatedAt: row.updated_at,
  };
}

function mapRenewalLog(row: RenewalLogRow) {
  return {
    id: row.id,
    recordId: row.record_id,
    employeeId: row.employee_id,
    title: row.title,
    previousCertificateNumber: row.previous_certificate_number,
    previousIssueDate: row.previous_issue_date,
    previousExpiryDate: row.previous_expiry_date ?? null,
    renewedAt: row.renewed_at,
    notes: row.notes ?? '',
  };
}

async function parseJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function sanitizeCost(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
}

function handleDbError(err: unknown): Response {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('UNIQUE constraint')) {
    return Response.json(
      { error: 'NIK sudah terdaftar. Gunakan NIK yang berbeda.' },
      { status: 409 }
    );
  }
  if (msg.includes('FOREIGN KEY constraint')) {
    return Response.json(
      { error: 'Data karyawan terkait tidak ditemukan.' },
      { status: 400 }
    );
  }
  return Response.json(
    { error: 'Terjadi kesalahan pada database.', detail: msg },
    { status: 500 }
  );
}

async function handleResetDemo(db: D1Database): Promise<Response> {
  const now = new Date().toISOString();
  await db.batch([
    db.prepare('DELETE FROM renewal_logs'),
    db.prepare('DELETE FROM compliance_records'),
    db.prepare('DELETE FROM employees'),
    db.prepare(`
      INSERT INTO employees (id, nik, name, department, position, site, email, is_active) VALUES
        ('emp-1', 'EMP-001', 'Budi Santoso', 'Operations', 'Supervisor Produksi', 'Site Utama', 'budi.santoso@contoh.co.id', 1),
        ('emp-2', 'EMP-002', 'Siti Rahma', 'HSE', 'Safety Officer', 'Site Utama', 'siti.rahma@contoh.co.id', 1),
        ('emp-3', 'EMP-003', 'Andi Wijaya', 'Maintenance', 'Teknisi Alat Berat', 'Site B', 'andi.wijaya@contoh.co.id', 1),
        ('emp-4', 'EMP-004', 'Dewi Lestari', 'HRGA', 'HR Compliance Specialist', 'Head Office', 'dewi.lestari@contoh.co.id', 1),
        ('emp-5', 'EMP-005', 'Rizky Pratama', 'Operations', 'Operator Unit', 'Site B', 'rizky.pratama@contoh.co.id', 1)
    `),
    db
      .prepare(`
        INSERT INTO compliance_records (
          id, employee_id, category, title, certificate_number, provider,
          issue_date, expiry_date, document_url, renewal_cost, notes, updated_at
        ) VALUES
          ('rec-1', 'emp-1', 'certification', 'POP (Pengawas Operasional Pertama)', 'POP-2024-08812', 'LSP Pertambangan', date('now', '-700 days'), date('now', '+18 days'), 'https://drive.google.com', 4500000, 'Jadwalkan refreshment minggu depan.', ?),
          ('rec-2', 'emp-1', 'license', 'SIMPER (Surat Izin Mengemudi Perusahaan)', 'SMPR-A-1042', 'HSE Internal', date('now', '-380 days'), date('now', '-12 days'), '', 0, 'Segera blokir akses unit sampai uji ulang selesai.', ?),
          ('rec-3', 'emp-2', 'certification', 'Ahli K3 Umum (AK3U)', 'AK3U-KEMNAKER-5521', 'Kemnaker RI', date('now', '-950 days'), date('now', '+45 days'), 'https://drive.google.com', 6000000, 'Siapkan berkas perpanjangan SKP.', ?),
          ('rec-4', 'emp-3', 'license', 'SIO Operator Forklift Kelas II', 'SIO-FL-77219', 'PJK3 Mitra Mandiri', date('now', '-200 days'), date('now', '+165 days'), 'https://drive.google.com', 2750000, '', ?),
          ('rec-5', 'emp-3', 'medical', 'Medical Check-Up (MCU) Tahunan', 'MCU-2026-0311', 'Klinik Medika Utama', date('now', '-350 days'), date('now', '+15 days'), '', 950000, 'Slot MCU dijadwalkan di shift pagi.', ?),
          ('rec-6', 'emp-4', 'training', 'Induksi K3 & Leadership Dasar', 'TRN-HR-2026-019', 'Internal Academy', date('now', '-120 days'), NULL, '', 0, 'Training wajib satu kali untuk karyawan tetap.', ?),
          ('rec-7', 'emp-5', 'training', 'Basic Fire Fighting & First Aid (P3K)', 'P3K-2025-9940', 'Damkar & PMI', date('now', '-310 days'), date('now', '+55 days'), '', 1500000, 'Ikut batch Q1.', ?)
      `)
      .bind(now, now, now, now, now, now, now),
    db.prepare(`
      INSERT INTO renewal_logs (
        id, record_id, employee_id, title, previous_certificate_number,
        previous_issue_date, previous_expiry_date, renewed_at, notes
      ) VALUES
        ('ren-1', 'rec-4', 'emp-3', 'SIO Operator Forklift Kelas II', 'SIO-FL-61004', date('now', '-1300 days'), date('now', '-205 days'), strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-200 days'), 'Perpanjangan rutin 3 tahunan lulus uji praktik.')
    `),
  ]);

  return Response.json({ ok: true });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    try {
      // Health check + tes koneksi D1
      if (pathname === '/api/health' && method === 'GET') {
        const ping = await env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
        return Response.json({
          ok: ping?.ok === 1,
          service: 'certificate-training-tracking',
          database: 'd1',
        });
      }

      // EMPLOYEES: GET & POST
      if (pathname === '/api/employees') {
        if (method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT * FROM employees ORDER BY nik ASC'
          ).all<EmployeeRow>();
          return Response.json(results.map(mapEmployee));
        }

        if (method === 'POST') {
          const body = await parseJson<Record<string, unknown>>(request);
          if (!body) {
            return Response.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
          }

          const nik = String(body.nik ?? '').trim();
          const name = String(body.name ?? '').trim();
          const department = String(body.department ?? '').trim();
          const position = String(body.position ?? '').trim();
          const site = String(body.site ?? '').trim();
          const email = String(body.email ?? '').trim();
          const isActive = body.isActive === false ? 0 : 1;

          if (!nik || !name || !department || !position || !site) {
            return Response.json(
              { error: 'NIK, nama, departemen, jabatan, dan site wajib diisi.' },
              { status: 400 }
            );
          }

          const id = generateId('emp');
          await env.DB.prepare(
            `INSERT INTO employees (id, nik, name, department, position, site, email, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(id, nik, name, department, position, site, email, isActive)
            .run();

          return Response.json(
            {
              id,
              nik,
              name,
              department,
              position,
              site,
              email,
              isActive: Boolean(isActive),
            },
            { status: 201 }
          );
        }
      }

      // EMPLOYEES/:id: PUT & DELETE
      const empMatch = pathname.match(/^\/api\/employees\/([^/]+)$/);
      if (empMatch) {
        const id = decodeURIComponent(empMatch[1]);

        if (method === 'PUT') {
          const existing = await env.DB.prepare(
            'SELECT id FROM employees WHERE id = ?'
          )
            .bind(id)
            .first();
          if (!existing) {
            return Response.json(
              { error: 'Data karyawan tidak ditemukan.' },
              { status: 404 }
            );
          }

          const body = await parseJson<Record<string, unknown>>(request);
          if (!body) {
            return Response.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
          }

          const nik = String(body.nik ?? '').trim();
          const name = String(body.name ?? '').trim();
          const department = String(body.department ?? '').trim();
          const position = String(body.position ?? '').trim();
          const site = String(body.site ?? '').trim();
          const email = String(body.email ?? '').trim();
          const isActive = body.isActive === false ? 0 : 1;

          if (!nik || !name || !department || !position || !site) {
            return Response.json(
              { error: 'NIK, nama, departemen, jabatan, dan site wajib diisi.' },
              { status: 400 }
            );
          }

          await env.DB.prepare(
            `UPDATE employees
             SET nik = ?, name = ?, department = ?, position = ?, site = ?, email = ?, is_active = ?
             WHERE id = ?`
          )
            .bind(nik, name, department, position, site, email, isActive, id)
            .run();

          return Response.json({
            id,
            nik,
            name,
            department,
            position,
            site,
            email,
            isActive: Boolean(isActive),
          });
        }

        if (method === 'DELETE') {
          const existing = await env.DB.prepare(
            'SELECT id FROM employees WHERE id = ?'
          )
            .bind(id)
            .first();
          if (!existing) {
            return Response.json(
              { error: 'Data karyawan tidak ditemukan.' },
              { status: 404 }
            );
          }

          await env.DB.batch([
            env.DB.prepare(
              `DELETE FROM renewal_logs
               WHERE employee_id = ?
                  OR record_id IN (SELECT id FROM compliance_records WHERE employee_id = ?)`
            ).bind(id, id),
            env.DB.prepare(
              'DELETE FROM compliance_records WHERE employee_id = ?'
            ).bind(id),
            env.DB.prepare('DELETE FROM employees WHERE id = ?').bind(id),
          ]);

          return Response.json({ ok: true });
        }
      }

      // RECORDS: GET & POST
      if (pathname === '/api/records') {
        if (method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT * FROM compliance_records ORDER BY updated_at DESC'
          ).all<RecordRow>();
          return Response.json(results.map(mapRecord));
        }

        if (method === 'POST') {
          const body = await parseJson<Record<string, unknown>>(request);
          if (!body) {
            return Response.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
          }

          const employeeId = String(body.employeeId ?? '').trim();
          const category = String(body.category ?? '') as RecordCategory;
          const title = String(body.title ?? '').trim();
          const certificateNumber = String(body.certificateNumber ?? '').trim();
          const provider = String(body.provider ?? '').trim();
          const issueDate = String(body.issueDate ?? '').trim();
          const expiryDate = body.expiryDate ? String(body.expiryDate).trim() : null;
          const documentUrl = String(body.documentUrl ?? '').trim();
          const renewalCost = sanitizeCost(body.renewalCost);
          const notes = String(body.notes ?? '').trim();
          const updatedAt = new Date().toISOString();

          if (
            !employeeId ||
            !VALID_CATEGORIES.has(category) ||
            !title ||
            !certificateNumber ||
            !provider ||
            !issueDate
          ) {
            return Response.json(
              { error: 'Data sertifikasi belum lengkap atau kategori tidak valid.' },
              { status: 400 }
            );
          }

          const id = generateId('rec');
          await env.DB.prepare(
            `INSERT INTO compliance_records (
               id, employee_id, category, title, certificate_number, provider,
               issue_date, expiry_date, document_url, renewal_cost, notes, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              id,
              employeeId,
              category,
              title,
              certificateNumber,
              provider,
              issueDate,
              expiryDate,
              documentUrl,
              renewalCost,
              notes,
              updatedAt
            )
            .run();

          return Response.json(
            {
              id,
              employeeId,
              category,
              title,
              certificateNumber,
              provider,
              issueDate,
              expiryDate,
              documentUrl,
              renewalCost,
              notes,
              updatedAt,
            },
            { status: 201 }
          );
        }
      }

      // RECORDS/:id/renew: POST (atomik: arsip lama + update baru)
      const renewMatch = pathname.match(/^\/api\/records\/([^/]+)\/renew$/);
      if (renewMatch && method === 'POST') {
        const id = decodeURIComponent(renewMatch[1]);
        const current = await env.DB.prepare(
          'SELECT * FROM compliance_records WHERE id = ?'
        )
          .bind(id)
          .first<RecordRow>();

        if (!current) {
          return Response.json(
            { error: 'Data sertifikasi tidak ditemukan.' },
            { status: 404 }
          );
        }

        const body = await parseJson<Record<string, unknown>>(request);
        if (!body) {
          return Response.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
        }

        const certificateNumber = String(body.certificateNumber ?? '').trim();
        const issueDate = String(body.issueDate ?? '').trim();
        const expiryDate = body.expiryDate ? String(body.expiryDate).trim() : null;
        const documentUrl = String(body.documentUrl ?? '').trim();
        const renewalCost = sanitizeCost(body.renewalCost);
        const notes = String(body.notes ?? '').trim();
        const now = new Date().toISOString();
        const logId = generateId('ren');

        if (!certificateNumber || !issueDate) {
          return Response.json(
            { error: 'Nomor sertifikat dan tanggal terbit baru wajib diisi.' },
            { status: 400 }
          );
        }

        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO renewal_logs (
               id, record_id, employee_id, title, previous_certificate_number,
               previous_issue_date, previous_expiry_date, renewed_at, notes
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            logId,
            current.id,
            current.employee_id,
            current.title,
            current.certificate_number,
            current.issue_date,
            current.expiry_date,
            now,
            notes
          ),
          env.DB.prepare(
            `UPDATE compliance_records
             SET certificate_number = ?, issue_date = ?, expiry_date = ?,
                 document_url = ?, renewal_cost = ?, notes = ?, updated_at = ?
             WHERE id = ?`
          ).bind(
            certificateNumber,
            issueDate,
            expiryDate,
            documentUrl,
            renewalCost,
            notes,
            now,
            id
          ),
        ]);

        return Response.json(
          mapRecord({
            ...current,
            certificate_number: certificateNumber,
            issue_date: issueDate,
            expiry_date: expiryDate,
            document_url: documentUrl,
            renewal_cost: renewalCost,
            notes,
            updated_at: now,
          })
        );
      }

      // RECORDS/:id: PUT & DELETE
      const recMatch = pathname.match(/^\/api\/records\/([^/]+)$/);
      if (recMatch) {
        const id = decodeURIComponent(recMatch[1]);

        if (method === 'PUT') {
          const existing = await env.DB.prepare(
            'SELECT id FROM compliance_records WHERE id = ?'
          )
            .bind(id)
            .first();
          if (!existing) {
            return Response.json(
              { error: 'Data sertifikasi tidak ditemukan.' },
              { status: 404 }
            );
          }

          const body = await parseJson<Record<string, unknown>>(request);
          if (!body) {
            return Response.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
          }

          const employeeId = String(body.employeeId ?? '').trim();
          const category = String(body.category ?? '') as RecordCategory;
          const title = String(body.title ?? '').trim();
          const certificateNumber = String(body.certificateNumber ?? '').trim();
          const provider = String(body.provider ?? '').trim();
          const issueDate = String(body.issueDate ?? '').trim();
          const expiryDate = body.expiryDate ? String(body.expiryDate).trim() : null;
          const documentUrl = String(body.documentUrl ?? '').trim();
          const renewalCost = sanitizeCost(body.renewalCost);
          const notes = String(body.notes ?? '').trim();
          const updatedAt = new Date().toISOString();

          if (
            !employeeId ||
            !VALID_CATEGORIES.has(category) ||
            !title ||
            !certificateNumber ||
            !provider ||
            !issueDate
          ) {
            return Response.json(
              { error: 'Data sertifikasi belum lengkap atau kategori tidak valid.' },
              { status: 400 }
            );
          }

          await env.DB.prepare(
            `UPDATE compliance_records
             SET employee_id = ?, category = ?, title = ?, certificate_number = ?,
                 provider = ?, issue_date = ?, expiry_date = ?, document_url = ?,
                 renewal_cost = ?, notes = ?, updated_at = ?
             WHERE id = ?`
          )
            .bind(
              employeeId,
              category,
              title,
              certificateNumber,
              provider,
              issueDate,
              expiryDate,
              documentUrl,
              renewalCost,
              notes,
              updatedAt,
              id
            )
            .run();

          return Response.json({
            id,
            employeeId,
            category,
            title,
            certificateNumber,
            provider,
            issueDate,
            expiryDate,
            documentUrl,
            renewalCost,
            notes,
            updatedAt,
          });
        }

        if (method === 'DELETE') {
          const existing = await env.DB.prepare(
            'SELECT id FROM compliance_records WHERE id = ?'
          )
            .bind(id)
            .first();
          if (!existing) {
            return Response.json(
              { error: 'Data sertifikasi tidak ditemukan.' },
              { status: 404 }
            );
          }

          await env.DB.batch([
            env.DB.prepare('DELETE FROM renewal_logs WHERE record_id = ?').bind(id),
            env.DB.prepare('DELETE FROM compliance_records WHERE id = ?').bind(id),
          ]);

          return Response.json({ ok: true });
        }
      }

      // RENEWAL LOGS: GET
      if (pathname === '/api/renewals' && method === 'GET') {
        const { results } = await env.DB.prepare(
          'SELECT * FROM renewal_logs ORDER BY renewed_at DESC'
        ).all<RenewalLogRow>();
        return Response.json(results.map(mapRenewalLog));
      }

      // RESET DEMO (khusus masa uji coba MVP — hapus sebelum input data asli!)
      if (pathname === '/api/reset-demo' && method === 'POST') {
        return await handleResetDemo(env.DB);
      }

      return Response.json(
        { error: 'Endpoint tidak ditemukan.' },
        { status: 404 }
      );
    } catch (err) {
      return handleDbError(err);
    }
  },
};