/* 雲端登入：登入「我的素材收藏資料庫」（從 triz-idea-lab 的 cloud-login.js 複製，改一邊要同步另一邊）。
   要在 supabase-js 之後載入。公開金鑰本來就會公開，資料靠登入和資料庫的保護規則。
   不可放 sb_secret_、service_role、密碼，也不可放任何人的 email。 */
window.Cloud = (() => {
  'use strict';
  const MAT = {url: 'https://ifvxecygdbjhrsxbneuv.supabase.co', key: 'sb_publishable_sIIu5Z956i0RERZd1WeLvg_QCbeQOzf'};
  const clients = {}, allowed = {};
  // 登入狀態用 Supabase 預設的名稱存在瀏覽器，同一個網域的其他資料庫可以共用，不可另外取名
  function client(url, key) {
    const u = url.replace(/\/+$/, '');
    return clients[u + key] || (clients[u + key] = window.supabase.createClient(u, key));
  }
  const need = msg => Object.assign(new Error(msg || '請先登入'), {code: 'login'});
  // 回傳登入憑證；沒登入丟出 code = 'login'，沒網路丟出一般錯誤（不要求重新登入）
  async function token(url, key) {
    const c = client(url, key), r = await c.auth.getSession(), s = r.data && r.data.session;
    if (r.error && !(r.error.status >= 400 && r.error.status < 500)) throw r.error;
    if (!s) throw need();
    if (allowed[s.user.id + url] === undefined) {
      const a = await c.rpc('is_app_admin');
      if (a.error && a.error.code !== 'PGRST202') throw new Error(a.error.message || '連不上雲端'); // PGRST202：還沒執行 雲端上鎖.sql
      // 不在名單的帳號讀到的會是空白，不擋下來會被誤認成「雲端沒有資料」
      if (!a.error && a.data !== true) { await c.auth.signOut({scope: 'local'}); throw need('這個帳號不在可使用的名單裡'); }
      allowed[s.user.id + url] = true;
    }
    return s.access_token;
  }
  async function headers(url, key) { return {apikey: key, Authorization: 'Bearer ' + await token(url, key)}; }
  async function signedIn(url, key) { try { await token(url, key); return true; } catch (e) { if (e.code === 'login') return false; throw e; } }
  const signOut = (url, key) => client(url, key).auth.signOut({scope: 'local'});

  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }
  // 登入視窗；登入成功回傳 true，按「先不要」回傳 false
  function ask(url, key, title, hint) {
    const old = document.getElementById('cloudLogin'); if (old) return old._done;
    const css = 'display:block;width:100%;margin:4px 0 12px;padding:9px;font:inherit;font-size:16px;box-sizing:border-box';
    const em = el('input', {type: 'email', autocomplete: 'username', required: true}), pw = el('input', {type: 'password', autocomplete: 'current-password', required: true});
    em.style.cssText = pw.style.cssText = css;
    const msg = el('p', {}), ok = el('button', {className: 'primary', textContent: '登入'}), no = el('button', {type: 'button', className: 'ghost', textContent: '先不要'});
    msg.style.cssText = 'color:#b91c1c;min-height:1.5em;margin:0 0 8px'; msg.setAttribute('role', 'alert');
    const acts = el('div', {}, ok, no); acts.style.cssText = 'display:flex;gap:8px';
    const f = el('form', {}, el('h3', {textContent: title}), el('p', {textContent: hint}), el('label', {}, 'Email', em), el('label', {}, '密碼', pw), msg, acts);
    const d = el('dialog', {id: 'cloudLogin'}, f); d.style.cssText = 'width:min(380px,calc(100vw - 32px));border:1px solid #dde2e6;border-radius:8px;padding:20px;box-sizing:border-box';
    d._done = new Promise(res => {
      let won = false;
      no.onclick = () => d.close();
      d.addEventListener('close', () => { d.remove(); res(won); });
      f.onsubmit = async e => {
        e.preventDefault(); ok.disabled = true; msg.textContent = '';
        try {
          const r = await client(url, key).auth.signInWithPassword({email: em.value.trim(), password: pw.value});
          if (r.error) throw r.error;
          await token(url, key); won = true; d.close();
        } catch (x) {
          msg.textContent = x.code === 'login' ? x.message + '。' : x.status === 400 ? 'Email 或密碼不正確。' : x.status === 429 ? '試太多次了，請過幾分鐘再登入。' : '連不上雲端，請確認網路後再試。';
        }
        ok.disabled = false;
      };
    });
    document.body.append(d); d.showModal(); em.focus();
    return d._done;
  }
  return {MAT, client, headers, signedIn, signOut, ask};
})();
