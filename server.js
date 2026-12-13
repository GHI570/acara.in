'use strict';
/* Acara.in MVP, zero-dependency Node.js server.
   Data model per PRD §7 (Users, Events, Guests, Sessions) in SQLite.
   Templates are static config (no admin CRUD in MVP scope). */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
/* On Vercel there is no persistent filesystem, so the DB lives in /tmp and
   resets whenever the function instance recycles. That path is demo-only;
   real production on Vercel needs a hosted Postgres (see README). */
const DB_PATH = process.env.DATA_DB || (process.env.VERCEL ? '/tmp/acara.db' : path.join(ROOT, 'data.db'));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const HOST = process.env.HOST || (IS_PROD ? '0.0.0.0' : '127.0.0.1');

const EVENT_TYPES = ['wedding', 'birthday', 'graduation', 'seminar', 'workshop', 'gathering', 'other'];
const EVENT_TYPE_LABELS = {
  wedding: 'Pernikahan', birthday: 'Ulang Tahun', graduation: 'Wisuda',
  seminar: 'Seminar', workshop: 'Workshop', gathering: 'Gathering', other: 'Lainnya',
};
const TEMPLATES = [
  {
    id: 'elegant', name: 'Elegant', category: 'Romantis & timeless', tier: 'free',
    description: 'Tipografi serif editorial, banyak ruang kosong, palet netral lembut, dan fotografi besar. Untuk pernikahan dan acara formal.',
    ideal_for: 'Wedding, anniversary, acara formal',
  },
  {
    id: 'minimalist', name: 'Minimalist', category: 'Bersih & fungsional', tier: 'free',
    description: 'Sans-serif, grid kuat, tanpa dekorasi berlebih. Informasi acara mudah dipindai dalam hitungan detik.',
    ideal_for: 'Wisuda, seminar, corporate gathering',
  },
  {
    id: 'modern', name: 'Modern', category: 'Berani & ekspresif', tier: 'premium',
    description: 'Tipografi besar, layout asimetris, blok warna khas, dan hierarki dinamis. Untuk acara yang ingin tampil berbeda.',
    ideal_for: 'Ulang tahun, komunitas, creative gathering',
  },
  {
    id: 'botanical', name: 'Botanical', category: 'Premium · Taman bunga', tier: 'premium',
    description: 'Sage dan krem lembut dengan lengkung foto ala taman. Terasa organik dan tenang untuk pernikahan outdoor.',
    ideal_for: 'Wedding garden party, bridal shower',
  },
  {
    id: 'vintage-film', name: 'Vintage Film', category: 'Premium · Retro hangat', tier: 'premium',
    description: 'Nuansa film analog: foto polaroid miring, typewriter, dan garis putus-putus. Nostalgic tapi tetap rapi.',
    ideal_for: 'Reuni, anniversary, acara keluarga',
  },
  {
    id: 'scandi', name: 'Scandinavian', category: 'Premium · Airy minimal', tier: 'premium',
    description: 'Off-white hangat, beige, dan ruang kosong luas khas Skandinavia. Bersih, terang, dan profesional.',
    ideal_for: 'Wisuda, seminar, corporate gathering',
  },
  {
    id: 'sunset', name: 'Sunset', category: 'Premium · Hangat & ceria', tier: 'premium',
    description: 'Palet senja oranye-koral dengan layout split dinamis. Ceria dan fotogenik untuk acara sore hari.',
    ideal_for: 'Ulang tahun outdoor, gathering, engagement',
  },
  {
    id: 'ocean', name: 'Ocean', category: 'Premium · Coastal', tier: 'premium',
    description: 'Biru laut dalam dengan aksen ombak. Segar dan lapang untuk acara di dekat pantai atau bernuansa tropis.',
    ideal_for: 'Beach wedding, gathering komunitas',
  },
  {
    id: 'retro-pop', name: 'Retro Pop', category: 'Premium · Playful bold', tier: 'premium',
    description: 'Poster pop-retro: border hitam tegas, bayangan solid, dan warna primer yang berani. Penuh energi.',
    ideal_for: 'Ulang tahun muda, acara komunitas kreatif',
  },
  {
    id: 'sakura', name: 'Sakura', category: 'Premium · Lembut Jepang', tier: 'premium',
    description: 'Pink sakura lembut di atas ivory, titik pola halus, dan lengkung elegan. Ringan, manis, dan romantis.',
    ideal_for: 'Wedding, engagement, anniversary',
  },
  {
    id: 'royal-gold', name: 'Royal Gold', category: 'VIP · Mewah klasik', tier: 'vip',
    description: 'Desain VIP: charcoal tua dengan aksen emas dan serif formal berbingkai ganda. Paling mewah di katalog.',
    ideal_for: 'Wedding mewah, gala, acara formal prestisius',
  },
  {
    id: 'neon-nights', name: 'Neon Nights', category: 'VIP · Urban bold', tier: 'vip',
    description: 'Desain VIP: langit malam dengan aksen neon elektrik dan tipografi poster besar. Berani dan tak terlupakan.',
    ideal_for: 'Party malam, komunitas kreatif, brand event',
  },
  {
    id: 'luxury-noir', name: 'Luxury Noir', category: 'VIP · Fashion editorial', tier: 'vip',
    description: 'Desain VIP: hitam-putih kontras tinggi ala editorial fashion, foto grayscale, dan tipografi raksasa.',
    ideal_for: 'Gala, launching brand, acara formal eksklusif',
  },
];
const ATTENDANCE = ['invited', 'attending', 'not_attending', 'maybe'];
const COVER_WEDDING = 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=70';
const COVER_GRAD = 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1600&q=70';
const COVER_PARTY = 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1600&q=70';

/* ---------------- database ---------------- */
let db;
try {
  db = new DatabaseSync(DB_PATH);
} catch (e) {
  console.error('Gagal membuka database di ' + DB_PATH + ', fallback ke in-memory:', e.message);
  db = new DatabaseSync(':memory:');
}
const SCHEMA_SQL = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL DEFAULT 'other',
    description TEXT NOT NULL DEFAULT '',
    event_date TEXT NOT NULL,
    start_time TEXT NOT NULL DEFAULT '09:00',
    end_time TEXT NOT NULL DEFAULT '',
    venue_name TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    maps_url TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    template_id TEXT NOT NULL DEFAULT 'elegant',
    organizer_name TEXT NOT NULL DEFAULT '',
    contact_info TEXT NOT NULL DEFAULT '',
    dress_code TEXT NOT NULL DEFAULT '',
    max_guests INTEGER NOT NULL DEFAULT 2,
    rsvp_open INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS guests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    whatsapp_number TEXT NOT NULL DEFAULT '',
    attendance_status TEXT NOT NULL DEFAULT 'invited' CHECK (attendance_status IN ('invited','attending','not_attending','maybe')),
    guest_count INTEGER NOT NULL DEFAULT 1,
    message TEXT NOT NULL DEFAULT '',
    checkin_status TEXT NOT NULL DEFAULT 'pending' CHECK (checkin_status IN ('pending','checked_in')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    order_number TEXT NOT NULL UNIQUE,
    product_type TEXT NOT NULL CHECK (product_type IN ('premium_event','business_subscription')),
    amount INTEGER NOT NULL,
    currency TEXT NOT NULL DEFAULT 'IDR',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    provider_transaction_id TEXT,
    payment_method TEXT NOT NULL DEFAULT '',
    transaction_status TEXT NOT NULL DEFAULT 'pending',
    payment_url TEXT NOT NULL DEFAULT '',
    paid_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (provider, provider_transaction_id)
  );
  CREATE TABLE IF NOT EXISTS event_entitlements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL UNIQUE REFERENCES events(id) ON DELETE CASCADE,
    plan TEXT NOT NULL DEFAULT 'premium',
    status TEXT NOT NULL DEFAULT 'active',
    order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
    starts_at TEXT,
    expires_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS refunds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'requested',
    provider_refund_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS advertising_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL DEFAULT 'adsense',
    placement_key TEXT NOT NULL UNIQUE,
    is_enabled INTEGER NOT NULL DEFAULT 0,
    allowed_plans TEXT NOT NULL DEFAULT 'free',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id);
  CREATE INDEX IF NOT EXISTS idx_guests_event ON guests(event_id);
  CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
  CREATE INDEX IF NOT EXISTS idx_orders_event ON orders(event_id);
  CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
