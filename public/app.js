'use strict';
/* Acara.in client, SPA over the JSON API in server.js.
   Routes per PRD §6. Design tokens live in styles.css (DESIGN.md). */

/* Icons: inline SVG, no dependency. Purpose (R-04): every glyph labels the
   content beside it (calendar = date, map-pin = place, users = guests,
   check = confirm), following DESIGN.md's Lucide consistency direction.
   No decorative icons; an action without a relevant glyph gets none. */
const ICON_PATHS = {
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  mapPin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
  qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
  template: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 1 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
};
const icon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ''}</svg>`;

/* ---------------- constants & utils ---------------- */
const TEMPLATES_FALLBACK = [
  { id: 'elegant', name: 'Elegant', category: 'Romantis & timeless', tier: 'free', description: 'Tipografi serif editorial, banyak ruang kosong, palet netral lembut, dan fotografi besar. Untuk pernikahan dan acara formal.', ideal_for: 'Wedding, anniversary, acara formal' },
  { id: 'minimalist', name: 'Minimalist', category: 'Bersih & fungsional', tier: 'free', description: 'Sans-serif, grid kuat, tanpa dekorasi berlebih. Informasi acara mudah dipindai dalam hitungan detik.', ideal_for: 'Wisuda, seminar, corporate gathering' },
  { id: 'modern', name: 'Modern', category: 'Berani & ekspresif', tier: 'premium', description: 'Tipografi besar, layout asimetris, blok warna khas, dan hierarki dinamis. Untuk acara yang ingin tampil berbeda.', ideal_for: 'Ulang tahun, komunitas, creative gathering' },
  { id: 'botanical', name: 'Botanical', category: 'Premium · Taman bunga', tier: 'premium', description: 'Sage dan krem lembut dengan lengkung foto ala taman. Terasa organik dan tenang untuk pernikahan outdoor.', ideal_for: 'Wedding garden party, bridal shower' },
  { id: 'vintage-film', name: 'Vintage Film', category: 'Premium · Retro hangat', tier: 'premium', description: 'Nuansa film analog: foto polaroid miring, typewriter, dan garis putus-putus. Nostalgic tapi tetap rapi.', ideal_for: 'Reuni, anniversary, acara keluarga' },
  { id: 'scandi', name: 'Scandinavian', category: 'Premium · Airy minimal', tier: 'premium', description: 'Off-white hangat, beige, dan ruang kosong luas khas Skandinavia. Bersih, terang, dan profesional.', ideal_for: 'Wisuda, seminar, corporate gathering' },
  { id: 'sunset', name: 'Sunset', category: 'Premium · Hangat & ceria', tier: 'premium', description: 'Palet senja oranye-koral dengan layout split dinamis. Ceria dan fotogenik untuk acara sore hari.', ideal_for: 'Ulang tahun outdoor, gathering, engagement' },
  { id: 'ocean', name: 'Ocean', category: 'Premium · Coastal', tier: 'premium', description: 'Biru laut dalam dengan aksen ombak. Segar dan lapang untuk acara di dekat pantai atau bernuansa tropis.', ideal_for: 'Beach wedding, gathering komunitas' },
  { id: 'retro-pop', name: 'Retro Pop', category: 'Premium · Playful bold', tier: 'premium', description: 'Poster pop-retro: border hitam tegas, bayangan solid, dan warna primer yang berani. Penuh energi.', ideal_for: 'Ulang tahun muda, acara komunitas kreatif' },
  { id: 'sakura', name: 'Sakura', category: 'Premium · Lembut Jepang', tier: 'premium', description: 'Pink sakura lembut di atas ivory, titik pola halus, dan lengkung elegan. Ringan, manis, dan romantis.', ideal_for: 'Wedding, engagement, anniversary' },
  { id: 'royal-gold', name: 'Royal Gold', category: 'VIP · Mewah klasik', tier: 'vip', description: 'Desain VIP: charcoal tua dengan aksen emas dan serif formal berbingkai ganda. Paling mewah di katalog.', ideal_for: 'Wedding mewah, gala, acara formal prestisius' },
  { id: 'neon-nights', name: 'Neon Nights', category: 'VIP · Urban bold', tier: 'vip', description: 'Desain VIP: langit malam dengan aksen neon elektrik dan tipografi poster besar. Berani dan tak terlupakan.', ideal_for: 'Party malam, komunitas kreatif, brand event' },
  { id: 'luxury-noir', name: 'Luxury Noir', category: 'VIP · Fashion editorial', tier: 'vip', description: 'Desain VIP: hitam-putih kontras tinggi ala editorial fashion, foto grayscale, dan tipografi raksasa.', ideal_for: 'Gala, launching brand, acara formal eksklusif' },
];
let TEMPLATES = TEMPLATES_FALLBACK;
const SAMPLE_EVENT = {
  name: 'Pernikahan Dian & Raka', slug: 'pernikahan-dian-raka', event_type: 'wedding', event_type_label: 'Pernikahan',
  description: 'Dengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada hari istimewa kami.',
  event_date: new Date(Date.now() + 45 * 864e5).toISOString().slice(0, 10), start_time: '10:00', end_time: '12:00',
  venue_name: 'The Glasshouse', address: 'Jl. TB Simatupang No. 10, Jakarta Selatan',
  maps_url: 'https://maps.google.com/?q=Jakarta', cover_image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=70',
  template_id: 'elegant', organizer_name: 'Keluarga Besar Dian & Raka', contact_info: '0812-3456-7890',
  dress_code: 'Semi-formal, warna netral', max_guests: 2, rsvp_open: true, status: 'published',
};
const ATT_LABEL = { invited: 'Menunggu', attending: 'Hadir', not_attending: 'Tidak hadir', maybe: 'Mungkin' };
const ATT_BADGE = { invited: 'badge-warning', attending: 'badge-success', not_attending: 'badge-danger', maybe: 'badge-info' };

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso + 'T00:00:00');
  return Number.isNaN(d) ? iso : new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
};
const fmtShort = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso + 'T00:00:00');
  return Number.isNaN(d) ? iso : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
};
const fmtTimeRange = (ev) => [ev.start_time, ev.end_time].filter(Boolean).join(' – ') || '-';
const slugify = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'acara';

async function api(pathName, { method = 'GET', body } = {}) {
  const res = await fetch(pathName, {
    method, credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* empty */ }
  if (!res.ok) throw new Error(data.error || `Permintaan gagal (${res.status}).`);
  return data;
}
function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = 'toast' + (type === 'error' ? ' error' : '');
  el.textContent = msg;
  $('#toast-region').appendChild(el);
  setTimeout(() => el.remove(), 4200);
}
function setAlert(root, msg) {
  const box = $('.form-alert', root);
  if (!box) return;
  if (msg) { box.innerHTML = `<div class="alert alert-error" role="alert">${esc(msg)}</div>`; }
  else box.innerHTML = '';
}
function statusBadge(status) {
  return status === 'published'
    ? '<span class="badge badge-success">Published</span>'
    : '<span class="badge badge-warning">Draft</span>';
}
function attendanceBadge(s) {
  return `<span class="badge ${ATT_BADGE[s] || ''}">${ATT_LABEL[s] || esc(s)}</span>`;
}

/* ---------------- session ---------------- */
let me = null;
let meLoaded = false;
let DEMO_SEEDED = false;
async function ensureMe(force = false) {
  if (meLoaded && !force) return me;
  try { me = (await api('/api/auth/me')).user; } catch { me = null; }
  meLoaded = true;
  return me;
}
function nextParam() {
  const n = new URLSearchParams(location.search).get('next');
  return n && (n.startsWith('/dashboard') || n.startsWith('/mock-pay/')) ? n : '/dashboard';
}

/* ---------------- modal ---------------- */
function openModal(html) {
  const region = $('#modal-region');
  region.innerHTML = `<div class="modal-backdrop" id="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  const backdrop = $('#modal-backdrop');
  backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) closeModal(); });
  const first = $('button, input, select, textarea', backdrop);
  if (first) first.focus();
  return $('.modal', backdrop);
}
function closeModal() { $('#modal-region').innerHTML = ''; }
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#modal-backdrop')) closeModal();
});
function openConfirm({ title, body, confirmText = 'Ya, lanjutkan', danger = false, onConfirm }) {
  const modal = openModal(`
    <h2>${esc(title)}</h2>
    <p class="modal-sub">${esc(body)}</p>
    <div class="modal-actions">
      <button type="button" class="btn btn-secondary" id="confirm-cancel">Batal</button>
      <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirm-ok">${esc(confirmText)}</button>
    </div>`);
  $('#confirm-cancel', modal).addEventListener('click', closeModal);
  $('#confirm-ok', modal).addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true; btn.textContent = 'Memproses…';
    try { await onConfirm(); closeModal(); }
    catch (err2) { btn.disabled = false; btn.textContent = confirmText; toast(err2.message, 'error'); }
  });
}

/* ---------------- shared chrome ---------------- */
function publicNav(active = '') {
  const userArea = me
    ? `<a href="/dashboard" class="btn btn-ghost btn-sm">${esc(me.name.split(' ')[0])}</a>
       <a href="/dashboard/events/create" class="btn btn-primary btn-sm">${icon('plus', 16)} Buat Acara</a>`
    : `<a href="/login" class="btn btn-ghost btn-sm">Masuk</a>
       <a href="/register" class="btn btn-primary btn-sm"><span class="nav-cta-long">Buat Acara Gratis</span><span class="nav-cta-short">Buat Acara</span></a>`;
  return `<header class="public-nav"><div class="container public-nav-inner">
    <a class="logo" href="/">Acara<span class="dot">.</span>in</a>
    <nav class="nav-links" aria-label="Navigasi utama">
      <a href="/#fitur" ${active === 'fitur' ? 'aria-current="page"' : ''}>Fitur</a>
      <a href="/templates" ${active === 'templates' ? 'aria-current="page"' : ''}>Template</a>
      <a href="/pricing" ${active === 'pricing' ? 'aria-current="page"' : ''}>Harga</a>
    </nav>
    <div class="nav-actions">${userArea}</div>
  </div></header>`;
}
function publicFooter() {
  return `<footer class="footer"><div class="container footer-inner">
    <div><a class="logo" href="/">Acara<span class="dot">.</span>in</a>
      <p style="margin-top:8px;font-size:13px">Create your event. Invite your people.<br>Manage everything in one place.</p></div>
    <nav aria-label="Footer">
      <a href="/#fitur">Fitur</a><a href="/templates">Template</a><a href="/pricing">Harga</a>
      <a href="/login">Masuk</a><a href="/register">Daftar</a>
    </nav>
  </div></footer>`;
}
function dashShell(active, content) {
  const initials = (me?.name || 'A').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const link = (href, label, ic, key) =>
    `<a class="side-link ${active === key ? 'active' : ''}" href="${href}">${icon(ic, 18)} ${label}</a>`;
  return `<div class="dash-shell">
    <aside class="sidebar">
      <a class="logo" href="/">Acara<span class="dot">.</span>in</a>
      <nav class="side-nav" aria-label="Dashboard">
        ${link('/dashboard', 'Overview', 'dashboard', 'overview')}
        ${link('/dashboard/events', 'Acara Saya', 'calendar', 'events')}
        ${link('/dashboard/templates', 'Template', 'template', 'templates')}
        ${link('/dashboard/settings', 'Pengaturan', 'sliders', 'settings')}
      </nav>
      <div class="sidebar-footer">
        <div class="side-user"><span class="avatar" aria-hidden="true">${esc(initials)}</span>
          <span><span class="u-name">${esc(me?.name || '')}</span><br><span class="u-email">${esc(me?.email || '')}</span></span></div>
        <button type="button" class="side-link" data-action="logout" style="width:100%;text-align:left;background:none;border:0;cursor:pointer;font-family:inherit">${icon('logout', 18)} Keluar</button>
      </div>
    </aside>
    <div>
      <div class="dash-topbar">
        <a class="logo" href="/">Acara<span class="dot">.</span>in</a>
        <button type="button" class="icon-btn" data-action="logout" aria-label="Keluar">${icon('logout', 20)}</button>
      </div>
      <main class="dash-main" id="main">${content}</main>
    </div>
    <nav class="bottom-nav" aria-label="Dashboard mobile">
      <a href="/dashboard" class="${active === 'overview' ? 'active' : ''}">${icon('dashboard', 20)}Overview</a>
      <a href="/dashboard/events" class="${active === 'events' ? 'active' : ''}">${icon('calendar', 20)}Acara</a>
      <a href="/dashboard/events/create">${icon('plus', 20)}Buat</a>
      <a href="/dashboard/settings" class="${active === 'settings' ? 'active' : ''}">${icon('sliders', 20)}Pengaturan</a>
    </nav>
  </div>`;
}

/* ---------------- template previews ---------------- */
function coverImg(ev, cls = '', hero = false) {
  const initial = (ev.name || 'A').trim()[0] || 'A';
  if (ev.cover_image) return `<img class="${cls}" src="${esc(ev.cover_image)}" alt="Foto ${esc(ev.name)}" width="1200" height="800" data-cover-fallback="${esc(initial)}" ${hero ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'}>`;
  return `<div class="${cls}" style="display:flex;align-items:center;justify-content:center;background:var(--muted);color:var(--accent-dark);font-family:var(--font-display);font-size:64px;min-height:180px" role="img" aria-label="Foto ${esc(ev.name)}">${esc(initial)}</div>`;
}
/* Cover photos are user/remote URLs: if one fails (hotlink blocked, offline),
   swap in the typographic placeholder instead of a broken-image icon. */
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.hasAttribute('data-cover-fallback')) return;
  const div = document.createElement('div');
  div.className = img.className;
  div.setAttribute('role', 'img');
  div.setAttribute('aria-label', img.alt || '');
  div.textContent = img.dataset.coverFallback || 'A';
  div.style.cssText = 'display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:4/3;background:var(--muted);color:var(--accent-dark);font-family:var(--font-display);font-size:64px';
  img.replaceWith(div);
}, true);
function previewForTemplate(tplId, ev) {
  const date = fmtShort(ev.event_date);
  if (tplId === 'minimalist') {
    return `<div class="mini-minimalist">
      <div class="mini-title">${esc(ev.name)}</div>
      <div class="mini-row"><span>Tanggal</span><span>${esc(date)}</span></div>
      <div class="mini-row"><span>Tempat</span><span>${esc(ev.venue_name || '-')}</span></div>
      <div class="mini-row"><span>Penyelenggara</span><span>${esc(ev.organizer_name || '-')}</span></div>
    </div>`;
  }
  if (tplId === 'modern') {
    return `<div class="mini-modern"><span class="mini-tag">${esc(ev.event_type_label || ev.event_type || 'Acara')}</span>
      <div class="mini-title">${esc(ev.name)}</div><div class="mini-sub">${esc(date)} · ${esc(ev.venue_name || '')}</div></div>`;
  }
  const theme = (typeof TEMPLATE_THEMES !== 'undefined') ? TEMPLATE_THEMES[tplId] : null;
  if (theme) {
    const vars = Object.entries(theme.vars).map(([k, v]) => `${k}:${v}`).join(';');
    return `<div class="mini-gen layout-${theme.layout}" style="${vars}">
      <div class="mini-gen-eyebrow">${esc(ev.event_type_label || ev.event_type || 'Acara')}</div>
      <div class="mini-gen-title">${esc(ev.name)}</div>
      <div class="mini-gen-sub">${esc(date)}${ev.venue_name ? ' · ' + esc(ev.venue_name) : ''}</div>
    </div>`;
  }
  return `<div class="mini-elegant"><div class="mini-sub">${esc(ev.event_type_label || ev.event_type || 'Acara')}</div>
    <div class="mini-title" style="margin-top:8px">${esc(ev.name)}</div><div class="mini-rule"></div>
    <div style="font-size:13px;color:var(--secondary)">${esc(fmtDate(ev.event_date))}</div></div>`;
}
function templateCard(tpl, { authed = false } = {}) {
  const createHref = authed
    ? `/dashboard/events/create?template=${tpl.id}`
    : `/register?next=${encodeURIComponent('/dashboard/events/create?template=' + tpl.id)}`;
  return `<article class="card tpl-card">
    ${previewForTemplate(tpl.id, SAMPLE_EVENT)}
    <div class="tpl-meta">
      <span class="tpl-cat">${esc(tpl.category)}</span>
      ${tpl.tier === 'vip' || VIP_TEMPLATE_IDS_CLIENT.includes(tpl.id)
        ? '<span class="badge badge-vip" style="align-self:flex-start">VIP</span>'
        : (tpl.tier === 'premium' || PREMIUM_TEMPLATE_IDS_CLIENT.includes(tpl.id)
          ? '<span class="badge badge-warning" style="align-self:flex-start">Premium</span>' : '')}
      <h3>${esc(tpl.name)}</h3>
      <p>${esc(tpl.description)}</p>
      <p class="tpl-ideal">Ideal untuk: ${esc(tpl.ideal_for)}</p>
      <div class="tpl-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-action="preview-template" data-template="${tpl.id}">${icon('eye', 15)} Lihat contoh</button>
        <a class="btn btn-primary btn-sm" href="${createHref}">Gunakan template</a>
      </div>
    </div>
  </article>`;
}

