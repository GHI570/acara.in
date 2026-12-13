'use strict';
/* Test harness only: serves the Vercel entry handler over a local port. */
const http = require('node:http');
const handler = require('../api/index.js');
const port = Number(process.env.PORT || 3000);
http.createServer(handler).listen(port, '127.0.0.1', () => console.log('vercel-entry ready'));
