/*
 * 全人關懷失智社區服務據點 雲端系統：Word 式表格（所有頁面共用，取代原本的「文字模式」按鈕）
 *
 * 功能：
 *   1. 表格裡的輸入欄位不再顯示一格一格的輸入框，看起來就是 Word 表格；點格子直接打字，字多會自動換行、列高跟著長。
 *   2. 從一格按住滑鼠拖到另一格，可以像 Word 一樣選取多格；按 Ctrl＋C 複製，貼到 Word、Excel 就是乾淨的表格。
 *   3. 點進表格時，表格右上角出現「複製整張表格」（有選取多格時多一個「複製選取的格子」）。
 *   4. 在表格外面選取一整段（或按 Ctrl＋A）再複製，輸入欄位裡的內容也會一起以文字帶出去。
 *   複製時會自動略過按鈕、順序欄、刪除欄等操作用的欄位。完全不改動資料，也不影響各頁原本的自動存檔。
 *
 * 載入方式：nav.js 自動載入，各頁面不用另外加。pages.js 的 site.wordTable: false 可整站關閉。
 *   沒有輸入欄位的表格要能拖曳選取，在 <table> 加 data-lz-word="on"；不想被複製出去的字樣，在該元素加 data-lz-nocopy。
 *   某張表格（或某一塊）不想套用，在該元素加 data-lz-word="off"。
 * 手機（寬度 760px 以下）維持各頁原本的欄位外觀，只保留自動長高與複製按鈕。
 */
