/* ===== المزامنة عبر GitHub (Token) =====
   البيانات تُحفظ في repo خاص (Private) كملفّين: data.json و images.json
   كل جهاز: يسحب ← يدمج ← يرفع. لا تضيع مبيعات حتى لو اشتغل جهازين بنفس الوقت.
*/
const Sync = (() => {
  const CFG_KEY = 'watani_sync_cfg', ST_KEY = 'watani_sync_state';
  const API = 'https://api.github.com';
  let cfg = load(CFG_KEY, { token: '', owner: '', repo: '', branch: 'main', auto: true, device: '', deviceId: '' });
  if (!cfg.deviceId) { cfg.deviceId = 'd-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); }
  let whoAmI = () => '';
  let st = load(ST_KEY, { etag: {}, sha: {}, last: 0 });
  let status = { state: 'off', msg: 'المزامنة غير مفعّلة', at: st.last };
  let running = false, again = false, timer = null, debounce = null, listeners = [];

  function load(k, def) { try { return Object.assign(def, JSON.parse(localStorage.getItem(k)) || {}); } catch { return def; } }
  const saveCfg = () => localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
  const saveSt = () => localStorage.setItem(ST_KEY, JSON.stringify(st));
  const enabled = () => !!(cfg.token && cfg.owner && cfg.repo);
  const set = (state, msg) => { status = { state, msg, at: st.last }; listeners.forEach(f => f(status)); };

  /* ---------- base64 UTF-8 ---------- */
  const b64e = (s) => {
    const b = new TextEncoder().encode(s); let bin = '';
    for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const b64d = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

  /* ---------- GitHub API ---------- */
  const headers = (extra = {}) => ({
    Authorization: `Bearer ${cfg.token.trim()}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28', ...extra,
  });
  const url = (path) => `${API}/repos/${encodeURIComponent(cfg.owner.trim())}/${encodeURIComponent(cfg.repo.trim())}/contents/${path}`;

  async function err(r) {
    let m = ''; try { m = (await r.json()).message; } catch {}
    const map = { 401: 'التوكن غير صحيح أو منتهي', 403: 'التوكن ما عنده صلاحية (Contents: Read and write)', 404: 'الـ repo غير موجود أو التوكن ما يوصل له' };
    const e = new Error(map[r.status] || `خطأ ${r.status} ${m}`); e.status = r.status; return e;
  }

  // يرجع null إذا لم يتغيّر الملف (304) أو {sha, text} أو {missing:true}
  async function getFile(path) {
    const h = {}; if (st.etag[path] && st.sha[path]) h['If-None-Match'] = st.etag[path];
    const r = await fetch(`${url(path)}?ref=${encodeURIComponent(cfg.branch)}&t=${st.etag[path] ? '' : Date.now()}`, { headers: headers(h), cache: 'no-store' });
    if (r.status === 304) return null;
    if (r.status === 404) {
      // نتأكد إن الـ repo نفسه موجود
      if (path !== 'data.json') { delete st.sha[path]; delete st.etag[path]; return { missing: true }; }
      const rr = await fetch(`${API}/repos/${cfg.owner.trim()}/${cfg.repo.trim()}`, { headers: headers(), cache: 'no-store' });
      if (!rr.ok) throw await err(rr);
      delete st.sha[path]; delete st.etag[path]; return { missing: true };
    }
    if (!r.ok) throw await err(r);
    const j = await r.json();
    let text;
    if (j.content && j.encoding === 'base64') text = b64d(j.content);
    else {
      const raw = await fetch(`${url(path)}?ref=${encodeURIComponent(cfg.branch)}`, { headers: headers({ Accept: 'application/vnd.github.raw+json' }), cache: 'no-store' });
      if (!raw.ok) throw await err(raw);
      text = await raw.text();
    }
    st.etag[path] = r.headers.get('ETag') || ''; st.sha[path] = j.sha;
    return { sha: j.sha, text };
  }

  async function putFile(path, text, msg) {
    const body = { message: msg, content: b64e(text), branch: cfg.branch };
    if (st.sha[path]) body.sha = st.sha[path];
    const r = await fetch(url(path), { method: 'PUT', headers: headers({ 'Content-Type': 'application/json' }), body: JSON.stringify(body) });
    if (r.status === 409 || r.status === 422) { const e = new Error('conflict'); e.conflict = true; delete st.etag[path]; return Promise.reject(e); }
    if (!r.ok) throw await err(r);
    const j = await r.json();
    st.sha[path] = j.content.sha; delete st.etag[path];
  }

  /* ---------- الأجهزة ---------- */
  function guessDevice() {
    const ua = navigator.userAgent;
    const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : '';
    const br = /SamsungBrowser/i.test(ua) ? 'Samsung Internet' : /Edg\//i.test(ua) ? 'Edge' : /Firefox/i.test(ua) ? 'Firefox' : /Chrome/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : 'متصفّح';
    const model = (ua.match(/Android [\d.]+; ([^;)]+)/) || [])[1];
    return { os, br, model: model && model !== 'K' ? model.trim() : '' };
  }
  const deviceName = () => cfg.device || (() => { const g = guessDevice(); return [g.model || g.os, g.br].filter(Boolean).join(' — '); })();
  // تسجيل هذا الجهاز ضمن قائمة الأجهزة (كل 10 دقائق أو عند تغيّر الاسم/المستخدم)
  function touchDevice() {
    const me = Store.db.devices.find(d => d.id === cfg.deviceId);
    const g = guessDevice(), user = whoAmI(), name = deviceName();
    if (me && me.blocked) return false;
    if (!me || Date.now() - (me.lastSeen || 0) > 10 * 60000 || me.name !== name || me.user !== user) {
      const o = { id: cfg.deviceId, name, user, os: g.os, browser: g.br, lastSeen: Date.now(), blocked: false };
      if (me) Object.assign(me, o, { updatedAt: Date.now() }); else Store.db.devices.push({ ...o, firstSeen: Date.now(), updatedAt: Date.now() });
      Store.recalc();
    }
    return true;
  }

  /* ---------- دورة المزامنة ---------- */
  async function cycle() {
    // البيانات
    const remote = await getFile('data.json');
    if (remote && remote.text) Store.mergeData(JSON.parse(remote.text));
    if (!touchDevice()) { const e = new Error('هذا الجهاز محظور من المدير'); e.blocked = true; throw e; }
    const local = JSON.stringify(Store.exportObj(), null, 1), h = hash(local);
    const needPush = remote === null ? st.lastPushed !== h : remote.missing ? true : remote.text !== local;
    if (needPush) await putFile('data.json', local, `sync ${deviceName()} ${new Date().toISOString()}`);
    st.lastPushed = h;
    // نسخة احتياطية يومية داخل backups/
    const day = new Date().toISOString().slice(0, 10);
    if (st.backupDay !== day) {
      const path = `backups/${day}.json`;
      const ex = await getFile(path);
      if (!ex || ex.missing) await putFile(path, local, `backup ${day}`);
      st.backupDay = day; delete st.sha[path]; delete st.etag[path];
    }
    // الصور
    const ri = await getFile('images.json');
    if (ri && ri.text) Store.mergeImages(JSON.parse(ri.text));
    if (Store.imgDirty() || (ri && ri.missing && Object.keys(Store.imagesObj()).length)) {
      const txt = JSON.stringify(Store.imagesObj());
      if (!ri || ri.missing || ri.text !== txt) await putFile('images.json', txt, `images ${new Date().toISOString()}`);
      Store.clearImgDirty();
    }
  }
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  async function syncNow() {
    if (!enabled()) { set('off', 'المزامنة غير مفعّلة'); return false; }
    if (!navigator.onLine) { set('offline', 'لا يوجد إنترنت — ستتم المزامنة عند الاتصال'); return false; }
    if (running) { again = true; return; }
    running = true; set('busy', 'جارٍ المزامنة…');
    try {
      try { await cycle(); }
      catch (e) { if (!e.conflict) throw e; await cycle(); } // تعارض: نسحب وندمج ونعيد
      st.last = Date.now(); saveSt();
      set('ok', 'متزامن');
      return true;
    } catch (e) {
      console.error(e); saveSt();
      if (e.blocked) { stop(); listeners.forEach(f => f({ state: 'blocked' })); }
      set('error', e.message || 'فشلت المزامنة');
      return false;
    } finally {
      running = false;
      if (again) { again = false; setTimeout(syncNow, 500); }
    }
  }

  async function test(c) {
    const r = await fetch(`${API}/repos/${c.owner.trim()}/${c.repo.trim()}`, { headers: { Authorization: `Bearer ${c.token.trim()}`, Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!r.ok) { const e = await err(r); throw e; }
    const j = await r.json();
    if (!j.permissions?.push) throw new Error('التوكن يقرأ فقط — يحتاج صلاحية كتابة (Contents: Read and write)');
    return j;
  }

  function configure(c) {
    c = { ...c }; delete c.deviceId;
    const changedRepo = c.owner !== cfg.owner || c.repo !== cfg.repo || c.branch !== cfg.branch;
    cfg = Object.assign(cfg, c); saveCfg();
    if (changedRepo) { st = { etag: {}, sha: {}, last: 0 }; saveSt(); }
    start();
  }
  function disconnect() { cfg.token = ''; saveCfg(); stop(); set('off', 'المزامنة غير مفعّلة'); }

  function schedule() { // بعد كل تعديل
    if (!enabled() || !cfg.auto) return;
    clearTimeout(debounce); debounce = setTimeout(syncNow, 2500);
    set('pending', 'تغييرات بانتظار المزامنة');
  }
  function start() {
    stop();
    if (!enabled()) { set('off', 'المزامنة غير مفعّلة'); return; }
    syncNow();
    if (cfg.auto) timer = setInterval(syncNow, 30000);
  }
  function stop() { clearInterval(timer); timer = null; }

  Store.onChange((src) => { if (src !== 'remote') schedule(); });
  window.addEventListener('online', () => enabled() && syncNow());
  window.addEventListener('offline', () => enabled() && set('offline', 'لا يوجد إنترنت'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && enabled()) syncNow(); });

  return {
    get cfg() { return { ...cfg }; }, get status() { return status; }, enabled, deviceName, touchDevice,
    get deviceId() { return cfg.deviceId; }, setWho: (f) => { whoAmI = f; },
    onStatus: (f) => listeners.push(f), syncNow, test, configure, disconnect, start,
  };
})();
