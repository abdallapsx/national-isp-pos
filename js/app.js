/* ===== المكتب الوطني للإنترنت — واجهة الكاشير ===== */
(() => {
'use strict';

// رقم نسخة النظام — يتغيّر مع كل تحديث (bump-version.sh)
const APP_VERSION = '1.1';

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
const time12 = (d, sec) => { let h = d.getHours(); const ap = h < 12 ? 'ص' : 'م'; h = h % 12 || 12; return `${h}:${pad(d.getMinutes())}${sec ? ':' + pad(d.getSeconds()) : ''} ${ap}`; };
const showTime = (iso) => time12(new Date(iso));
const ago = (t) => {
  if (!t) return 'لم تتم بعد';
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'الآن'; if (s < 3600) return `قبل ${Math.round(s / 60)} دقيقة`; if (s < 86400) return `قبل ${Math.round(s / 3600)} ساعة`;
  return `${showDate(new Date(t).toISOString())} ${time12(new Date(t))}`;
};
const db = () => Store.db;
const st = () => db().settings;
const can = (p) => Auth.can(p);
const me = () => Auth.user();
const cat = (id) => db().categories.find(c => c.id === id);
const catName = (id) => cat(id)?.name || 'بدون صنف';
const catIdx = (id) => Math.max(0, db().categories.findIndex(c => c.id === id)) % 6;
const lowLimit = (it) => it.minStock ?? st().lowStock;
const devName = (id) => db().devices.find(d => d.id === id)?.name || '';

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
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/>',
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
  cctv: '<path d="M16.75 12h3.632a1 1 0 0 1 .894 1.447l-2.034 4.069a1 1 0 0 1-1.708.134l-2.124-2.97"/><path d="M17.106 9.053a1 1 0 0 1 .447 1.341l-3.106 6.211a1 1 0 0 1-1.342.447L3.61 12.3a2.92 2.92 0 0 1-1.3-3.91L3.69 5.6a2.92 2.92 0 0 1 3.92-1.3z"/><path d="M2 19h3.76a2 2 0 0 0 1.8-1.1L9 15"/><path d="M2 21v-4"/><path d="M7 9h.01"/>',
  receiptOut: '<path d="M12 2v6"/><path d="m15 5-3 3-3-3"/><rect width="20" height="14" x="2" y="8" rx="2"/><path d="M6 13h12M6 17h8"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  user: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  tower: '<path d="M4.9 16.1C1 12.2 1 5.8 4.9 1.9"/><path d="M7.8 4.7a6.14 6.14 0 0 0-.8 7.5"/><circle cx="12" cy="9" r="2"/><path d="M16.2 4.8c2 2 2.26 5.11.8 7.47"/><path d="M19.1 1.9a9.96 9.96 0 0 1 0 14.1"/><path d="M9.5 18h5"/><path d="m8 22 4-11 4 11"/>',
  cal: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  grip: '<circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/>',
  move: '<path d="M12 2v20M2 12h20"/><path d="m15 19-3 3-3-3M19 9l3 3-3 3M5 9l-3 3 3 3M9 5l3-3 3 3"/>',
  alR: '<path d="M21 6H3M21 12H9M21 18H7"/>', alC: '<path d="M21 6H3M17 12H7M19 18H5"/>', alL: '<path d="M21 6H3M15 12H3M17 18H3"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>', chevL: '<path d="m15 18-6-6 6-6"/>',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24">${P[n] || P.tag}</svg>`;
const CAT_ICONS = [['router', 'راوتر'], ['cable', 'كيبل'], ['zap', 'فايبر'], ['plug', 'محوّل'], ['wifi', 'وايرلس'], ['cctv', 'كاميرا'], ['monitor', 'شاشة'], ['phone', 'موبايل'], ['box', 'صندوق'], ['tag', 'عام']];
const itemIcon = (it) => it?.icon || cat(it?.categoryId)?.icon || 'pkg';

function thumb(it, cls = 'thumb') {
  const src = it && Store.image(it.id);
  if (src) return cls === 'img' ? `<span class="img"><img src="${src}" alt="" loading="lazy"></span>` : `<img class="${cls}" src="${src}" alt="">`;
  return `<span class="${cls} ph-${catIdx(it?.categoryId)}">${ic(itemIcon(it))}</span>`;
}
const logoHTML = () => st().logo ? `<img src="${st().logo}" alt="">` : ic('wifi');

/* ---------------- إعدادات الطابعة (لكل جهاز) ---------------- */
const PR_KEY = 'watani_printer';
const PR_DEF = { paper: '80', copies: 1, autoPrint: false };
let PR; try { PR = Object.assign({ ...PR_DEF }, JSON.parse(localStorage.getItem(PR_KEY)) || {}); } catch { PR = { ...PR_DEF }; }
const savePR = () => localStorage.setItem(PR_KEY, JSON.stringify(PR));

/* ---------------- الصفحات ---------------- */
const PAGES = {
  pos:       { t: 'الكاشير', s: '', i: 'store', nav: 'الكاشير', ok: () => can('sell') },
  sales:     { t: 'المبيعات', s: 'بيعٌ نقداً أو على دين المشترك، وربح كلّ بيع', i: 'cart', nav: 'المبيعات', ok: () => true },
  items:     { t: 'المواد والمخزون', s: 'الراوترات، الكيبلات، الفايبر، المحوّلات والكاميرات', i: 'layers', nav: 'المخزون', ok: () => true },
  customers: { t: 'المشتركين والديون', s: 'ديون المشتركين وتسديداتهم وكشف حساب كلّ مشترك', i: 'users', nav: 'المشتركين', ok: () => true },
  expenses:  { t: 'المصاريف', s: 'إيجار الأبراج والمحل، الرواتب، الكهرباء — وصافي الربح', i: 'receiptOut', nav: 'المصاريف', ok: () => can('expenses') },
  cameras:   { t: 'كاميرات المراقبة', s: 'مواقع التركيب، أجهزة DVR/NVR، العناوين والحسابات', i: 'cctv', nav: 'الكاميرات', ok: () => can('cameras') },
  printer:   { t: 'الطابعة', s: 'إعدادات طابعة الكاشير لهذا الجهاز — حجم الورق والخط والطباعة التلقائية', i: 'print', nav: 'الطابعة', ok: () => true },
  admin:     { t: 'لوحة المدير', s: 'المستخدمين والصلاحيات، والأجهزة المتصلة', i: 'shield', nav: 'المدير', ok: () => Auth.isAdmin() },
  settings:  { t: 'الإعدادات', s: 'بيانات المكتب والشعار، الأصناف، المزامنة، الإشعارات والنسخ الاحتياطي', i: 'sliders', nav: 'الإعدادات', ok: () => can('settings') },
};
const firstPage = () => Object.keys(PAGES).find(k => PAGES[k].ok()) || 'sales';
const S = {
  page: (location.hash.slice(1) in PAGES) ? location.hash.slice(1) : 'pos',
  period: 'today', from: ymd(new Date()), to: ymd(new Date()), saleSearch: '',
  itemSearch: '', itemCat: '', lowOnly: false,
  posSearch: '', posCat: '',
  cart: [], discount: 0, payType: 'cash', paidPartial: '', received: '', customerId: '', custName: '', custPhone: '',
  custSearch: '', camSearch: '', expCat: '', expTab: 'overview', expMonth: '', arrange: false,
};

const PERIODS = [['today', 'اليوم'], ['yesterday', 'أمس'], ['7d', 'آخر 7 أيام'], ['month', 'هذا الشهر'], ['lastMonth', 'الشهر الماضي'], ['30d', 'آخر 30 يوم'], ['90d', 'آخر 3 أشهر'], ['year', 'هذه السنة']];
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
  if (k === 'year') f = d(y, 0, 1);
  S.period = k; S.from = ymd(f); S.to = ymd(t);
}
const inRange = (iso) => { const v = ymd(new Date(iso)); return v >= S.from && v <= S.to; };
const periodPanel = () => `
  <div class="panel">
    <div class="chips">${PERIODS.map(([k, l]) => `<button class="chip ${S.period === k ? 'on' : ''}" data-act="period" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="range">
      <div><label class="f">من</label>${dateField('from', S.from)}</div>
      <div><label class="f">إلى</label>${dateField('to', S.to)}</div>
    </div>
  </div>`;
function bindPeriod() {
  $('#from').onchange = (e) => { const d = normDate(e.target.value); if (d) { S.from = d; S.period = ''; render(); } };
  $('#to').onchange = (e) => { const d = normDate(e.target.value); if (d) { S.to = d; S.period = ''; render(); } };
}

/* =================================================================
   تسجيل الدخول
   ================================================================= */
function showLogin(msg = '') {
  $('#shell').hidden = true; closeModal();
  document.title = `${st().shopName} — تسجيل الدخول`;
  $('#login-root').innerHTML = `
    <div class="login">
      <form class="login-card" id="login-form" autocomplete="on">
        <div class="lg">${logoHTML()}</div>
        <h1>${esc(st().shopName)}</h1>
        <p>سجّل دخولك للمتابعة</p>
        <div><label class="f">اسم المستخدم</label><input class="inp num" id="l-user" autocomplete="username" autocapitalize="off" spellcheck="false" required></div>
        <div><label class="f">كلمة المرور</label>
          <div class="pass-wrap"><input class="inp num" type="password" id="l-pass" autocomplete="current-password" required>
          <button type="button" class="icon-btn" id="l-eye" tabindex="-1">${ic('eye')}</button></div></div>
        <div class="login-err" id="l-err">${esc(msg)}</div>
        <button class="pay-btn" type="submit">${ic('key')}دخول</button>
        <div class="ver-login num">v${APP_VERSION}</div>
      </form>
    </div>`;
  $('#l-eye').onclick = () => { const p = $('#l-pass'); p.type = p.type === 'password' ? 'text' : 'password'; $('#l-eye').innerHTML = ic(p.type === 'password' ? 'eye' : 'eyeOff'); };
  $('#login-form').onsubmit = async (e) => {
    e.preventDefault();
    const b = $('button[type=submit]', e.target); b.disabled = true;
    try {
      await Auth.login($('#l-user').value, $('#l-pass').value);
      $('#login-root').innerHTML = '';
      start();
      if (Auth.usingDefaultPassword()) toast('غيّر كلمة مرور المدير من لوحة المدير', 'warn');
    } catch (err) { $('#l-err').textContent = err.message; b.disabled = false; $('#l-pass').select(); }
  };
  setTimeout(() => $('#l-user')?.focus(), 50);
}
/* =================================================================
   الدخول عبر كوكل (Firebase)
   ================================================================= */
function authShell(inner) {
  $('#shell').hidden = true; closeModal();
  document.title = `${st().shopName} — تسجيل الدخول`;
  $('#login-root').innerHTML = `<div class="login"><div class="login-card">
    <div class="lg">${logoHTML()}</div><h1>${esc(st().shopName)}</h1>${inner}<div class="ver-login num">v${APP_VERSION}</div></div></div>`;
}
function showSplash(msg, err) {
  authShell(`<p>${esc(msg)}</p>${err ? `<button class="pay-btn" onclick="location.reload()">${ic('refresh')}إعادة المحاولة</button>` : '<div class="spinner"></div>'}`);
}
// داخل تطبيق الأندرويد: كوكل يمنع الدخول بحسابه من داخل التطبيقات، فنستعمل الإيميل
const IN_APP = /WataniApp/.test(navigator.userAgent) && !!window.Android;
const googleBtn0 = `<button type="button" class="g-btn" id="g-btn"><svg viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>المتابعة بحساب كوكل</button>`;
const googleBtn = IN_APP ? `<div class="hint" style="margin:0;text-align:center">بالتطبيق: ادخل بالإيميل وكلمة المرور. إذا حسابك مسوّى بكوكل، اضغط "نسيت كلمة المرور" وسوّيله كلمة مرور.</div>` : googleBtn0;
function showFbLogin(mode = 'login', msg = '') {
  const tabs = `<div class="seg" style="width:100%;margin:0"><button class="${mode === 'login' ? 'on' : ''}" data-mode="login" style="flex:1;justify-content:center">دخول</button><button class="${mode === 'signup' ? 'on' : ''}" data-mode="signup" style="flex:1;justify-content:center">إنشاء حساب</button></div>`;
  const pass = (id, ac) => `<div class="pass-wrap"><input class="inp num" type="password" id="${id}" autocomplete="${ac}" required minlength="6"><button type="button" class="icon-btn" data-eye="${id}" tabindex="-1">${ic('eye')}</button></div>`;
  authShell(mode === 'reset' ? `
    <p>نرسلك رابط على الإيميل تغيّر بيه كلمة المرور</p>
    <form id="fb-form" class="grid">
      <div><label class="f">الإيميل</label><input class="inp num" type="email" id="f-email" autocomplete="email" required></div>
      <div class="login-err" id="l-err">${esc(msg)}</div>
      <button class="pay-btn" type="submit">${ic('key')}إرسال الرابط</button>
      <button type="button" class="link-btn" data-mode="login">رجوع للدخول</button>
    </form>` : `
    ${tabs}
    ${googleBtn}
    <div class="or"><span>أو بالإيميل</span></div>
    <form id="fb-form" class="grid" autocomplete="on">
      ${mode === 'signup' ? `<div><label class="f">الاسم</label><input class="inp" id="f-name" autocomplete="name" required></div>` : ''}
      <div><label class="f">الإيميل</label><input class="inp num" type="email" id="f-email" autocomplete="email" required></div>
      <div><label class="f">كلمة المرور</label>${pass('f-pass', mode === 'signup' ? 'new-password' : 'current-password')}</div>
      ${mode === 'signup' ? `<div><label class="f">تأكيد كلمة المرور</label>${pass('f-pass2', 'new-password')}</div><div class="hint" style="margin:0">بعد إنشاء الحساب، المدير لازم يوافق عليه قبل ما تكدر تدخل.</div>` : ''}
      <div class="login-err" id="l-err">${esc(msg)}</div>
      <button class="pay-btn" type="submit">${ic(mode === 'signup' ? 'user' : 'key')}${mode === 'signup' ? 'إنشاء الحساب' : 'دخول'}</button>
      ${mode === 'login' ? `<button type="button" class="link-btn" data-mode="reset">نسيت كلمة المرور؟</button>` : ''}
    </form>`);
  const root = $('#login-root'), err = (m) => { $('#l-err').textContent = m; };
  $$('[data-mode]', root).forEach(b => b.onclick = () => showFbLogin(b.dataset.mode));
  $$('[data-eye]', root).forEach(b => b.onclick = () => { const p = $('#' + b.dataset.eye); p.type = p.type === 'password' ? 'text' : 'password'; b.innerHTML = ic(p.type === 'password' ? 'eye' : 'eyeOff'); });
  const gb = $('#g-btn');
  if (gb) gb.onclick = async () => { gb.disabled = true; err(''); try { await FB.loginGoogle(); } catch (e) { err(e.message); gb.disabled = false; } };
  $('#fb-form').onsubmit = async (e) => {
    e.preventDefault();
    const b = $('button[type=submit]', e.target); b.disabled = true; err('');
    const email = $('#f-email').value;
    try {
      if (mode === 'reset') { await FB.resetPassword(email); err(''); toast('تم الإرسال — افتح الإيميل (وتأكد من البريد المزعج Spam)'); showFbLogin('login'); return; }
      if (mode === 'signup') {
        if ($('#f-pass').value !== $('#f-pass2').value) throw new Error('كلمتا المرور غير متطابقتين');
        S.pendingName = $('#f-name').value.trim();
        await FB.signup(S.pendingName, email, $('#f-pass').value);
      } else await FB.loginEmail(email, $('#f-pass').value);
    } catch (x) { err(x.message); b.disabled = false; }
  };
  setTimeout(() => $('#login-root input')?.focus(), 50);
}
async function fbRoute(u) {
  if (!u) { FB.stopSync(); S.cart = []; return showFbLogin('login', S.fbMsg || ''); }
  S.fbMsg = '';
  showSplash('جارٍ التحقّق من الحساب…');
  let r;
  try { r = await FB.resolveMember(u); } catch (e) { return showSplash(e.message, true); }
  if (r.state === 'noshop') return authShell(`
    <p>أوّل مرّة — ما كو متجر مسجّل بعد. أنت راح تكون <b>المدير</b>.</p>
    <div class="kv"><span>الحساب</span><b class="mono">${esc(u.email)}</b></div>
    <button class="pay-btn" id="mk-shop">${ic('shield')}إنشاء المتجر وتفعيلي كمدير</button>
    <button class="link-btn" id="fb-out">تسجيل خروج</button>`), bindAuthBtns(async () => { await FB.createShop(st().shopName); fbRoute(u); });
  if (r.state === 'none') {
    if (S.pendingName !== undefined) { try { await FB.requestJoin(S.pendingName || u.displayName); } catch (e) { return showSplash(e.message, true); } delete S.pendingName; return fbRoute(u); }
    return authShell(`
      <p>حسابك (<span class="mono">${esc(u.email)}</span>) غير مسجّل بالمتجر.</p>
      <div><label class="f">اسمك</label><input class="inp" id="j-name" value="${esc(u.displayName || '')}"></div>
      <button class="pay-btn" id="mk-join">${ic('user')}إرسال طلب انضمام للمدير</button>
      <button class="link-btn" id="fb-out">تسجيل خروج</button>`), bindAuthBtns(null, async () => { await FB.requestJoin($('#j-name').value.trim()); fbRoute(u); });
  }
  if (r.state === 'pending') {
    authShell(`
      <div class="wait-ico">${ic('cal')}</div>
      <p><b>طلبك وصل للمدير</b><br>بس يوافق عليه، تدخل للنظام تلقائياً.</p>
      <div class="kv"><span>الحساب</span><b class="mono">${esc(u.email)}</b></div>
      <button class="link-btn" id="fb-out">تسجيل خروج</button>`);
    bindAuthBtns();
    FB.watchMember((m) => { if (m && m.status === 'active') fbRoute(u); else if (m && m.status !== 'pending') fbRoute(u); });
    return;
  }
  if (r.state !== 'active') {
    authShell(`<p class="t-red"><b>${r.state === 'rejected' ? 'المدير رفض طلب الانضمام' : 'حسابك موقوف'}</b></p><p>راجع المدير.</p><button class="link-btn" id="fb-out">تسجيل خروج</button>`);
    return bindAuthBtns();
  }
  $('#login-root').innerHTML = '';
  FB.watchMember((m) => {
    if (!m || m.status !== 'active') { S.fbMsg = 'تم إيقاف حسابك من المدير'; FB.logout(); return; }
    if (!$('#shell').hidden && !modalOpen()) render();
  });
  start();
  FB.startSync();
}
function bindAuthBtns(onShop, onJoin) {
  const o = $('#fb-out'); if (o) o.onclick = () => FB.logout();
  const s = $('#mk-shop'); if (s && onShop) s.onclick = async () => { s.disabled = true; try { await onShop(); } catch (e) { toast(e.message, 'err'); s.disabled = false; } };
  const j = $('#mk-join'); if (j && onJoin) j.onclick = async () => { j.disabled = true; try { await onJoin(); } catch (e) { toast(e.message, 'err'); j.disabled = false; } };
}

/* --- لوحة المدير: الأعضاء (Firebase) --- */
function membersPanel() {
  const ms = [...FB.members].sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || (a.name || '').localeCompare(b.name || '', 'ar'));
  const pend = ms.filter(m => m.status === 'pending');
  const badge = (m) => m.status === 'pending' ? '<span class="badge c-amber">بانتظار الموافقة</span>' : m.status === 'active' ? '<span class="badge c-green">فعّال</span>' : m.status === 'rejected' ? '<span class="badge c-red">مرفوض</span>' : '<span class="badge c-red">موقوف</span>';
  return `
    ${pend.length ? `<div class="banner">${ic('bell')}<span><b class="num">${pend.length}</b> طلب انضمام جديد بانتظار موافقتك</span></div>` : ''}
    <div class="panel">
      <div class="section-title"><h3>${ic('users')}الحسابات (كوكل / إيميل)</h3><span class="small muted">أي شخص يسوي حساب من صفحة الدخول يطلع هنا وتوافق عليه</span></div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>الشخص</th><th>النوع</th><th>الصلاحيات</th><th>الحالة</th><th></th></tr></thead>
        <tbody>${ms.map(m => `<tr ${m.status === 'pending' ? 'class="pend-row"' : ''}>
          <td><div class="namecell"><span class="thumb ${m.role === 'admin' ? 'c-brand' : 'c-violet'}">${ic(m.role === 'admin' ? 'shield' : 'user')}</span><div><div class="strong">${esc(m.name || '')}${m.uid === FB.member?.uid ? ' <span class="small muted">(أنت)</span>' : ''}</div><div class="small muted mono">${esc(m.email || '')}</div></div></div></td>
          <td>${m.role === 'admin' ? '<span class="badge c-brand">مدير</span>' : '<span class="badge c-violet">موظّف</span>'}</td>
          <td class="small muted" style="max-width:320px">${m.role === 'admin' ? 'كل الصلاحيات' : (m.perms || []).map(p => (Auth.PERMS.find(x => x[0] === p) || [, p])[1]).join('، ') || '—'}</td>
          <td>${badge(m)}</td>
          <td><div class="acts">
            ${m.status === 'pending' ? `<button class="btn sm pri" data-act="mem-edit" data-id="${m.uid}" data-approve="1">${ic('check')}موافقة</button><button class="btn sm danger" data-act="mem-reject" data-id="${m.uid}">رفض</button>` : ''}
            ${m.status !== 'pending' && m.uid !== FB.member?.uid ? `<button class="icon-btn" title="تعديل" data-act="mem-edit" data-id="${m.uid}">${ic('edit')}</button>` : ''}
            ${m.email ? `<button class="icon-btn" title="إرسال رابط تغيير كلمة المرور" data-act="mem-reset" data-id="${m.uid}">${ic('key')}</button>` : ''}
            ${m.uid !== FB.member?.uid ? `<button class="icon-btn red" title="حذف" data-act="mem-del" data-id="${m.uid}">${ic('trash')}</button>` : ''}
          </div></td>
        </tr>`).join('') || '<tr><td colspan="5" class="muted">لا يوجد</td></tr>'}</tbody></table></div>
    </div>`;
}
function memberModal(uid, approve) {
  const m = FB.members.find(x => x.uid === uid); if (!m) return;
  const perms = m.status === 'pending' ? Auth.EMPLOYEE_DEFAULT : (m.perms || []);
  modal({
    icon: 'user', color: 'c-violet', title: approve ? 'الموافقة على حساب' : 'تعديل الحساب', sub: `${esc(m.name || '')} — <span class="mono">${esc(m.email || '')}</span>`, wide: true,
    body: `
      <div class="two">
        <div><label class="f">الاسم الظاهر</label><input class="inp" id="m-nm" value="${esc(m.name || '')}"></div>
        <div><label class="f">النوع</label><select class="inp" id="u-role"><option value="employee" ${m.role !== 'admin' ? 'selected' : ''}>موظّف</option><option value="admin" ${m.role === 'admin' ? 'selected' : ''}>مدير (كل الصلاحيات)</option></select></div>
      </div>
      <div id="u-perms" ${m.role === 'admin' ? 'hidden' : ''}>
        <label class="f">الصلاحيات</label>
        <div class="perm-grid">${Auth.PERMS.map(([k, l]) => `<label><input type="checkbox" value="${k}" ${perms.includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div>
      </div>
      ${approve ? '' : `<label class="switch"><input type="checkbox" id="u-active" ${m.status === 'active' ? 'checked' : ''}><span class="tr"></span>الحساب فعّال</label>`}`,
    foot: `<button class="btn pri big" data-act="mem-save" data-id="${uid}" data-approve="${approve ? 1 : ''}">${ic('check')}${approve ? 'موافقة وتفعيل' : 'حفظ'}</button>`,
    onMount: (r) => { $('#u-role', r).onchange = (e) => { $('#u-perms').hidden = e.target.value === 'admin'; }; },
  });
}

