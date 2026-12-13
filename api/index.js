'use strict';
/* Vercel serverless entry point.
   vercel.json rewrites every path to this function with the original path
   in ?__path=..., because req.url arrives rewritten to this file.
   If Vercel preserves the original url instead, it is used as is. */
const { server } = require('../server.js');

module.exports = (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname === '/api/index.js' && u.searchParams.has('__path')) {
      req.url = '/' + u.searchParams.get('__path');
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