/* ---------------- public event rendering (3 distinct templates) ---------------- */
function countdownHTML(ev) {
  return `<div class="countdown" data-countdown="${esc(ev.event_date)}T${esc(ev.start_time || '09:00')}:00" role="timer" aria-label="Hitung mundur acara">
    ${[['hari', 'Hari'], ['jam', 'Jam'], ['menit', 'Menit'], ['detik', 'Detik']].map(([k, l]) =>
      `<div class="cd-cell"><span class="cd-num" data-cd="${k}">0</span><span class="cd-label">${l}</span></div>`).join('')}
  </div>`;
}
function startCountdown(root) {
  const el = $('[data-countdown]', root);
  if (!el) return;
  const target = new Date(el.dataset.countdown).getTime();
  const tick = () => {
    let diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    const set = (k, v) => { const n = $(`[data-cd="${k}"]`, el); if (n) n.textContent = String(v).padStart(2, '0'); };
    set('hari', d); set('jam', h); set('menit', m); set('detik', s);
  };
  tick();
  const timerId = setInterval(() => { if (!el.isConnected) { clearInterval(timerId); return; } tick(); }, 1000);
  return timerId;
}
function detailRows(ev) {
  const rows = [
    ['calendar', 'Tanggal', fmtDate(ev.event_date)],
    ['clock', 'Waktu', `${fmtTimeRange(ev)} WIB`],
    ev.venue_name ? ['mapPin', 'Tempat', `${ev.venue_name}${ev.address ? ', ' + ev.address : ''}`] : null,
    ev.dress_code ? ['shirt', 'Dress code', ev.dress_code] : null,
    ev.organizer_name ? ['users', 'Penyelenggara', ev.organizer_name] : null,
    ev.contact_info ? ['phone', 'Kontak penyelenggara', ev.contact_info] : null,
  ].filter(Boolean);
  return rows.map(([ic, label, val]) =>
    `<div class="detail-row"><span class="d-icon">${icon(ic, 19)}</span>
     <span><span class="d-label">${label}</span><div class="d-value">${esc(val)}</div></span></div>`).join('')
    + (ev.maps_url ? `<p style="margin-top:16px"><a class="btn btn-secondary btn-sm" href="${esc(ev.maps_url)}" target="_blank" rel="noopener">${icon('mapPin', 15)} Buka di Google Maps</a></p>` : '');
}
function rsvpSection(ev, { interactive = true } = {}) {
  if (!interactive) {
    return `<div class="rsvp-card" style="text-align:center">
      <p style="color:var(--secondary)">${ev.rsvp_open ? 'Formulir RSVP akan tampil di sini untuk tamu undangan.' : 'RSVP sedang ditutup oleh penyelenggara.'}</p>
      <p style="margin-top:16px"><span class="btn btn-primary" aria-hidden="true">Konfirmasi Kehadiran</span></p></div>`;
  }
  if (!ev.rsvp_open) {
    return `<div class="rsvp-card"><div class="alert alert-info" style="margin:0">RSVP untuk acara ini sedang ditutup oleh penyelenggara. Hubungi penyelenggara untuk informasi lebih lanjut.</div></div>`;
  }
  return `<div class="rsvp-card">
    <div class="form-alert"></div>
    <form id="rsvp-form" novalidate>
      <div class="field"><label for="rsvp-name">Nama lengkap <span aria-hidden="true">*</span></label>
        <input type="text" id="rsvp-name" name="name" placeholder="cth. Sinta Maharani" autocomplete="name" required></div>
      <div class="field"><label for="rsvp-wa">Nomor WhatsApp <span class="hint">(opsional)</span></label>
        <input type="tel" id="rsvp-wa" name="whatsapp_number" placeholder="cth. 0812-3456-7890" autocomplete="tel"></div>
      <fieldset style="border:0;padding:0;margin:0 0 4px">
        <legend style="font-size:13px;font-weight:500;margin-bottom:10px;padding:0">Apakah kamu akan hadir? <span aria-hidden="true">*</span></legend>
        <div class="status-pick">
          ${[['attending', 'check', 'Ya, saya hadir'], ['not_attending', 'x', 'Tidak bisa hadir'], ['maybe', 'clock', 'Mungkin']].map(([v, ic, l]) =>
            `<label><input type="radio" name="attendance_status" value="${v}"><span class="sp-card">${icon(ic, 16)} ${l}</span></label>`).join('')}
        </div>
      </fieldset>
      <div class="field" id="guest-count-field"><label for="rsvp-count">Jumlah tamu yang hadir <span class="hint">(termasuk kamu, maks. ${ev.max_guests} orang)</span></label>
        <input type="number" id="rsvp-count" name="guest_count" min="1" max="${ev.max_guests}" value="1" inputmode="numeric"></div>
      <div class="field"><label for="rsvp-msg">Pesan untuk penyelenggara <span class="hint">(opsional)</span></label>
        <textarea id="rsvp-msg" name="message" rows="3" placeholder="Tulis ucapan atau catatan…"></textarea></div>
      <button type="submit" class="btn btn-primary btn-block" id="rsvp-submit">Kirim Konfirmasi</button>
    </form>
    <div id="rsvp-success" class="rsvp-success" hidden>
      <div class="ok-icon">${icon('check', 26)}</div>
      <h3 style="font-size:18px;margin-bottom:6px">Terima kasih!</h3>
      <p style="color:var(--secondary)">Konfirmasi kehadiranmu berhasil dikirim.</p>
      <p style="margin-top:18px"><button type="button" class="btn btn-secondary btn-sm" id="rsvp-again">Kirim konfirmasi lain</button></p>
    </div>
  </div>`;
}
/* Monetization presentation helpers (PAYMENT.md §3–§4, §7).
   These only render from server-resolved entitlements, the server
   re-checks every protected action regardless of what the UI shows. */
const PREMIUM_TEMPLATE_IDS_CLIENT = ['modern', 'botanical', 'vintage-film', 'scandi', 'sunset', 'ocean', 'retro-pop', 'sakura'];
const VIP_TEMPLATE_IDS_CLIENT = ['royal-gold', 'neon-nights', 'luxury-noir'];
const fmtIDR = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(n || 0));
function txnBadge(status) {
  const map = {
    paid: ['badge-success', 'Lunas'], pending: ['badge-warning', 'Menunggu'],
    failed: ['badge-danger', 'Gagal'], expired: ['', 'Kedaluwarsa'],
    refunded: ['badge-info', 'Refund'], partial_refunded: ['badge-info', 'Refund sebagian'],
  };
  const [cls, label] = map[status] || ['', status || '-'];
  return `<span class="badge ${cls}">${esc(label)}</span>`;
}
function brandingHTML(ev) {
  if (ev.entitlements?.canRemoveBranding) return '';
  return '<p class="brand-foot">Dibuat dengan <a href="/">Acara.in</a></p>';
}
/* Single AdSlot per public page, near the footer only (PAYMENT.md §3.3).
   Renders nothing when ads are disabled/unconfigured, and never in previews. */
