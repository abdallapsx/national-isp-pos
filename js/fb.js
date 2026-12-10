/* ===== Firebase (كوكل): الحسابات + حفظ البيانات بـ Firestore + مزامنة فورية =====
   - الدخول: إيميل وباسوورد أو حساب كوكل. الحساب الجديد "بانتظار موافقة المدير".
   - البيانات: shops/main/<المجموعة>/<السجل> — كل سجل وثيقة مستقلّة.
   - المزامنة تقرأ بس اللي تغيّر (حقل _ts من سيرفر كوكل) حتى تبقى ضمن الحدّ المجاني.
*/
const FB = (() => {
  const CFG_KEY = 'watani_fb_cfg', TS_KEY = 'watani_fb_ts', PUSH_KEY = 'watani_fb_pushed', MEM_KEY = 'watani_fb_member';
  const SHOP = 'main', V = '10.12.2';
  const COLLS = ['categories', 'items', 'customers', 'sales', 'payments', 'movements', 'devices', 'expenses', 'expenseCats', 'cameras', 'obligations', 'dues'];
  let config = null;
  try { config = window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey ? window.FIREBASE_CONFIG : JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); } catch {}
  let auth, fs, ready = false, member = null, members = [], unsubs = [], memberUnsub = null, membersUnsub = null;
  let statusL = [], membersL = [];
  let status = { state: 'off', msg: 'Firebase غير مفعّل', at: 0 };
  let lastTs = load(TS_KEY, {}), pushed = load(PUSH_KEY, { c: {}, s: '', img: {}, del: {} });
  let initial = new Set(), pushTimer = null, pushing = false, pushAgain = false, mergeBuf = null, mergeTimer = null;

  function load(k, d) { try { return Object.assign(d, JSON.parse(localStorage.getItem(k)) || {}); } catch { return d; } }
  const saveTs = () => localStorage.setItem(TS_KEY, JSON.stringify(lastTs));
  const savePushed = () => { try { localStorage.setItem(PUSH_KEY, JSON.stringify(pushed)); } catch {} };
  const enabled = () => !!(config && config.apiKey && config.projectId);
  const set = (state, msg) => { status = { state, msg, at: state === 'ok' ? Date.now() : status.at }; statusL.forEach(f => f(status)); };

  // ترتيب ثابت للمفاتيح حتى نقارن السجلات صحيح
  const stable = (v) => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined && k !== '_ts').sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'
    : JSON.stringify(v === undefined ? null : v);
  const hash = (o) => { const s = stable(o); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };

  /* ---------- تحميل مكتبة كوكل ---------- */
  function script(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('تعذّر تحميل مكتبة Firebase — تأكد من الإنترنت')); document.head.appendChild(s); });
  }
  async function init() {
    if (!enabled()) return false;
    if (ready) return true;
    if (!window.firebase) {
      const base = `https://www.gstatic.com/firebasejs/${V}/`;
      await script(base + 'firebase-app-compat.js');
      await Promise.all([script(base + 'firebase-auth-compat.js'), script(base + 'firebase-firestore-compat.js')]);
    }
    firebase.initializeApp(config);
    auth = firebase.auth();
    fs = firebase.firestore();
    try { fs.settings({ ignoreUndefinedProperties: true, merge: true }); } catch {}
    try { await fs.enablePersistence({ synchronizeTabs: true }); } catch {}
    try { auth.languageCode = 'ar'; } catch {}
    ready = true;
    return true;
  }
  const shop = () => fs.collection('shops').doc(SHOP);
  const TS = () => firebase.firestore.FieldValue.serverTimestamp();

  /* ---------- الإعداد ---------- */
  function saveConfig(text) {
    let c = text;
    if (typeof text === 'string') {
      const m = text.match(/\{[\s\S]*\}/); if (!m) throw new Error('الصق كود الإعداد (firebaseConfig) كامل');
      // يقبل JSON أو كود JavaScript مثل اللي يعطيه Firebase
      const js = m[0].replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":').replace(/'/g, '"').replace(/,\s*}/g, '}');
      c = JSON.parse(js);
    }
    if (!c.apiKey || !c.projectId || !c.authDomain) throw new Error('الإعداد ناقص — لازم بيه apiKey و authDomain و projectId');
    localStorage.setItem(CFG_KEY, JSON.stringify(c)); config = c;
  }
  function clearConfig() { localStorage.removeItem(CFG_KEY); }

  /* ---------- الحساب ---------- */
  const onAuth = (cb) => auth.onAuthStateChanged(cb);
  const currentUser = () => auth?.currentUser || null;
  const ERR = {
    'auth/invalid-email': 'الإيميل غير صحيح', 'auth/user-not-found': 'الإيميل أو كلمة المرور غير صحيحة', 'auth/wrong-password': 'الإيميل أو كلمة المرور غير صحيحة',
    'auth/invalid-credential': 'الإيميل أو كلمة المرور غير صحيحة', 'auth/invalid-login-credentials': 'الإيميل أو كلمة المرور غير صحيحة',
    'auth/email-already-in-use': 'هذا الإيميل مسجّل مسبقاً — سجّل دخول', 'auth/weak-password': 'كلمة المرور ضعيفة — 6 أحرف على الأقل',
    'auth/too-many-requests': 'محاولات كثيرة — انتظر شوية وحاول مرة ثانية', 'auth/network-request-failed': 'ما كو إنترنت',
    'auth/popup-closed-by-user': 'سكّرت نافذة كوكل قبل ما يكمل الدخول', 'auth/unauthorized-domain': 'دومين الموقع غير مضاف بإعدادات Firebase (Authorized domains)',
    'auth/operation-not-allowed': 'طريقة الدخول هذه غير مفعّلة بـ Firebase', 'permission-denied': 'ما عندك صلاحية',
  };
  const nice = (e) => { const m = ERR[e?.code]; const x = new Error(m || e?.message || 'خطأ'); x.code = e?.code; return x; };
  async function loginEmail(email, pass) { try { return (await auth.signInWithEmailAndPassword(email.trim(), pass)).user; } catch (e) { throw nice(e); } }
  async function signup(name, email, pass) {
    try {
      const u = (await auth.createUserWithEmailAndPassword(email.trim(), pass)).user;
      try { await u.updateProfile({ displayName: name }); } catch {}
      return u;
    } catch (e) { throw nice(e); }
  }
  async function loginGoogle() {
    const p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    try { return (await auth.signInWithPopup(p)).user; }
    catch (e) {
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) { await auth.signInWithRedirect(p); return null; }
      throw nice(e);
    }
  }
  async function resetPassword(email) { try { await auth.sendPasswordResetEmail(email.trim()); } catch (e) { throw nice(e); } }
  async function logout() { stopSync(); member = null; localStorage.removeItem(MEM_KEY); try { await auth.signOut(); } catch {} }

  /* ---------- المتجر والأعضاء ---------- */
  async function resolveMember(user) {
    let s, m;
    try {
      s = await shop().get();
      if (!s.exists) return { state: 'noshop' };
      m = await shop().collection('members').doc(user.uid).get();
    } catch (e) {
      // بدون نت: نستعمل آخر بيانات محفوظة
      const c = load(MEM_KEY, null);
      if (c && c.uid === user.uid && c.status === 'active') { member = c; return { state: 'active', member: c, offline: true }; }
      throw nice(e);
    }
    if (!m.exists) return { state: 'none' };
    member = { uid: user.uid, ...m.data() };
    if (member.status === 'active') localStorage.setItem(MEM_KEY, JSON.stringify(member));
    return { state: member.status || 'pending', member };
  }
  async function createShop(shopName) {
    const u = currentUser(), b = fs.batch();
    b.set(shop(), { owner: u.uid, name: shopName || 'المكتب الوطني للإنترنت', createdAt: TS() });
    b.set(shop().collection('members').doc(u.uid), { email: u.email, name: u.displayName || u.email.split('@')[0], role: 'admin', status: 'active', perms: [], createdAt: TS() });
    await b.commit();
  }
  async function requestJoin(name) {
    const u = currentUser();
    await shop().collection('members').doc(u.uid).set({ email: u.email, name: name || u.displayName || u.email.split('@')[0], role: 'employee', status: 'pending', perms: [], createdAt: TS() });
  }
  function watchMember(cb) {
    memberUnsub?.();
    memberUnsub = shop().collection('members').doc(currentUser().uid).onSnapshot(d => {
      member = d.exists ? { uid: d.id, ...d.data() } : null;
      if (member?.status === 'active') localStorage.setItem(MEM_KEY, JSON.stringify(member));
      cb(member);
    }, () => {});
  }
  function watchMembers() {
    membersUnsub?.();
    membersUnsub = shop().collection('members').onSnapshot(s => { members = s.docs.map(d => ({ uid: d.id, ...d.data() })); membersL.forEach(f => f(members)); }, () => {});
  }
  const updateMember = (uid, data) => shop().collection('members').doc(uid).update(data);
  const deleteMember = (uid) => shop().collection('members').doc(uid).delete();
  // حذف الحساب نهائياً (شرط كوكل بلي): يحذف العضوية وحساب الدخول
  async function deleteMyAccount() {
    const u = currentUser(); if (!u) return;
    if (member?.role === 'admin' && members.filter(m => m.role === 'admin' && m.status === 'active').length <= 1)
      throw new Error('أنت المدير الوحيد — عيّن مدير ثاني أولاً قبل حذف حسابك');
    stopSync();
    await shop().collection('members').doc(u.uid).delete().catch(() => {});
    try { await u.delete(); }
    catch (e) { if (e.code === 'auth/requires-recent-login') { await auth.signOut(); throw new Error('لأمان حسابك: سجّل دخول من جديد وبعدها احذف الحساب'); } throw nice(e); }
    localStorage.removeItem(MEM_KEY);
  }

  /* ---------- الصلاحيات (نفسها بقواعد السيرفر) ---------- */
  const can = (p) => member && member.status === 'active' && (member.role === 'admin' || (member.perms || []).includes(p));
  const readable = (c) => ['expenses', 'obligations', 'dues'].includes(c) ? can('expenses') : c === 'cameras' ? can('cameras') : true;
  const writable = (c) => ({
    items: can('items'), movements: can('items'), categories: can('settings'), customers: can('customers') || can('debtSale'),
    sales: can('sell'), payments: can('collect'), devices: true, expenses: can('expenses'), expenseCats: can('expenses'),
    obligations: can('expenses'), dues: can('expenses'), cameras: can('cameras'),
  }[c]);

  /* ---------- الاستقبال ---------- */
  function queueMerge(part) {
    mergeBuf = mergeBuf || { deleted: {} };
    for (const k in part) {
      if (k === 'deleted') Object.assign(mergeBuf.deleted, part.deleted);
      else if (k === 'settings') mergeBuf.settings = part.settings;
      else if (k === 'images') mergeBuf.images = Object.assign(mergeBuf.images || {}, part.images);
      else mergeBuf[k] = (mergeBuf[k] || []).concat(part[k]);
    }
    clearTimeout(mergeTimer);
    mergeTimer = setTimeout(() => {
      const b = mergeBuf; mergeBuf = null;
      const imgs = b.images; delete b.images;
      if (Object.keys(b).length > 1 || Object.keys(b.deleted).length) Store.mergeData(b);
      if (imgs) Store.mergeImages(imgs);
      saveTs();
      checkBlocked();
      if (initial.size === 0) schedulePush(50);
    }, 250);
  }
  const strip = (d) => { const o = { ...d }; delete o._ts; return o; };
  const ms = (t) => (t && t.toMillis ? t.toMillis() : 0);
  function listen(name, ref, onDocs) {
    initial.add(name);
    const since = lastTs[name] || 0;
    const q = since ? ref.where('_ts', '>', firebase.firestore.Timestamp.fromMillis(since)) : ref;
    unsubs.push(q.onSnapshot({ includeMetadataChanges: false }, (snap) => {
      const docs = [];
      snap.docChanges().forEach(ch => {
        if (ch.type === 'removed' || ch.doc.metadata.hasPendingWrites) return;
        const d = ch.doc.data(), t = ms(d._ts);
        if (t > (lastTs[name] || 0)) lastTs[name] = t;
        docs.push({ id: ch.doc.id, d });
      });
      if (docs.length) onDocs(docs);
      if (initial.delete(name) && initial.size === 0) { set('ok', 'متزامن مع كوكل'); schedulePush(300); }
      else if (!initial.size) set('ok', 'متزامن مع كوكل');
    }, (e) => { console.warn(name, e); initial.delete(name); set('error', e.code === 'permission-denied' ? 'ما عندك صلاحية قراءة بعض البيانات' : 'خطأ بالاتصال بكوكل'); }));
  }
  function startSync() {
    stopSync();
    if (!member || member.status !== 'active') return;
    set('busy', 'جارٍ التحميل من كوكل…');
    COLLS.filter(readable).forEach(c => listen(c, shop().collection(c), (docs) => {
      pushed.c[c] = pushed.c[c] || {};
      const recs = docs.map(({ id, d }) => { const r = { ...strip(d), id }; pushed.c[c][id] = hash(r); return r; });
      savePushed(); queueMerge({ [c]: recs });
    }));
    listen('settings', shop().collection('meta'), (docs) => {
      const s = docs.find(x => x.id === 'settings'); if (!s) return;
      const v = strip(s.d); pushed.s = hash(v); savePushed(); queueMerge({ settings: v });
    });
    listen('images', shop().collection('images'), (docs) => {
      const m = {}; docs.forEach(({ id, d }) => { m[id] = { d: d.d || null, at: d.at || 0 }; pushed.img[id] = d.at || 0; });
      savePushed(); queueMerge({ images: m });
    });
    listen('deleted', shop().collection('deleted'), (docs) => {
      const m = {}; docs.forEach(({ id, d }) => { m[id] = d.at || Date.now(); pushed.del[id] = 1; });
      savePushed(); queueMerge({ deleted: m });
    });
    watchMembers();
    deviceTick(); unsubs.push((() => { const t = setInterval(deviceTick, 5 * 60000); return () => clearInterval(t); })());
  }
  function stopSync() { unsubs.forEach(u => { try { u(); } catch {} }); unsubs = []; membersUnsub?.(); membersUnsub = null; initial = new Set(); clearTimeout(pushTimer); }
  function deviceTick() {
    if (typeof Sync === 'undefined' || !Sync.touchDevice) return;
    if (!Sync.touchDevice()) return checkBlocked(true);
    try { Store.save('device'); } catch {}
  }
  function checkBlocked(force) {
    const d = Store.db.devices.find(x => x.id === Sync.deviceId);
    if (force || d?.blocked) statusL.forEach(f => f({ state: 'blocked' }));
  }

  /* ---------- الإرسال (يرسل بس السجلات اللي تغيّرت) ---------- */
  function schedulePush(ms = 1200) {
    if (!ready || !member || member.status !== 'active') return;
    clearTimeout(pushTimer); pushTimer = setTimeout(push, ms);
    if (initial.size === 0 && status.state === 'ok') set('pending', 'تغييرات بانتظار الإرسال');
  }
  async function push() {
    if (initial.size) return schedulePush(800); // ننتظر أوّل تحميل حتى ما نكتب فوق بيانات أحدث
    if (pushing) { pushAgain = true; return; }
    pushing = true;
    const data = Store.exportObj(), ops = [], after = [];
    try {
      for (const c of COLLS) {
        if (!writable(c)) continue;
        pushed.c[c] = pushed.c[c] || {};
        for (const r of data[c] || []) {
          if (c === 'devices' && r.id !== Sync.deviceId && !can('settings')) continue;
          const h = hash(r);
          if (pushed.c[c][r.id] !== h) { ops.push(b => b.set(shop().collection(c).doc(r.id), { ...r, _ts: TS() })); after.push(() => { pushed.c[c][r.id] = h; }); }
        }
      }
      if (can('settings')) {
        const h = hash(data.settings);
        if (pushed.s !== h) { ops.push(b => b.set(shop().collection('meta').doc('settings'), { ...data.settings, _ts: TS() })); after.push(() => { pushed.s = h; }); }
      }
      for (const id in data.deleted || {}) {
        if (pushed.del[id]) continue;
        const c = COLLS.find(x => pushed.c[x] && pushed.c[x][id] !== undefined);
        if (!c || !writable(c)) { pushed.del[id] = 1; continue; }
        ops.push(b => { b.set(shop().collection('deleted').doc(id), { at: data.deleted[id], coll: c, _ts: TS() }); b.delete(shop().collection(c).doc(id)); });
        after.push(() => { pushed.del[id] = 1; delete pushed.c[c][id]; });
      }
      // الصور بدفعات أصغر (حجم الطلب محدود)
      const imgOps = [], imgAfter = [];
      if (can('items')) {
        const imgs = Store.imagesObj();
        for (const id in imgs) {
          const at = imgs[id].at || 0;
          if ((pushed.img[id] || 0) < at) { imgOps.push(b => b.set(shop().collection('images').doc(id), { d: imgs[id].d || null, at, _ts: TS() })); imgAfter.push(() => { pushed.img[id] = at; }); }
        }
      }
      if (!ops.length && !imgOps.length) { set('ok', 'متزامن مع كوكل'); return; }
      set('busy', 'جارٍ الحفظ بكوكل…');
      await commitChunks(ops, after, 400);
      await commitChunks(imgOps, imgAfter, 60);
      Store.clearImgDirty?.();
      set('ok', 'متزامن مع كوكل');
    } catch (e) {
      console.warn('push', e);
      set(navigator.onLine ? 'error' : 'offline', e.code === 'permission-denied' ? 'كوكل رفض الحفظ — ما عندك صلاحية' : navigator.onLine ? 'فشل الحفظ بكوكل — راح يعيد المحاولة' : 'بدون نت — ينحفظ لمّا يرجع');
      setTimeout(() => schedulePush(), 15000);
    } finally {
      savePushed(); pushing = false;
      if (pushAgain) { pushAgain = false; schedulePush(300); }
    }
  }
  async function commitChunks(ops, after, size) {
    for (let i = 0; i < ops.length; i += size) {
      const b = fs.batch();
      ops.slice(i, i + size).forEach(f => f(b));
      await b.commit();
      after.slice(i, i + size).forEach(f => f());
      savePushed();
    }
  }

  Store.onChange((src) => { if (src !== 'remote' && ready && member) schedulePush(); });
  window.addEventListener('online', () => { if (ready && member) schedulePush(200); });

  return {
    enabled, init, saveConfig, clearConfig, get config() { return config; }, get status() { return status; }, get member() { return member; }, get members() { return members; },
    onStatus: (f) => statusL.push(f), onMembers: (f) => membersL.push(f),
    onAuth, currentUser, loginEmail, signup, loginGoogle, resetPassword, logout,
    resolveMember, createShop, requestJoin, watchMember, updateMember, deleteMember, deleteMyAccount,
    startSync, stopSync, syncNow: () => push(), can,
  };
})();