/* --- الإعدادات: لوحة Firebase --- */
function fbPanel() {
  const on = FB.enabled(), s = FB.status;
  return `<div class="panel fb-panel">
    <div class="section-title"><h3><span class="fb-logo">${ic('cloud')}</span>حساب كوكل (Firebase)</h3>
      ${on ? `<span class="badge ${s.state === 'ok' ? 'c-green' : s.state === 'error' ? 'c-red' : 'c-amber'}">${esc(s.msg)}</span>` : '<span class="badge c-amber">غير مربوط</span>'}</div>
    ${on ? `<div class="grid">
      <div class="kv"><span>المشروع</span><b class="mono">${esc(FB.config.projectId)}</b></div>
      <div class="kv"><span>الحساب الحالي</span><b class="mono">${esc(FB.member?.email || '')}</b></div>
      <div class="kv"><span>آخر حفظ</span><b>${ago(s.at)}</b></div>
      <div class="hint">كل المواد والمبيعات والديون والمصاريف والصور تنحفظ بـ Firestore مال هذا المشروع، وتتزامن فوراً لكل الأجهزة. الصلاحيات محمية بقواعد السيرفر.</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="sync">${ic('refresh')}مزامنة الآن</button>
      ${Auth.isAdmin() && !window.FIREBASE_CONFIG?.apiKey ? `<button class="btn danger" data-act="fb-unlink">فصل هذا الجهاز عن Firebase</button>` : ''}</div>
    </div>` : `<div class="grid">
      <p class="small muted" style="margin:0;line-height:1.8">اربط النظام بمشروع Firebase مجاني بحسابك بكوكل: حسابات حقيقية (إيميل أو كوكل)، الموظّف يسوي حساب وأنت توافق، والبيانات محفوظة بسيرفرات كوكل.</p>
      <ol class="steps">
        <li>ادخل <b class="mono">console.firebase.google.com</b> ← <b>Add project</b> ← سمّه <b class="mono">watani-pos</b>.</li>
        <li><b>Build ← Authentication ← Get started</b> ← فعّل <b>Email/Password</b> و <b>Google</b>.</li>
        <li><b>Authentication ← Settings ← Authorized domains ← Add domain</b>: <b class="mono">abdallapsx.github.io</b></li>
        <li><b>Build ← Firestore Database ← Create database</b> (اختار أقرب موقع، Production mode).</li>
        <li><b>Firestore ← Rules</b>: الصق محتوى ملف <b class="mono">firestore.rules</b> من الـ repo واضغط <b>Publish</b>.</li>
        <li><b>Project settings ← Your apps ← Web (&lt;/&gt;)</b> ← سجّل التطبيق وانسخ <b class="mono">firebaseConfig</b> والصقه هنا.</li>
      </ol>
      <textarea class="inp mono" id="fb-cfg" rows="7" placeholder="const firebaseConfig = {&#10;  apiKey: &quot;…&quot;,&#10;  authDomain: &quot;…&quot;,&#10;  projectId: &quot;…&quot;,&#10;  …&#10;};"></textarea>
      <button class="btn pri" data-act="fb-link">${ic('key')}ربط وإعادة تشغيل</button>
      <div class="hint">بعد الربط تسجّل دخول بحسابك بكوكل وتصير المدير، وموادّك الحالية تنرفع تلقائياً. دزّلي الإعداد حتى أثبّته بالكود وكل الأجهزة تشتغل عليه بدون لصق.</div>
    </div>`}
  </div>`;
}

function start() {
  $('#shell').hidden = false;
  if (!PAGES[S.page].ok()) S.page = firstPage();
  Sync.setWho(() => me()?.username || '');
  if (can('expenses')) Store.ensureDues();
  render();
  Sync.start();
}
function logout() { S.cart = []; if (Auth.fbMode()) { FB.logout(); return; } Auth.logout(); showLogin(); }

/* =================================================================
   الشريط الجانبي
   ================================================================= */
function renderRail() {
  if ($('#shell').hidden) return;
  const low = db().items.filter(i => i.stock <= lowLimit(i)).length;
  const ss = Auth.fbMode() ? FB.status : Sync.status, u = me();
  $('#rail').innerHTML = `
    <div class="logo" title="${esc(st().shopName)}">${logoHTML()}</div>
    ${Object.entries(PAGES).filter(([, p]) => p.ok()).map(([k, p]) => `<button class="nav ${S.page === k ? 'on' : ''}" data-act="go" data-page="${k}">${ic(p.i)}${p.nav}${k === 'items' && low ? `<span class="dot num">${low}</span>` : ''}${k === 'expenses' && unpaidDues().length ? `<span class="dot num">${unpaidDues().length}</span>` : ''}</button>`).join('')}
    <div class="grow"></div>
    ${(() => { const n = overdueList().length; return `<button class="nav bell ${n ? 'ring' : ''}" data-act="alerts" title="المشتركين المتأخرين بالدفع">${ic('bell')}التنبيهات${n ? `<span class="dot num">${n}</span>` : ''}</button>`; })()}
    <div class="me-card" title="${esc(u?.username || '')}">
      <span class="av">${esc((u?.name || '?').trim().charAt(0))}</span>
      <b>${esc(u?.name || '')}</b>
      <small>${u?.role === 'admin' ? 'مدير' : 'كاشير'}</small><small class="mono" title="${esc(u?.username || '')}">${Auth.fbMode() ? esc(u?.username || '') : '@' + esc(u?.username || '')}</small>
      <div style="display:flex;gap:4px"><button class="me-out" data-act="my-account" title="حسابي">${ic('user')}حسابي</button><button class="me-out" data-act="logout">${ic('logout')}خروج</button></div>
    </div>
    <button class="sync-pill ${ss.state}" data-act="sync" title="${esc(ss.msg)}"><span class="led"></span><span>${syncLabel(ss)}</span></button>
    <div class="clock" id="clock"></div>
    <div class="ver num" title="نسخة النظام">v${APP_VERSION}</div>`;
  tick();
}
const syncLabel = (s) => ({ off: 'بدون مزامنة', ok: 'متزامن', busy: 'جارٍ…', pending: 'بانتظار', error: 'خطأ', offline: 'بدون نت' }[s.state] || '');
function tick() {
  const c = $('#clock'); if (!c) return;
  const d = new Date();
  c.innerHTML = `<b class="num">${time12(d, true)}</b><span class="num">${showDate(d.toISOString())}</span>`;
  // بداية يوم جديد: رقم الفاتورة يرجع من الأوّل
  const day = d.toDateString();
  if (tick.day && tick.day !== day && S.page === 'pos') renderCart();
  tick.day = day;
}
setInterval(tick, 1000);

/* ---------------- ديون المشتركين: توزيع التسديدات على الوصولات + المتأخرين ---------------- */
function custLedger(id) {
  const sales = db().sales.filter(s => s.customerId === id).sort((a, b) => a.date.localeCompare(b.date));
  const rem = new Map(sales.map(s => [s.id, s.total - s.paid]));
  let pool = 0;
  db().payments.filter(p => p.customerId === id).forEach(p => {
    if (p.saleId && rem.has(p.saleId)) { const r = rem.get(p.saleId), use = Math.max(0, Math.min(r, p.amount)); rem.set(p.saleId, r - use); pool += p.amount - use; }
    else pool += p.amount;
  });
  sales.forEach(s => { const r = rem.get(s.id); if (r > 0 && pool > 0) { const use = Math.min(r, pool); rem.set(s.id, r - use); pool -= use; } });
  const open = sales.filter(s => rem.get(s.id) > 0);
  const days = open[0] ? Math.floor((Date.now() - new Date(open[0].date)) / 86400000) : 0;
  return { rem, open, days, debt: Store.customerDebt(id) };
}
function overdueList() {
  const lim = +st().debtDays || 15;
  return db().customers.map(c => ({ c, ...custLedger(c.id) })).filter(x => x.debt > 0 && x.days >= lim).sort((a, b) => b.days - a.days);
}
const waPhone = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('07') ? '964' + d.slice(1) : d.startsWith('7') && d.length === 10 ? '964' + d : d; };
function alertsModal() {
  const lim = +st().debtDays || 15, list = overdueList();
  modal({
    icon: 'bell', color: 'c-red', title: 'تنبيهات الديون', sub: `مشتركين ما دفعوا من ${lim} يوم أو أكثر`, wide: true,
    body: `
      ${can('settings') ? `<div class="alert-set"><span>نبّهني إذا تأخّر المشترك أكثر من</span><input class="inp num" type="number" min="1" max="365" id="debt-days" value="${lim}"><span>يوم</span><button class="btn sm pri" data-act="save-debt-days">${ic('check')}حفظ</button></div>` : ''}
      ${list.length ? `<div class="dues">${list.map(x => {
        const msg = encodeURIComponent(`مرحباً ${x.c.name}، نذكّرك بوجود مبلغ ${moneyTxt(x.debt)} مستحقّ لـ ${st().shopName}. شكراً لتعاملك معنا.`);
        return `<div class="due k-red">
          <span class="due-ico">${ic('alert')}</span>
          <div class="due-b"><b>${esc(x.c.name)}</b><span>${x.c.phone ? `<a class="num" href="tel:${esc(x.c.phone)}">${esc(x.c.phone)}</a> · ` : ''}أقدم وصل غير مسدّد قبل <b class="num t-red">${x.days}</b> يوم</span></div>
          <div class="due-amt t-amber">${money(x.debt)}</div>
          ${x.c.phone ? `<a class="btn sm" href="https://wa.me/${waPhone(x.c.phone)}?text=${msg}" target="_blank" rel="noopener">واتساب</a>` : '<span></span>'}
          <div style="display:flex;gap:4px"><button class="icon-btn" title="كشف حساب" data-act="statement" data-id="${x.c.id}">${ic('eye')}</button>${can('collect') ? `<button class="btn sm pri" data-act="pay-debt" data-id="${x.c.id}">${ic('hand')}تسديد</button>` : ''}</div>
        </div>`;
      }).join('')}</div>` : `<div class="empty"><div class="ring">${ic('check')}</div>ما كو مشتركين متأخرين — كلشي تمام</div>`}`,
  });
}

function render() {
  if (!me()) return showLogin();
  if (!PAGES[S.page].ok()) S.page = firstPage();
  document.title = `${st().shopName} — ${PAGES[S.page].t}`;
  renderRail();
  VIEWS[S.page]($('#view'));
}
function go(page) {
  if (!PAGES[page]?.ok()) return toast('ما عندك صلاحية لهذا القسم', 'err');
  S.page = page; history.replaceState(null, '', '#' + page); render();
  $('#view').scrollTop = 0; window.scrollTo(0, 0);
  if (page === 'pos' && matchMedia('(min-width:901px)').matches) setTimeout(() => $('#pos-search')?.focus(), 30);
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
function rerenderKeep(id) {
  const el = document.getElementById(id); const p = el?.selectionStart;
  render();
  const n = document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch {} }
}

/* ---------------- سحب وترتيب (يشتغل بالماوس واللمس) ---------------- */
function makeSortable(container, sel, onDone, { handle, enabled = () => true, scroller } = {}) {
  let drag = null;
  container.addEventListener('pointerdown', (e) => {
    if (!enabled() || e.button > 0) return;
    if (handle && !e.target.closest(handle)) return;
    const el = e.target.closest(sel); if (!el || !container.contains(el)) return;
    if (!handle && e.target.closest('input,select,textarea,a')) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    drag = { el, offX: e.clientX - r.left, offY: e.clientY - r.top, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId };
    el.classList.add('dragging');
    document.body.classList.add('is-dragging');
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
  function place() {
    const el = drag.el;
    el.style.transform = '';
    const r = el.getBoundingClientRect();
    el.style.transform = `translate(${drag.x - drag.offX - r.left}px, ${drag.y - drag.offY - r.top}px) scale(1.04)`;
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    drag.x = e.clientX; drag.y = e.clientY;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
    drag.moved = true;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const tgt = under && under.closest(sel);
    if (tgt && tgt !== drag.el && container.contains(tgt)) {
      const all = [...container.querySelectorAll(sel)];
      if (all.indexOf(drag.el) < all.indexOf(tgt)) tgt.after(drag.el); else tgt.before(drag.el);
    }
    // تمرير تلقائي قرب الحافّات
    const sc = scroller || container.closest('.prod-scroll,.main') || document.scrollingElement;
    const sr = sc.getBoundingClientRect ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    const top = Math.max(sr.top, 0), bottom = Math.min(sr.bottom, innerHeight);
    if (e.clientY < top + 60) sc.scrollBy(0, -14); else if (e.clientY > bottom - 60) sc.scrollBy(0, 14);
    place();
  }
  function up() {
    if (!drag) return;
    const el = drag.el, moved = drag.moved;
    el.classList.remove('dragging'); el.style.transform = '';
    document.body.classList.remove('is-dragging');
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    drag = null;
    if (moved) onDone([...container.querySelectorAll(sel)].map(x => x.dataset.id || x.dataset.rid));
  }
}

/* ---------------- حقل تاريخ بأرقام إنكليزية (بدل حقل المتصفّح) ---------------- */
const normDate = (v) => {
  const m = String(v || '').trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/);
  return m ? `${m[1]}-${pad(+m[2])}-${pad(+m[3])}` : '';
};
const showDay = (v) => (v ? v.replace(/-/g, '/') : '');
const dateField = (id, value, ph = 'YYYY/MM/DD') => `<div class="dp"><input class="inp num dp-inp" id="${id}" value="${showDay(value)}" placeholder="${ph}" inputmode="numeric" autocomplete="off">${ic('cal')}</div>`;
const getDate = (id) => normDate($('#' + id)?.value);
const WEEK = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
let dpState = null;
function openDP(inp) {
  closeDP();
  const cur = normDate(inp.value) || ymd(new Date());
  const [y, m] = cur.split('-').map(Number);
  dpState = { inp, y, m: m - 1 };
  const pop = document.createElement('div'); pop.className = 'dp-pop'; pop.id = 'dp-pop';
  document.body.appendChild(pop);
  drawDP();
  const r = inp.getBoundingClientRect(), w = 280;
  pop.style.top = Math.min(r.bottom + 6 + scrollY, scrollY + innerHeight - 330) + 'px';
  pop.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + scrollX + 'px';
}
function drawDP() {
  const { y, m, inp } = dpState, sel = normDate(inp.value), today = ymd(new Date());
  const first = new Date(y, m, 1), start = (first.getDay() + 1) % 7, days = new Date(y, m + 1, 0).getDate();
  const cells = Array.from({ length: start }, () => '<span></span>').concat(Array.from({ length: days }, (_, i) => {
    const d = `${y}-${pad(m + 1)}-${pad(i + 1)}`;
    return `<button type="button" data-dpd="${d}" class="${d === sel ? 'on' : ''} ${d === today ? 'today' : ''}">${i + 1}</button>`;
  }));
  $('#dp-pop').innerHTML = `
    <div class="dp-h"><button type="button" data-dpm="-1">${ic('chevR')}</button><b>${MONTHS[m]} <span class="num">${y}</span></b><button type="button" data-dpm="1">${ic('chevL')}</button></div>
    <div class="dp-w">${WEEK.map(w => `<span>${w}</span>`).join('')}</div>
    <div class="dp-g num">${cells.join('')}</div>
    <div class="dp-f"><button type="button" data-dpd="${today}">اليوم</button><button type="button" data-dpx="1">إغلاق</button></div>`;
}
function closeDP() { $('#dp-pop')?.remove(); dpState = null; }
function setDP(v) {
  const inp = dpState.inp; inp.value = showDay(v); closeDP();
  inp.dispatchEvent(new Event('change', { bubbles: true }));
}
document.addEventListener('click', (e) => {
  const pop = $('#dp-pop');
  if (e.target.closest('.dp-inp')) { e.stopPropagation(); return openDP(e.target.closest('.dp-inp')); }
  if (pop && pop.contains(e.target)) {
    e.stopPropagation(); e.preventDefault();
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dpm) { dpState.m += +b.dataset.dpm; if (dpState.m < 0) { dpState.m = 11; dpState.y--; } if (dpState.m > 11) { dpState.m = 0; dpState.y++; } drawDP(); }
    if (b.dataset.dpd) setDP(b.dataset.dpd);
    if (b.dataset.dpx) closeDP();
    return;
  }
  if (pop) closeDP();
}, true);
document.addEventListener('change', (e) => {
  if (e.target.classList?.contains('dp-inp')) { const n = normDate(e.target.value); if (n) e.target.value = showDay(n); }
}, true);

