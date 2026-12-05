/*
 * 全人關懷失智社區服務據點 雲端系統：文字模式（所有頁面共用）
 *
 * 功能：導覽列多一個「文字模式」按鈕。按下後，頁面上所有可輸入的欄位
 *       （文字框、數字框、日期、下拉選單、多行文字、勾選框）都換成純文字，
 *       可以直接用滑鼠選取表格或段落，複製貼到 Word、公文或 Excel。
 *       再按一次「返回編輯」就恢復成可輸入的樣子，資料完全不會被改動。
 *
 * 載入方式：nav.js 建好導覽列後會自動載入本檔，各頁面不用另外加。
 *           （也可以在頁面上直接加 <script src="text-mode.js" defer></script>）
 *
 * 不使用文字模式的頁面：寫在下方 EXCLUDE；
 *   也可在 pages.js 的 site 加 textModeExclude: ['某頁.html']，
 *   或在某一頁的 <body> 加 data-lz-textmode="off"。
 *   某一塊區域不想轉換，可在該元素加 data-lz-textmode="off"。
 *
 * 文字模式中會一併隱藏：表格裡的按鈕（刪除、上移下移等）、順序欄、刪除欄，
 *   以及課表格子上的「點擊編輯」字樣，讓複製出來的內容乾淨。
 */