function adSlotHTML(ev, opts = {}) {
  if (opts.interactive === false) return '';
  if (!ev.entitlements?.canDisplayAds) return '';
  if (!ev.ads?.enabled) return '';
  return `<div class="ad-slot" data-ad-slot="public_event_footer" role="complementary" aria-label="Iklan">`
    + `<span class="ad-label">Iklan</span>`
    + `<ins class="adsbygoogle" style="display:block" data-ad-client="${esc(ev.ads.clientId)}" `
    + `data-ad-slot="${esc(ev.ads.slotId)}" data-ad-format="auto" data-full-width-responsive="true"></ins></div>`;
}
let adScriptPromise = null;
function loadAdSlot() {
  const slot = document.querySelector('[data-ad-slot]');
  if (!slot) return;
  if (!adScriptPromise) {
    adScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  adScriptPromise
    .then(() => { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { slot.remove(); } })
    .catch(() => { slot.remove(); }); /* fallback: no broken ad container */
}

/* Invitation card: every public page opens with a printed-style invitation
   sheet. Purpose (R-31): the double frame and diamond ornament are the
   repeated identity motif that makes a guest recognize "this is my
   invitation" before logistics; the photo inside the sheet is the single
   focal point; the CTA anchors to the existing RSVP section below.
   Variants: classic (centered), editorial (left, single rule),
   split (text + photo grid), poster (photo-led sheet). */
function invitationCardHTML(ev, opts = {}, variant = 'classic') {
  const interactive = opts.interactive !== false;
  const cta = interactive
    ? '<a class="btn btn-primary inv-cta" href="#rsvp">Konfirmasi Kehadiran</a>'
    : '<span class="btn btn-primary inv-cta" aria-hidden="true">Konfirmasi Kehadiran</span>';
  const eyebrow = `<p class="inv-eyebrow">${esc(ev.event_type_label || ev.event_type || 'Acara')}</p>`;
  const title = `<h1 class="pub-title">${esc(ev.name)}</h1>`;
  const ornament = variant === 'editorial'
    ? '<div class="inv-ornament" aria-hidden="true"><span class="orn-line"></span></div>'
    : '<div class="inv-ornament" aria-hidden="true"><span class="orn-line"></span><span class="orn-gem"></span><span class="orn-line"></span></div>';
  const host = ev.organizer_name ? `<p class="inv-host">Diselenggarakan oleh ${esc(ev.organizer_name)}</p>` : '';
  const whenWhere = `<p class="inv-when">${esc(fmtDate(ev.event_date))}</p>${ev.venue_name ? `<p class="inv-where">${esc(ev.venue_name)}</p>` : ''}`;
  const photo = `<figure class="inv-photo">${coverImg(ev, '', true)}</figure>`;
  const aria = `aria-label="Undangan ${esc(ev.name)}"`;
  if (variant === 'poster') {
    return `<article class="inv-card inv-card--poster" ${aria}>
      ${photo}
      <div class="inv-body">${eyebrow}${title}${ornament}${host}${whenWhere}${cta}</div>
    </article>`;
  }
  if (variant === 'split') {
    return `<article class="inv-card inv-card--split" ${aria}>
      <div class="inv-body">${eyebrow}${title}${ornament}${host}${whenWhere}${cta}</div>
      ${photo}
    </article>`;
  }
  if (variant === 'editorial') {
    return `<article class="inv-card inv-card--editorial" ${aria}>
      ${eyebrow}${title}${ornament}${host}
      ${photo}
      ${whenWhere}${cta}
    </article>`;
  }
  return `<article class="inv-card inv-card--classic" ${aria}>
    ${eyebrow}${title}${ornament}${host}
    ${photo}
    ${whenWhere}${cta}
  </article>`;
}

/* Premium/VIP template themes: shared section structure, but each template
   gets its own layout archetype (centered/left/split/poster), section order,
   palette, typography, and signature decorations in styles.css (.tpl-<id>).
   Entitlement gating is server-side; these themes only affect presentation. */
const TEMPLATE_THEMES = {
  'royal-gold': { layout: 'centered', order: 'cd', vars: { '--t-bg': '#171410', '--t-surface': '#241e15', '--t-text': '#f3e9d2', '--t-muted': '#c9b896', '--t-accent': '#c9a45c', '--t-on-accent': '#171410', '--t-border': '#4a3d28', '--t-font': "'Playfair Display', Georgia, serif", '--t-input': '#2b2419', '--t-input-text': '#f3e9d2', '--t-radius': '6px' } },
  'botanical': { layout: 'centered', order: 'cd', vars: { '--t-bg': '#f6f4ec', '--t-surface': '#ffffff', '--t-text': '#2f3a2a', '--t-muted': '#5c6e56', '--t-accent': '#7a8b6f', '--t-on-accent': '#ffffff', '--t-border': '#dde3d2', '--t-font': "'Playfair Display', Georgia, serif", '--t-input': '#ffffff', '--t-input-text': '#252525', '--t-radius': '20px' } },
  'vintage-film': { layout: 'left', order: 'details', vars: { '--t-bg': '#efe6d8', '--t-surface': '#fbf6ea', '--t-text': '#3d2f23', '--t-muted': '#77604c', '--t-accent': '#b05c2a', '--t-on-accent': '#ffffff', '--t-border': '#d8c9ae', '--t-font': "'Courier New', Courier, monospace", '--t-input': '#fffdf6', '--t-input-text': '#3d2f23', '--t-radius': '4px' } },
  'neon-nights': { layout: 'poster', order: 'cd', vars: { '--t-bg': '#070b1a', '--t-surface': '#111a33', '--t-text': '#eef2ff', '--t-muted': '#9fb0d8', '--t-accent': '#38bdf8', '--t-on-accent': '#06202b', '--t-border': '#2b3a63', '--t-font': "'Inter', sans-serif", '--t-input': '#0d1526', '--t-input-text': '#eef2ff', '--t-radius': '14px' } },
  'scandi': { layout: 'left', order: 'details', vars: { '--t-bg': '#faf7f2', '--t-surface': '#ffffff', '--t-text': '#33302b', '--t-muted': '#716552', '--t-accent': '#a98a68', '--t-on-accent': '#ffffff', '--t-border': '#eae2d5', '--t-font': "'Inter', sans-serif", '--t-input': '#ffffff', '--t-input-text': '#33302b', '--t-radius': '24px' } },
  'sunset': { layout: 'split', order: 'cd', vars: { '--t-bg': '#fff3e8', '--t-surface': '#ffffff', '--t-text': '#4a2410', '--t-muted': '#8a5636', '--t-accent': '#e2692e', '--t-on-accent': '#ffffff', '--t-border': '#f5d9c2', '--t-font': "'Playfair Display', Georgia, serif", '--t-input': '#ffffff', '--t-input-text': '#4a2410', '--t-radius': '20px' } },
  'ocean': { layout: 'centered', order: 'details', vars: { '--t-bg': '#eef6f8', '--t-surface': '#ffffff', '--t-text': '#0e3540', '--t-muted': '#4a6873', '--t-accent': '#0e7c86', '--t-on-accent': '#ffffff', '--t-border': '#cfe3e8', '--t-font': "'Inter', sans-serif", '--t-input': '#ffffff', '--t-input-text': '#0e3540', '--t-radius': '18px' } },
  'retro-pop': { layout: 'left', order: 'cd', vars: { '--t-bg': '#fdf3d8', '--t-surface': '#ffffff', '--t-text': '#1c1c1c', '--t-muted': '#6b6250', '--t-accent': '#ffcf3f', '--t-on-accent': '#1c1c1c', '--t-border': '#1c1c1c', '--t-font': "'Inter', sans-serif", '--t-input': '#ffffff', '--t-input-text': '#1c1c1c', '--t-radius': '10px' } },
  'luxury-noir': { layout: 'poster', order: 'details', vars: { '--t-bg': '#ffffff', '--t-surface': '#f4f4f4', '--t-text': '#111111', '--t-muted': '#6f6f6f', '--t-accent': '#111111', '--t-on-accent': '#ffffff', '--t-border': '#111111', '--t-font': "'Playfair Display', Georgia, serif", '--t-input': '#ffffff', '--t-input-text': '#111111', '--t-radius': '2px' } },
  'sakura': { layout: 'centered', order: 'cd', vars: { '--t-bg': '#fff7f9', '--t-surface': '#ffffff', '--t-text': '#5c3542', '--t-muted': '#8f5a6d', '--t-accent': '#e58aa5', '--t-on-accent': '#ffffff', '--t-border': '#f6d8e2', '--t-font': "'Playfair Display', Georgia, serif", '--t-input': '#ffffff', '--t-input-text': '#5c3542', '--t-radius': '18px' } },
};
function themedEventHTML(ev, theme, opts = {}) {
  const vars = Object.entries(theme.vars).map(([k, v]) => `${k}:${v}`).join(';');
  const cardVariant = theme.layout === 'left' ? 'editorial'
    : (theme.layout === 'split' || theme.layout === 'poster' ? theme.layout : 'classic');
  const intro = ev.description
    ? `<section class="gen-section"><h2>Tentang Acara</h2><p>${esc(ev.description)}</p></section>` : '';
  const cdSection = `<section class="gen-section"><h2>Hitung Mundur</h2>${countdownHTML(ev)}</section>`;
  const detailSection = `<section class="gen-section"><h2>Detail Acara</h2><div class="gen-details">${detailRows(ev)}</div></section>`;
  const middle = theme.order === 'details' ? detailSection + cdSection : cdSection + detailSection;
  return `<div class="tpl-gen tpl-${esc(ev.template_id)} layout-${theme.layout}" style="${vars}"><main id="main">
    <div class="inv-wrap">${invitationCardHTML(ev, opts, cardVariant)}</div>
    ${intro}
    ${middle}
    <section class="gen-section" id="rsvp"><h2>Konfirmasi Kehadiran</h2>${rsvpSection(ev, opts)}</section>
    ${adSlotHTML(ev, opts)}${brandingHTML(ev)}
  </main></div>`;
}

function publicEventHTML(ev, opts = {}) {
  const typeLabel = esc(ev.event_type_label || ev.event_type || 'Acara');
  const mapsBtn = '';
  if (TEMPLATE_THEMES[ev.template_id]) return themedEventHTML(ev, TEMPLATE_THEMES[ev.template_id], opts);
  if (ev.template_id === 'minimalist') {
    const spec = [
      ['Tanggal', fmtDate(ev.event_date)],
      ['Waktu', `${fmtTimeRange(ev)} WIB`],
      ev.venue_name ? ['Tempat', ev.venue_name] : null,
      ev.address ? ['Alamat', ev.address] : null,
      ev.dress_code ? ['Dress code', ev.dress_code] : null,
      ev.organizer_name ? ['Penyelenggara', ev.organizer_name] : null,
      ev.contact_info ? ['Kontak', ev.contact_info] : null,
    ].filter(Boolean);
    return `<div class="tpl-minimalist"><main class="pub-inner" id="main">
      ${invitationCardHTML(ev, opts, 'editorial')}
      ${ev.description ? `<p style="color:var(--secondary);max-width:640px;margin-top:28px">${esc(ev.description)}</p>` : ''}
      <div style="margin:8px 0 4px">${countdownHTML(ev)}</div>
      <dl class="spec-grid" style="margin-top:32px">${spec.map(([k, v]) =>
        `<div class="spec-row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${ev.maps_url ? `<p style="margin-top:20px"><a class="btn btn-secondary" href="${esc(ev.maps_url)}" target="_blank" rel="noopener">${icon('mapPin', 16)} Buka di Google Maps</a></p>` : ''}
      <h2 class="sec-title" id="rsvp">RSVP</h2>
      ${rsvpSection(ev, opts)}
      ${adSlotHTML(ev, opts)}
      ${brandingHTML(ev)}
    </main></div>`;
  }
  if (ev.template_id === 'modern') {
    return `<div class="tpl-modern"><main id="main">
      <div class="inv-wrap">${invitationCardHTML(ev, opts, 'poster')}</div>
      <section class="pub-section">${ev.description ? `<p style="max-width:600px">${esc(ev.description)}</p>` : ''}
        <h2 style="margin-top:36px">Hitung Mundur</h2>${countdownHTML(ev)}</section>
      <section class="pub-section"><h2>Detail Acara</h2><div>${detailRows(ev)}</div></section>
      <section class="pub-section" id="rsvp"><h2>Konfirmasi Kehadiran</h2>${rsvpSection(ev, opts)}</section>
      ${adSlotHTML(ev, opts)}
      ${brandingHTML(ev)}
    </main></div>`;
  }
  /* elegant (default) */
  return `<div class="tpl-elegant"><main id="main">
    <div class="inv-wrap">${invitationCardHTML(ev, opts, 'classic')}</div>
    ${ev.description ? `<section class="pub-section"><h2>Tentang Acara</h2><p>${esc(ev.description)}</p></section>` : ''}
    <section class="pub-section"><h2>Menuju Hari Bahagia</h2>${countdownHTML(ev)}</section>
    <section class="pub-section" style="text-align:left"><h2 style="text-align:center">Detail Acara</h2><div style="max-width:520px;margin:0 auto">${detailRows(ev)}</div></section>
    <section class="pub-section" id="rsvp"><h2>Konfirmasi Kehadiran</h2>${rsvpSection(ev, opts)}</section>
    ${adSlotHTML(ev, opts)}
    ${brandingHTML(ev)}
  </main></div>`;
}
function bindPublicEvent(ev) {
  const timer = startCountdown(document);
  loadAdSlot();
  const form = $('#rsvp-form');
  if (form) {
    const statusInputs = $$('input[name="attendance_status"]', form);
    const countField = $('#guest-count-field');
    const toggleCount = () => {
      const v = form.querySelector('input[name="attendance_status"]:checked')?.value;
      if (countField) countField.style.display = v === 'not_attending' ? 'none' : '';
    };
    statusInputs.forEach((r) => r.addEventListener('change', toggleCount));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      setAlert(form.closest('.rsvp-card') || form, '');
      const data = Object.fromEntries(new FormData(form).entries());
      const status = data.attendance_status;
      if (String(data.name || '').trim().length < 2) {
        return setAlert(form.closest('.rsvp-card'), 'Nama lengkap wajib diisi minimal 2 karakter.');
      }
      if (!['attending', 'not_attending', 'maybe'].includes(status)) {
        return setAlert(form.closest('.rsvp-card'), 'Pilih status kehadiran terlebih dahulu.');
      }
      if (status === 'attending') {
        const c = Number(data.guest_count);
        if (!Number.isInteger(c) || c < 1) return setAlert(form.closest('.rsvp-card'), 'Jumlah tamu minimal 1.');
        if (c > ev.max_guests) return setAlert(form.closest('.rsvp-card'), `Jumlah tamu melebihi batas maksimal ${ev.max_guests} orang.`);
      }
      const btn = $('#rsvp-submit', form);
      btn.disabled = true; btn.textContent = 'Mengirim…';
      try {
        await api(`/api/public/events/${ev.slug}/rsvp`, { method: 'POST', body: data });
        form.hidden = true;
        const ok = $('#rsvp-success'); if (ok) ok.hidden = false;
        $('#rsvp-again')?.addEventListener('click', () => render());
        toast('Konfirmasi kehadiranmu berhasil dikirim.');
      } catch (err2) {
        setAlert(form.closest('.rsvp-card'), err2.message);
        btn.disabled = false; btn.textContent = 'Kirim Konfirmasi';
      }
    });
  }
  return timer;
}

/* ---------------- views: landing / pricing / templates ---------------- */
function viewLanding() {
  const html = `
  ${publicNav()}
  <main id="main">
    <section class="hero"><div class="container hero-grid">
      <div>
        <p class="eyebrow">Undangan Digital & Manajemen Tamu</p>
        <h1>Your Event,<br>Beautifully Organized.</h1>
        <p class="lead">Buat website acara, bagikan undangan, dan kelola tamu dalam satu tempat.</p>
        <div class="hero-ctas">
          <a class="btn btn-primary" href="${me ? '/dashboard/events/create' : '/register'}">Buat Acara Gratis ${icon('arrowRight', 16)}</a>
          <a class="btn btn-secondary" href="/templates">Lihat Template</a>
        </div>
        <p class="hero-note">Tanpa perlu akun untuk tamu · RSVP dalam hitungan detik · Gratis untuk acara pertama</p>
      </div>
      <div>
        <div class="tpl-tabs" role="tablist" aria-label="Pilih template untuk pratinjau">
          ${TEMPLATES.map((t, i) => `<button type="button" class="tpl-tab" role="tab" aria-selected="${i === 0}" data-tpl-tab="${t.id}">${esc(t.name)}</button>`).join('')}
        </div>
        <div id="hero-preview" class="tpl-preview">${previewForTemplate('elegant', SAMPLE_EVENT)}${coverImg(SAMPLE_EVENT, 'cover')}</div>
        <p class="hero-note" style="margin-top:10px">Pratinjau langsung, ganti tab untuk melihat karakter tiap template.</p>
      </div>
    </div></section>

    <section class="section" id="cara-kerja"><div class="container">
      <h2>Tiga langkah, acara beres</h2>
      <p class="section-sub">Dari membuat halaman acara sampai memantau siapa yang datang, tanpa spreadsheet dan chat yang berantakan.</p>
      <div class="steps-grid">
        <div class="card step-card"><div class="step-num">01</div><h3>Create your event</h3><p>Isi detail acara lewat wizard sederhana, pilih template, lalu publikasikan. Halaman acara milikmu langsung punya URL sendiri.</p></div>
        <div class="card step-card"><div class="step-num">02</div><h3>Share your invitation</h3><p>Bagikan tautan undangan lewat WhatsApp atau media sosial. Tamu membuka halaman acara dan mengonfirmasi kehadiran tanpa perlu membuat akun.</p></div>
        <div class="card step-card"><div class="step-num">03</div><h3>Manage your guests</h3><p>Pantau RSVP secara real-time, kelola daftar tamu, dan lihat ringkasan kehadiran dari satu dashboard.</p></div>
      </div>
    </div></section>

    <section class="section" style="padding-top:0"><div class="container">
      <h2>Satu tempat untuk seluruh pengalaman tamu</h2>
      <p class="section-sub">Bukan sekadar undangan yang indah, Acara.in membantu mengelola tamu sebelum dan selama acara.</p>
      <div class="features-grid" id="fitur">
        <div class="card feature-card"><div class="feature-icon">${icon('template', 22)}</div><h3>Beautiful event websites</h3><p>13 template berkualitas dengan karakter desain berbeda, 2 gratis, 8 Premium, dan 3 desain eksklusif VIP. Responsif dan mobile-first.</p></div>
        <div class="card feature-card"><div class="feature-icon">${icon('check', 22)}</div><h3>Easy RSVP</h3><p>Tamu mengonfirmasi kehadiran, jumlah pendamping, dan pesan langsung dari halaman acara. Penyelenggara melihatnya real-time.</p></div>
        <div class="card feature-card"><div class="feature-icon">${icon('users', 22)}</div><h3>Guest management</h3><p>Cari, filter, tambah, dan ubah data tamu manual maupun dari RSVP dalam satu tabel yang rapi.</p></div>
        <div class="card feature-card"><div class="feature-icon">${icon('qr', 22)}</div><h3>Event check-in</h3><p>Status check-in tamu tercatat di daftar tamu, dengan QR check-in menyusul pada fase berikutnya.</p></div>
      </div>
    </div></section>

    <section class="section" style="padding-top:0"><div class="container">
      <h2>Lihat cara kerjanya di produk</h2>
      <p class="section-sub">Contoh tampilan halaman publik, formulir RSVP, dan ringkasan dashboard.</p>
      <div class="showcase-strip">
        <div class="card showcase-card"><h3>Halaman acara publik</h3>${previewForTemplate('elegant', SAMPLE_EVENT)}
          <p style="margin-top:12px">Hero, hitung mundur, detail lokasi, dan tombol RSVP yang jelas.</p></div>
        <div class="card showcase-card"><h3>RSVP tamu</h3>
          <div class="mock-rsvp-row"><span>Sinta Maharani</span><span class="badge badge-success">Hadir</span></div>
          <div class="mock-rsvp-row"><span>Rizky Pratama</span><span class="badge badge-info">Mungkin</span></div>
          <div class="mock-rsvp-row"><span>Dewi Anggraini</span><span class="badge badge-danger">Tidak hadir</span></div>
          <p style="margin-top:12px">Status tiap tamu masuk otomatis begitu formulir dikirim.</p></div>
        <div class="card showcase-card"><h3>Ringkasan kehadiran</h3>
          <p style="font-size:13px;color:var(--secondary)">Tingkat respons RSVP</p>
          <div class="mock-bar"><span style="width:72%"></span></div>
          <p style="margin-top:10px;font-weight:600">72% tamu sudah merespons</p>
          <p style="margin-top:6px">Angka di dashboard selalu dihitung dari data aktual.</p></div>
      </div>
    </div></section>

    <section class="section" style="padding-top:0"><div class="container">
      <h2>Template pilihan</h2>
      <p class="section-sub">Kualitas lebih penting daripada kuantitas, setiap template punya identitas visual sendiri.</p>
      <div class="tpl-grid">${TEMPLATES.map((t) => templateCard(t, { authed: !!me })).join('')}</div>
    </div></section>

    <section class="section" style="padding-top:0"><div class="container">
      <h2>Mulai gratis, naik kelas kapan saja</h2>
      <p class="section-sub">Paket Gratis untuk acara pertamamu. Premium untuk template dan fitur lanjutan.</p>
      <div class="hero-ctas">
        <a class="btn btn-secondary" href="/pricing">Lihat semua harga</a>
        <a class="btn btn-primary" href="${me ? '/dashboard/events/create' : '/register'}">Buat Acara Gratis</a>
      </div>
    </div></section>

    <section class="section" style="padding-top:0" id="faq"><div class="container" style="max-width:820px">
      <h2>Pertanyaan umum</h2>
      <div style="margin-top:12px">
        ${[
          ['Apakah tamu harus membuat akun untuk RSVP?', 'Tidak. Tamu cukup membuka tautan undangan dan mengisi formulir RSVP. Nomor WhatsApp bersifat opsional dan tidak pernah ditampilkan secara publik.'],
          ['Bagaimana cara membagikan undangan?', 'Setelah acara diterbitkan, kamu mendapat URL unik seperti acara.in/e/nama-acara. Salin dan bagikan lewat WhatsApp atau media sosial, atau gunakan tombol bagikan di dashboard.'],
          ['Bisakah mengubah informasi acara setelah diterbitkan?', 'Bisa. Ubah nama, jadwal, lokasi, template, atau tutup RSVP kapan saja dari dashboard, halaman publik langsung mengikuti perubahan terbaru, tanpa perlu menghubungi tamu satu per satu.'],
          ['Apa beda paket Gratis dan Premium?', 'Gratis mencakup 1 acara aktif dengan template dasar dan pengelolaan RSVP. Premium membuka template premium, URL kustom, QR check-in, export Excel, dan penghapusan branding Acara.in.'],
        ].map(([q, a]) => `<details class="faq-item"><summary>${q} ${icon('plus', 16)}</summary><p>${a}</p></details>`).join('')}
      </div>
    </div></section>
  </main>
  ${publicFooter()}`;
  return {
    html,
    mount() {
      $$('[data-tpl-tab]').forEach((tab) => tab.addEventListener('click', () => {
        $$('[data-tpl-tab]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
        const id = tab.dataset.tplTab;
        const ev = { ...SAMPLE_EVENT, template_id: id };
        $('#hero-preview').innerHTML = previewForTemplate(id, ev) + coverImg(ev, 'cover');
      }));
    },
  };
}

function pricingCards() {
  const check = (t) => `<li>${icon('check', 16)}<span>${t}</span></li>`;
  return `
  <div class="card price-card">
    <h3>Gratis</h3><p style="color:var(--secondary);font-size:13px">Untuk acara pertamamu</p>
    <p class="price">Rp0 <small>/ selamanya</small></p>
    <ul class="price-list">
      ${check('Maksimal 1 acara aktif')}${check('Template Elegant & Minimalist')}${check('Halaman acara publik')}
      ${check('RSVP & daftar tamu dasar')}${check('Analytics dasar')}
      ${check('Branding Acara.in tampil di halaman publik')}
    </ul>
    <a class="btn btn-secondary btn-block" href="${me ? '/dashboard/events/create' : '/register'}">Mulai Gratis</a>
  </div>
  <div class="card price-card featured">
    <h3>Premium</h3><p style="color:var(--secondary);font-size:13px">Per acara, bayar sekali, aktif permanen</p>
    <p class="price">Rp39.000 <small>/ acara</small></p>
    <ul class="price-list">
      ${check('Semua template, termasuk Modern')}${check('Tanpa iklan & tanpa branding Acara.in')}
      ${check('Export daftar tamu (CSV/Excel)')}${check('Check-in tamu premium')}
      ${check('Analytics lanjutan: tren pendaftaran')}${check('Bebas batas 1 acara aktif untuk acara ini')}
    </ul>
    <a class="btn btn-primary btn-block" href="${me ? '/dashboard/events/create' : '/register'}">Buat Acara, Lalu Upgrade</a>
    <p style="color:var(--secondary);font-size:12px;margin-top:12px;text-align:center">Pembayaran per acara dari halaman detail acara (QRIS, VA, e-wallet via Midtrans).</p>
  </div>
  <div class="card price-card">
    <h3>VIP</h3><p style="color:var(--secondary);font-size:13px">Di atas Premium, desain eksklusif, per acara</p>
    <p class="price">Rp99.000 <small>/ acara</small></p>
    <ul class="price-list">
      ${check('Semua fitur Premium')}${check('Semua template termasuk desain VIP eksklusif')}
      ${check('Royal Gold, Neon Nights & Luxury Noir')}${check('Tanpa iklan & branding Acara.in')}
    </ul>
    <a class="btn btn-primary btn-block" href="${me ? '/dashboard/events/create' : '/register'}">Upgrade ke VIP</a>
    <p style="color:var(--secondary);font-size:12px;margin-top:12px;text-align:center">Upgrade VIP dilakukan per acara dari halaman detail acara.</p>
  </div>
  <div class="card price-card">
    <h3>Business</h3><p style="color:var(--secondary);font-size:13px">Untuk EO, WO, komunitas & organisasi</p>
    <p class="price">Rp149.000 <small>/ bulan</small></p>
    <ul class="price-list">
      ${check('Semua fitur Premium untuk semua acara')}${check('Banyak acara aktif sekaligus')}
      ${check('Kolaborasi tim (segera)')}${check('Custom branding (segera)')}${check('Prioritas dukungan')}
    </ul>
    <span class="btn btn-secondary btn-block" aria-disabled="true" style="opacity:.6;cursor:not-allowed">Segera Hadir</span>
  </div>`;
}
function viewPricing() {
  return {
    html: `${publicNav('pricing')}
    <main id="main"><div class="container" style="padding-top:56px;padding-bottom:16px">
      <p class="eyebrow">Harga</p>
      <h1 style="font-size:36px;margin-bottom:12px">Harga yang tumbuh bersama acaramu</h1>
      <p style="color:var(--secondary);max-width:560px;margin-bottom:36px">Mulai gratis untuk satu acara. Upgrade Premium per acara kapan saja dari halaman detail acara, fitur dasar gratis selamanya, tanpa perlu membayar untuk memakai Acara.in.</p>
      <div class="pricing-grid">${pricingCards()}</div>
      <p style="color:var(--secondary);font-size:12px;margin-top:20px">Premium berlaku permanen untuk acara yang dibeli (kecuali refund sesuai kebijakan). Paket Business (langganan bulanan) sedang disiapkan dan belum dijual.</p>
    </div></main>${publicFooter()}`,
    mount() {},
  };
}
function viewTemplates() {
  return {
    html: `${publicNav('templates')}
    <main id="main"><div class="container" style="padding-top:56px;padding-bottom:16px">
      <p class="eyebrow">Template</p>
      <h1 style="font-size:36px;margin-bottom:12px">Pilih karakter acaramu</h1>
      <p style="color:var(--secondary);max-width:600px;margin-bottom:36px">13 template dengan identitas visual yang berbeda, bukan satu layout yang diganti warnanya: 2 gratis, 8 untuk pengguna Premium, dan 3 desain teratas khusus VIP. Buka contoh untuk melihat halaman publik secara utuh.</p>
      <div class="tpl-grid">${TEMPLATES.map((t) => templateCard(t, { authed: !!me })).join('')}</div>
    </div></main>${publicFooter()}`,
    mount() {},
  };
}

/* ---------------- views: auth ---------------- */
function authView(mode) {
  const isLogin = mode === 'login';
  const next = nextParam();
  const html = `${publicNav()}
  <main id="main"><div class="auth-wrap">
    <div class="card auth-card">
      <h1>${isLogin ? 'Selamat datang kembali' : 'Buat akun Acara.in'}</h1>
      <p class="auth-sub">${isLogin ? 'Masuk untuk mengelola acara dan tamumu.' : 'Satu akun untuk membuat dan mengelola semua acaramu.'}</p>
      <div class="form-alert"></div>
      <form id="auth-form" novalidate>
        ${isLogin ? '' : `<div class="field"><label for="auth-name">Nama lengkap</label>
          <input type="text" id="auth-name" name="name" placeholder="cth. Nadia Putri" autocomplete="name" required></div>`}
        <div class="field"><label for="auth-email">Email</label>
          <input type="email" id="auth-email" name="email" placeholder="nama@email.com" autocomplete="email" required></div>
        <div class="field"><label for="auth-password">Password</label>
          <input type="password" id="auth-password" name="password" placeholder="${isLogin ? 'Password kamu' : 'Minimal 8 karakter'}"
            autocomplete="${isLogin ? 'current-password' : 'new-password'}" ${isLogin ? '' : 'minlength="8"'} required>
          ${isLogin ? '' : '<span class="hint">Minimal 8 karakter. Password disimpan dalam bentuk hash, tidak pernah plaintext.</span>'}</div>
        <button type="submit" class="btn btn-primary btn-block" id="auth-submit">${isLogin ? 'Masuk' : 'Daftar & Buat Acara'}</button>
      </form>
      <p class="auth-switch">${isLogin
        ? `Belum punya akun? <a href="/register?next=${encodeURIComponent(next)}">Daftar gratis</a>`
        : `Sudah punya akun? <a href="/login?next=${encodeURIComponent(next)}">Masuk</a>`}</p>
      ${isLogin ? `<div class="demo-box" id="demo-box"${DEMO_SEEDED ? '' : ' hidden'}><strong>Akun demo (hanya development):</strong><br>demo@acara.in · demo1234<br>Berisi 3 acara contoh yang sudah published.</div>` : ''}
    </div>
  </div></main>${publicFooter()}`;
  return {
    html,
    mount() {
      $('#auth-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setAlert(form.closest('.auth-card'), '');
        const data = Object.fromEntries(new FormData(form).entries());
        const btn = $('#auth-submit');
        btn.disabled = true; btn.textContent = 'Memproses…';
        try {
          const res = await api(isLogin ? '/api/auth/login' : '/api/auth/register', { method: 'POST', body: data });
          me = res.user; meLoaded = true;
          toast(isLogin ? `Selamat datang kembali, ${me.name.split(' ')[0]}!` : 'Akun berhasil dibuat. Selamat membuat acara!');
          navigate(next);
        } catch (err2) {
          setAlert(form.closest('.auth-card'), err2.message);
          btn.disabled = false; btn.textContent = isLogin ? 'Masuk' : 'Daftar & Buat Acara';
        }
      });
    },
  };
}

/* ---------------- views: dashboard ---------------- */
function metricCard(label, value, sub = '') {
  return `<div class="card metric-card"><div class="metric-label">${label}</div>
    <div class="metric-value">${value}</div>${sub ? `<div class="metric-sub">${sub}</div>` : ''}</div>`;
}
function eventRow(ev) {
  const pub = ev.status === 'published';
  return `<div class="event-row">
    <div class="e-main">
      <a class="e-name" href="/dashboard/events/${ev.id}">${esc(ev.name)}</a>
      <div class="e-meta">${esc(fmtShort(ev.event_date))} · ${esc(ev.event_type_label)} · ${esc(ev.template_id)}</div>
    </div>
    <div class="e-stats">
      <span><strong>${ev.counts.total_guests}</strong>Tamu</span>
      <span><strong>${ev.counts.confirmed}</strong>Hadir</span>
      <span><strong>${ev.counts.pending}</strong>Menunggu</span>
    </div>
    ${statusBadge(ev.status)}${ev.entitlements?.plan === 'vip' ? '<span class="badge badge-vip">VIP</span>' : (ev.entitlements?.plan === 'premium' ? '<span class="badge badge-info">Premium</span>' : '')}
    <div class="e-actions">
      <a class="icon-btn" href="/dashboard/events/${ev.id}/guests" aria-label="Kelola tamu ${esc(ev.name)}" title="Daftar tamu">${icon('users', 18)}</a>
      <a class="icon-btn" href="/dashboard/events/${ev.id}/analytics" aria-label="Analytics ${esc(ev.name)}" title="Analytics">${icon('chart', 18)}</a>
      <a class="icon-btn" href="${pub ? '/e/' + ev.slug : '/dashboard/events/' + ev.id + '/preview'}" aria-label="Preview ${esc(ev.name)}" title="Preview" ${pub ? 'target="_blank" rel="noopener"' : ''}>${icon('eye', 18)}</a>
      <a class="icon-btn" href="/dashboard/events/${ev.id}/edit" aria-label="Edit ${esc(ev.name)}" title="Edit">${icon('pencil', 18)}</a>
      <button type="button" class="icon-btn danger" data-action="delete-event" data-id="${ev.id}" data-name="${esc(ev.name)}" aria-label="Hapus ${esc(ev.name)}" title="Hapus">${icon('trash', 18)}</button>
    </div>
  </div>`;
}
function emptyEventsHTML() {
  return `<div class="card empty-state">
    <h2>Belum ada acara.</h2>
    <p>Mulai dengan membuat acara pertamamu dan bagikan undangan secara online.</p>
    <a class="btn btn-primary" href="/dashboard/events/create">${icon('plus', 16)} Buat Acara Pertama</a>
  </div>`;
}
async function viewOverview() {
  const { stats, recent } = await api('/api/dashboard');
  const content = `
    <div class="page-head">
      <div><h1>Selamat datang kembali${me?.name ? ', ' + esc(me.name.split(' ')[0]) : ''}.</h1>
      <p class="sub">Kelola acara dan pantau aktivitas undanganmu.</p></div>
      <a class="btn btn-primary" href="/dashboard/events/create">${icon('plus', 16)} Buat Acara</a>
    </div>
    <div class="metrics-grid">
      ${metricCard('Total Acara', stats.total_events)}
      ${metricCard('Acara Published', stats.published_events, `${stats.total_events - stats.published_events} draft`)}
      ${metricCard('Total Tamu', stats.total_guests)}
      ${metricCard('Tamu Terkonfirmasi Hadir', stats.confirmed_guests)}
    </div>
    <h2 class="section-title">Acara Terbaru</h2>
    ${recent.length ? `<div class="card panel">${recent.map(eventRow).join('')}</div>
      <p style="margin-top:16px"><a href="/dashboard/events">Lihat semua acara ${icon('arrowRight', 15)}</a></p>` : emptyEventsHTML()}`;
  return { html: dashShell('overview', content), mount() {} };
}
async function viewEvents() {
  const { events } = await api('/api/events');
  const content = `
    <div class="page-head">
      <div><h1>Acara Saya</h1><p class="sub">${events.length} acara · kelola tamu, preview, dan analytics dari sini.</p></div>
      <a class="btn btn-primary" href="/dashboard/events/create">${icon('plus', 16)} Buat Acara</a>
    </div>
    ${events.length ? `<div class="card panel">${events.map(eventRow).join('')}</div>` : emptyEventsHTML()}`;
  return { html: dashShell('events', content), mount() {} };
}

/* ---------------- wizard (create/edit) ---------------- */
const WIZ_STEPS = ['Informasi', 'Lokasi', 'Desain', 'Publikasi'];
function wizDefaults() {
  const tpl = new URLSearchParams(location.search).get('template');
  const d = new Date(Date.now() + 30 * 864e5);
  return {
    name: '', event_type: 'wedding', description: '', event_date: d.toISOString().slice(0, 10),
    start_time: '10:00', end_time: '12:00', organizer_name: '', contact_info: '', dress_code: '',
    max_guests: 2, cover_image: '', venue_name: '', address: '', maps_url: '',
    template_id: TEMPLATES.some((t) => t.id === tpl) ? tpl : 'elegant',
    slug: '', rsvp_open: true, status: 'draft',
  };
}
async function viewWizard(editId = null) {
  let initial = wizDefaults();
  let title = 'Buat Acara Baru';
  let eventEntitlements = null;
  if (editId) {
    const { event } = await api(`/api/events/${editId}`);
    initial = { ...initial, ...event, rsvp_open: !!event.rsvp_open };
    eventEntitlements = event.entitlements || null;
    title = 'Edit Acara';
  }
  if (!eventEntitlements) {
    try { eventEntitlements = (await api('/api/me/entitlements')).entitlements; } catch { eventEntitlements = null; }
  }
  const canPremiumTemplates = !!eventEntitlements?.canUsePremiumTemplates;
  const canVipTemplates = !!eventEntitlements?.canUseVipTemplates;
  let step = 0;
  let wiz = { ...initial };
  let slugDirty = !!editId;

  const collect = () => {
    const grab = (id, key, isNum) => {
      const el = document.getElementById(id);
      if (el) wiz[key] = isNum ? Number(el.value) : el.value;
    };
    grab('f_name', 'name'); grab('f_type', 'event_type'); grab('f_description', 'description');
    grab('f_date', 'event_date'); grab('f_start', 'start_time'); grab('f_end', 'end_time');
    grab('f_organizer', 'organizer_name'); grab('f_contact', 'contact_info');
    grab('f_dress', 'dress_code'); grab('f_max', 'max_guests', true); grab('f_cover', 'cover_image');
    grab('f_venue', 'venue_name'); grab('f_address', 'address'); grab('f_maps', 'maps_url');
    grab('f_slug', 'slug');
    const tpl = document.querySelector('input[name="template_id"]:checked');
    if (tpl) wiz.template_id = tpl.value;
    const rsvp = document.getElementById('f_rsvp_open');
    if (rsvp) wiz.rsvp_open = rsvp.checked;
    if (!slugDirty && wiz.name) wiz.slug = slugify(wiz.name);
    return wiz;
  };
  const asEvent = () => ({
    ...wiz, template_id: wiz.template_id,
    event_type_label: ({ wedding: 'Pernikahan', birthday: 'Ulang Tahun', graduation: 'Wisuda', seminar: 'Seminar', workshop: 'Workshop', gathering: 'Gathering', other: 'Lainnya' })[wiz.event_type] || wiz.event_type,
  });

  function stepHTML() {
    if (step === 0) return `
      <h2>Informasi acara</h2><p class="panel-sub">Dasar-dasar acara yang akan dilihat tamu di halaman publik.</p>
      <div class="form-alert"></div>
      <div class="field"><label for="f_name">Nama acara <span aria-hidden="true">*</span></label>
        <input type="text" id="f_name" value="${esc(wiz.name)}" placeholder="cth. Pernikahan Dian & Raka"></div>
      <div class="form-grid-2">
        <div class="field"><label for="f_type">Tipe acara</label>
          <select id="f_type">${[['wedding', 'Pernikahan'], ['birthday', 'Ulang Tahun'], ['graduation', 'Wisuda'], ['seminar', 'Seminar'], ['workshop', 'Workshop'], ['gathering', 'Gathering'], ['other', 'Lainnya']]
            .map(([v, l]) => `<option value="${v}" ${wiz.event_type === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="f_max">Maks. pendamping per RSVP</label>
          <input type="number" id="f_max" min="0" max="20" step="1" value="${wiz.max_guests}">
          <span class="hint">Tamu hanya bisa memilih jumlah ini saat RSVP Hadir.</span></div>
      </div>
      <div class="field"><label for="f_description">Deskripsi acara</label>
        <textarea id="f_description" rows="4" placeholder="Ceritakan sedikit tentang acaramu…">${esc(wiz.description)}</textarea></div>
      <div class="form-grid-2">
        <div class="field"><label for="f_date">Tanggal acara <span aria-hidden="true">*</span></label>
          <input type="date" id="f_date" value="${esc(wiz.event_date)}"></div>
        <div class="form-grid-2" style="gap:0 12px">
          <div class="field"><label for="f_start">Mulai</label><input type="time" id="f_start" value="${esc(wiz.start_time)}"></div>
          <div class="field"><label for="f_end">Selesai</label><input type="time" id="f_end" value="${esc(wiz.end_time)}"></div>
        </div>
      </div>
      <div class="form-grid-2">
        <div class="field"><label for="f_organizer">Nama penyelenggara</label>
          <input type="text" id="f_organizer" value="${esc(wiz.organizer_name)}" placeholder="cth. Keluarga Dian & Raka"></div>
        <div class="field"><label for="f_contact">Kontak penyelenggara</label>
          <input type="tel" id="f_contact" value="${esc(wiz.contact_info)}" placeholder="cth. 0812-3456-7890">
          <span class="hint">Ditampilkan di halaman publik agar tamu bisa menghubungi.</span></div>
      </div>
      <div class="form-grid-2">
        <div class="field"><label for="f_dress">Dress code <span class="hint">(opsional)</span></label>
          <input type="text" id="f_dress" value="${esc(wiz.dress_code)}" placeholder="cth. Semi-formal"></div>
        <div class="field"><label for="f_cover">URL foto cover</label>
          <input type="url" id="f_cover" value="${esc(wiz.cover_image)}" placeholder="https://…">
          <span class="hint">Kosongkan untuk memakai tampilan tipografi template.</span></div>
      </div>`;
    if (step === 1) return `
      <h2>Lokasi acara</h2><p class="panel-sub">Tamu akan memakai informasi ini untuk datang ke lokasi.</p>
      <div class="form-alert"></div>
      <div class="field"><label for="f_venue">Nama venue <span aria-hidden="true">*</span></label>
        <input type="text" id="f_venue" value="${esc(wiz.venue_name)}" placeholder="cth. The Glasshouse"></div>
      <div class="field"><label for="f_address">Alamat lengkap <span aria-hidden="true">*</span></label>
        <input type="text" id="f_address" value="${esc(wiz.address)}" placeholder="cth. Jl. TB Simatupang No. 10, Jakarta Selatan"></div>
      <div class="field"><label for="f_maps">URL Google Maps</label>
        <input type="url" id="f_maps" value="${esc(wiz.maps_url)}" placeholder="https://maps.google.com/…">
        <span class="hint">Buka lokasi venue di Google Maps, salin tautannya ke sini.</span></div>`;
    if (step === 2) return `
      <h2>Desain</h2><p class="panel-sub">Pilih template, masing-masing punya karakter layout berbeda, bukan sekadar ganti warna.</p>
      <div class="form-alert"></div>
      <div class="tpl-pick" role="radiogroup" aria-label="Pilih template">
        ${TEMPLATES.map((t) => {
          const isVipTpl = VIP_TEMPLATE_IDS_CLIENT.includes(t.id);
          const locked = isVipTpl ? !canVipTemplates
            : (PREMIUM_TEMPLATE_IDS_CLIENT.includes(t.id) && !canPremiumTemplates);
          return `<label class="${locked ? 'locked-template' : ''}">
            <input type="radio" name="template_id" value="${t.id}" ${wiz.template_id === t.id ? 'checked' : ''} ${locked ? 'disabled' : ''}>
            <span class="pick-card"><span style="display:block">${previewForTemplate(t.id, asEvent())}</span>
            <span class="pick-name">${esc(t.name)} ${locked ? `<span class="badge ${isVipTpl ? 'badge-vip' : 'badge-warning'}">${isVipTpl ? 'VIP' : 'Premium'}</span>` : (wiz.template_id === t.id ? icon('check', 15) : '')}</span></span>
          </label>`;
        }).join('')}
      </div>
      <p style="color:var(--secondary);font-size:13px">Template menentukan tipografi, palet, dan susunan halaman publik. Kamu bisa menggantinya kapan saja dari halaman edit.${canPremiumTemplates ? '' : ' Template Premium dikunci, buat acara dengan template dasar, lalu upgrade dari halaman detail acara.'}${canVipTemplates ? '' : ' Desain VIP (Royal Gold, Neon Nights, Luxury Noir) khusus paket VIP.'}</p>`;
    /* step 3, publish */
    collect();
    const rows = [
      ['Nama acara', wiz.name || '-'], ['Tipe', asEvent().event_type_label],
      ['Tanggal', wiz.event_date ? fmtDate(wiz.event_date) : '-'],
      ['Lokasi', [wiz.venue_name, wiz.address].filter(Boolean).join(', ') || '-'],
      ['Template', wiz.template_id], ['Status RSVP', wiz.rsvp_open ? 'Terbuka' : 'Ditutup'],
    ];
    return `
      <h2>Publikasi</h2><p class="panel-sub">Periksa ringkasan, atur URL publik, lalu simpan sebagai draft atau publikasikan.</p>
      <div class="form-alert"></div>
      <dl class="summary-list" style="margin-bottom:20px">${rows.map(([k, v]) =>
        `<div class="srow"><dt>${k}</dt><dd>${esc(String(v))}</dd></div>`).join('')}</dl>
      <div class="field"><label for="f_slug">URL halaman publik</label>
        <div class="slug-row"><span class="prefix">/e/</span>
          <input type="text" id="f_slug" value="${esc(wiz.slug)}" placeholder="nama-acara"></div>
        <span class="hint">Huruf kecil, angka, dan tanda hubung. Otomatis dibuat dari nama acara.</span></div>
      <div class="field check-field"><input type="checkbox" id="f_rsvp_open" ${wiz.rsvp_open ? 'checked' : ''}>
        <label for="f_rsvp_open">Buka RSVP untuk tamu</label></div>
      <p style="color:var(--secondary);font-size:13px">Draft tidak dapat diakses publik. Acara yang dipublikasikan bisa dibuka tanpa login di URL di atas.</p>`;
  }
  function stepsBarHTML() {
    return `<div class="wizard-steps" aria-label="Langkah pembuatan acara">${WIZ_STEPS.map((l, i) =>
      `<span class="wstep ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}" ${i === step ? 'aria-current="step"' : ''}>
        <span class="n">${i < step ? icon('check', 13) : '0' + (i + 1)}</span>${l}</span>`).join('')}</div>`;
  }
  function navHTML() {
    const back = step === 0
      ? `<a class="btn btn-ghost" href="${editId ? '/dashboard/events/' + editId : '/dashboard/events'}">Batal</a>`
      : `<button type="button" class="btn btn-secondary" id="wiz-back">Kembali</button>`;
    const right = step < 3
      ? `<button type="button" class="btn btn-secondary" id="wiz-full-preview">${icon('eye', 16)} Preview</button>
         <button type="button" class="btn btn-primary" id="wiz-next">Lanjut ${icon('arrowRight', 16)}</button>`
      : `<button type="button" class="btn btn-secondary" id="wiz-full-preview">${icon('eye', 16)} Preview halaman publik</button>
         <button type="button" class="btn btn-secondary" id="wiz-draft">Simpan Draft</button>
         <button type="button" class="btn btn-primary" id="wiz-publish">${icon('check', 16)} Publikasikan</button>`;
    return `<div style="display:flex;gap:10px;flex-wrap:wrap">${back}</div><div style="display:flex;gap:10px;flex-wrap:wrap">${right}</div>`;
  }
  function renderStep() {
    collect();
    $('#wiz-steps').innerHTML = stepsBarHTML();
    $('#wiz-form').innerHTML = stepHTML();
    $('#wiz-nav').innerHTML = navHTML();
    updatePreview();
    bindStep();
  }
  function updatePreview() {
    collect();
    const box = $('#wiz-preview');
    if (box) box.innerHTML = previewForTemplate(wiz.template_id, asEvent());
    const meta = $('#wiz-preview-meta');
    if (meta) meta.textContent = `${TEMPLATES.find((t) => t.id === wiz.template_id)?.name || ''} · ${wiz.event_date ? fmtShort(wiz.event_date) : 'Belum ada tanggal'}`;
  }
  function validateStep() {
    collect();
    if (step === 0) {
      if (wiz.name.trim().length < 3) return 'Nama acara minimal 3 karakter.';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(wiz.event_date)) return 'Tanggal acara wajib diisi.';
    }
    if (step === 1) {
      if (!wiz.venue_name.trim()) return 'Nama venue wajib diisi.';
      if (!wiz.address.trim()) return 'Alamat lengkap wajib diisi.';
    }
    if (step === 3 && wiz.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(wiz.slug)) {
      return 'Slug hanya boleh huruf kecil, angka, dan tanda hubung.';
    }
    return '';
  }
  function bindStep() {
    const formBox = $('#wiz-form');
    formBox.addEventListener('input', (e) => {
      if (e.target.id === 'f_slug') slugDirty = true;
      if (e.target.id === 'f_name' && !slugDirty) {
        const s = $('#f_slug'); if (s) s.value = slugify(e.target.value);
      }
      updatePreview();
    });
    formBox.addEventListener('change', updatePreview);
    $('#wiz-next')?.addEventListener('click', () => {
      const msg = validateStep();
      if (msg) return setAlert(formBox, msg);
      step++; renderStep();
    });
    $('#wiz-back')?.addEventListener('click', () => { collect(); step--; renderStep(); });
    const openFull = () => {
      collect();
      const msg = validateStep();
      if (msg) return setAlert(formBox, msg);
      const modal = openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <h2 style="margin:0;font-size:17px">Preview halaman publik</h2>
        <button type="button" class="icon-btn" id="preview-close" aria-label="Tutup preview">${icon('x', 20)}</button></div>
        <div style="border:1px solid var(--border);border-radius:12px;overflow:hidden;max-height:62vh;overflow-y:auto">${publicEventHTML(asEvent(), { interactive: false })}</div>`);
      modal.style.maxWidth = '760px';
      $('#preview-close', modal).addEventListener('click', closeModal);
      startCountdown(modal);
    };
    $('#wiz-full-preview')?.addEventListener('click', openFull);
    const submit = async (status) => {
      const msg = validateStep();
      if (msg) return setAlert(formBox, msg);
      collect();
      const payload = { ...wiz, status, max_guests: Number(wiz.max_guests) };
      try {
        const res = editId
          ? await api(`/api/events/${editId}`, { method: 'PATCH', body: payload })
          : await api('/api/events', { method: 'POST', body: payload });
        toast(status === 'published' ? 'Acara berhasil dipublikasikan!' : 'Draft berhasil disimpan.');
        navigate(`/dashboard/events/${res.event.id}`);
      } catch (err2) { setAlert(formBox, err2.message); }
    };
    $('#wiz-draft')?.addEventListener('click', () => submit('draft'));
    $('#wiz-publish')?.addEventListener('click', () => submit('published'));
  }

  const content = `
    <div class="page-head"><div><h1>${title}</h1>
      <p class="sub">${editId ? 'Perubahan langsung tercermin di halaman publik setelah disimpan.' : 'Empat langkah singkat, tanpa perlu keahlian desain.'}</p></div>
      ${editId ? `<a class="btn btn-secondary" href="/dashboard/events/${editId}">Kembali ke detail</a>` : ''}</div>
    <div id="wiz-steps">${stepsBarHTML()}</div>
    <div class="wizard-grid">
      <div class="card wizard-panel"><div id="wiz-form"></div>
        <div class="wizard-nav" id="wiz-nav"></div></div>
      <div class="preview-panel">
        <div class="pp-head"><span>Live Preview</span><span id="wiz-preview-meta" style="text-transform:none;letter-spacing:0;font-weight:400"></span></div>
        <div class="card tpl-preview"><div id="wiz-preview"></div></div>
        <p style="color:var(--secondary);font-size:12px;margin-top:10px">Gunakan tombol Preview untuk melihat halaman publik utuh persis seperti tamu.</p>
      </div>
    </div>`;
  return {
    html: dashShell('events', content),
    mount() { renderStep(); },
  };
}

/* ---------------- event detail ---------------- */
async function viewEventDetail(id) {
  const { event: ev } = await api(`/api/events/${id}`);
  const pub = ev.status === 'published';
  const plan = ev.entitlements?.plan || 'free';
  const premium = plan !== 'free';
  const vip = plan === 'vip';
  const paymentReturn = new URLSearchParams(location.search).get('payment') !== null;
  const publicUrl = `${location.origin}/e/${ev.slug}`;
  const content = `
    <div class="page-head">
      <div><h1>${esc(ev.name)}</h1>
        <p class="sub">${esc(fmtDate(ev.event_date))} · ${esc(fmtTimeRange(ev))} · ${esc(ev.event_type_label)}</p></div>
      <div class="kv-actions">
        ${statusBadge(ev.status)}${ev.entitlements?.plan === 'vip' ? '<span class="badge badge-vip">VIP</span>' : (ev.entitlements?.plan === 'premium' ? '<span class="badge badge-info">Premium</span>' : '')}
        ${ev.rsvp_open ? '<span class="badge badge-info">RSVP dibuka</span>' : '<span class="badge">RSVP ditutup</span>'}
      </div>
    </div>
    <div class="metrics-grid">
      ${metricCard('Total Tamu', ev.counts.total_guests)}
      ${metricCard('Hadir', ev.counts.confirmed)}
      ${metricCard('Tidak Hadir', ev.counts.declined)}
      ${metricCard('Menunggu Respons', ev.counts.pending, `${ev.counts.maybe} mungkin`)}
    </div>
    ${paymentReturn && !premium ? '<div class="alert alert-info" id="payment-polling" role="status">Memeriksa status pembayaran di server, status hanya dipercaya dari konfirmasi penyedia pembayaran, bukan dari halaman ini.</div>' : ''}
    <div class="card wizard-panel" id="upgrade-section" style="margin-bottom:24px">
      ${vip ? `<h2 style="margin-bottom:8px">VIP aktif</h2>
        <p style="color:var(--secondary);margin-bottom:16px">Paket VIP acara ini sudah aktif permanen: semua template terbuka termasuk desain VIP eksklusif (Royal Gold, Neon Nights, Luxury Noir), tanpa iklan &amp; branding, export tamu, check-in premium, dan analytics lanjutan.</p>
        <span class="badge badge-vip">VIP aktif</span>`
      : premium ? `<h2 style="margin-bottom:8px">Premium aktif</h2>
        <p style="color:var(--secondary);margin-bottom:16px">Acara ini sudah Premium permanen: tanpa iklan &amp; branding, template Premium terbuka, export tamu, check-in premium, dan analytics lanjutan aktif.</p>
        <span class="badge badge-success">Premium aktif</span>
        <div class="form-alert" style="margin-top:16px"></div>
        <button type="button" class="btn btn-secondary" id="vip-upgrade-btn" style="margin-top:16px">${icon('check', 16)} Upgrade ke VIP, ${fmtIDR(99000)}</button>
        <p style="color:var(--secondary);font-size:12px;margin-top:12px">VIP membuka desain eksklusif Royal Gold, Neon Nights &amp; Luxury Noir untuk acara ini.</p>`
      : `<h2 style="margin-bottom:8px">Upgrade ke Premium, ${fmtIDR(39000)}</h2>
        <p style="color:var(--secondary);margin-bottom:16px">Sekali bayar per acara, aktif permanen setelah pembayaran terkonfirmasi server.</p>
        <ul class="price-list" style="margin:0 0 20px">
          <li>${icon('check', 16)}<span>Tanpa iklan &amp; branding Acara.in di halaman publik</span></li>
          <li>${icon('check', 16)}<span>Template Premium: Modern, Botanical, Scandi, Sunset, Ocean, Retro Pop, Sakura, Vintage Film</span></li>
          <li>${icon('check', 16)}<span>Export daftar tamu (CSV/Excel)</span></li>
          <li>${icon('check', 16)}<span>Check-in tamu &amp; analytics tren pendaftaran</span></li>
        </ul>
        <div class="form-alert"></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" id="upgrade-btn">${icon('check', 16)} Upgrade Premium, ${fmtIDR(39000)}</button>
          <button type="button" class="btn btn-secondary" id="vip-upgrade-btn">${icon('check', 16)} VIP, ${fmtIDR(99000)}</button>
        </div>
        <p style="color:var(--secondary);font-size:12px;margin-top:12px">VIP juga membuka desain eksklusif Royal Gold, Neon Nights &amp; Luxury Noir. Pembayaran aman via Midtrans (QRIS, virtual account, e-wallet). Nomor kartu tidak pernah menyentuh server kami.</p>`}
    </div>
    <div class="wizard-grid">
      <div>
        <div class="card wizard-panel" style="margin-bottom:24px">
          <h2 style="margin-bottom:16px">Tautan publik</h2>
          ${pub ? `<div class="share-link-box">${icon('external', 15)}<code>${esc(publicUrl)}</code>
              <button type="button" class="btn btn-primary btn-sm" data-action="copy-link" data-url="${esc(publicUrl)}">${icon('copy', 15)} Salin</button></div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
              <a class="btn btn-secondary" href="https://wa.me/?text=${encodeURIComponent('Undangan: ' + ev.name + ', ' + publicUrl)}" target="_blank" rel="noopener">${icon('share', 16)} Bagikan via WhatsApp</a>
              <a class="btn btn-secondary" href="/e/${ev.slug}" target="_blank" rel="noopener">${icon('eye', 16)} Buka halaman publik</a>
            </div>`
          : `<div class="alert alert-info">Acara ini masih draft dan belum bisa diakses publik. Publikasikan untuk mendapat tautan undangan.</div>
             <a class="btn btn-secondary" href="/dashboard/events/${ev.id}/preview">${icon('eye', 16)} Preview draft</a>`}
        </div>
        <div class="card wizard-panel">
          <h2 style="margin-bottom:8px">Kelola acara</h2>
          <div class="summary-list">
            <div class="srow"><dt>Template</dt><dd>${esc(ev.template_id)}</dd></div>
            <div class="srow"><dt>Venue</dt><dd>${esc([ev.venue_name, ev.address].filter(Boolean).join(', ') || '-')}</dd></div>
            <div class="srow"><dt>Penyelenggara</dt><dd>${esc(ev.organizer_name || '-')}</dd></div>
            <div class="srow"><dt>Kontak</dt><dd>${esc(ev.contact_info || '-')}</dd></div>
            <div class="srow"><dt>Maks. pendamping / RSVP</dt><dd>${ev.max_guests} orang</dd></div>
            <div class="srow"><dt>Perkiraan hadir</dt><dd>${ev.counts.expected_attendees} orang</dd></div>
          </div>
          <div class="kv-actions" style="margin-top:20px">
            <a class="btn btn-primary" href="/dashboard/events/${ev.id}/guests">${icon('users', 16)} Daftar Tamu</a>
            <a class="btn btn-secondary" href="/dashboard/events/${ev.id}/analytics">${icon('chart', 16)} Analytics</a>
            <a class="btn btn-secondary" href="/dashboard/events/${ev.id}/edit">${icon('pencil', 16)} Edit Acara</a>
          </div>
          <div class="kv-actions" style="margin-top:12px">
            <button type="button" class="btn btn-secondary btn-sm" data-action="toggle-publish" data-id="${ev.id}">
              ${pub ? 'Jadikan Draft (unpublish)' : 'Publikasikan acara'}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="toggle-rsvp" data-id="${ev.id}">
              ${ev.rsvp_open ? 'Tutup RSVP' : 'Buka RSVP'}</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete-event" data-id="${ev.id}" data-name="${esc(ev.name)}">${icon('trash', 15)} Hapus Acara</button>
          </div>
        </div>
      </div>
      <div class="preview-panel">
        <div class="pp-head"><span>Pratinjau Template</span><span style="text-transform:none;letter-spacing:0;font-weight:400">${esc(ev.template_id)}</span></div>
        <div class="card tpl-preview">${previewForTemplate(ev.template_id, ev)}${coverImg(ev, 'cover')}</div>
        <p style="margin-top:12px"><a href="${pub ? '/e/' + ev.slug : '/dashboard/events/' + ev.id + '/preview'}" ${pub ? 'target="_blank" rel="noopener"' : ''}>Lihat halaman ${pub ? 'publik' : 'preview'} utuh ${icon('arrowRight', 14)}</a></p>
      </div>
    </div>`;
  return {
    html: dashShell('events', content),
    mount() {
      const bindUpgrade = (btn, tier) => {
        if (!btn) return;
        const original = btn.innerHTML;
        btn.addEventListener('click', async () => {
          setAlert($('#upgrade-section'), '');
          btn.disabled = true;
          btn.textContent = 'Membuat transaksi…';
          try {
            const res = await api(`/api/events/${id}/orders/${tier}`, { method: 'POST', body: {} });
            if (!res.payment_url) throw new Error('URL pembayaran tidak tersedia dari penyedia pembayaran.');
            location.href = res.payment_url;
          } catch (err2) {
            setAlert($('#upgrade-section'), err2.message);
            btn.disabled = false;
            btn.innerHTML = original;
          }
        });
      };
      bindUpgrade($('#upgrade-btn'), 'premium');
      bindUpgrade($('#vip-upgrade-btn'), 'vip');
      /* Back from the payment page: poll SERVER status only (PAYMENT.md §5.4). */
      if (paymentReturn && !premium) {
        let tries = 0;
        const poll = setInterval(async () => {
          if (!document.querySelector('#payment-polling')) { clearInterval(poll); return; }
          tries += 1;
          try {
            const st = await api(`/api/events/${id}/payment-status`);
            if (st.entitlements?.plan && st.entitlements.plan !== 'free') {
              clearInterval(poll);
              toast('Pembayaran terkonfirmasi. Paket ' + st.entitlements.plan + ' aktif!');
              render();
            } else if (st.order && ['failed', 'expired', 'refunded'].includes(st.order.status)) {
              clearInterval(poll);
              toast('Pembayaran berstatus ' + st.order.status + '. Premium belum aktif.', 'error');
              render();
            } else if (tries >= 12) {
              clearInterval(poll);
              const el = $('#payment-polling');
              if (el) el.textContent = 'Status belum terkonfirmasi. Muat ulang halaman ini beberapa saat lagi, status selalu dibaca dari server.';
            }
          } catch { if (tries >= 12) clearInterval(poll); }
        }, 2500);
      }
    },
  };
}

/* ---------------- guests ---------------- */
let currentGuests = [];
let currentGuestEventId = null;
let currentGuestPremium = false;
function openGuestModal(eventId, guest = null, onSaved) {
  const isEdit = !!guest;
  const g = guest || { name: '', whatsapp_number: '', attendance_status: 'invited', guest_count: 1, message: '', checkin_status: 'pending' };
  const modal = openModal(`
    <h2>${isEdit ? 'Ubah Tamu' : 'Tambah Tamu Manual'}</h2>
    <p class="modal-sub">${isEdit ? 'Data tamu yang diubah langsung tampil di daftar.' : 'Tamu manual masuk sebagai undangan yang belum merespons (Menunggu), kecuali kamu mengisi statusnya.'}</p>
    <div class="form-alert"></div>
    <form id="guest-form" novalidate>
      <div class="field"><label for="g_name">Nama tamu <span aria-hidden="true">*</span></label>
        <input type="text" id="g_name" value="${esc(g.name)}" placeholder="cth. Sinta Maharani"></div>
      <div class="field"><label for="g_wa">Nomor WhatsApp <span class="hint">(opsional, tidak ditampilkan publik)</span></label>
        <input type="tel" id="g_wa" value="${esc(g.whatsapp_number)}" placeholder="cth. 0812-3456-7890"></div>
      <div class="form-grid-2">
        <div class="field"><label for="g_status">Status kehadiran</label>
          <select id="g_status">${Object.entries(ATT_LABEL).map(([v, l]) =>
            `<option value="${v}" ${g.attendance_status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="g_count">Jumlah tamu</label>
          <input type="number" id="g_count" min="0" max="50" step="1" value="${g.guest_count}"></div>
      </div>
      <div class="field"><label for="g_checkin">Status check-in</label>
        <select id="g_checkin">
          <option value="pending" ${g.checkin_status !== 'checked_in' ? 'selected' : ''}>Belum check-in</option>
          <option value="checked_in" ${g.checkin_status === 'checked_in' ? 'selected' : ''} ${currentGuestPremium ? '' : 'disabled'}>Sudah check-in</option>
        </select><span class="hint">${currentGuestPremium ? 'Check-in hanya bisa untuk tamu berstatus Hadir.' : 'Check-in adalah fitur Premium, upgrade acara ini untuk mengaktifkannya.'}</span></div>
      <div class="field"><label for="g_msg">Pesan</label>
        <textarea id="g_msg" rows="2">${esc(g.message)}</textarea></div>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="guest-cancel">Batal</button>
        <button type="submit" class="btn btn-primary" id="guest-save">${isEdit ? 'Simpan Perubahan' : 'Tambah Tamu'}</button>
      </div>
    </form>`);
  $('#guest-cancel', modal).addEventListener('click', closeModal);
  $('#guest-form', modal).addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(modal, '');
    const payload = {
      name: $('#g_name', modal).value, whatsapp_number: $('#g_wa', modal).value,
      attendance_status: $('#g_status', modal).value, guest_count: Number($('#g_count', modal).value),
      checkin_status: $('#g_checkin', modal).value, message: $('#g_msg', modal).value,
    };
    const btn = $('#guest-save', modal);
    btn.disabled = true; btn.textContent = 'Menyimpan…';
    try {
      if (isEdit) await api(`/api/events/${eventId}/guests/${g.id}`, { method: 'PATCH', body: payload });
      else await api(`/api/events/${eventId}/guests`, { method: 'POST', body: payload });
      closeModal();
      toast(isEdit ? 'Data tamu berhasil diubah.' : 'Tamu berhasil ditambahkan.');
      if (onSaved) await onSaved();
    } catch (err2) {
      setAlert(modal, err2.message);
      btn.disabled = false; btn.textContent = isEdit ? 'Simpan Perubahan' : 'Tambah Tamu';
    }
  });
}
async function viewGuests(id) {
  const { event: ev } = await api(`/api/events/${id}`);
  currentGuestEventId = id;
  currentGuestPremium = !!ev.entitlements?.canUseQrCheckIn;
  const premium = currentGuestPremium;
  const content = `
    <div class="page-head">
      <div><h1>Daftar Tamu</h1><p class="sub">${esc(ev.name)} · ${esc(fmtShort(ev.event_date))}</p></div>
      <div class="kv-actions">
        <a class="btn btn-secondary" href="/dashboard/events/${id}">${icon('arrowRight', 15)} Detail acara</a>
        ${premium
          ? `<a class="btn btn-secondary" href="/api/events/${id}/guests/export.csv">${icon('share', 15)} Export CSV</a>`
          : `<a class="btn btn-secondary" href="/dashboard/events/${id}#upgrade-section" title="Export daftar tamu adalah fitur Premium">${icon('share', 15)} Export <span class="badge badge-warning">Premium</span></a>`}
        <button type="button" class="btn btn-primary" id="add-guest">${icon('plus', 16)} Tambah Tamu</button>
      </div>
    </div>
    <div class="metrics-grid" id="guest-metrics"></div>
    <div class="card" style="padding:20px 24px">
      <div class="toolbar">
        <div class="search-wrap">${icon('search', 17)}
          <input type="search" id="guest-search" placeholder="Cari nama tamu…" aria-label="Cari nama tamu"></div>
        <select id="guest-filter" aria-label="Filter status kehadiran">
          <option value="">Semua status</option>
          ${Object.entries(ATT_LABEL).map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}
        </select>
        <span id="guest-count-note" style="color:var(--secondary);font-size:12px"></span>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th scope="col">Nama</th><th scope="col">Kontak</th><th scope="col">RSVP</th>
          <th scope="col">Jml. Tamu</th><th scope="col">Check-in</th><th scope="col"><span class="sr-only">Aksi</span></th></tr></thead>
        <tbody id="guest-tbody"><tr class="empty-row"><td colspan="6">Memuat daftar tamu…</td></tr></tbody>
      </table></div>
    </div>`;
  return {
    html: dashShell('events', content),
    mount() {
      const load = async () => {
        const q = $('#guest-search').value.trim();
        const status = $('#guest-filter').value;
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (status) params.set('status', status);
        try {
          const { guests, analytics } = await api(`/api/events/${id}/guests?${params}`);
          currentGuests = guests;
          $('#guest-metrics').innerHTML = `
            ${metricCard('Total Tamu', analytics.total_invitations)}
            ${metricCard('Hadir', analytics.confirmed, `${analytics.expected_attendees} orang diperkirakan datang`)}
            ${metricCard('Tidak Hadir', analytics.declined)}
            ${metricCard('Menunggu / Mungkin', analytics.pending + analytics.maybe, `${analytics.actual_attendees} orang sudah check-in`)}`;
          $('#guest-count-note').textContent = `${guests.length} tamu ditampilkan`;
          $('#guest-tbody').innerHTML = guests.length ? guests.map((g) => `<tr>
            <td><span class="guest-name">${esc(g.name)}</span>${g.message ? `<div class="guest-sub">“${esc(g.message.slice(0, 60))}”</div>` : ''}</td>
            <td data-label="Kontak">${g.whatsapp_number ? esc(g.whatsapp_number) : '<span class="guest-sub">-</span>'}</td>
            <td data-label="RSVP">${attendanceBadge(g.attendance_status)}</td>
            <td data-label="Jml. Tamu">${g.guest_count}</td>
            <td data-label="Check-in">${g.checkin_status === 'checked_in'
              ? '<span class="badge badge-success">Sudah check-in</span>'
              : '<span class="badge">Belum</span>'}</td>
            <td data-label="Aksi"><div class="row-actions">
              ${g.attendance_status === 'attending' && g.checkin_status !== 'checked_in'
                ? (premium
                  ? `<button type="button" class="btn btn-secondary btn-sm" data-action="guest-checkin" data-id="${g.id}">${icon('qr', 15)} Check-in</button>`
                  : '<span class="badge" title="Check-in adalah fitur Premium">Check-in · Premium</span>')
                : ''}
              <button type="button" class="icon-btn" data-action="guest-edit" data-id="${g.id}" aria-label="Ubah ${esc(g.name)}" title="Ubah">${icon('pencil', 17)}</button>
              <button type="button" class="icon-btn danger" data-action="guest-delete" data-id="${g.id}" data-name="${esc(g.name)}" aria-label="Hapus ${esc(g.name)}" title="Hapus">${icon('trash', 17)}</button>
            </div></td></tr>`).join('')
            : `<tr class="empty-row"><td colspan="6">Tidak ada tamu yang cocok. Coba kata kunci atau filter lain.</td></tr>`;
        } catch (err2) {
          $('#guest-tbody').innerHTML = `<tr class="empty-row"><td colspan="6">${esc(err2.message)}</td></tr>`;
        }
      };
      let debounce;
      $('#guest-search').addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(load, 250); });
      $('#guest-filter').addEventListener('change', load);
      $('#add-guest').addEventListener('click', () => openGuestModal(id, null, load));
      window.__reloadGuests = load;
      load();
    },
  };
}

/* ---------------- analytics ---------------- */
async function viewAnalytics(id) {
  const { event: ev, analytics: a } = await api(`/api/events/${id}/analytics`);
  const total = a.total_invitations || 0;
  const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
  const dist = [
    ['Hadir', a.confirmed, 'var(--success)'],
    ['Mungkin', a.maybe, 'var(--warning)'],
    ['Tidak hadir', a.declined, 'var(--danger)'],
    ['Menunggu', a.pending, 'var(--info)'],
  ];
  let acc = 0;
  const segs = dist.map(([l, n, c]) => {
    if (!total || !n) return null;
    const from = acc; acc += (n / total) * 100;
    return `${c} ${from}% ${acc}%`;
  }).filter(Boolean);
  const donutBg = segs.length ? `conic-gradient(${segs.join(',')})` : 'var(--muted)';
  const trend = a.trend.slice(-7);
  const maxTrend = Math.max(1, ...trend.map((t) => t.count));
  const content = `
    <div class="page-head">
      <div><h1>Analytics</h1><p class="sub">${esc(ev.name)} · semua angka dihitung dari data RSVP aktual.</p></div>
      <a class="btn btn-secondary" href="/dashboard/events/${id}/guests">${icon('users', 16)} Lihat daftar tamu</a>
    </div>
    <div class="metrics-grid">
      ${metricCard('Total Undangan (data tamu)', a.total_invitations)}
      ${metricCard('Total RSVP Masuk', a.total_rsvp)}
      ${metricCard('Perkiraan Hadir', a.expected_attendees, 'orang, termasuk pendamping')}
      ${metricCard('Sudah Check-in', a.actual_attendees, 'orang terkonfirmasi datang')}
    </div>
    ${total === 0 ? `<div class="card empty-state"><h2>Belum ada data tamu.</h2>
      <p>Analytics akan terisi otomatis setelah tamu mengirim RSVP atau kamu menambah tamu manual.</p>
      <a class="btn btn-primary" href="/dashboard/events/${id}/guests">${icon('plus', 15)} Tambah Tamu</a></div>` : `
    <div class="analytics-grid">
      <div class="card chart-panel">
        <h3>Distribusi RSVP</h3><p class="chart-sub">Pembagian status dari ${total} data tamu · ${pct(a.total_rsvp)} sudah merespons</p>
        ${dist.map(([l, n, c]) => `<div class="dist-row"><span>${l}</span>
          <span class="dist-track"><span style="width:${pct(n)}%;background:${c}"></span></span>
          <span class="dist-num">${n}</span></div>`).join('')}
      </div>
      <div class="card chart-panel">
        <h3>Komposisi Kehadiran</h3><p class="chart-sub">Siapa saja dari total undanganmu</p>
        <div class="donut-wrap">
          <div class="donut" style="background:${donutBg}" role="img" aria-label="Donut chart komposisi: Hadir ${a.confirmed}, Mungkin ${a.maybe}, Tidak hadir ${a.declined}, Menunggu ${a.pending}">
            <div class="donut-hole"><strong>${total}</strong><span>tamu</span></div></div>
          <div class="legend">${dist.map(([l, n, c]) =>
            `<span class="li"><span class="sw" style="background:${c}"></span>${l}<strong>${n}</strong></span>`).join('')}</div>
        </div>
      </div>
      <div class="card chart-panel" style="grid-column:1/-1">
        <h3>Tren Pendaftaran Tamu</h3><p class="chart-sub">Tamu baru (RSVP + tamu manual) per hari, 7 titik terakhir</p>
        ${ev.entitlements?.canViewAdvancedAnalytics
          ? (trend.length ? `<div class="trend-bars">${trend.map((t) => `<div class="trend-col">
            <span class="trend-num">${t.count}</span>
            <span class="trend-bar" style="height:${Math.max(4, Math.round((t.count / maxTrend) * 92))}px"></span>
            <span class="trend-label">${esc(t.day.slice(5))}</span></div>`).join('')}</div>`
            : '<p style="color:var(--secondary)">Belum ada data tren.</p>')
          : `<div class="empty-state" style="padding:28px 12px">
              <h2 style="font-size:17px">Fitur Premium</h2>
              <p>Tren pendaftaran adalah analytics lanjutan. Server hanya mengirim data tren untuk acara Premium.</p>
              <a class="btn btn-primary btn-sm" href="/dashboard/events/${id}#upgrade-section">Upgrade Premium, ${fmtIDR(39000)}</a>
            </div>`}
      </div>
    </div>`}`;
  return { html: dashShell('events', content), mount() {} };
}

/* ---------------- settings ---------------- */
function viewSettings() {
  const content = `
    <div class="page-head"><div><h1>Pengaturan</h1>
      <p class="sub">Kelola profil dan keamanan akunmu.</p></div></div>
    <div class="settings-grid">
      <div class="card settings-card">
        <h2>Profil</h2><p class="sub">Nama ini tampil di header dashboard.</p>
        <div class="form-alert" id="profile-alert"></div>
        <form id="profile-form">
          <div class="field"><label for="s_name">Nama lengkap</label>
            <input type="text" id="s_name" value="${esc(me?.name || '')}" autocomplete="name"></div>
          <div class="field"><label for="s_email">Email</label>
            <input type="email" id="s_email" value="${esc(me?.email || '')}" disabled>
            <span class="hint">Email tidak dapat diubah.</span></div>
          <button type="submit" class="btn btn-primary" id="profile-save">Simpan Profil</button>
        </form>
      </div>
      <div>
        <div class="card settings-card" style="margin-bottom:24px">
          <h2>Ganti Password</h2><p class="sub">Password baru minimal 8 karakter. Sesi lain akan dikeluarkan.</p>
          <div class="form-alert" id="pw-alert"></div>
          <form id="pw-form">
            <div class="field"><label for="pw_current">Password saat ini</label>
              <input type="password" id="pw_current" autocomplete="current-password" required></div>
            <div class="field"><label for="pw_new">Password baru</label>
              <input type="password" id="pw_new" autocomplete="new-password" minlength="8" required></div>
            <button type="submit" class="btn btn-secondary" id="pw-save">Ganti Password</button>
          </form>
        </div>
        <div class="card settings-card danger-card">
          <h2>Hapus Akun</h2><p class="sub">Menghapus akun beserta semua acara, tamu, dan RSVP terkait. Tindakan ini tidak bisa dibatalkan.</p>
          <button type="button" class="btn btn-danger" id="delete-account">${icon('trash', 16)} Hapus Akun Saya</button>
        </div>
      </div>
    </div>
    <div class="card settings-card" style="margin-top:24px">
      <h2>Pembayaran Premium</h2><p class="sub">Status gateway pembayaran akunmu dan upgrade Premium atau VIP per acara. Pembayaran diproses Midtrans (QRIS, virtual account, e-wallet), dan status hanya berlaku setelah terkonfirmasi server.</p>
      <div id="pay-status"><p style="color:var(--secondary)">Memuat status pembayaran…</p></div>
      <div class="form-alert" id="pay-alert"></div>
      <div id="pay-events" style="margin-top:8px"></div>
    </div>
    <div class="card settings-card" style="margin-top:24px">
      <h2>Riwayat Transaksi</h2><p class="sub">Status pembayaran selalu dari konfirmasi server penyedia pembayaran (Midtrans), bukan dari halaman redirect.</p>
      <div id="tx-list"><p style="color:var(--secondary)">Memuat transaksi…</p></div>
    </div>`;
  return {
    html: dashShell('settings', content),
    mount() {
      (async () => {
        const statusBox = $('#pay-status');
        const eventsBox = $('#pay-events');
        if (!statusBox || !eventsBox) return;
        try {
          const [st, evRes] = await Promise.all([api('/api/payments/status'), api('/api/events')]);
          const g = st.gateway;
          const badgeCls = !g.active ? 'badge-danger' : (g.mode === 'midtrans-production' ? 'badge-success' : 'badge-warning');
          statusBox.innerHTML = `<div class="txn-row" style="border-bottom:0;padding-top:0">
            <span><strong>Gateway pembayaran</strong><span class="guest-sub" style="display:block">${esc(g.label)} · Premium ${fmtIDR(st.premiumPrice)}/acara · VIP ${fmtIDR(st.vipPrice)}/acara</span></span>
            <span class="badge ${badgeCls}">${g.active ? 'Aktif' : 'Belum aktif'}</span></div>`;
          const events = evRes.events || [];
          eventsBox.innerHTML = events.length ? events.map((ev) => {
            const plan = ev.entitlements?.plan || 'free';
            const planBadge = plan === 'vip' ? '<span class="badge badge-vip">VIP</span>' : (plan === 'premium' ? '<span class="badge badge-info">Premium</span>' : '<span class="badge">Gratis</span>');
            const actions = plan === 'vip'
              ? '<span class="guest-sub">VIP aktif</span>'
              : `${plan === 'free' ? `<button type="button" class="btn btn-primary btn-sm" data-pay-tier="premium" data-event-id="${ev.id}">Upgrade Premium</button>` : ''}
                 <button type="button" class="btn btn-secondary btn-sm" data-pay-tier="vip" data-event-id="${ev.id}">Upgrade VIP</button>`;
            return `<div class="txn-row"><span><strong>${esc(ev.name)}</strong><span class="guest-sub" style="display:block">${esc(fmtShort(ev.event_date))} · ${esc(ev.template_id)}</span></span>${planBadge}<span style="display:flex;gap:8px;flex-wrap:wrap">${actions}</span></div>`;
          }).join('') : '<p style="color:var(--secondary)">Belum ada acara. Buat acara dulu, lalu upgrade dari sini.</p>';
          eventsBox.querySelectorAll('[data-pay-tier]').forEach((btn) => {
            btn.addEventListener('click', async () => {
              const box = $('#pay-alert'); if (box) box.innerHTML = '';
              btn.disabled = true;
              try {
                const res = await api(`/api/events/${btn.dataset.eventId}/orders/${btn.dataset.payTier}`, { method: 'POST', body: {} });
                if (!res.payment_url) throw new Error('URL pembayaran tidak tersedia dari penyedia pembayaran.');
                location.href = res.payment_url;
              } catch (err2) {
                const alertBox = $('#pay-alert');
                if (alertBox) alertBox.innerHTML = `<div class="alert alert-error" role="alert">${esc(err2.message)}</div>`;
                btn.disabled = false;
              }
            });
          });
        } catch (err2) {
          statusBox.innerHTML = `<p style="color:var(--danger)">${esc(err2.message)}</p>`;
        }
      })();
      (async () => {
        const box = $('#tx-list');
        if (!box) return;
        try {
          const { orders } = await api('/api/orders');
          box.innerHTML = orders.length ? orders.map((o) => {
            const payUrl = o.payment?.payment_url || '';
            const canPay = o.status === 'pending' && /^(https:\/\/|\/)/.test(payUrl);
            return `<div class="txn-row">
              <span><strong>${esc(o.order_number)}</strong>
              <span class="guest-sub" style="display:block">${esc(o.event_name || '')} · ${esc(fmtShort(String(o.created_at).slice(0, 10)))}</span></span>
              <span>${fmtIDR(o.amount)}</span>
              ${o.amount >= 99000 ? '<span class="badge badge-vip">VIP</span>' : '<span class="badge badge-info">Premium</span>'}
              ${txnBadge(o.status)}
              ${canPay ? `<a class="btn btn-secondary btn-sm" href="${esc(payUrl)}">Lanjutkan bayar</a>` : ''}
            </div>`;
          }).join('') : '<p style="color:var(--secondary)">Belum ada transaksi. Upgrade acara ke Premium dari halaman detail acara.</p>';
        } catch (err2) {
          box.innerHTML = `<p style="color:var(--danger)">${esc(err2.message)}</p>`;
        }
      })();
      const alertIn = (id, msg, ok) => {
        const box = $(id); if (!box) return;
        box.innerHTML = msg ? `<div class="alert ${ok ? 'alert-success' : 'alert-error'}" role="alert">${esc(msg)}</div>` : '';
      };
      $('#profile-form').addEventListener('submit', async (e) => {
        e.preventDefault(); alertIn('#profile-alert', '');
        try {
          const res = await api('/api/auth/profile', { method: 'PATCH', body: { name: $('#s_name').value } });
          me = res.user;
          alertIn('#profile-alert', 'Profil berhasil diperbarui.', true);
          toast('Profil berhasil diperbarui.');
        } catch (err2) { alertIn('#profile-alert', err2.message); }
      });
      $('#pw-form').addEventListener('submit', async (e) => {
        e.preventDefault(); alertIn('#pw-alert', '');
        try {
          await api('/api/auth/change-password', {
            method: 'POST',
            body: { current_password: $('#pw_current').value, new_password: $('#pw_new').value },
          });
          e.currentTarget.reset();
          alertIn('#pw-alert', 'Password berhasil diganti.', true);
        } catch (err2) { alertIn('#pw-alert', err2.message); }
      });
      $('#delete-account').addEventListener('click', () => {
        const modal = openModal(`
          <h2>Hapus akun?</h2>
          <p class="modal-sub">Semua acara dan data tamu milikmu akan terhapus permanen. Masukkan password untuk konfirmasi.</p>
          <div class="form-alert"></div>
          <form id="del-acc-form">
            <div class="field"><label for="del_pw">Password</label>
              <input type="password" id="del_pw" autocomplete="current-password" required></div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" id="del-acc-cancel">Batal</button>
              <button type="submit" class="btn btn-danger">Hapus Akun Permanen</button>
            </div></form>`);
        $('#del-acc-cancel', modal).addEventListener('click', closeModal);
        $('#del-acc-form', modal).addEventListener('submit', async (e) => {
          e.preventDefault(); setAlert(modal, '');
          try {
            await api('/api/auth/me', { method: 'DELETE', body: { password: $('#del_pw', modal).value } });
            me = null; meLoaded = true; closeModal();
            toast('Akun berhasil dihapus.');
            navigate('/');
          } catch (err2) { setAlert(modal, err2.message); }
        });
      });
    },
  };
}

/* ---------------- mock payment checkout (development only) ----------------
   Simulates the Midtrans Snap hosted page locally: the "pay" button calls
   the server-side mock checkout, which runs the same signed webhook
   application path as a real settlement. In production the server forces
   the Midtrans provider and this page only offers the real payment URL. */
async function viewMockPay(orderNumber) {
  const fail = (msg) => ({
    html: `<main id="main"><div class="auth-wrap"><div class="card auth-card" style="text-align:center">
      <h1 style="font-size:22px;margin-bottom:10px">Pembayaran tidak ditemukan</h1>
      <p style="color:var(--secondary);margin-bottom:24px">${esc(msg)}</p>
      <a class="btn btn-primary" href="/dashboard">Ke Dashboard</a></div></div></main>`,
    mount() {},
  });
  let order;
  try {
    const { orders } = await api('/api/orders');
    order = orders.find((o) => o.order_number === orderNumber);
    if (!order) return fail('Order tidak ditemukan atau bukan milikmu.');
  } catch (err2) {
    return fail(err2.message);
  }
  const isMock = order.payment?.provider === 'mock';
  const payUrl = order.payment?.payment_url || '';
  const canResume = order.status === 'pending' && /^(https:\/\/|\/)/.test(payUrl);
  let action = '';
  if (order.status === 'paid') {
    action = `<p style="color:var(--success);font-weight:600;margin-bottom:20px">Pembayaran lunas, Premium untuk acara ini sudah aktif.</p>
      <a class="btn btn-primary btn-block" href="/dashboard/events/${order.event_id}">Kembali ke Detail Acara</a>`;
  } else if (order.status !== 'pending') {
    action = `<p style="color:var(--danger);margin-bottom:20px">Order berstatus ${esc(order.status)} dan tidak dapat dibayar.</p>
      <a class="btn btn-primary btn-block" href="/dashboard/events/${order.event_id}">Kembali ke Detail Acara</a>`;
  } else if (isMock) {
    action = `<div class="form-alert"></div>
      <button type="button" class="btn btn-primary btn-block" id="mock-pay-btn">Bayar Simulasi (Mock)</button>
      <p style="color:var(--secondary);font-size:12px;margin-top:14px">Mode pengembangan: tombol ini memicu webhook settlement simulasi di server, sama seperti Midtrans asli.</p>`;
  } else if (canResume) {
    action = `<a class="btn btn-primary btn-block" href="${esc(payUrl)}">Lanjutkan ke Pembayaran</a>`;
  }
  return {
    html: `<main id="main"><div class="auth-wrap"><div class="card auth-card">
      <p class="eyebrow" style="text-align:center">Checkout Pembayaran</p>
      <h1 style="text-align:center;font-size:22px;margin-bottom:8px">Premium Event, ${fmtIDR(order.amount)}</h1>
      <p style="text-align:center;color:var(--secondary);margin-bottom:4px">${esc(order.event_name || '')}</p>
      <p style="text-align:center;color:var(--secondary);margin-bottom:14px;font-size:12px">${esc(order.order_number)}</p>
      <span style="display:flex;justify-content:center">${txnBadge(order.status)}</span>
      <div style="margin-top:24px">${action}</div>
      <p style="text-align:center;margin-top:20px"><a href="/dashboard/events/${order.event_id}">Kembali tanpa membayar</a></p>
    </div></div></main>`,
    mount() {
      const btn = $('#mock-pay-btn');
      if (!btn) return;
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = 'Memproses simulasi…';
        const card = btn.closest('.auth-card');
        setAlert(card, '');
        try {
          const res = await api('/api/payments/mock/checkout', { method: 'POST', body: { order_number: orderNumber } });
          navigate(`/dashboard/events/${res.event_id}?payment=return`);
        } catch (err2) {
          setAlert(card, err2.message);
          btn.disabled = false;
          btn.textContent = 'Bayar Simulasi (Mock)';
        }
      });
    },
  };
}