/* ---------------- وضع ترتيب المواد بالكاشير ---------------- */
const itemSort = (a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || catIdx(a.categoryId) - catIdx(b.categoryId) || a.name.localeCompare(b.name, 'ar');
function saveVisibleOrder(visibleIds) {
  const global = [...db().items].sort(itemSort).map(i => i.id);
  const vis = new Set(visibleIds);
  const slots = global.map((id, i) => vis.has(id) ? i : -1).filter(i => i >= 0);
  slots.forEach((slot, j) => { global[slot] = visibleIds[j]; });
  Store.setOrder(global);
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
          <div class="shop"><b>${esc(st().shopName)}</b><span>${esc(me().name)}</span></div>
          <div class="search">${ic('scan')}<input class="inp" id="pos-search" placeholder="ابحث باسم المادّة أو امسح الباركود ثم Enter" value="${esc(S.posSearch)}" autocomplete="off" enterkeyhint="search"></div>
          ${can('items') ? `<button class="btn ${S.arrange ? 'pri' : ''}" data-act="arrange" title="ترتيب أماكن المواد">${ic(S.arrange ? 'check' : 'move')}${S.arrange ? 'تم' : 'ترتيب'}</button>` : ''}
          ${can('items') && can('prices') && !S.arrange ? `<button class="btn" data-act="new-item" title="مادّة جديدة">${ic('plus')}مادّة</button>` : ''}
        </div>
        ${S.arrange ? `<div class="arrange-bar">${ic('move')}<span>اسحب أي مادّة وحطّها بالمكان اللي تريده — الترتيب ينحفظ ويتغيّر بكل الأجهزة</span><button class="btn sm" data-act="arrange-reset">${ic('undo')}ترتيب تلقائي</button></div>` : ''}
        <div class="cats">
          <button class="cat ${!S.posCat ? 'on' : ''}" data-act="pos-cat" data-id="">${ic('grid')}الكل<span class="n num">${db().items.length}</span></button>
          ${db().categories.map(c => `<button class="cat ${S.posCat === c.id ? 'on' : ''}" data-act="pos-cat" data-id="${c.id}">${ic(c.icon)}${esc(c.name)}<span class="n num">${counts[c.id] || 0}</span></button>`).join('')}
        </div>
        <div class="prod-scroll" id="prod-grid"></div>
      </section>
      <aside class="cart" id="cart"></aside>
    </div>
    <button class="cart-fab" id="cart-fab" data-act="to-cart"></button>`;
  renderProducts(); renderCart();
  // بالموبايل: زر الفاتورة العائم يختفي لمّا توصل للفاتورة نفسها
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([en]) => { const f = $('#cart-fab'); if (f) f.classList.toggle('away', en.isIntersecting); }, { threshold: 0.05 });
    io.observe($('#cart'));
  }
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
    .sort(itemSort);
}
function renderProducts() {
  const g = $('#prod-grid'); if (!g) return;
  if (!db().items.length) {
    g.innerHTML = `<div class="empty"><div class="ring">${ic('pkg')}</div><div>لا توجد مواد بعد</div>
      ${can('items') && can('prices') ? `<div style="margin-top:12px;display:flex;gap:8px;justify-content:center"><button class="btn pri" data-act="new-item">${ic('plus')}إضافة مادّة</button><button class="btn" data-act="seed">تحميل أمثلة</button></div>` : ''}</div>`;
    return;
  }
  const list = posFiltered(), pen = can('items') && !S.arrange;
  g.innerHTML = list.length ? `<div class="products ${S.arrange ? 'arranging' : ''}" id="prod-list">${list.map(i => {
    const inCart = S.cart.find(l => l.itemId === i.id)?.qty || 0;
    const left = Store.round(i.stock - inCart);
    const cls = left <= 0 ? 'zero' : left <= lowLimit(i) ? 'low' : '';
    return `<div class="prod ${left <= 0 && !inCart && !S.arrange ? 'out' : ''} ${inCart ? 'in-cart' : ''}" role="button" tabindex="0" data-act="add" data-id="${i.id}">
      ${thumb(i, 'img')}
      <span class="stk ${cls}"><span class="num">${qtyFmt(left)}</span> ${esc(i.unit)}</span>
      ${inCart ? `<span class="inc num">${qtyFmt(inCart)}</span>` : ''}
      ${pen ? `<button class="pen" data-act="edit-item" data-id="${i.id}" title="تعديل الصورة والأيقونة">${ic('edit')}</button>` : ''}
      <span class="body"><span class="nm">${esc(i.name)}</span><span class="pr">${money(i.price)} <small>/ ${esc(i.unit)}</small></span></span>
    </div>`;
  }).join('')}</div>` : `<div class="empty">لا نتائج</div>`;
  const pl = $('#prod-list');
  if (pl) makeSortable(pl, '.prod', (ids) => { saveVisibleOrder(ids); toast('تم حفظ الترتيب'); }, { enabled: () => S.arrange, scroller: g });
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
  const disc = can('discount') ? Math.min(+S.discount || 0, sub) : 0;
  const total = Math.round(sub - disc);
  const paid = S.payType === 'cash' ? total : S.payType === 'debt' ? 0 : Math.min(+S.paidPartial || 0, total);
  return { sub, disc, total, paid, rest: total - paid };
}

function renderCart() {
  const c = $('#cart'); if (!c) return;
  const t = cartTotals();
  if (!can('debtSale') && S.payType !== 'cash') S.payType = 'cash';
  const custs = [...db().customers].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const prevDebt = S.customerId ? Store.customerDebt(S.customerId) : 0;
  const change = S.payType === 'cash' && +S.received > 0 ? +S.received - t.total : null;
  const quick = [5000, 10000, 25000, 50000].filter(v => v >= t.total).slice(0, 3);
  const editPrice = can('discount');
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
        ${can('customers') ? `<button class="btn" data-act="new-cust" data-from="pos" title="مشترك جديد">${ic('plus')}</button>` : ''}
      </div>
      ${(() => { const cu = S.customerId && db().customers.find(x => x.id === S.customerId); return `<div class="cust-info">
        <div class="ci">${ic('user')}<input class="inp" id="c-in-name" placeholder="اسم الزبون" value="${esc(cu ? cu.name : S.custName)}" ${cu ? 'readonly' : ''} autocomplete="off"></div>
        <div class="ci">${ic('phone')}<input class="inp num" type="tel" id="c-in-phone" placeholder="رقم الهاتف" value="${esc(cu ? cu.phone || '' : S.custPhone)}" ${cu ? 'readonly' : ''} autocomplete="off"></div>
      </div>`; })()}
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
            <div class="sub">${editPrice ? `<input class="inp num" type="number" inputmode="decimal" min="0" step="any" value="${l.price}" data-line-price="${idx}" title="السعر">` : money(l.price)} / ${esc(it.unit)}</div>
          </div>
          <div class="rt">
            <div class="qty">
              <button data-act="qty" data-idx="${idx}" data-d="1">${ic('plus')}</button>
              <input class="inp num" type="number" inputmode="decimal" min="0" step="any" value="${l.qty}" data-line-qty="${idx}">
              <button data-act="qty" data-idx="${idx}" data-d="-1">${ic(l.qty <= 1 ? 'trash' : 'minus')}</button>
            </div>
            <div class="line-total">${money(l.qty * l.price)}</div>
          </div>
        </div>`;
      }).join('') : `<div class="cart-empty"><div class="ring">${ic('cart')}</div><div>اضغط على مادّة لإضافتها للفاتورة</div></div>`}
    </div>

    <div class="cart-f">
      <div class="row"><span class="muted">المجموع <span class="small">(${S.cart.length} مادّة)</span></span><b>${money(t.sub)}</b></div>
      ${editPrice ? `<div class="row"><span class="muted">خصم</span><input class="inp num" type="number" inputmode="numeric" min="0" id="discount" value="${S.discount || ''}" placeholder="0"></div>` : ''}
      <div class="grand"><span class="strong">الصافي</span><b><span class="num">${nf.format(t.total)}</span> <small style="font-size:14px">د.ع</small></b></div>

      ${can('debtSale') ? `<div class="pay-type">
        <button class="${S.payType === 'cash' ? 'on' : ''}" data-act="pay" data-k="cash">${ic('wallet')}نقداً</button>
        <button class="debt ${S.payType === 'debt' ? 'on' : ''}" data-act="pay" data-k="debt">${ic('coins')}دين</button>
        <button class="part ${S.payType === 'partial' ? 'on' : ''}" data-act="pay" data-k="partial">${ic('hand')}جزئي</button>
      </div>` : ''}

      ${S.payType === 'cash' && S.cart.length ? `
        <div class="row"><span class="muted">المبلغ المستلم</span><input class="inp num" type="number" inputmode="numeric" min="0" id="received" value="${S.received}" placeholder="${t.total}"></div>
        <div class="quick"><button data-act="recv" data-v="${t.total}">بالضبط</button>${quick.map(v => `<button data-act="recv" data-v="${v}" class="num">${nf.format(v)}</button>`).join('')}</div>
        ${change != null ? `<div class="row"><span class="muted">الباقي للزبون</span><b class="${change < 0 ? 't-red' : 't-green'}">${change < 0 ? 'ناقص ' : ''}${moneyTxt(Math.abs(change))}</b></div>` : ''}` : ''}
      ${S.payType === 'partial' ? `<div class="row"><span class="muted">المدفوع الآن</span><input class="inp num" type="number" inputmode="numeric" min="0" id="paid-partial" value="${S.paidPartial}"></div><div class="hint" style="margin:0">الباقي ${moneyTxt(t.rest)} يُسجَّل ديناً على المشترك</div>` : ''}
      ${S.payType === 'debt' ? `<div class="hint t-amber" style="margin:0">المبلغ كاملاً يُسجَّل ديناً على المشترك</div>` : ''}

      <button class="pay-btn" data-act="checkout" ${S.cart.length ? '' : 'disabled'}>${ic('check')}${S.payType === 'cash' ? 'دفع' : 'حفظ'}${PR.autoPrint ? ' وطباعة' : ''} <kbd>F9</kbd></button>
    </div>`;

  const fab = $('#cart-fab');
  if (fab) { fab.hidden = !S.cart.length; fab.innerHTML = `<span>${ic('receipt')} الفاتورة (${S.cart.length})</span><span>${moneyTxt(t.total)}</span>`; }

  $$('[data-line-qty]', c).forEach(inp => inp.onchange = () => {
    const i = +inp.dataset.lineQty, l = S.cart[i], it = db().items.find(x => x.id === l.itemId);
    const q = +inp.value;
    if (!(q > 0)) S.cart.splice(i, 1);
    else if (q > it.stock) { toast(`المتوفّر ${qtyFmt(it.stock)} ${it.unit} فقط`, 'warn'); l.qty = it.stock; }
    else l.qty = q;
    renderCart(); renderProducts();
  });
  $$('[data-line-price]', c).forEach(inp => inp.onchange = () => { S.cart[+inp.dataset.linePrice].price = Math.max(0, +inp.value || 0); renderCart(); });
  const dc = $('#discount'); if (dc) dc.onchange = (e) => { S.discount = Math.max(0, +e.target.value || 0); renderCart(); };
  $('#cust-sel').onchange = (e) => { S.customerId = e.target.value; renderCart(); };
  $('#c-in-name').oninput = (e) => { if (!S.customerId) S.custName = e.target.value; };
  $('#c-in-phone').oninput = (e) => { if (!S.customerId) S.custPhone = e.target.value; };
  const rc = $('#received'); if (rc) rc.onchange = (e) => { S.received = e.target.value; renderCart(); };
  const pp = $('#paid-partial'); if (pp) pp.onchange = (e) => { S.paidPartial = e.target.value; renderCart(); };
}

const payLabel = (s) => s.total - s.paid <= 0 ? 'نقداً' : s.paid > 0 ? 'جزئي' : 'دين';
function checkout() {
  if (!can('sell')) return;
  const t = cartTotals();
  if (!S.cart.length) return;
  if (S.payType !== 'cash' && !S.customerId) {
    // بيع بالدين لزبون مكتوب اسمه: ينضاف كمشترك تلقائياً
    if (!S.custName.trim()) return toast('اختر المشترك أو اكتب اسم الزبون للبيع بالدين', 'err');
    const ex = db().customers.find(c => c.name.trim() === S.custName.trim() && (!S.custPhone || c.phone === S.custPhone.trim()));
    S.customerId = (ex || Store.upsertCustomer({ name: S.custName.trim(), phone: S.custPhone.trim(), note: '' })).id;
  }
  try {
    const sale = Store.createSale({
      lines: S.cart.map(l => ({ itemId: l.itemId, qty: l.qty, price: can('discount') ? l.price : db().items.find(i => i.id === l.itemId).price })),
      discount: t.disc, customerId: S.customerId, paid: t.paid, received: S.payType === 'cash' ? +S.received || 0 : 0,
      user: me().username, device: Sync.deviceId, customerName: S.custName.trim(), customerPhone: S.custPhone.trim(),
    });
    Object.assign(S, { cart: [], discount: 0, payType: 'cash', paidPartial: '', received: '', customerId: '', custName: '', custPhone: '' });
    render();
    toast(`تم البيع — وصل رقم ${sale.no}`);
    if (st().notify.onSale) Notify.remote(`🛒 بيع جديد #${sale.no} — ${moneyTxt(sale.total)}`,
      `${payLabel(sale)}${sale.customerName ? ' · ' + sale.customerName : ''}\n${sale.items.map(l => `${l.name} × ${qtyFmt(l.qty)}`).join('\n')}\n👤 ${me().name} · 💻 ${Sync.deviceName()}`, ['shopping_cart']);
    if (PR.autoPrint) printSale(sale.id); else showReceipt(sale.id);
  } catch (e) { toast(e.message, 'err'); }
}

/* =================================================================
   المبيعات
   ================================================================= */
function viewSales(v) {
  const sales = db().sales.filter(s => inRange(s.date)).sort((a, b) => b.date.localeCompare(a.date));
  const q = S.saleSearch.trim();
  const list = q ? sales.filter(s => String(s.no) === q || s.customerName.includes(q) || (s.customerPhone || '').includes(q) || (s.user || '').includes(q) || s.items.some(l => l.name.toLowerCase().includes(q.toLowerCase()))) : sales;
  const total = sales.reduce((a, s) => a + s.total, 0);
  const cost = sales.reduce((a, s) => a + Store.saleCost(s), 0);
  const cashSales = sales.reduce((a, s) => a + s.paid, 0);
  const collected = db().payments.filter(p => inRange(p.date)).reduce((a, p) => a + p.amount, 0);
  const debt = sales.reduce((a, s) => a + (s.total - s.paid), 0);
  const exp = paidOutflows(S.from, S.to).reduce((a, x) => a + x.amount, 0);
  const rep = can('reports');

  v.innerHTML = `<div class="page">
    ${pageHead('sales', `<button class="btn" data-act="refresh">${ic('refresh')}تحديث</button>${can('sell') ? `<button class="btn pri" data-act="go" data-page="pos">${ic('plus')}بيع جديد</button>` : ''}`)}
    ${periodPanel()}
    <div class="grid stats" style="margin-top:12px">
      ${stat('المبيعات', 'cart', 'c-brand', money(total), `<span class="num">${sales.length}</span> بيع`)}
      ${rep ? stat('ربح المبيعات', 'trend', 'c-green', money(total - cost), `الكلفة ${moneyTxt(cost)}`) : ''}
      ${rep ? stat('صافي الربح', 'wallet', total - cost - exp >= 0 ? 'c-green' : 'c-red', money(total - cost - exp), `بعد المصاريف ${moneyTxt(exp)}`) : ''}
      ${stat('نقداً', 'wallet', 'c-blue', money(cashSales + collected), collected ? `منها تسديد ديون ${moneyTxt(collected)}` : 'يدخل الصندوق')}
      ${stat('بيع بالدين', 'coins', 'c-amber', money(debt), 'على المشتركين')}
    </div>
    ${sales.length ? `
    <div class="panel">
      <div class="toolbar"><div class="search grow">${ic('search')}<input class="inp" id="sale-search" placeholder="بحث برقم الوصل، المشترك، الموظف أو المادّة" value="${esc(S.saleSearch)}"></div></div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>#</th><th>التاريخ</th><th>المشترك</th><th>المواد</th><th>المجموع</th>${rep ? '<th>الربح</th>' : ''}<th>الدفع</th><th>الموظف</th><th></th></tr></thead>
        <tbody>${list.map(saleRow).join('') || `<tr><td colspan="9" class="muted">لا نتائج</td></tr>`}</tbody>
      </table></div>
      <div class="sale-cards">${list.map(saleCard).join('') || '<div class="empty">لا نتائج</div>'}</div>
    </div>` : `<div style="margin-top:12px">${empty('cart', 'لا مبيعات في هذه الفترة')}</div>`}
  </div>`;
  bindPeriod();
  const ss = $('#sale-search'); if (ss) ss.oninput = (e) => { S.saleSearch = e.target.value; rerenderKeep('sale-search'); };
}
function payBadge(s) {
  const rest = s.total - s.paid;
  if (rest <= 0) return `<span class="badge c-blue">نقداً</span>`;
  if (s.paid > 0) return `<span class="badge c-violet">جزئي</span>`;
  return `<span class="badge c-amber">دين</span>`;
}
// بطاقة بيع كاملة (للموبايل وتطبيق الأندرويد)
function saleCard(s) {
  const rest = s.customerId ? (custLedger(s.customerId).rem.get(s.id) || 0) : Math.max(0, s.total - s.paid);
  const type = s.total - s.paid <= 0 ? ['نقداً', 'c-blue'] : s.paid > 0 ? ['جزئي', 'c-violet'] : ['دين', 'c-amber'];
  const state = rest > 0 ? `<span class="st-chip ${s.paid > 0 || rest < s.total - s.paid ? 'no' : 'late'}">باقي ${moneyTxt(rest)}</span>` : `<span class="st-chip ok">${ic('check')}مسدّد</span>`;
  return `<div class="scard">
    <div class="scard-h">
      <div class="scard-no"><small>وصل</small><b class="num">#${s.no}</b></div>
      <div class="scard-dt"><span class="num">${showDate(s.date)}</span><span>${showTime(s.date)}</span></div>
      <span class="badge ${type[1]}">${type[0]}</span>
    </div>
    <div class="scard-meta">
      <span>${ic('user')}${esc(Auth.nameOf(s.user) || '—')}</span>
      ${s.customerName ? `<span>${ic('users')}${esc(s.customerName)}${s.customerPhone ? ` · <a class="num" href="tel:${esc(s.customerPhone)}">${esc(s.customerPhone)}</a>` : ''}</span>` : '<span class="muted">زبون نقدي</span>'}
    </div>
    <div class="scard-items">${s.items.map(l => `<div><span>${esc(l.name)}</span><span class="muted" style="white-space:nowrap"><span class="num">${qtyFmt(l.qty)}</span> ${esc(l.unit)} × <span class="num">${nf.format(l.price)}</span></span></div>`).join('')}</div>
    <div class="scard-tot">
      <div><small>الإجمالي</small><b>${money(s.total)}</b>${s.discount ? `<small class="muted">خصم ${moneyTxt(s.discount)}</small>` : ''}</div>
      <div class="scard-st"><small>الحالة</small>${state}</div>
    </div>
    <div class="scard-acts">
      <button class="btn" data-act="receipt" data-id="${s.id}">${ic('eye')}عرض</button>
      <button class="btn pri" data-act="print" data-id="${s.id}">${ic('print')}طباعة</button>
      ${can('removeDebt') ? `<button class="btn danger" data-act="del-sale" data-id="${s.id}">${ic('trash')}إلغاء</button>` : ''}
    </div>
  </div>`;
}
function saleRow(s) {
  const p = Store.saleProfit(s);
  return `<tr>
    <td class="num strong">${s.no}</td>
    <td><div class="num">${showDate(s.date)}</div><div class="small muted">${showTime(s.date)}</div></td>
    <td>${s.customerName ? `<div>${esc(s.customerName)}</div>` : '<span class="muted">زبون نقدي</span>'}${s.customerPhone ? `<div class="small muted num"><a href="tel:${esc(s.customerPhone)}" style="color:inherit">${esc(s.customerPhone)}</a></div>` : ''}</td>
    <td class="small" style="max-width:300px">${s.items.map(l => `${esc(l.name)} × ${qtyFmt(l.qty)}`).join('، ')}</td>
    <td class="strong">${money(s.total)}</td>
    ${can('reports') ? `<td class="${p >= 0 ? 't-green' : 't-red'}">${money(p)}</td>` : ''}
    <td>${payBadge(s)}</td>
    <td class="small"><div>${esc(s.user || '—')}</div><div class="muted">${esc(devName(s.device))}</div></td>
    <td><div class="acts">
      <button class="icon-btn" title="الوصل" data-act="receipt" data-id="${s.id}">${ic('receipt')}</button>
      ${can('removeDebt') ? `<button class="icon-btn red" title="إلغاء البيع وإرجاع المخزون" data-act="del-sale" data-id="${s.id}">${ic('trash')}</button>` : ''}
    </div></td></tr>`;
}

/* =================================================================
   المواد والمخزون
   ================================================================= */