`;
function initSchemaDb(database) { database.exec(SCHEMA_SQL); }
initSchemaDb(db);
let dbBornEmpty = false;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
}
function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function slugify(text) {
  return String(text || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 60) || 'acara';
}
function uniqueSlug(base, excludeId) {
  let slug = slugify(base);
  let n = 2;
  const taken = (s) => db.prepare('SELECT id FROM events WHERE slug = ? AND id != ?').get(s, excludeId || 0);
  while (taken(slug)) slug = slugify(base) + '-' + (n++);
  return slug;
}

/* ---------------- seed (dev/demo only) ---------------- */
function seedDemo() {
  const demoSeedAllowed = process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_SEED === '1';
  if (!demoSeedAllowed || process.env.SEED_DEMO === '0') return;
  if (db.prepare('SELECT COUNT(*) c FROM users').get().c > 0) return;
  const day = 864e5;
  const d = (offset) => new Date(Date.now() + offset * day).toISOString().slice(0, 10);
  const ts = (daysAgo) => new Date(Date.now() - daysAgo * day).toISOString();
  const user = db.prepare("INSERT INTO users (name,email,password_hash) VALUES (?,?,?)")
    .run('Demo Organizer', 'demo@acara.in', hashPassword('demo1234'));
  const uid = Number(user.lastInsertRowid);

  const insEvent = db.prepare(`INSERT INTO events
    (user_id,name,slug,event_type,description,event_date,start_time,end_time,venue_name,address,maps_url,
     cover_image,template_id,organizer_name,contact_info,dress_code,max_guests,rsvp_open,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insGuest = db.prepare(`INSERT INTO guests
    (event_id,name,whatsapp_number,attendance_status,guest_count,message,checkin_status,created_at)
    VALUES (?,?,?,?,?,?,?,?)`);

  const e1 = Number(insEvent.run(uid, 'Pernikahan Dian & Raka', 'pernikahan-dian-raka', 'wedding',
    'Dengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada hari istimewa kami.',
    d(45), '10:00', '12:00', 'The Glasshouse', 'Jl. TB Simatupang No. 10, Jakarta Selatan',
    'https://maps.google.com/?q=The+Glasshouse+Jakarta', COVER_WEDDING, 'elegant',
    'Keluarga Besar Dian & Raka', '0812-3456-7890', 'Semi-formal, warna netral', 2, 1, 'published').lastInsertRowid);
  const e2 = Number(insEvent.run(uid, 'Wisuda & Seminar Karier 2026', 'wisuda-seminar-karier-2026', 'graduation',
    'Prosesi wisuda dilanjutkan dengan seminar karier bersama alumni. Terbuka untuk wisudawan dan keluarga.',
    d(20), '08:00', '15:00', 'Aula Utama Kampus', 'Jl. Pendidikan No. 5, Bandung',
    'https://maps.google.com/?q=Bandung', COVER_GRAD, 'minimalist',
    'Panitia Wisuda 2026', '0813-9876-5432', 'Jas & gaun wisuda', 2, 1, 'published').lastInsertRowid);
  const e3 = Number(insEvent.run(uid, 'Ulang Tahun ke-25 Nadia', 'ulang-tahun-nadia', 'birthday',
    '25 tahun! Rayakan bersama musik, makanan enak, dan orang-orang terdekat.',
    d(12), '19:00', '22:00', 'Rooftop Space Kemang', 'Jl. Kemang Raya No. 21, Jakarta Selatan',
    'https://maps.google.com/?q=Kemang+Jakarta', COVER_PARTY, 'modern',
    'Nadia & Friends', '0857-1111-2222', 'Casual chic', 3, 1, 'published').lastInsertRowid);

  const g = [
    [e1, 'Sinta Maharani', '08121110001', 'attending', 2, 'Sampai bertemu!', 'pending', 6],
    [e1, 'Budi Santoso', '08121110002', 'attending', 1, '', 'checked_in', 5],
    [e1, 'Ayu Lestari', '', 'attending', 2, 'Congrats Dian & Raka', 'pending', 4],
    [e1, 'Rizky Pratama', '08121110004', 'maybe', 1, 'Masih atur jadwal', 'pending', 3],
    [e1, 'Dewi Anggraini', '08121110005', 'not_attending', 0, 'Mohon maaf berhalangan', 'pending', 3],
    [e1, 'Fajar Nugroho', '08121110006', 'invited', 1, '', 'pending', 2],
    [e1, 'Keluarga Wijaya', '08121110007', 'invited', 4, '', 'pending', 1],
    [e2, 'Hana Pratiwi', '08132220001', 'attending', 2, '', 'pending', 4],
    [e2, 'Galih Ramadhan', '', 'attending', 1, '', 'pending', 2],
    [e2, 'Maya Kusuma', '08132220003', 'invited', 1, '', 'pending', 1],
    [e3, 'Tania Putri', '08573330001', 'attending', 1, 'Happy birthday Nad!', 'pending', 2],
    [e3, 'Dimas Aditya', '', 'maybe', 2, '', 'pending', 1],
  ];
  for (const row of g) insGuest.run(row[0], row[1], row[2], row[3], row[4], row[5], row[6], ts(row[7]));

  /* Demo premium: acara Modern (e3) sudah "terbeli", tanpa branding/iklan,
     bisa memakai template premium sendiri. Data seed khusus development. */
  const demoOrder = db.prepare(`INSERT INTO orders
    (user_id,event_id,order_number,product_type,amount,currency,status,created_at,updated_at)
    VALUES (?,?,?,'premium_event',39000,'IDR','paid',?,?)`)
    .run(uid, e3, 'ACARA-DEMO-PREMIUM', ts(10), ts(10));
  const demoOrderId = Number(demoOrder.lastInsertRowid);
  db.prepare(`INSERT INTO payments
    (order_id,provider,provider_transaction_id,payment_method,transaction_status,payment_url,paid_at,created_at,updated_at)
    VALUES (?,'mock','mock-demo-transaction','qris','settlement','',?,?,?)`)
    .run(demoOrderId, ts(10), ts(10), ts(10));
  db.prepare(`INSERT INTO event_entitlements (event_id,plan,status,order_id,starts_at,expires_at)
    VALUES (?,'premium','active',?, ?,NULL)`).run(e3, demoOrderId, ts(10));
}
try { dbBornEmpty = db.prepare('SELECT COUNT(*) c FROM users').get().c === 0; } catch { dbBornEmpty = false; }
try {
  seedDemo();
  db.prepare("INSERT OR IGNORE INTO advertising_config (provider,placement_key,is_enabled,allowed_plans) VALUES ('adsense','public_event_footer',0,'free')").run();
} catch (e) {
  console.error('Seed awal gagal, aplikasi tetap jalan dengan database kosong:', e.message);
}

/* ---------------- helpers ---------------- */
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const err = (status, message) => { throw new HttpError(status, message); };

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 1_000_000) { reject(new HttpError(413, 'Payload terlalu besar.')); req.destroy(); }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new HttpError(400, 'Body bukan JSON yang valid.')); }
    });
    req.on('error', reject);
  });
}
const clean = (v, max = 500) => String(v ?? '').trim().slice(0, max);
function optionalUrl(v, label) {
  const s = clean(v, 1000);
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) err(400, label + ' harus berupa URL http(s) yang valid.');
  return s;
}
function cookieToken(req) {
  const m = /(?:^|;\s*)acara_session=([^;]+)/.exec(req.headers.cookie || '');
  return m ? decodeURIComponent(m[1]) : '';
}
function currentUser(req) {
  const token = cookieToken(req);
  if (!token) return null;
  const row = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?').get(sha256(token));
  if (!row || row.expires_at < Date.now()) return null;
  return db.prepare('SELECT id,name,email,created_at FROM users WHERE id = ?').get(row.user_id) || null;
}
function cookieSecure(req) {
  if (process.env.COOKIE_SECURE) return process.env.COOKIE_SECURE === '1';
  return IS_PROD || req.headers['x-forwarded-proto'] === 'https';
}
function setSession(res, req, userId) {
  /* rotate: any session presented at login is invalidated (anti-fixation) */
  const presented = cookieToken(req);
  if (presented) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(presented));
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)')
    .run(sha256(token), userId, Date.now() + 30 * 864e5);
  res.setHeader('Set-Cookie',
    `acara_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${30 * 86400}${cookieSecure(req) ? '; Secure' : ''}`);
}
function clearSession(req, res) {
  const token = cookieToken(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
  res.setHeader('Set-Cookie',
    `acara_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${cookieSecure(req) ? '; Secure' : ''}`);
}
function requireUser(req) {
  const user = currentUser(req);
  if (!user) err(401, 'Silakan masuk terlebih dahulu.');
  return user;
}
const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Rate limiting in-memory (single-instance). X-Forwarded-For is only trusted
   behind a known proxy (TRUST_PROXY=1); otherwise an attacker can spoof it
   to rotate IPs and bypass every limiter below. */
function clientIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (xff) return xff;
  }
  return req.socket.remoteAddress || 'unknown';
}
const rateHits = new Map();
function ratePeek(key, windowMs) {
  const now = Date.now();
  const hits = (rateHits.get(key) || []).filter((t) => now - t < windowMs);
  rateHits.set(key, hits);
  return hits.length;
}
function ratePush(key) {
  const hits = rateHits.get(key) || [];
  hits.push(Date.now());
  rateHits.set(key, hits);
}
function rateLimited(key, limit, windowMs) {
  if (ratePeek(key, windowMs) >= limit) return true;
  ratePush(key);
  return false;
}
function rateReset(key) { rateHits.delete(key); }
/* 5 RSVP / 10 menit / IP+event (PRD §4.6 anti-spam) */
function rsvpRateLimited(req, eventId) {
  return rateLimited(clientIp(req) + ':rsvp:' + eventId, 5, 10 * 60e3);
}

