// 全人關懷失智社區服務據點｜連線與登入設定（所有頁面共用，金鑰只在此檔修改）
// 使用方式：頁面先載入本檔與 supabase-js，再呼叫 requireLogin()
// Dropbox App key（活動照片頁「從 Dropbox 選照片」用）：把 App key 貼在下面引號中間，留空就不顯示按鈕
const DROPBOX_APP_KEY = 'i3lz3xtssbyw2b9';

const SUPABASE_URL = 'https://gwaqgvvceavzbjvvroor.supabase.co';   // 2026-12-19 起改連東京（舊雪梨 suhgbmgiliivzbqzoitx 暫留備份）
const SUPABASE_ANON_KEY = 'sb_publishable_79KCP-ywF5o8CH-4BA-ZKA_J6FJq8d0';

let _sb = null;
let _loginUser = null;   // 目前登入的帳號（登入後自動記住）

// 目前登入者的名字：Supabase 帳號設定的 name，沒有設定就用登入 Email
// 各頁面記錄「修改人」都用這個，不用再自己打名字
function currentUserName() {
  const u = _loginUser;
  if (!u) return '';
  const m = u.user_metadata || {};
  return String(m.name || m.full_name || u.email || '').trim();
}
function getClient() {
  if (!_sb) _sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return _sb;
}

// 登入閘門：已登入直接通過；未登入顯示登入框，成功後才繼續
async function requireLogin() {
  if (SUPABASE_URL.includes('請填入') || SUPABASE_ANON_KEY.includes('請填入')) {
    alert('請先在 config.js 填入 Supabase 的 Project URL 與 publishable key');
    return new Promise(() => {});
  }
  const c = getClient();
  const { data } = await c.auth.getSession();
  if (data.session) { _loginUser = data.session.user; return data.session; }
  return new Promise(resolve => {
    const inp = 'width:100%;padding:9px;margin-bottom:10px;border:1px solid #cbd5e1;border-radius:6px;font-size:1rem';
    const mask = document.createElement('div');
    mask.style.cssText = 'position:fixed;inset:0;background:#eef2f6;z-index:9999;display:flex;align-items:center;justify-content:center;font-family:"Microsoft JhengHei",sans-serif';
    mask.innerHTML = '<form style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:24px;width:min(340px,92vw)">'
      + '<h2 style="margin:0 0 14px;font-size:1.1rem;color:#2c5e4f">全人關懷失智社區服務據點</h2>'
      + '<input name="e" type="email" placeholder="登入帳號 (Email)" autocomplete="username" required style="' + inp + '">'
      + '<input name="p" type="password" placeholder="密碼" autocomplete="current-password" required style="' + inp + '">'
      + '<div style="color:#b3261e;font-size:.85rem;min-height:1.3em"></div>'
      + '<button style="width:100%;padding:10px;border:0;border-radius:6px;background:#2c5e4f;color:#fff;font-size:1rem;font-weight:bold;cursor:pointer">登入</button></form>';
    document.body.appendChild(mask);
    const form = mask.querySelector('form'), msg = mask.querySelector('div');
    form.onsubmit = async e => {
      e.preventDefault();
      msg.textContent = '登入中…';
      const r = await c.auth.signInWithPassword({ email: form.e.value.trim(), password: form.p.value });
      if (r.error) { msg.textContent = '帳號或密碼錯誤'; return; }
      _loginUser = r.data.user;
      mask.remove();
      resolve(r.data.session);
    };
  });
}

async function logout() {
  await getClient().auth.signOut();
  location.reload();
}

// 手機精簡檢視：要在其他程式之前載入（見 phone-view.js）
if (document.readyState === 'loading') document.write('<script src="phone-view.js"><\/script>');
