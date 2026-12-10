/* ===== تسجيل الدخول والصلاحيات =====
   كلمات المرور تُخزَّن مُشفّرة (SHA-256 مع salt) — ولا تُكتب بأي مكان بالواجهة.
*/
const Auth = (() => {
  const SESSION = 'watani_session', FAILS = 'watani_fails';

  const PERMS = [
    ['sell',       'البيع من الكاشير'],
    ['debtSale',   'البيع بالدين والجزئي'],
    ['discount',   'الخصم وتغيير السعر داخل الفاتورة'],
    ['collect',    'تسجيل تسديد الديون'],
    ['customers',  'إضافة وتعديل المشتركين'],
    ['removeDebt', 'إلغاء المبيعات وحذف الديون والتسديدات'],
    ['items',      'إضافة وتعديل المواد وإدخال البضاعة'],
    ['prices',     'تغيير أسعار البيع والكلفة'],
    ['reports',    'رؤية الأرباح والكلف'],
    ['expenses',   'المصاريف'],
    ['cameras',    'الكاميرات'],
    ['settings',   'الإعدادات'],
  ];
  const EMPLOYEE_DEFAULT = ['sell', 'debtSale', 'collect', 'customers', 'cameras'];

  async function hash(salt, pass) {
    const data = new TextEncoder().encode(`${salt}:${pass}`);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  const newSalt = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');

  let session = null;
  try { session = JSON.parse(localStorage.getItem(SESSION)); } catch {}

  const fbMode = () => typeof FB !== 'undefined' && FB.enabled();
  const user = () => {
    if (fbMode()) {
      const m = FB.member;
      if (!m || m.status !== 'active') return null;
      return { id: m.uid, username: m.email, name: m.name || m.email, role: m.role, perms: m.perms || [], active: true };
    }
    if (!session) return null;
    const u = Store.db.users.find(x => x.id === session.uid);
    if (!u || u.active === false) return null;
    return u;
  };
  const isAdmin = () => user()?.role === 'admin';
  const can = (p) => { const u = user(); if (!u) return false; return u.role === 'admin' || (u.perms || []).includes(p); };

  async function login(username, pass) {
    const f = JSON.parse(localStorage.getItem(FAILS) || '{"n":0,"t":0}');
    if (f.n >= 5 && Date.now() - f.t < 60000) throw new Error(`محاولات كثيرة — انتظر ${Math.ceil((60000 - (Date.now() - f.t)) / 1000)} ثانية`);
    const u = Store.db.users.find(x => x.username.toLowerCase() === String(username).trim().toLowerCase());
    const ok = u && u.active !== false && (await hash(u.salt, pass)) === u.hash;
    if (!ok) {
      localStorage.setItem(FAILS, JSON.stringify({ n: f.n + 1, t: Date.now() }));
      throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');
    }
    localStorage.removeItem(FAILS);
    session = { uid: u.id, at: Date.now() };
    localStorage.setItem(SESSION, JSON.stringify(session));
    return u;
  }
  function logout() { session = null; localStorage.removeItem(SESSION); if (fbMode()) FB.logout(); }

  async function saveUser({ id, username, name, password, role, perms, active }) {
    username = String(username || '').trim();
    if (!/^[a-zA-Z0-9_.\-]{3,}$/.test(username)) throw new Error('اسم المستخدم: 3 أحرف إنجليزية أو أرقام على الأقل');
    if (Store.db.users.some(u => u.username.toLowerCase() === username.toLowerCase() && u.id !== id)) throw new Error('اسم المستخدم موجود');
    const ex = id && Store.db.users.find(u => u.id === id);
    if (!ex && !password) throw new Error('اكتب كلمة المرور');
    if (password && password.length < 6) throw new Error('كلمة المرور 6 أحرف على الأقل');
    if (ex && ex.role === 'admin' && (role !== 'admin' || active === false)) {
      const admins = Store.db.users.filter(u => u.role === 'admin' && u.active !== false);
      if (admins.length <= 1) throw new Error('لازم يبقى مدير واحد على الأقل');
    }
    const o = { id, username, name: name || username, role, perms: role === 'admin' ? [] : perms, active: active !== false };
    if (password) { o.salt = newSalt(); o.hash = await hash(o.salt, password); }
    return Store.put('users', o, 'u');
  }
  function deleteUser(id) {
    const u = Store.db.users.find(x => x.id === id);
    if (u?.role === 'admin' && Store.db.users.filter(x => x.role === 'admin' && x.active !== false).length <= 1) throw new Error('لا يمكن حذف آخر مدير');
    if (id === session?.uid) throw new Error('لا يمكن حذف حسابك الحالي');
    Store.del('users', id);
  }
  const usingDefaultPassword = () => { if (fbMode()) return false; const u = user(); return u && u.id === 'u-admin' && u.salt === 'default'; };
  // الاسم الظاهر لأي مستخدم (من حسابات كوكل أو المحلّية)
  const nameOf = (username) => (fbMode() && FB.members.find(m => m.email === username)?.name) || Store.db.users.find(u => u.username === username)?.name || username;

  return { PERMS, EMPLOYEE_DEFAULT, user, isAdmin, can, login, logout, saveUser, deleteUser, usingDefaultPassword, nameOf, fbMode };
})();
