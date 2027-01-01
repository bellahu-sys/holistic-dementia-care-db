/*
 * 全人關懷失智社區服務據點 雲端系統：共用置頂導覽列 + 快速切換列（與老庄版同一套）
 * 用法：在每一頁的 </head> 前加入  <script src="pages.js"></script> 與 <script src="nav.js" defer></script>
 * 系統名稱、是否顯示「提醒」「登出」，設定在 pages.js 的 site。
 * 選單與快速切換列的名稱、順序、顏色，全部來自 pages.js（window.LZ_REGISTRY）。
 * 要改標籤或增減頁面，只改 pages.js，不必改本檔。
 * 若某一頁不想顯示，可在 <body> 加上 data-lz-nav="off"。
 * 導覽列也會自動加上手機安裝 App 用的 manifest.json 與 sw.js（PWA）。
 * 導覽列會自動載入 word-table.js（表格像 Word 一樣直接輸入、選取、複製）；pages.js 的 site.wordTable: false 可整站關閉。
 * 導覽列會自動載入 goal-tips.js（課程與活動區的頁面顯示「據點目標提醒」）；pages.js 的 site.goalTips: false 可整站關閉。
 * 導覽列會自動載入 reminders.js（右側「提醒」按鈕與選單：提醒事項、＋ 記一筆、注意事項.html 的四個分頁、必辦閃爍按鈕）；
 *   pages.js 的 site.reminders: false 可整站關閉。舊的 memo.js 只在 site.memo: true 時才載入（目前關閉）。
 * 頁面放在 注意事項.html 的分頁（iframe）裡時，不顯示導覽列，只載入提醒程式並處理縮放。
 */
