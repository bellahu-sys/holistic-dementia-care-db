/*
 * 全人關懷失智社區服務據點 雲端系統：共用備忘錄
 * 功能：
 *   1. 導覽列右側固定出現「備忘錄」按鈕（每一頁都有，跟著導覽列置頂）
 *   2. 有重要事項今天到期、已逾期或進入提前提醒期間時，按鈕會閃爍，數字顯示待處理件數
 *   3. 點按鈕會展開快速新增視窗（到期通知／工作任務／靈感），並列出今天的提醒
 *   4. 手機通知列：今日提醒通知、常駐「快速記事」通知（需先在 備忘錄.html 開啟通知）
 * 資料即時存在 Supabase 資料表 memos，不暫存在瀏覽器。
 * 用法：nav.js 會自動載入本檔；pages.js 的 site.memo: false 可整站關閉。
 */
(function () {
  'use strict';
  if (window.LZ_MEMO) return;

  var PAGE = '備忘錄.html';
  var KINDS = {
    due:  { label: '到期通知', color: '#a8556a', bg: '#f8eef1' },
    task: { label: '工作任務', color: '#366581', bg: '#edf4f8' },
    idea: { label: '靈感',     color: '#8a5a2a', bg: '#f8f1e7' }
  };
  var STATUS = {
    due:  { open: '未處理', doing: '處理中', done: '已處理' },
    task: { open: '待辦',   doing: '進行中', done: '完成' },
    idea: { open: '新靈感', doing: '發展中', done: '已採用' }
  };
  // 這兩個只是「通知開關／今天是否已通知過」的設定，不是資料
  var KEY_QUICK = 'hd_memo_quick_notify';
  var KEY_NOTIFIED = 'hd_memo_notified';

  /* ========== 日期工具 ========== */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function toDate(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function diffDays(from, to) { return Math.round((toDate(to) - toDate(from)) / 86400000); }
  function addDays(s, n) { var d = toDate(s); d.setDate(d.getDate() + n); return todayStr(d); }
  function fmtDate(s) {
    if (!s) return '';
    var d = toDate(s), w = '日一二三四五六'.charAt(d.getDay());
    return (d.getMonth() + 1) + '/' + d.getDate() + '（' + w + '）';
  }
  // 提醒等級：overdue 逾期、today 今天、soon 進入提前提醒期間、'' 無
  function level(m, today) {
    if (!m || m.status === 'done' || !m.due_date) return '';
    var d = diffDays(today || todayStr(), m.due_date);
    if (d < 0) return 'overdue';
    if (d === 0) return 'today';
    if (d <= (m.remind_days || 0)) return 'soon';
    return '';
  }
  function levelText(m) {
    var lv = level(m);
    if (!lv) return '';
    var d = diffDays(todayStr(), m.due_date);
    if (lv === 'overdue') return '逾期 ' + (-d) + ' 天';
    if (lv === 'today') return '今天到期';
    return '還有 ' + d + ' 天';
  }
  function alertsOf(list) {
    return list.filter(function (m) { return level(m); }).sort(function (a, b) {
      if (a.important !== b.important) return a.important ? -1 : 1;
      return a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0;
    });
  }
  function shouldFlash(list) { return list.some(function (m) { return m.important && level(m); }); }

  /* ========== 連線（沿用 config.js 的設定，金鑰只寫在 config.js） ========== */
  function globalVar(name) {
    try { return (new Function('return typeof ' + name + ' !== "undefined" ? ' + name + ' : null;'))(); }
    catch (e) { return null; }
  }
  var _client = null;
  function client() {
    if (_client) return _client;
    // config.js 提供的共用連線（與各頁同一個登入狀態）
    if (typeof window.getClient === 'function') {
      try { var g = window.getClient(); if (g && typeof g.from === 'function') return (_client = g); } catch (e) {}
    }
    var names = ['sb', 'supabaseClient', 'sbClient', 'supa', 'db', 'dbClient', 'client', '_supabase', 'SB', 'supabase'];
    for (var i = 0; i < names.length; i++) {
      var v = globalVar(names[i]);
      if (v && typeof v.from === 'function' && v.auth) return (_client = v);
    }
    var url = globalVar('SUPABASE_URL') || globalVar('SUPA_URL');
    var key = globalVar('SUPABASE_ANON_KEY') || globalVar('SUPABASE_KEY') || globalVar('SUPABASE_PUBLISHABLE_KEY') || globalVar('SUPA_KEY');
    if (url && key && window.supabase && window.supabase.createClient) {
      _client = window.supabase.createClient(url, key);
      return _client;
    }
    return null;
  }
  function ready() {
    var c = client();
    if (!c) return Promise.reject(new Error('找不到 Supabase 連線設定（config.js）'));
    return c.auth.getSession().then(function (r) {
      if (!r || !r.data || !r.data.session) throw new Error('尚未登入');
      return c;
    });
  }

  /* ========== 資料存取（全部直接寫入雲端） ========== */
  function changed(from) { window.dispatchEvent(new CustomEvent('lz-memo-changed', { detail: { from: from || '' } })); }
  function list(opts) {
    opts = opts || {};
    return ready().then(function (c) {
      var q = c.from('memos').select('*');
      if (opts.openOnly) q = q.neq('status', 'done');
      return q.order('pinned', { ascending: false })
              .order('due_date', { ascending: true, nullsFirst: false })
              .order('created_at', { ascending: false });
    }).then(function (r) { if (r.error) throw r.error; return r.data || []; });
  }
  function add(row, from) {
    return ready().then(function (c) { return c.from('memos').insert(row).select().single(); })
      .then(function (r) { if (r.error) throw r.error; changed(from); return r.data; });
  }
  function update(id, patch, from) {
    patch = Object.assign({}, patch, { updated_at: new Date().toISOString() });
    if (patch.status) patch.done_at = patch.status === 'done' ? new Date().toISOString() : null;
    return ready().then(function (c) { return c.from('memos').update(patch).eq('id', id).select().single(); })
      .then(function (r) { if (r.error) throw r.error; changed(from); return r.data; });
  }
  function remove(id, from) {
    return ready().then(function (c) { return c.from('memos').delete().eq('id', id); })
      .then(function (r) { if (r.error) throw r.error; changed(from); });
  }
  // 快速輸入：第一行當標題，其餘當內容
  function splitText(text) {
    var t = String(text || '').replace(/\r/g, '').trim();
    var i = t.indexOf('\n');
    if (i < 0) return { title: t, content: '' };
    return { title: t.slice(0, i).trim(), content: t.slice(i + 1).trim() };
  }

  /* ========== 手機通知 ========== */
  function notifySupported() { return 'Notification' in window; }
  function permission() { return notifySupported() ? Notification.permission : 'unsupported'; }
  function askPermission() {
    if (!notifySupported()) return Promise.resolve('unsupported');
    return Promise.resolve(Notification.requestPermission());
  }
  // 送出通知；回傳 { ok, reason }，失敗時說明原因（手機一定要透過 sw.js 才能顯示）
  var lastResult = { ok: false, reason: '尚未送出' };
  function showNotification(title, opts) {
    var done = function (ok, reason) { lastResult = { ok: ok, reason: reason || '' }; return ok; };
    if (!notifySupported()) return Promise.resolve(done(false, '這個瀏覽器不支援通知'));
    if (permission() !== 'granted') return Promise.resolve(done(false, '尚未允許通知權限'));
    var direct = function (why) {
      try {
        var n = new Notification(title, opts);
        n.onclick = function () { window.focus(); location.href = (opts.data && opts.data.url) || PAGE; };
        return done(true);
      } catch (e) { return done(false, why || '手機需要背景程式 sw.js 才能顯示通知'); }
    };
    if (!('serviceWorker' in navigator)) return Promise.resolve(direct());
    if (!/^https?:$/.test(location.protocol)) return Promise.resolve(direct('請用網址（https）開啟，直接開電腦裡的檔案無法使用手機通知'));
    // 等背景程式準備好（第一次開啟時可能還在安裝），最多等 8 秒
    var wait = new Promise(function (res) { setTimeout(function () { res(null); }, 8000); });
    return Promise.race([navigator.serviceWorker.ready, wait]).then(function (reg) {
      if (!reg) return direct('背景程式 sw.js 尚未啟動，請關閉 App 後重新開啟');
      return reg.showNotification(title, opts).then(function () { return done(true); },
        function (e) { return done(false, '送出失敗：' + (e && e.message || e)); });
    });
  }
  function lastNotifyResult() { return lastResult; }
  function quickEnabled() { try { return localStorage.getItem(KEY_QUICK) === '1'; } catch (e) { return false; } }
  function setQuick(on) {
    try { localStorage.setItem(KEY_QUICK, on ? '1' : '0'); } catch (e) {}
    if (on) return showQuickNotification();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (reg) reg.getNotifications({ tag: 'memo-quick' }).then(function (ns) { ns.forEach(function (n) { n.close(); }); });
      });
    }
    return Promise.resolve(true);
  }
  // 常駐在通知列的「快速記事」，點一下就打開新增畫面
  function showQuickNotification() {
    return showNotification('備忘錄｜快速記事', {
      tag: 'memo-quick', body: '點一下立即寫下靈感、工作任務或到期事項',
      icon: 'icon-192.png', badge: 'icon-192.png',
      requireInteraction: true, silent: true, renotify: false,
      data: { url: PAGE + '?new=1' },
      actions: [{ action: 'idea', title: '記靈感' }, { action: 'task', title: '記任務' }]
    });
  }
  // 今日提醒：每天（或提醒內容變動時）通知一次
  function notifyAlerts(alerts) {
    if (!alerts.length || permission() !== 'granted') return;
    var sig = todayStr() + '|' + alerts.map(function (m) { return m.id; }).join(',');
    try { if (localStorage.getItem(KEY_NOTIFIED) === sig) return; } catch (e) {}
    var lines = alerts.slice(0, 4).map(function (m) {
      return (m.important ? '【重要】' : '') + m.title + '（' + levelText(m) + '）';
    });
    if (alerts.length > 4) lines.push('…還有 ' + (alerts.length - 4) + ' 件');
    showNotification('備忘錄：今天有 ' + alerts.length + ' 件提醒', {
      tag: 'memo-alerts', body: lines.join('\n'),
      icon: 'icon-192.png', badge: 'icon-192.png', renotify: true,
      data: { url: PAGE + '?view=today' },
      actions: [{ action: 'open', title: '查看' }, { action: 'add', title: '新增備忘' }]
    }).then(function (ok) { if (ok) { try { localStorage.setItem(KEY_NOTIFIED, sig); } catch (e) {} } });
  }

  /* ========== 導覽列按鈕與快速新增視窗 ========== */
  var CSS = [
    '#lz-memo-btn .lz-badge{display:inline-block;min-width:20px;padding:0 6px;margin-left:6px;border-radius:999px;background:#f59e0b;color:#1e293b;font-size:.8rem;line-height:1.5;text-align:center}',
    '#lz-memo-btn.flash{animation:lzMemoFlash 1.1s ease-in-out infinite}',
    '#lz-memo-btn.flash .lz-badge{background:#fff;color:#b91c1c}',
    '@keyframes lzMemoFlash{0%,100%{background:rgba(255,255,255,.12);box-shadow:none}50%{background:#dc2626;box-shadow:0 0 0 3px rgba(254,202,202,.85)}}',
    '@media (prefers-reduced-motion:reduce){#lz-memo-btn.flash{animation:none;background:#dc2626}}',
    '#lz-memo-panel,#lz-memo-panel *{box-sizing:border-box;font-family:"Microsoft JhengHei","Noto Sans TC",sans-serif}',
    '#lz-memo-panel{display:none;position:fixed;top:calc(var(--lz-nav-h,56px) + 6px);right:14px;width:400px;max-width:calc(100vw - 16px);max-height:calc(100vh - var(--lz-nav-h,56px) - 20px);overflow:auto;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,.22);z-index:900;color:#1e293b;font-size:16px}',
    '#lz-memo-panel.open{display:block}',
    '#lz-memo-panel .mp-head{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:linear-gradient(135deg,#9a3412,#c2410c);color:#fff;font-weight:bold;position:sticky;top:0}',
    '#lz-memo-panel .mp-head a{color:#fff;font-size:.9rem}',
    '#lz-memo-panel .mp-close{background:none;border:none;color:#fff;font-size:1.3rem;cursor:pointer;padding:0 4px;line-height:1}',
    '#lz-memo-panel .mp-body{padding:12px 14px}',
    '#lz-memo-panel .mp-kinds{display:flex;gap:6px;margin-bottom:8px}',
    '#lz-memo-panel .mp-kind{flex:1;padding:7px 4px;border:1.5px solid #cbd5e1;border-radius:7px;background:#fff;font-weight:bold;font-size:.95rem;cursor:pointer;color:#334155}',
    '#lz-memo-panel .mp-kind.on{color:#fff}',
    '#lz-memo-panel textarea{width:100%;min-height:84px;padding:8px 10px;border:1.5px solid #94a3b8;border-radius:7px;font-size:16px;resize:vertical;color:#1e293b}',
    '#lz-memo-panel .mp-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}',
    '#lz-memo-panel .mp-row label{font-weight:bold;font-size:.95rem;display:inline-flex;align-items:center;gap:5px}',
    '#lz-memo-panel input[type=date]{padding:5px 6px;border:1.5px solid #94a3b8;border-radius:6px;font-size:15px}',
    '#lz-memo-panel input[type=checkbox]{width:18px;height:18px}',
    '#lz-memo-panel .mp-add{margin-left:auto;padding:8px 18px;border:none;border-radius:7px;background:#ea580c;color:#fff;font-weight:bold;font-size:1rem;cursor:pointer}',
    '#lz-memo-panel .mp-add:disabled{opacity:.6;cursor:wait}',
    '#lz-memo-panel .mp-msg{font-size:.9rem;font-weight:bold;margin-top:6px;min-height:1.2em}',
    '#lz-memo-panel .mp-msg.ok{color:#166534}#lz-memo-panel .mp-msg.err{color:#b91c1c}',
    '#lz-memo-panel .mp-hint{font-size:.85rem;color:#475569;margin-top:4px}',
    '#lz-memo-panel h4{margin:14px 0 6px 0;font-size:1rem;border-top:1px solid #e2e8f0;padding-top:10px}',
    '#lz-memo-panel .mp-item{display:flex;gap:8px;align-items:flex-start;padding:7px 8px;border-radius:7px;margin-bottom:5px;border-left:4px solid #cbd5e1;background:#f8fafc}',
    '#lz-memo-panel .mp-item.overdue{background:#fef2f2;border-left-color:#dc2626}',
    '#lz-memo-panel .mp-item.today{background:#fffbeb;border-left-color:#d97706}',
    '#lz-memo-panel .mp-item .t{font-weight:bold;word-break:break-word}',
    '#lz-memo-panel .mp-item .s{font-size:.85rem;color:#475569}',
    '#lz-memo-panel .mp-item .imp{color:#b91c1c}',
    '#lz-memo-panel .mp-empty{color:#475569;font-size:.92rem}',
    '#lz-memo-panel .mp-item.new{background:#ecfdf5;border-left-color:#16a34a;animation:lzMemoNew 1.6s ease-out 1}',
    '@keyframes lzMemoNew{0%{box-shadow:0 0 0 3px rgba(22,163,74,.55)}100%{box-shadow:0 0 0 0 rgba(22,163,74,0)}}',
    '#lz-memo-panel .mp-item .newtag{display:inline-block;margin-left:6px;padding:0 8px;border-radius:999px;background:#16a34a;color:#fff;font-size:.8rem;font-weight:bold}',
    '#lz-memo-panel .mp-msg.ok{background:#dcfce7;border:1px solid #86efac;border-radius:7px;padding:6px 10px}',
    '#lz-memo-panel .mp-msg.err{background:#fee2e2;border:1px solid #fca5a5;border-radius:7px;padding:6px 10px}',
    '#lz-memo-panel h4 .cnt{font-weight:normal;color:#475569;font-size:.9rem;margin-left:6px}',
    '#lz-memo-panel .mp-more{display:block;text-align:right;font-size:.9rem;margin-top:4px;color:#53572a;font-weight:bold}',
    '@media (max-width:760px){#lz-memo-panel{left:8px;right:8px;width:auto}}',
    '@media print{#lz-memo-panel{display:none!important}}'
  ].join('\n');

  var state = { items: [], kind: 'idea', loaded: false, error: '', lastId: null, msg: null };
  var btn = null, badge = null, panel = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function mount() {
    var nav = document.getElementById('lz-nav');
    if (!nav || document.getElementById('lz-memo-btn')) return;
    if (!document.getElementById('lz-memo-style')) {
      var st = el('style'); st.id = 'lz-memo-style'; st.textContent = CSS; document.head.appendChild(st);
    }
    var menu = nav.querySelector('.lz-menu');
    if (!menu) return;
    var item = el('div', 'lz-item');
    btn = el('button', 'lz-btn');
    btn.type = 'button';
    btn.id = 'lz-memo-btn';
    btn.title = '備忘錄：快速記下靈感、工作任務與到期事項';
    btn.appendChild(document.createTextNode('備忘錄'));
    badge = el('span', 'lz-badge');
    badge.style.display = 'none';
    btn.appendChild(badge);
    btn.addEventListener('click', function (ev) { ev.stopPropagation(); toggle(); });
    item.appendChild(btn);
    var status = menu.querySelector('.lz-status');
    menu.insertBefore(item, status || null);

    panel = el('div');
    panel.id = 'lz-memo-panel';
    panel.addEventListener('click', function (ev) { ev.stopPropagation(); });
    document.body.appendChild(panel);
    document.addEventListener('click', function () { close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    paintButton();
  }

  function paintButton() {
    if (!btn) return;
    var open = state.items.filter(function (m) { return m.status !== 'done'; });
    var al = alertsOf(open);
    if (al.length) { badge.textContent = al.length; badge.style.display = ''; }
    else badge.style.display = 'none';
    btn.classList.toggle('flash', shouldFlash(open));
    btn.title = al.length ? '備忘錄：有 ' + al.length + ' 件提醒' + (shouldFlash(open) ? '（含重要事項）' : '') : '備忘錄：快速記下靈感、工作任務與到期事項';
  }

  function toggle() { if (panel && panel.classList.contains('open')) close(); else openPanel(); }
  function close() { if (panel) panel.classList.remove('open'); state.lastId = null; state.msg = null; }
  function openPanel(kind) {
    if (!panel) return;
    if (kind && KINDS[kind]) state.kind = kind;
    renderPanel();
    panel.classList.add('open');
    var ta = panel.querySelector('textarea');
    if (ta) setTimeout(function () { ta.focus(); }, 30);
  }

  function renderPanel() {
    panel.textContent = '';
    var head = el('div', 'mp-head');
    head.appendChild(el('span', '', '新增備忘'));
    var right = el('span');
    var link = el('a', '', '開啟備忘錄');
    link.href = PAGE;
    right.appendChild(link);
    var x = el('button', 'mp-close', '×');
    x.type = 'button'; x.title = '關閉';
    x.style.marginLeft = '10px';
    x.addEventListener('click', close);
    right.appendChild(x);
    head.appendChild(right);
    panel.appendChild(head);

    var body = el('div', 'mp-body');
    var kinds = el('div', 'mp-kinds');
    var dateWrap, dateIn, impIn;
    ['due', 'task', 'idea'].forEach(function (k) {
      var n = state.items.filter(function (m) { return m.kind === k && m.status !== 'done'; }).length;
      var b = el('button', 'mp-kind' + (state.kind === k ? ' on' : ''), KINDS[k].label + (n ? ' ' + n : ''));
      b.type = 'button';
      if (state.kind === k) { b.style.background = KINDS[k].color; b.style.borderColor = KINDS[k].color; }
      b.addEventListener('click', function () {
        if (state.kind !== k) { state.lastId = null; state.msg = null; }
        state.kind = k;
        var keep = ta.value;
        renderPanel();
        panel.querySelector('textarea').value = keep;
        panel.querySelector('textarea').focus();
      });
      kinds.appendChild(b);
    });
    body.appendChild(kinds);

    var ta = el('textarea');
    ta.placeholder = state.kind === 'idea' ? '想到什麼就寫下來…（第一行是標題，換行後是內容）'
      : state.kind === 'task' ? '要做的工作…（第一行是標題，換行後是說明）'
      : '要記得的到期事項…（例如：核銷資料送件）';
    body.appendChild(ta);

    var row = el('div', 'mp-row');
    dateWrap = el('label', '', '日期');
    dateIn = el('input'); dateIn.type = 'date';
    if (state.kind === 'due') dateIn.value = todayStr();
    dateWrap.appendChild(dateIn);
    if (state.kind === 'idea') dateWrap.style.display = 'none';
    row.appendChild(dateWrap);
    var impWrap = el('label');
    impIn = el('input'); impIn.type = 'checkbox';
    impWrap.appendChild(impIn);
    impWrap.appendChild(document.createTextNode('重要'));
    row.appendChild(impWrap);
    var addBtn = el('button', 'mp-add', '新增');
    addBtn.type = 'button';
    row.appendChild(addBtn);
    body.appendChild(row);
    body.appendChild(el('div', 'mp-hint', '按 Ctrl＋Enter 也可以直接新增。'));
    var msg = el('div', 'mp-msg');
    if (state.msg) { msg.className = 'mp-msg ' + state.msg.cls; msg.textContent = state.msg.text; }
    body.appendChild(msg);

    function doAdd() {
      var t = splitText(ta.value);
      if (!t.title) { msg.className = 'mp-msg err'; msg.textContent = '請先輸入內容'; ta.focus(); return; }
      if (state.kind === 'due' && !dateIn.value) { msg.className = 'mp-msg err'; msg.textContent = '到期通知請選擇日期'; return; }
      addBtn.disabled = true;
      msg.className = 'mp-msg'; msg.textContent = '儲存中…';
      add({
        kind: state.kind, title: t.title, content: t.content,
        due_date: state.kind === 'idea' ? null : (dateIn.value || null),
        important: impIn.checked
      }, 'quick').then(function (row) {
        // 立刻把剛存好的這筆放進清單最上面並標示，確認真的存進雲端
        state.items = [row].concat(state.items.filter(function (m) { return m.id !== row.id; }));
        state.lastId = row.id;
        var tm = new Date(row.created_at || Date.now());
        state.msg = { cls: 'ok', text: '儲存成功（' + pad(tm.getHours()) + ':' + pad(tm.getMinutes()) + '）：「' + row.title + '」已存入雲端，顯示在下方清單第一筆' };
        paintButton();
        renderPanel();
        var nt = panel.querySelector('textarea');
        if (nt) nt.focus();
      }).catch(function (e) {
        state.msg = { cls: 'err', text: '儲存失敗：' + (e.message || e) + '（內容還在輸入框，請再按一次新增）' };
        msg.className = 'mp-msg err'; msg.textContent = state.msg.text;
        addBtn.disabled = false;
      });
    }
    addBtn.addEventListener('click', doAdd);
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doAdd(); } });

    // 下方清單：只顯示目前分頁（到期通知／工作任務／靈感）的未完成項目
    var mine = state.items.filter(function (m) { return m.kind === state.kind && m.status !== 'done'; });
    mine.sort(function (a, b) {
      if (a.id === state.lastId) return -1;
      if (b.id === state.lastId) return 1;
      if (state.kind !== 'idea') {
        var la = level(a) ? 0 : 1, lb = level(b) ? 0 : 1;
        if (la !== lb) return la - lb;
        if (a.important !== b.important) return a.important ? -1 : 1;
        var da = a.due_date || '9999-12-31', db = b.due_date || '9999-12-31';
        if (da !== db) return da < db ? -1 : 1;
      } else if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (a.created_at || '') < (b.created_at || '') ? 1 : -1;
    });
    var listTitle = { due: '未處理的到期通知', task: '未完成的工作任務', idea: '最近的靈感' }[state.kind];
    var h = el('h4', '', listTitle);
    if (state.loaded && !state.error) h.appendChild(el('span', 'cnt', '共 ' + mine.length + ' 件'));
    body.appendChild(h);
    var box = el('div');
    var MAX = 8;
    if (state.error) box.appendChild(el('div', 'mp-empty', state.error));
    else if (!state.loaded) box.appendChild(el('div', 'mp-empty', '讀取中…'));
    else {
      if (!mine.length) box.appendChild(el('div', 'mp-empty', '目前沒有' + KINDS[state.kind].label + '。'));
      mine.slice(0, MAX).forEach(function (m) {
        var isNew = m.id === state.lastId;
        var it = el('div', 'mp-item ' + level(m) + (isNew ? ' new' : ''));
        it.style.borderLeftColor = isNew ? '' : (level(m) ? '' : KINDS[m.kind].color);
        var ck = el('input'); ck.type = 'checkbox'; ck.title = '標記為' + STATUS[m.kind].done;
        ck.style.marginTop = '3px';
        ck.addEventListener('change', function () {
          ck.disabled = true;
          update(m.id, { status: 'done' }, 'quick').catch(function (e) { alert('更新失敗：' + (e.message || e)); ck.checked = false; ck.disabled = false; });
        });
        it.appendChild(ck);
        var tx = el('div');
        var t = el('div', 't');
        if (m.important) t.appendChild(el('span', 'imp', '【重要】'));
        t.appendChild(document.createTextNode(m.title));
        if (isNew) t.appendChild(el('span', 'newtag', '剛剛新增'));
        tx.appendChild(t);
        var sub = [];
        if (m.due_date) sub.push(fmtDate(m.due_date));
        if (level(m)) sub.push(levelText(m));
        if (!m.due_date && m.kind !== 'idea') sub.push('未設日期');
        if (m.kind === 'idea' || isNew) {
          var ct = new Date(m.created_at || Date.now());
          sub.push('記於 ' + (ct.getMonth() + 1) + '/' + ct.getDate() + ' ' + pad(ct.getHours()) + ':' + pad(ct.getMinutes()));
        }
        if (m.content) sub.push(m.content.length > 30 ? m.content.slice(0, 30) + '…' : m.content);
        tx.appendChild(el('div', 's', sub.join('・')));
        it.appendChild(tx);
        box.appendChild(it);
      });
      if (mine.length > MAX) {
        var more = el('a', 'mp-more', '還有 ' + (mine.length - MAX) + ' 件，開啟備忘錄查看全部');
        more.href = PAGE + '?view=' + state.kind;
        box.appendChild(more);
      }
    }
    body.appendChild(box);
    panel.appendChild(body);
  }

  /* ========== 讀取與自動更新 ========== */
  var lastDay = todayStr();
  function refresh() {
    return list({ openOnly: true }).then(function (rows) {
      state.items = rows; state.loaded = true; state.error = '';
      paintButton();
      if (panel && panel.classList.contains('open')) {
        var ta = panel.querySelector('textarea');
        var keep = ta ? ta.value : '';
        var focused = ta && document.activeElement === ta;
        renderPanel();
        var nt = panel.querySelector('textarea');
        nt.value = keep;
        if (focused) nt.focus();
      }
      notifyAlerts(alertsOf(rows));
      if (quickEnabled()) showQuickNotification();
    }).catch(function (e) {
      state.error = /登入/.test(e.message || '') ? '登入後即可使用備忘錄。'
        : /memos/.test(e.message || '') ? '尚未建立資料表 memos，請先在 Supabase 執行建表 SQL。'
        : '讀取失敗：' + (e.message || e);
    });
  }

  function start() {
    mount();
    refresh();
    window.addEventListener('lz-memo-changed', function () { refresh(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refresh(); });
    setInterval(function () {
      if (todayStr() !== lastDay) { lastDay = todayStr(); }
      refresh();
    }, 5 * 60 * 1000);
    var c = client();
    if (c && c.auth && c.auth.onAuthStateChange) {
      c.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_IN') refresh(); });
    }
  }

  window.LZ_MEMO = {
    PAGE: PAGE, KINDS: KINDS, STATUS: STATUS,
    todayStr: todayStr, addDays: addDays, diffDays: diffDays, fmtDate: fmtDate,
    level: level, levelText: levelText, alertsOf: alertsOf,
    client: client, ready: ready, list: list, add: add, update: update, remove: remove, splitText: splitText,
    permission: permission, askPermission: askPermission, showNotification: showNotification, lastNotifyResult: lastNotifyResult,
    quickEnabled: quickEnabled, setQuick: setQuick, showQuickNotification: showQuickNotification,
    open: function (kind) { mount(); openPanel(kind); },
    mount: mount, refresh: refresh
  };

  window.addEventListener('lz-nav-ready', mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
