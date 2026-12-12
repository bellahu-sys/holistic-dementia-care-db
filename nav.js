/*
 * 全人關懷失智社區服務據點 雲端系統：共用置頂導覽列 + 快速切換列（與老庄版同一套）
 * 用法：在每一頁的 </head> 前加入  <script src="pages.js"></script> 與 <script src="nav.js" defer></script>
 * 系統名稱、是否顯示「提醒」「登出」，設定在 pages.js 的 site。
 * 選單與快速切換列的名稱、順序、顏色，全部來自 pages.js（window.LZ_REGISTRY）。
 * 要改標籤或增減頁面，只改 pages.js，不必改本檔。
 * 若某一頁不想顯示，可在 <body> 加上 data-lz-nav="off"。
 * 導覽列也會自動加上手機安裝 App 用的 manifest.json 與 sw.js（PWA）。
 * 導覽列會自動載入 text-mode.js（文字模式按鈕）；pages.js 的 site.textMode: false 可整站關閉。
 * 導覽列會自動載入 goal-tips.js（課程與活動區的頁面顯示「據點目標提醒」）；pages.js 的 site.goalTips: false 可整站關閉。
 * 導覽列會自動載入 memo.js（「備忘錄」按鈕：到期閃爍、快速新增、手機通知）；pages.js 的 site.memo: false 可整站關閉。
 */