(function () {
  'use strict';
  if (window.__lzNavLoaded) return;
  window.__lzNavLoaded = true;
  var REMIND_SRC = 'reminders.js?v=20261220a';   // 版本號：reminders.js 更新時改這裡，避免手機／瀏覽器沿用舊版快取

  // 載入共用 Word 式表格（分頁 iframe 裡也要用）
  function loadWordTable() {
    var R1 = window.LZ_REGISTRY;
    if ((R1 && R1.site && R1.site.wordTable === false) || window.__lzWordTable || document.querySelector('script[data-lz-word-table]')) return;
    var ws = document.createElement('script');
    ws.src = 'word-table.js';
    ws.setAttribute('data-lz-word-table', '1');
    document.head.appendChild(ws);
  }

  // 放在「注意事項.html」分頁裡（iframe）時：不顯示導覽列，只套用字體、補縮放並載入提醒程式（排進提醒、勾完成要用）
  var IN_FRAME = false;
  try { IN_FRAME = window.self !== window.top; } catch (e) { IN_FRAME = true; }
  if (IN_FRAME) {
    /* 全站縮放（pages.js 的 site.zoom，預設 80%）：分頁裡由這裡檢查外層的縮放有沒有帶進來。
     * 新版 Chrome 會把外層縮放帶進分頁；部分瀏覽器不會，分頁就停在 100%。比較這一頁和外層的 devicePixelRatio，
     * 算出實際縮放，不足的部分由這一頁自己補上，不會重複縮小。 */
    var ZOOM = 1;
    try { ZOOM = Number(window.LZ_REGISTRY && window.LZ_REGISTRY.site && window.LZ_REGISTRY.site.zoom) || 1; } catch (e) {}
    var fixFrameZoom = function () {
      if (ZOOM === 1) return;
      try {
        if (window.parent.innerWidth < 761) return;   // 手機版不縮放（與 pages.js 相同）
        var pr = window.parent.devicePixelRatio, sr = window.devicePixelRatio;
        if (!pr || !sr) return;
        var old = document.getElementById('lz-zoom-style');
        var cur = old ? (parseFloat(old.getAttribute('data-z')) || 1) : 1;
        var got = sr / pr;
        var need = ZOOM / got;
        if (Math.abs(need - 1) < 0.03) need = 1;
        if (Math.abs(need - cur) < 0.03) return;
        if (!old) { old = document.createElement('style'); old.id = 'lz-zoom-style'; (document.head || document.documentElement).appendChild(old); }
        old.setAttribute('data-z', String(need));
        old.textContent = need === 1 ? '' : '@media screen{html{zoom:' + need + '}}';
      } catch (e) {}
    };
    fixFrameZoom();
    window.addEventListener('load', fixFrameZoom);
    var frameInit = function () {
      var st = document.createElement('style');
      st.textContent = '#lz-memo-fab{display:none!important}';
      document.head.appendChild(st);
      var R0 = window.LZ_REGISTRY;
      if (!(R0 && R0.site && R0.site.reminders === false) && !window.LZ_REMIND && !document.querySelector('script[data-lz-remind]')) {
        var rs0 = document.createElement('script');
        rs0.src = REMIND_SRC; rs0.setAttribute('data-lz-remind', '1');
        document.head.appendChild(rs0);
      }
      loadWordTable();
      window.dispatchEvent(new Event('lz-nav-ready'));
    };
    if (document.head) frameInit(); else document.addEventListener('DOMContentLoaded', frameInit);
    return;
  }

  /* ========== 手機安裝成 App（PWA）：每頁自動加上 manifest 並註冊 sw.js ==========
     只在網址開啟（https）時啟用；直接開電腦裡的檔案時不作用。sw.js 不暫存任何資料。 */
  (function () {
    if (!/^https?:$/.test(location.protocol)) return;
    var head = document.head || document.getElementsByTagName('head')[0];
    if (!document.querySelector('link[rel="manifest"]')) {
      var lm = document.createElement('link'); lm.rel = 'manifest'; lm.href = 'manifest.json'; head.appendChild(lm);
    }
    if (!document.querySelector('meta[name="theme-color"]')) {
      var mt = document.createElement('meta'); mt.name = 'theme-color'; mt.content = '#444f82'; head.appendChild(mt);
    }
    if (!document.querySelector('link[rel="icon"]')) {
      var li = document.createElement('link'); li.rel = 'icon'; li.type = 'image/svg+xml'; li.href = 'tab-care.svg'; head.appendChild(li);
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn('App 安裝功能註冊失敗', e); });
    }
  })();

  // 未通過通行密碼時不顯示導覽列
  try {
    if (typeof STATION_PASSCODE !== 'undefined' &&
        sessionStorage.getItem('care_auth') !== 'true' &&
        localStorage.getItem('care_auth') !== 'true') return;
  } catch (e) {}

  /* ========== 從 pages.js 取得選單與快速切換列資料 ========== */
  var ZONES = [], QUICK = [];
  function loadRegistry() {
    var R = window.LZ_REGISTRY;
    if (!R) return;
    ZONES = R.navZones().map(function (z) {
      return { key: z.key, label: z.label, color: z.color, cols: z.cols.map(function (c) {
        return { title: c.title, items: c.items.map(function (i) { return [i.file, i.short, z.key]; }) };
      }) };
    });
    QUICK = R.quickGroups().map(function (g) {
      return { key: g.key, label: g.label, zones: g.sections, color: g.color,
               items: g.items.map(function (i) { return [i.file, i.short, i.section]; }) };
    });
  }
  function siteCfg() { var R = window.LZ_REGISTRY; return (R && R.site) || {}; }
  function colorOf(k) {
    var R = window.LZ_REGISTRY;
    return (R && R.colors && R.colors[k]) || { main: '#2c5e4f', dark: '#2c5e4f', bg: '#f1f5f9', border: '#cbd5e1' };
  }

  function start() { loadRegistry(); main(); }
  if (window.LZ_REGISTRY && window.LZ_REGISTRY.navZones) start();
  else {
    var ps = document.createElement('script');
    ps.src = 'pages.js';
    ps.onload = start;
    ps.onerror = function () { console.warn('找不到 pages.js，導覽列只顯示基本按鈕'); start(); };
    document.head.appendChild(ps);
  }

  function main() {
  /* ========== 工具 ========== */
  var SITE = siteCfg();
  var PFX = (SITE.storePrefix || 'lz') + '_';
  function store(k, v) { try { sessionStorage.setItem(k.replace(/^lz_/, PFX), v); } catch (e) {} }
  function load(k) { try { return sessionStorage.getItem(k.replace(/^lz_/, PFX)); } catch (e) { return null; } }

  function currentFile() {
    var p = location.pathname.split('/').pop() || 'index.html';
    try { p = decodeURIComponent(p); } catch (e) {}
    return p;
  }
  var CUR = currentFile();
  var IS_HOME = (CUR === 'index.html' || CUR === '');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ========== 判斷目前頁面所屬分區與快速切換組別 ========== */
  var lastZone = load('lz_nav_zone');

  function zonesOf(file) {
    return ZONES.filter(function (z) {
      return z.cols.some(function (c) { return c.items.some(function (i) { return i[0] === file; }); });
    }).map(function (z) { return z.key; });
  }
  function groupOf(file) {
    for (var i = 0; i < QUICK.length; i++) {
      if (QUICK[i].items.some(function (it) { return it[0] === file; })) return QUICK[i];
    }
    return null;
  }

  var pageGroup = groupOf(CUR);
  var activeZone = null;
  (function () {
    var zs = zonesOf(CUR);
    if (!zs.length) return;
    if (lastZone && zs.indexOf(lastZone) >= 0) activeZone = lastZone;
    else if (pageGroup) {
      for (var i = 0; i < zs.length; i++) {
        if (pageGroup.zones.indexOf(zs[i]) >= 0) { activeZone = zs[i]; break; }
      }
    }
    if (!activeZone) activeZone = zs[0];
  })();

  var viewGroup = pageGroup;
  if (!viewGroup && !IS_HOME) {
    var lg = load('lz_nav_group');
    for (var q = 0; q < QUICK.length; q++) if (QUICK[q].key === lg) viewGroup = QUICK[q];
  }
  if (pageGroup) store('lz_nav_group', pageGroup.key);

  /* ========== 樣式（據點目標同款・柔霧靛藍護眼主題） ========== */
  var CSS = [
    'html{scroll-padding-top:calc(var(--lz-nav-h,90px) + 12px)}',
    '#lz-nav,#lz-nav *{box-sizing:border-box;font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif}',
    '#lz-nav{position:sticky;top:0;z-index:800;box-shadow:0 2px 8px rgba(43,42,40,.12)}',
    '#lz-nav .lz-top{background:#444f82;color:#fff;padding:9px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}',
    '#lz-nav .lz-brand{font-weight:700;font-size:1.1rem;color:#fff;text-decoration:none;letter-spacing:.02em}',
    '#lz-nav .lz-menu{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '#lz-nav .lz-item{position:relative}',
    '#lz-nav .lz-btn{color:#fff;text-decoration:none;padding:6px 13px;border-radius:7px;font-size:.93rem;background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.15);cursor:pointer;font-weight:bold;display:inline-block;line-height:1.4;transition:background .15s,color .15s}',
    '#lz-nav .lz-btn:hover,#lz-nav .lz-item.open>.lz-btn{background:rgba(255,255,255,.25)}',
    '#lz-nav .lz-btn.active{background:#fff;color:#444f82;border-color:#fff;box-shadow:0 1px 4px rgba(0,0,0,.12)}',
    '#lz-nav #lz-remind-btn .lz-badge{display:inline-block;min-width:20px;padding:0 6px;margin-left:6px;border-radius:999px;background:#f3e6d4;color:#8a5a2a;font-size:.8rem;line-height:1.5;text-align:center}',
    '#lz-nav #lz-remind-btn.has-urgent .lz-badge{background:#a8556a;color:#fff}',
    '#lz-nav .lz-status:empty{display:none}',
    '#lz-nav #lz-memo-btn{display:none!important}',
    '#lz-nav #lz-remind-btn{animation:none!important}',
    '#lz-nav #lz-remind-btn.cur-page{background:#fff;color:#444f82;border-color:#fff}',
    '#lz-nav .lz-dd a.lz-act{font-weight:bold;display:flex;align-items:center;gap:8px}',
    '#lz-nav .lz-dd a .lz-n{margin-left:auto;font-size:.76rem;font-weight:bold;padding:0 7px;border-radius:999px;background:#f3e6d4;color:#8a5a2a}',
    '#lz-nav .lz-dd a .lz-n.urgent{background:#a8556a;color:#fff}',
    '#lz-nav .lz-status>*{display:inline-block;background:#fff;color:#444f82;padding:4px 10px;border-radius:999px;font-size:.82rem;font-weight:bold}',
    '#lz-nav .lz-dd{display:none;position:absolute;top:100%;left:0;background:#fff;border-radius:10px;box-shadow:0 10px 24px rgba(43,42,40,.14);border:1px solid #d6d9ea;padding:6px 0;z-index:810;align-items:flex-start;overflow:hidden}',
    '#lz-nav .lz-item.open>.lz-dd{display:flex}',
    '@media (hover:hover){#lz-nav .lz-item:hover>.lz-dd{display:flex}}',
    '#lz-nav .lz-item.right>.lz-dd{left:auto;right:0}',
    '#lz-nav .lz-col{min-width:215px;padding:0 0 2px 0}',
    '#lz-nav .lz-col+.lz-col{border-left:1px solid #e4e0d8}',
    '#lz-nav .lz-title{font-size:.8rem;color:#444f82;padding:6px 15px 4px 15px;font-weight:bold;background:#eff0f7}',
    '#lz-nav .lz-dd a{display:block;padding:8px 15px;color:#2b2a28;text-decoration:none;font-size:.92rem;border-bottom:1px solid #f4f2ec;white-space:nowrap;transition:background .12s}',
    '#lz-nav .lz-dd a:hover{background:#eff0f7;color:#444f82;font-weight:bold}',
    '#lz-nav .lz-dd a.cur{color:#444f82;font-weight:bold;background:#e4e6f2}',
    '#lz-nav .lz-quick{background:#f6f4ef;border-bottom:1.5px solid #d6d9ea;padding:7px 20px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
    '#lz-nav .lz-sel{width:auto;flex:none;border:1px solid #aab1d4;border-radius:7px;background:#fff;color:#444f82;font-weight:bold;font-size:.88rem;padding:4px 10px;cursor:pointer;max-width:100%}',
    '#lz-nav .lz-pill{text-decoration:none;font-size:.86rem;font-weight:bold;padding:4px 12px;border-radius:999px;border:1px solid var(--pc-border,#d6d9ea);background:var(--pc-bg,#fff);color:var(--pc-dark,#444f82);transition:background .12s,border-color .12s}',
    '#lz-nav .lz-pill:hover{background:#fff;border-color:var(--pc-main,#5b6aa8)}',
    '#lz-nav .lz-pill.cur{background:var(--pc-main,#5b6aa8);border-color:var(--pc-main,#5b6aa8);color:#fff}',
    '@media (max-width:760px){',
    '#lz-nav .lz-item{position:static}',
    '#lz-nav .lz-dd{position:fixed;left:8px;right:8px;top:auto;flex-direction:column;max-height:70vh;overflow:auto}',
    '#lz-nav .lz-col+.lz-col{border-left:none;border-top:1px solid #e4e0d8}',
    '#lz-nav .lz-dd a{white-space:normal}',
    '}',
    '@media print{#lz-nav{display:none!important}}'
  ].join('\n');

  /* ========== 建立畫面 ========== */
  function build() {
    if (!document.body || document.body.getAttribute('data-lz-nav') === 'off') return;
    if (document.getElementById('lz-nav')) return;

    var style = el('style');
    style.id = 'lz-nav-style';
    style.textContent = CSS;
    document.head.appendChild(style);

    var root = el('div');
    root.id = 'lz-nav';

    // ---- 第一列 ----
    var top = el('div', 'lz-top');
    var brand = el('a', 'lz-brand', SITE.brand || '老庄社區照顧關懷據點 ｜ 雲端系統');
    brand.href = 'index.html';
    top.appendChild(brand);

    var menu = el('div', 'lz-menu');
    var home = el('div', 'lz-item');
    var homeBtn = el('a', 'lz-btn' + (IS_HOME ? ' active' : ''), '系統首頁');
    homeBtn.href = 'index.html';
    home.appendChild(homeBtn);
    menu.appendChild(home);

    ZONES.forEach(function (z, idx) {
      var item = el('div', 'lz-item' + (idx >= ZONES.length - 2 ? ' right' : ''));
      var btn = el('button', 'lz-btn' + (z.key === activeZone ? ' active' : ''), z.label + ' ▾');
      btn.type = 'button';
      item.appendChild(btn);
      var dd = el('div', 'lz-dd');
      z.cols.forEach(function (c) {
        var col = el('div', 'lz-col');
        if (c.title) col.appendChild(el('div', 'lz-title', c.title));
        c.items.forEach(function (it) {
          var a = el('a', it[0] === CUR ? 'cur' : '', it[1]);
          a.href = it[0];
          a.style.borderLeft = '4px solid ' + colorOf(it[2] || z.key).main;
          a.addEventListener('click', function () { store('lz_nav_zone', z.key); });
          col.appendChild(a);
        });
        dd.appendChild(col);
      });
      item.appendChild(dd);
      // 點擊切換（手機／觸控用；桌機仍可直接滑過展開）
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var was = item.classList.contains('open');
        closeAll();
        if (!was) item.classList.add('open');
      });
      menu.appendChild(item);
    });
    // 「提醒」：把提醒事項、＋ 記一筆與 注意事項.html 的四個分頁整合成一個按鈕（仿老庄版）
    //   桌機：滑過展開選單，直接按按鈕＝打開提醒事項；手機：按一下展開選單
    //   #lz-memo-btn 保留但隱藏（reminders.js 用它判斷不要顯示右下角浮動按鈕、放閃爍的必辦按鈕）
    var rItem = null, mWrap = null;
    if (SITE.reminders !== false) {
    var mBtn = el('button', 'lz-btn');
    mBtn.type = 'button';
    mBtn.id = 'lz-memo-btn';
    mBtn.appendChild(el('span', 'lz-badge'));
    var HUB_FILE = (window.LZ_REGISTRY && window.LZ_REGISTRY.hub && window.LZ_REGISTRY.hub.file) || '注意事項.html';
    var openMemoBox = function () {
      if (window.LZ_REMIND && window.LZ_REMIND.openMemo) window.LZ_REMIND.openMemo();
      else location.href = HUB_FILE + '#memo';
    };
    var openRemind = function () {
      if (window.LZ_REMIND) window.LZ_REMIND.open();
      else alert('提醒功能尚未載入。\n請確認 reminders.js 與本頁放在同一個資料夾，並按 Ctrl+F5 重新整理。');
    };
    var hubTabs = (window.LZ_REGISTRY && window.LZ_REGISTRY.hubTabs) ? window.LZ_REGISTRY.hubTabs() : [];
    var onHubPage = CUR === HUB_FILE || hubTabs.some(function (t) { return t.file === CUR; });

    rItem = el('div', 'lz-item right');
    rItem.id = 'lz-note-item';
    var rBtn = el('button', 'lz-btn' + (onHubPage ? ' cur-page' : ''));
    rBtn.type = 'button';
    rBtn.id = 'lz-remind-btn';
    rBtn.title = '點一下查看所有提醒事項';
    rBtn.setAttribute('data-lz-owned', '1');
    rBtn.appendChild(document.createTextNode('提醒'));
    var rBadge = el('span', 'lz-badge');
    rBadge.style.display = 'none';
    rBadge.title = '目前的提醒數';
    rBtn.appendChild(rBadge);
    rItem.appendChild(rBtn);

    var nDd = el('div', 'lz-dd');
    var c1 = el('div', 'lz-col');
    c1.appendChild(el('div', 'lz-title', '提醒與備忘錄'));
    var aRem = el('a', 'lz-act', '查看所有提醒');
    aRem.href = '#'; aRem.id = 'lz-dd-remind';
    var aRemN = el('span', 'lz-n'); aRemN.style.display = 'none'; aRem.appendChild(aRemN);
    aRem.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); closeAll(); openRemind(); });
    var aMemo = el('a', 'lz-act', '＋ 記一筆（提醒／工作／靈感）');
    aMemo.href = '#';
    aMemo.title = '提醒、工作清單或靈感，手機也能記';
    aMemo.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); closeAll(); openMemoBox(); });
    c1.appendChild(aRem); c1.appendChild(aMemo);
    nDd.appendChild(c1);
    var c2 = el('div', 'lz-col');
    c2.appendChild(el('div', 'lz-title', '工作檢核與注意事項'));
    hubTabs.forEach(function (t) {
      var a = el('a', t.file === CUR ? 'cur' : '', t.name);
      a.href = t.url;
      a.style.borderLeft = '4px solid ' + colorOf('admin').main;
      a.addEventListener('click', function () { closeAll(); });
      c2.appendChild(a);
    });
    if (!hubTabs.length) { var a0 = el('a', '', '注意事項'); a0.href = HUB_FILE; c2.appendChild(a0); }
    nDd.appendChild(c2);
    rItem.appendChild(nDd);

    var canHover = window.matchMedia && window.matchMedia('(hover:hover)').matches;
    rBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (canHover) { closeAll(); openRemind(); return; }   // 桌機：選單已經用滑過的方式顯示，按下＝看提醒
      var was = rItem.classList.contains('open');
      closeAll();
      if (!was) rItem.classList.add('open');
    });
    // 提醒數同步顯示在選單的「查看所有提醒」旁
    if (window.MutationObserver) new MutationObserver(function () {
      aRemN.textContent = rBadge.textContent;
      aRemN.style.display = rBadge.style.display === 'none' ? 'none' : '';
      aRemN.className = 'lz-n' + (rBtn.classList.contains('has-urgent') ? ' urgent' : '');
    }).observe(rBtn, { attributes: true, childList: true, subtree: true, characterData: true });

    // 隱藏的 #lz-memo-btn 放在「提醒」前面：必辦的閃爍按鈕會出現在它的位置（提醒左邊）
    mWrap = el('div', 'lz-item');
    mWrap.style.display = 'inline-flex';
    mWrap.appendChild(mBtn);
    menu.appendChild(mWrap);
    menu.appendChild(rItem);
    }
    // 同步狀態（各頁原本放在舊導覽列的「連線中…／已儲存」）會移到這裡
    var stBox = el('div', 'lz-item lz-status');
    menu.appendChild(stBox);
    // 登出（帳號密碼登入的系統才顯示）
    if (SITE.logout && typeof window.logout === 'function') {
      var oItem = el('div', 'lz-item');
      var oBtn = el('button', 'lz-btn', '登出');
      oBtn.type = 'button';
      oBtn.addEventListener('click', function (ev) { ev.stopPropagation(); if (confirm('確定要登出嗎？')) window.logout(); });
      oItem.appendChild(oBtn);
      menu.appendChild(oItem);
    }
    top.appendChild(menu);
    root.appendChild(top);

    // ---- 第二列：快速切換 ----
    if (viewGroup) {
      var quick = el('div', 'lz-quick');
      var sel = el('select', 'lz-sel');
      sel.title = '切換其他分區的快速切換列';
      QUICK.forEach(function (g) {
        var o = el('option', '', g.label + '快速切換');
        o.value = g.key;
        var oc = colorOf(g.zones && g.zones[0]);
        o.style.color = oc.main;
        o.style.background = oc.bg;
        o.style.fontWeight = 'bold';
        if (g.key === viewGroup.key) o.selected = true;
        sel.appendChild(o);
      });
      quick.appendChild(sel);
      var pills = el('span');
      pills.style.display = 'contents';
      quick.appendChild(pills);

      var paintBar = function (g) {
        var gc = colorOf(g.zones && g.zones[0]);
        quick.style.background = gc.bg;
        quick.style.borderBottom = '2px solid ' + (gc.border || gc.main);
        sel.style.borderColor = gc.main;
        sel.style.color = gc.dark;
      };
      var renderPills = function (g) {
        paintBar(g);
        pills.textContent = '';
        g.items.forEach(function (it) {
          var a = el('a', 'lz-pill' + (it[0] === CUR ? ' cur' : ''), it[1]);
          a.href = it[0];
          var pc = colorOf(it[2]);
          a.style.setProperty('--pc-main', pc.main);
          a.style.setProperty('--pc-dark', pc.dark);
          a.style.setProperty('--pc-bg', '#ffffff');
          a.style.setProperty('--pc-border', pc.border || pc.main);
          a.addEventListener('click', function () {
            store('lz_nav_group', g.key);
            if (g.zones.indexOf(lastZone) < 0) store('lz_nav_zone', g.zones[0]);
          });
          pills.appendChild(a);
        });
      };
      renderPills(viewGroup);
      sel.addEventListener('change', function () {
        for (var i = 0; i < QUICK.length; i++) {
          if (QUICK[i].key === sel.value) { viewGroup = QUICK[i]; renderPills(QUICK[i]); }
        }
      });
      root.appendChild(quick);
    }

    document.body.insertBefore(root, document.body.firstChild);

    function closeAll() {
      var opened = root.querySelectorAll('.lz-item.open');
      for (var i = 0; i < opened.length; i++) opened[i].classList.remove('open');
    }
    document.addEventListener('click', closeAll);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });

    // 把導覽列實際高度存成 CSS 變數，供各頁的 sticky 元素避開（--lz-nav-h）
    var setH = function () {
      document.documentElement.style.setProperty('--lz-nav-h', root.offsetHeight + 'px');
    };
    setH();
    window.addEventListener('resize', setH);
    if (window.ResizeObserver) new ResizeObserver(setH).observe(root);
    window.dispatchEvent(new Event('lz-nav-ready'));

    // 載入共用提醒中心（未指派講師、定期提醒、每月固定工作未完成等）
    if (SITE.reminders !== false && !window.LZ_REMIND && !document.querySelector('script[data-lz-remind]')) {
      var rs = document.createElement('script');
      rs.src = REMIND_SRC;
      rs.setAttribute('data-lz-remind', '1');
      document.head.appendChild(rs);
    }

    // 載入共用備忘錄（導覽列「備忘錄」按鈕；備忘錄.html 已自行載入時直接掛上按鈕）
    if (SITE.memo !== false) {
      if (window.LZ_MEMO) window.LZ_MEMO.mount();
      else if (!document.querySelector('script[data-lz-memo]')) {
        var ms = document.createElement('script');
        ms.src = 'memo.js';
        ms.setAttribute('data-lz-memo', '1');
        document.head.appendChild(ms);
      }
    }

    loadWordTable();

    // 載入據點目標提醒（課程與活動區的頁面，導覽列下方顯示一則排課思考提醒；pages.js 的 site.goalTips: false 可關閉）
    if (SITE.goalTips !== false && CUR !== '據點目標.html' && zonesOf(CUR).indexOf('course') >= 0 &&
        !window.LZ_GOALS && !document.querySelector('script[data-lz-goal]')) {
      var gs = document.createElement('script');
      gs.src = 'goal-tips.js';
      gs.setAttribute('data-lz-goal', '1');
      document.head.appendChild(gs);
    }

    hideOldBars();
    setTimeout(hideOldBars, 600);
    setTimeout(hideOldBars, 2000);
  }

  /* ========== 隱藏各頁原本自帶的舊導覽列與舊快速切換列 ========== */
  function hideOldBars() {
    var root = document.getElementById('lz-nav');
    if (!root) return;

    // 舊導覽列：nav.topbar，或只放頁面連結（含首頁、沒有頁內錨點）的 nav
    var stBox = root.querySelector('.lz-status');
    var olds = document.querySelectorAll('nav');
    for (var i = 0; i < olds.length; i++) {
      var nv = olds[i];
      if (root.contains(nv) || nv.getAttribute('data-lz-hidden')) continue;
      var isOld = nv.classList.contains('topbar');
      if (!isOld) {
        var links = nv.querySelectorAll('a[href]'), toHome = false, anchors = false;
        for (var k = 0; k < links.length; k++) {
          var h = links[k].getAttribute('href') || '';
          if (/(^|\/)index\.html$/.test(h)) toHome = true;
          if (h.charAt(0) === '#' && h.length > 1) anchors = true;
        }
        isOld = toHome && !anchors;
      }
      if (!isOld) continue;
      // 舊導覽列裡的同步狀態標籤（有 id，程式會更新文字）搬到新導覽列，不遺失
      if (stBox) {
        var pills = nv.querySelectorAll('span[id]');
        for (var j = 0; j < pills.length; j++) stBox.appendChild(pills[j]);
      }
      nv.style.display = 'none';
      nv.setAttribute('data-lz-hidden', '1');
    }

    // 舊快速切換列：文字含「快速切換」，且整列只由連結（.html）組成，沒有按鈕或輸入欄位
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var hits = [];
    while (walker.nextNode()) {
      var n = walker.currentNode;
      if (/快速切換[：:]\s*$/.test(n.nodeValue) && n.parentElement && !root.contains(n.parentElement)) hits.push(n);
    }
    hits.forEach(function (n) {
      var e = n.parentElement;
      if (!e || e.closest('[data-lz-hidden]')) return;
      while (e.parentElement && e.parentElement !== document.body &&
             e.parentElement.textContent.length < 500) {
        e = e.parentElement;
      }
      if (e === document.body || e === document.documentElement) return;
      if (e.querySelector('button,input,select,textarea,table,canvas')) return;
      if (e.querySelectorAll('a[href$=".html"]').length < 3) return;
      e.style.display = 'none';
      e.setAttribute('data-lz-hidden', '1');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
  }
})();
