'use strict';
/* Vercel serverless entry point.
   vercel.json rewrites every path to this function with the original path
   in ?__path=..., because req.url arrives rewritten to this file.
   If Vercel preserves the original url instead, it is used as is. */
const { server } = require('../server.js');

module.exports = (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname === '/api/index.js') {
      /* Vercel may carry the rewrite query in req.query instead of req.url,
         and filesystem routing for /api/* can drop it entirely, so check
         every carrier before giving up on reconstruction. */
      const fromQuery = req.query && typeof req.query.__path === 'string'
        ? req.query.__path
        : (Array.isArray(req.query && req.query.__path) ? String(req.query.__path[0] || '') : null);
      const fromHeader = req.headers['x-vercel-original-path'] || null;
      const p = fromQuery !== null ? fromQuery
        : (u.searchParams.has('__path') ? u.searchParams.get('__path') : fromHeader);
      if (p !== null) req.url = '/' + p;
    }
  } catch { /* keep the original url */ }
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