function viewItems(v) {
  const items = db().items, rep = can('reports');
  const q = S.itemSearch.trim().toLowerCase();
  const list = items
    .filter(i => !S.itemCat || i.categoryId === S.itemCat)
    .filter(i => !q || i.name.toLowerCase().includes(q) || (i.code || '').toLowerCase().includes(q))
    .filter(i => !S.lowOnly || i.stock <= lowLimit(i))
    .sort(itemSort);
  const costVal = items.reduce((a, i) => a + Math.max(i.stock, 0) * i.cost, 0);
  const saleVal = items.reduce((a, i) => a + Math.max(i.stock, 0) * i.price, 0);
  const low = items.filter(i => i.stock <= lowLimit(i)).length;

  v.innerHTML = `<div class="page">
    ${pageHead('items', can('items') && can('prices') ? `<button class="btn pri" data-act="new-item">${ic('plus')}مادّة جديدة</button>` : '')}
    <div class="grid stats">
      ${stat('عدد المواد', 'pkg', 'c-violet', `<span class="num">${items.length}</span>`, `${db().categories.length} صنف`)}
      ${rep ? stat('قيمة المخزون', 'wallet', 'c-blue', money(costVal), 'بسعر الكلفة') : ''}
      ${stat('بسعر البيع', 'trend', 'c-green', money(saleVal), rep ? `ربح متوقّع ${moneyTxt(saleVal - costVal)}` : 'قيمة البضاعة')}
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
        <thead><tr><th>المادّة</th><th>الصنف</th><th>الكمّية</th>${rep ? '<th>الكلفة</th>' : ''}<th>سعر البيع</th>${rep ? '<th>الربح/وحدة</th>' : ''}<th></th></tr></thead>
        <tbody>${list.map(itemRow).join('') || `<tr><td colspan="7" class="muted">لا نتائج</td></tr>`}</tbody>
      </table></div>` : `<div class="empty"><div class="ring">${ic('pkg')}</div><div>لا توجد مواد بعد</div>
        ${can('items') && can('prices') ? `<div style="margin-top:12px"><button class="btn" data-act="seed">تحميل أمثلة (راوترات، UTP، فايبر، محوّلات)</button></div>` : ''}</div>`}
    </div></div>`;
  $('#item-search').oninput = (e) => { S.itemSearch = e.target.value; rerenderKeep('item-search'); };
  $('#item-cat').onchange = (e) => { S.itemCat = e.target.value; render(); };
  $('#low-only').onchange = (e) => { S.lowOnly = e.target.checked; render(); };
}
function itemRow(i) {
  const lim = lowLimit(i), cls = i.stock <= 0 ? 't-red' : i.stock <= lim ? 't-amber' : '', m = i.price - i.cost, rep = can('reports');
  return `<tr>
    <td><div class="namecell">${thumb(i)}<div><div class="strong">${esc(i.name)}</div><div class="small muted">${i.code ? `<span class="num">${esc(i.code)}</span>` : ''}${i.code && i.note ? ' · ' : ''}${esc(i.note)}</div></div></div></td>
    <td class="small">${esc(catName(i.categoryId))}</td>
    <td class="strong ${cls}"><span class="num">${qtyFmt(i.stock)}</span> <span class="small muted">${esc(i.unit)}</span></td>
    ${rep ? `<td>${money(i.cost)}</td>` : ''}
    <td class="strong">${money(i.price)}</td>
    ${rep ? `<td class="${m >= 0 ? 't-green' : 't-red'}">${money(m)}</td>` : ''}
    <td><div class="acts">
      ${can('items') ? `<button class="btn sm" data-act="restock" data-id="${i.id}">${ic('boxIn')}إدخال</button>
      <button class="icon-btn" title="تعديل" data-act="edit-item" data-id="${i.id}">${ic('edit')}</button>` : ''}
      ${can('items') && can('prices') ? `<button class="icon-btn red" title="حذف" data-act="del-item" data-id="${i.id}">${ic('trash')}</button>` : ''}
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
    ${pageHead('customers', can('customers') ? `<button class="btn pri" data-act="new-cust">${ic('plus')}مشترك جديد</button>` : '')}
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
          <td class="num muted">${c.phone ? `<a href="tel:${esc(c.phone)}" style="color:inherit">${esc(c.phone)}</a>` : '—'}</td>
          <td class="strong ${c.debt > 0 ? 't-amber' : 't-green'}">${money(c.debt)}${(() => { if (c.debt <= 0) return ''; const d = custLedger(c.id).days; return d >= (+st().debtDays || 15) ? ` <span class="st-chip late">${ic('bell')}متأخّر <span class="num">${d}</span> يوم</span>` : ''; })()}</td>
          <td><div class="acts">
            ${c.debt > 0 && can('collect') ? `<button class="btn sm pri" data-act="pay-debt" data-id="${c.id}">${ic('hand')}تسديد</button>` : ''}
            <button class="icon-btn" title="كشف حساب" data-act="statement" data-id="${c.id}">${ic('eye')}</button>
            ${can('customers') ? `<button class="icon-btn" title="تعديل" data-act="edit-cust" data-id="${c.id}">${ic('edit')}</button>` : ''}
            ${can('removeDebt') ? `<button class="icon-btn red" title="حذف" data-act="del-cust" data-id="${c.id}">${ic('trash')}</button>` : ''}
          </div></td></tr>`).join('') || `<tr><td colspan="4" class="muted">لا نتائج</td></tr>`}</tbody>
      </table></div>` : `<div class="empty"><div class="ring">${ic('users')}</div>لا يوجد مشتركين بعد</div>`}
    </div></div>`;
  $('#cust-search').oninput = (e) => { S.custSearch = e.target.value; rerenderKeep('cust-search'); };
}

/* =================================================================
   المصاريف — رواتب الموظفين، إيجارات الأبراج والمحل، ومصاريف أخرى
   ================================================================= */
const expCatName = (id) => db().expenseCats.find(c => c.id === id)?.name || 'أخرى';
const MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
const monthLabel = (k) => { const [y, m] = k.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const shiftMonth = (k, n) => { const [y, m] = k.split('-').map(Number); return Store.monthKey(new Date(y, m - 1 + n, 1)); };
const KINDS = {
  salary: { l: 'راتب موظف', s: 'الرواتب', i: 'user', c: 'k-violet' },
  tower:  { l: 'إيجار برج', s: 'الأبراج', i: 'tower', c: 'k-blue' },
  shop:   { l: 'إيجار محل', s: 'المحل', i: 'store', c: 'k-amber' },
  other:  { l: 'التزام شهري', s: 'أخرى', i: 'repeat', c: 'k-teal' },
};
const EXP_COLORS = ['k-rose', 'k-amber', 'k-blue', 'k-violet', 'k-teal', 'k-green', 'k-slate'];
const expColor = (id) => EXP_COLORS[Math.max(0, db().expenseCats.findIndex(c => c.id === id)) % EXP_COLORS.length];
const obOf = (d) => db().obligations.find(o => o.id === d.obligationId);
// كل المصروفات المدفوعة (يدوية + رواتب وإيجارات مدفوعة) ضمن فترة
function paidOutflows(from, to) {
  const inR = (iso) => { const v = ymd(new Date(iso)); return v >= from && v <= to; };
  return [
    ...db().expenses.filter(e => inR(e.date)).map(e => ({ amount: e.amount, kind: 'manual', cat: e.category })),
    ...db().dues.filter(d => d.status === 'paid' && d.paidAt && inR(d.paidAt)).map(d => ({ amount: +d.paidAmount || d.amount, kind: d.kind })),
  ];
}
const monthRange = (k) => { const [y, m] = k.split('-').map(Number); return [ymd(new Date(y, m - 1, 1)), ymd(new Date(y, m, 0))]; };
const unpaidDues = () => db().dues.filter(d => d.status !== 'paid' && d.month <= Store.monthKey());

function viewExpenses(v) {
  if (can('expenses')) Store.ensureDues();
  const mk = S.expMonth || Store.monthKey(), [from, to] = monthRange(mk);
  const tab = S.expTab || 'overview', rep = can('reports');
  const monthDues = db().dues.filter(d => d.month === mk);
  const overdue = db().dues.filter(d => d.status !== 'paid' && d.month < mk);
  const out = paidOutflows(from, to);
  const total = out.reduce((a, x) => a + x.amount, 0);
  const sum = (arr) => arr.reduce((a, d) => a + (d.status === 'paid' ? (+d.paidAmount || d.amount) : d.amount), 0);
  const sal = monthDues.filter(d => d.kind === 'salary'), rent = monthDues.filter(d => d.kind !== 'salary');
  const unpaidNow = [...monthDues, ...overdue].filter(d => d.status !== 'paid');
  const sales = db().sales.filter(s => { const x = ymd(new Date(s.date)); return x >= from && x <= to; });
  const gross = sales.reduce((a, s) => a + Store.saleProfit(s), 0);
  const tabs = [['overview', 'نظرة عامة', 'grid'], ['salary', 'الموظفين والرواتب', 'users'], ['rent', 'الأبراج والإيجارات', 'tower'], ['other', 'مصاريف أخرى', 'receiptOut']];
  const kpi = (cls, icon, label, val, foot) => `<div class="kpi ${cls}"><div class="kpi-h">${ic(icon)}<span>${label}</span></div><div class="kpi-v">${val}</div><div class="kpi-f">${foot}</div></div>`;

  v.innerHTML = `<div class="page">
    ${pageHead('expenses', `<button class="btn" data-act="new-ob" data-kind="salary">${ic('user')}موظّف</button><button class="btn" data-act="new-ob" data-kind="tower">${ic('tower')}برج / إيجار</button><button class="btn pri" data-act="new-exp">${ic('plus')}مصروف</button>`)}
    <div class="month-nav">
      <button class="icon-btn" data-act="exp-month" data-n="-1" title="الشهر السابق">${ic('chevR')}</button>
      <b>${monthLabel(mk)}</b>
      <button class="icon-btn" data-act="exp-month" data-n="1" title="الشهر التالي">${ic('chevL')}</button>
      ${mk !== Store.monthKey() ? `<button class="chip" data-act="exp-month" data-n="0">هذا الشهر</button>` : ''}
    </div>
    <div class="seg">${tabs.map(([k, l, i]) => `<button class="${tab === k ? 'on' : ''}" data-act="exp-tab" data-k="${k}">${ic(i)}${l}</button>`).join('')}</div>

    ${tab === 'overview' ? `
    <div class="kpis">
      ${kpi('k-rose', 'receiptOut', 'مصاريف الشهر المدفوعة', money(total), `<span class="num">${out.length}</span> دفعة`)}
      ${kpi('k-red', 'alert', 'مستحقّات غير مدفوعة', money(sum(unpaidNow)), `<span class="num">${unpaidNow.length}</span> ${overdue.length ? `· منها <span class="num">${overdue.length}</span> متأخّرة` : 'هذا الشهر'}`)}
      ${kpi('k-violet', 'users', 'الرواتب', money(sum(sal)), `دُفع <span class="num">${sal.filter(d => d.status === 'paid').length}</span> من <span class="num">${sal.length}</span>`)}
      ${kpi('k-blue', 'tower', 'الإيجارات', money(sum(rent)), `دُفع <span class="num">${rent.filter(d => d.status === 'paid').length}</span> من <span class="num">${rent.length}</span>`)}
      ${rep ? kpi(gross - total >= 0 ? 'k-green' : 'k-red', 'wallet', 'صافي الربح', money(gross - total), `ربح المبيعات ${moneyTxt(gross)}`) : ''}
    </div>
    <div class="panel">
      <div class="section-title"><h3>${ic('cal')}مستحقّات ${monthLabel(mk)}</h3><span class="small muted">تنضاف تلقائياً بداية كل شهر</span></div>
      ${[...overdue, ...monthDues].length ? `<div class="dues">${[...overdue, ...monthDues].sort((a, b) => (a.status === 'paid') - (b.status === 'paid') || a.month.localeCompare(b.month)).map(dueRow).join('')}</div>`
        : `<div class="empty"><div class="ring">${ic('cal')}</div>ما كو رواتب أو إيجارات — أضف موظّف أو برج من الأزرار فوق</div>`}
    </div>
    ${out.length ? `<div class="panel"><div class="section-title"><h3>توزيع مصاريف الشهر</h3></div><div class="bars">${breakdown(out)}</div></div>` : ''}
    ` : ''}

    ${tab === 'salary' ? obGrid(['salary'], mk) : ''}
    ${tab === 'rent' ? obGrid(['tower', 'shop', 'other'], mk) : ''}

    ${tab === 'other' ? (() => {
      const all = db().expenses.filter(e => { const x = ymd(new Date(e.date)); return x >= from && x <= to; }).sort((a, b) => b.date.localeCompare(a.date));
      const list = S.expCat ? all.filter(e => e.category === S.expCat) : all;
      return `<div class="panel">
        <div class="toolbar"><div class="chips">
          <button class="chip ${!S.expCat ? 'on' : ''}" data-act="exp-cat" data-id="">الكل <span class="num">${moneyTxt(all.reduce((a, e) => a + e.amount, 0))}</span></button>
          ${db().expenseCats.map(c => `<button class="chip cchip ${expColor(c.id)} ${S.expCat === c.id ? 'on' : ''}" data-act="exp-cat" data-id="${c.id}">${esc(c.name)}</button>`).join('')}
        </div></div>
        ${list.length ? `<div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>التاريخ</th><th>البند</th><th>التفاصيل</th><th>المبلغ</th><th>بواسطة</th><th></th></tr></thead>
          <tbody>${list.map(e => `<tr>
            <td class="num">${showDate(e.date)}</td>
            <td><span class="tagc ${expColor(e.category)}">${esc(expCatName(e.category))}</span></td>
            <td class="small">${esc(e.note) || '—'}</td>
            <td class="strong t-red">${money(e.amount)}</td>
            <td class="small muted">${esc(e.user || '')}</td>
            <td><div class="acts"><button class="icon-btn" data-act="edit-exp" data-id="${e.id}">${ic('edit')}</button><button class="icon-btn red" data-act="del-exp" data-id="${e.id}">${ic('trash')}</button></div></td>
          </tr>`).join('')}</tbody></table></div>` : `<div class="empty"><div class="ring">${ic('receiptOut')}</div>لا مصاريف أخرى بهذا الشهر</div>`}
      </div>`;
    })() : ''}
  </div>`;
}
function breakdown(out) {
  const by = {};
  out.forEach(x => { const k = x.kind === 'manual' ? 'c:' + x.cat : 'k:' + x.kind; by[k] = (by[k] || 0) + x.amount; });
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]), max = rows[0]?.[1] || 1;
  return rows.map(([k, val]) => {
    const [t, id] = k.split(':');
    const label = t === 'k' ? KINDS[id]?.s || id : expCatName(id), cls = t === 'k' ? KINDS[id]?.c : expColor(id);
    return `<div class="bar-row"><span>${esc(label)}</span><div class="bar ${cls}"><span style="width:${Math.max(3, val / max * 100)}%"></span></div><b>${money(val)}</b></div>`;
  }).join('');
}
function dueRow(d) {
  const ob = obOf(d), K = KINDS[d.kind] || KINDS.other, late = d.status !== 'paid' && d.month < Store.monthKey();
  return `<div class="due ${K.c} ${d.status === 'paid' ? 'paid' : ''}">
    <span class="due-ico">${ic(K.i)}</span>
    <div class="due-b"><b>${esc(ob?.name || d.name)}</b><span>${K.l} · ${monthLabel(d.month)}${ob?.phone ? ` · <a class="num" href="tel:${esc(ob.phone)}">${esc(ob.phone)}</a>` : ''}</span></div>
    <div class="due-amt">${money(d.status === 'paid' ? (+d.paidAmount || d.amount) : d.amount)}</div>
    ${d.status === 'paid'
      ? `<span class="st-chip ok">${ic('check')}مدفوع <span class="num">${showDate(d.paidAt)}</span></span><button class="icon-btn" title="إرجاع لغير مدفوع" data-act="unpay-due" data-id="${d.id}">${ic('undo')}</button>`
      : `<span class="st-chip ${late ? 'late' : 'no'}">${late ? 'متأخّر' : 'غير مدفوع'}</span><button class="btn sm pri" data-act="pay-due" data-id="${d.id}">${ic('wallet')}دفع</button>`}
  </div>`;
}
function obGrid(kinds, mk) {
  const obs = db().obligations.filter(o => kinds.includes(o.kind)).sort((a, b) => (b.active !== false) - (a.active !== false) || a.name.localeCompare(b.name, 'ar'));
  const isSal = kinds.includes('salary');
  if (!obs.length) return empty(isSal ? 'users' : 'tower', isSal ? 'ما كو موظفين — أضف موظّف وراتبه الشهري' : 'ما كو أبراج أو إيجارات — أضفها مع مبلغ الإيجار الشهري',
    `<div style="margin-top:12px"><button class="btn pri" data-act="new-ob" data-kind="${isSal ? 'salary' : 'tower'}">${ic('plus')}${isSal ? 'إضافة موظّف' : 'إضافة برج / إيجار'}</button></div>`);
  const monthly = obs.filter(o => o.active !== false).reduce((a, o) => a + (+o.amount || 0), 0);
  return `<div class="small muted" style="margin:4px 2px 10px">المجموع الشهري: <b class="t-amber">${moneyTxt(monthly)}</b> · <span class="num">${obs.filter(o => o.active !== false).length}</span> فعّال</div>
  <div class="ob-grid">${obs.map(o => {
    const K = KINDS[o.kind] || KINDS.other, d = db().dues.find(x => x.obligationId === o.id && x.month === mk);
    const owed = db().dues.filter(x => x.obligationId === o.id && x.status !== 'paid').reduce((a, x) => a + x.amount, 0);
    const initial = (o.name || '?').trim().charAt(0);
    return `<div class="ob ${K.c} ${o.active === false ? 'off' : ''}">
      <div class="ob-top">
        <span class="ob-av">${o.kind === 'salary' ? esc(initial) : ic(K.i)}</span>
        <div class="ob-n"><b>${esc(o.name)}</b><span>${K.l}${o.location ? ' · ' + esc(o.location) : ''}</span></div>
        <button class="icon-btn" data-act="edit-ob" data-id="${o.id}">${ic('edit')}</button>
      </div>
      <div class="ob-amt">${money(o.amount)}<small> / شهرياً</small></div>
      <div class="ob-meta">
        ${o.phone ? `<a class="num" href="tel:${esc(o.phone)}">${ic('phone')}${esc(o.phone)}</a>` : '<span></span>'}
        <span>${ic('cal')}يستحق يوم <span class="num">${o.dueDay || 1}</span></span>
      </div>
      <div class="ob-st">
        ${o.active === false ? '<span class="st-chip">موقوف</span>' : !d ? '<span class="st-chip">يبدأ لاحقاً</span>'
          : d.status === 'paid' ? `<span class="st-chip ok">${ic('check')}استلم <span class="num">${showDate(d.paidAt)}</span></span><button class="icon-btn" title="إرجاع لغير مدفوع" data-act="unpay-due" data-id="${d.id}">${ic('undo')}</button>`
          : `<span class="st-chip no">${monthLabel(mk)}: ما استلم</span><button class="btn sm pri" data-act="pay-due" data-id="${d.id}">${ic('wallet')}${o.kind === 'salary' ? 'دفع الراتب' : 'دفع'}</button>`}
      </div>
      ${owed && (!d || d.status === 'paid' || owed > d.amount) ? `<div class="ob-owed">${ic('alert')}مستحقّات سابقة غير مدفوعة: <b>${moneyTxt(owed - (d && d.status !== 'paid' ? d.amount : 0))}</b></div>` : ''}
      <button class="ob-hist" data-act="ob-history" data-id="${o.id}">${ic('eye')}سجلّ الدفعات</button>
    </div>`;
  }).join('')}</div>`;
}
function obModal(id, kind) {
  const o = id ? db().obligations.find(x => x.id === id) : { kind: kind || 'salary', dueDay: 1, startMonth: Store.monthKey(), active: true };
  const isSal = (o.kind || kind) === 'salary';
  modal({
    icon: isSal ? 'user' : 'tower', color: isSal ? 'c-violet' : 'c-blue', title: id ? 'تعديل' : (isSal ? 'موظّف جديد' : 'برج / إيجار جديد'),
    sub: 'المبلغ ينضاف تلقائياً كـ "غير مدفوع" بداية كل شهر، وأنت تأشّره مدفوع لمّا تدفعه', wide: true,
    body: `
      <div class="two">
        <div><label class="f">النوع</label><select class="inp" id="o-kind">${Object.entries(KINDS).map(([k, K]) => `<option value="${k}" ${o.kind === k ? 'selected' : ''}>${K.l}</option>`).join('')}</select></div>
        <div><label class="f" id="o-name-l">${isSal ? 'اسم الموظّف' : 'الاسم (البرج / المحل)'} <span class="req">*</span></label><input class="inp" id="o-name" value="${esc(o.name || '')}"></div>
      </div>
      <div class="two">
        <div><label class="f" id="o-amt-l">${isSal ? 'الراتب الشهري' : 'الإيجار الشهري'} (د.ع) <span class="req">*</span></label><input class="inp num" type="number" inputmode="numeric" min="0" id="o-amt" value="${o.amount ?? ''}"></div>
        <div><label class="f">رقم الهاتف</label><input class="inp num" type="tel" id="o-phone" value="${esc(o.phone || '')}" placeholder="07xxxxxxxxx"></div>
      </div>
      <div class="two">
        <div><label class="f">يستحق يوم (من الشهر)</label><input class="inp num" type="number" min="1" max="28" id="o-day" value="${o.dueDay || 1}"></div>
        <div><label class="f">يبدأ من شهر</label><select class="inp" id="o-start">${Array.from({ length: 15 }, (_, i) => shiftMonth(Store.monthKey(), i - 12)).map(k => `<option value="${k}" ${(o.startMonth || Store.monthKey()) === k ? 'selected' : ''}>${monthLabel(k)}</option>`).join('')}</select></div>
      </div>
      <div><label class="f">${isSal ? 'الوظيفة / ملاحظة' : 'الموقع / صاحب الملك'}</label><input class="inp" id="o-loc" value="${esc(o.location || '')}"></div>
      <label class="switch"><input type="checkbox" id="o-active" ${o.active !== false ? 'checked' : ''}><span class="tr"></span>فعّال (يتجدّد كل شهر)</label>`,
    foot: `<button class="btn pri big" data-act="save-ob" data-id="${id || ''}">${ic('check')}حفظ</button>${id ? `<button class="btn danger big" data-act="del-ob" data-id="${id}">${ic('trash')}حذف</button>` : ''}`,
    onMount: (r) => { $('#o-kind', r).onchange = (e) => { const s = e.target.value === 'salary'; $('#o-name-l').innerHTML = (s ? 'اسم الموظّف' : 'الاسم (البرج / المحل)') + ' <span class="req">*</span>'; $('#o-amt-l').innerHTML = (s ? 'الراتب الشهري' : 'الإيجار الشهري') + ' (د.ع) <span class="req">*</span>'; }; },
  });
}
function payDueModal(id) {
  const d = db().dues.find(x => x.id === id), ob = obOf(d), K = KINDS[d.kind] || KINDS.other;
  modal({
    icon: 'wallet', color: 'c-green', title: d.kind === 'salary' ? 'دفع راتب' : 'دفع إيجار', sub: `${esc(ob?.name || d.name)} — ${monthLabel(d.month)}`,
    body: `
      <div class="two">
        <div><label class="f">المبلغ المدفوع (د.ع)</label><input class="inp num" type="number" inputmode="numeric" min="0" id="d-amt" value="${d.amount}"></div>
        <div><label class="f">تاريخ الاستلام</label>${dateField('d-date', ymd(new Date()))}</div>
      </div>
      <div><label class="f">ملاحظة</label><input class="inp" id="d-note" placeholder="${K.l}"></div>`,
    foot: `<button class="btn pri big" data-act="save-pay-due" data-id="${id}">${ic('check')}تأكيد الدفع</button>`,
  });
}
function obHistoryModal(id) {
  const o = db().obligations.find(x => x.id === id);
  const ds = db().dues.filter(d => d.obligationId === id).sort((a, b) => b.month.localeCompare(a.month));
  modal({
    icon: 'eye', color: 'c-violet', title: 'سجلّ الدفعات', sub: esc(o.name), wide: true,
    body: ds.length ? `<div class="dues">${ds.map(dueRow).join('')}</div>` : '<div class="empty">لا توجد دفعات</div>',
  });
}
function expModal(id) {
  const e = id ? db().expenses.find(x => x.id === id) : null;
  modal({
    icon: 'receiptOut', color: 'c-red', title: e ? 'تعديل مصروف' : 'مصروف جديد',
    body: `
      <div class="two">
        <div><label class="f">البند <span class="req">*</span></label><select class="inp" id="x-cat">${db().expenseCats.map(c => `<option value="${c.id}" ${(e?.category || S.expCat || 'e-other') === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div><label class="f">المبلغ (د.ع) <span class="req">*</span></label><input class="inp num" type="number" inputmode="numeric" min="0" id="x-amt" value="${e?.amount ?? ''}"></div>
      </div>
      <div class="two">
        <div><label class="f">التاريخ</label>${dateField('x-date', e ? ymd(new Date(e.date)) : ymd(new Date()))}</div>
        <div><label class="f">التفاصيل</label><input class="inp" id="x-note" value="${esc(e?.note || '')}" placeholder="مثل: تصليح مولّدة · شراء أدوات"></div>
      </div>
      <div class="hint">الرواتب وإيجارات الأبراج والمحل تنضاف من أزرار "موظّف" و"برج / إيجار" حتى تتجدّد كل شهر تلقائياً.</div>`,
    foot: `<button class="btn pri big" data-act="save-exp" data-id="${e?.id || ''}">${ic('check')}حفظ</button>`,
  });
}
/* =================================================================
   الكاميرات
   ================================================================= */
