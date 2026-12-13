'use strict';
/* End-to-end smoke test: real server on an ephemeral port + temp SQLite DB. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'acara-test-'));
process.env.DATA_DB = path.join(tmpDir, 'test.db');
process.env.PAYMENT_PROVIDER = 'mock';
process.env.MOCK_WEBHOOK_SECRET = 'test-mock-secret';
const { server, db } = require('../server');

let base;
let cookieA = '';
let cookieB = '';

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((resolve) => server.close(resolve));
  try { (server.db || db).close(); } catch { /* already closed */ }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function req(p, { method = 'GET', body, cookie } = {}) {
  const res = await fetch(base + p, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie()[0] : res.headers.get('set-cookie');
  return {
    status: res.status, json, cookie: setCookie ? setCookie.split(';')[0] : '',
    headers: {
      csp: res.headers.get('content-security-policy') || '',
      xfo: res.headers.get('x-frame-options') || '',
      cc: res.headers.get('cache-control') || '',
    },
  };
}

const eventPayload = (over = {}) => ({
  name: 'Pesta Uji Coba', slug: 'pesta-uji-coba', event_type: 'birthday',
  description: 'Acara untuk smoke test', event_date: '2026-09-01',
  start_time: '18:00', end_time: '21:00', venue_name: 'Aula Uji',
  address: 'Jl. Uji No. 1, Jakarta', maps_url: '', cover_image: '',
  template_id: 'elegant', organizer_name: 'Tim Uji', contact_info: '0812000000',
  dress_code: '', max_guests: 2, rsvp_open: true, status: 'draft', ...over,
});

test('MVP end-to-end flow', async (t) => {
  await t.test('health + 13 templates with tiers', async () => {
    assert.equal((await req('/api/health')).status, 200);
    const tpl = await req('/api/templates');
    assert.deepEqual(tpl.json.templates.map((x) => x.id).slice(0, 3), ['elegant', 'minimalist', 'modern']);
    assert.equal(tpl.json.templates.length, 13);
    const byId = Object.fromEntries(tpl.json.templates.map((x) => [x.id, x]));
    assert.equal(byId.elegant.tier, 'free');
    assert.equal(byId.botanical.tier, 'premium');
    assert.equal(byId['royal-gold'].tier, 'vip');
    assert.equal(byId['luxury-noir'].tier, 'vip');
    assert.equal(byId['neon-nights'].tier, 'vip');
    assert.equal(Object.values(byId).filter((x) => x.tier === 'premium').length, 8);
    assert.equal(Object.values(byId).filter((x) => x.tier === 'vip').length, 3);
  });

  await t.test('auth: register, duplicate, weak password, wrong login', async () => {
    const reg = await req('/api/auth/register', {
      method: 'POST', body: { name: 'User A', email: 'a@test.id', password: 'password-a' },
    });
    assert.equal(reg.status, 201);
    cookieA = reg.cookie;
    assert.ok(cookieA.startsWith('acara_session='));

    assert.equal((await req('/api/auth/register', {
      method: 'POST', body: { name: 'User A', email: 'a@test.id', password: 'password-a' },
    })).status, 409);
    assert.equal((await req('/api/auth/register', {
      method: 'POST', body: { name: 'User A', email: 'b@test.id', password: 'short' },
    })).status, 400);
    assert.equal((await req('/api/auth/login', {
      method: 'POST', body: { email: 'a@test.id', password: 'wrong-password' },
    })).status, 401);
  });

  await t.test('password is stored hashed, never plaintext', async () => {
    const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('a@test.id');
    assert.ok(row.password_hash.includes(':'));
    assert.ok(!row.password_hash.includes('password-a'));
  });

  let eventId;
  await t.test('event: create draft -> not public -> publish -> public', async () => {
    const created = await req('/api/events', { method: 'POST', cookie: cookieA, body: eventPayload() });
    assert.equal(created.status, 201);
    eventId = created.json.event.id;
    assert.equal(created.json.event.status, 'draft');

    assert.equal((await req('/api/public/events/pesta-uji-coba')).status, 404);
    assert.equal((await req('/api/public/events/pesta-uji-coba/rsvp', {
      method: 'POST', body: { name: 'Tamu', attendance_status: 'attending', guest_count: 1 },
    })).status, 404);

    const got = await req(`/api/events/${eventId}`, { cookie: cookieA });
    const pub = await req(`/api/events/${eventId}`, {
      method: 'PATCH', cookie: cookieA, body: { ...got.json.event, status: 'published' },
    });
    assert.equal(pub.status, 200);
    assert.equal(pub.json.event.status, 'published');

    const pubPage = await req('/api/public/events/pesta-uji-coba');
    assert.equal(pubPage.status, 200);
    assert.equal(pubPage.json.event.name, 'Pesta Uji Coba');
  });

  await t.test('RSVP: validation + success paths', async () => {
    const ok = await req('/api/public/events/pesta-uji-coba/rsvp', {
      method: 'POST',
      body: { name: 'Sinta', whatsapp_number: '0812111', attendance_status: 'attending', guest_count: 2, message: 'Halo' },
    });
    assert.equal(ok.status, 201);
    assert.equal(ok.json.guest.attendance_status, 'attending');

    assert.equal((await req('/api/public/events/pesta-uji-coba/rsvp', {
      method: 'POST', body: { name: 'Budi', attendance_status: 'attending', guest_count: 5 },
    })).status, 400); // exceeds max_guests=2
    assert.equal((await req('/api/public/events/pesta-uji-coba/rsvp', {
      method: 'POST', body: { name: 'Budi', attendance_status: 'hadir', guest_count: 1 },
    })).status, 400);
    assert.equal((await req('/api/public/events/pesta-uji-coba/rsvp', {
      method: 'POST',
      body: { name: 'Dewi', attendance_status: 'not_attending', guest_count: 1 },
    })).status, 201);
  });

  await t.test('guests + analytics reflect RSVP data', async () => {
    const list = await req(`/api/events/${eventId}/guests`, { cookie: cookieA });
    assert.equal(list.status, 200);
    assert.equal(list.json.guests.length, 2);
    assert.equal(list.json.analytics.confirmed, 1);
    assert.equal(list.json.analytics.declined, 1);
    assert.equal(list.json.analytics.expected_attendees, 2);
    assert.equal(list.json.analytics.total_rsvp, 2);

    const filtered = await req(`/api/events/${eventId}/guests?status=attending&q=sin`, { cookie: cookieA });
    assert.equal(filtered.json.guests.length, 1);
    assert.equal(filtered.json.guests[0].name, 'Sinta');

    const manual = await req(`/api/events/${eventId}/guests`, {
      method: 'POST', cookie: cookieA,
      body: { name: 'Tamu Manual', attendance_status: 'attending', guest_count: 1 },
    });
    assert.equal(manual.status, 201);
    const after = await req(`/api/events/${eventId}/analytics`, { cookie: cookieA });
    assert.equal(after.json.analytics.actual_attendees, 0); // check-in is premium-gated now
    assert.equal(after.json.analytics.expected_attendees, 3);
  });

  await t.test('monetization: gates -> order -> signed webhook -> premium -> refund (mock provider)', async () => {
    const sign = (oid, code, gross) =>
      crypto.createHash('sha512').update(`${oid}${code}${gross}test-mock-secret`).digest('hex');
    const postWebhook = async (payload) => {
      const r = await fetch(base + '/api/payments/webhook/mock', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      return { status: r.status, json: await r.json().catch(() => ({})) };
    };
    const settlementFor = (orderNo, tx) => {
      const p = {
        order_id: orderNo, status_code: '200', gross_amount: '39000.00',
        transaction_status: 'settlement', payment_type: 'qris', transaction_id: tx,
      };
      p.signature_key = sign(p.order_id, p.status_code, p.gross_amount);
      return p;
    };

    /* ---- free-tier gates ---- */
    const pubFree = await req('/api/public/events/pesta-uji-coba');
    assert.equal(pubFree.json.event.entitlements.plan, 'free');
    assert.equal(pubFree.json.event.entitlements.canDisplayAds, true);
    assert.equal(pubFree.json.event.entitlements.canRemoveBranding, false);
    assert.equal(pubFree.json.event.ads.enabled, false);

    const modernCreate = await req('/api/events', {
      method: 'POST', cookie: cookieA,
      body: eventPayload({ name: 'Acara Modern', slug: 'acara-modern', template_id: 'modern' }),
    });
    assert.equal(modernCreate.status, 403); // premium template

    const vipCreate = await req('/api/events', {
      method: 'POST', cookie: cookieA,
      body: eventPayload({ name: 'Acara Royal', slug: 'acara-royal', template_id: 'royal-gold' }),
    });
    assert.equal(vipCreate.status, 403); // VIP template

    const secondPublish = await req('/api/events', {
      method: 'POST', cookie: cookieA,
      body: eventPayload({ name: 'Acara Kedua', slug: 'acara-kedua', status: 'published' }),
    });
    assert.equal(secondPublish.status, 403); // free plan: max 1 active event

    const draft2 = await req('/api/events', {
      method: 'POST', cookie: cookieA,
      body: eventPayload({ name: 'Acara Kedua', slug: 'acara-kedua' }),
    });
    assert.equal(draft2.status, 201); // drafts are not limited
    const event2Id = draft2.json.event.id;

    const expFree = await fetch(base + `/api/events/${eventId}/guests/export.csv`, { headers: { Cookie: cookieA } });
    assert.equal(expFree.status, 403);

    const guestsNow = await req(`/api/events/${eventId}/guests`, { cookie: cookieA });
    const sinta = guestsNow.json.guests.find((g) => g.name === 'Sinta');
    const ciFree = await req(`/api/events/${eventId}/guests/${sinta.id}`, {
      method: 'PATCH', cookie: cookieA, body: { ...sinta, checkin_status: 'checked_in' },
    });
    assert.equal(ciFree.status, 403); // check-in is premium

    const anFree = await req(`/api/events/${eventId}/analytics`, { cookie: cookieA });
    assert.equal(anFree.json.analytics.trend.length, 0); // advanced analytics gated

    /* ---- order creation ---- */
    const ord = await req(`/api/events/${eventId}/orders/premium`, { method: 'POST', cookie: cookieA, body: {} });
    assert.equal(ord.status, 201);
    assert.equal(ord.json.order.amount, 39000);
    assert.match(ord.json.payment_url, /^\/mock-pay\//);
    const orderNumber = ord.json.order.order_number;

    const ordAgain = await req(`/api/events/${eventId}/orders/premium`, { method: 'POST', cookie: cookieA, body: {} });
    assert.equal(ordAgain.status, 200);
    assert.equal(ordAgain.json.order.order_number, orderNumber); // pending order reused

    const payStatus = await req('/api/payments/status', { cookie: cookieA });
    assert.equal(payStatus.status, 200);
    assert.equal(payStatus.json.gateway.mode, 'mock-demo');
    assert.equal(payStatus.json.gateway.active, true);
    assert.equal(payStatus.json.premiumPrice, 39000);
    assert.equal(payStatus.json.vipPrice, 99000);

    /* ---- webhook security: forged signature, then wrong amount ---- */
    const forged = settlementFor(orderNumber, 'mock-tx-main');
    forged.signature_key = 'deadbeef';
    assert.equal((await postWebhook(forged)).status, 401);
    let st = await req(`/api/events/${eventId}/payment-status`, { cookie: cookieA });
    assert.equal(st.json.entitlements.plan, 'free');

    const wrongAmt = settlementFor(orderNumber, 'mock-tx-main');
    wrongAmt.gross_amount = '1000.00';
    wrongAmt.signature_key = sign(wrongAmt.order_id, wrongAmt.status_code, wrongAmt.gross_amount);
    assert.equal((await postWebhook(wrongAmt)).status, 400);
    st = await req(`/api/events/${eventId}/payment-status`, { cookie: cookieA });
    assert.equal(st.json.entitlements.plan, 'free');

    /* ---- valid settlement + idempotent replay ---- */
    const ok = await postWebhook(settlementFor(orderNumber, 'mock-tx-main'));
    assert.equal(ok.status, 200);
    assert.equal(ok.json.status, 'settlement');
    const replay = await postWebhook(settlementFor(orderNumber, 'mock-tx-main'));
    assert.equal(replay.status, 200);
    assert.equal(replay.json.alreadyProcessed, true);

    st = await req(`/api/events/${eventId}/payment-status`, { cookie: cookieA });
    assert.equal(st.json.entitlements.plan, 'premium');

    const pubPrem = await req('/api/public/events/pesta-uji-coba');
    assert.equal(pubPrem.json.event.entitlements.canDisplayAds, false);
    assert.equal(pubPrem.json.event.entitlements.canRemoveBranding, true);

    assert.equal((await req(`/api/events/${eventId}/orders/premium`, {
      method: 'POST', cookie: cookieA, body: {},
    })).status, 409); // already premium

    /* ---- failed transaction must NOT activate premium (second event) ---- */
    const ord3 = await req(`/api/events/${event2Id}/orders/premium`, { method: 'POST', cookie: cookieA, body: {} });
    assert.equal(ord3.status, 201);
    const deny = {
      order_id: ord3.json.order.order_number, status_code: '200', gross_amount: '39000.00',
      transaction_status: 'deny', payment_type: 'qris', transaction_id: 'mock-tx-deny',
    };
    deny.signature_key = sign(deny.order_id, deny.status_code, deny.gross_amount);
    const denyRes = await postWebhook(deny);
    assert.equal(denyRes.status, 200);
    assert.equal(denyRes.json.status, 'failed');
    const st2 = await req(`/api/events/${event2Id}/payment-status`, { cookie: cookieA });
    assert.equal(st2.json.entitlements.plan, 'free');
    assert.equal(st2.json.order.status, 'failed');

    /* ---- premium features now unlocked on the main event ---- */
    const got = await req(`/api/events/${eventId}`, { cookie: cookieA });
    const upd = await req(`/api/events/${eventId}`, {
      method: 'PATCH', cookie: cookieA, body: { ...got.json.event, template_id: 'modern' },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.event.template_id, 'modern');

    const vipAdopt = await req(`/api/events/${eventId}`, {
      method: 'PATCH', cookie: cookieA, body: { ...got.json.event, template_id: 'luxury-noir' },
    });
    assert.equal(vipAdopt.status, 403); // Premium is not enough for VIP designs

    const guests2 = await req(`/api/events/${eventId}/guests`, { cookie: cookieA });
    const sinta2 = guests2.json.guests.find((g) => g.name === 'Sinta');
    const ciOk = await req(`/api/events/${eventId}/guests/${sinta2.id}`, {
      method: 'PATCH', cookie: cookieA, body: { ...sinta2, checkin_status: 'checked_in' },
    });
    assert.equal(ciOk.status, 200);
    assert.equal(ciOk.json.guest.checkin_status, 'checked_in');

    const anPrem = await req(`/api/events/${eventId}/analytics`, { cookie: cookieA });
    assert.ok(anPrem.json.analytics.trend.length > 0);

    const expRes = await fetch(base + `/api/events/${eventId}/guests/export.csv`, { headers: { Cookie: cookieA } });
    assert.equal(expRes.status, 200);
    assert.match(expRes.headers.get('content-disposition') || '', /attachment/);
    const csv = await expRes.text();
    assert.ok(csv.includes('Sinta'));
    assert.ok(csv.includes('Tamu Manual'));

    /* ---- cross-user isolation for orders ---- */
    const regC = await req('/api/auth/register', {
      method: 'POST', body: { name: 'User C', email: 'c@test.id', password: 'password-c' },
    });
    const cookieC = regC.cookie;
    assert.equal((await req(`/api/events/${eventId}/orders/premium`, {
      method: 'POST', cookie: cookieC, body: {},
    })).status, 404);
    assert.equal((await req(`/api/events/${eventId}/payment-status`, { cookie: cookieC })).status, 404);
    const ordersC = await req('/api/orders', { cookie: cookieC });
    assert.ok(!ordersC.json.orders.some((o) => o.order_number === orderNumber));
    const ordersA = await req('/api/orders', { cookie: cookieA });
    assert.ok(ordersA.json.orders.some((o) => o.order_number === orderNumber && o.status === 'paid'));

    /* ---- refund: admin-only, revokes entitlement on confirmation ---- */
    const orderId = ord.json.order.id;
    assert.equal((await req(`/api/orders/${orderId}/refund`, {
      method: 'POST', cookie: cookieA, body: {},
    })).status, 403);
    process.env.ADMIN_EMAILS = 'a@test.id';
    try {
      const refund = await req(`/api/orders/${orderId}/refund`, { method: 'POST', cookie: cookieA, body: {} });
      assert.equal(refund.status, 200);
      assert.equal(refund.json.refund.status, 'completed');
      const st3 = await req(`/api/events/${eventId}/payment-status`, { cookie: cookieA });
      assert.equal(st3.json.entitlements.plan, 'free');
      assert.equal(st3.json.order.status, 'refunded');
    } finally {
      delete process.env.ADMIN_EMAILS;
    }

    // Grandfathering: keeping the pre-existing premium template on edit still works after revocation.
    const gotAfterRefund = await req(`/api/events/${eventId}`, { cookie: cookieA });
    const keepModern = await req(`/api/events/${eventId}`, {
      method: 'PATCH', cookie: cookieA, body: { ...gotAfterRefund.json.event },
    });
    assert.equal(keepModern.status, 200);
    assert.equal(keepModern.json.event.template_id, 'modern');

    // Dev default: without PAYMENT_PROVIDER set, non-production uses mock.
    delete process.env.PAYMENT_PROVIDER;
    const devDefaultOrder = await req(`/api/events/${event2Id}/orders/premium`, {
      method: 'POST', cookie: cookieA, body: {},
    });
    assert.equal(devDefaultOrder.status, 201);
    assert.match(devDefaultOrder.json.payment_url, /^\/mock-pay\//);
    process.env.PAYMENT_PROVIDER = 'mock';

    /* ---- VIP upgrade: unlocks VIP templates (per-event Rp99.000) ---- */
    const vipOrd = await req(`/api/events/${eventId}/orders/vip`, { method: 'POST', cookie: cookieA, body: {} });
    assert.equal(vipOrd.status, 201);
    assert.equal(vipOrd.json.order.amount, 99000);
    assert.equal(vipOrd.json.tier, 'vip');
    const vipSettled = await req('/api/payments/mock/checkout', {
      method: 'POST', cookie: cookieA, body: { order_number: vipOrd.json.order.order_number },
    });
    assert.equal(vipSettled.status, 200);
    const stVip = await req(`/api/events/${eventId}/payment-status`, { cookie: cookieA });
    assert.equal(stVip.json.entitlements.plan, 'vip');
    assert.equal(stVip.json.entitlements.canUseVipTemplates, true);
    assert.equal(stVip.json.entitlements.canUsePremiumTemplates, true);
    assert.equal(stVip.json.entitlements.canDisplayAds, false);

    const gotVip = await req(`/api/events/${eventId}`, { cookie: cookieA });
    const updVip = await req(`/api/events/${eventId}`, {
      method: 'PATCH', cookie: cookieA, body: { ...gotVip.json.event, template_id: 'royal-gold' },
    });
    assert.equal(updVip.status, 200);
    assert.equal(updVip.json.event.template_id, 'royal-gold');

    assert.equal((await req(`/api/events/${eventId}/orders/vip`, {
      method: 'POST', cookie: cookieA, body: {},
    })).status, 409); // already VIP
    assert.equal((await req(`/api/events/${eventId}/orders/premium`, {
      method: 'POST', cookie: cookieA, body: {},
    })).status, 409); // VIP supersedes premium

    /* ---- advertising config gating (DB row + env), CSP follows ---- */
    try {
      db.prepare("UPDATE advertising_config SET is_enabled = 1 WHERE placement_key = 'public_event_footer'").run();
      process.env.ADSENSE_CLIENT_ID = 'ca-pub-test';
      process.env.ADSENSE_SLOT_ID = '12345';
      const pubAdFree = await req('/api/public/events/pernikahan-dian-raka');
      assert.equal(pubAdFree.json.event.ads.enabled, true);
      assert.equal(pubAdFree.json.event.entitlements.canDisplayAds, true);
      const pubAdPrem = await req('/api/public/events/ulang-tahun-nadia');
      assert.equal(pubAdPrem.json.event.entitlements.plan, 'premium');
      assert.equal(pubAdPrem.json.event.entitlements.canDisplayAds, false);
      const home = await req('/');
      assert.match(home.headers.csp, /googlesyndication/);
    } finally {
      db.prepare("UPDATE advertising_config SET is_enabled = 0 WHERE placement_key = 'public_event_footer'").run();
      delete process.env.ADSENSE_CLIENT_ID;
      delete process.env.ADSENSE_SLOT_ID;
    }
  });

  await t.test('isolation: another user cannot access the event', async () => {
    const regB = await req('/api/auth/register', {
      method: 'POST', body: { name: 'User B', email: 'b2@test.id', password: 'password-b' },
    });
    cookieB = regB.cookie;
    assert.equal((await req(`/api/events/${eventId}`, { cookie: cookieB })).status, 404);
    assert.equal((await req(`/api/events/${eventId}/guests`, { cookie: cookieB })).status, 404);
    assert.equal((await req(`/api/events/${eventId}`, {
      method: 'PATCH', cookie: cookieB, body: eventPayload({ name: 'Dibajak' }),
    })).status, 404);
    assert.equal((await req(`/api/events/${eventId}`, { method: 'DELETE', cookie: cookieB })).status, 404);
    const dashB = await req('/api/dashboard', { cookie: cookieB });
    assert.equal(dashB.json.stats.total_events, 0);
  });

  await t.test('unauthenticated API access is rejected', async () => {
    assert.equal((await req('/api/events')).status, 401);
    assert.equal((await req('/api/dashboard')).status, 401);
  });

  await t.test('security headers + config', async () => {
    const health = await req('/api/health');
    assert.equal(health.headers.cc, 'no-store');
    assert.match(health.headers.csp, /script-src 'self'/);
    assert.equal(health.headers.xfo, 'DENY');
    const home = await req('/');
    assert.equal(home.status, 200);
    assert.match(home.headers.csp, /frame-ancestors 'none'/);
    const cfg = await req('/api/config');
    assert.equal(cfg.json.demoSeeded, true); // seeded in test/dev env
  });

  await t.test('CSRF guards: cross-site Origin and non-JSON content type rejected', async () => {
    const evil = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@test.id', password: 'password-a' }),
    });
    assert.equal(evil.status, 403);
    const plain = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ email: 'a@test.id', password: 'password-a' }),
    });
    assert.equal(plain.status, 415);
  });

  await t.test('login brute-force limiter (5 failures -> 429)', async () => {
    const reg = await req('/api/auth/register', {
      method: 'POST', body: { name: 'Korban Uji', email: 'korban@test.id', password: 'password-korban' },
    });
    assert.equal(reg.status, 201);
    for (let i = 0; i < 5; i++) {
      const bad = await req('/api/auth/login', {
        method: 'POST', body: { email: 'korban@test.id', password: 'salah-terus' },
      });
      assert.equal(bad.status, 401);
    }
    const blocked = await req('/api/auth/login', {
      method: 'POST', body: { email: 'korban@test.id', password: 'password-korban' },
    });
    assert.equal(blocked.status, 429);
  });

  await t.test('session rotation on login invalidates the old token', async () => {
    const l1 = await req('/api/auth/login', {
      method: 'POST', body: { email: 'a@test.id', password: 'password-a' },
    });
    assert.equal(l1.status, 200);
    const l2 = await req('/api/auth/login', {
      method: 'POST', cookie: l1.cookie, body: { email: 'a@test.id', password: 'password-a' },
    });
    assert.equal(l2.status, 200);
    assert.ok(l2.cookie);
    assert.notEqual(l2.cookie, l1.cookie);
    assert.equal((await req('/api/auth/me', { cookie: l1.cookie })).json.user, null);
    assert.equal((await req('/api/auth/me', { cookie: l2.cookie })).json.user.email, 'a@test.id');
  });

  await t.test('RSVP rate limit kicks in (per event)', async () => {
    /* User A already has 1 published event, so this one goes premium first
       (draft -> mock settlement -> publish), which also exercises that path. */
    const ev2 = await req('/api/events', {
      method: 'POST', cookie: cookieA,
      body: eventPayload({ name: 'Acara Rate', slug: 'acara-rate' }),
    });
    assert.equal(ev2.status, 201);
    const rateOrder = await req(`/api/events/${ev2.json.event.id}/orders/premium`, {
      method: 'POST', cookie: cookieA, body: {},
    });
    assert.equal(rateOrder.status, 201);
    const settled = await req('/api/payments/mock/checkout', {
      method: 'POST', cookie: cookieA, body: { order_number: rateOrder.json.order.order_number },
    });
    assert.equal(settled.status, 200);
    const gotRate = await req(`/api/events/${ev2.json.event.id}`, { cookie: cookieA });
    const pubRate = await req(`/api/events/${ev2.json.event.id}`, {
      method: 'PATCH', cookie: cookieA, body: { ...gotRate.json.event, status: 'published' },
    });
    assert.equal(pubRate.status, 200);
    let lastStatus = 0;
    for (let i = 0; i < 6; i++) {
      const r = await req('/api/public/events/acara-rate/rsvp', {
        method: 'POST', body: { name: 'Spammer ' + i, attendance_status: 'attending', guest_count: 1 },
      });
      lastStatus = r.status;
    }
    assert.equal(lastStatus, 429);
    assert.equal((await req(`/api/events/${ev2.json.event.id}`, { method: 'DELETE', cookie: cookieA })).status, 200);
  });

  await t.test('seeded demo account + public demo event', async () => {
    const login = await req('/api/auth/login', {
      method: 'POST', body: { email: 'demo@acara.in', password: 'demo1234' },
    });
    assert.equal(login.status, 200);
    const pub = await req('/api/public/events/pernikahan-dian-raka');
    assert.equal(pub.status, 200);
    assert.equal(pub.json.event.template_id, 'elegant');
    // public payload must never leak guest WhatsApp numbers
    assert.ok(!JSON.stringify(pub.json).includes('08121110001'));
  });

  await t.test('delete guest + delete event cascades', async () => {
    const list = await req(`/api/events/${eventId}/guests`, { cookie: cookieA });
    const gid = list.json.guests[0].id;
    assert.equal((await req(`/api/events/${eventId}/guests/${gid}`, { method: 'DELETE', cookie: cookieA })).status, 200);
    assert.equal((await req(`/api/events/${eventId}`, { method: 'DELETE', cookie: cookieA })).status, 200);
    assert.equal((await req(`/api/events/${eventId}`, { cookie: cookieA })).status, 404);
    assert.equal((await req('/api/public/events/pesta-uji-coba')).status, 404);
  });

  await t.test('vercel entry: rewritten paths, demo seed and mock payments behind explicit flags', async () => {
    const { spawn } = require('node:child_process');
    const net = require('node:net');
    const freePort = await new Promise((resolve) => {
      const s = net.createServer();
      s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
    });
    const child = spawn(process.execPath, ['test/vercel-entry.js'], {
      cwd: path.join(__dirname, '..'),
      env: {
        ...process.env,
        PORT: String(freePort),
        DATA_DB: path.join(tmpDir, 'vercel.db'),
        NODE_ENV: 'production',
        ALLOW_DEMO_SEED: '1',
        ALLOW_MOCK_PAYMENTS: '1',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const vbase = `http://127.0.0.1:${freePort}`;
    try {
      let up = false;
      for (let i = 0; i < 50 && !up; i++) {
        try { up = (await fetch(vbase + '/api/health')).ok; } catch { await new Promise((r) => setTimeout(r, 200)); }
      }
      assert.ok(up, 'vercel entry server did not start');
      const rewritten = await fetch(vbase + '/api/index.js?__path=e/pernikahan-dian-raka');
      assert.equal(rewritten.status, 200);
      assert.match(await rewritten.text(), /Pernikahan Dian/);
      const segmented = await fetch(vbase + '/api/index.js/api/health');
      assert.equal(segmented.status, 200);
      assert.deepEqual(await segmented.json(), { ok: true });
      const cfg = await (await fetch(vbase + '/api/config')).json();
      assert.equal(cfg.demoSeeded, true);
      const login = await fetch(vbase + '/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'demo@acara.in', password: 'demo1234' }),
      });
      assert.equal(login.status, 200);
      const cookie = (login.headers.getSetCookie()[0] || '').split(';')[0];
      const ord = await fetch(vbase + '/api/events/1/orders/premium', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: '{}',
      });
      assert.equal(ord.status, 201);
      assert.match((await ord.json()).payment_url, /^\/mock-pay\//);
    } finally {
      child.kill();
    }
  });

  await t.test('backup/restore cycle via GitHub contents stub', async () => {
    const realFetch = globalThis.fetch;
    let stored = null;
    let storedSha = null;
    process.env.BACKUP_GITHUB_TOKEN = 'test-token';
    process.env.BACKUP_REPO = 'octo/acara-backup';
    globalThis.fetch = async (url, init = {}) => {
      const u = String(url);
      if (u.startsWith('https://api.github.com/repos/octo/acara-backup/contents/backups/latest.db')) {
        if ((init.method || 'GET') === 'PUT') {
          const body = JSON.parse(init.body);
          stored = Buffer.from(body.content, 'base64');
          storedSha = 'sha-' + stored.length;
          return new Response(JSON.stringify({ content: { sha: storedSha } }), { status: 201, headers: { 'Content-Type': 'application/json' } });
        }
        if (!stored) return new Response('{}', { status: 404, headers: { 'Content-Type': 'application/json' } });
        return new Response(JSON.stringify({ sha: storedSha, content: stored.toString('base64') }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return realFetch(url, init);
    };
    try {
      const reg = await req('/api/auth/register', {
        method: 'POST', body: { name: 'Backup User', email: 'backup@test.id', password: 'password-backup' },
      });
      assert.equal(reg.status, 201);
      await new Promise((r) => setTimeout(r, 900));
      assert.ok(stored && stored.includes('backup@test.id'), 'snapshot should contain the new user');
      db.prepare('DELETE FROM users WHERE email = ?').run('backup@test.id');
      await new Promise((r) => setTimeout(r, 1200));
      const login = await req('/api/auth/login', {
        method: 'POST', body: { email: 'backup@test.id', password: 'password-backup' },
      });
      assert.equal(login.status, 200); // restored from backup before routing this request
    } finally {
      globalThis.fetch = realFetch;
      delete process.env.BACKUP_GITHUB_TOKEN;
      delete process.env.BACKUP_REPO;
    }
  });
});