/* ---------------- monetization: entitlements, payments, ads (PAYMENT.md) ---------------- */
const PREMIUM_PRICE = 39000; // Idr per event, one-time (PAYMENT.md §2.2)
const VIP_PRICE = 99000; // Idr per event, one-time, top tier above Premium
const PREMIUM_TEMPLATE_IDS = ['modern', 'botanical', 'vintage-film', 'scandi', 'sunset', 'ocean', 'retro-pop', 'sakura'];
const VIP_TEMPLATE_IDS = ['royal-gold', 'neon-nights', 'luxury-noir'];
const FREE_MAX_PUBLISHED = 1;

function withTx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { try { db.exec('ROLLBACK'); } catch { /* already rolled back */ } throw e; }
}

/* Centralized server-side entitlement resolution (PAYMENT.md §7).
   Business subscription (Fase 4) plugs in here later: an active subscription
   for the event owner will grant the same capabilities as premium. */
function entitlementsFor(eventId) {
  let plan = 'free';
  if (eventId) {
    const row = db.prepare('SELECT * FROM event_entitlements WHERE event_id = ?').get(eventId);
    if (row && row.status === 'active' && (row.plan === 'premium' || row.plan === 'vip')
        && (!row.expires_at || Date.parse(row.expires_at) > Date.now())) {
      plan = row.plan;
    }
  }
  const paid = plan !== 'free';
  return {
    plan, // 'free' | 'premium' | 'vip'
    canUsePremiumTemplates: paid,
    canUseVipTemplates: plan === 'vip',
    canRemoveBranding: paid,
    canExportGuests: paid,
    canUseQrCheckIn: paid,
    canViewAdvancedAnalytics: paid,
    canDisplayAds: !paid,
  };
}
function assertCanPublish(userId, existing, v) {
  if (v.status !== 'published') return;
  if (existing && existing.status === 'published') return; // already live: never retroactively block edits
  if (entitlementsFor(existing ? existing.id : null).plan !== 'free') return;
  const count = db.prepare("SELECT COUNT(*) c FROM events WHERE user_id = ? AND status = 'published' AND id != ?")
    .get(userId, existing ? existing.id : 0).c;
  if (count >= FREE_MAX_PUBLISHED) {
    err(403, 'Paket Gratis maksimal 1 acara aktif. Unpublish acara lain atau upgrade acara ini ke Premium (Rp39.000).');
  }
}
function advertisingConfig() {
  const row = db.prepare("SELECT * FROM advertising_config WHERE placement_key = 'public_event_footer'").get();
  const clientId = process.env.ADSENSE_CLIENT_ID || '';
  const slotId = process.env.ADSENSE_SLOT_ID || '';
  return {
    provider: row ? row.provider : 'none',
    enabled: !!(row && row.is_enabled && clientId && slotId),
    clientId, slotId,
  };
}
function isAdmin(user) {
  const list = String(process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return !!user && list.includes(String(user.email || '').toLowerCase());
}

/* Ephemeral-instance backup (Vercel demo path): snapshot the SQLite file to
   a private GitHub repo as backups/latest.db after mutations, and restore
   it on the first request of a fresh instance. Enabled only when both
   BACKUP_GITHUB_TOKEN and BACKUP_REPO (owner/repo) are set. The token must
   be fine-grained with Contents read/write on the backup repo only.
   GitHub's Contents API caps one file at 1MB, so this is a demo-scale
   safety net, not a production database strategy. */
let backupSha = null;
let backupLastAt = 0;
let backupRestoreAttempted = false;
let backupNextRestoreAt = 0;
function backupConfig() {
  const token = process.env.BACKUP_GITHUB_TOKEN || '';
  const repo = process.env.BACKUP_REPO || '';
  if (!token || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) return null;
  return { token, repo };
}
function backupHeaders(token) {
  return {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'acara-in-backup',
  };
}
async function snapshotBackup() {
  const cfg = backupConfig();
  if (!cfg) return;
  try {
    try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* in-memory db */ }
    const data = fs.readFileSync(DB_PATH);
    const body = { message: 'backup ' + new Date().toISOString(), content: data.toString('base64') };
    if (backupSha) body.sha = backupSha;
    const res = await fetch(`https://api.github.com/repos/${cfg.repo}/contents/backups/latest.db`, {
      method: 'PUT', headers: { ...backupHeaders(cfg.token), 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error('GitHub backup PUT ' + res.status);
    const j = await res.json().catch(() => ({}));
    if (j.content && j.content.sha) backupSha = j.content.sha;
    backupLastAt = Date.now();
  } catch (e) {
    console.error('Backup snapshot gagal:', e.message);
  }
}
async function ensureRestored() {
  if (backupRestoreAttempted || !dbBornEmpty || DB_PATH === ':memory:') return;
  if (Date.now() < backupNextRestoreAt) return;
  const cfg = backupConfig();
  if (!cfg) return;
  try {
    const res = await fetch(`https://api.github.com/repos/${cfg.repo}/contents/backups/latest.db`, {
      headers: backupHeaders(cfg.token),
    });
    if (res.status === 404) { backupNextRestoreAt = Date.now() + 1000; return; }
    if (!res.ok) throw new Error('GitHub backup GET ' + res.status);
    const j = await res.json();
    const buf = Buffer.from(String(j.content || '').replace(/\n/g, ''), 'base64');
    if (!buf.length || buf.length > 5 * 1024 * 1024) return;
    try { db.close(); } catch { /* already closed */ }
    for (const suffix of ['', '-wal', '-shm']) {
      try { fs.rmSync(DB_PATH + suffix, { force: true }); } catch { /* ignore */ }
    }
    fs.writeFileSync(DB_PATH, buf);
    db = new DatabaseSync(DB_PATH);
    initSchemaDb(db);
    backupSha = j.sha || null;
    backupLastAt = Date.now();
    backupRestoreAttempted = true;
    console.log('Database dipulihkan dari backup GitHub, ukuran ' + buf.length + ' bytes');
  } catch (e) {
    backupNextRestoreAt = Date.now() + 1000;
    console.error('Restore backup gagal, tetap pakai database lokal:', e.message);
    try {
      db = new DatabaseSync(DB_PATH);
      initSchemaDb(db);
    } catch {
      try { db = new DatabaseSync(':memory:'); initSchemaDb(db); } catch { /* fatal, request handler will 500 */ }
    }
  }
}

/* Provider-independent payment layer (PAYMENT.md §5.2):
   business logic sees {redirect_url} out and normalized webhook fields in. */
const sha512 = (s) => crypto.createHash('sha512').update(s).digest('hex');
const signPayload = (orderId, statusCode, gross, secret) => sha512(`${orderId}${statusCode}${gross}${secret}`);
const mockSecret = () => process.env.MOCK_WEBHOOK_SECRET || 'mock-dev-secret';
function midtransBase() {
  return process.env.MIDTRANS_IS_PRODUCTION === '1'
    ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';
}
async function midtransRequest(pathname, payload) {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) err(503, 'Pembayaran online belum dikonfigurasi di server (MIDTRANS_SERVER_KEY kosong).');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(midtransBase() + pathname, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', Accept: 'application/json',
        Authorization: 'Basic ' + Buffer.from(key + ':').toString('base64'),
      },
      body: JSON.stringify(payload), signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('Midtrans ' + pathname + ' failed', res.status, JSON.stringify(data).slice(0, 300));
      err(502, 'Penyedia pembayaran menolak permintaan. Silakan coba lagi nanti.');
    }
    return data;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    console.error('Midtrans request error:', e.message);
    err(502, 'Penyedia pembayaran tidak dapat dihubungi. Silakan coba lagi nanti.');
  } finally { clearTimeout(timer); }
}
const PAYMENT_PROVIDERS = {
  midtrans: {
    name: 'midtrans',
    async createTransaction({ order, user, event, origin }) {
      const payload = {
        transaction_details: { order_id: order.order_number, gross_amount: order.amount },
        item_details: [{ id: 'premium_event', price: order.amount, quantity: 1, name: ((order.amount >= VIP_PRICE ? 'VIP Event: ' : 'Premium Event: ') + event.name).slice(0, 100) }],
        customer_details: { first_name: String(user.name || 'Pengguna').slice(0, 50), email: user.email },
      };
      if (origin) payload.callbacks = { finish: `${origin}/dashboard/events/${event.id}?payment=return` };
      const data = await midtransRequest('/snap/v1/transactions', payload);
      if (!data.redirect_url) err(502, 'Penyedia pembayaran tidak mengembalikan URL checkout.');
      return { redirect_url: data.redirect_url };
    },
  },
  /* Development-only provider: simulates Snap checkout + signed webhook
     server-side. Hard-disabled in production (see paymentProvider). */
  mock: {
    name: 'mock',
    async createTransaction({ order }) { return { redirect_url: `/mock-pay/${order.order_number}` }; },
  },
};
function paymentProvider() {
  /* Production always uses Midtrans (mock is hard-disabled there).
     Outside production the mock is the default so a plain `npm start`
     can demo the full upgrade flow without any payment keys;
     PAYMENT_PROVIDER=midtrans opts back into the real sandbox/prod API. */
  if (process.env.ALLOW_MOCK_PAYMENTS === '1') return PAYMENT_PROVIDERS.mock;
  if (IS_PROD) return PAYMENT_PROVIDERS.midtrans;
  const name = String(process.env.PAYMENT_PROVIDER || '').toLowerCase();
  if (name === 'midtrans') return PAYMENT_PROVIDERS.midtrans;
  return PAYMENT_PROVIDERS.mock;
}
/* Gateway status for the post-login payment settings page. Active means
   order creation can actually reach a provider: mock demo, Midtrans
   sandbox, or Midtrans production. Unconfigured Midtrans fails closed. */
