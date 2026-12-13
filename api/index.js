'use strict';
/* Vercel serverless entry point.
   vercel.json rewrites every path to this function with the original path
   in ?__path=..., because req.url arrives rewritten to this file.
   If Vercel preserves the original url instead, it is used as is. */
const { server } = require('../server.js');

module.exports = (req, res) => {
  const origUrl = req.url;
  if (req.headers['x-acara-debug-path']) {
    const picked = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (k.startsWith('x-vercel') || k === 'x-matched-path' || k === 'x-forwarded-uri' || k === 'x-forwarded-host') picked[k] = v;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ url: req.url, query: req.query || null, picked }));
    return;
  }
  try {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname === '/api/index.js' || u.pathname.startsWith('/api/index.js/')) {
      /* The rewrite carries the original path as a path segment after the
         function name (/api/index.js/pricing), because Vercel does not
         forward rewrite query strings to the function. Query and header
         carriers are kept as fallbacks for direct invocations. */
      const rest = u.pathname.slice('/api/index.js'.length);
      if (rest && rest !== '/') {
        req.url = rest + u.search;
      } else {
        const fromQuery = req.query && typeof req.query.__path === 'string'
          ? req.query.__path
          : (Array.isArray(req.query && req.query.__path) ? String(req.query.__path[0] || '') : null);
        const fromHeader = req.headers['x-matched-path'] || req.headers['x-vercel-original-path'] || null;
        const p = fromQuery !== null ? fromQuery
          : (u.searchParams.has('__path') ? u.searchParams.get('__path') : fromHeader);
        req.url = '/' + (p || '') + u.search;
      }
    }
  } catch { /* keep the original url */ }
  console.log('[vercel-req]', req.method, origUrl, '->', req.url, 'query=', JSON.stringify(req.query || null), 'matched=', req.headers['x-matched-path'] || null);
  try {
    server.emit('request', req, res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Terjadi kesalahan pada server.' }));
    }
  }
};