(function () {
  'use strict';
  if (window.__lzWordTable) return;
  window.__lzWordTable = true;

  var FIELD = 'textarea,input,select,[contenteditable]:not([contenteditable="false"])';
  var NOT_TEXT = { hidden: 1, button: 1, submit: 1, reset: 1, image: 1, file: 1, checkbox: 1, radio: 1, range: 1, color: 1, password: 1 };
  var ACTION = '.ord-col,.del-col,.ops-col,.ops,.c-ord,.noprint,.no-print,td.d,th.d,td.act,th.act';   // 操作用的欄位，複製時略過
  var OFF = '#lz-nav,[data-lz-word="off"]';

  /* ========== 外觀 ========== */
  var T = 'table.lzw.lzw ', Q = ':not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color])';
  var CSS = [
    T + 'textarea{resize:none;overflow:hidden;display:block;line-height:1.45;min-height:0;font-family:inherit}',
    '@media (min-width:761px),print{',
    T + 'td input' + Q + ',' + T + 'td textarea,' + T + 'td select{border-color:transparent!important;border-radius:0!important;box-shadow:none!important}',
    T + 'td:not(.err) input' + Q + ':not(.bad),' + T + 'td:not(.err) textarea:not(.bad),' + T + 'td:not(.err) select{background-color:transparent}',
    T + 'td input[type=number]{-moz-appearance:textfield;appearance:textfield}',
    T + 'td input[type=number]::-webkit-inner-spin-button,' + T + 'td input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}',
    'table.lzw.lzw.lzw-grid>thead>tr>th,table.lzw.lzw.lzw-grid>tbody>tr>th,table.lzw.lzw.lzw-grid>tbody>tr>td{border:1px solid #9aa3b2}',
    '}',
    '@media screen and (min-width:761px){' + T + 'td input' + Q + ':focus,' + T + 'td textarea:focus,' + T + 'td select:focus{outline:2px solid #5b6aa8!important;outline-offset:-1px;background-color:#fff}}',
    '@media screen{table.lzw.lzw td.lzw-sel.lzw-sel,table.lzw.lzw th.lzw-sel.lzw-sel{box-shadow:inset 0 0 0 999px rgba(70,110,200,.22)!important}}',
    'body.lzw-drag,body.lzw-drag *{-webkit-user-select:none!important;user-select:none!important}',
    '#lzw-bar{position:absolute;z-index:900;display:none;gap:6px;padding:4px;background:#fff;border:1px solid #9aa3b2;border-radius:6px;box-shadow:0 2px 8px rgba(15,23,42,.18)}',
    '#lzw-bar button{font:inherit;font-size:15px;line-height:1.3;padding:4px 10px;border:1px solid #9aa3b2;border-radius:4px;background:#fff;color:#1e293b;cursor:pointer;white-space:nowrap}',
    '#lzw-bar button:hover{background:#eef1f8}',
    '.lzw-pr{display:none}',
    '@media print{.lzw-pr{display:block;padding:3px 5px;white-space:pre-wrap;word-break:break-word}' + T + 'td textarea{visibility:hidden!important;height:0!important;padding-top:0!important;padding-bottom:0!important;border-width:0!important}#lzw-bar{display:none!important}' + T + 'td select{-webkit-appearance:none;appearance:none}' + T + 'td ::placeholder{color:transparent!important}}'
  ].join('\n');

  /* ========== 欄位判斷與取文字 ========== */
  function isMenu(el) {   // 「編輯…」這類操作選單，不是資料
    if (el.tagName !== 'SELECT' || el.value !== '') return false;
    var o = el.options[el.selectedIndex];
    return !!o && /…$/.test(o.text.trim());
  }
  function isData(el) {
    if (el.tagName === 'INPUT') return !NOT_TEXT[(el.type || 'text').toLowerCase()];
    return !isMenu(el);
  }
  function textOf(el) {
    if (el.tagName === 'SELECT') {
      if (el.value === '') return '';
      var o = el.options[el.selectedIndex];
      return o ? o.text.trim() : '';
    }
    if (el.tagName === 'INPUT') {
      var ty = (el.type || '').toLowerCase();
      if (ty === 'checkbox' || ty === 'radio') return el.checked ? '✓' : '';
      if (NOT_TEXT[ty]) return '';
      if (ty === 'date') return el.value.replace(/-/g, '/');
    }
    return el.value;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nl(s) { return esc(s).replace(/\r?\n/g, '<br>'); }
  function shown(el) { return el.getClientRects().length > 0; }

  /* ========== 套用到表格 ========== */
  function scan() {
    var fs = document.querySelectorAll('table textarea,table input,table select,table [contenteditable]');
    for (var i = 0; i < fs.length; i++) {
      var el = fs[i];
      if (!isData(el)) continue;
      var t = el.closest('table');
      if (!t || t.closest(OFF)) continue;
      if (!t.classList.contains('lzw')) {
        t.classList.add('lzw');
        // 原本沒有直線格線、或格線是白色的表格，補上 Word 式格線
        var td = el.closest('td,th'), cs = td && getComputedStyle(td);
        if (cs && getComputedStyle(t).borderCollapse === 'collapse' &&
            (parseFloat(cs.borderLeftWidth) === 0 || cs.borderLeftColor === 'rgb(255, 255, 255)')) t.classList.add('lzw-grid');
      }
      if (el.tagName === 'TEXTAREA') watch(el);
    }
    // 沒有輸入欄位、點格子開小視窗編輯的表格（例：四季週課表），標上 data-lz-word="on" 也能拖曳選取與複製
    var on = document.querySelectorAll('table[data-lz-word="on"]:not(.lzw)');
    for (var j = 0; j < on.length; j++) on[j].classList.add('lzw');
    paintSel();
  }

  /* 多行格子：依內容自動長高 */
  var ro = window.ResizeObserver ? new ResizeObserver(function (es) {
    requestAnimationFrame(function () {
      es.forEach(function (e) { if (e.target.__lzwW !== e.target.clientWidth) grow(e.target); });
    });
  }) : null;
  function grow(el) {
    if (!el.isConnected || !shown(el)) return;
    el.__lzwV = el.value; el.__lzwW = el.clientWidth;
    el.style.height = 'auto';
    el.style.height = (el.scrollHeight + el.offsetHeight - el.clientHeight) + 'px';
  }
  function watch(el) {
    if (!el.__lzw) { el.__lzw = true; if (ro) ro.observe(el); grow(el); }
    else if (el.__lzwV !== el.value) grow(el);
  }
  document.addEventListener('input', function (e) {
    if (e.target.tagName === 'TEXTAREA' && e.target.closest('table.lzw')) grow(e.target);
  });
  // 列印時紙張比螢幕窄、換行位置不同：多行格子改印成一般文字，內容才不會被切掉；印完自動移除
  function printOn() {
    printOff();
    document.querySelectorAll('table.lzw textarea').forEach(function (el) {
      var d = document.createElement('div');
      d.className = 'lzw-pr'; d.textContent = el.value;
      d.style.textAlign = getComputedStyle(el).textAlign;
      el.parentNode.insertBefore(d, el.nextSibling);
    });
  }
  function printOff() { document.querySelectorAll('.lzw-pr').forEach(function (d) { d.remove(); }); }
  window.addEventListener('beforeprint', printOn);
  window.addEventListener('afterprint', printOff);

  /* ========== 表格座標（含合併儲存格） ========== */
  function gridOf(t) {
    var cells = [], occ = [], r = -1;
    for (var i = 0; i < t.rows.length; i++) {
      var tr = t.rows[i];
      if (!shown(tr)) continue;
      r++; occ[r] = occ[r] || [];
      var c = 0;
      for (var j = 0; j < tr.cells.length; j++) {
        var el = tr.cells[j];
        if (getComputedStyle(el).display === 'none') continue;
        while (occ[r][c]) c++;
        var o = { el: el, r: r, c: c, rs: el.rowSpan || 1, cs: el.colSpan || 1 };
        for (var y = 0; y < o.rs; y++) { occ[r + y] = occ[r + y] || []; for (var x = 0; x < o.cs; x++) occ[r + y][c + x] = o; }
        cells.push(o);
        c += o.cs;
      }
    }
    var cols = 0;
    cells.forEach(function (k) { cols = Math.max(cols, k.c + k.cs); });
    return { cells: cells, rows: r + 1, cols: cols };
  }
  function find(g, el) { for (var i = 0; i < g.cells.length; i++) if (g.cells[i].el === el) return g.cells[i]; return null; }
  function boxOf(g, a, b) {   // 兩格圍成的範圍；碰到合併儲存格時自動擴大
    var x = { r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r + a.rs, b.r + b.rs) - 1, c2: Math.max(a.c + a.cs, b.c + b.cs) - 1 };
    for (var again = true; again;) {
      again = false;
      g.cells.forEach(function (k) {
        if (!hit(k, x)) return;
        var n = { r1: Math.min(x.r1, k.r), c1: Math.min(x.c1, k.c), r2: Math.max(x.r2, k.r + k.rs - 1), c2: Math.max(x.c2, k.c + k.cs - 1) };
        if (n.r1 !== x.r1 || n.c1 !== x.c1 || n.r2 !== x.r2 || n.c2 !== x.c2) { x = n; again = true; }
      });
    }
    return x;
  }
  function hit(k, x) { return k.r <= x.r2 && k.r + k.rs - 1 >= x.r1 && k.c <= x.c2 && k.c + k.cs - 1 >= x.c1; }

  // 整欄都只有按鈕或操作選單的欄位
  function actionCols(g) {
    var out = {};
    for (var c = 0; c < g.cols; c++) {
      var act = false, data = false;
      g.cells.forEach(function (k) {
        if (k.c !== c || k.cs > 1) return;
        if (k.el.matches(ACTION)) { act = true; return; }
        var menu = [].some.call(k.el.querySelectorAll('select'), isMenu);
        var txt = plain(inner(k.el)).trim();
        if (txt || k.el.querySelector('input,textarea')) { if (k.el.tagName !== 'TH') data = true; }
        else if (menu || k.el.querySelector('button')) act = true;
      });
      if (act && !data) out[c] = 1;
    }
    return out;
  }

  /* ========== 產生乾淨的 HTML ========== */
  var BLOCK = /^(P|DIV|UL|OL|LI|H1|H2|H3|H4|H5|H6|SECTION|ARTICLE|HEADER|FOOTER|FORM|FIELDSET|DETAILS|SUMMARY|BLOCKQUOTE|PRE|LABEL)$/;
  var DROP = /^(BUTTON|SCRIPT|STYLE|TEMPLATE|DATALIST|NOSCRIPT|IFRAME|CANVAS|SVG|OPTION|VIDEO|AUDIO)$/;
  function inner(node, range) {
    var h = '';
    for (var n = node.firstChild; n; n = n.nextSibling) h += outer(n, range);
    return h;
  }
  function outer(n, range) {
    if (range && !range.intersectsNode(n)) return '';
    if (n.nodeType === 3) {
      var s = n.nodeValue;
      if (range) s = s.slice(n === range.startContainer ? range.startOffset : 0, n === range.endContainer ? range.endOffset : s.length);
      var pre = n.parentElement && /^(pre|break-spaces)/.test(getComputedStyle(n.parentElement).whiteSpace);
      return pre ? nl(s) : esc(s.replace(/\s+/g, ' '));
    }
    if (n.nodeType !== 1) return '';
    var tag = n.tagName.toUpperCase();
    if (DROP.test(tag) || n.hasAttribute('data-lz-nocopy') || n.id === 'lz-nav' || n.id === 'lzw-bar') return '';
    if (tag === 'BR') return '<br>';
    var cs = getComputedStyle(n);
    if (cs.display === 'none' || cs.visibility === 'hidden') return '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { var v = textOf(n); return v ? '<span>' + nl(v) + '</span> ' : ''; }
    if (tag === 'IMG') return /^(https?:|data:)/.test(n.src) ? '<img src="' + esc(n.src) + '" width="' + n.width + '">' : '';
    if (tag === 'TABLE') {
      var g = gridOf(n), box = { r1: 0, c1: 0, r2: g.rows - 1, c2: g.cols - 1 };
      if (range) {
        var inR = g.cells.filter(function (k) { return range.intersectsNode(k.el); });
        if (!inR.length) return '';
        box.r1 = Math.min.apply(null, inR.map(function (k) { return k.r; }));
        box.r2 = Math.max.apply(null, inR.map(function (k) { return k.r + k.rs - 1; }));
      }
      return tableOut(g, box).html;
    }
    var body = inner(n, range);
    if (!body.trim()) return body;
    if (/^(B|STRONG)$/.test(tag)) return '<b>' + body + '</b>';
    if (/^(I|EM|U|SUB|SUP|S)$/.test(tag)) return '<' + tag.toLowerCase() + '>' + body + '</' + tag.toLowerCase() + '>';
    if (/^(H[1-6]|P|UL|OL|LI)$/.test(tag)) return '<' + tag.toLowerCase() + '>' + body + '</' + tag.toLowerCase() + '>';
    if (BLOCK.test(tag) || /^(block|flex|grid)$/.test(cs.display)) return '<div>' + body + '</div>';
    return body;
  }
  function plain(html) {
    var d = new DOMParser().parseFromString(html.replace(/<br>/g, '\n').replace(/(?:<\/(?:div|p|li|h[1-6])>\s*)+/g, '\n'), 'text/html');
    return d.body.textContent.replace(/ +\n/g, '\n').replace(/\n+$/, '').replace(/^\s+|\s+$/g, '');
  }
  function tableOut(g, x) {
    var skip = actionCols(g), rows = [], lines = [], keep = 0;
    for (var c = x.c1; c <= x.c2; c++) if (!skip[c]) keep++;
    if (!keep) skip = {};
    for (var r = x.r1; r <= x.r2; r++) {
      var tds = '', line = [];
      g.cells.forEach(function (k) {
        if (!hit(k, x) || k.r !== r) return;
        var span = 0;
        for (var c = Math.max(k.c, x.c1); c < k.c + k.cs && c <= x.c2; c++) if (!skip[c]) span++;
        if (!span) return;
        var cs = getComputedStyle(k.el), h = inner(k.el).trim();
        var f = k.el.querySelectorAll('input,textarea,select'), al = f.length === 1 && isData(f[0]) ? getComputedStyle(f[0]).textAlign : cs.textAlign;
        al = /center/.test(al) ? 'center' : /right|end/.test(al) ? 'right' : 'left';
        var bold = k.el.tagName === 'TH' || parseInt(cs.fontWeight, 10) >= 600;
        // 去掉只有一層的 div，避免貼到 Word 多出空行
        h = h.replace(/^<div>((?:(?!<div>|<\/div>)[\s\S])*)<\/div>$/, '$1').trim();
        tds += '<td' + (span > 1 ? ' colspan="' + span + '"' : '') + (k.rs > 1 ? ' rowspan="' + Math.min(k.rs, x.r2 - r + 1) + '"' : '') +
          ' style="border:1px solid #000;padding:2pt 5pt;vertical-align:middle;text-align:' + al + (bold ? ';font-weight:bold' : '') + '">' + (h || '&nbsp;') + '</td>';
        var t = plain(h);
        line.push(/[\n\t"]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t);
        for (var s = 1; s < span; s++) line.push('');
      });
      rows.push('<tr>' + tds + '</tr>');
      lines.push(line.join('\t'));
    }
    return {
      html: '<table border="1" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #000;font-family:\'微軟正黑體\',\'Microsoft JhengHei\',sans-serif;font-size:12pt;color:#000">' + rows.join('') + '</table>',
      text: lines.join('\r\n')
    };
  }

  /* ========== 選取多格 ========== */
  var sel = null, down = null, bar = null, curTable = null;
  function tableAt(ref) {   // 頁面重畫表格後，依順序找回同一張
    if (ref.t.isConnected) return ref.t;
    var t = document.querySelectorAll('table')[ref.i];
    if (t) ref.t = t;
    return t || null;
  }
  function refOf(t) { return { t: t, i: [].indexOf.call(document.querySelectorAll('table'), t) }; }
  function paintSel() {
    var old = document.querySelectorAll('.lzw-sel'), now = [];
    if (sel) {
      var t = tableAt(sel.ref);
      if (t) gridOf(t).cells.forEach(function (k) { if (hit(k, sel.box)) now.push(k.el); });
    }
    for (var i = 0; i < old.length; i++) if (now.indexOf(old[i]) < 0) old[i].classList.remove('lzw-sel');
    now.forEach(function (el) { if (!el.classList.contains('lzw-sel')) el.classList.add('lzw-sel'); });
  }
  function clearSel() { if (sel) { sel = null; paintSel(); } }

  document.addEventListener('mousedown', function (e) {
    if (bar && bar.contains(e.target)) { e.preventDefault(); return; }
    clearSel(); down = null;
    var t = e.target.closest && e.target.closest('table.lzw');
    if (!t) { hideBar(); return; }
    if (e.button !== 0 || e.target.closest('button,a,select,[draggable="true"],.col-rs,input[type=checkbox],input[type=radio],input[type=range]')) return;
    var cell = e.target.closest('td,th'), k = cell && cell.closest('table') === t && find(gridOf(t), cell);
    if (k) down = { ref: refOf(t), a: { r: k.r, c: k.c, rs: k.rs, cs: k.cs }, el: cell, on: false };
  }, true);
  document.addEventListener('mousemove', function (e) {
    if (!down) return;
    if (!(e.buttons & 1)) { stop(); return; }
    var at = document.elementFromPoint(e.clientX, e.clientY), cell = at && at.closest('td,th');
    if (!down.on && (!cell || cell === down.el)) return;
    var t = tableAt(down.ref);
    if (!t || !cell || cell.closest('table') !== t) return;
    if (!down.on) {   // 離開起始格：改成選取多格
      down.on = true;
      document.body.classList.add('lzw-drag');
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      var s = getSelection(); if (s) s.removeAllRanges();
      t = tableAt(down.ref);
      if (!t) return;
      if (!cell.isConnected) { at = document.elementFromPoint(e.clientX, e.clientY); cell = at && at.closest('td,th'); if (!cell) return; }
    }
    var g = gridOf(t), k = find(g, cell);
    if (!k) return;
    sel = { ref: down.ref, box: boxOf(g, down.a, k) };
    paintSel(); showBar(t);
    e.preventDefault();
  }, true);
  function stop() { down = null; document.body.classList.remove('lzw-drag'); }
  document.addEventListener('mouseup', function () {
    if (down && down.on) {   // 拖曳選取放開時，不要觸發格子原本的點按動作
      var eat = function (e) { e.stopPropagation(); e.preventDefault(); };
      window.addEventListener('click', eat, { capture: true, once: true });
      setTimeout(function () { window.removeEventListener('click', eat, true); }, 50);
    }
    stop();
  }, true);
  // 點格子裡的空白處，也直接進入那一格打字
  document.addEventListener('click', function (e) {
    var td = e.target;
    if (sel || !td.matches || !td.matches('table.lzw td')) return;
    var f = [].filter.call(td.querySelectorAll(FIELD), isData);
    if (f.length === 1 && !f[0].disabled && f[0] !== document.activeElement) f[0].focus();
  });
  document.addEventListener('keydown', function (e) {
    if (!sel || e.ctrlKey || e.metaKey || e.key === 'Control' || e.key === 'Meta' || e.key === 'Shift') return;
    clearSel(); if (curTable) showBar(curTable);
  }, true);
  document.addEventListener('focusin', function (e) {
    var t = e.target.closest && e.target.closest('table.lzw');
    if (t) { if (!down) clearSel(); showBar(t); }
    else if (!(bar && bar.contains(e.target))) hideBar();
  });

  /* ========== 複製 ========== */
  function wrap(h) { return '<html><head><meta charset="utf-8"></head><body>' + h + '</body></html>'; }
  function selOut() {
    var t = sel && tableAt(sel.ref);
    return t ? tableOut(gridOf(t), sel.box) : null;
  }
  document.addEventListener('copy', function (e) {
    var out = selOut();
    if (!out) {
      var a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return;     // 正在某一格裡選字：照一般複製
      var s = getSelection();
      if (!s || s.isCollapsed || !s.rangeCount) return;
      var rg = s.getRangeAt(0), root = rg.commonAncestorContainer;
      if (root.nodeType !== 1 || root.closest('[contenteditable]:not([contenteditable="false"])')) return;
      if (/^(TR|TBODY|THEAD|TFOOT)$/.test(root.tagName)) root = root.closest('table') || root;
      var has = [].some.call(root.querySelectorAll('input,textarea,select'), function (f) { return rg.intersectsNode(f) && shown(f); });
      if (!has) return;                                          // 範圍裡沒有輸入欄位：照瀏覽器原本的方式
      var h = root.tagName === 'TABLE' ? outer(root, rg) : inner(root, rg);
      out = { html: h, text: plain(h.replace(/<\/td><td/g, '</td>\t<td').replace(/<\/tr>/g, '<br></tr>')) };
    }
    e.clipboardData.setData('text/html', wrap(out.html));
    e.clipboardData.setData('text/plain', out.text);
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  // 給各頁自己的「複製」按鈕用：LZ_WORD.copyTable(表格, 按鈕)
  window.LZ_WORD = { copyTable: function (t, btn) {
    var g = gridOf(t);
    copyOut(tableOut(g, { r1: 0, c1: 0, r2: g.rows - 1, c2: g.cols - 1 }), btn);
  } };

  function copyOut(out, btn) {
    var done = function (ok) {
      var t = btn.textContent;
      btn.textContent = ok ? '已複製，可貼到 Word' : '複製失敗，請改按 Ctrl＋C';
      btn.disabled = true;
      setTimeout(function () { btn.disabled = false; btn.textContent = t; }, 1600);
    };
    var old = function () {   // 較舊的瀏覽器
      var d = document.createElement('div');
      d.contentEditable = 'true'; d.style.cssText = 'position:fixed;left:-9999px;top:0;background:#fff';
      d.innerHTML = out.html; document.body.appendChild(d);
      var r = document.createRange(), s = getSelection(), ok = false;
      r.selectNodeContents(d); s.removeAllRanges(); s.addRange(r);
      var keep = sel; sel = null;
      try { ok = document.execCommand('copy'); } catch (e) {}
      sel = keep; s.removeAllRanges(); d.remove();
      done(ok);
    };
    if (navigator.clipboard && window.ClipboardItem) {
      navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([wrap(out.html)], { type: 'text/html' }),
        'text/plain': new Blob([out.text], { type: 'text/plain' })
      })]).then(function () { done(true); }, old);
    } else old();
  }

  /* ========== 表格右上角的複製按鈕 ========== */
  function buildBar() {
    bar = document.createElement('div');
    bar.id = 'lzw-bar'; bar.setAttribute('data-lz-word', 'off');
    bar.innerHTML = '<button type="button" data-k="sel">複製選取的格子</button><button type="button" data-k="all">複製整張表格</button>';
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      e.stopPropagation();
      if (b.getAttribute('data-k') === 'sel') { var o = selOut(); if (o) copyOut(o, b); return; }
      var t = curTable && tableAt(barRef);
      if (!t) { hideBar(); return; }
      var g = gridOf(t);
      copyOut(tableOut(g, { r1: 0, c1: 0, r2: g.rows - 1, c2: g.cols - 1 }), b);
    });
    document.body.appendChild(bar);
  }
  var barRef = null;
  function showBar(t) {
    if (!bar) buildBar();
    if (curTable !== t || !barRef) { curTable = t; barRef = refOf(t); }
    bar.firstChild.style.display = sel ? '' : 'none';
    bar.style.display = 'flex';
    place();
  }
  function hideBar() { if (bar) bar.style.display = 'none'; curTable = null; barRef = null; }
  // 放在表格上緣外側靠右；表格上緣捲出畫面時貼著導覽列下方。用實測位置換算，全站縮放 80% 時也不會跑掉
  function place() {
    if (!bar || !barRef || bar.style.display === 'none') return;
    var t = tableAt(barRef);
    if (!t || !shown(t)) { hideBar(); return; }
    bar.style.left = '0px'; bar.style.top = '0px';
    var z = bar.getBoundingClientRect();
    bar.style.left = '100px'; bar.style.top = '100px';
    var y = bar.getBoundingClientRect(), k = (y.left - z.left) / 100 || 1, w = t.getBoundingClientRect();
    var box = t.parentElement.getBoundingClientRect();
    var nav = document.getElementById('lz-nav'), min = nav ? Math.max(0, nav.getBoundingClientRect().bottom) + 4 : 4;
    // 頁面自己的固定標題列也要避開
    for (var n = 0; n < 4; n++) {
      var hd = [].filter.call(document.elementsFromPoint(Math.max(4, w.left + 6), min + 1), function (el) { return !bar.contains(el); })[0], up = null;
      for (var p = hd; p && p !== document.body; p = p.parentElement) if (!t.contains(p) && !p.contains(t) && /sticky|fixed/.test(getComputedStyle(p).position)) up = p;
      if (!up || up.getBoundingClientRect().bottom > innerHeight * 0.75) break;
      min = up.getBoundingClientRect().bottom + 4;
    }
    var right = Math.min(w.right, box.right, document.documentElement.getBoundingClientRect().right - 4, innerWidth - 8);
    var left = Math.max(4, right - z.width), top = Math.min(Math.max(w.top - z.height - 3, min), Math.max(w.bottom, min));
    bar.style.left = (left - z.left) / k + 'px';
    bar.style.top = (top - z.top) / k + 'px';
  }
  var raf = 0;
  function later() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; place(); }); }
  window.addEventListener('scroll', later, true);
  window.addEventListener('resize', later);

  /* ========== 啟動 ========== */
  function start() {
    var st = document.createElement('style');
    st.id = 'lzw-style'; st.textContent = CSS;
    document.head.appendChild(st);
    scan();
    var tm = null;
    new MutationObserver(function () { if (!tm) tm = setTimeout(function () { tm = null; scan(); later(); }, 30); })
      .observe(document.body, { childList: true, subtree: true });
    setInterval(function () {   // 程式更新格子內容（例如雲端資料晚一點載入）時，列高也跟上
      document.querySelectorAll('table.lzw textarea').forEach(function (el) { if (el.__lzwV !== el.value) grow(el); });
    }, 1000);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