function paymentStatus() {
  const provider = paymentProvider();
  if (provider.name === 'mock') {
    return { provider: 'mock', active: true, configured: true, mode: 'mock-demo', label: 'Aktif, mode demo (mock), tanpa pembayaran uang asli' };
  }
  if (!process.env.MIDTRANS_SERVER_KEY) {
    return { provider: 'midtrans', active: false, configured: false, mode: 'unconfigured', label: 'Belum dikonfigurasi, MIDTRANS_SERVER_KEY kosong' };
  }
  const live = process.env.MIDTRANS_IS_PRODUCTION === '1';
  return {
    provider: 'midtrans', active: true, configured: true,
    mode: live ? 'midtrans-production' : 'midtrans-sandbox',
    label: live ? 'Aktif, Midtrans production (uang asli)' : 'Aktif, Midtrans sandbox (uji, tanpa uang asli)',
  };
}
function verifyWebhookSignature(providerName, body) {
  const secret = providerName === 'mock' ? mockSecret() : (process.env.MIDTRANS_SERVER_KEY || '');
  if (!secret) return false;
  const expected = signPayload(String(body.order_id || ''), String(body.status_code || ''), String(body.gross_amount || ''), secret);
  const given = Buffer.from(String(body.signature_key || ''));
  const exp = Buffer.from(expected);
  return exp.length === given.length && crypto.timingSafeEqual(exp, given);
}
function normalizeWebhook(body) {
  return {
    orderId: String(body.order_id || ''),
    transactionId: String(body.transaction_id || body.order_id || ''),
    grossAmount: Math.round(Number(body.gross_amount)),
    transactionStatus: String(body.transaction_status || ''),
    paymentType: String(body.payment_type || ''),
    fraudStatus: String(body.fraud_status || ''),
    refundAmount: body.refund_amount != null ? Math.round(Number(body.refund_amount)) : null,
  };
}
function mapTransactionStatus(n) {
  const s = n.transactionStatus;
  if (s === 'settlement') return 'settlement';
  if (s === 'capture') return n.fraudStatus === 'deny' ? 'failed' : (n.fraudStatus === 'challenge' ? 'pending' : 'settlement');
  if (s === 'pending' || s === 'authorize') return 'pending';
  if (s === 'expire') return 'expired';
  if (s === 'refund' || s === 'chargeback') return 'refunded';
  if (s === 'partial_refund') return 'partial_refunded';
  return 'failed';
}
/* Idempotent webhook application (PAYMENT.md §5.4): signature + amount are
   checked by the caller/above; here we re-check amount, dedupe replays,
   and activate/revoke entitlement inside one DB transaction. */
