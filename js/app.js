/* ===== المكتب الوطني للإنترنت — واجهة الكاشير ===== */
(() => {
'use strict';

/* ---------------- أدوات ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const money = (n) => `<span style="white-space:nowrap"><span class="num">${nf.format(Math.round(+n || 0))}</span> د.ع</span>`;
const moneyTxt = (n) => `${nf.format(Math.round(+n || 0))} د.ع`;
const qtyFmt = (n) => nf.format(+n || 0);
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const showDate = (iso) => { const d = new Date(iso); return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`; };
const time12 = (d) => { let h = d.getHours(); const ap = h < 12 ? 'ص' : 'م'; h = h % 12 || 12; return `${h}:${pad(d.getMinutes())} ${ap}`; };
const showTime = (iso) => time12(new Date(iso));
const ago = (t) => { if (!t) return 'لم تتم بعد'; const s = Math.round((Date.now() - t) / 1000); if (s < 60) return 'الآن'; if (s < 3600) return `قبل ${Math.round(s / 60)} د`; return `${showDate(new Date(t).toISOString())} ${time12(new Date(t))}`; };
const db = () => Store.db;
const st = () => db().settings;
const cat = (id) => db().categories.find(c => c.id === id);
const catName = (id) => cat(id)?.name || 'بدون صنف';
const catIdx = (id) => Math.max(0, db().categories.findIndex(c => c.id === id)) % 6;
const lowLimit = (it) => it.minStock ?? st().lowStock;

const P = {
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-2-1 2.7 2.7 0 0 1-2 1 2.7 2.7 0 0 1-2-1 2.7 2.7 0 0 1-2 1 2.7 2.7 0 0 1-2-1 2.7 2.7 0 0 1-2 1 2.7 2.7 0 0 1-2-1 2.7 2.7 0 0 1-2 1 2 2 0 0 1-2-2V7"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  pkg: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  trend: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  print: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><path d="M12 15V3"/>',
  up: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><path d="M12 3v12"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  boxIn: '<path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 7v10M12 7v10M17 7v10"/>',
  hand: '<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 16 6 6"/><circle cx="16" cy="9" r="2.9"/><circle cx="6" cy="5" r="3"/>',
  router: '<rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6.01 18H6M10.01 18H10M15 10v4M17.84 7.17a4 4 0 0 0-5.66 0M20.66 4.34a8 8 0 0 0-11.31 0"/>',
  cable: '<path d="M17 21v-2a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1"/><path d="M19 15V6.5a1 1 0 0 0-7 0v11a1 1 0 0 1-7 0V9"/><path d="M21 21v-2h-4"/><path d="M3 5h4V3"/><path d="M7 5a1 1 0 0 1 1 1v1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1V3"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.86a10 10 0 0 1 14 0"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24">${P[n] || P.tag}</svg>`;
const CAT_ICONS = [['router', 'راوتر'], ['cable', 'كيبل'], ['zap', 'فايبر'], ['plug', 'محوّل'], ['wifi', 'وايرلس'], ['box', 'صندوق'], ['tag', 'عام']];

/* صورة المادّة أو بديل ملوّن بأيقونة الصنف */
function thumb(it, cls = 'thumb') {
  const src = it && Store.image(it.id);
  if (src) return cls === 'img' ? `<span class="img"><img src="${src}" alt="" loading="lazy"></span>` : `<img class="${cls}" src="${src}" alt="">`;
  return `<span class="${cls} ph-${catIdx(it?.categoryId)}">${ic(cat(it?.categoryId)?.icon || 'pkg')}</span>`;
}

/* ---------------- الحالة ---------------- */
const PAGES = {
  pos:       { t: 'الكاشير', s: '', i: 'store', nav: 'الكاشير' },
  sales:     { t: 'المبيعات', s: 'بيعٌ نقداً أو على دين المشترك، وربح كلّ بيع', i: 'cart', nav: 'المبيعات' },
  items:     { t: 'المواد والمخزون', s: 'الراوترات، الكيبلات، الفايبر والمحوّلات — الكمّيات والكلفة والصور', i: 'layers', nav: 'المخزون' },
  customers: { t: 'المشتركين والديون', s: 'ديون المشتركين وتسديداتهم وكشف حساب كلّ مشترك', i: 'users', nav: 'المشتركين' },
  settings:  { t: 'الإعدادات', s: 'بيانات المكتب، الأصناف، المزامنة والنسخ الاحتياطي', i: 'sliders', nav: 'الإعدادات' },
};
const S = {
  page: (location.hash.slice(1) in PAGES) ? location.hash.slice(1) : 'pos',
  period: 'today', from: ymd(new Date()), to: ymd(new Date()), saleSearch: '',
  itemSearch: '', itemCat: '', lowOnly: false,
  posSearch: '', posCat: '',
  cart: [], discount: 0, payType: 'cash', paidPartial: '', received: '', customerId: '',
  custSearch: '',
};

/* ---------------- الفترات ---------------- */
const PERIODS = [['today', 'اليوم'], ['yesterday', 'أمس'], ['7d', 'آخر 7 أيام'], ['month', 'هذا الشهر'], ['lastMonth', 'الشهر الماضي'], ['30d', 'آخر 30 يوم'], ['90d', 'آخر 3 أشهر']];
function setPeriod(k) {
  const n = new Date(), d = (y, m, dd) => new Date(y, m, dd);
  const y = n.getFullYear(), m = n.getMonth(), day = n.getDate();
  let f = n, t = n;
  if (k === 'yesterday') f = t = d(y, m, day - 1);
  if (k === '7d') f = d(y, m, day - 6);
  if (k === 'month') f = d(y, m, 1);
  if (k === 'lastMonth') { f = d(y, m - 1, 1); t = d(y, m, 0); }
  if (k === '30d') f = d(y, m, day - 29);
  if (k === '90d') f = d(y, m - 3, day);
  S.period = k; S.from = ymd(f); S.to = ymd(t);
}
const inRange = (iso) => { const v = ymd(new Date(iso)); return v >= S.from && v <= S.to; };

/* ---------------- الشريط الجانبي ---------------- */
function renderRail() {
  const low = db().items.filter(i => i.stock <= lowLimit(i)).length;
  const ss = Sync.status;
  $('#rail').innerHTML = `
    <div class="logo" title="${esc(st().shopName)}">${ic('wifi')}</div>
    ${Object.entries(PAGES).map(([k, p]) => `<button class="nav ${S.page === k ? 'on' : ''}" data-act="go" data-page="${k}">${ic(p.i)}${p.nav}${k === 'items' && low ? `<span class="dot num">${low}</span>` : ''}</button>`).join('')}
    <div class="grow"></div>
    <button class="sync-pill ${ss.state}" data-act="sync" title="${esc(ss.msg)}"><span class="led"></span><span>${syncLabel(ss)}</span></button>
    <div class="clock" id="clock"></div>`;
  tick();
}
const syncLabel = (s) => ({ off: 'بدون مزامنة', ok: 'متزامن', busy: 'جارٍ…', pending: 'بانتظار', error: 'خطأ', offline: 'بدون نت' }[s.state] || '');
function tick() {
  const c = $('#clock'); if (!c) return;
  const d = new Date();
  c.innerHTML = `<b>${time12(d)}</b><span class="num">${showDate(d.toISOString())}</span>`;
}
setInterval(tick, 20000);

function render() {
  document.title = `${st().shopName} — ${PAGES[S.page].t}`;
  renderRail();
  ({ pos: viewPOS, sales: viewSales, items: viewItems, customers: viewCustomers, settings: viewSettings })[S.page]($('#view'));
}
function go(page) {
  S.page = page; history.replaceState(null, '', '#' + page); render();
  $('#view').scrollTop = 0;
  if (page === 'pos') setTimeout(() => $('#pos-search')?.focus(), 30);
}
const pageHead = (k, acts = '') => `
  <div class="page-h">
    <div class="t"><div class="ico">${ic(PAGES[k].i)}</div><div><h1>${PAGES[k].t}</h1><p>${PAGES[k].s}</p></div></div>
    <div class="acts">${acts}</div>
  </div>`;
const stat = (label, icon, color, value, foot) => `
  <div class="stat"><div class="stat-h"><span class="stat-ico ${color}">${ic(icon)}</span>${label}</div>
  <div class="stat-v">${value}</div><div class="stat-f">${foot}</div></div>`;
const empty = (icon, text, extra = '') => `<div class="panel dashed empty"><div class="ring">${ic(icon)}</div><div>${text}</div>${extra}</div>`;

// إعادة رسم مع الحفاظ على مكان المؤشّر في حقل البحث
function rerenderKeep(id) {
  const el = document.getElementById(id); const p = el?.selectionStart;
  render();
  const n = document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch {} }
}

/* =================================================================
   الكاشير
   ================================================================= */
function viewPOS(v) {
  const counts = {}; db().items.forEach(i => counts[i.categoryId] = (counts[i.categoryId] || 0) + 1);
  v.innerHTML = `
    <div class="pos">
      <section class="pos-main">
        <div class="pos-top">
          <div class="shop"><b>${esc(st().shopName)}</b><span>الكاشير</span></div>
          <div class="search">${ic('scan')}<input class="inp" id="pos-search" placeholder="ابحث باسم المادّة أو امسح الباركود ثم Enter   (F2)" value="${esc(S.posSearch)}" autocomplete="off"></div>
          <button class="btn" data-act="new-item" title="مادّة جديدة">${ic('plus')}مادّة</button>
        </div>
        <div class="cats">
          <button class="cat ${!S.posCat ? 'on' : ''}" data-act="pos-cat" data-id="">${ic('grid')}الكل<span class="n num">${db().items.length}</span></button>
          ${db().categories.map(c => `<button class="cat ${S.posCat === c.id ? 'on' : ''}" data-act="pos-cat" data-id="${c.id}">${ic(c.icon)}${esc(c.name)}<span class="n num">${counts[c.id] || 0}</span></button>`).join('')}
        </div>
        <div class="prod-scroll" id="prod-grid"></div>
      </section>
      <aside class="cart" id="cart"></aside>
    </div>`;
  renderProducts(); renderCart();
  const si = $('#pos-search');
  si.oninput = (e) => { S.posSearch = e.target.value; renderProducts(); };
  si.onkeydown = (e) => {
    if (e.key !== 'Enter') return;
    const q = si.value.trim(); if (!q) return;
    const byCode = db().items.find(i => i.code && i.code === q);
    const list = posFiltered();
    const it = byCode || (list.length === 1 ? list[0] : null);
    if (it) { addToCart(it.id); si.value = ''; S.posSearch = ''; renderProducts(); }
    else toast('لم يتم العثور على مادّة مطابقة', 'warn');
  };
}
function posFiltered() {
  const q = S.posSearch.trim().toLowerCase();
  return db().items
    .filter(i => !S.posCat || i.categoryId === S.posCat)
    .filter(i => !q || i.name.toLowerCase().includes(q) || (i.code || '').toLowerCase().includes(q))
    .sort((a, b) => catIdx(a.categoryId) - catIdx(b.categoryId) || a.name.localeCompare(b.name, 'ar'));
}
function renderProducts() {
  const g = $('#prod-grid'); if (!g) return;
  if (!db().items.length) {
    g.innerHTML = `<div class="empty"><div class="ring">${ic('pkg')}</div><div>لا توجد مواد بعد</div>
      <div style="margin-top:12px;display:flex;gap:8px;justify-content:center"><button class="btn pri" data-act="new-item">${ic('plus')}إضافة مادّة</button><button class="btn" data-act="seed">تحميل أمثلة</button></div></div>`;
    return;
  }
  const list = posFiltered();
  g.innerHTML = list.length ? `<div class="products">${list.map(i => {
    const inCart = S.cart.find(l => l.itemId === i.id)?.qty || 0;
    const left = Store.round(i.stock - inCart);
    const cls = left <= 0 ? 'zero' : left <= lowLimit(i) ? 'low' : '';
    return `<button class="prod ${left <= 0 && !inCart ? 'out' : ''} ${inCart ? 'in-cart' : ''}" data-act="add" data-id="${i.id}">
      ${thumb(i, 'img')}
      <span class="stk ${cls}"><span class="num">${qtyFmt(left)}</span> ${esc(i.unit)}</span>
      ${inCart ? `<span class="inc num">${qtyFmt(inCart)}</span>` : ''}
      <span class="body"><span class="nm">${esc(i.name)}</span><span class="pr">${money(i.price)} <small>/ ${esc(i.unit)}</small></span></span>
    </button>`;
  }).join('')}</div>` : `<div class="empty">لا نتائج</div>`;
}

function addToCart(id, q = 1) {
  const it = db().items.find(i => i.id === id); if (!it) return;
  const line = S.cart.find(l => l.itemId === id);
  const want = Store.round((line ? line.qty : 0) + q);
  if (want > it.stock + 1e-9) return toast(`المتوفّر من "${it.name}" ${qtyFmt(it.stock)} ${it.unit} فقط`, 'warn');
  if (line) line.qty = want; else S.cart.push({ itemId: id, qty: q, price: it.price });
  renderCart(); renderProducts();
}
function cartTotals() {
  const sub = S.cart.reduce((a, l) => a + l.qty * l.price, 0);
  const disc = Math.min(+S.discount || 0, sub);
  const total = Math.round(sub - disc);
  const paid = S.payType === 'cash' ? total : S.payType === 'debt' ? 0 : Math.min(+S.paidPartial || 0, total);
  return { sub, disc, total, paid, rest: total - paid };
}

function renderCart() {
  const c = $('#cart'); if (!c) return;
  const t = cartTotals();
  const custs = [...db().customers].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const prevDebt = S.customerId ? Store.customerDebt(S.customerId) : 0;
  const change = S.payType === 'cash' && +S.received > 0 ? +S.received - t.total : null;
  const quick = [5000, 10000, 25000, 50000].filter(v => v >= t.total).slice(0, 3);
  c.innerHTML = `
    <div class="cart-h">
      <div class="row1">
        <h3>${ic('receipt')}الفاتورة <span class="no num">#${Store.nextSaleNo()}</span></h3>
        ${S.cart.length ? `<button class="btn sm danger" data-act="clear-cart">${ic('trash')}تفريغ</button>` : ''}
      </div>
      <div class="cust-row">
        <select class="inp" id="cust-sel">
          <option value="">زبون نقدي</option>
          ${custs.map(u => `<option value="${u.id}" ${S.customerId === u.id ? 'selected' : ''}>${esc(u.name)}${u.phone ? ' — ' + esc(u.phone) : ''}</option>`).join('')}
        </select>
        <button class="btn" data-act="new-cust" data-from="pos" title="مشترك جديد">${ic('plus')}</button>
      </div>
      ${prevDebt > 0 ? `<div class="hint t-amber" style="margin:0">عليه دين سابق: ${moneyTxt(prevDebt)}</div>` : ''}
    </div>

    <div class="cart-list">
      ${S.cart.length ? S.cart.map((l, idx) => {
        const it = db().items.find(i => i.id === l.itemId);
        if (!it) return '';
        return `<div class="line">
          ${thumb(it)}
          <div style="min-width:0">
            <div class="nm">${esc(it.name)}</div>
            <div class="sub"><input class="inp num" type="number" min="0" step="any" value="${l.price}" data-line-price="${idx}" title="السعر"> / ${esc(it.unit)}</div>
          </div>
          <div class="rt">
            <div class="qty">
              <button data-act="qty" data-idx="${idx}" data-d="1">${ic('plus')}</button>
              <input class="inp num" type="number" min="0" step="any" value="${l.qty}" data-line-qty="${idx}">
              <button data-act="qty" data-idx="${idx}" data-d="-1">${ic(l.qty <= 1 ? 'trash' : 'minus')}</button>
            </div>
            <div class="line-total">${money(l.qty * l.price)}</div>
          </div>
        </div>`;
      }).join('') : `<div class="cart-empty"><div class="ring">${ic('cart')}</div><div>اضغط على مادّة لإضافتها للفاتورة</div></div>`}
    </div>

    <div class="cart-f">
      <div class="row"><span class="muted">المجموع <span class="small">(${S.cart.length} مادّة)</span></span><b>${money(t.sub)}</b></div>
      <div class="row"><span class="muted">خصم</span><input class="inp num" type="number" min="0" id="discount" value="${S.discount || ''}" placeholder="0"></div>
      <div class="grand"><span class="strong">الصافي</span><b><span class="num">${nf.format(t.total)}</span> <small style="font-size:14px">د.ع</small></b></div>

      <div class="pay-type">
        <button class="${S.payType === 'cash' ? 'on' : ''}" data-act="pay" data-k="cash">${ic('wallet')}نقداً</button>
        <button class="debt ${S.payType === 'debt' ? 'on' : ''}" data-act="pay" data-k="debt">${ic('coins')}دين</button>
        <button class="part ${S.payType === 'partial' ? 'on' : ''}" data-act="pay" data-k="partial">${ic('hand')}جزئي</button>
      </div>

      ${S.payType === 'cash' && S.cart.length ? `
        <div class="row"><span class="muted">المبلغ المستلم</span><input class="inp num" type="number" min="0" id="received" value="${S.received}" placeholder="${t.total}"></div>
        <div class="quick"><button data-act="recv" data-v="${t.total}">بالضبط</button>${quick.map(v => `<button data-act="recv" data-v="${v}" class="num">${nf.format(v)}</button>`).join('')}</div>
        ${change != null ? `<div class="row"><span class="muted">الباقي للزبون</span><b class="${change < 0 ? 't-red' : 't-green'}">${change < 0 ? 'ناقص ' : ''}${moneyTxt(Math.abs(change))}</b></div>` : ''}` : ''}
      ${S.payType === 'partial' ? `<div class="row"><span class="muted">المدفوع الآن</span><input class="inp num" type="number" min="0" id="paid-partial" value="${S.paidPartial}"></div><div class="hint" style="margin:0">الباقي ${moneyTxt(t.rest)} يُسجَّل ديناً على المشترك</div>` : ''}
      ${S.payType === 'debt' ? `<div class="hint t-amber" style="margin:0">المبلغ كاملاً يُسجَّل ديناً على المشترك</div>` : ''}

      <button class="pay-btn" data-act="checkout" ${S.cart.length ? '' : 'disabled'}>${ic('check')}${S.payType === 'cash' ? 'دفع' : 'حفظ'}${st().autoPrint ? ' وطباعة' : ''} <kbd>F9</kbd></button>
    </div>`;

  $$('[data-line-qty]', c).forEach(inp => inp.onchange = () => {
    const i = +inp.dataset.lineQty, l = S.cart[i], it = db().items.find(x => x.id === l.itemId);
    const q = +inp.value;
    if (!(q > 0)) S.cart.splice(i, 1);
    else if (q > it.stock) { toast(`المتوفّر ${qtyFmt(it.stock)} ${it.unit} فقط`, 'warn'); l.qty = it.stock; }
    else l.qty = q;
    renderCart(); renderProducts();
  });
  $$('[data-line-price]', c).forEach(inp => inp.onchange = () => { S.cart[+inp.dataset.linePrice].price = Math.max(0, +inp.value || 0); renderCart(); });
  $('#discount').onchange = (e) => { S.discount = Math.max(0, +e.target.value || 0); renderCart(); };
  $('#cust-sel').onchange = (e) => { S.customerId = e.target.value; renderCart(); };
  const rc = $('#received'); if (rc) rc.onchange = (e) => { S.received = e.target.value; renderCart(); };
  const pp = $('#paid-partial'); if (pp) pp.onchange = (e) => { S.paidPartial = e.target.value; renderCart(); };
}

function checkout() {
  const t = cartTotals();
  if (!S.cart.length) return;
  if (S.payType !== 'cash' && !S.customerId) return toast('اختر المشترك للبيع بالدين', 'err');
  try {
    const sale = Store.createSale({
      lines: S.cart.map(l => ({ itemId: l.itemId, qty: l.qty, price: l.price })),
      discount: t.disc, customerId: S.customerId, paid: t.paid, received: S.payType === 'cash' ? +S.received || 0 : 0,
    });
    Object.assign(S, { cart: [], discount: 0, payType: 'cash', paidPartial: '', received: '', customerId: '' });
    render();
    toast(`تم البيع — وصل رقم ${sale.no}`);
    if (st().autoPrint) printSale(sale.id); else showReceipt(sale.id);
  } catch (e) { toast(e.message, 'err'); }
}

/* =================================================================
   المبيعات
   ================================================================= */
function viewSales(v) {
  const sales = db().sales.filter(s => inRange(s.date)).sort((a, b) => b.date.localeCompare(a.date));
  const q = S.saleSearch.trim();
  const list = q ? sales.filter(s => String(s.no) === q || s.customerName.includes(q) || s.items.some(l => l.name.toLowerCase().includes(q.toLowerCase()))) : sales;
  const total = sales.reduce((a, s) => a + s.total, 0);
  const cost = sales.reduce((a, s) => a + Store.saleCost(s), 0);
  const cashSales = sales.reduce((a, s) => a + s.paid, 0);
  const collected = db().payments.filter(p => inRange(p.date)).reduce((a, p) => a + p.amount, 0);
  const debt = sales.reduce((a, s) => a + (s.total - s.paid), 0);

  v.innerHTML = `<div class="page">
    ${pageHead('sales', `<button class="btn" data-act="refresh">${ic('refresh')}تحديث</button><button class="btn pri" data-act="go" data-page="pos">${ic('plus')}بيع جديد</button>`)}
    <div class="panel">
      <div class="chips">${PERIODS.map(([k, l]) => `<button class="chip ${S.period === k ? 'on' : ''}" data-act="period" data-k="${k}">${l}</button>`).join('')}</div>
      <div class="range">
        <div><label class="f">من</label><input type="date" class="inp" id="from" value="${S.from}"></div>
        <div><label class="f">إلى</label><input type="date" class="inp" id="to" value="${S.to}"></div>
      </div>
    </div>
    <div class="grid stats" style="margin-top:12px">
      ${stat('المبيعات', 'cart', 'c-brand', money(total), `<span class="num">${sales.length}</span> بيع`)}
      ${stat('الربح', 'trend', 'c-green', money(total - cost), `الكلفة ${moneyTxt(cost)}`)}
      ${stat('نقداً', 'wallet', 'c-blue', money(cashSales + collected), collected ? `منها تسديد ديون ${moneyTxt(collected)}` : 'يدخل الصندوق')}
      ${stat('بيع بالدين', 'coins', 'c-amber', money(debt), 'على المشتركين')}
    </div>
    ${sales.length ? `
    <div class="panel">
      <div class="toolbar"><div class="search grow">${ic('search')}<input class="inp" id="sale-search" placeholder="بحث برقم الوصل، اسم المشترك أو المادّة" value="${esc(S.saleSearch)}"></div></div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>#</th><th>التاريخ</th><th>المشترك</th><th>المواد</th><th>المجموع</th><th>الربح</th><th>الدفع</th><th></th></tr></thead>
        <tbody>${list.map(saleRow).join('') || `<tr><td colspan="8" class="muted">لا نتائج</td></tr>`}</tbody>
      </table></div>
    </div>` : `<div style="margin-top:12px">${empty('cart', 'لا مبيعات في هذه الفترة')}</div>`}
  </div>`;
  $('#from').onchange = (e) => { S.from = e.target.value; S.period = ''; render(); };
  $('#to').onchange = (e) => { S.to = e.target.value; S.period = ''; render(); };
  const ss = $('#sale-search'); if (ss) ss.oninput = (e) => { S.saleSearch = e.target.value; rerenderKeep('sale-search'); };
}
function payBadge(s) {
  const rest = s.total - s.paid;
  if (rest <= 0) return `<span class="badge c-blue">نقداً</span>`;
  if (s.paid > 0) return `<span class="badge c-violet">جزئي</span>`;
  return `<span class="badge c-amber">دين</span>`;
}
function saleRow(s) {
  const p = Store.saleProfit(s);
  return `<tr>
    <td class="num strong">${s.no}</td>
    <td><div class="num">${showDate(s.date)}</div><div class="small muted">${showTime(s.date)}</div></td>
    <td>${s.customerName ? esc(s.customerName) : '<span class="muted">زبون نقدي</span>'}</td>
    <td class="small" style="max-width:320px">${s.items.map(l => `${esc(l.name)} × ${qtyFmt(l.qty)}`).join('، ')}</td>
    <td class="strong">${money(s.total)}</td>
    <td class="${p >= 0 ? 't-green' : 't-red'}">${money(p)}</td>
    <td>${payBadge(s)}</td>
    <td><div class="acts">
      <button class="icon-btn" title="الوصل" data-act="receipt" data-id="${s.id}">${ic('receipt')}</button>
      <button class="icon-btn red" title="إلغاء البيع وإرجاع المخزون" data-act="del-sale" data-id="${s.id}">${ic('trash')}</button>
    </div></td></tr>`;
}

/* =================================================================
   المواد والمخزون
   ================================================================= */
function viewItems(v) {
  const items = db().items;
  const q = S.itemSearch.trim().toLowerCase();
  const list = items
    .filter(i => !S.itemCat || i.categoryId === S.itemCat)
    .filter(i => !q || i.name.toLowerCase().includes(q) || (i.code || '').toLowerCase().includes(q))
    .filter(i => !S.lowOnly || i.stock <= lowLimit(i))
    .sort((a, b) => catIdx(a.categoryId) - catIdx(b.categoryId) || a.name.localeCompare(b.name, 'ar'));
  const costVal = items.reduce((a, i) => a + Math.max(i.stock, 0) * i.cost, 0);
  const saleVal = items.reduce((a, i) => a + Math.max(i.stock, 0) * i.price, 0);
  const low = items.filter(i => i.stock <= lowLimit(i)).length;

  v.innerHTML = `<div class="page">
    ${pageHead('items', `<button class="btn pri" data-act="new-item">${ic('plus')}مادّة جديدة</button>`)}
    <div class="grid stats">
      ${stat('عدد المواد', 'pkg', 'c-violet', `<span class="num">${items.length}</span>`, `${db().categories.length} صنف`)}
      ${stat('قيمة المخزون', 'wallet', 'c-blue', money(costVal), 'بسعر الكلفة')}
      ${stat('بسعر البيع', 'trend', 'c-green', money(saleVal), `ربح متوقّع ${moneyTxt(saleVal - costVal)}`)}
      ${stat('نواقص', 'alert', low ? 'c-red' : 'c-amber', `<span class="num">${low}</span>`, 'وصلت الحدّ الأدنى')}
    </div>
    <div class="panel">
      <div class="toolbar">
        <div class="search grow">${ic('search')}<input class="inp" id="item-search" placeholder="بحث بالاسم أو الرمز" value="${esc(S.itemSearch)}"></div>
        <select class="inp" id="item-cat" style="width:auto;min-width:170px">
          <option value="">كل الأصناف</option>
          ${db().categories.map(c => `<option value="${c.id}" ${S.itemCat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
        <label class="switch"><input type="checkbox" id="low-only" ${S.lowOnly ? 'checked' : ''}><span class="tr"></span>نقص الكمّية</label>
      </div>
      ${items.length ? `<div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>المادّة</th><th>الصنف</th><th>الكمّية</th><th>الكلفة</th><th>سعر البيع</th><th>الربح/وحدة</th><th></th></tr></thead>
        <tbody>${list.map(itemRow).join('') || `<tr><td colspan="7" class="muted">لا نتائج</td></tr>`}</tbody>
      </table></div>` : `<div class="empty"><div class="ring">${ic('pkg')}</div><div>لا توجد مواد بعد — أضف أوّل مادّة</div>
        <div style="margin-top:12px"><button class="btn" data-act="seed">تحميل أمثلة (راوترات، UTP، فايبر، محوّلات)</button></div></div>`}
    </div></div>`;
  $('#item-search').oninput = (e) => { S.itemSearch = e.target.value; rerenderKeep('item-search'); };
  $('#item-cat').onchange = (e) => { S.itemCat = e.target.value; render(); };
  $('#low-only').onchange = (e) => { S.lowOnly = e.target.checked; render(); };
}
function itemRow(i) {
  const lim = lowLimit(i), cls = i.stock <= 0 ? 't-red' : i.stock <= lim ? 't-amber' : '', m = i.price - i.cost;
  return `<tr>
    <td><div class="namecell">${thumb(i)}<div><div class="strong">${esc(i.name)}</div><div class="small muted">${i.code ? `<span class="num">${esc(i.code)}</span>` : ''}${i.code && i.note ? ' · ' : ''}${esc(i.note)}</div></div></div></td>
    <td class="small">${esc(catName(i.categoryId))}</td>
    <td class="strong ${cls}"><span class="num">${qtyFmt(i.stock)}</span> <span class="small muted">${esc(i.unit)}</span></td>
    <td>${money(i.cost)}</td>
    <td class="strong">${money(i.price)}</td>
    <td class="${m >= 0 ? 't-green' : 't-red'}">${money(m)}</td>
    <td><div class="acts">
      <button class="btn sm" data-act="restock" data-id="${i.id}">${ic('boxIn')}إدخال</button>
      <button class="icon-btn" title="تعديل" data-act="edit-item" data-id="${i.id}">${ic('edit')}</button>
      <button class="icon-btn red" title="حذف" data-act="del-item" data-id="${i.id}">${ic('trash')}</button>
    </div></td></tr>`;
}

/* =================================================================
   المشتركين
   ================================================================= */
function viewCustomers(v) {
  const all = db().customers.map(c => ({ ...c, debt: Store.customerDebt(c.id) }));
  const q = S.custSearch.trim();
  const list = all.filter(c => !q || c.name.includes(q) || (c.phone || '').includes(q)).sort((a, b) => b.debt - a.debt || a.name.localeCompare(b.name, 'ar'));
  const totalDebt = all.reduce((a, c) => a + Math.max(c.debt, 0), 0);
  const monthStart = ymd(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const collected = db().payments.filter(p => ymd(new Date(p.date)) >= monthStart).reduce((a, p) => a + p.amount, 0);
  v.innerHTML = `<div class="page">
    ${pageHead('customers', `<button class="btn pri" data-act="new-cust">${ic('plus')}مشترك جديد</button>`)}
    <div class="grid stats">
      ${stat('المشتركين', 'users', 'c-violet', `<span class="num">${all.length}</span>`, 'مسجّلين')}
      ${stat('إجمالي الديون', 'coins', 'c-amber', money(totalDebt), 'على المشتركين')}
      ${stat('مدينين', 'alert', 'c-red', `<span class="num">${all.filter(c => c.debt > 0).length}</span>`, 'مشترك عليه دين')}
      ${stat('تسديدات الشهر', 'hand', 'c-green', money(collected), 'دخلت الصندوق')}
    </div>
    <div class="panel">
      <div class="toolbar"><div class="search grow">${ic('search')}<input class="inp" id="cust-search" placeholder="بحث بالاسم أو الهاتف" value="${esc(S.custSearch)}"></div></div>
      ${all.length ? `<div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>المشترك</th><th>الهاتف</th><th>الدين</th><th></th></tr></thead>
        <tbody>${list.map(c => `<tr>
          <td><div class="strong">${esc(c.name)}</div>${c.note ? `<div class="small muted">${esc(c.note)}</div>` : ''}</td>
          <td class="num muted">${esc(c.phone) || '—'}</td>
          <td class="strong ${c.debt > 0 ? 't-amber' : 't-green'}">${money(c.debt)}</td>
          <td><div class="acts">
            ${c.debt > 0 ? `<button class="btn sm pri" data-act="pay-debt" data-id="${c.id}">${ic('hand')}تسديد</button>` : ''}
            <button class="icon-btn" title="كشف حساب" data-act="statement" data-id="${c.id}">${ic('eye')}</button>
            <button class="icon-btn" title="تعديل" data-act="edit-cust" data-id="${c.id}">${ic('edit')}</button>
            <button class="icon-btn red" title="حذف" data-act="del-cust" data-id="${c.id}">${ic('trash')}</button>
          </div></td></tr>`).join('') || `<tr><td colspan="4" class="muted">لا نتائج</td></tr>`}</tbody>
      </table></div>` : `<div class="empty"><div class="ring">${ic('users')}</div>لا يوجد مشتركين بعد</div>`}
    </div></div>`;
  $('#cust-search').oninput = (e) => { S.custSearch = e.target.value; rerenderKeep('cust-search'); };
}

/* =================================================================
   الإعدادات
   ================================================================= */
function viewSettings(v) {
  const s = st(), c = Sync.cfg, ss = Sync.status;
  const badge = ss.state === 'ok' ? 'c-green' : ss.state === 'error' ? 'c-red' : ss.state === 'off' ? '' : 'c-amber';
  v.innerHTML = `<div class="page">
    ${pageHead('settings')}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(360px,1fr));align-items:start">

      <div class="panel">
        <div class="section-title"><h3>${ic('cloud')}المزامنة بين الأجهزة (GitHub)</h3>
          <span class="badge ${badge}" style="${badge ? '' : 'background:var(--panel-3);color:var(--muted)'}">${esc(ss.msg)}</span></div>
        <div class="grid">
          <div class="two">
            <div><label class="f">اسم الحساب (Owner)</label><input class="inp num" id="g-owner" value="${esc(c.owner || 'abdallapsx')}"></div>
            <div><label class="f">repo البيانات (Private)</label><input class="inp num" id="g-repo" value="${esc(c.repo || 'national-isp-data')}"></div>
          </div>
          <div><label class="f">التوكن (Token) <span class="req">*</span></label><input class="inp num" type="password" id="g-token" value="${esc(c.token)}" placeholder="github_pat_…" autocomplete="off"></div>
          <div class="two">
            <div><label class="f">اسم هذا الجهاز</label><input class="inp" id="g-device" value="${esc(c.device || '')}" placeholder="كاشير / المكتب"></div>
            <div><label class="f">الفرع</label><input class="inp num" id="g-branch" value="${esc(c.branch || 'main')}"></div>
          </div>
          <label class="switch"><input type="checkbox" id="g-auto" ${c.auto !== false ? 'checked' : ''}><span class="tr"></span>مزامنة تلقائية (بعد كل بيع وكل 45 ثانية)</label>
          <div class="kv"><span>آخر مزامنة</span><b>${ago(ss.at)}</b></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn pri" data-act="sync-save">${ic('key')}حفظ وتجربة الاتصال</button>
            ${Sync.enabled() ? `<button class="btn" data-act="sync">${ic('refresh')}مزامنة الآن</button><button class="btn danger" data-act="sync-off">قطع</button>` : ''}
          </div>
          <div class="box">
            <h4>طريقة التجهيز (مرّة وحدة)</h4>
            <ol class="steps">
              <li>بـ GitHub سوِّ repo جديد <b>Private</b> باسم <b>national-isp-data</b> (فارغ).</li>
              <li>روح <b>Settings ← Developer settings ← Personal access tokens ← Fine-grained tokens ← Generate new token</b>.</li>
              <li><b>Repository access:</b> Only select repositories ← اختار <b>national-isp-data</b> فقط.</li>
              <li><b>Permissions ← Repository permissions ← Contents:</b> Read and write.</li>
              <li>انسخ التوكن والصقه هنا واضغط حفظ. كرّرها بكل جهاز (نفس التوكن).</li>
            </ol>
            <div class="hint">التوكن يبقى محفوظ بهذا الجهاز فقط ولا ينرفع ويا الكود. لا تحطّه بالـ repo العام.</div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="section-title"><h3>${ic('store')}بيانات المكتب (تظهر على الوصل)</h3></div>
        <div class="grid">
          <div><label class="f">اسم المكتب</label><input class="inp" id="s-name" value="${esc(s.shopName)}"></div>
          <div class="two">
            <div><label class="f">الهاتف</label><input class="inp num" id="s-phone" value="${esc(s.phone)}"></div>
            <div><label class="f">حدّ النواقص الافتراضي</label><input class="inp num" type="number" min="0" id="s-low" value="${s.lowStock}"></div>
          </div>
          <div><label class="f">العنوان</label><input class="inp" id="s-addr" value="${esc(s.address)}"></div>
          <div><label class="f">تذييل الوصل</label><input class="inp" id="s-foot" value="${esc(s.footer)}"></div>
          <label class="switch"><input type="checkbox" id="s-print" ${s.autoPrint ? 'checked' : ''}><span class="tr"></span>طباعة الوصل مباشرة بعد كل بيع</label>
          <div><button class="btn pri" data-act="save-settings">${ic('check')}حفظ</button></div>
        </div>
      </div>

      <div class="panel">
        <div class="section-title"><h3>${ic('grid')}الأصناف</h3><button class="btn sm" data-act="add-cat">${ic('plus')}صنف</button></div>
        <div class="cat-list">
          ${db().categories.map(ct => `<div class="cat-item">
            <span class="stat-ico ph-${catIdx(ct.id)}">${ic(ct.icon)}</span>
            <input class="inp" value="${esc(ct.name)}" data-cat="${ct.id}">
            <select class="inp" data-cat-icon="${ct.id}">${CAT_ICONS.map(([k, l]) => `<option value="${k}" ${ct.icon === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
            <span class="small muted" style="white-space:nowrap">${db().items.filter(i => i.categoryId === ct.id).length} مادّة</span>
            <button class="icon-btn red" data-act="del-cat" data-id="${ct.id}">${ic('trash')}</button></div>`).join('')}
        </div>
      </div>

      <div class="panel">
        <div class="section-title"><h3>${ic('down')}النسخ الاحتياطي</h3></div>
        <p class="small muted" style="margin-top:0;line-height:1.8">نسخة كاملة (مع الصور) تنزل كملف على جهازك — مفيدة حتى لو المزامنة مفعّلة.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn pri" data-act="export">${ic('down')}تنزيل نسخة احتياطية</button>
          <button class="btn" data-act="import">${ic('up')}استرجاع من ملف</button>
          <input type="file" id="import-file" accept=".json,application/json" hidden>
        </div>
        <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" data-act="seed">تحميل مواد تجريبية</button>
          <button class="btn danger" data-act="reset">${ic('trash')}مسح كل البيانات</button>
        </div>
      </div>
    </div></div>`;

  $$('[data-cat]').forEach(inp => inp.onchange = () => { if (inp.value.trim()) { Store.upsertCategory({ id: inp.dataset.cat, name: inp.value.trim() }); toast('تم تعديل الصنف'); } });
  $$('[data-cat-icon]').forEach(sel => sel.onchange = () => { Store.upsertCategory({ id: sel.dataset.catIcon, icon: sel.value }); render(); });
  $('#import-file').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { Store.importJSON(await f.text()); toast('تم استرجاع البيانات'); render(); }
    catch (err) { toast('فشل الاسترجاع: ' + err.message, 'err'); }
  };
}

async function syncSave(btn) {
  const c = {
    owner: $('#g-owner').value.trim(), repo: $('#g-repo').value.trim(), token: $('#g-token').value.trim(),
    branch: $('#g-branch').value.trim() || 'main', device: $('#g-device').value.trim(), auto: $('#g-auto').checked,
  };
  if (!c.owner || !c.repo || !c.token) return toast('املأ الحساب والـ repo والتوكن', 'err');
  btn.disabled = true; btn.textContent = 'جارٍ الفحص…';
  try {
    const r = await Sync.test(c);
    if (!r.private) toast('تنبيه: الـ repo عام (Public) — بياناتك تكون مكشوفة. خلّه Private', 'warn');
    Sync.configure(c);
    toast('تم الاتصال — بدأت المزامنة');
  } catch (e) { toast(e.message || 'فشل الاتصال', 'err'); }
  render();
}

/* =================================================================
   النوافذ
   ================================================================= */
function modal({ icon = 'pkg', color = 'c-brand', title, sub = '', body, foot = '', wide = false, onMount }) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="backdrop" data-act="close-bg"><div class="modal ${wide ? 'wide' : ''}" role="dialog">
      <div class="modal-h"><span class="stat-ico ${color}">${ic(icon)}</span><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div>
        <button class="icon-btn x" data-act="close">${ic('x')}</button></div>
      <div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div></div>`;
  onMount && onMount(root);
  const first = $('input:not([type=hidden]):not([type=file]),select', root); first && setTimeout(() => first.focus(), 30);
}
const closeModal = () => { $('#modal-root').innerHTML = ''; };
const modalOpen = () => !!$('#modal-root').innerHTML;

/* --- ضغط الصورة قبل الحفظ (حتى تبقى خفيفة بالمزامنة) --- */
async function compressImage(file, max = 360, q = 0.75) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', q);
  } finally { URL.revokeObjectURL(url); }
}

/* --- مادّة --- */
let pendingImg; // undefined = بدون تغيير، null = حذف، نص = صورة جديدة
function setPreview(src) {
  $('#m-pv-img').innerHTML = src ? `<img src="${src}">` : ic('image');
  $('#m-img-del').hidden = !src;
}
function itemModal(id) {
  const it = id ? db().items.find(i => i.id === id) : null;
  pendingImg = undefined;
  const unitOpts = [...new Set([...Store.UNITS, it?.unit].filter(Boolean))];
  const catSel = it?.categoryId || S.posCat || S.itemCat || db().categories[0]?.id || '';
  const cur = it && Store.image(it.id);
  modal({
    title: it ? 'تعديل مادّة' : 'مادّة جديدة', sub: it ? esc(it.name) : 'اسمها وصورتها وسعر بيعها، ومخزونها الافتتاحيّ إن وُجد',
    body: `
      <div class="img-pick">
        <label class="pv" for="m-img" id="m-pv-img">${cur ? `<img src="${cur}">` : ic('image')}</label>
        <input type="file" accept="image/*" id="m-img" hidden>
        <div class="ctl">
          <div class="strong">صورة المادّة</div>
          <div style="display:flex;gap:6px"><label class="btn sm" for="m-img">${ic('up')}اختيار صورة</label>
          <button class="btn sm danger" type="button" id="m-img-del" ${cur ? '' : 'hidden'}>${ic('trash')}حذف</button></div>
          <div class="hint" style="margin:0">من الملفات أو الكاميرا — تُصغَّر تلقائياً</div>
        </div>
      </div>
      <div><label class="f">اسم المادّة <span class="req">*</span></label><input class="inp" id="m-name" placeholder="مثل: راوتر TP-Link · كيبل Cat6 · فايبر 4 كور" value="${esc(it?.name || '')}"></div>
      <div class="two">
        <div><label class="f">سعر البيع (د.ع) <span class="req">*</span></label><input class="inp num" type="number" min="0" step="any" id="m-price" value="${it?.price ?? ''}"></div>
        <div><label class="f">الوحدة</label><select class="inp" id="m-unit">${unitOpts.map(u => `<option ${(it?.unit || 'قطعة') === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
      </div>
      <div class="two">
        <div><label class="f">الصنف</label><select class="inp" id="m-cat">${db().categories.map(c => `<option value="${c.id}" ${catSel === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div><label class="f">حدّ النواقص</label><input class="inp num" type="number" min="0" id="m-min" placeholder="${st().lowStock}" value="${it?.minStock ?? ''}"></div>
      </div>
      ${it ? `<div class="box"><h4>الكلفة والمخزون</h4>
        <div class="two">
          <div><label class="f">كلفة الوحدة (د.ع)</label><input class="inp num" type="number" min="0" step="any" id="m-cost" value="${it.cost}"></div>
          <div><label class="f">الكمّية الحالية (جرد)</label><input class="inp num" type="number" step="any" id="m-stock" value="${it.stock}"></div>
        </div>
        <div class="hint">لإضافة بضاعة جديدة استعمل زر "إدخال" حتى تُحسب الكلفة بالمتوسّط.</div></div>` : `
      <div class="box"><h4>المخزون الافتتاحيّ (اختياري)</h4>
        <div class="two">
          <div><label class="f">الكمّية</label><input class="inp num" type="number" min="0" step="any" id="m-qty"></div>
          <div><label class="f">كلفة الوحدة (د.ع)</label><input class="inp num" type="number" min="0" step="any" id="m-cost"></div>
        </div>
        <div class="hint">الكلفة = ما دفعته أنت للوحدة — منها يُحسب ربح كلّ بيع.</div></div>`}
      <div class="two">
        <div><label class="f">الرمز</label><input class="inp num" id="m-code" value="${esc(it?.code || '')}"><div class="hint">اختياري — باركود أو رقم</div></div>
        <div><label class="f">ملاحظة</label><input class="inp" id="m-note" value="${esc(it?.note || '')}"><div class="hint">اختياري</div></div>
      </div>`,
    foot: `<button class="btn pri big" data-act="save-item" data-id="${it?.id || ''}">${ic(it ? 'check' : 'plus')}${it ? 'حفظ التعديل' : 'إضافة المادّة'}</button>`,
    onMount: (r) => {
      $$('input:not([type=file])', r).forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') $('[data-act=save-item]').click(); }));
      $('#m-img', r).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { pendingImg = await compressImage(f); setPreview(pendingImg); }
        catch { toast('تعذّر قراءة الصورة', 'err'); }
        e.target.value = '';
      };
      $('#m-img-del', r).onclick = () => { pendingImg = null; setPreview(null); };
    },
  });
}
function saveItem(id) {
  const name = $('#m-name').value.trim(), price = $('#m-price').value;
  if (!name) return toast('اكتب اسم المادّة', 'err');
  if (price === '' || +price < 0) return toast('اكتب سعر البيع', 'err');
  const code = $('#m-code').value.trim();
  if (code && db().items.some(i => i.code === code && i.id !== id)) return toast('هذا الرمز مستعمل لمادّة أخرى', 'err');
  const it = Store.upsertItem({
    id: id || undefined, name, price, code, note: $('#m-note').value.trim(),
    unit: $('#m-unit').value, categoryId: $('#m-cat').value, minStock: $('#m-min').value,
    cost: $('#m-cost').value, qty: $('#m-qty')?.value, stock: $('#m-stock')?.value,
  });
  if (pendingImg !== undefined && !Store.setImage(it.id, pendingImg)) toast('مساحة التخزين ممتلئة — ما انحفظت الصورة', 'err');
  closeModal(); toast(id ? 'تم حفظ التعديل' : 'تمت إضافة المادّة'); render();
}

function restockModal(id) {
  const it = db().items.find(i => i.id === id);
  modal({
    icon: 'boxIn', color: 'c-blue', title: 'إدخال بضاعة', sub: `${esc(it.name)} — المتوفّر ${qtyFmt(it.stock)} ${esc(it.unit)}`,
    body: `<div class="two">
        <div><label class="f">الكمّية المُضافة (${esc(it.unit)}) <span class="req">*</span></label><input class="inp num" type="number" min="0" step="any" id="r-qty"></div>
        <div><label class="f">كلفة الوحدة (د.ع)</label><input class="inp num" type="number" min="0" step="any" id="r-cost" value="${it.cost}"></div>
      </div>
      <div><label class="f">ملاحظة</label><input class="inp" id="r-note" placeholder="مثل: اسم المورّد أو رقم الفاتورة"></div>
      <div class="hint">الكلفة الجديدة تُدمج مع القديمة بالمتوسّط المرجّح.</div>`,
    foot: `<button class="btn pri big" data-act="save-restock" data-id="${id}">${ic('check')}إدخال</button>`,
  });
}
function custModal(id, fromPos) {
  const c = id ? db().customers.find(x => x.id === id) : null;
  modal({
    icon: 'users', color: 'c-violet', title: c ? 'تعديل مشترك' : 'مشترك جديد',
    body: `<div><label class="f">الاسم <span class="req">*</span></label><input class="inp" id="c-name" value="${esc(c?.name || '')}"></div>
      <div class="two">
        <div><label class="f">الهاتف</label><input class="inp num" id="c-phone" value="${esc(c?.phone || '')}" placeholder="07xxxxxxxxx"></div>
        <div><label class="f">ملاحظة</label><input class="inp" id="c-note" value="${esc(c?.note || '')}" placeholder="المنطقة / رقم الاشتراك"></div>
      </div>`,
    foot: `<button class="btn pri big" data-act="save-cust" data-id="${c?.id || ''}" data-from="${fromPos ? 'pos' : ''}">${ic('check')}حفظ</button>`,
  });
}
function payModal(id) {
  const c = db().customers.find(x => x.id === id), d = Store.customerDebt(id);
  modal({
    icon: 'hand', color: 'c-green', title: 'تسديد دين', sub: `${esc(c.name)} — الدين الحالي ${moneyTxt(d)}`,
    body: `<div><label class="f">المبلغ المُسدَّد (د.ع) <span class="req">*</span></label><input class="inp num" type="number" min="0" id="p-amt" value="${d}"></div>
      <div><label class="f">ملاحظة</label><input class="inp" id="p-note"></div>`,
    foot: `<button class="btn pri big" data-act="save-pay" data-id="${id}">${ic('check')}تسجيل التسديد</button>`,
  });
}
function statementModal(id) {
  const c = db().customers.find(x => x.id === id);
  const rows = [
    ...db().sales.filter(s => s.customerId === id).map(s => ({ date: s.date, desc: `وصل #${s.no} — ${s.items.map(l => l.name).join('، ')}`, debit: s.total, credit: s.paid, saleId: s.id })),
    ...db().payments.filter(p => p.customerId === id).map(p => ({ date: p.date, desc: 'تسديد' + (p.note ? ' — ' + p.note : ''), debit: 0, credit: p.amount, payId: p.id })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  let bal = 0;
  modal({
    icon: 'eye', color: 'c-violet', title: 'كشف حساب', sub: `${esc(c.name)}${c.phone ? ' — ' + esc(c.phone) : ''}`, wide: true,
    body: rows.length ? `<div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>التاريخ</th><th>البيان</th><th>عليه</th><th>دفع</th><th>الرصيد</th><th></th></tr></thead>
      <tbody>${rows.map(r => { bal += r.debit - r.credit; return `<tr>
        <td class="small num">${showDate(r.date)}</td><td class="small">${esc(r.desc)}</td>
        <td>${r.debit ? money(r.debit) : '—'}</td><td class="t-green">${r.credit ? money(r.credit) : '—'}</td>
        <td class="strong ${bal > 0 ? 't-amber' : ''}">${money(bal)}</td>
        <td>${r.payId ? `<button class="icon-btn red" title="حذف التسديد" data-act="del-pay" data-id="${r.payId}" data-cust="${id}">${ic('trash')}</button>` : `<button class="icon-btn" data-act="receipt" data-id="${r.saleId}">${ic('receipt')}</button>`}</td>
      </tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">لا توجد حركات</div>',
    foot: Store.customerDebt(id) > 0 ? `<button class="btn pri" data-act="pay-debt" data-id="${id}">${ic('hand')}تسديد</button>` : '',
  });
}

/* --- الوصل --- */
function receiptHTML(s) {
  const o = st(), rest = s.total - s.paid;
  return `<div class="receipt" dir="rtl">
    <h2>${esc(o.shopName)}</h2>
    ${o.address ? `<div class="c">${esc(o.address)}</div>` : ''}${o.phone ? `<div class="c num">${esc(o.phone)}</div>` : ''}
    <hr><div class="c">رقم الوصل</div><div class="big-no num">${s.no}</div>
    <div class="tot n"><span class="num">${showDate(s.date)}</span><span>${showTime(s.date)}</span></div>
    ${s.customerName ? `<div>المشترك: <b>${esc(s.customerName)}</b></div>` : ''}
    <hr>
    <table><thead><tr><th>المادّة</th><th>الكمّية</th><th class="l">المبلغ</th></tr></thead>
    <tbody>${s.items.map(l => `<tr><td>${esc(l.name)}<br><small class="num">${nf.format(l.price)}</small></td><td><span class="num">${qtyFmt(l.qty)}</span> ${esc(l.unit)}</td><td class="l num">${nf.format(Math.round(l.qty * l.price))}</td></tr>`).join('')}</tbody></table>
    <hr>
    ${s.discount ? `<div class="tot n"><span>المجموع</span><span>${moneyTxt(s.subtotal)}</span></div><div class="tot n"><span>خصم</span><span>${moneyTxt(s.discount)}</span></div>` : ''}
    <div class="tot" style="font-size:16px"><span>الصافي</span><span>${moneyTxt(s.total)}</span></div>
    <div class="tot n"><span>المدفوع</span><span>${moneyTxt(s.paid)}</span></div>
    ${s.received > s.total ? `<div class="tot n"><span>المستلم</span><span>${moneyTxt(s.received)}</span></div><div class="tot n"><span>الباقي للزبون</span><span>${moneyTxt(s.received - s.total)}</span></div>` : ''}
    ${rest > 0 ? `<div class="tot"><span>الباقي (دين)</span><span>${moneyTxt(rest)}</span></div>` : ''}
    <hr><div class="c">${esc(o.footer)}</div></div>`;
}
function showReceipt(id) {
  const s = db().sales.find(x => x.id === id); if (!s) return;
  modal({
    icon: 'receipt', title: `وصل رقم ${s.no}`, sub: `${showDate(s.date)} — ${showTime(s.date)}`, body: receiptHTML(s),
    foot: `<button class="btn pri big" data-act="print" data-id="${id}">${ic('print')}طباعة</button><button class="btn big" data-act="close">إغلاق</button>`,
  });
}
function printSale(id) { $('#print-area').innerHTML = receiptHTML(db().sales.find(x => x.id === id)); window.print(); }

function confirmBox(text, onYes, yesLabel = 'تأكيد') {
  modal({
    icon: 'alert', color: 'c-red', title: 'تأكيد', body: `<div style="line-height:1.8">${text}</div>`,
    foot: `<button class="btn danger big" id="yes">${ic('check')}${yesLabel}</button><button class="btn big" data-act="close">إلغاء</button>`,
    onMount: (r) => { $('#yes', r).onclick = () => { closeModal(); onYes(); }; },
  });
}
function toast(msg, type = '') {
  const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3500);
}

/* =================================================================
   الأحداث
   ================================================================= */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id;
  if (a === 'close-bg' && e.target !== el) return;
  switch (a) {
    case 'go': go(el.dataset.page); break;
    case 'refresh': render(); toast('تم التحديث'); break;
    case 'period': setPeriod(el.dataset.k); render(); break;
    case 'close': case 'close-bg': closeModal(); break;

    case 'pos-cat': S.posCat = id; render(); break;
    case 'add': addToCart(id); break;
    case 'qty': {
      const i = +el.dataset.idx, l = S.cart[i];
      if (+el.dataset.d > 0) addToCart(l.itemId, 1);
      else { l.qty = Store.round(l.qty - 1); if (l.qty <= 0) S.cart.splice(i, 1); renderCart(); renderProducts(); }
      break;
    }
    case 'clear-cart': Object.assign(S, { cart: [], discount: 0, received: '' }); renderCart(); renderProducts(); break;
    case 'pay': S.payType = el.dataset.k; renderCart(); break;
    case 'recv': S.received = el.dataset.v; renderCart(); break;
    case 'checkout': checkout(); break;

    case 'receipt': showReceipt(id); break;
    case 'print': printSale(id); break;
    case 'del-sale': {
      const s = db().sales.find(x => x.id === id);
      confirmBox(`إلغاء الوصل رقم <b>${s.no}</b> بمبلغ ${moneyTxt(s.total)}؟<br><span class="small muted">تُرجَع الكمّيات للمخزون ويُلغى الدين المرتبط به.</span>`,
        () => { Store.deleteSale(id); toast('تم إلغاء البيع'); render(); }, 'إلغاء البيع');
      break;
    }

    case 'new-item': itemModal(); break;
    case 'edit-item': itemModal(id); break;
    case 'save-item': saveItem(id); break;
    case 'restock': restockModal(id); break;
    case 'save-restock': {
      const q = +$('#r-qty').value; if (!(q > 0)) return toast('اكتب الكمّية', 'err');
      const it = db().items.find(i => i.id === id);
      Store.addStock(id, q, $('#r-cost').value === '' ? it.cost : +$('#r-cost').value, $('#r-note').value.trim() || 'إدخال مخزون');
      closeModal(); toast('تم إدخال البضاعة'); render(); break;
    }
    case 'del-item': {
      const it = db().items.find(i => i.id === id);
      confirmBox(`حذف المادّة <b>${esc(it.name)}</b>؟<br><span class="small muted">المبيعات السابقة تبقى محفوظة.</span>`, () => { Store.deleteItem(id); S.cart = S.cart.filter(l => l.itemId !== id); toast('تم الحذف'); render(); }, 'حذف');
      break;
    }
    case 'seed':
      if (db().items.length && !confirm('ستُضاف مواد تجريبية فوق موادّك الحالية. متابعة؟')) return;
      Store.seedDemo(); toast('تمت إضافة مواد تجريبية — عدّل الأسعار حسب أسعارك'); render(); break;

    case 'new-cust': custModal(null, el.dataset.from === 'pos'); break;
    case 'edit-cust': custModal(id); break;
    case 'save-cust': {
      const name = $('#c-name').value.trim(); if (!name) return toast('اكتب اسم المشترك', 'err');
      const c = Store.upsertCustomer({ id: id || undefined, name, phone: $('#c-phone').value.trim(), note: $('#c-note').value.trim() });
      closeModal(); toast('تم الحفظ');
      if (el.dataset.from === 'pos' && c) S.customerId = c.id;
      render(); break;
    }
    case 'del-cust': {
      const c = db().customers.find(x => x.id === id), d = Store.customerDebt(id);
      if (d > 0) return toast(`لا يمكن حذف مشترك عليه دين (${moneyTxt(d)})`, 'err');
      confirmBox(`حذف المشترك <b>${esc(c.name)}</b>؟`, () => { Store.deleteCustomer(id); toast('تم الحذف'); render(); }, 'حذف');
      break;
    }
    case 'pay-debt': payModal(id); break;
    case 'save-pay': {
      const amt = +$('#p-amt').value; if (!(amt > 0)) return toast('اكتب المبلغ', 'err');
      Store.addPayment(id, amt, $('#p-note').value.trim()); closeModal(); toast('تم تسجيل التسديد'); render(); break;
    }
    case 'statement': statementModal(id); break;
    case 'del-pay': { const cust = el.dataset.cust; confirmBox('حذف هذا التسديد؟', () => { Store.deletePayment(id); render(); statementModal(cust); }, 'حذف'); break; }

    case 'save-settings':
      Store.updateSettings({
        shopName: $('#s-name').value.trim() || 'المكتب الوطني للإنترنت', phone: $('#s-phone').value.trim(),
        address: $('#s-addr').value.trim(), footer: $('#s-foot').value.trim(),
        lowStock: Math.max(0, +$('#s-low').value || 0), autoPrint: $('#s-print').checked,
      });
      toast('تم الحفظ'); render(); break;
    case 'add-cat': Store.upsertCategory({ name: 'صنف جديد' }); render(); setTimeout(() => { const l = $$('[data-cat]').pop(); l.focus(); l.select(); }, 20); break;
    case 'del-cat':
      if (db().items.some(i => i.categoryId === id)) return toast('لا يمكن حذف صنف فيه مواد', 'err');
      Store.deleteCategory(id); render(); break;
    case 'export': {
      const blob = new Blob([Store.exportJSON(true)], { type: 'application/json' });
      const a2 = document.createElement('a'); a2.href = URL.createObjectURL(blob);
      a2.download = `watani-pos-backup-${ymd(new Date())}.json`; a2.click(); URL.revokeObjectURL(a2.href);
      toast('تم تنزيل النسخة الاحتياطية'); break;
    }
    case 'import': $('#import-file').click(); break;
    case 'reset':
      confirmBox('مسح <b>كل</b> البيانات بهذا الجهاز؟<br><span class="small t-red">إذا المزامنة مفعّلة، البيانات ترجع من GitHub. لا يمكن التراجع — خذ نسخة احتياطية أولاً.</span>',
        () => { Store.reset(); S.cart = []; toast('تم مسح البيانات'); render(); }, 'مسح الكل');
      break;

    case 'sync':
      if (!Sync.enabled()) { go('settings'); toast('فعّل المزامنة من هنا', 'warn'); break; }
      Sync.syncNow().then(ok => ok ? toast('تمت المزامنة') : ok === false && toast(Sync.status.msg, Sync.status.state === 'offline' ? 'warn' : 'err'));
      break;
    case 'sync-save': syncSave(el); break;
    case 'sync-off': Sync.disconnect(); toast('تم قطع المزامنة بهذا الجهاز'); render(); break;
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'F2') { e.preventDefault(); if (S.page !== 'pos') go('pos'); else $('#pos-search')?.focus(); }
  if (e.key === 'F9' && S.page === 'pos' && !modalOpen()) { e.preventDefault(); checkout(); }
});
window.addEventListener('hashchange', () => { const p = location.hash.slice(1); if (p in PAGES && p !== S.page) go(p); });

/* --- تحديث الواجهة عند وصول بيانات من جهاز آخر --- */
Store.onChange((src) => {
  if (src !== 'remote') { renderRail(); return; }
  S.cart = S.cart.filter(l => db().items.some(i => i.id === l.itemId));
  if (modalOpen()) return renderRail();
  const a = document.activeElement;
  const typing = a && (a.tagName === 'INPUT' || a.tagName === 'SELECT');
  if (S.page === 'pos') { renderRail(); renderProducts(); if (!(typing && $('#cart')?.contains(a))) renderCart(); }
  else if (typing && a.id) rerenderKeep(a.id);
  else if (!typing) render();
});
Sync.onStatus(() => { renderRail(); if (S.page === 'settings' && !modalOpen() && !(document.activeElement?.tagName === 'INPUT')) render(); });

render();
Sync.start();
})();