(function () {
  'use strict';
  if (window.__lzTextMode) return;
  window.__lzTextMode = true;

  // 行事曆頁面不使用文字模式
  var EXCLUDE = ['年度課程安排行事曆.html', '年度排課行事曆.html'];

  function currentFile() {
    var p = location.pathname.split('/').pop() || 'index.html';
    try { p = decodeURIComponent(p); } catch (e) {}
    return p;
  }
  var R = window.LZ_REGISTRY, SITE = (R && R.site) || {};
  if (SITE.textMode === false) return;
  if (EXCLUDE.concat(SITE.textModeExclude || []).indexOf(currentFile()) >= 0) return;

  var ON = false, obs = null, tick = null, pending = null, btn = null;
  var SKIP_TYPE = { hidden: 1, button: 1, submit: 1, reset: 1, image: 1, file: 1 };

  var CSS = [
    'body.lz-tm .lz-tm-src{display:none!important}',
    '.lz-tm-txt{white-space:pre-wrap;word-break:break-word;color:#0f172a}',
    '.lz-tm-txt.blk{display:block}',
    '.lz-tm-txt.inl{display:inline-block;margin:0 .35em}',
    'body.lz-tm table button,body.lz-tm .ord-col,body.lz-tm .del-col,body.lz-tm td.d,body.lz-tm th.d,body.lz-tm .cc-edit-hint{display:none!important}',
    'body.lz-tm .course-cell{cursor:text}',
    '#lz-nav .lz-btn.lz-tm-on{background:#fff;color:#2c5e4f}'
  ].join('\n');

  /* ========== 找出要轉成文字的欄位 ========== */
  function skip(el) {
    if (el.closest('#lz-nav,[data-lz-textmode="off"]')) return true;
    if (el.tagName === 'INPUT' && SKIP_TYPE[(el.type || '').toLowerCase()]) return true;
    return false;
  }
  function targets() {
    var all = document.querySelectorAll('input,select,textarea'), out = [];
    for (var i = 0; i < all.length; i++) if (!skip(all[i])) out.push(all[i]);
    return out;
  }

  // 欄位 → 要顯示的文字
  function textOf(el) {
    if (el.tagName === 'SELECT') {
      if (el.value === '') return '';                 // 「全部」「＋ 加入常用項目」這類空值選項不顯示
      var o = el.options[el.selectedIndex];
      return o ? o.text.trim() : '';
    }
    if (el.tagName === 'TEXTAREA') return el.value;
    var ty = (el.type || '').toLowerCase();
    if (ty === 'checkbox' || ty === 'radio') return el.checked ? '✓' : '';
    if (ty === 'password') return '';
    return el.value;
  }

  /* ========== 轉換與同步 ========== */
  function sync() {
    pending = null;
    if (!ON) return;
    if (obs) obs.disconnect();

    targets().forEach(function (el) {
      var sp = el.nextSibling;
      if (!(sp && sp.nodeType === 1 && sp.classList.contains('lz-tm-txt'))) {
        sp = document.createElement('span');
        el.parentNode.insertBefore(sp, el.nextSibling);
      }
      var p = el.parentElement;
      var solo = p && (p.tagName === 'TD' || p.tagName === 'TH') &&
        p.querySelectorAll('input,select,textarea').length === 1;
      var cls = 'lz-tm-txt ' + (solo ? 'blk' : 'inl');
      if (sp.className !== cls) sp.className = cls;
      if (solo) {
        var ta = getComputedStyle(el).textAlign;
        if (sp.style.textAlign !== ta) sp.style.textAlign = ta;
      }
      var t = textOf(el);
      if (sp.textContent !== t) sp.textContent = t;
      el.classList.add('lz-tm-src');
    });

    // 欄位被頁面移除後，留下的文字也一併清掉
    var spans = document.querySelectorAll('.lz-tm-txt');
    for (var i = 0; i < spans.length; i++) {
      var prev = spans[i].previousSibling;
      if (!prev || prev.nodeType !== 1 || !prev.classList.contains('lz-tm-src')) spans[i].remove();
    }

    // 可直接點選修改的標題（例：核銷支出記帳的科目名稱）暫時關閉編輯
    var ce = document.querySelectorAll('[contenteditable="true"]');
    for (var j = 0; j < ce.length; j++) {
      if (ce[j].closest('#lz-nav,[data-lz-textmode="off"]')) continue;
      ce[j].setAttribute('contenteditable', 'false');
      ce[j].setAttribute('data-lz-tm-ce', '1');
    }

    if (obs) obs.observe(document.body, { childList: true, subtree: true });
  }
  function later() { if (!pending) pending = setTimeout(sync, 120); }

  function turnOn() {
    ON = true;
    document.body.classList.add('lz-tm');
    if (window.MutationObserver) obs = new MutationObserver(later);
    sync();
    tick = setInterval(sync, 1500);   // 頁面用程式更新數字時（例如雲端資料晚一點載入）也會跟上
    paint();
  }
  function turnOff() {
    ON = false;
    if (obs) { obs.disconnect(); obs = null; }
    clearInterval(tick); clearTimeout(pending); pending = null;
    var sp = document.querySelectorAll('.lz-tm-txt');
    for (var i = 0; i < sp.length; i++) sp[i].remove();
    var src = document.querySelectorAll('.lz-tm-src');
    for (var j = 0; j < src.length; j++) src[j].classList.remove('lz-tm-src');
    var ce = document.querySelectorAll('[data-lz-tm-ce]');
    for (var k = 0; k < ce.length; k++) { ce[k].setAttribute('contenteditable', 'true'); ce[k].removeAttribute('data-lz-tm-ce'); }
    document.body.classList.remove('lz-tm');
    paint();
  }
  function paint() {
    if (!btn) return;
    btn.textContent = ON ? '返回編輯' : '文字模式';
    btn.classList.toggle('lz-tm-on', ON);
    btn.title = ON ? '恢復成可以輸入、修改的畫面'
                   : '把輸入框換成純文字，可以直接選取、複製貼到 Word 或公文';
  }

  /* ========== 在導覽列放按鈕 ========== */
  function mount() {
    if (btn || !document.body) return;
    if (document.body.getAttribute('data-lz-textmode') === 'off') return;
    var root = document.getElementById('lz-nav');
    var menu = root && root.querySelector('.lz-menu');
    if (!menu) return;

    var style = document.createElement('style');
    style.id = 'lz-tm-style';
    style.textContent = CSS;
    document.head.appendChild(style);

    var item = document.createElement('div');
    item.className = 'lz-item';
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lz-btn';
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (ON) turnOff(); else turnOn();
    });
    item.appendChild(btn);
    menu.insertBefore(item, menu.querySelector('.lz-status'));
    paint();
  }

  if (document.getElementById('lz-nav')) mount();
  else {
    window.addEventListener('lz-nav-ready', mount);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  }
})();
