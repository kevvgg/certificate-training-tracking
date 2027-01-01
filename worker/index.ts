interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  // Di Tahap 7 nanti tinggal tambahkan:
  // DB: D1Database;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return Response.json({
        ok: true,
        service: 'certificate-training-tracking',
      });
    }

    if (url.pathname.startsWith('/api/')) {
      return Response.json(
        { error: 'Endpoint tidak ditemukan' },
        { status: 404 }
      );
    }

    return env.ASSETS.fetch(request);
  },
};