function applyWebhook(providerName, n) {
  return withTx(() => {
    const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(n.orderId);
    if (!order) err(404, 'Order tidak ditemukan.');
    if (n.grossAmount !== order.amount) err(400, 'Jumlah pembayaran tidak cocok dengan order.');
    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC').get(order.id);
    if (!payment) err(404, 'Transaksi pembayaran tidak ditemukan.');
    const mapped = mapTransactionStatus(n);
    const finals = ['settlement', 'failed', 'expired'];
    if (payment.provider_transaction_id === n.transactionId) {
      if (finals.includes(payment.transaction_status) && mapped === payment.transaction_status) {
        return { alreadyProcessed: true, status: mapped };
      }
      if (finals.includes(payment.transaction_status) && mapped !== 'refunded' && mapped !== 'partial_refunded') {
        return { alreadyProcessed: true, status: payment.transaction_status };
      }
    }
    db.prepare(`UPDATE payments SET provider_transaction_id = ?, payment_method = ?,
        transaction_status = ?, paid_at = CASE WHEN ? = 'settlement' THEN COALESCE(paid_at, CURRENT_TIMESTAMP) ELSE paid_at END,
        updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(n.transactionId, n.paymentType || payment.payment_method, mapped, mapped, payment.id);
    const orderStatus = (mapped === 'settlement' || mapped === 'partial_refunded') ? 'paid' : mapped;
    db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(orderStatus, order.id);
    if (mapped === 'settlement') {
      const grantedPlan = order.amount >= VIP_PRICE ? 'vip' : 'premium';
      db.prepare(`INSERT INTO event_entitlements (event_id, plan, status, order_id, starts_at, expires_at)
        VALUES (?, ?, 'active', ?, CURRENT_TIMESTAMP, NULL)
        ON CONFLICT(event_id) DO UPDATE SET plan = excluded.plan, status = 'active', order_id = excluded.order_id,
          starts_at = COALESCE(event_entitlements.starts_at, CURRENT_TIMESTAMP), expires_at = NULL,
          updated_at = CURRENT_TIMESTAMP`).run(order.event_id, grantedPlan, order.id);
    }
    if (mapped === 'refunded' || mapped === 'partial_refunded') {
      const refundAmount = n.refundAmount != null ? n.refundAmount : order.amount;
      const requested = db.prepare("SELECT * FROM refunds WHERE payment_id = ? AND status = 'requested' ORDER BY id LIMIT 1").get(payment.id);
      if (requested) {
        db.prepare("UPDATE refunds SET status = 'completed', provider_refund_id = ?, amount = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
          .run(n.transactionId, refundAmount, requested.id);
      } else if (mapped === 'refunded' || n.refundAmount != null) {
        db.prepare("INSERT INTO refunds (payment_id, amount, status, provider_refund_id) VALUES (?, ?, 'completed', ?)")
          .run(payment.id, refundAmount, n.transactionId);
      }
      if (mapped === 'refunded') {
        db.prepare("UPDATE event_entitlements SET status = 'revoked', updated_at = CURRENT_TIMESTAMP WHERE event_id = ? AND order_id = ?")
          .run(order.event_id, order.id);
      }
    }
    return { alreadyProcessed: false, status: mapped };
  });
}
function latestPaymentForOrder(orderId) {
  return db.prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY id DESC').get(orderId) || null;
}
function enrichedOrder(order) {
  if (!order) return null;
  const ev = db.prepare('SELECT name FROM events WHERE id = ?').get(order.event_id);
  return { ...order, event_name: ev ? ev.name : '', payment: latestPaymentForOrder(order.id) };
}
function mockWebhookPayload(order, overrides = {}) {
  const body = {
    order_id: order.order_number, status_code: '200', gross_amount: Number(order.amount).toFixed(2),
    transaction_status: 'settlement', payment_type: 'mock_qris', transaction_id: 'mock-' + order.order_number,
    ...overrides,
  };
  body.signature_key = signPayload(body.order_id, body.status_code, body.gross_amount, mockSecret());
  return body;
}
async function createPremiumOrder(user, event, origin, tier = 'premium') {
  const amount = tier === 'vip' ? VIP_PRICE : PREMIUM_PRICE;
  const currentPlan = entitlementsFor(event.id).plan;
  if (tier === 'vip' && currentPlan === 'vip') err(409, 'Acara ini sudah VIP.');
  if (tier === 'premium' && currentPlan !== 'free') err(409, 'Acara ini sudah ' + (currentPlan === 'vip' ? 'VIP' : 'Premium') + '.');
  const existing = db.prepare(`SELECT * FROM orders WHERE event_id = ? AND user_id = ? AND product_type = 'premium_event'
    AND amount = ? AND status = 'pending' AND created_at > datetime('now', '-60 minutes') ORDER BY id DESC`).get(event.id, user.id, amount);
  if (existing) {
    const p = latestPaymentForOrder(existing.id);
    if (p && p.payment_url) return { ...enrichedOrder(existing), reused: true };
  }
  const provider = paymentProvider();
  const orderRow = withTx(() => {
    let row = null;
    for (let i = 0; i < 3 && !row; i++) {
      const orderNumber = 'ACARA-' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomBytes(5).toString('hex').toUpperCase();
      try {
        const r = db.prepare("INSERT INTO orders (user_id, event_id, order_number, product_type, amount, currency, status) VALUES (?, ?, ?, 'premium_event', ?, 'IDR', 'pending')")
          .run(user.id, event.id, orderNumber, amount);
        row = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(r.lastInsertRowid));
      } catch { row = null; }
    }
    if (!row) err(500, 'Gagal membuat order. Silakan coba lagi.');
    db.prepare("INSERT INTO payments (order_id, provider, transaction_status) VALUES (?, ?, 'pending')").run(row.id, provider.name);
    return row;
  });
  let tx;
  try {
    tx = await provider.createTransaction({ order: orderRow, user, event, origin });
  } catch (e) {
    db.prepare("UPDATE orders SET status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(orderRow.id);
    db.prepare("UPDATE payments SET transaction_status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE order_id = ?").run(orderRow.id);
    throw e;
  }
  db.prepare('UPDATE payments SET payment_url = ?, updated_at = CURRENT_TIMESTAMP WHERE order_id = ?').run(tx.redirect_url, orderRow.id);
  return { ...enrichedOrder(orderRow), reused: false };
}

const EVENT_COLS = `e.id,e.user_id,e.name,e.slug,e.event_type,e.description,e.event_date,e.start_time,e.end_time,
  e.venue_name,e.address,e.maps_url,e.cover_image,e.template_id,e.organizer_name,e.contact_info,e.dress_code,
  e.max_guests,e.rsvp_open,e.status,e.created_at,e.updated_at,
  (SELECT COUNT(*) FROM guests g WHERE g.event_id=e.id) AS total_guests,
  (SELECT COUNT(*) FROM guests g WHERE g.event_id=e.id AND g.attendance_status='attending') AS confirmed_guests,
  (SELECT COUNT(*) FROM guests g WHERE g.event_id=e.id AND g.attendance_status='not_attending') AS declined_guests,
  (SELECT COUNT(*) FROM guests g WHERE g.event_id=e.id AND g.attendance_status='maybe') AS maybe_guests,
  (SELECT COUNT(*) FROM guests g WHERE g.event_id=e.id AND g.attendance_status='invited') AS pending_guests,
  (SELECT COALESCE(SUM(g.guest_count),0) FROM guests g WHERE g.event_id=e.id AND g.attendance_status='attending') AS expected_attendees,
  (SELECT COALESCE(SUM(g.guest_count),0) FROM guests g WHERE g.event_id=e.id AND g.checkin_status='checked_in') AS actual_attendees`;

function publicEvent(e) {
  return {
    id: e.id, name: e.name, slug: e.slug, event_type: e.event_type,
    event_type_label: EVENT_TYPE_LABELS[e.event_type] || e.event_type,
    description: e.description, event_date: e.event_date, start_time: e.start_time, end_time: e.end_time,
    venue_name: e.venue_name, address: e.address, maps_url: e.maps_url, cover_image: e.cover_image,
    template_id: e.template_id, organizer_name: e.organizer_name, contact_info: e.contact_info,
    dress_code: e.dress_code, max_guests: e.max_guests, rsvp_open: !!e.rsvp_open, status: e.status,
    counts: {
      total_guests: e.total_guests ?? 0, confirmed: e.confirmed_guests ?? 0,
      declined: e.declined_guests ?? 0, maybe: e.maybe_guests ?? 0, pending: e.pending_guests ?? 0,
      expected_attendees: e.expected_attendees ?? 0, actual_attendees: e.actual_attendees ?? 0,
    },
    /* Server-resolved entitlements (PAYMENT.md §7): the client may render from
       these flags, but every protected action is re-checked server-side. */
    entitlements: entitlementsFor(e.id),
    ads: advertisingConfig(),
  };
}
function ownedEvent(id, userId) {
  const e = db.prepare(`SELECT ${EVENT_COLS} FROM events e WHERE e.id = ? AND e.user_id = ?`).get(id, userId);
  if (!e) err(404, 'Acara tidak ditemukan.');
  return e;
}

function validateEvent(body, existing) {
  const b = body || {};
  const name = clean(b.name, 120);
  const eventDate = clean(b.event_date, 20);
  if (name.length < 3) err(400, 'Nama acara minimal 3 karakter.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) err(400, 'Tanggal acara wajib diisi (YYYY-MM-DD).');
  const eventType = clean(b.event_type, 30) || 'other';
  if (!EVENT_TYPES.includes(eventType)) err(400, 'Tipe acara tidak valid.');
  const templateId = clean(b.template_id, 30) || (existing ? existing.template_id : 'elegant');
  if (!TEMPLATES.some((t) => t.id === templateId)) err(400, 'Template tidak valid.');
  /* Grandfathering: an event created with a premium/VIP template before
     monetization may keep it when edited; adopting it now requires the tier. */
  const keepingExisting = existing && existing.template_id === templateId;
  if (!keepingExisting && VIP_TEMPLATE_IDS.includes(templateId)) {
    if (entitlementsFor(existing ? existing.id : null).plan !== 'vip') {
      err(403, 'Template ' + templateId + ' adalah desain VIP eksklusif. Upgrade acara ini ke VIP (Rp99.000) untuk menggunakannya.');
    }
  } else if (!keepingExisting && PREMIUM_TEMPLATE_IDS.includes(templateId)) {
    if (entitlementsFor(existing ? existing.id : null).plan === 'free') {
      err(403, 'Template ' + templateId + ' adalah fitur Premium. Upgrade acara ini (Rp39.000) untuk menggunakannya.');
    }
  }
  const status = clean(b.status, 20) || (existing ? existing.status : 'draft');
  if (!['draft', 'published'].includes(status)) err(400, 'Status harus draft atau published.');
  const maxGuests = Number(b.max_guests ?? (existing ? existing.max_guests : 2));
  if (!Number.isInteger(maxGuests) || maxGuests < 0 || maxGuests > 20) err(400, 'Batas pendamping harus angka 0–20.');
  let slug = clean(b.slug, 80);
  if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) err(400, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.');
  if (!slug) slug = uniqueSlug(name, existing ? existing.id : 0);
  else if (existing) {
    const clash = db.prepare('SELECT id FROM events WHERE slug = ? AND id != ?').get(slug, existing.id);
    if (clash) slug = uniqueSlug(slug, existing.id);
  } else slug = uniqueSlug(slug, 0);
  return {
    name, slug, event_type: eventType,
    description: clean(b.description, 2000),
    event_date: eventDate,
    start_time: clean(b.start_time, 10) || '09:00',
    end_time: clean(b.end_time, 10),
    venue_name: clean(b.venue_name, 160),
    address: clean(b.address, 300),
    maps_url: optionalUrl(b.maps_url, 'URL Google Maps'),
    cover_image: optionalUrl(b.cover_image, 'URL cover image'),
    template_id: templateId,
    organizer_name: clean(b.organizer_name, 120),
    contact_info: clean(b.contact_info, 80),
    dress_code: clean(b.dress_code, 160),
    max_guests: maxGuests,
    rsvp_open: b.rsvp_open === undefined ? (existing ? existing.rsvp_open : 1) : (b.rsvp_open ? 1 : 0),
    status,
  };
}

function validateGuest(body, event) {
  const b = body || {};
  const name = clean(b.name, 120);
  if (name.length < 2) err(400, 'Nama tamu minimal 2 karakter.');
  const status = clean(b.attendance_status, 20) || 'invited';
  if (!ATTENDANCE.includes(status)) err(400, 'Status kehadiran tidak valid.');
  let count = Number(b.guest_count ?? 1);
  if (status === 'not_attending') count = 0;
  if (!Number.isInteger(count) || count < 0 || count > 50) err(400, 'Jumlah tamu harus angka 0–50.');
  const wa = clean(b.whatsapp_number, 30);
  if (wa && !/^[+0-9][0-9\s-]{6,19}$/.test(wa)) err(400, 'Nomor WhatsApp tidak valid.');
  const checkin = clean(b.checkin_status, 20) || 'pending';
  if (!['pending', 'checked_in'].includes(checkin)) err(400, 'Status check-in tidak valid.');
  if (checkin === 'checked_in' && status !== 'attending') err(400, 'Check-in hanya untuk tamu berstatus Hadir.');
  return {
    name, whatsapp_number: wa, attendance_status: status, guest_count: count,
    message: clean(b.message, 500), checkin_status: checkin,
  };
}

function analyticsFor(eventId, advanced = true) {
  const row = db.prepare(`SELECT
    COUNT(*) total,
    SUM(CASE WHEN attendance_status='attending' THEN 1 ELSE 0 END) confirmed,
    SUM(CASE WHEN attendance_status='not_attending' THEN 1 ELSE 0 END) declined,
    SUM(CASE WHEN attendance_status='maybe' THEN 1 ELSE 0 END) maybe,
    SUM(CASE WHEN attendance_status='invited' THEN 1 ELSE 0 END) pending,
    COALESCE(SUM(CASE WHEN attendance_status='attending' THEN guest_count ELSE 0 END),0) expected,
    COALESCE(SUM(CASE WHEN checkin_status='checked_in' THEN guest_count ELSE 0 END),0) actual
    FROM guests WHERE event_id = ?`).get(eventId);
  /* Registration trend is the advanced-analytics slice (PAYMENT.md §7):
     only computed/returned for entitled events. */
  const trend = advanced ? db.prepare(
    "SELECT date(created_at) AS day, COUNT(*) AS count FROM guests WHERE event_id = ? GROUP BY day ORDER BY day"
  ).all(eventId) : [];
  const total = row.total || 0;
  return {
    total_invitations: total,
    total_rsvp: total - (row.pending || 0),
    confirmed: row.confirmed || 0, declined: row.declined || 0,
    maybe: row.maybe || 0, pending: row.pending || 0,
    expected_attendees: row.expected || 0, actual_attendees: row.actual || 0,
    trend,
  };
}

/* ---------------- API ---------------- */
async function handleApi(req, res, url) {
  const p = url.pathname;
  const m = (re) => re.exec(p);

  /* CSRF defense-in-depth for mutations (cookie is SameSite=Lax):
     reject cross-site Origin, and require a JSON content type so plain
     HTML forms / simple cross-origin requests cannot reach the API. */
  if (!['GET', 'HEAD'].includes(req.method)) {
    const origin = req.headers.origin;
    if (origin) {
      let originHost = '';
      try { originHost = new URL(origin).host; } catch { originHost = ''; }
      if (originHost !== req.headers.host) err(403, 'Origin permintaan tidak valid.');
    }
    const len = Number(req.headers['content-length'] || 0);
    if (len > 0 && !String(req.headers['content-type'] || '').includes('application/json')) {
      err(415, 'Content-Type harus application/json.');
    }
  }

  if (p === '/api/health') {
    try { db.prepare('SELECT 1').get(); } catch { return sendJson(res, 503, { ok: false }); }
    return sendJson(res, 200, { ok: true });
  }
  if (p === '/api/config') {
    const seeded = !!db.prepare("SELECT id FROM users WHERE email = 'demo@acara.in'").get();
    return sendJson(res, 200, { demoSeeded: seeded && (!IS_PROD || process.env.ALLOW_DEMO_SEED === '1') });
  }
  if (p === '/api/templates') return sendJson(res, 200, { templates: TEMPLATES });

  if (p === '/api/auth/register' && req.method === 'POST') {
    const b = await readBody(req);
    if (rateLimited(clientIp(req) + ':register', 10, 60 * 60e3)) {
      err(429, 'Terlalu banyak percobaan pendaftaran. Coba lagi nanti.');
    }
    const name = clean(b.name, 80), email = clean(b.email, 160).toLowerCase();
    const password = String(b.password || '');
    if (name.length < 2) err(400, 'Nama minimal 2 karakter.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err(400, 'Format email tidak valid.');
    if (password.length < 8) err(400, 'Password minimal 8 karakter.');
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) err(409, 'Email sudah terdaftar. Silakan masuk.');
    const r = db.prepare('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)')
      .run(name, email, hashPassword(password));
    const user = db.prepare('SELECT id,name,email,created_at FROM users WHERE id = ?').get(Number(r.lastInsertRowid));
    setSession(res, req, user.id);
    return sendJson(res, 201, { user });
  }

  if (p === '/api/auth/login' && req.method === 'POST') {
    const b = await readBody(req);
    const email = clean(b.email, 160).toLowerCase();
    const loginKey = clientIp(req) + ':login:' + email;
    if (ratePeek(loginKey, 15 * 60e3) >= 5) {
      err(429, 'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.');
    }
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !verifyPassword(String(b.password || ''), user.password_hash)) {
      ratePush(loginKey);
      err(401, 'Email atau password salah.');
    }
    rateReset(loginKey);
    setSession(res, req, user.id);
    return sendJson(res, 200, { user: { id: user.id, name: user.name, email: user.email } });
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    clearSession(req, res);
    return sendJson(res, 200, { ok: true });
  }

  if (p === '/api/auth/me' && req.method === 'GET') {
    return sendJson(res, 200, { user: currentUser(req) });
  }

  if (p === '/api/auth/profile' && req.method === 'PATCH') {
    const user = requireUser(req);
    const b = await readBody(req);
    const name = clean(b.name, 80);
    if (name.length < 2) err(400, 'Nama minimal 2 karakter.');
    db.prepare("UPDATE users SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(name, user.id);
    return sendJson(res, 200, { user: db.prepare('SELECT id,name,email FROM users WHERE id = ?').get(user.id) });
  }

  if (p === '/api/auth/change-password' && req.method === 'POST') {
    const user = requireUser(req);
    const b = await readBody(req);
    const full = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    if (!verifyPassword(String(b.current_password || ''), full.password_hash)) err(401, 'Password saat ini salah.');
    if (String(b.new_password || '').length < 8) err(400, 'Password baru minimal 8 karakter.');
    db.prepare("UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
      .run(hashPassword(String(b.new_password)), user.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?')
      .run(user.id, sha256(cookieToken(req)));
    return sendJson(res, 200, { ok: true });
  }

  if (p === '/api/auth/me' && req.method === 'DELETE') {
    const user = requireUser(req);
    const b = await readBody(req);
    const full = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    if (!verifyPassword(String(b.password || ''), full.password_hash)) err(401, 'Password salah.');
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id); // cascade events+guests+sessions
    clearSession(req, res);
    return sendJson(res, 200, { ok: true });
  }

  /* public event + RSVP */
  let match = m(/^\/api\/public\/events\/([a-z0-9-]+)$/);
  if (match && req.method === 'GET') {
    const e = db.prepare(`SELECT ${EVENT_COLS} FROM events e WHERE e.slug = ? AND e.status = 'published'`).get(match[1]);
    if (!e) err(404, 'Acara tidak ditemukan atau belum dipublikasikan.');
    return sendJson(res, 200, { event: publicEvent(e) });
  }
  match = m(/^\/api\/public\/events\/([a-z0-9-]+)\/rsvp$/);
  if (match && req.method === 'POST') {
    const e = db.prepare('SELECT * FROM events WHERE slug = ? AND status = \'published\'').get(match[1]);
    if (!e) err(404, 'Acara tidak ditemukan atau belum dipublikasikan.');
    if (!e.rsvp_open) err(403, 'RSVP untuk acara ini sedang ditutup oleh penyelenggara.');
    if (rsvpRateLimited(req, e.id)) err(429, 'Terlalu banyak pengiriman. Coba lagi beberapa menit lagi.');
    const b = await readBody(req);
    const name = clean(b.name, 120);
    if (name.length < 2) err(400, 'Nama lengkap wajib diisi (minimal 2 karakter).');
    const status = clean(b.attendance_status, 20);
    if (!['attending', 'not_attending', 'maybe'].includes(status)) err(400, 'Pilih status kehadiran terlebih dahulu.');
    const wa = clean(b.whatsapp_number, 30);
    if (wa && !/^[+0-9][0-9\s-]{6,19}$/.test(wa)) err(400, 'Nomor WhatsApp tidak valid. Kosongkan jika tidak ingin diisi.');
    let count = status === 'attending' ? Number(b.guest_count ?? 1) : 0;
    if (status === 'attending') {
      if (!Number.isInteger(count) || count < 1) err(400, 'Jumlah tamu minimal 1.');
      if (count > e.max_guests) err(400, `Jumlah tamu melebihi batas (${e.max_guests} orang untuk acara ini).`);
    }
    const r = db.prepare(`INSERT INTO guests (event_id,name,whatsapp_number,attendance_status,guest_count,message)
      VALUES (?,?,?,?,?,?)`).run(e.id, name, wa, status, count, clean(b.message, 500));
    const guest = db.prepare('SELECT * FROM guests WHERE id = ?').get(Number(r.lastInsertRowid));
    return sendJson(res, 201, { guest });
  }

  /* Payment webhook (PAYMENT.md §5.3–5.4): server-to-server, no session.
     Signature + amount are verified before anything is activated; replays
     are idempotent via applyWebhook. Success is NEVER taken from redirects. */
  match = m(/^\/api\/payments\/webhook\/([a-z]+)$/);
  if (match && req.method === 'POST') {
    const providerName = match[1];
    if (!['midtrans', 'mock'].includes(providerName)) err(404, 'Penyedia pembayaran tidak dikenal.');
    if (providerName === 'mock' && IS_PROD && process.env.ALLOW_MOCK_PAYMENTS !== '1') err(404, 'Endpoint tidak ditemukan.');
    if (providerName === 'midtrans' && !process.env.MIDTRANS_SERVER_KEY) {
      err(503, 'Pembayaran online belum dikonfigurasi di server.');
    }
    if (rateLimited(clientIp(req) + ':webhook:' + providerName, 120, 60e3)) {
      err(429, 'Terlalu banyak request webhook.');
    }
    const body = await readBody(req);
    if (!verifyWebhookSignature(providerName, body)) err(401, 'Signature webhook tidak valid.');
    const result = applyWebhook(providerName, normalizeWebhook(body));
    return sendJson(res, 200, { ok: true, status: result.status, alreadyProcessed: result.alreadyProcessed });
  }

  /* authenticated area */
  if (p.startsWith('/api/')) {
    const user = requireUser(req);

    if (p === '/api/dashboard' && req.method === 'GET') {
      const agg = db.prepare(`SELECT
        (SELECT COUNT(*) FROM events WHERE user_id = ?) total_events,
        (SELECT COUNT(*) FROM events WHERE user_id = ? AND status = 'published') published_events,
        (SELECT COUNT(*) FROM guests g JOIN events e ON e.id = g.event_id WHERE e.user_id = ?) total_guests,
        (SELECT COUNT(*) FROM guests g JOIN events e ON e.id = g.event_id WHERE e.user_id = ? AND g.attendance_status='attending') confirmed_guests`
      ).get(user.id, user.id, user.id, user.id);
      const recent = db.prepare(`SELECT ${EVENT_COLS} FROM events e WHERE e.user_id = ? ORDER BY e.updated_at DESC LIMIT 5`)
        .all(user.id).map(publicEvent);
      return sendJson(res, 200, { stats: agg, recent });
    }

    if (p === '/api/events' && req.method === 'GET') {
      const events = db.prepare(`SELECT ${EVENT_COLS} FROM events e WHERE e.user_id = ? ORDER BY e.updated_at DESC`)
        .all(user.id).map(publicEvent);
      return sendJson(res, 200, { events });
    }

    if (p === '/api/events' && req.method === 'POST') {
      const v = validateEvent(await readBody(req), null);
      assertCanPublish(user.id, null, v);
      const r = db.prepare(`INSERT INTO events
        (user_id,name,slug,event_type,description,event_date,start_time,end_time,venue_name,address,maps_url,
         cover_image,template_id,organizer_name,contact_info,dress_code,max_guests,rsvp_open,status)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(user.id, v.name, v.slug, v.event_type, v.description, v.event_date, v.start_time, v.end_time,
          v.venue_name, v.address, v.maps_url, v.cover_image, v.template_id, v.organizer_name, v.contact_info,
          v.dress_code, v.max_guests, v.rsvp_open, v.status);
      return sendJson(res, 201, { event: publicEvent(ownedEvent(Number(r.lastInsertRowid), user.id)) });
    }

    match = m(/^\/api\/events\/(\d+)$/);
    if (match) {
      const id = Number(match[1]);
      if (req.method === 'GET') return sendJson(res, 200, { event: publicEvent(ownedEvent(id, user.id)) });
      if (req.method === 'PATCH') {
        const existing = ownedEvent(id, user.id);
        const v = validateEvent(await readBody(req), existing);
        assertCanPublish(user.id, existing, v);
        db.prepare(`UPDATE events SET name=?,slug=?,event_type=?,description=?,event_date=?,start_time=?,end_time=?,
          venue_name=?,address=?,maps_url=?,cover_image=?,template_id=?,organizer_name=?,contact_info=?,dress_code=?,
          max_guests=?,rsvp_open=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
          .run(v.name, v.slug, v.event_type, v.description, v.event_date, v.start_time, v.end_time, v.venue_name,
            v.address, v.maps_url, v.cover_image, v.template_id, v.organizer_name, v.contact_info, v.dress_code,
            v.max_guests, v.rsvp_open, v.status, id);
        return sendJson(res, 200, { event: publicEvent(ownedEvent(id, user.id)) });
      }
      if (req.method === 'DELETE') {
        ownedEvent(id, user.id);
        db.prepare('DELETE FROM events WHERE id = ?').run(id);
        return sendJson(res, 200, { ok: true });
      }
    }

    /* ---- monetization (PAYMENT.md): entitlements, orders, export, refund ---- */
    if (p === '/api/payments/status' && req.method === 'GET') {
      return sendJson(res, 200, { gateway: paymentStatus(), premiumPrice: PREMIUM_PRICE, vipPrice: VIP_PRICE });
    }

    if (p === '/api/me/entitlements' && req.method === 'GET') {
      return sendJson(res, 200, {
        entitlements: {
          plan: 'free', canUsePremiumTemplates: false, canUseVipTemplates: false, canRemoveBranding: false,
          canExportGuests: false, canUseQrCheckIn: false, canViewAdvancedAnalytics: false,
          canDisplayAds: true, maxActiveEvents: FREE_MAX_PUBLISHED, premiumPrice: PREMIUM_PRICE, vipPrice: VIP_PRICE,
        },
      });
    }

    if (p === '/api/orders' && req.method === 'GET') {
      const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 100')
        .all(user.id).map(enrichedOrder);
      return sendJson(res, 200, { orders });
    }

    match = m(/^\/api\/events\/(\d+)\/orders\/(premium|vip)$/);
    if (match && req.method === 'POST') {
      const eventRow = ownedEvent(Number(match[1]), user.id);
      const proto = req.headers['x-forwarded-proto'] || 'http';
      const result = await createPremiumOrder(user, eventRow, `${proto}://${req.headers.host}`, match[2]);
      return sendJson(res, result.reused ? 200 : 201, {
        order: result, payment_url: result.payment ? result.payment.payment_url : '', provider: result.payment ? result.payment.provider : '', tier: match[2],
      });
    }

    match = m(/^\/api\/events\/(\d+)\/payment-status$/);
    if (match && req.method === 'GET') {
      const e = ownedEvent(Number(match[1]), user.id);
      const latest = db.prepare('SELECT * FROM orders WHERE event_id = ? ORDER BY id DESC').get(e.id);
      return sendJson(res, 200, { event: publicEvent(e), entitlements: entitlementsFor(e.id), order: enrichedOrder(latest || null) });
    }

    match = m(/^\/api\/events\/(\d+)\/guests\/export\.csv$/);
    if (match && req.method === 'GET') {
      const eventId = Number(match[1]);
      const e = ownedEvent(eventId, user.id);
      if (!entitlementsFor(eventId).canExportGuests) {
        err(403, 'Export daftar tamu adalah fitur Premium. Upgrade acara ini terlebih dahulu.');
      }
      const rows = db.prepare('SELECT * FROM guests WHERE event_id = ? ORDER BY created_at ASC').all(eventId);
      /* Quote every cell and neutralize spreadsheet formula injection. */
      const cell = (val) => {
        let s = String(val ?? '');
        if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
        return '"' + s.replace(/"/g, '""') + '"';
      };
      const lines = [['nama', 'whatsapp', 'status_rsvp', 'jumlah_tamu', 'pesan', 'check_in', 'dibuat_pada'].map(cell).join(',')];
      for (const g of rows) {
        lines.push([g.name, g.whatsapp_number, g.attendance_status, g.guest_count, g.message,
          g.checkin_status === 'checked_in' ? 'checked_in' : 'pending', g.created_at].map(cell).join(','));
      }
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="tamu-${e.slug}.csv"`,
        'Cache-Control': 'no-store',
      });
      return res.end('\uFEFF' + lines.join('\r\n'));
    }

    if (p === '/api/payments/mock/checkout' && req.method === 'POST') {
      /* Dev-only: simulates a settled Snap payment through the same webhook
         application path. Disabled unless the mock provider is active. */
      if (paymentProvider().name !== 'mock') err(404, 'Endpoint tidak ditemukan.');
      const b = await readBody(req);
      const order = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(clean(b.order_number, 60));
      if (!order || order.user_id !== user.id) err(404, 'Order tidak ditemukan.');
      if (order.status === 'paid') return sendJson(res, 200, { ok: true, alreadyProcessed: true, event_id: order.event_id });
      if (order.status !== 'pending') err(409, 'Order berstatus ' + order.status + ' dan tidak dapat dibayar.');
      const result = applyWebhook('mock', normalizeWebhook(mockWebhookPayload(order)));
      return sendJson(res, 200, { ok: true, status: result.status, event_id: order.event_id });
    }

    match = m(/^\/api\/orders\/(\d+)\/refund$/);
    if (match && req.method === 'POST') {
      if (!isAdmin(user)) err(403, 'Hanya admin yang dapat memproses refund.');
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(match[1]));
      if (!order) err(404, 'Order tidak ditemukan.');
      if (order.status !== 'paid') err(409, 'Order belum berstatus paid dan tidak dapat direfund.');
      const payment = latestPaymentForOrder(order.id);
      if (!payment) err(409, 'Transaksi pembayaran tidak ditemukan.');
      const existingRefund = db.prepare("SELECT * FROM refunds WHERE payment_id = ? AND status = 'requested' ORDER BY id DESC").get(payment.id);
      if (existingRefund) return sendJson(res, 200, { refund: existingRefund });
      const r = db.prepare("INSERT INTO refunds (payment_id, amount, status) VALUES (?, ?, 'requested')").run(payment.id, order.amount);
      const refundId = Number(r.lastInsertRowid);
      if (paymentProvider().name === 'mock') {
        const payload = mockWebhookPayload(order, {
          transaction_status: 'refund', payment_type: payment.payment_method || 'mock_qris',
          transaction_id: payment.provider_transaction_id || ('mock-' + order.order_number),
        });
        applyWebhook('mock', normalizeWebhook(payload));
        return sendJson(res, 200, { refund: db.prepare('SELECT * FROM refunds WHERE id = ?').get(refundId) });
      }
      try {
        await midtransRequest('/snap/v1/transactions/' + encodeURIComponent(order.order_number) + '/refund', {
          refund_key: 'refund-' + order.order_number, amount: order.amount, reason: 'Refund diproses admin Acara.in',
        });
      } catch (e) {
        db.prepare("UPDATE refunds SET status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(refundId);
        throw e;
      }
      /* Not assumed successful: entitlement is only revoked when the
         refund webhook confirms it (PAYMENT.md §8). */
      return sendJson(res, 202, { refund: db.prepare('SELECT * FROM refunds WHERE id = ?').get(refundId) });
    }

    match = m(/^\/api\/events\/(\d+)\/analytics$/);
    if (match && req.method === 'GET') {
      const e = ownedEvent(Number(match[1]), user.id);
      return sendJson(res, 200, { event: publicEvent(e), analytics: analyticsFor(e.id, entitlementsFor(e.id).canViewAdvancedAnalytics) });
    }

    match = m(/^\/api\/events\/(\d+)\/guests$/);
    if (match) {
      const eventId = Number(match[1]);
      ownedEvent(eventId, user.id);
      if (req.method === 'GET') {
        const q = clean(url.searchParams.get('q'), 100);
        const status = clean(url.searchParams.get('status'), 20);
        let sql = 'SELECT * FROM guests WHERE event_id = ?';
        const params = [eventId];
        if (q) { sql += ' AND name LIKE ?'; params.push('%' + q + '%'); }
        if (status && ATTENDANCE.includes(status)) { sql += ' AND attendance_status = ?'; params.push(status); }
        sql += ' ORDER BY created_at DESC';
        const guests = db.prepare(sql).all(...params);
        return sendJson(res, 200, { guests, analytics: analyticsFor(eventId, false) });
      }
      if (req.method === 'POST') {
        const event = ownedEvent(eventId, user.id);
        const v = validateGuest(await readBody(req), event);
        if (v.checkin_status === 'checked_in' && !entitlementsFor(eventId).canUseQrCheckIn) {
          err(403, 'Check-in adalah fitur Premium. Upgrade acara ini untuk mengaktifkan check-in.');
        }
        const r = db.prepare(`INSERT INTO guests
          (event_id,name,whatsapp_number,attendance_status,guest_count,message,checkin_status)
          VALUES (?,?,?,?,?,?,?)`).run(eventId, v.name, v.whatsapp_number, v.attendance_status,
          v.guest_count, v.message, v.checkin_status);
        return sendJson(res, 201, { guest: db.prepare('SELECT * FROM guests WHERE id = ?').get(Number(r.lastInsertRowid)) });
      }
    }

    match = m(/^\/api\/events\/(\d+)\/guests\/(\d+)$/);
    if (match) {
      const eventId = Number(match[1]), guestId = Number(match[2]);
      const event = ownedEvent(eventId, user.id);
      const guest = db.prepare('SELECT * FROM guests WHERE id = ? AND event_id = ?').get(guestId, eventId);
      if (!guest) err(404, 'Tamu tidak ditemukan.');
      if (req.method === 'PATCH') {
        const b = await readBody(req);
        const merged = { ...guest, ...b };
        if (b.checkin_status === 'checked_in' && merged.attendance_status !== 'attending' && !b.attendance_status) {
          err(400, 'Check-in hanya untuk tamu berstatus Hadir.');
        }
        const v = validateGuest(merged, event);
        if (v.checkin_status === 'checked_in' && guest.checkin_status !== 'checked_in'
            && !entitlementsFor(eventId).canUseQrCheckIn) {
          err(403, 'Check-in adalah fitur Premium. Upgrade acara ini untuk mengaktifkan check-in.');
        }
        db.prepare(`UPDATE guests SET name=?,whatsapp_number=?,attendance_status=?,guest_count=?,message=?,
          checkin_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
          .run(v.name, v.whatsapp_number, v.attendance_status, v.guest_count, v.message, v.checkin_status, guestId);
        return sendJson(res, 200, { guest: db.prepare('SELECT * FROM guests WHERE id = ?').get(guestId) });
      }
      if (req.method === 'DELETE') {
        db.prepare('DELETE FROM guests WHERE id = ?').run(guestId);
        return sendJson(res, 200, { ok: true });
      }
    }

    err(404, 'Endpoint tidak ditemukan.');
  }

  err(404, 'Endpoint tidak ditemukan.');
}

/* ---------------- static + SPA ---------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
};
function serveIndex(req, res, slug) {
  let html = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  if (slug) {
    const e = db.prepare("SELECT * FROM events WHERE slug = ? AND status = 'published'").get(slug);
    if (e) {
      const title = escHtml(e.name) + ' | Acara.in';
      const desc = escHtml((e.description || `${e.name} • ${e.event_date}`).slice(0, 160));
      html = html
        .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
        .replace(/property="og:title" content="[^"]*"/, `property="og:title" content="${title}"`)
        .replace(/property="og:description" content="[^"]*"/, `property="og:description" content="${desc}"`)
        .replace(/name="description" content="[^"]*"/, `name="description" content="${desc}"`);
      if (e.cover_image) {
        html = html.replace(/property="og:image" content="[^"]*"/,
          `property="og:image" content="${escHtml(e.cover_image)}"`);
      }
    }
  }
  res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
  res.end(html);
}

/* CSP is built per-request: ad-network hosts are only allowed when
   advertising is actually enabled server-side (PAYMENT.md §3), otherwise
   the policy stays locked to 'self' (+ Google Fonts). */
function buildCsp() {
  const ads = advertisingConfig().enabled;
  const scriptSrc = "'self'" + (ads ? ' https://pagead2.googlesyndication.com https://www.googletagservices.com' : '');
  const connectSrc = "'self'" + (ads ? ' https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.googleadservices.com' : '');
  let csp = `default-src 'self'; script-src ${scriptSrc}; `
    + "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    + "font-src 'self' https://fonts.gstatic.com; "
    + `img-src 'self' data: https: http:; connect-src ${connectSrc}; `
    + "object-src 'none'; base-uri 'self'; form-action 'self'; "
    + "frame-ancestors 'none'; manifest-src 'self'";
  if (ads) csp += '; frame-src https://googleads.g.doubleclick.net https://tpc.googlesyndication.com';
  return csp;
}

const server = http.createServer(async (req, res) => {
  try {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', buildCsp());
  if (IS_PROD || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  const url = new URL(req.url, 'http://localhost');
  /* Vercel invokes this file directly as its entrypoint with the rewritten
     destination path (/api/index.js/<original> or /api/index.js?__path=...),
     bypassing the api/index.js wrapper. Normalize here so every routing
     decision below sees the original public path. */
  if (url.pathname === '/api/index.js' || url.pathname.startsWith('/api/index.js/')) {
    const rest = url.pathname.slice('/api/index.js'.length);
    if (rest && rest !== '/') {
      url.pathname = rest;
    } else {
      const p = url.searchParams.get('__path')
        || req.headers['x-matched-path']
        || req.headers['x-vercel-original-path'] || '';
      url.pathname = '/' + String(p).replace(/^\/+/, '');
    }
  }
  await ensureRestored();
  if (!['GET', 'HEAD'].includes(req.method) && backupConfig()) {
    if (Date.now() - backupLastAt > 30000) await snapshotBackup();
    res.on('finish', () => { snapshotBackup(); });
  }
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);

    const staticMatch = /^\/(styles\.css|app\.js|favicon\.ico)$/.exec(url.pathname);
    if (staticMatch) {
      const file = path.join(PUBLIC_DIR, staticMatch[1]);
      if (!fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=300',
      });
      return fs.createReadStream(file).pipe(res);
    }
    const slugMatch = /^\/e\/([a-z0-9-]+)\/?$/.exec(url.pathname);
    if (slugMatch) return serveIndex(req, res, slugMatch[1]);

    const known = /^\/(|pricing|templates|login|register|dashboard(\/.*)?|mock-pay\/[A-Za-z0-9-]+)$/;
    if (known.test(url.pathname)) return serveIndex(req, res, null);

    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><title>404 | Acara.in</title><body style="font-family:sans-serif;padding:48px">404, halaman tidak ditemukan. <a href="/">Kembali ke beranda</a></body>');
  } catch (e) {
    if (e instanceof HttpError) return sendJson(res, e.status, { error: e.message });
    console.error(e);
    return sendJson(res, 500, { error: 'Terjadi kesalahan pada server.' });
  }
});

/* slow-loris guard: headers within 10s, whole request within 30s (no uploads in MVP) */
server.headersTimeout = 10_000;
server.requestTimeout = 30_000;

if (require.main === module) {
  server.listen(PORT, HOST, () =>
    console.log(`Acara.in berjalan di http://${HOST}:${PORT} (DB: ${DB_PATH})`));
}
/* Export the http.Server itself (with named props for tests/local require)
   so Vercel's Node entrypoint detection can invoke it directly if it picks
   server.js as the entrypoint instead of api/index.js. */
server.server = server;
Object.defineProperty(server, 'db', { get: () => db, configurable: true });
server.TEMPLATES = TEMPLATES;
module.exports = server;