/* ---------------- public / preview / not found ---------------- */
function notFoundHTML(title, msg) {
  return `<main id="main" class="notfound">
    <h1>${esc(title)}</h1><p>${esc(msg)}</p>
    <a class="btn btn-primary" href="/">Kembali ke Beranda</a></main>`;
}
async function viewPublic(slug) {
  try {
    const { event: ev } = await api(`/api/public/events/${slug}`);
    document.title = `${ev.name} | Acara.in`;
    return {
      html: publicEventHTML(ev),
      mount() { return bindPublicEvent(ev); },
      cleanupTitle: `${ev.name}, Acara.in`,
    };
  } catch {
    return {
      html: publicNav() + `<main id="main">${notFoundHTML('Acara tidak ditemukan', 'Acara ini tidak ada atau belum dipublikasikan oleh penyelenggara. Periksa kembali tautan undangannya.')}</main>` + publicFooter(),
      mount() {},
    };
  }
}
async function viewPreview(id) {
  /* auth already enforced by the router guard for /dashboard/* */
  const { event: ev } = await api(`/api/events/${id}`);
  document.title = `Preview: ${ev.name} | Acara.in`;
  return {
    html: `<div class="preview-banner">Mode preview penyelenggara, tombol RSVP tidak aktif. Status: ${ev.status === 'published' ? 'Published' : 'Draft (tidak bisa diakses publik)'}
      · <a href="/dashboard/events/${id}" style="color:#fff;text-decoration:underline">Kembali ke detail acara</a></div>`
      + publicEventHTML(ev, { interactive: false }),
    mount() { return startCountdown(document); },
  };
}
async function viewDashboardTemplates() {
  const content = `
    <div class="page-head"><div><h1>Template</h1>
      <p class="sub">Pilih template untuk acara baru, atau ganti template acara yang sudah ada lewat Edit.</p></div>
      <a class="btn btn-primary" href="/dashboard/events/create">${icon('plus', 16)} Buat Acara</a></div>
    <div class="tpl-grid">${TEMPLATES.map((t) => templateCard(t, { authed: true })).join('')}</div>`;
  return { html: dashShell('templates', content), mount() {} };
}

