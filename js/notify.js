/* ===== الإشعارات =====
   1) ntfy  — تطبيق مجاني على الموبايل، يوصل الإشعار حتى والموقع مسدود
   2) تيليكرام — بوت يدز رسالة لحسابك أو لكروب
   3) إشعار المتصفّح — على الأجهزة اللي فاتحة الموقع (يوصلها البيع من جهاز ثاني عبر المزامنة)
*/
const Notify = (() => {
  const cfg = () => Store.db.settings.notify || {};
  let swReg = null;

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(() => {});
  }

  async function ntfy(title, message, tags = []) {
    const topic = (cfg().ntfyTopic || '').trim(); if (!topic) return;
    await fetch('https://ntfy.sh/', { method: 'POST', body: JSON.stringify({ topic, title, message, tags, priority: 4 }) });
  }
  async function telegram(text) {
    const { tgToken, tgChat } = cfg(); if (!tgToken || !tgChat) return;
    const body = new URLSearchParams({ chat_id: tgChat, text });
    await fetch(`https://api.telegram.org/bot${tgToken.trim()}/sendMessage`, { method: 'POST', body });
  }
  // يدز للموبايل (ntfy + تيليكرام) — ما يوقف البيع إذا فشل
  function remote(title, message, tags) {
    if (!navigator.onLine) return;
    ntfy(title, message, tags).catch(e => console.warn('ntfy', e));
    telegram(`${title}\n${message}`).catch(e => console.warn('telegram', e));
  }

  const localSupported = () => 'Notification' in window;
  const localEnabled = () => localSupported() && Notification.permission === 'granted';
  async function enableLocal() {
    if (!localSupported()) throw new Error('هذا المتصفّح لا يدعم الإشعارات');
    const p = await Notification.requestPermission();
    if (p !== 'granted') throw new Error('رفضت الإذن — فعّله من إعدادات المتصفّح ← المواقع ← الإشعارات');
    return true;
  }
  async function local(title, body) {
    if (!localEnabled()) return;
    const opt = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', dir: 'rtl', lang: 'ar', tag: 'sale-' + Date.now() };
    try {
      const reg = swReg || (navigator.serviceWorker && await navigator.serviceWorker.getRegistration());
      if (reg) return reg.showNotification(title, opt);
      new Notification(title, opt);
    } catch (e) { console.warn(e); }
  }

  async function testTelegramChat(token) {
    const r = await fetch(`https://api.telegram.org/bot${token.trim()}/getUpdates`);
    const j = await r.json();
    if (!j.ok) throw new Error('توكن البوت غير صحيح');
    const last = [...(j.result || [])].reverse().find(u => u.message || u.my_chat_member || u.channel_post);
    const chat = last && (last.message || last.my_chat_member || last.channel_post).chat;
    if (!chat) throw new Error('ادخل على البوت بتيليكرام واضغط Start أو دز له أي رسالة، وبعدها أعد المحاولة');
    return { id: String(chat.id), name: chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(' ') || chat.username };
  }

  return { remote, local, enableLocal, localEnabled, localSupported, testTelegramChat };
})();