(function () {
  'use strict';
  if (window.__lzNavLoaded) return;
  window.__lzNavLoaded = true;

  /* ========== 手機安裝成 App（PWA）：每頁自動加上 manifest 並註冊 sw.js ==========
     只在網址開啟（https）時啟用；直接開電腦裡的檔案時不作用。sw.js 不暫存任何資料。 */
  (function () {
    if (!/^https?:$/.test(location.protocol)) return;
    var head = document.head || document.getElementsByTagName('head')[0];
    if (!document.querySelector('link[rel="manifest"]')) {
      var lm = document.createElement('link'); lm.rel = 'manifest'; lm.href = 'manifest.json'; head.appendChild(lm);
    }
    if (!document.querySelector('meta[name="theme-color"]')) {
      var mt = document.createElement('meta'); mt.name = 'theme-color'; mt.content = '#b45309'; head.appendChild(mt);
    }
    if (!document.querySelector('link[rel="icon"]')) {
      var li = document.createElement('link'); li.rel = 'icon'; li.href = 'icon-192.png'; head.appendChild(li);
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

  /* ========== 樣式（活力暖橘主題） ========== */
  var CSS = [
    'html{scroll-padding-top:calc(var(--lz-nav-h,90px) + 12px)}',
    '#lz-nav,#lz-nav *{box-sizing:border-box;font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif}',
    '#lz-nav{position:sticky;top:0;z-index:800;box-shadow:0 3px 12px rgba(124,45,18,.14)}',
    '#lz-nav .lz-top{background:linear-gradient(135deg,#9a3412 0%,#c2410c 55%,#b45309 100%);color:#fff;padding:9px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}',
    '#lz-nav .lz-brand{font-weight:800;font-size:1.12rem;color:#fff;text-decoration:none;letter-spacing:.02em;text-shadow:0 1px 2px rgba(0,0,0,.15)}',
    '#lz-nav .lz-menu{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '#lz-nav .lz-item{position:relative}',
    '#lz-nav .lz-btn{color:#fff;text-decoration:none;padding:6px 13px;border-radius:8px;font-size:.93rem;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.16);cursor:pointer;font-weight:bold;display:inline-block;line-height:1.4;transition:background .15s,color .15s,transform .12s}',
    '#lz-nav .lz-btn:hover,#lz-nav .lz-item.open>.lz-btn{background:rgba(255,255,255,.28)}',
    '#lz-nav .lz-btn.active{background:#fff;color:#9a3412;border-color:#fff;box-shadow:0 2px 6px rgba(67,20,7,.18)}',
    '#lz-nav #lz-remind-btn .lz-badge{display:inline-block;min-width:20px;padding:0 6px;margin-left:6px;border-radius:999px;background:#fef08a;color:#713f12;font-size:.8rem;line-height:1.5;text-align:center}',
    '#lz-nav #lz-remind-btn.has-urgent .lz-badge{background:#dc2626;color:#fff}',
    '#lz-nav .lz-status:empty{display:none}',
    '#lz-nav .lz-status>*{display:inline-block;background:#fff;color:#9a3412;padding:4px 10px;border-radius:999px;font-size:.82rem;font-weight:bold}',
    '#lz-nav .lz-dd{display:none;position:absolute;top:100%;left:0;background:#fff;border-radius:10px;box-shadow:0 12px 28px rgba(67,20,7,.18);border:1px solid #f0dcc4;padding:6px 0;z-index:810;align-items:flex-start;overflow:hidden}',
    '#lz-nav .lz-item.open>.lz-dd{display:flex}',
    '@media (hover:hover){#lz-nav .lz-item:hover>.lz-dd{display:flex}}',
    '#lz-nav .lz-item.right>.lz-dd{left:auto;right:0}',
    '#lz-nav .lz-col{min-width:215px;padding:0 0 2px 0}',
    '#lz-nav .lz-col+.lz-col{border-left:1px solid #f3e8d8}',
    '#lz-nav .lz-title{font-size:.8rem;color:#9a3412;padding:6px 15px 4px 15px;font-weight:bold;background:#fff7ed}',
    '#lz-nav .lz-dd a{display:block;padding:8px 15px;color:#1c1917;text-decoration:none;font-size:.92rem;border-bottom:1px solid #f7f3ec;white-space:nowrap;transition:background .12s}',
    '#lz-nav .lz-dd a:hover{background:#fff7ed;color:#c2410c;font-weight:bold}',
    '#lz-nav .lz-dd a.cur{color:#9a3412;font-weight:bold;background:#ffedd5}',
    '#lz-nav .lz-quick{background:#fffcf7;border-bottom:2px solid #f0dcc4;padding:7px 20px;display:flex;flex-wrap:wrap;gap:7px;align-items:center}',
    '#lz-nav .lz-sel{width:auto;flex:none;border:1.5px solid #fdba74;border-radius:8px;background:#fff;color:#9a3412;font-weight:bold;font-size:.88rem;padding:4px 10px;cursor:pointer;max-width:100%}',
    '#lz-nav .lz-pill{text-decoration:none;font-size:.86rem;font-weight:bold;padding:4px 12px;border-radius:999px;border:1.5px solid var(--pc-border,#cbd5e1);background:var(--pc-bg,#fff);color:var(--pc-dark,#1e293b);transition:background .12s,box-shadow .12s,transform .12s}',
    '#lz-nav .lz-pill:hover{background:#fff;border-color:var(--pc-main,#ea580c);box-shadow:0 2px 6px rgba(0,0,0,.08);transform:translateY(-1px)}',
    '#lz-nav .lz-pill.cur{background:var(--pc-main,#ea580c);border-color:var(--pc-main,#ea580c);color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.16)}',
    '@media (max-width:760px){',
    '#lz-nav .lz-item{position:static}',
    '#lz-nav .lz-dd{position:fixed;left:8px;right:8px;top:auto;flex-direction:column;max-height:70vh;overflow:auto}',
    '#lz-nav .lz-col+.lz-col{border-left:none;border-top:1px solid #f3e8d8}',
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
    // 提醒按鈕：pages.js 的 site.reminders 不是 false 時顯示；提醒內容由 reminders.js 提供
    if (SITE.reminders !== false) {
    var rItem = el('div', 'lz-item');
    var rBtn = el('button', 'lz-btn');
    rBtn.type = 'button';
    rBtn.id = 'lz-remind-btn';
    rBtn.setAttribute('data-lz-owned', '1');
    rBtn.appendChild(document.createTextNode('提醒'));
    var rBadge = el('span', 'lz-badge');
    rBadge.style.display = 'none';
    rBtn.appendChild(rBadge);
    rBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (window.LZ_REMIND) window.LZ_REMIND.open();
      else alert('提醒功能尚未載入。\n請確認 reminders.js 與本頁放在同一個資料夾，並按 Ctrl+F5 重新整理。');
    });
    rItem.appendChild(rBtn);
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
      rs.src = 'reminders.js';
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

    // 載入共用文字模式（導覽列「文字模式」按鈕：輸入框換成純文字，方便複製貼到文件）
    if (SITE.textMode !== false && !window.__lzTextMode && !document.querySelector('script[data-lz-textmode]')) {
      var ts = document.createElement('script');
      ts.src = 'text-mode.js';
      ts.setAttribute('data-lz-textmode', '1');
      document.head.appendChild(ts);
    }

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