/* ---------------- router ---------------- */
let countdownTimer = null;
let pendingScroll = null;
function navigate(pathName) {
  if (location.pathname + location.search === pathName) { render(); return; }
  history.pushState({}, '', pathName);
  render();
}
async function render() {
  if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  closeModal();
  const app = $('#app');
  app.setAttribute('aria-busy', 'true');
  app.innerHTML = '<div class="boot-loading" role="status">Memuat…</div>';
  const pathName = location.pathname;
  try {
    /* templates for gallery/previews (cached after first load) */
    if (!render._tplLoaded) {
      try { TEMPLATES = (await api('/api/templates')).templates; } catch { /* fallback */ }
      try { DEMO_SEEDED = !!(await api('/api/config')).demoSeeded; } catch { /* prod default: hidden */ }
      render._tplLoaded = true;
    }
    await ensureMe();
    if ((pathName === '/login' || pathName === '/register') && me) {
      history.replaceState({}, '', pathName === '/login' ? nextParam() : '/dashboard');
      return render();
    }
    const seg = pathName.split('/').filter(Boolean);
    if ((seg[0] === 'dashboard' || seg[0] === 'mock-pay') && !me) {
      history.replaceState({}, '', '/login?next=' + encodeURIComponent(pathName + location.search));
      return render();
    }
    let view;
    if (pathName === '/' || pathName === '/index.html') view = viewLanding();
    else if (pathName === '/pricing') view = viewPricing();
    else if (pathName === '/templates') view = viewTemplates();
    else if (pathName === '/login') view = authView('login');
    else if (pathName === '/register') view = authView('register');
    else if (seg[0] === 'e' && seg[1]) view = await viewPublic(seg[1]);
    else if (seg[0] === 'mock-pay' && seg[1]) view = await viewMockPay(seg[1]);
    else if (seg[0] === 'dashboard') {
      if (pathName === '/dashboard' || pathName === '/dashboard/') view = await viewOverview();
      else if (pathName === '/dashboard/events') view = await viewEvents();
      else if (pathName === '/dashboard/events/create') view = await viewWizard(null);
      else if (pathName === '/dashboard/templates') view = await viewDashboardTemplates();
      else if (pathName === '/dashboard/settings') view = viewSettings();
      else if (seg[1] === 'events' && seg[2] && /^\d+$/.test(seg[2])) {
        if (seg[3] === 'edit') view = await viewWizard(Number(seg[2]));
        else if (seg[3] === 'guests') view = await viewGuests(Number(seg[2]));
        else if (seg[3] === 'analytics') view = await viewAnalytics(Number(seg[2]));
        else if (seg[3] === 'preview') view = await viewPreview(Number(seg[2]));
        else if (!seg[3]) view = await viewEventDetail(Number(seg[2]));
      }
      if (!view) view = { html: dashShell('overview', `<main>${notFoundHTML('404', 'Halaman dashboard tidak ditemukan.')}</main>`), mount() {} };
    }
    if (!view || !view.html) {
      view = { html: publicNav() + notFoundHTML('404, Halaman tidak ditemukan', 'Alamat yang kamu buka tidak tersedia.') + publicFooter(), mount() {} };
    }
    app.innerHTML = view.html;
    app.setAttribute('aria-busy', 'false');
    if (!String(pathName).startsWith('/e/')) {
      document.title = pathName === '/' ? 'Acara.in | Buat Website Acara & Undangan Digital' : 'Acara.in';
    }
    const timer = view.mount ? view.mount() : null;
    if (timer && typeof timer.then === 'function') { /* async mounts manage themselves */ }
    else if (typeof timer === 'number') countdownTimer = timer;
    window.scrollTo(0, 0);
    if (pendingScroll) {
      const el = document.getElementById(pendingScroll);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      pendingScroll = null;
    }
  } catch (err2) {
    app.setAttribute('aria-busy', 'false');
    app.innerHTML = publicNav() + `<main id="main">${notFoundHTML('Terjadi kesalahan', err2.message || 'Permintaan gagal.')}</main>` + publicFooter();
  }
}

