/*
 * 全人關懷失智社區服務據點 雲端系統：唯讀分享連結（所有可分享的頁面共用）
 *
 * 運作方式：
 *   網址帶 ?share=分享碼 時，頁面進入「唯讀檢視」：
 *   不需登入、不顯示導覽列、所有修改功能都關閉，資料改由資料庫的分享函式讀取。
 *   分享碼在「分享連結管理.html」建立、停用或刪除；停用後連結立即失效。
 *   對方沒有登入帳號，資料庫本身也不允許他寫入任何資料，就算動手腳也改不了。
 *
 * 頁面用法（在 config.js 與 supabase-js 之後載入本檔）：
 *   <script src="share.js"></script>
 *   const VIEW = LZ_SHARE.isViewer;
 *   if (VIEW) await LZ_SHARE.open('頁面代號');      // 驗證連結，失效時顯示提示並停止
 *   else await requireLogin();
 *   const data = await LZ_SHARE.call('share_xxx', { p_year: 115 });   // 讀取資料
 *   LZ_SHARE.lock(['openEditModal', ...]);           // 把修改用的函式全部關掉（第二個參數 true = 不跳提示）
 */
(function () {
  'use strict';
  var qs = new URLSearchParams(location.search);
  var token = (qs.get('share') || '').trim();
  var S = window.LZ_SHARE = { token: token, isViewer: !!token, info: null };
  if (!S.isViewer) return;

  // 唯讀檢視不顯示導覽列（nav.js 看到這個旗標就不會建立）
  window.__lzNavLoaded = true;

  var css = document.createElement('style');
  css.textContent = [
    '#lz-share-bar{position:sticky;top:0;z-index:900;background:#334155;color:#fff;padding:8px 16px;',
    'font-family:"Microsoft JhengHei",sans-serif;font-size:.95rem;display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center}',
    '#lz-share-bar b{background:#fff;color:#334155;padding:2px 10px;border-radius:999px;font-size:.85rem}',
    '#lz-share-bar span{opacity:.92}',
    '#lz-share-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1e293b;color:#fff;',
    'padding:9px 18px;border-radius:8px;font-family:"Microsoft JhengHei",sans-serif;font-size:.95rem;z-index:9999;display:none}',
    '@media print{#lz-share-bar,#lz-share-toast{display:none!important}}'
  ].join('');
  document.head.appendChild(css);

  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function whenBody() {
    return new Promise(function (res) {
      if (document.body) return res();
      document.addEventListener('DOMContentLoaded', function () { res(); }, { once: true });
    });
  }

  // 連結失效：整頁換成提示，不顯示任何資料
  S.fail = function (msg) {
    return whenBody().then(function () {
      document.body.innerHTML = '<div style="font-family:\'Microsoft JhengHei\',sans-serif;max-width:520px;margin:12vh auto;' +
        'padding:28px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#1e293b;line-height:1.8">' +
        '<h2 style="margin:0 0 10px;font-size:1.2rem;color:#334155">無法開啟分享頁面</h2>' +
        '<p style="margin:0">' + esc(msg) + '</p>' +
        '<p style="margin:10px 0 0;color:#64748b;font-size:.9rem">如需查看，請向分享給您的人索取新的連結。</p></div>';
    });
  };

  function client() {
    if (typeof getClient !== 'function') throw new Error('找不到 config.js');
    return getClient();
  }

  // 驗證分享連結（同時記錄開啟次數），成功後顯示上方唯讀提示列
  S.open = async function (pageKey) {
    if (!UUID.test(token)) { await S.fail('這個分享連結格式不正確。'); throw new Error('bad token'); }
    var r;
    try { r = await client().rpc('share_open', { p_token: token, p_page: pageKey }); }
    catch (e) { r = { error: e }; }
    if (r.error) {
      var m = String((r.error && r.error.message) || r.error);
      await S.fail(/失效|不存在/.test(m) ? '這個分享連結已停用、已過期或不存在。' : '讀取失敗：' + m);
      throw r.error;
    }
    S.info = r.data || {};
    await whenBody();
    document.body.classList.add('lz-viewer');
    var bar = document.createElement('div');
    bar.id = 'lz-share-bar';
    var html = '<b>唯讀檢視</b><span>此頁面僅供查看，無法修改</span>';
    if (S.info.recipient) html += '<span>分享給：' + esc(S.info.recipient) + '</span>';
    if (S.info.expires_at) html += '<span>有效至：' + esc(S.info.expires_at) + '</span>';
    bar.innerHTML = html;
    document.body.insertBefore(bar, document.body.firstChild);
    var t = document.createElement('div'); t.id = 'lz-share-toast'; document.body.appendChild(t);
    return S.info;
  };

  // 呼叫資料庫的分享讀取函式（自動帶入分享碼）
  S.call = async function (fn, args) {
    var p = Object.assign({ p_token: token }, args || {});
    var r = await client().rpc(fn, p);
    if (r.error) throw r.error;
    return r.data;
  };

  var toastTimer = null;
  S.toast = function (msg) {
    var t = document.getElementById('lz-share-toast');
    if (!t) return;
    t.textContent = msg || '唯讀檢視，無法修改';
    t.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.style.display = 'none'; }, 1800);
  };

  // 把頁面上會修改資料的函式換成「唯讀提示」；拖曳類的事件一併取消
  //   quiet = true 時不跳提示（例如點空白日期格）
  S.lock = function (names, quiet) {
    (names || []).forEach(function (n) {
      window[n] = function (ev) {
        if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
        if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
        if (!quiet) S.toast();
        return false;
      };
    });
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
})();
