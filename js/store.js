/* ===== طبقة البيانات — تُحفظ في المتصفّح (localStorage) ===== */
const Store = (() => {
  const KEY = 'watani_pos_v1';

  const DEFAULT_CATEGORIES = [
    { id: 'c-router', name: 'راوترات' },
    { id: 'c-utp',    name: 'كيبل UTP' },
    { id: 'c-fiber',  name: 'كيبل فايبر (ألياف ضوئية)' },
    { id: 'c-conv',   name: 'محوّلات' },
    { id: 'c-acc',    name: 'ملحقات' },
  ];

  const UNITS = ['قطعة', 'متر', 'لفّة', 'كرتون', 'علبة'];

  const blank = () => ({
    version: 1,
    settings: {
      shopName: 'المكتب الوطني للإنترنت',
      phone: '',
      address: '',
      footer: 'شكراً لتعاملكم معنا',
      lowStock: 5,
    },
    categories: DEFAULT_CATEGORIES.map(c => ({ ...c })),
    items: [],
    customers: [],
    sales: [],
    payments: [],
    movements: [],
    seq: { sale: 1 },
  });

  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || blank(); }
  catch { db = blank(); }
  // ضمان وجود كل المفاتيح عند الترقية
  db = Object.assign(blank(), db);
  db.settings = Object.assign(blank().settings, db.settings);

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch (e) { console.error(e); return false; }
  };

  const uid = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const round = (n) => Math.round((+n || 0) * 100) / 100;

  /* ---------- المواد ---------- */
  function upsertItem(data) {
    if (data.id) {
      const it = db.items.find(i => i.id === data.id);
      Object.assign(it, {
        name: data.name, categoryId: data.categoryId, unit: data.unit,
        price: +data.price, code: data.code, note: data.note,
        minStock: data.minStock === '' ? null : +data.minStock,
      });
      if (data.cost !== undefined && data.cost !== '') it.cost = +data.cost;
      save(); return it;
    }
    const it = {
      id: uid('i'), name: data.name, categoryId: data.categoryId, unit: data.unit || 'قطعة',
      price: +data.price, cost: +data.cost || 0, stock: 0,
      code: data.code || '', note: data.note || '',
      minStock: data.minStock === '' || data.minStock == null ? null : +data.minStock,
      createdAt: new Date().toISOString(),
    };
    db.items.push(it);
    if (+data.qty > 0) addStock(it.id, +data.qty, +data.cost || 0, 'مخزون افتتاحي', false);
    save(); return it;
  }

  // إضافة كمية مع حساب متوسّط الكلفة المرجّح
  function addStock(itemId, qty, unitCost, note = 'إدخال مخزون', persist = true) {
    const it = db.items.find(i => i.id === itemId);
    qty = +qty; unitCost = +unitCost;
    if (!it || !(qty > 0)) return;
    const oldQty = Math.max(it.stock, 0);
    if (unitCost >= 0 && (oldQty + qty) > 0) {
      it.cost = round((oldQty * it.cost + qty * unitCost) / (oldQty + qty));
    }
    it.stock = round(it.stock + qty);
    db.movements.push({ id: uid('m'), itemId, type: 'in', qty, cost: unitCost, note, date: new Date().toISOString() });
    if (persist) save();
  }

  function adjustStock(itemId, newQty, note = 'جرد / تعديل') {
    const it = db.items.find(i => i.id === itemId);
    if (!it) return;
    const diff = round(+newQty - it.stock);
    it.stock = round(+newQty);
    db.movements.push({ id: uid('m'), itemId, type: 'adjust', qty: diff, cost: it.cost, note, date: new Date().toISOString() });
    save();
  }

  function deleteItem(id) {
    db.items = db.items.filter(i => i.id !== id);
    save();
  }

  /* ---------- المشتركين ---------- */
  function upsertCustomer(data) {
    if (data.id) {
      Object.assign(db.customers.find(c => c.id === data.id), { name: data.name, phone: data.phone, note: data.note });
      save(); return;
    }
    const c = { id: uid('u'), name: data.name, phone: data.phone || '', note: data.note || '', createdAt: new Date().toISOString() };
    db.customers.push(c); save(); return c;
  }

  function customerDebt(id) {
    const sold = db.sales.filter(s => s.customerId === id).reduce((a, s) => a + (s.total - s.paid), 0);
    const paid = db.payments.filter(p => p.customerId === id).reduce((a, p) => a + p.amount, 0);
    return round(sold - paid);
  }

  function addPayment(customerId, amount, note = '') {
    db.payments.push({ id: uid('p'), customerId, amount: +amount, note, date: new Date().toISOString() });
    save();
  }

  function deleteCustomer(id) {
    db.customers = db.customers.filter(c => c.id !== id);
    save();
  }

  /* ---------- البيع ---------- */
  function createSale({ lines, discount, customerId, paid, note }) {
    for (const l of lines) {
      const it = db.items.find(i => i.id === l.itemId);
      if (!it) throw new Error('مادّة غير موجودة');
      if (l.qty > it.stock + 1e-9) throw new Error(`الكمية غير كافية: ${it.name} (المتوفّر ${it.stock})`);
    }
    const items = lines.map(l => {
      const it = db.items.find(i => i.id === l.itemId);
      return { itemId: it.id, name: it.name, unit: it.unit, qty: +l.qty, price: +l.price, cost: it.cost };
    });
    const subtotal = round(items.reduce((a, l) => a + l.qty * l.price, 0));
    const total = round(subtotal - (+discount || 0));
    const cust = db.customers.find(c => c.id === customerId);
    const sale = {
      id: uid('s'), no: db.seq.sale++, date: new Date().toISOString(),
      customerId: cust ? cust.id : null, customerName: cust ? cust.name : '',
      items, subtotal, discount: round(+discount || 0), total,
      paid: round(Math.min(+paid, total)), note: note || '',
    };
    items.forEach(l => { const it = db.items.find(i => i.id === l.itemId); it.stock = round(it.stock - l.qty); });
    db.sales.push(sale);
    save();
    return sale;
  }

  // إلغاء البيع وإرجاع الكمية للمخزون
  function deleteSale(id) {
    const s = db.sales.find(x => x.id === id);
    if (!s) return;
    s.items.forEach(l => { const it = db.items.find(i => i.id === l.itemId); if (it) it.stock = round(it.stock + l.qty); });
    db.sales = db.sales.filter(x => x.id !== id);
    save();
  }

  const saleCost = (s) => round(s.items.reduce((a, l) => a + l.qty * l.cost, 0));
  const saleProfit = (s) => round(s.total - saleCost(s));

  /* ---------- نسخ احتياطي ---------- */
  function exportJSON() { return JSON.stringify(db, null, 2); }
  function importJSON(text) {
    const d = JSON.parse(text);
    if (!d || !Array.isArray(d.items) || !Array.isArray(d.sales)) throw new Error('ملف غير صالح');
    db = Object.assign(blank(), d);
    db.settings = Object.assign(blank().settings, d.settings);
    save();
  }
  function reset() { db = blank(); save(); }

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
    demo.forEach(([name, categoryId, unit, price, cost, qty]) =>
      upsertItem({ name, categoryId, unit, price, cost, qty, code: '', note: '', minStock: '' }));
  }

  return {
    get db() { return db; }, UNITS, save, uid, round,
    upsertItem, addStock, adjustStock, deleteItem,
    upsertCustomer, customerDebt, addPayment, deleteCustomer,
    createSale, deleteSale, saleCost, saleProfit,
    exportJSON, importJSON, reset, seedDemo,
  };
})();