/* ---------------- global click handling ---------------- */
document.addEventListener('click', async (e) => {
  const actionEl = e.target.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    if (action === 'logout') {
      try { await api('/api/auth/logout', { method: 'POST', body: {} }); } catch { /* ignore */ }
      me = null; meLoaded = true;
      toast('Kamu berhasil keluar. Sampai jumpa!');
      navigate('/');
      return;
    }
    if (action === 'preview-template') {
      const tplId = actionEl.dataset.template;
      const tpl = TEMPLATES.find((t) => t.id === tplId);
      const ev = tplId === 'neon-nights'
        ? { ...SAMPLE_EVENT, template_id: tplId, name: 'Pesta Malam Neon', event_type_label: 'Pesta', cover_image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1600&q=70' }
        : { ...SAMPLE_EVENT, template_id: tplId };
      const modal = openModal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <h2 style="margin:0;font-size:17px">Preview, ${esc(tpl ? tpl.name : tplId)}</h2>
        <button type="button" class="icon-btn" id="tpl-preview-close" aria-label="Tutup preview">${icon('x', 20)}</button></div>
        <div class="tpl-preview-scroll">${publicEventHTML(ev, { interactive: false })}</div>`);
      modal.style.maxWidth = '760px';
      $('#tpl-preview-close', modal).addEventListener('click', closeModal);
      startCountdown(modal);
      return;
    }
    if (action === 'copy-link') {
      const url = actionEl.dataset.url;
      try { await navigator.clipboard.writeText(url); toast('Tautan undangan berhasil disalin.'); }
      catch { toast('Salin tautan ini: ' + url); }
      return;
    }
    if (action === 'delete-event') {
      const id = actionEl.dataset.id, name = actionEl.dataset.name;
      openConfirm({
        title: 'Hapus acara?', body: `"${name}" beserta semua tamu dan RSVP-nya akan terhapus permanen.`,
        confirmText: 'Ya, hapus acara', danger: true,
        onConfirm: async () => {
          await api(`/api/events/${id}`, { method: 'DELETE' });
          toast('Acara berhasil dihapus.');
          if (location.pathname === '/dashboard' || location.pathname.startsWith('/dashboard/events/')) navigate('/dashboard/events');
          else render();
        },
      });
      return;
    }
    if (action === 'toggle-publish' || action === 'toggle-rsvp') {
      const id = actionEl.dataset.id;
      actionEl.disabled = true;
      try {
        const { event: ev } = await api(`/api/events/${id}`);
        const body = { ...ev };
        if (action === 'toggle-publish') body.status = ev.status === 'published' ? 'draft' : 'published';
        else body.rsvp_open = !ev.rsvp_open;
        await api(`/api/events/${id}`, { method: 'PATCH', body });
        toast(action === 'toggle-publish'
          ? (body.status === 'published' ? 'Acara berhasil dipublikasikan!' : 'Acara dikembalikan ke draft.')
          : (body.rsvp_open ? 'RSVP dibuka kembali.' : 'RSVP ditutup.'));
        render();
      } catch (err2) { toast(err2.message, 'error'); actionEl.disabled = false; }
      return;
    }
    if (action === 'guest-edit') {
      const g = currentGuests.find((x) => String(x.id) === actionEl.dataset.id);
      if (g && currentGuestEventId) openGuestModal(currentGuestEventId, g, window.__reloadGuests);
      return;
    }
    if (action === 'guest-delete') {
      const g = currentGuests.find((x) => String(x.id) === actionEl.dataset.id);
      if (!g || !currentGuestEventId) return;
      openConfirm({
        title: 'Hapus tamu?', body: `"${g.name}" akan dihapus dari daftar tamu acara ini.`,
        confirmText: 'Ya, hapus tamu', danger: true,
        onConfirm: async () => {
          await api(`/api/events/${currentGuestEventId}/guests/${g.id}`, { method: 'DELETE' });
          toast('Tamu berhasil dihapus.');
          if (window.__reloadGuests) await window.__reloadGuests();
        },
      });
      return;
    }
    if (action === 'guest-checkin') {
      const g = currentGuests.find((x) => String(x.id) === actionEl.dataset.id);
      if (!g || !currentGuestEventId) return;
      actionEl.disabled = true;
      try {
        await api(`/api/events/${currentGuestEventId}/guests/${g.id}`, {
          method: 'PATCH', body: { ...g, checkin_status: 'checked_in' },
        });
        toast(`${g.name} sudah check-in.`);
        if (window.__reloadGuests) await window.__reloadGuests();
      } catch (err2) { toast(err2.message, 'error'); actionEl.disabled = false; }
      return;
    }
  }

  const a = e.target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href');
  if (!href || href.startsWith('#') === false && /^(https?:|mailto:|tel:)/i.test(href) && !href.startsWith(location.origin)) return;
  if (a.target === '_blank') return;
  let urlObj;
  try { urlObj = new URL(href, location.origin); } catch { return; }
  if (urlObj.origin !== location.origin) return;
  if (href.startsWith('#')) {
    e.preventDefault();
    const el = document.getElementById(href.slice(1));
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  e.preventDefault();
  if (urlObj.hash && urlObj.pathname !== location.pathname) pendingScroll = urlObj.hash.slice(1);
  else if (urlObj.hash) {
    const el = document.getElementById(urlObj.hash.slice(1));
    if (el) { el.scrollIntoView({ behavior: 'smooth' }); return; }
  }
  navigate(urlObj.pathname + urlObj.search);
});

window.addEventListener('popstate', () => render());
render();