const CAM_STATUS = { ok: ['يعمل', 'c-green'], fault: ['عطل', 'c-red'], maint: ['صيانة', 'c-amber'] };
function camUrl(c) {
  if (c.link) return /^https?:\/\//i.test(c.link) ? c.link : 'http://' + c.link;
  if (c.ip) return `http://${c.ip}${c.port ? ':' + c.port : ''}`;
  return '';
}
function viewCameras(v) {
  const q = S.camSearch.trim().toLowerCase();
  const all = db().cameras;
  const list = all.filter(c => !q || [c.name, c.phone, c.location, c.ip, c.brand, c.serial].some(x => (x || '').toLowerCase().includes(q)))
    .sort((a, b) => (a.status === 'fault' ? -1 : 0) - (b.status === 'fault' ? -1 : 0) || a.name.localeCompare(b.name, 'ar'));
  const chans = all.reduce((a, c) => a + (+c.channels || 0), 0);
  v.innerHTML = `<div class="page">
    ${pageHead('cameras', `<button class="btn pri" data-act="new-cam">${ic('plus')}موقع جديد</button>`)}
    <div class="grid stats">
      ${stat('المواقع', 'cctv', 'c-violet', `<span class="num">${all.length}</span>`, 'موقع مسجّل')}
      ${stat('الكاميرات', 'eye', 'c-blue', `<span class="num">${chans}</span>`, 'كاميرا مركّبة')}
      ${stat('عطلات', 'alert', 'c-red', `<span class="num">${all.filter(c => c.status === 'fault').length}</span>`, 'تحتاج متابعة')}
      ${stat('صيانة', 'sliders', 'c-amber', `<span class="num">${all.filter(c => c.status === 'maint').length}</span>`, 'قيد الصيانة')}
    </div>
    <div class="panel" style="margin-top:12px">
      <div class="toolbar"><div class="search grow">${ic('search')}<input class="inp" id="cam-search" placeholder="بحث بالاسم، الهاتف، المنطقة، IP أو السيريال" value="${esc(S.camSearch)}"></div></div>
      ${list.length ? `<div class="cams">${list.map(c => {
        const [sl, sc] = CAM_STATUS[c.status || 'ok']; const url = camUrl(c);
        return `<div class="cam">
          <div class="cam-h"><div><h4>${esc(c.name)}</h4><div class="small muted">${esc(c.location || '')}</div></div><span class="badge ${sc}">${sl}</span></div>
          ${c.phone ? `<div class="kv"><span>الهاتف</span><b class="num"><a href="tel:${esc(c.phone)}" style="color:inherit">${esc(c.phone)}</a></b></div>` : ''}
          <div class="kv"><span>الجهاز</span><b>${esc([c.type, c.brand].filter(Boolean).join(' — ') || '—')} · <span class="num">${+c.channels || 0}</span> كاميرا</b></div>
          ${c.ip ? `<div class="kv"><span>العنوان</span><b class="mono">${esc(c.ip)}${c.port ? ':' + esc(c.port) : ''}</b></div>` : ''}
          ${c.serial ? `<div class="kv"><span>السيريال / P2P</span><b class="mono">${esc(c.serial)}</b></div>` : ''}
          ${c.user ? `<div class="kv"><span>الحساب</span><b class="mono">${esc(c.user)} / <span data-pass="${c.id}">••••••</span></b></div>` : ''}
          ${c.installDate ? `<div class="kv"><span>التركيب</span><b class="num">${esc(c.installDate)}${c.warranty ? ` · ضمان لـ ${esc(c.warranty)}` : ''}</b></div>` : ''}
          ${c.note ? `<div class="small muted">${esc(c.note)}</div>` : ''}
          <div class="acts">
            ${url ? `<a class="btn sm pri" href="${esc(url)}" target="_blank" rel="noopener">${ic('link')}فتح</a>` : ''}
            ${c.pass ? `<button class="btn sm" data-act="cam-pass" data-id="${c.id}">${ic('eye')}كلمة السر</button><button class="btn sm" data-act="cam-copy" data-id="${c.id}">${ic('copy')}نسخ</button>` : ''}
            <button class="icon-btn" data-act="edit-cam" data-id="${c.id}">${ic('edit')}</button>
            <button class="icon-btn red" data-act="del-cam" data-id="${c.id}">${ic('trash')}</button>
          </div>
        </div>`;
      }).join('')}</div>` : `<div class="empty"><div class="ring">${ic('cctv')}</div>${all.length ? 'لا نتائج' : 'سجّل أوّل موقع كاميرات'}</div>`}
      <div class="hint">زر "فتح" يفتح واجهة الـ DVR/NVR بنافذة جديدة — يشتغل إذا الجهاز متاح من الإنترنت (IP ثابت أو DDNS مع فتح المنفذ)، أو إذا أنت على نفس الشبكة.</div>
    </div></div>`;
  $('#cam-search').oninput = (e) => { S.camSearch = e.target.value; rerenderKeep('cam-search'); };
}
function camModal(id) {
  const c = id ? db().cameras.find(x => x.id === id) : {};
  const f = (k, label, ph = '', cls = '', type = 'text') => `<div><label class="f">${label}</label><input class="inp ${cls}" type="${type}" id="k-${k}" value="${esc(c[k] || '')}" placeholder="${ph}"></div>`;
  modal({
    icon: 'cctv', color: 'c-violet', title: id ? 'تعديل موقع' : 'موقع كاميرات جديد', wide: true,
    body: `
      <div class="two">${f('name', 'اسم الموقع / المشترك <span class="req">*</span>', 'مثل: محل أبو علي')}${f('phone', 'الهاتف', '07xxxxxxxxx', 'num', 'tel')}</div>
      <div class="two">${f('location', 'المنطقة / العنوان')}
        <div><label class="f">الحالة</label><select class="inp" id="k-status">${Object.entries(CAM_STATUS).map(([k, [l]]) => `<option value="${k}" ${(c.status || 'ok') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
      <div class="two">
        <div><label class="f">نوع الجهاز</label><select class="inp" id="k-type">${['DVR', 'NVR', 'كاميرا IP', 'واي فاي'].map(x => `<option ${c.type === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        ${f('brand', 'الماركة', 'Hikvision / Dahua / …')}</div>
      <div class="two">${f('channels', 'عدد الكاميرات', '', 'num', 'number')}${f('serial', 'السيريال / P2P ID', '', 'mono')}</div>
      <div class="two">${f('ip', 'IP أو DDNS', '192.168.1.64', 'mono')}${f('port', 'المنفذ', '80', 'num')}</div>
      <div class="two">${f('user', 'اسم المستخدم', 'admin', 'mono')}${f('pass', 'كلمة السر', '', 'mono', 'password')}</div>
      <div>${f('link', 'رابط مخصّص (اختياري)', 'http://example.ddns.net:8000', 'mono')}</div>
      <div class="two"><div><label class="f">تاريخ التركيب</label>${dateField('k-installDate', normDate(c.installDate))}</div><div><label class="f">الضمان لغاية</label>${dateField('k-warranty', normDate(c.warranty))}</div></div>
      <div>${f('note', 'ملاحظات')}</div>`,
    foot: `<button class="btn pri big" data-act="save-cam" data-id="${id || ''}">${ic('check')}حفظ</button>`,
  });
}

/* =================================================================
   الطابعة + مصمّم الوصل
   ================================================================= */
// تصميم الوصل (يتزامن لكل الأجهزة) — كل قسم: تشغيل/إطفاء، حجم، محاذاة، عريض، وترتيبه بالسحب
const RC_TYPES = {
  logo: 'الشعار', name: 'اسم المكتب', address: 'العنوان', phone: 'رقم الهاتف', text: 'نص مخصّص', sep: 'فاصل',
  no: 'رقم الوصل', datetime: 'التاريخ والوقت', customer: 'اسم المشترك', cashier: 'اسم الكاشير',
  items: 'جدول المواد', totals: 'المجموع والصافي', payment: 'المدفوع والباقي', debt: 'الدين المتبقّي على المشترك', footer: 'تذييل الوصل',
};
const SEP_STYLES = [['dashed', '- - - -'], ['solid', '———'], ['double', '═══'], ['dotted', '· · · ·'], ['stars', '* * * *'], ['space', 'فراغ']];
const RC_DEF = () => [
  { k: 'logo', on: true, size: 60, align: 'center' },
  { k: 'name', on: true, size: 18, align: 'center', bold: true },
  { k: 'address', on: true, size: 12, align: 'center' },
  { k: 'phone', on: true, size: 12, align: 'center' },
  { k: 'sep', on: true, style: 'dashed' },
  { k: 'no', on: true, size: 28, align: 'center', bold: true },
  { k: 'datetime', on: true, size: 12 },
  { k: 'customer', on: true, size: 13, align: 'right' },
  { k: 'cashier', on: true, size: 12, align: 'right' },
  { k: 'sep', on: true, style: 'dashed' },
  { k: 'items', on: true, size: 12 },
  { k: 'sep', on: true, style: 'dashed' },
  { k: 'totals', on: true, size: 16, bold: true },
  { k: 'payment', on: true, size: 12 },
  { k: 'debt', on: false, size: 12 },
  { k: 'sep', on: true, style: 'dashed' },
  { k: 'footer', on: true, size: 12, align: 'center' },
].map((x, i) => ({ id: 'r' + i, ...x }));
const rcLayout = () => (Array.isArray(st().receipt) && st().receipt.length ? st().receipt : RC_DEF());
let rcDraft = null, rcTimer = null;
function rcSave() { clearTimeout(rcTimer); rcTimer = setTimeout(() => Store.updateSettings({ receipt: rcDraft }), 600); }

function receiptHTML(s, layout = rcLayout()) {
  const o = st(), rest = (s.total || 0) - (s.paid || 0);
  const W = PR.paper === '58' ? 220 : PR.paper === 'a4' ? 600 : 300;
  const row = (a, b, extra = '') => `<div class="rrow" ${extra}><span>${a}</span><span>${b}</span></div>`;
  const parts = layout.filter(x => x.on !== false).map(x => {
    const sty = `font-size:${x.size || 12}px;text-align:${x.align || 'right'};${x.bold ? 'font-weight:800;' : ''}`;
    switch (x.k) {
      case 'logo': return o.logo ? `<div style="text-align:${x.align || 'center'}"><img class="rlogo" src="${o.logo}" style="max-height:${x.size || 60}px;max-width:${x.size || 60}px"></div>` : '';
      case 'name': return `<div style="${sty}">${esc(o.shopName)}</div>`;
      case 'address': return o.address ? `<div style="${sty}">${esc(o.address)}</div>` : '';
      case 'phone': return o.phone ? `<div style="${sty}" class="num">${esc(o.phone)}</div>` : '';
      case 'text': return x.text ? `<div style="${sty};white-space:pre-line">${esc(x.text)}</div>` : '';
      case 'sep':
        if (x.style === 'space') return `<div style="height:10px"></div>`;
        if (x.style === 'stars') return `<div style="text-align:center;letter-spacing:3px;overflow:hidden;white-space:nowrap">${'*'.repeat(40)}</div>`;
        return `<div style="border-top:${x.style === 'double' ? '3px double' : `1px ${x.style || 'dashed'}`} #000;margin:6px 0"></div>`;
      case 'no': return `<div style="${sty}"><div style="font-size:.42em;font-weight:500">رقم الوصل</div><div class="num" style="line-height:1.1">${s.no}</div></div>`;
      case 'datetime': return `<div style="font-size:${x.size || 12}px">${row(`<span class="num">${showDate(s.date)}</span>`, showTime(s.date))}</div>`;
      case 'customer': return s.customerName || s.customerPhone ? `<div style="${sty}">${s.customerName ? `الزبون: <b>${esc(s.customerName)}</b>` : ''}${s.customerPhone ? `<div class="num">${esc(s.customerPhone)}</div>` : ''}</div>` : '';
      case 'cashier': return s.user ? `<div style="${sty}">الكاشير: ${esc(Auth.nameOf(s.user))}</div>` : '';
      case 'items': return `<table style="font-size:${x.size || 12}px"><thead><tr><th>المادّة</th><th>الكمّية</th><th class="l">المبلغ</th></tr></thead>
        <tbody>${(s.items || []).map(l => `<tr><td>${esc(l.name)}<br><small class="num">${nf.format(l.price)}</small></td><td><span class="num">${qtyFmt(l.qty)}</span> ${esc(l.unit)}</td><td class="l num">${nf.format(Math.round(l.qty * l.price))}</td></tr>`).join('')}</tbody></table>`;
      case 'totals': return `<div style="font-size:${x.size || 16}px">
          ${s.discount ? row('المجموع', moneyTxt(s.subtotal), 'style="font-size:.75em;font-weight:400"') + row('خصم', moneyTxt(s.discount), 'style="font-size:.75em;font-weight:400"') : ''}
          ${row('الصافي', moneyTxt(s.total), `style="${x.bold ? 'font-weight:800' : ''}"`)}</div>`;
      case 'payment': return `<div style="font-size:${x.size || 12}px">${row('المدفوع', moneyTxt(s.paid))}
          ${s.received > s.total ? row('المستلم', moneyTxt(s.received)) + row('الباقي للزبون', moneyTxt(s.received - s.total)) : ''}
          ${rest > 0 ? row('الباقي (دين)', moneyTxt(rest), 'style="font-weight:800"') : ''}</div>`;
      case 'debt': {
        if (!s.customerId) return '';
        const d = Store.customerDebt(s.customerId);
        return d > 0 ? `<div style="${sty}">إجمالي دين المشترك: <b>${moneyTxt(d)}</b></div>` : '';
      }
      case 'footer': return o.footer ? `<div style="${sty}">${esc(o.footer)}</div>` : '';
    }
    return '';
  });
  return `<div class="receipt" dir="rtl" style="max-width:${W}px">${parts.join('')}</div>`;
}

function viewPrinter(v) {
  const demo = { no: Store.nextSaleNo(), date: new Date().toISOString(), customerName: 'مشترك تجريبي', user: me().username, customerId: null,
    items: [{ name: 'راوتر TP-Link Archer C6', unit: 'قطعة', qty: 1, price: 45000 }, { name: 'كيبل UTP Cat6', unit: 'متر', qty: 20, price: 500 }],
    subtotal: 55000, discount: 0, total: 55000, paid: 55000, received: 60000 };
  v._demo = demo;
  const edit = can('settings');
  rcDraft = JSON.parse(JSON.stringify(rcLayout()));
  v.innerHTML = `<div class="page">
    ${pageHead('printer', `<button class="btn pri" data-act="print-test">${ic('print')}طباعة تجريبية</button>`)}
    <div class="printer-grid">
      <div class="grid" style="align-content:start">
        <div class="panel">
          <div class="section-title"><h3>${ic('print')}طابعة هذا الجهاز</h3></div>
          <div class="grid">
            <div><label class="f">عرض الورق</label><div class="pill-tabs">
              ${[['80', '80 ملم'], ['58', '58 ملم'], ['a4', 'A4']].map(([k, l]) => `<button class="chip ${PR.paper === k ? 'on' : ''}" data-act="pr-paper" data-k="${k}">${l}</button>`).join('')}</div></div>
            <div class="two">
              <div><label class="f">عدد النسخ</label><select class="inp" id="pr-copies">${[1, 2, 3].map(n => `<option ${PR.copies == n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
              <div style="display:flex;align-items:end"><label class="switch"><input type="checkbox" id="pr-auto" ${PR.autoPrint ? 'checked' : ''}><span class="tr"></span>طباعة مباشرة بعد كل بيع</label></div>
            </div>
            <details class="box"><summary class="strong">طباعة بدون نافذة التأكيد / طابعة بلوتوث</summary>
              <ol class="steps">
                <li>خلّي طابعة الكاشير <b>الافتراضية</b> بالويندوز.</li>
                <li>اختصار Chrome ← خصائص ← Target، وأضف بالنهاية:<br><b class="mono">--kiosk-printing https://abdallapsx.github.io/national-isp-pos/</b></li>
                <li>موبايل سامسونج + طابعة بلوتوث: تطبيق <b>RawBT</b> واختاره من نافذة الطباعة.</li>
              </ol></details>
          </div>
        </div>

        <div class="panel">
          <div class="section-title"><h3>${ic('receipt')}تصميم الوصل</h3>
            ${edit ? `<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="rc-add" data-k="sep">${ic('plus')}فاصل</button><button class="btn sm" data-act="rc-add" data-k="text">${ic('plus')}نص</button><button class="btn sm" data-act="rc-reset">${ic('undo')}الافتراضي</button></div>` : ''}</div>
          ${edit ? `<div class="hint" style="margin:-4px 0 10px">اسحب ${ic('grip')} لتغيير الترتيب · التصميم يتطبّق على كل الأجهزة</div>
          <div class="rc-list" id="rc-list">${rcDraft.map(rcRow).join('')}</div>` : '<div class="hint">تعديل التصميم يحتاج صلاحية الإعدادات.</div>'}
        </div>
      </div>
      <div class="panel prev-sticky"><div class="section-title"><h3>${ic('eye')}معاينة مباشرة</h3><span class="small muted">${PR.paper === 'a4' ? 'A4' : PR.paper + ' ملم'}</span></div>
        <div class="printer-prev" id="rc-prev">${receiptHTML(demo, rcDraft)}</div></div>
    </div></div>`;
  $('#pr-copies').onchange = (e) => { PR.copies = +e.target.value; savePR(); };
  $('#pr-auto').onchange = (e) => { PR.autoPrint = e.target.checked; savePR(); };
  if (edit) bindRc();
}
function rcRow(x) {
  const sized = !['sep'].includes(x.k), aligned = !['sep', 'items', 'datetime', 'totals', 'payment'].includes(x.k);
  return `<div class="rc-row ${x.on === false ? 'off' : ''}" data-rid="${x.id}">
    <span class="grip" title="اسحب">${ic('grip')}</span>
    <label class="switch sm"><input type="checkbox" data-rc="on" ${x.on !== false ? 'checked' : ''}><span class="tr"></span></label>
    <div class="rc-name">${RC_TYPES[x.k] || x.k}
      ${x.k === 'text' ? `<input class="inp" data-rc="text" value="${esc(x.text || '')}" placeholder="اكتب النص (مثل: واتساب 07xx)">` : ''}
      ${x.k === 'sep' ? `<select class="inp" data-rc="style">${SEP_STYLES.map(([k, l]) => `<option value="${k}" ${x.style === k ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
    </div>
    <div class="rc-ctl">
      ${sized ? `<div class="stepper"><button data-rcs="-1">${ic('minus')}</button><span class="num">${x.size}</span><button data-rcs="1">${ic('plus')}</button></div>` : ''}
      ${aligned ? `<div class="aligns">${[['right', 'alR'], ['center', 'alC'], ['left', 'alL']].map(([a, i]) => `<button class="${(x.align || 'right') === a ? 'on' : ''}" data-rca="${a}">${ic(i)}</button>`).join('')}</div>` : ''}
      ${sized && x.k !== 'logo' ? `<button class="bold-b ${x.bold ? 'on' : ''}" data-rcb="1">B</button>` : ''}
      ${['sep', 'text'].includes(x.k) ? `<button class="icon-btn red" data-rcdel="1">${ic('trash')}</button>` : ''}
    </div>
  </div>`;
}
function rcRefresh(rerow) {
  if (rerow) { $('#rc-list').innerHTML = rcDraft.map(rcRow).join(''); }
  $('#rc-prev').innerHTML = receiptHTML($('#view')._demo, rcDraft);
  rcSave();
}
function bindRc() {
  const list = $('#rc-list');
  const item = (el) => rcDraft.find(x => x.id === el.closest('[data-rid]').dataset.rid);
  list.addEventListener('change', (e) => {
    const t = e.target, x = item(t), k = t.dataset.rc; if (!k) return;
    if (k === 'on') { x.on = t.checked; t.closest('.rc-row').classList.toggle('off', !t.checked); }
    if (k === 'style') x.style = t.value;
    rcRefresh();
  });
  list.addEventListener('input', (e) => { if (e.target.dataset.rc === 'text') { item(e.target).text = e.target.value; rcRefresh(); } });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const x = item(b);
    if (b.dataset.rcs) { const lim = x.k === 'logo' ? [24, 160] : [8, 48]; x.size = Math.min(lim[1], Math.max(lim[0], (x.size || 12) + (+b.dataset.rcs) * (x.k === 'logo' ? 8 : 1))); rcRefresh(true); }
    if (b.dataset.rca) { x.align = b.dataset.rca; rcRefresh(true); }
    if (b.dataset.rcb) { x.bold = !x.bold; rcRefresh(true); }
    if (b.dataset.rcdel) { rcDraft = rcDraft.filter(y => y !== x); rcRefresh(true); }
  });
  makeSortable(list, '.rc-row', (ids) => { rcDraft = ids.map(id => rcDraft.find(x => x.id === id)); rcRefresh(); }, { handle: '.grip' });
}
/* =================================================================
   لوحة المدير
   ================================================================= */
function viewAdmin(v) {
  const users = db().users, devices = [...db().devices].sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0));
  const today = ymd(new Date());
  const todaySales = db().sales.filter(s => ymd(new Date(s.date)) === today);
  const perUser = {}; todaySales.forEach(s => { const k = s.user || '—'; perUser[k] = perUser[k] || { n: 0, t: 0 }; perUser[k].n++; perUser[k].t += s.total; });
  const online = (d) => Date.now() - (d.lastSeen || 0) < 15 * 60000;
  v.innerHTML = `<div class="page">
    ${pageHead('admin', Auth.fbMode() ? '' : `<button class="btn pri" data-act="new-user">${ic('plus')}مستخدم جديد</button>`)}
    ${Auth.usingDefaultPassword() ? `<div class="banner">${ic('alert')}<span>كلمة مرور المدير هي الافتراضية — غيّرها الآن من زر التعديل جنب حسابك.</span></div>` : ''}
    <div class="grid stats">
      ${Auth.fbMode() ? stat('الحسابات', 'users', 'c-violet', `<span class="num">${FB.members.filter(m => m.status === 'active').length}</span>`, `${FB.members.filter(m => m.status === 'pending').length} بانتظار الموافقة`) : stat('المستخدمين', 'users', 'c-violet', `<span class="num">${users.length}</span>`, `${users.filter(u => u.role === 'admin').length} مدير`)}
      ${stat('الأجهزة', 'monitor', 'c-blue', `<span class="num">${devices.length}</span>`, `${devices.filter(online).length} نشط الآن`)}
      ${stat('مبيعات اليوم', 'cart', 'c-brand', money(todaySales.reduce((a, s) => a + s.total, 0)), `<span class="num">${todaySales.length}</span> بيع`)}
      ${(() => { const z = Auth.fbMode() ? FB.status : Sync.status; return stat('المزامنة', 'cloud', z.state === 'ok' ? 'c-green' : 'c-amber', esc(syncLabel(z)), Auth.fbMode() ? 'كوكل Firebase · ' + ago(z.at) : Sync.enabled() ? 'آخر مزامنة ' + ago(z.at) : 'غير مفعّلة بهذا الجهاز'); })()}
    </div>

    ${Auth.fbMode() ? membersPanel() : `<div class="panel">
      <div class="section-title"><h3>${ic('users')}المستخدمين والصلاحيات</h3></div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>المستخدم</th><th>النوع</th><th>الصلاحيات</th><th>مبيعات اليوم</th><th>الحالة</th><th></th></tr></thead>
        <tbody>${users.map(u => `<tr>
          <td><div class="namecell"><span class="thumb ${u.role === 'admin' ? 'c-brand' : 'c-violet'}">${ic(u.role === 'admin' ? 'shield' : 'user')}</span><div><div class="strong">${esc(u.name)}${u.id === me().id ? ' <span class="small muted">(أنت)</span>' : ''}</div><div class="small muted mono">${esc(u.username)}</div></div></div></td>
          <td>${u.role === 'admin' ? '<span class="badge c-brand">مدير</span>' : '<span class="badge c-violet">موظّف</span>'}</td>
          <td class="small muted" style="max-width:320px">${u.role === 'admin' ? 'كل الصلاحيات' : (u.perms || []).map(p => (Auth.PERMS.find(x => x[0] === p) || [, p])[1]).join('، ') || '—'}</td>
          <td class="small">${perUser[u.username] ? `${money(perUser[u.username].t)} · <span class="num">${perUser[u.username].n}</span>` : '—'}</td>
          <td>${u.active === false ? '<span class="badge c-red">موقوف</span>' : '<span class="badge c-green">فعّال</span>'}</td>
          <td><div class="acts"><button class="icon-btn" data-act="edit-user" data-id="${u.id}">${ic('edit')}</button>${u.id !== me().id ? `<button class="icon-btn red" data-act="del-user" data-id="${u.id}">${ic('trash')}</button>` : ''}</div></td>
        </tr>`).join('')}</tbody></table></div>
    </div>`}

    <div class="panel">
      <div class="section-title"><h3>${ic('monitor')}الأجهزة المتصلة</h3><span class="small muted">أي جهاز يدخل للنظام يظهر هنا تلقائياً</span></div>
      ${devices.length ? `<div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>الجهاز</th><th>النظام / المتصفّح</th><th>آخر مستخدم</th><th>آخر ظهور</th><th>الحالة</th><th></th></tr></thead>
        <tbody>${devices.map(d => `<tr>
          <td><div class="namecell"><span class="thumb ${d.os === 'Android' || d.os === 'iOS' ? 'ph-3' : 'ph-1'}">${ic(d.os === 'Android' || d.os === 'iOS' ? 'phone' : 'monitor')}</span><div><div class="strong">${esc(d.name)}${d.id === Sync.deviceId ? ' <span class="small muted">(هذا الجهاز)</span>' : ''}</div><div class="small muted">أوّل اتصال ${d.firstSeen ? showDate(new Date(d.firstSeen).toISOString()) : '—'}</div></div></div></td>
          <td class="small">${esc([d.os, d.browser].filter(Boolean).join(' · '))}</td>
          <td class="small mono">${esc(d.user || '—')}</td>
          <td class="small">${ago(d.lastSeen)}</td>
          <td>${d.blocked ? '<span class="badge c-red">محظور</span>' : `<span class="status-dot ${online(d) ? 'on' : 'idle'}"></span>${online(d) ? 'نشط' : 'غير نشط'}`}</td>
          <td><div class="acts">${d.id !== Sync.deviceId ? `<button class="btn sm ${d.blocked ? '' : 'danger'}" data-act="dev-block" data-id="${d.id}">${ic('ban')}${d.blocked ? 'رفع الحظر' : 'حظر'}</button><button class="icon-btn red" data-act="dev-del" data-id="${d.id}">${ic('trash')}</button>` : ''}</div></td>
        </tr>`).join('')}</tbody></table></div>
        <div class="hint">"نشط" = اتصل خلال آخر 15 دقيقة. الحظر يطلّع الجهاز من الحساب ويوقف مزامنته.</div>` : `<div class="empty"><div class="ring">${ic('monitor')}</div>ما كو أجهزة بعد — فعّل المزامنة من الإعدادات</div>`}
    </div></div>`;
}
function userModal(id) {
  const u = id ? db().users.find(x => x.id === id) : null;
  const perms = u ? (u.perms || []) : Auth.EMPLOYEE_DEFAULT;
  modal({
    icon: 'user', color: 'c-violet', title: u ? 'تعديل مستخدم' : 'مستخدم جديد', wide: true,
    body: `
      <div class="two">
        <div><label class="f">الاسم الظاهر <span class="req">*</span></label><input class="inp" id="u-name" value="${esc(u?.name || '')}" placeholder="مثل: أحمد"></div>
        <div><label class="f">اسم الدخول <span class="req">*</span></label><input class="inp mono" id="u-user" value="${esc(u?.username || '')}" autocapitalize="off" placeholder="ahmed"></div>
      </div>
      <div class="two">
        <div><label class="f">كلمة المرور ${u ? '<span class="muted">(اتركها فارغة لعدم التغيير)</span>' : '<span class="req">*</span>'}</label><input class="inp mono" type="password" id="u-pass" autocomplete="new-password"></div>
        <div><label class="f">النوع</label><select class="inp" id="u-role"><option value="employee" ${u?.role !== 'admin' ? 'selected' : ''}>موظّف</option><option value="admin" ${u?.role === 'admin' ? 'selected' : ''}>مدير (كل الصلاحيات)</option></select></div>
      </div>
      <div id="u-perms" ${u?.role === 'admin' ? 'hidden' : ''}>
        <label class="f">الصلاحيات</label>
        <div class="perm-grid">${Auth.PERMS.map(([k, l]) => `<label><input type="checkbox" value="${k}" ${perms.includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div>
        <div class="hint">الموظّف بدون "تغيير الأسعار" ما يكدر يعدّل سعر أي مادّة، وبدون "إلغاء المبيعات وحذف الديون" ما يكدر يمسح دين أي مشترك.</div>
      </div>
      <label class="switch"><input type="checkbox" id="u-active" ${u?.active !== false ? 'checked' : ''}><span class="tr"></span>الحساب فعّال</label>`,
    foot: `<button class="btn pri big" data-act="save-user" data-id="${u?.id || ''}">${ic('check')}حفظ</button>`,
    onMount: (r) => { $('#u-role', r).onchange = (e) => { $('#u-perms').hidden = e.target.value === 'admin'; }; },
  });
}

/* =================================================================
   الإعدادات
   ================================================================= */
function viewSettings(v) {
  const s = st(), c = Sync.cfg, ss = Sync.status, n = s.notify;
  const badge = ss.state === 'ok' ? 'c-green' : ss.state === 'error' ? 'c-red' : ss.state === 'off' ? '' : 'c-amber';
  v.innerHTML = `<div class="page">
    ${pageHead('settings')}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(360px,1fr));align-items:start">
      ${Auth.isAdmin() || Auth.fbMode() ? fbPanel() : ''}

      <div class="panel">
        <div class="section-title"><h3>${ic('store')}بيانات المكتب والشعار</h3></div>
        <div class="grid">
          <div class="logo-pick">
            <label class="pv" for="s-logo">${logoHTML()}</label><input type="file" accept="image/*" id="s-logo" hidden>
            <div class="grid" style="gap:6px"><div class="strong">شعار الموقع</div>
              <div style="display:flex;gap:6px"><label class="btn sm" for="s-logo">${ic('up')}تغيير الشعار</label>${s.logo ? `<button class="btn sm danger" data-act="logo-del">${ic('trash')}حذف</button>` : ''}</div>
              <div class="hint" style="margin:0">يظهر بالقائمة، صفحة الدخول والوصل — ويتغيّر بكل الأجهزة</div></div>
          </div>
          <div><label class="f">اسم المكتب</label><input class="inp" id="s-name" value="${esc(s.shopName)}"></div>
          <div class="two">
            <div><label class="f">الهاتف</label><input class="inp num" id="s-phone" value="${esc(s.phone)}"></div>
            <div><label class="f">حدّ النواقص الافتراضي</label><input class="inp num" type="number" min="0" id="s-low" value="${s.lowStock}"></div>
          </div>
          <div><label class="f">العنوان</label><input class="inp" id="s-addr" value="${esc(s.address)}"></div>
          <div><label class="f">تذييل الوصل</label><input class="inp" id="s-foot" value="${esc(s.footer)}"></div>
          <div><button class="btn pri" data-act="save-settings">${ic('check')}حفظ</button></div>
        </div>
      </div>

      <div class="panel">
        <div class="section-title"><h3>${ic('bell')}الإشعارات على الموبايل</h3></div>
        <div class="grid">
          <label class="switch"><input type="checkbox" id="n-sale" ${n.onSale ? 'checked' : ''}><span class="tr"></span>إشعار عند كل بيع</label>
          <label class="switch"><input type="checkbox" id="n-pay" ${n.onPay ? 'checked' : ''}><span class="tr"></span>إشعار عند تسديد دين</label>
          <div class="box"><h4>1) تطبيق ntfy (الأسهل — يوصل حتى والموقع مسدود)</h4>
            <div class="cust-row"><input class="inp mono" id="n-topic" value="${esc(n.ntfyTopic)}" placeholder="اسم القناة"><button class="btn" data-act="ntfy-gen">توليد</button></div>
            <ol class="steps"><li>نزّل تطبيق <b>ntfy</b> من Play Store.</li><li>اضغط <b>+</b> واكتب نفس اسم القناة بالضبط واشترك.</li><li>احفظ هنا واضغط "تجربة".</li></ol>
            <div class="hint">خلّي الاسم صعب (اضغط توليد) — أي واحد يعرف الاسم يكدر يشوف الإشعارات.</div>
          </div>
          <div class="box"><h4>2) بوت تيليكرام</h4>
            <div><label class="f">توكن البوت</label><input class="inp mono" type="password" id="n-tg" value="${esc(n.tgToken)}" placeholder="123456:ABC…"></div>
            <div class="cust-row" style="margin-top:8px"><input class="inp mono" id="n-chat" value="${esc(n.tgChat)}" placeholder="رقم المحادثة (Chat ID)"><button class="btn" data-act="tg-chat">جلب تلقائي</button></div>
            <ol class="steps"><li>بتيليكرام ادخل على <b>@BotFather</b> ← /newbot ← انسخ التوكن.</li><li>ادخل على البوت مالتك واضغط <b>Start</b>.</li><li>الصق التوكن هنا واضغط "جلب تلقائي".</li></ol>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn pri" data-act="save-notify">${ic('check')}حفظ</button>
            <button class="btn" data-act="test-notify">${ic('bell')}تجربة</button>
            <button class="btn" data-act="local-notify">${Notify.localEnabled() ? 'إشعارات هذا الجهاز مفعّلة' : 'تفعيل إشعارات هذا الجهاز'}</button>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="section-title"><h3>${ic('cloud')}${Auth.fbMode() ? 'نسخة احتياطية على GitHub (اختياري)' : 'المزامنة بين الأجهزة (GitHub)'}</h3>
          <span class="badge ${badge}" style="${badge ? '' : 'background:var(--panel-3);color:var(--muted)'}">${esc(ss.msg)}</span></div>
        <div class="grid">
          <div class="two">
            <div><label class="f">اسم الحساب (Owner)</label><input class="inp num" id="g-owner" value="${esc(c.owner || 'abdallapsx')}"></div>
            <div><label class="f">repo البيانات (Private)</label><input class="inp num" id="g-repo" value="${esc(c.repo || 'national-isp-data')}"></div>
          </div>
          <div><label class="f">التوكن (Token) <span class="req">*</span></label><input class="inp num" type="password" id="g-token" value="${esc(c.token)}" placeholder="github_pat_…" autocomplete="off"></div>
          <div class="two">
            <div><label class="f">اسم هذا الجهاز</label><input class="inp" id="g-device" value="${esc(c.device || '')}" placeholder="${esc(Sync.deviceName())}"></div>
            <div><label class="f">الفرع</label><input class="inp num" id="g-branch" value="${esc(c.branch || 'main')}"></div>
          </div>
          <label class="switch"><input type="checkbox" id="g-auto" ${c.auto !== false ? 'checked' : ''}><span class="tr"></span>مزامنة تلقائية (بعد كل تغيير وكل 30 ثانية)</label>
          <div class="kv"><span>آخر مزامنة</span><b>${ago(ss.at)}</b></div>
          <div class="kv"><span>نسخة احتياطية يومية</span><b>backups/ داخل الـ repo</b></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn pri" data-act="sync-save">${ic('key')}حفظ وتجربة الاتصال</button>
            ${Sync.enabled() ? `<button class="btn" data-act="sync">${ic('refresh')}مزامنة الآن</button><button class="btn danger" data-act="sync-off">قطع</button>` : ''}
          </div>
          <div class="hint">التوكن يبقى بهذا الجهاز فقط. أي تغيير (مادّة، سعر، صورة، مستخدم، مصروف) يوصل لكل الأجهزة خلال ثواني.</div>
        </div>
      </div>

      <div class="panel">
        <div class="section-title"><h3>${ic('grid')}أصناف المواد</h3><button class="btn sm" data-act="add-cat">${ic('plus')}صنف</button></div>
        <div class="cat-list">
          ${db().categories.map(ct => `<div class="cat-item">
            <span class="stat-ico ph-${catIdx(ct.id)}">${ic(ct.icon)}</span>
            <input class="inp" value="${esc(ct.name)}" data-cat="${ct.id}">
            <select class="inp" data-cat-icon="${ct.id}">${CAT_ICONS.map(([k, l]) => `<option value="${k}" ${ct.icon === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
            <span class="small muted" style="white-space:nowrap">${db().items.filter(i => i.categoryId === ct.id).length}</span>
            <button class="icon-btn red" data-act="del-cat" data-id="${ct.id}">${ic('trash')}</button></div>`).join('')}
        </div>
        <div class="section-title" style="margin-top:16px"><h3>${ic('receiptOut')}بنود المصاريف</h3><button class="btn sm" data-act="add-expcat">${ic('plus')}بند</button></div>
        <div class="cat-list">
          ${db().expenseCats.map(ct => `<div class="cat-item"><input class="inp" value="${esc(ct.name)}" data-expcat="${ct.id}">
            <button class="icon-btn red" data-act="del-expcat" data-id="${ct.id}">${ic('trash')}</button></div>`).join('')}
        </div>
      </div>

      <div class="panel">
        <div class="section-title"><h3>${ic('down')}النسخ الاحتياطي</h3></div>
        <p class="small muted" style="margin-top:0;line-height:1.8">مع المزامنة: كل تغيير محفوظ بسجل GitHub، ونسخة يومية كاملة بمجلد <b class="mono">backups/</b>. وتكدر تنزّل نسخة على جهازك أيضاً.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn pri" data-act="export">${ic('down')}تنزيل نسخة احتياطية</button>
          <button class="btn" data-act="import">${ic('up')}استرجاع من ملف</button>
          <input type="file" id="import-file" accept=".json,application/json" hidden>
        </div>
        <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" data-act="seed">تحميل مواد تجريبية</button>
          ${Auth.isAdmin() ? `<button class="btn danger" data-act="reset">${ic('trash')}مسح كل البيانات</button>` : ''}
        </div>
      </div>
    </div></div>`;

  $$('[data-cat]').forEach(inp => inp.onchange = () => { if (inp.value.trim()) { Store.upsertCategory({ id: inp.dataset.cat, name: inp.value.trim() }); toast('تم'); } });
  $$('[data-cat-icon]').forEach(sel => sel.onchange = () => { Store.upsertCategory({ id: sel.dataset.catIcon, icon: sel.value }); render(); });
  $$('[data-expcat]').forEach(inp => inp.onchange = () => { if (inp.value.trim()) { Store.put('expenseCats', { id: inp.dataset.expcat, name: inp.value.trim() }); toast('تم'); } });
  $('#s-logo').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { Store.updateSettings({ logo: await compressImage(f, 256, 0.85, 'square') }); toast('تم تغيير الشعار'); render(); }
    catch { toast('تعذّر قراءة الصورة', 'err'); }
  };
  $('#import-file').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { Store.importJSON(await f.text()); toast('تم استرجاع البيانات'); render(); }
    catch (err) { toast('فشل الاسترجاع: ' + err.message, 'err'); }
  };
}
function readNotify() {
  return { ntfyTopic: $('#n-topic').value.trim(), tgToken: $('#n-tg').value.trim(), tgChat: $('#n-chat').value.trim(), onSale: $('#n-sale').checked, onPay: $('#n-pay').checked };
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

const VIEWS = { pos: viewPOS, sales: viewSales, items: viewItems, customers: viewCustomers, expenses: viewExpenses, cameras: viewCameras, printer: viewPrinter, admin: viewAdmin, settings: viewSettings };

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
  if (matchMedia('(min-width:901px)').matches) { const first = $('input:not([type=hidden]):not([type=file]):not([disabled]),select', root); first && setTimeout(() => first.focus(), 30); }
}
const closeModal = () => { $('#modal-root').innerHTML = ''; };
const modalOpen = () => !!$('#modal-root').innerHTML;

async function compressImage(file, max = 360, q = 0.75, mode) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const cv = document.createElement('canvas'), cx = cv.getContext('2d');
    if (mode === 'square') {
      const side = Math.min(img.naturalWidth, img.naturalHeight), sz = Math.min(max, side);
      cv.width = cv.height = sz;
      cx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, sz, sz);
      return cv.toDataURL('image/png');
    }
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', q);
  } finally { URL.revokeObjectURL(url); }
}

/* --- مادّة --- */
let pendingImg, pendingIcon;
function setPreview(src) {
  const it = { categoryId: $('#m-cat')?.value, icon: pendingIcon };
  $('#m-pv-img').innerHTML = src ? `<img src="${src}">` : `<span class="ph-${catIdx(it.categoryId)}" style="width:100%;height:100%;display:grid;place-items:center">${ic(itemIcon(it))}</span>`;
  $('#m-img-del').hidden = !src;
}
function itemModal(id) {
  const it = id ? db().items.find(i => i.id === id) : null;
  if (!can('items')) return;
  const pr = can('prices');
  pendingImg = undefined; pendingIcon = it?.icon || '';
  const unitOpts = [...new Set([...Store.UNITS, it?.unit].filter(Boolean))];
  const catSel = it?.categoryId || S.posCat || S.itemCat || db().categories[0]?.id || '';
  const cur = it && Store.image(it.id);
  const dis = pr ? '' : 'disabled';
  modal({
    title: it ? 'تعديل مادّة' : 'مادّة جديدة', sub: it ? esc(it.name) : 'اسمها وصورتها وسعر بيعها، ومخزونها الافتتاحيّ إن وُجد', wide: true,
    body: `
      <div class="img-pick">
        <label class="pv" for="m-img" id="m-pv-img"></label>
        <input type="file" accept="image/*" id="m-img" hidden>
        <div class="ctl">
          <div class="strong">الصورة أو الأيقونة</div>
          <div style="display:flex;gap:6px"><label class="btn sm" for="m-img">${ic('up')}اختيار صورة</label>
          <button class="btn sm danger" type="button" id="m-img-del">${ic('trash')}حذف الصورة</button></div>
          <div class="icon-pick" id="m-icons"><button type="button" data-ico="" class="${!pendingIcon ? 'on' : ''}" title="أيقونة الصنف">${ic('grid')}</button>${CAT_ICONS.map(([k, l]) => `<button type="button" data-ico="${k}" class="${pendingIcon === k ? 'on' : ''}" title="${l}">${ic(k)}</button>`).join('')}</div>
        </div>
      </div>
      <div><label class="f">اسم المادّة <span class="req">*</span></label><input class="inp" id="m-name" placeholder="مثل: راوتر TP-Link · كيبل Cat6 · فايبر 4 كور" value="${esc(it?.name || '')}"></div>
      <div class="two">
        <div><label class="f">سعر البيع (د.ع) <span class="req">*</span>${pr ? '' : ' <span class="muted">— بدون صلاحية</span>'}</label><input class="inp num" type="number" inputmode="numeric" min="0" step="any" id="m-price" value="${it?.price ?? ''}" ${dis}></div>
        <div><label class="f">الوحدة</label><select class="inp" id="m-unit">${unitOpts.map(u => `<option ${(it?.unit || 'قطعة') === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
      </div>
      <div class="two">
        <div><label class="f">الصنف</label><select class="inp" id="m-cat">${db().categories.map(c => `<option value="${c.id}" ${catSel === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div><label class="f">حدّ النواقص</label><input class="inp num" type="number" min="0" id="m-min" placeholder="${st().lowStock}" value="${it?.minStock ?? ''}"></div>
      </div>
      ${it ? `<div class="box"><h4>الكلفة والمخزون</h4>
        <div class="two">
          ${can('reports') ? `<div><label class="f">كلفة الوحدة (د.ع)</label><input class="inp num" type="number" min="0" step="any" id="m-cost" value="${it.cost}" ${dis}></div>` : ''}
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
        <div><label class="f">الرمز / الباركود</label><input class="inp num" id="m-code" value="${esc(it?.code || '')}"></div>
        <div><label class="f">ملاحظة</label><input class="inp" id="m-note" value="${esc(it?.note || '')}"></div>
      </div>`,
    foot: `<button class="btn pri big" data-act="save-item" data-id="${it?.id || ''}">${ic(it ? 'check' : 'plus')}${it ? 'حفظ التعديل' : 'إضافة المادّة'}</button>`,
    onMount: (r) => {
      setPreview(cur);
      $$('input:not([type=file])', r).forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') $('[data-act=save-item]').click(); }));
      $('#m-img', r).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { pendingImg = await compressImage(f); setPreview(pendingImg); } catch { toast('تعذّر قراءة الصورة', 'err'); }
        e.target.value = '';
      };
      $('#m-img-del', r).onclick = () => { pendingImg = null; setPreview(null); };
      $('#m-cat', r).onchange = () => setPreview(pendingImg === undefined ? cur : pendingImg);
      $('#m-icons', r).onclick = (e) => {
        const b = e.target.closest('[data-ico]'); if (!b) return;
        pendingIcon = b.dataset.ico; $$('#m-icons button').forEach(x => x.classList.toggle('on', x === b));
        if (pendingImg === undefined && cur) toast('الصورة تظهر بدل الأيقونة — احذف الصورة حتى تبيّن الأيقونة', 'warn');
        setPreview(pendingImg === undefined ? cur : pendingImg);
      };
    },
  });
}
function saveItem(id) {
  if (!can('items')) return;
  const it0 = id && db().items.find(i => i.id === id);
  const name = $('#m-name').value.trim(), price = can('prices') ? $('#m-price').value : String(it0?.price ?? '');
  if (!name) return toast('اكتب اسم المادّة', 'err');
  if (price === '' || +price < 0) return toast('اكتب سعر البيع', 'err');
  const code = $('#m-code').value.trim();
  if (code && db().items.some(i => i.code === code && i.id !== id)) return toast('هذا الرمز مستعمل لمادّة أخرى', 'err');
  const it = Store.upsertItem({
    id: id || undefined, name, price, code, note: $('#m-note').value.trim(), icon: pendingIcon,
    unit: $('#m-unit').value, categoryId: $('#m-cat').value, minStock: $('#m-min').value,
    cost: can('prices') ? $('#m-cost')?.value : undefined, qty: $('#m-qty')?.value, stock: $('#m-stock')?.value,
  });
  if (pendingImg !== undefined && !Store.setImage(it.id, pendingImg)) toast('مساحة التخزين ممتلئة — ما انحفظت الصورة', 'err');
  closeModal(); toast(id ? 'تم حفظ التعديل' : 'تمت إضافة المادّة'); render();
}

function restockModal(id) {
  const it = db().items.find(i => i.id === id);
  modal({
    icon: 'boxIn', color: 'c-blue', title: 'إدخال بضاعة', sub: `${esc(it.name)} — المتوفّر ${qtyFmt(it.stock)} ${esc(it.unit)}`,
    body: `<div class="two">
        <div><label class="f">الكمّية المُضافة (${esc(it.unit)}) <span class="req">*</span></label><input class="inp num" type="number" inputmode="decimal" min="0" step="any" id="r-qty"></div>
        ${can('prices') ? `<div><label class="f">كلفة الوحدة (د.ع)</label><input class="inp num" type="number" min="0" step="any" id="r-cost" value="${it.cost}"></div>` : ''}
      </div>
      <div><label class="f">ملاحظة</label><input class="inp" id="r-note" placeholder="مثل: اسم المورّد أو رقم الفاتورة"></div>`,
    foot: `<button class="btn pri big" data-act="save-restock" data-id="${id}">${ic('check')}إدخال</button>`,
  });
}
function custModal(id, fromPos) {
  const c = id ? db().customers.find(x => x.id === id) : null;
  modal({
    icon: 'users', color: 'c-violet', title: c ? 'تعديل مشترك' : 'مشترك جديد',
    body: `<div><label class="f">الاسم <span class="req">*</span></label><input class="inp" id="c-name" value="${esc(c?.name || '')}"></div>
      <div class="two">
        <div><label class="f">الهاتف</label><input class="inp num" type="tel" id="c-phone" value="${esc(c?.phone || '')}" placeholder="07xxxxxxxxx"></div>
        <div><label class="f">ملاحظة</label><input class="inp" id="c-note" value="${esc(c?.note || '')}" placeholder="المنطقة / رقم الاشتراك"></div>
      </div>`,
    foot: `<button class="btn pri big" data-act="save-cust" data-id="${c?.id || ''}" data-from="${fromPos ? 'pos' : ''}">${ic('check')}حفظ</button>`,
  });
}
function payModal(id, saleId) {
  const c = db().customers.find(x => x.id === id), d = Store.customerDebt(id);
  const sale = saleId && db().sales.find(x => x.id === saleId);
  const due = sale ? custLedger(id).rem.get(saleId) || 0 : d;
  modal({
    icon: 'hand', color: 'c-green', title: sale ? `تسديد وصل #${sale.no}` : 'تسديد دين',
    sub: `${esc(c.name)} — ${sale ? `باقي الوصل ${moneyTxt(due)} · إجمالي الدين ${moneyTxt(d)}` : `الدين الحالي ${moneyTxt(d)}`}`,
    body: `<div><label class="f">المبلغ المُسدَّد (د.ع) <span class="req">*</span></label><input class="inp num" type="number" inputmode="numeric" min="0" id="p-amt" value="${due}">
        <div class="quick" style="margin-top:8px"><button data-act="pay-fill" data-v="${due}">كامل ${moneyTxt(due)}</button><button data-act="pay-fill" data-v="${Math.round(due / 2)}">نصف</button>${[10000, 25000, 50000].filter(v => v < due).map(v => `<button class="num" data-act="pay-fill" data-v="${v}">${nf.format(v)}</button>`).join('')}</div>
        <div class="hint">تكدر تكتب أي مبلغ أقل — يتسجّل تسديد جزئي والباقي يبقى دين.</div></div>
      <div><label class="f">ملاحظة</label><input class="inp" id="p-note"></div>`,
    foot: `<button class="btn pri big" data-act="save-pay" data-id="${id}" data-sale="${saleId || ''}">${ic('check')}تسجيل التسديد</button>`,
  });
}
function statementModal(id) {
  const c = db().customers.find(x => x.id === id), L = custLedger(id);
  const rows = [
    ...db().sales.filter(s => s.customerId === id).map(s => ({ date: s.date, sale: s, debit: s.total, credit: s.paid })),
    ...db().payments.filter(p => p.customerId === id).map(p => ({ date: p.date, pay: p, debit: 0, credit: p.amount })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  let bal = 0;
  modal({
    icon: 'eye', color: 'c-violet', title: 'كشف حساب', sub: `${esc(c.name)}${c.phone ? ' — ' + esc(c.phone) : ''}${L.debt > 0 ? ` · الدين ${moneyTxt(L.debt)}${L.days ? ` · أقدم وصل قبل ${L.days} يوم` : ''}` : ''}`, wide: true,
    body: rows.length ? `<div class="tbl-wrap"><table class="tbl st-tbl">
      <thead><tr><th>التاريخ</th><th>الوصل</th><th>اسم المادّة</th><th>العدد</th><th>عليه</th><th>دفع</th><th>الرصيد</th><th></th></tr></thead>
      <tbody>${rows.map(r => {
        bal += r.debit - r.credit;
        if (r.sale) {
          const s = r.sale, left = L.rem.get(s.id) || 0;
          return `<tr>
            <td class="small num">${showDate(s.date)}</td>
            <td class="num strong">#${s.no}</td>
            <td class="small">${s.items.map(l => `<div>${esc(l.name)}</div>`).join('')}</td>
            <td class="small">${s.items.map(l => `<div><span class="num">${qtyFmt(l.qty)}</span> ${esc(l.unit)}</div>`).join('')}</td>
            <td>${money(s.total)}</td>
            <td class="t-green">${s.paid ? money(s.paid) : '—'}</td>
            <td class="strong ${bal > 0 ? 't-amber' : ''}">${money(bal)}</td>
            <td><div class="acts">${left > 0 && can('collect') ? `<button class="btn sm pri" data-act="pay-sale" data-id="${id}" data-sale="${s.id}" title="تسديد جزئي أو كامل لهذا الوصل">${ic('hand')}تسديد <span class="num">${nf.format(left)}</span></button>` : left <= 0 && s.total > s.paid ? '<span class="st-chip ok">مسدّد</span>' : ''}
              <button class="icon-btn" title="الوصل" data-act="receipt" data-id="${s.id}">${ic('receipt')}</button></div></td>
          </tr>`;
        }
        const p = r.pay, ps = p.saleId && db().sales.find(x => x.id === p.saleId);
        return `<tr class="pay-row">
          <td class="small num">${showDate(p.date)}</td>
          <td class="num small muted">${ps ? '#' + ps.no : ''}</td>
          <td class="small"><b class="t-green">${ic('hand')} تسديد${ps ? ' للوصل' : ''}</b>${p.note ? ` — ${esc(p.note)}` : ''}${p.user ? ` <span class="muted">(${esc(p.user)})</span>` : ''}</td>
          <td class="muted">—</td><td class="muted">—</td>
          <td class="t-green strong">${money(p.amount)}</td>
          <td class="strong ${bal > 0 ? 't-amber' : ''}">${money(bal)}</td>
          <td>${can('removeDebt') ? `<button class="icon-btn red" title="حذف التسديد" data-act="del-pay" data-id="${p.id}" data-cust="${id}">${ic('trash')}</button>` : ''}</td>
        </tr>`;
      }).join('')}</tbody></table></div>` : '<div class="empty">لا توجد حركات</div>',
    foot: L.debt > 0 && can('collect') ? `<button class="btn pri" data-act="pay-debt" data-id="${id}">${ic('hand')}تسديد من الدين الكلّي</button>` : '',
  });
}

/* --- الوصل --- */
function showReceipt(id) {
  const s = db().sales.find(x => x.id === id); if (!s) return;
  modal({
    icon: 'receipt', title: `وصل رقم ${s.no}`, sub: `${showDate(s.date)} — ${showTime(s.date)}`, body: receiptHTML(s),
    foot: `<button class="btn pri big" data-act="print" data-id="${id}">${ic('print')}طباعة</button><button class="btn big" data-act="close">إغلاق</button>`,
  });
}
function printHTML(html) {
  let css = $('#print-page-css'); if (!css) { css = document.createElement('style'); css.id = 'print-page-css'; document.head.appendChild(css); }
  css.textContent = PR.paper === 'a4' ? '@page{size:A4;margin:12mm}' : `@page{size:${PR.paper}mm auto;margin:2mm}`;
  $('#print-area').innerHTML = Array.from({ length: PR.copies || 1 }, () => html).join('<div style="page-break-after:always"></div>');
  setTimeout(() => { if (IN_APP) window.Android.print('وصل'); else window.print(); }, 50);
}
function printSale(id) { const s = db().sales.find(x => x.id === id); if (s) printHTML(receiptHTML(s)); }

function confirmBox(text, onYes, yesLabel = 'تأكيد') {
  modal({
    icon: 'alert', color: 'c-red', title: 'تأكيد', body: `<div style="line-height:1.8">${text}</div>`,
    foot: `<button class="btn danger big" id="yes">${ic('check')}${yesLabel}</button><button class="btn big" data-act="close">إلغاء</button>`,
    onMount: (r) => { $('#yes', r).onclick = () => { closeModal(); onYes(); }; },
  });
}
function toast(msg, type = '') {
  const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3800);
}
const denied = () => toast('ما عندك صلاحية لهذا الإجراء', 'err');

/* =================================================================
   الأحداث
   ================================================================= */
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id;
  if (a === 'close-bg' && e.target !== el) return;
  if (el.tagName === 'A') return;
  e.preventDefault();
  switch (a) {
    case 'go': go(el.dataset.page); break;
    case 'refresh': render(); toast('تم التحديث'); break;
    case 'period': setPeriod(el.dataset.k); render(); break;
    case 'close': case 'close-bg': closeModal(); break;
    case 'my-account': {
      const u = me();
      modal({ icon: 'user', color: 'c-violet', title: 'حسابي', sub: esc(u.username),
        body: `<div class="kv"><span>الاسم</span><b>${esc(u.name)}</b></div><div class="kv"><span>الدور</span><b>${u.role === 'admin' ? 'مدير' : 'موظّف'}</b></div>
          ${Auth.fbMode() ? `<div class="box"><h4 class="t-red">حذف الحساب</h4><p class="small muted" style="margin:0 0 10px;line-height:1.8">يحذف حساب الدخول وعضويتك بالمتجر نهائياً. سجلّات المبيعات اللي سوّيتها تبقى محفوظة لحسابات المتجر.</p>
            <button class="btn danger" data-act="del-my-account">${ic('trash')}حذف حسابي نهائياً</button></div>` : ''}
          <div class="kv"><span>نسخة النظام</span><b class="num">v${APP_VERSION}</b></div>
          <button class="btn" data-act="check-update">${ic('refresh')}فحص التحديثات</button>
          <a class="small muted" href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية</a>`,
      });
      break;
    }
    case 'check-update': closeModal(); checkUpdate(false); break;
    case 'del-my-account':
      confirmBox('متأكد تريد تحذف حسابك <b>نهائياً</b>؟ ما تكدر ترجعه.', async () => {
        try { await FB.deleteMyAccount(); toast('تم حذف الحساب'); setTimeout(() => location.reload(), 800); } catch (err) { toast(err.message, 'err'); }
      }, 'حذف نهائي');
      break;
    case 'logout': confirmBox('تسجيل خروج من هذا الجهاز؟', logout, 'خروج'); break;

    /* الكاشير */
    case 'pos-cat': S.posCat = id; render(); break;
    case 'add': if (S.arrange) return; addToCart(id); break;
    case 'arrange': S.arrange = !S.arrange; render(); if (S.arrange) toast('اسحب المواد لترتيبها'); break;
    case 'arrange-reset': confirmBox('إرجاع الترتيب التلقائي (حسب الصنف والاسم)؟', () => { db().items.forEach(i => { delete i.order; i.updatedAt = Date.now(); }); Store.save(); render(); }, 'إرجاع'); break;
    case 'to-cart': $('#cart')?.scrollIntoView({ behavior: 'smooth' }); break;
    case 'qty': {
      const i = +el.dataset.idx, l = S.cart[i];
      if (+el.dataset.d > 0) addToCart(l.itemId, 1);
      else { l.qty = Store.round(l.qty - 1); if (l.qty <= 0) S.cart.splice(i, 1); renderCart(); renderProducts(); }
      break;
    }
    case 'clear-cart': Object.assign(S, { cart: [], discount: 0, received: '' }); renderCart(); renderProducts(); break;
    case 'pay': if (el.dataset.k !== 'cash' && !can('debtSale')) return denied(); S.payType = el.dataset.k; renderCart(); break;
    case 'recv': S.received = el.dataset.v; renderCart(); break;
    case 'checkout': checkout(); break;

    /* المبيعات */
    case 'receipt': showReceipt(id); break;
    case 'print': printSale(id); break;
    case 'del-sale': {
      if (!can('removeDebt')) return denied();
      const s = db().sales.find(x => x.id === id);
      confirmBox(`إلغاء الوصل رقم <b>${s.no}</b> بمبلغ ${moneyTxt(s.total)}؟<br><span class="small muted">تُرجَع الكمّيات للمخزون ويُلغى الدين المرتبط به.</span>`,
        () => { Store.deleteSale(id); toast('تم إلغاء البيع'); render(); }, 'إلغاء البيع');
      break;
    }

    /* المواد */
    case 'new-item': if (!(can('items') && can('prices'))) return denied(); itemModal(); break;
    case 'edit-item': if (!can('items')) return denied(); itemModal(id); break;
    case 'save-item': saveItem(id); break;
    case 'restock': if (!can('items')) return denied(); restockModal(id); break;
    case 'save-restock': {
      const q = +$('#r-qty').value; if (!(q > 0)) return toast('اكتب الكمّية', 'err');
      const it = db().items.find(i => i.id === id), rc = $('#r-cost');
      Store.addStock(id, q, rc && rc.value !== '' ? +rc.value : it.cost, $('#r-note').value.trim() || 'إدخال مخزون');
      closeModal(); toast('تم إدخال البضاعة'); render(); break;
    }
    case 'del-item': {
      if (!(can('items') && can('prices'))) return denied();
      const it = db().items.find(i => i.id === id);
      confirmBox(`حذف المادّة <b>${esc(it.name)}</b>؟<br><span class="small muted">المبيعات السابقة تبقى محفوظة.</span>`, () => { Store.deleteItem(id); S.cart = S.cart.filter(l => l.itemId !== id); toast('تم الحذف'); render(); }, 'حذف');
      break;
    }
    case 'seed':
      if (!(can('items') && can('prices'))) return denied();
      if (db().items.length && !confirm('ستُضاف مواد تجريبية فوق موادّك الحالية. متابعة؟')) return;
      Store.seedDemo(); toast('تمت إضافة مواد تجريبية — عدّل الأسعار حسب أسعارك'); render(); break;

    /* المشتركين */
    case 'new-cust': if (!can('customers')) return denied(); custModal(null, el.dataset.from === 'pos'); break;
    case 'edit-cust': if (!can('customers')) return denied(); custModal(id); break;
    case 'save-cust': {
      const name = $('#c-name').value.trim(); if (!name) return toast('اكتب اسم المشترك', 'err');
      const c = Store.upsertCustomer({ id: id || undefined, name, phone: $('#c-phone').value.trim(), note: $('#c-note').value.trim() });
      closeModal(); toast('تم الحفظ');
      if (el.dataset.from === 'pos' && c) S.customerId = c.id;
      render(); break;
    }
    case 'del-cust': {
      if (!can('removeDebt')) return denied();
      const c = db().customers.find(x => x.id === id), d = Store.customerDebt(id);
      if (d > 0) return toast(`لا يمكن حذف مشترك عليه دين (${moneyTxt(d)})`, 'err');
      confirmBox(`حذف المشترك <b>${esc(c.name)}</b>؟`, () => { Store.deleteCustomer(id); toast('تم الحذف'); render(); }, 'حذف');
      break;
    }
    case 'pay-debt': if (!can('collect')) return denied(); payModal(id); break;
    case 'pay-sale': if (!can('collect')) return denied(); payModal(id, el.dataset.sale); break;
    case 'pay-fill': $('#p-amt').value = el.dataset.v; break;
    case 'alerts': alertsModal(); break;
    case 'save-debt-days': { const n = Math.max(1, Math.min(365, +$('#debt-days').value || 15)); Store.updateSettings({ debtDays: n }); toast('تم الحفظ'); alertsModal(); renderRail(); break; }
    case 'save-pay': {
      const amt = +$('#p-amt').value; if (!(amt > 0)) return toast('اكتب المبلغ', 'err');
      const c = db().customers.find(x => x.id === id), debt = Store.customerDebt(id), saleId = el.dataset.sale || null;
      if (amt > debt && !can('removeDebt')) return toast(`المبلغ أكبر من الدين (${moneyTxt(debt)})`, 'err');
      Store.addPayment(id, amt, $('#p-note').value.trim(), me().username, saleId); closeModal(); toast(amt < debt ? 'تم تسجيل تسديد جزئي' : 'تم تسجيل التسديد'); render();
      if (saleId) statementModal(id);
      if (st().notify.onPay) Notify.remote(`💵 تسديد دين — ${moneyTxt(amt)}`, `${c.name}\nالباقي عليه: ${moneyTxt(Store.customerDebt(id))}\n👤 ${me().name}`, ['moneybag']);
      break;
    }
    case 'statement': statementModal(id); break;
    case 'del-pay': { if (!can('removeDebt')) return denied(); const cust = el.dataset.cust; confirmBox('حذف هذا التسديد؟', () => { Store.deletePayment(id); render(); statementModal(cust); }, 'حذف'); break; }

    /* المصاريف */
    case 'new-exp': expModal(); break;
    case 'edit-exp': expModal(id); break;
    case 'exp-cat': S.expCat = id; render(); break;
    case 'exp-tab': S.expTab = el.dataset.k; render(); break;
    case 'exp-month': S.expMonth = +el.dataset.n === 0 ? '' : shiftMonth(S.expMonth || Store.monthKey(), +el.dataset.n); render(); break;
    case 'save-exp': {
      const amt = +$('#x-amt').value; if (!(amt > 0)) return toast('اكتب المبلغ', 'err');
      const dd = getDate('x-date'); const d = dd ? new Date(dd + 'T12:00:00') : new Date();
      const ex = id && db().expenses.find(x => x.id === id);
      Store.put('expenses', { id: id || undefined, category: $('#x-cat').value, amount: amt, date: d.toISOString(), note: $('#x-note').value.trim(), user: ex?.user || me().username }, 'x');
      closeModal(); toast('تم الحفظ'); S.expTab = 'other'; render(); break;
    }
    case 'del-exp': confirmBox('حذف هذا المصروف؟', () => { Store.del('expenses', id); render(); }, 'حذف'); break;
    case 'new-ob': obModal(null, el.dataset.kind); break;
    case 'edit-ob': obModal(id); break;
    case 'save-ob': {
      const name = $('#o-name').value.trim(), amt = +$('#o-amt').value;
      if (!name) return toast('اكتب الاسم', 'err'); if (!(amt > 0)) return toast('اكتب المبلغ الشهري', 'err');
      const ob = Store.put('obligations', { id: id || undefined, kind: $('#o-kind').value, name, amount: amt, phone: $('#o-phone').value.trim(),
        dueDay: Math.min(28, Math.max(1, +$('#o-day').value || 1)), startMonth: $('#o-start').value, location: $('#o-loc').value.trim(), active: $('#o-active').checked }, 'ob');
      // تحديث المستحقّات غير المدفوعة (هذا الشهر وبعده) بالمبلغ الجديد
      db().dues.filter(d => d.obligationId === ob.id && d.status !== 'paid' && d.month >= Store.monthKey()).forEach(d => { d.amount = amt; d.name = name; d.kind = ob.kind; d.updatedAt = Date.now(); });
      db().dues.filter(d => d.obligationId === ob.id && d.status !== 'paid' && d.month < ob.startMonth).forEach(d => { d.status = 'void'; Store.db.deleted[d.id] = Date.now(); });
      db().dues = db().dues.filter(d => d.status !== 'void');
      Store.save(); Store.ensureDues();
      closeModal(); toast('تم الحفظ'); S.expTab = ob.kind === 'salary' ? 'salary' : 'rent'; render(); break;
    }
    case 'del-ob': {
      const ob = db().obligations.find(x => x.id === id);
      confirmBox(`حذف <b>${esc(ob.name)}</b>؟<br><span class="small muted">الدفعات السابقة تبقى بسجلّ المصاريف، والمستحقّات غير المدفوعة تنحذف.</span>`, () => {
        db().dues.filter(d => d.obligationId === id && d.status !== 'paid').forEach(d => { Store.db.deleted[d.id] = Date.now(); });
        db().dues = db().dues.filter(d => !(d.obligationId === id && d.status !== 'paid'));
        Store.del('obligations', id); render();
      }, 'حذف');
      break;
    }
    case 'pay-due': payDueModal(id); break;
    case 'save-pay-due': {
      const amt = +$('#d-amt').value; if (!(amt > 0)) return toast('اكتب المبلغ', 'err');
      const dd = getDate('d-date') || ymd(new Date());
      Store.put('dues', { id, status: 'paid', paidAmount: amt, paidAt: new Date(dd + 'T12:00:00').toISOString(), paidBy: me().username, note: $('#d-note').value.trim() });
      closeModal(); toast('تم تسجيل الدفع'); render(); break;
    }
    case 'unpay-due': confirmBox('إرجاع هذا المستحقّ إلى "غير مدفوع"؟', () => { Store.put('dues', { id, status: 'unpaid', paidAmount: null, paidAt: null, paidBy: null }); closeModal(); render(); }, 'إرجاع'); break;
    case 'ob-history': obHistoryModal(id); break;

    /* الكاميرات */
    case 'new-cam': camModal(); break;
    case 'edit-cam': camModal(id); break;
    case 'save-cam': {
      const g = (k) => $('#k-' + k).value.trim();
      if (!g('name')) return toast('اكتب اسم الموقع', 'err');
      Store.put('cameras', { id: id || undefined, ...Object.fromEntries(['name', 'phone', 'location', 'status', 'type', 'brand', 'channels', 'serial', 'ip', 'port', 'user', 'pass', 'link', 'note'].map(k => [k, g(k)])), installDate: showDay(getDate('k-installDate')), warranty: showDay(getDate('k-warranty')) }, 'cam');
      closeModal(); toast('تم الحفظ'); render(); break;
    }
    case 'del-cam': confirmBox('حذف هذا الموقع؟', () => { Store.del('cameras', id); render(); }, 'حذف'); break;
    case 'cam-pass': { const sp = $(`[data-pass="${id}"]`); const c = db().cameras.find(x => x.id === id); if (sp) sp.textContent = sp.textContent.startsWith('•') ? c.pass : '••••••'; break; }
    case 'cam-copy': { const c = db().cameras.find(x => x.id === id); try { await navigator.clipboard.writeText(c.pass); toast('تم نسخ كلمة السر'); } catch { toast(c.pass); } break; }

    /* الطابعة */
    case 'pr-paper': PR.paper = el.dataset.k; savePR(); render(); break;
    case 'print-test': printHTML(receiptHTML($('#view')._demo || {}, rcDraft || rcLayout())); break;
    case 'rc-add': rcDraft.push(el.dataset.k === 'sep' ? { id: Store.uid('r'), k: 'sep', on: true, style: 'dashed' } : { id: Store.uid('r'), k: 'text', on: true, size: 12, align: 'center', text: '' }); rcRefresh(true); break;
    case 'rc-reset': confirmBox('إرجاع تصميم الوصل للافتراضي؟', () => { rcDraft = RC_DEF(); Store.updateSettings({ receipt: rcDraft }); render(); }, 'إرجاع'); break;

    /* المدير */
    case 'new-user': userModal(); break;
    case 'edit-user': userModal(id); break;
    case 'save-user': {
      try {
        await Auth.saveUser({
          id: id || undefined, username: $('#u-user').value, name: $('#u-name').value.trim(), password: $('#u-pass').value,
          role: $('#u-role').value, perms: $$('#u-perms input:checked').map(x => x.value), active: $('#u-active').checked,
        });
        closeModal(); toast('تم حفظ المستخدم'); render();
      } catch (err) { toast(err.message, 'err'); }
      break;
    }
    case 'del-user': {
      const u = db().users.find(x => x.id === id);
      confirmBox(`حذف المستخدم <b>${esc(u.name)}</b>؟<br><span class="small muted">مبيعاته السابقة تبقى محفوظة باسمه.</span>`, () => { try { Auth.deleteUser(id); render(); } catch (err) { toast(err.message, 'err'); } }, 'حذف');
      break;
    }
    case 'dev-block': { const d = db().devices.find(x => x.id === id); Store.put('devices', { id, blocked: !d.blocked }); toast(d.blocked ? 'تم الحظر — يتوقف الجهاز عند مزامنته القادمة' : 'تم رفع الحظر'); render(); break; }
    case 'dev-del': confirmBox('حذف هذا الجهاز من القائمة؟<br><span class="small muted">إذا بعده يملك التوكن، يرجع يظهر — استعمل الحظر أو غيّر التوكن.</span>', () => { Store.del('devices', id); render(); }, 'حذف'); break;

    /* الإعدادات */
    case 'save-settings':
      Store.updateSettings({
        shopName: $('#s-name').value.trim() || 'المكتب الوطني للإنترنت', phone: $('#s-phone').value.trim(),
        address: $('#s-addr').value.trim(), footer: $('#s-foot').value.trim(), lowStock: Math.max(0, +$('#s-low').value || 0),
      });
      toast('تم الحفظ'); render(); break;
    case 'logo-del': Store.updateSettings({ logo: '' }); render(); break;
    case 'add-cat': Store.upsertCategory({ name: 'صنف جديد' }); render(); setTimeout(() => { const l = $$('[data-cat]').pop(); l.focus(); l.select(); }, 20); break;
    case 'del-cat':
      if (db().items.some(i => i.categoryId === id)) return toast('لا يمكن حذف صنف فيه مواد', 'err');
      Store.deleteCategory(id); render(); break;
    case 'add-expcat': Store.put('expenseCats', { name: 'بند جديد' }, 'e'); render(); setTimeout(() => { const l = $$('[data-expcat]').pop(); l.focus(); l.select(); }, 20); break;
    case 'del-expcat':
      if (db().expenses.some(x => x.category === id)) return toast('لا يمكن حذف بند عليه مصاريف', 'err');
      Store.del('expenseCats', id); render(); break;
    case 'export': {
      const fname = `watani-pos-backup-${ymd(new Date())}.json`;
      if (IN_APP) {
        const b64 = btoa(unescape(encodeURIComponent(Store.exportJSON(true))));
        const where = window.Android.saveFile(fname, b64, 'application/json');
        toast(where ? `انحفظت النسخة بمجلّد التنزيلات: ${fname}` : 'فشل الحفظ', where ? '' : 'err'); break;
      }
      const blob = new Blob([Store.exportJSON(true)], { type: 'application/json' });
      const a2 = document.createElement('a'); a2.href = URL.createObjectURL(blob);
      a2.download = `watani-pos-backup-${ymd(new Date())}.json`; document.body.appendChild(a2); a2.click(); a2.remove();
      setTimeout(() => URL.revokeObjectURL(a2.href), 2000);
      toast('تم تنزيل النسخة الاحتياطية'); break;
    }
    case 'import': $('#import-file').click(); break;
    case 'reset':
      if (!Auth.isAdmin()) return denied();
      confirmBox('مسح <b>كل</b> البيانات بهذا الجهاز؟<br><span class="small t-red">إذا المزامنة مفعّلة، البيانات ترجع من GitHub. خذ نسخة احتياطية أولاً.</span>',
        () => { Store.reset(); S.cart = []; logout(); }, 'مسح الكل');
      break;

    /* الإشعارات */
    case 'ntfy-gen': $('#n-topic').value = 'watani-' + Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8); break;
    case 'tg-chat': {
      const tk = $('#n-tg').value.trim(); if (!tk) return toast('الصق توكن البوت أولاً', 'err');
      try { const r = await Notify.testTelegramChat(tk); $('#n-chat').value = r.id; toast(`تم — المحادثة: ${r.name}`); }
      catch (err) { toast(err.message || 'فشل الاتصال بتيليكرام', 'err'); }
      break;
    }
    case 'save-notify': Store.updateSettings({ notify: readNotify() }); toast('تم الحفظ — يوصل لكل الأجهزة'); break;
    case 'test-notify':
      Store.updateSettings({ notify: readNotify() });
      Notify.remote('🔔 تجربة إشعار', `${st().shopName}\nمن جهاز: ${Sync.deviceName()}`, ['bell']);
      Notify.local('🔔 تجربة إشعار', 'الإشعارات تعمل على هذا الجهاز');
      toast('تم الإرسال — تأكد من الموبايل'); break;
    case 'local-notify':
      try { await Notify.enableLocal(); toast('تم تفعيل الإشعارات بهذا الجهاز'); Notify.local('✅ تم التفعيل', 'راح توصلك إشعارات المبيعات من باقي الأجهزة'); render(); }
      catch (err) { toast(err.message, 'err'); }
      break;

    /* المزامنة */
    case 'fb-link': try { FB.saveConfig($('#fb-cfg').value); toast('تم — جارٍ إعادة التشغيل'); setTimeout(() => location.reload(), 600); } catch (err) { toast(err.message, 'err'); } break;
    case 'fb-unlink': confirmBox('فصل هذا الجهاز عن Firebase؟ يرجع يشتغل بالبيانات المحلّية.', () => { FB.clearConfig(); FB.logout().finally(() => location.reload()); }, 'فصل'); break;
    case 'mem-edit': memberModal(id, !!el.dataset.approve); break;
    case 'mem-save': {
      const role = $('#u-role').value, perms = $$('#u-perms input:checked').map(x => x.value);
      const data = { name: $('#m-nm').value.trim(), role, perms: role === 'admin' ? [] : perms, status: el.dataset.approve ? 'active' : ($('#u-active').checked ? 'active' : 'disabled') };
      if (id === FB.member?.uid && (role !== 'admin' || data.status !== 'active')) return toast('ما تكدر تشيل صلاحية المدير من حسابك', 'err');
      try { await FB.updateMember(id, data); closeModal(); toast(el.dataset.approve ? 'تمت الموافقة — يكدر يدخل هسة' : 'تم الحفظ'); }
      catch (err) { toast(err.code === 'permission-denied' ? 'ما عندك صلاحية' : err.message, 'err'); }
      break;
    }
    case 'mem-reject': confirmBox('رفض طلب الانضمام؟', async () => { try { await FB.updateMember(id, { status: 'rejected' }); } catch (err) { toast(err.message, 'err'); } }, 'رفض'); break;
    case 'mem-del': { const m = FB.members.find(x => x.uid === id); confirmBox(`حذف حساب <b>${esc(m?.name || '')}</b> من المتجر؟<br><span class="small muted">مبيعاته السابقة تبقى محفوظة.</span>`, async () => { try { await FB.deleteMember(id); } catch (err) { toast(err.message, 'err'); } }, 'حذف'); break; }
    case 'mem-reset': { const m = FB.members.find(x => x.uid === id); try { await FB.resetPassword(m.email); toast(`انرسل رابط تغيير كلمة المرور إلى ${m.email}`); } catch (err) { toast(err.message, 'err'); } break; }
    case 'sync':
      if (Auth.fbMode()) { FB.syncNow(); if (Sync.enabled()) Sync.syncNow(); toast('جارٍ المزامنة'); break; }
      if (!Sync.enabled()) { if (can('settings')) { go('settings'); toast('فعّل المزامنة من هنا', 'warn'); } else toast('المزامنة غير مفعّلة — راجع المدير', 'warn'); break; }
      Sync.syncNow().then(ok => ok ? toast('تمت المزامنة') : ok === false && toast(Sync.status.msg, Sync.status.state === 'offline' ? 'warn' : 'err'));
      break;
    case 'sync-save': syncSave(el); break;
    case 'sync-off': Sync.disconnect(); toast('تم قطع المزامنة بهذا الجهاز'); render(); break;
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
  if (!me() || $('#shell').hidden) return;
  if (e.key === 'F2') { e.preventDefault(); if (S.page !== 'pos') go('pos'); else $('#pos-search')?.focus(); }
  if (e.key === 'F9' && S.page === 'pos' && !modalOpen()) { e.preventDefault(); checkout(); }
  if (e.key === 'Enter' && e.target.classList?.contains('prod')) e.target.click();
});
window.addEventListener('hashchange', () => { const p = location.hash.slice(1); if (p in PAGES && p !== S.page && me()) go(p); });

/* --- وصول بيانات من جهاز آخر --- */
Store.onChange((src, detail) => {
  if (src !== 'remote' || $('#shell').hidden) { if (!$('#shell').hidden) renderRail(); return; }
  if (!me()) return showLogin('تم إيقاف حسابك أو حذفه');
  // إشعار على هذا الجهاز بالمبيعات الجديدة من الأجهزة الثانية
  const fresh = (detail?.newSales || []).filter(s => s.device !== Sync.deviceId && Date.now() - new Date(s.date) < 10 * 60000);
  fresh.slice(0, 3).forEach(s => Notify.local(`🛒 بيع جديد #${s.no} — ${moneyTxt(s.total)}`, `${s.items.map(l => l.name).join('، ')}\n${s.user || ''} · ${devName(s.device)}`));
  S.cart = S.cart.filter(l => db().items.some(i => i.id === l.itemId));
  if (modalOpen()) return renderRail();
  const a = document.activeElement;
  const typing = a && (a.tagName === 'INPUT' || a.tagName === 'SELECT');
  if (S.page === 'pos') { renderRail(); renderProducts(); if (!(typing && $('#cart')?.contains(a))) renderCart(); }
  else if (typing && a.id) rerenderKeep(a.id);
  else if (!typing) render();
});
FB.onStatus((s) => {
  if (s.state === 'blocked') { S.fbMsg = 'هذا الجهاز محظور من المدير'; FB.logout(); return; }
  if (!$('#shell').hidden) renderRail();
});
FB.onMembers(() => { if (!$('#shell').hidden && S.page === 'admin' && !modalOpen()) render(); else if (!$('#shell').hidden) renderRail(); });
Sync.onStatus((s) => {
  if (s.state === 'blocked') { if (Auth.fbMode()) { S.fbMsg = 'هذا الجهاز محظور من المدير'; FB.logout(); return; } Auth.logout(); showLogin('هذا الجهاز محظور من المدير'); return; }
  renderRail();
  if ((S.page === 'settings' || S.page === 'admin') && !modalOpen() && document.activeElement?.tagName !== 'INPUT' && !$('#shell').hidden) render();
});

/* --- فحص التحديثات: إذا نزلت نسخة جديدة يطلع شريط "تحديث" --- */
async function checkUpdate(silent) {
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    const j = await r.json();
    if (j.version && j.version !== APP_VERSION) {
      if (!$('#upd-bar')) {
        const d = document.createElement('div'); d.id = 'upd-bar'; d.className = 'upd-bar';
        d.innerHTML = `${ic('refresh')}<span>نسخة جديدة <b class="num">v${esc(j.version)}</b>${j.notes ? ` — ${esc(j.notes)}` : ''}</span><button class="btn sm pri" id="upd-go">تحديث الآن</button>`;
        document.body.appendChild(d);
        $('#upd-go').onclick = applyUpdate;
      }
      // إذا الفاتورة فارغة وما كو نافذة مفتوحة نحدّث مباشرة
      if (!S.cart.length && !modalOpen() && document.visibilityState === 'visible' && !silent) applyUpdate();
    } else if (!silent && j.version) toast(`النظام محدّث — v${APP_VERSION}`);
  } catch {}
}
async function applyUpdate() {
  try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch {}
  try { const rs = await navigator.serviceWorker?.getRegistrations(); await Promise.all((rs || []).map(r => r.update())); } catch {}
  location.reload();
}
setTimeout(() => checkUpdate(true), 4000);
setInterval(() => checkUpdate(true), 3 * 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(true); });

/* --- زر الرجوع بتطبيق الأندرويد --- */
window.__androidBack = () => {
  if ($('#dp-pop')) { closeDP(); return true; }
  if (modalOpen()) { closeModal(); return true; }
  if (!$('#shell').hidden && S.page !== 'pos' && PAGES.pos.ok()) { go('pos'); return true; }
  return false;
};

/* --- التشغيل --- */
(async function boot() {
  if (!FB.enabled()) { if (me()) start(); else { showLogin(); Sync.setWho(() => ''); Sync.start(); } return; }
  showSplash('جارٍ الاتصال بكوكل…');
  try { await FB.init(); } catch (e) { return showSplash(e.message, true); }
  FB.onAuth((u) => fbRoute(u));
})();
})();
