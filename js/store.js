/* ===== طبقة البيانات — محلياً (localStorage) + قابلة للدمج للمزامنة بين الأجهزة =====
   - المخزون والكلفة يُحسبان من الحركات والمبيعات (لا يُخزَّن رقم ثابت) حتى يندمجان صحيح بين جهازين.
   - كل سجل له id فريد، والمحذوف يُسجَّل في deleted حتى لا يرجع بعد المزامنة.
   - الصور مخزّنة بمفتاح منفصل ومضغوطة.
*/
const Store = (() => {
  const KEY = 'watani_pos_v2', OLD_KEY = 'watani_pos_v1', IMG_KEY = 'watani_pos_imgs_v2';

  const DEFAULT_CATEGORIES = [
    { id: 'c-router', name: 'راوترات', icon: 'router' },
    { id: 'c-utp',    name: 'كيبل UTP', icon: 'cable' },
    { id: 'c-fiber',  name: 'كيبل فايبر', icon: 'zap' },
    { id: 'c-conv',   name: 'محوّلات', icon: 'plug' },
    { id: 'c-acc',    name: 'ملحقات', icon: 'tag' },
    { id: 'c-cam',    name: 'كامرات مراقبة', icon: 'cctv' },
  ];
  const DEFAULT_EXP = [
    { id: 'e-towers', name: 'إيجار الأبراج' }, { id: 'e-shop', name: 'إيجار المحل' },
    { id: 'e-salary', name: 'رواتب الموظفين' }, { id: 'e-power', name: 'كهرباء ومولّدة' },
    { id: 'e-bw', name: 'سعات وإنترنت' }, { id: 'e-maint', name: 'صيانة ومعدّات' }, { id: 'e-other', name: 'أخرى' },
  ];
  // المدير الافتراضي — تُغيَّر كلمة المرور من لوحة المدير
  const DEFAULT_ADMIN = { id: 'u-admin', username: 'admin', name: 'المدير', role: 'admin', salt: 'default',
    hash: '8938e28d00cc4d0b087f84900e8b17bb489132fb161466446704226cdc4ca338', perms: [], active: true, updatedAt: 0 };
  const UNITS = ['قطعة', 'متر', 'لفّة', 'كرتون', 'علبة'];
  const now = () => Date.now();
  const iso = () => new Date().toISOString();
  const uid = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const round = (n) => Math.round((+n || 0) * 1000) / 1000;

  const blank = () => ({
    version: 2,
    settings: { shopName: 'المكتب الوطني للإنترنت', phone: '', address: '', footer: 'شكراً لتعاملكم معنا', lowStock: 5, logo: '', debtDays: 15,
      notify: { ntfyTopic: '', tgToken: '', tgChat: '', onSale: true, onPay: true }, updatedAt: 0 },
    categories: DEFAULT_CATEGORIES.map(c => ({ ...c, updatedAt: 0 })),
    items: [], customers: [], sales: [], payments: [], movements: [],
    users: [{ ...DEFAULT_ADMIN }], devices: [], expenses: [],
    expenseCats: DEFAULT_EXP.map(c => ({ ...c, updatedAt: 0 })), cameras: [],
    obligations: [], dues: [],
    deleted: {},
  });

  /* ---------- تحميل ---------- */
  let db, imgs, listeners = [];
  function normalize(d) {
    const b = blank();
    d = Object.assign(b, d || {});
    d.settings = Object.assign(blank().settings, d.settings);
    d.settings.notify = Object.assign(blank().settings.notify, d.settings.notify || {});
    d.deleted = d.deleted || {};
    // إضافة العناصر الافتراضية الجديدة للبيانات القديمة (إذا ما انحذفت)
    const ensure = (arr, defs) => defs.forEach(x => { if (!arr.some(a => a.id === x.id) && !d.deleted[x.id]) arr.push({ ...x, updatedAt: 0 }); });
    ensure(d.categories, DEFAULT_CATEGORIES); ensure(d.expenseCats, DEFAULT_EXP);
    if (!d.users.some(u => u.role === 'admin' && u.active !== false)) ensure(d.users, [DEFAULT_ADMIN]);
    return d;
  }
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  if (!db) db = migrateV1() || blank();
  db = normalize(db);
  try { imgs = JSON.parse(localStorage.getItem(IMG_KEY)) || {}; } catch { imgs = {}; }

  // ترقية بيانات النسخة الأولى (كان المخزون رقماً ثابتاً)
  function migrateV1() {
    let o; try { o = JSON.parse(localStorage.getItem(OLD_KEY)); } catch { return null; }
    if (!o || !Array.isArray(o.items)) return null;
    const d = normalize(o);
    d.version = 2;
    d.categories.forEach(c => { c.updatedAt = c.updatedAt || 0; c.icon = c.icon || (DEFAULT_CATEGORIES.find(x => x.id === c.id) || {}).icon || 'tag'; });
    d.items.forEach(it => {
      it.updatedAt = it.updatedAt || now();
      const moved = d.movements.filter(m => m.itemId === it.id).reduce((a, m) => a + m.qty, 0);
      const sold = d.sales.reduce((a, s) => a + s.items.filter(l => l.itemId === it.id).reduce((x, l) => x + l.qty, 0), 0);
      const diff = round(it.stock - (moved - sold));
      if (diff) d.movements.push({ id: uid('m'), itemId: it.id, type: 'adjust', qty: diff, cost: it.cost, note: 'ترقية', date: '1970-01-01T00:00:00.000Z' });
      if (it.cost) d.movements.push({ id: uid('m'), itemId: it.id, type: 'cost', qty: 0, cost: it.cost, note: 'ترقية', date: iso() });
    });
    d.customers.forEach(c => c.updatedAt = c.updatedAt || now());
    delete d.seq;
    return d;
  }

  /* ---------- حساب المخزون والكلفة ---------- */
  function recalc() {
    const map = {};
    db.items.forEach(it => map[it.id] = { stock: 0, cost: 0 });
    const ev = [];
    db.movements.forEach(m => ev.push({ d: m.date, k: 0, m }));
    db.sales.forEach(s => ev.push({ d: s.date, k: 1, s }));
    ev.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.k - b.k);
    for (const e of ev) {
      if (e.m) {
        const x = map[e.m.itemId]; if (!x) continue;
        if (e.m.type === 'in') {
          const base = Math.max(x.stock, 0);
          x.cost = base + e.m.qty > 0 ? (base * x.cost + e.m.qty * e.m.cost) / (base + e.m.qty) : e.m.cost;
          x.stock += e.m.qty;
        } else if (e.m.type === 'adjust') x.stock += e.m.qty;
        else if (e.m.type === 'cost') x.cost = e.m.cost;
      } else {
        e.s.items.forEach(l => { const x = map[l.itemId]; if (x) x.stock -= l.qty; });
      }
    }
    db.items.forEach(it => { it.stock = round(map[it.id].stock); it.cost = Math.round(map[it.id].cost); });
  }

  /* ---------- حفظ ---------- */
  function persist() {
    const clean = { ...db, items: db.items.map(({ stock, cost, ...r }) => r) };
    localStorage.setItem(KEY, JSON.stringify(clean));
  }
  function save(source = 'local') {
    recalc();
    try { persist(); } catch (e) { console.error(e); }
    listeners.forEach(f => f(source));
  }
  function saveImgs() {
    try { localStorage.setItem(IMG_KEY, JSON.stringify(imgs)); return true; }
    catch (e) { console.error(e); return false; }
  }
  const onChange = (f) => listeners.push(f);
  const kill = (id) => { db.deleted[id] = now(); };

  /* ---------- عام: إضافة/تعديل/حذف لأي مجموعة ---------- */
  function put(coll, data, prefix = 'x') {
    const ex = data.id && db[coll].find(x => x.id === data.id);
    if (ex) { Object.assign(ex, data, { updatedAt: now() }); save(); return ex; }
    const o = { createdAt: iso(), ...data, id: data.id || uid(prefix), updatedAt: now() };
    db[coll].push(o); save(); return o;
  }
  function del(coll, id) { db[coll] = db[coll].filter(x => x.id !== id); kill(id); save(); }

  /* ---------- ترتيب المواد بالكاشير ---------- */
  function setOrder(ids) {
    let changed = false;
    ids.forEach((id, i) => { const it = db.items.find(x => x.id === id); if (it && it.order !== i) { it.order = i; it.updatedAt = now(); changed = true; } });
    if (changed) save();
  }

  /* ---------- الالتزامات الشهرية (رواتب، إيجارات) ---------- */
  const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const nextMonth = (k) => { const [y, m] = k.split('-').map(Number); return monthKey(new Date(y, m, 1)); };
  // ينشئ مستحقّ "غير مدفوع" لكل التزام فعّال بكل شهر (من شهر البداية لهذا الشهر) — id ثابت حتى ما يتكرّر بين الأجهزة
  function ensureDues() {
    const cur = monthKey(); let added = 0;
    db.obligations.forEach(ob => {
      if (ob.active === false || db.deleted[ob.id]) return;
      let k = ob.startMonth || monthKey(new Date(ob.createdAt || Date.now())), guard = 0;
      while (k <= cur && guard++ < 36) {
        const id = `due-${ob.id}-${k}`;
        if (!db.deleted[id] && !db.dues.some(d => d.id === id)) {
          db.dues.push({ id, obligationId: ob.id, month: k, amount: +ob.amount || 0, name: ob.name, kind: ob.kind, status: 'unpaid', createdAt: iso(), updatedAt: 0 });
          added++;
        }
        k = nextMonth(k);
      }
    });
    if (added) save();
    return added;
  }

  /* ---------- المواد ---------- */
  function upsertItem(data) {
    let it = data.id && db.items.find(i => i.id === data.id);
    const fields = {
      name: data.name, categoryId: data.categoryId, unit: data.unit || 'قطعة', price: +data.price,
      code: data.code || '', note: data.note || '', icon: data.icon || '',
      minStock: data.minStock === '' || data.minStock == null ? null : +data.minStock, updatedAt: now(),
    };
    if (it) {
      Object.assign(it, fields);
      if (data.cost !== undefined && data.cost !== '' && +data.cost !== it.cost)
        db.movements.push({ id: uid('m'), itemId: it.id, type: 'cost', qty: 0, cost: +data.cost, note: 'تعديل الكلفة', date: iso() });
      if (data.stock !== undefined && data.stock !== '' && round(+data.stock - it.stock))
        db.movements.push({ id: uid('m'), itemId: it.id, type: 'adjust', qty: round(+data.stock - it.stock), cost: 0, note: 'جرد', date: iso() });
    } else {
      it = { id: uid('i'), createdAt: iso(), ...fields };
      db.items.push(it);
      if (+data.qty > 0) db.movements.push({ id: uid('m'), itemId: it.id, type: 'in', qty: +data.qty, cost: +data.cost || 0, note: 'مخزون افتتاحي', date: iso() });
      else if (+data.cost > 0) db.movements.push({ id: uid('m'), itemId: it.id, type: 'cost', qty: 0, cost: +data.cost, note: 'كلفة', date: iso() });
    }
    save(); return it;
  }
  function addStock(itemId, qty, unitCost, note = 'إدخال مخزون') {
    if (!(+qty > 0)) return;
    db.movements.push({ id: uid('m'), itemId, type: 'in', qty: +qty, cost: +unitCost || 0, note, date: iso() });
    save();
  }
  function deleteItem(id) {
    db.items = db.items.filter(i => i.id !== id); kill(id);
    if (imgs[id]) setImage(id, null);
    save();
  }

  /* ---------- الصور ---------- */
  const image = (id) => imgs[id]?.d || null;
  function setImage(id, dataUrl) {
    imgs[id] = { d: dataUrl || null, at: now() };
    imgs._dirty = true;
    const ok = saveImgs();
    listeners.forEach(f => f('img'));
    return ok;
  }

  /* ---------- الأصناف ---------- */
  function upsertCategory(c) {
    const ex = c.id && db.categories.find(x => x.id === c.id);
    if (ex) Object.assign(ex, c, { updatedAt: now() });
    else db.categories.push({ id: uid('c'), icon: 'tag', ...c, updatedAt: now() });
    save();
  }
  function deleteCategory(id) { db.categories = db.categories.filter(c => c.id !== id); kill(id); save(); }

  /* ---------- المشتركين ---------- */
  function upsertCustomer(data) {
    const ex = data.id && db.customers.find(c => c.id === data.id);
    if (ex) { Object.assign(ex, { name: data.name, phone: data.phone, note: data.note, updatedAt: now() }); save(); return ex; }
    const c = { id: uid('u'), name: data.name, phone: data.phone || '', note: data.note || '', createdAt: iso(), updatedAt: now() };
    db.customers.push(c); save(); return c;
  }
  function customerDebt(id) {
    const sold = db.sales.filter(s => s.customerId === id).reduce((a, s) => a + (s.total - s.paid), 0);
    const paid = db.payments.filter(p => p.customerId === id).reduce((a, p) => a + p.amount, 0);
    return Math.round(sold - paid);
  }
  function addPayment(customerId, amount, note = '', user = '', saleId = null) { const p = { id: uid('p'), customerId, amount: +amount, note, user, saleId, date: iso() }; db.payments.push(p); save(); return p; }
  function deletePayment(id) { db.payments = db.payments.filter(p => p.id !== id); kill(id); save(); }
  function deleteCustomer(id) { db.customers = db.customers.filter(c => c.id !== id); kill(id); save(); }

  /* ---------- البيع ---------- */
  // رقم الفاتورة يبدأ من جديد كل يوم
  const nextSaleNo = () => { const t = new Date().toDateString(); return db.sales.filter(s => new Date(s.date).toDateString() === t).reduce((m, s) => Math.max(m, s.no || 0), 0) + 1; };
  function createSale({ lines, discount, customerId, paid, received, user, device, customerName, customerPhone }) {
    recalc();
    const need = {};
    lines.forEach(l => need[l.itemId] = (need[l.itemId] || 0) + +l.qty);
    for (const id in need) {
      const it = db.items.find(i => i.id === id);
      if (!it) throw new Error('مادّة غير موجودة');
      if (need[id] > it.stock + 1e-9) throw new Error(`الكمية غير كافية: ${it.name} (المتوفّر ${it.stock})`);
    }
    const items = lines.map(l => {
      const it = db.items.find(i => i.id === l.itemId);
      return { itemId: it.id, name: it.name, unit: it.unit, qty: +l.qty, price: +l.price, cost: it.cost };
    });
    const subtotal = Math.round(items.reduce((a, l) => a + l.qty * l.price, 0));
    const total = Math.round(subtotal - (+discount || 0));
    const cust = db.customers.find(c => c.id === customerId);
    const sale = {
      id: uid('s'), no: nextSaleNo(), date: iso(),
      customerId: cust ? cust.id : null, customerName: cust ? cust.name : (customerName || ''), customerPhone: cust ? (cust.phone || '') : (customerPhone || ''),
      items, subtotal, discount: Math.round(+discount || 0), total,
      paid: Math.round(Math.min(+paid, total)), received: +received || 0,
      user: user || '', device: device || '',
    };
    db.sales.push(sale); save();
    return sale;
  }
  function deleteSale(id) { db.sales = db.sales.filter(x => x.id !== id); kill(id); save(); }
  const saleCost = (s) => Math.round(s.items.reduce((a, l) => a + l.qty * l.cost, 0));
  const saleProfit = (s) => Math.round(s.total - saleCost(s));

  function updateSettings(o) { Object.assign(db.settings, o, { updatedAt: now() }); save(); }

  /* ---------- الدمج (للمزامنة) ---------- */
  function mergeData(remote) {
    remote = normalize(remote);
    const del = { ...remote.deleted };
    for (const k in db.deleted) del[k] = Math.max(del[k] || 0, db.deleted[k]);
    const lww = (a, b) => {
      const m = new Map();
      [...a, ...b].forEach(x => { const o = m.get(x.id); if (!o || (x.updatedAt || 0) > (o.updatedAt || 0)) m.set(x.id, x); });
      return [...m.values()].filter(x => !del[x.id]);
    };
    const union = (a, b) => {
      const m = new Map();
      [...a, ...b].forEach(x => { if (!m.has(x.id)) m.set(x.id, x); });
      return [...m.values()].filter(x => !del[x.id]);
    };
    const strip = (arr) => arr.map(({ stock, cost, ...r }) => r);
    const before = JSON.stringify(exportObj());
    const oldSales = new Set(db.sales.map(s => s.id)), oldPays = new Set(db.payments.map(p => p.id));
    db = {
      version: 2,
      settings: (remote.settings.updatedAt || 0) > (db.settings.updatedAt || 0) ? remote.settings : db.settings,
      categories: lww(db.categories, remote.categories),
      items: lww(strip(db.items), strip(remote.items)),
      customers: lww(db.customers, remote.customers),
      sales: union(db.sales, remote.sales).sort((a, b) => a.date.localeCompare(b.date)),
      payments: union(db.payments, remote.payments),
      movements: union(db.movements, remote.movements),
      users: lww(db.users, remote.users),
      devices: lww(db.devices, remote.devices),
      expenses: lww(db.expenses, remote.expenses),
      expenseCats: lww(db.expenseCats, remote.expenseCats),
      cameras: lww(db.cameras, remote.cameras),
      obligations: lww(db.obligations, remote.obligations),
      dues: lww(db.dues, remote.dues),
      deleted: del,
    };
    db = normalize(db);
    recalc(); persist();
    const changed = before !== JSON.stringify(exportObj());
    const newSales = db.sales.filter(s => !oldSales.has(s.id));
    const newPays = db.payments.filter(p => !oldPays.has(p.id));
    if (changed) listeners.forEach(f => f('remote', { newSales, newPays }));
    return changed;
  }
  function mergeImages(remote) {
    let changed = false;
    for (const id in remote) {
      if (id.startsWith('_')) continue;
      if (!imgs[id] || (remote[id].at || 0) > (imgs[id].at || 0)) { imgs[id] = remote[id]; changed = true; }
    }
    if (changed) { saveImgs(); listeners.forEach(f => f('remote')); }
    return changed;
  }
  const imagesObj = () => { const o = {}; for (const k in imgs) if (!k.startsWith('_') && !db.deleted[k]) o[k] = imgs[k]; return o; };
  const imgDirty = () => !!imgs._dirty;
  const clearImgDirty = () => { delete imgs._dirty; saveImgs(); };

  /* ---------- نسخ احتياطي ---------- */
  function exportObj() { return { ...db, items: db.items.map(({ stock, cost, ...r }) => r) }; }
  const exportJSON = (withImages) => JSON.stringify(withImages ? { ...exportObj(), images: imagesObj() } : exportObj());
  function importJSON(text) {
    const d = JSON.parse(text);
    if (!d || !Array.isArray(d.items) || !Array.isArray(d.sales)) throw new Error('ملف غير صالح');
    if (d.images) { imgs = d.images; imgs._dirty = true; saveImgs(); delete d.images; }
    if (!d.version || d.version < 2) { localStorage.setItem(OLD_KEY, JSON.stringify(d)); db = normalize(migrateV1()); }
    else db = normalize(d);
    save();
  }
  function reset() { db = blank(); imgs = {}; saveImgs(); save(); }

  /* ---------- أمثلة ---------- */
  function seedDemo() {
    const demo = [
      ['راوتر TP-Link Archer C6', 'c-router', 'قطعة', 45000, 38000, 10],
      ['راوتر Tenda AC10', 'c-router', 'قطعة', 35000, 29000, 8],
      ['راوتر Mercusys MR30G', 'c-router', 'قطعة', 30000, 25000, 6],
      ['كيبل UTP Cat6 — بالمتر', 'c-utp', 'متر', 500, 300, 305],
      ['كيبل UTP Cat6 — كرتون 305م', 'c-utp', 'كرتون', 85000, 70000, 4],
      ['كيبل UTP Cat5e — بالمتر', 'c-utp', 'متر', 350, 200, 305],
      ['فايبر دروب 1 كور — بالمتر', 'c-fiber', 'متر', 250, 150, 1000],
      ['فايبر دروب 2 كور — بالمتر', 'c-fiber', 'متر', 350, 220, 1000],
      ['فايبر 4 كور — بالمتر', 'c-fiber', 'متر', 600, 400, 500],
      ['فايبر 12 كور — بالمتر', 'c-fiber', 'متر', 1500, 1100, 300],
      ['فايبر 24 كور — بالمتر', 'c-fiber', 'متر', 2500, 1900, 200],
      ['باتش كورد فايبر SC/UPC 3م', 'c-fiber', 'قطعة', 3000, 1750, 40],
      ['ميديا كونفرتر 10/100/1000', 'c-conv', 'قطعة', 18000, 14000, 10],
      ['موديول SFP 1.25G', 'c-conv', 'قطعة', 12000, 9000, 12],
      ['أداپتر باور 12V 1A', 'c-conv', 'قطعة', 4000, 2500, 25],
      ['POE إنجكتر 24V', 'c-conv', 'قطعة', 7000, 5000, 15],
      ['رأس RJ45 Cat6 (علبة 100)', 'c-acc', 'علبة', 10000, 7000, 10],
      ['كونيكتر فايبر سريع SC/APC', 'c-acc', 'قطعة', 1500, 900, 100],
    ];
    demo.forEach(([name, categoryId, unit, price, cost, qty]) => {
      const it = { id: uid('i'), createdAt: iso(), name, categoryId, unit, price, code: '', note: '', minStock: null, updatedAt: now() };
      db.items.push(it);
      db.movements.push({ id: uid('m'), itemId: it.id, type: 'in', qty, cost, note: 'مخزون افتتاحي', date: iso() });
    });
    save();
  }

  recalc();
  return {
    get db() { return db; }, UNITS, uid, round, save, onChange, recalc, put, del, setOrder, ensureDues, monthKey,
    upsertItem, addStock, deleteItem, image, setImage,
    upsertCategory, deleteCategory,
    upsertCustomer, customerDebt, addPayment, deletePayment, deleteCustomer,
    createSale, deleteSale, saleCost, saleProfit, nextSaleNo, updateSettings,
    mergeData, mergeImages, imagesObj, imgDirty, clearImgDirty,
    exportJSON, exportObj, importJSON, reset, seedDemo,
  };
})();
