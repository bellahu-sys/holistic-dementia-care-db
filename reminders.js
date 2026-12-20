/*
 * 全人關懷失智社區服務據點 雲端系統：共用提醒中心＋備忘錄（仿老庄版 reminders.js）
 * 由 nav.js 自動載入（pages.js 的 site.reminders 不是 false 時），不需要在各頁另外加入。
 *
 * 提醒來源：
 *  1. 年度課程安排行事曆：尚未指派講師的課程（course_schedules；規則同行事曆紅色「待指派講師」）
 *  2. 年度課程安排行事曆：拖進日曆的「提醒」事項（course_schedules，plan_type = '提醒'）
 *  3. 定期提醒：工作檢核的每月／每季／每年／週期工作選「提醒」或「必辦」的項目
 *  4. 每月工作檢核：月底前或月初仍未勾選完成的每月工作（選「不提醒」的項目彙整成一則）
 *  7. 備忘錄（資料表 memos，與舊版備忘錄同一張表，舊資料照常顯示）
 *     ・提醒（memos.kind = 'due'）：到了指定日期／時間就跳出；可設提前幾天（remind_days）
 *     ・工作清單（kind = 'task'）：還沒做完的工作，可設截止日（due_date）；排進「今天安排」並排順序
 *     ・靈感（kind = 'idea'）：突然想到的點子，只記錄不提醒，之後可轉成工作
 *     ・行事曆「上課時間異動，通知個案」自動建立的備忘（標題「通知個案：」、標為必辦）也在這裡
 * 13. 課程提醒（行事曆點開課程，勾「這堂課有事要提醒」：老師交代要帶的東西、當天活動、集合等）
 *     ・上課前 N 天起（每堂自訂，預設 3 天，0 = 當天）跳出，按「已處理」才消失
 *     ・存放：daily_work_checklists，roc_year = 課程年度, scope_type = 'course_remind', scope_key = 課程 id, task_key = 'remind'
 *  9. 必辦事項（導覽列閃爍，按「已完成」才消失，不能按「今天不再提醒」）
 *     ・備忘錄勾「必辦」（＝舊版的「重要」important）：提醒到了那天／時間、工作清單排進今天或截止日到了
 *     ・工作事項表勾「必辦」的每月／每季／每年／週期工作：到期當天起（含逾期）
 *
 * 工作檢核、備忘錄、工作注意事項、核銷注意事項都放在 注意事項.html 的分頁裡；
 * 在分頁（iframe）裡載入時不跳提醒視窗，儲存後改請外層頁面更新提醒數。
 *
 * 資料存放：
 *   備忘錄                 : memos 資料表（新增欄位 remind_time、plan_date、sort_order；沒加欄位時仍可用，只是不能存時間與今天安排）
 *   定期提醒清單與提醒設定 : daily_work_checklists，roc_year = 0, scope_type = 'recurring_tasks'
 *   定期提醒完成紀錄       : scope_type = 'recurring_done', scope_key = 到期日, task_key = 提醒編號
 *   工作事項表             : roc_year = 0, scope_type = 'work_items', scope_key = 'items'
 *
 * 另提供 window.LZ_MEMO（list／add／update／remove，直接讀寫 memos 原始欄位），給年度課程安排行事曆使用；
 * 舊的 memo.js 已不再載入。
 */
(function () {
  'use strict';
  if (window.LZ_REMIND) return;

  var TABLE = 'daily_work_checklists';
  var CAL_PAGE = '年度課程安排行事曆.html';
  var HUB_PAGE = '注意事項.html';               // 工作檢核、待辦備忘等都放在這一頁的分頁裡
  var CHK_PAGE = HUB_PAGE + '#check';
  var CFG_CACHE_KEY = 'hd_remind_cfg_v1';
  var SNOOZE_KEY = 'hd_remind_snooze_v1';
  var POPUP_KEY = 'hd_remind_last_popup';
  var MEMO_TABLE = 'memos';
  var MEMO_SEEN_KEY = 'hd_memo_seen_v1';
  var MEMO_PAGE = HUB_PAGE + '#memo';
  // 放在 注意事項.html 分頁（iframe）裡：不自己跳提醒視窗，改請外層頁面更新
  var IN_FRAME = false;
  try { IN_FRAME = window.self !== window.top; } catch (e) { IN_FRAME = true; }
  function parentRemind() { try { return IN_FRAME && window.parent && window.parent.LZ_REMIND ? window.parent.LZ_REMIND : null; } catch (e) { return null; } }
  function mustLabel(text) { var t = String(text || '').replace(/\s+/g, ' ').trim(); return '必辦：' + (t.length > 12 ? t.slice(0, 12) + '…' : t); }

  /* 舊版預設每月固定工作：全人版沒有，一律以工作事項表為準 */
  var MONTHLY_DEFAULTS = [];

  var DEFAULT_SETTINGS = {
    instructorMonths: 2,   // 未指派講師預警範圍：0 不提醒，1 本月，2 本月＋下月，3 再加下下月
    calLeadDays: 3,        // 行事曆提醒事項：提前幾天開始提醒（0 = 不提醒）
    monthEndDays: 7,       // 月底前幾天，提醒本月未完成的每月固定工作（0 = 不提醒）
    prevMonthDays: 0,      // 月初幾天內，提醒上個月仍未完成的每月固定工作（0 = 不提醒）
    popup: 'daily',        // daily 每天第一次開啟時彈出；every 每次開啟頁面都彈出；off 不自動彈出
    phoneNotify: true      // 手機／電腦通知：當天有到期或必辦提醒時，通知一次（每台裝置要先允許通知）
  };

  /* ========== 日期工具（一律使用本機時間） ========== */
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function today0() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
  function diffDays(a, b) { return Math.round((a.getTime() - b.getTime()) / 86400000); }
  function addMonthsClamp(anchor, months) {
    var total = anchor.getFullYear() * 12 + anchor.getMonth() + months;
    var y = Math.floor(total / 12), m = total % 12;
    return new Date(y, m, Math.min(anchor.getDate(), daysInMonth(y, m + 1)));
  }
  var WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  function shortDate(d) { return (d.getMonth() + 1) + '/' + d.getDate() + '（' + WEEK[d.getDay()] + '）'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ========== 定期提醒：到期日計算 ========== */
  // 回傳 [from, to]（含）區間內所有到期日（ISO 字串）
  function occurrences(task, from, to) {
    var a = parseISO(task.anchor);
    if (!a) return [];
    var n = Math.max(1, parseInt(task.interval, 10) || 1);
    var out = [], d, k;
    if (task.unit === 'month') {
      for (k = 0; k < 600; k++) {
        d = addMonthsClamp(a, k * n);
        if (d > to) break;
        if (d >= from) out.push(toISO(d));
      }
    } else {
      var step = (task.unit === 'week' ? 7 : 1) * n;
      var k0 = Math.max(0, Math.ceil(diffDays(from, a) / step));
      for (k = k0; k < k0 + 2000; k++) {
        d = addDays(a, k * step);
        if (d > to) break;
        out.push(toISO(d));
      }
    }
    return out;
  }
  function cycleText(task) {
    var n = Math.max(1, parseInt(task.interval, 10) || 1);
    var u = task.unit === 'month' ? '個月' : (task.unit === 'week' ? '週' : '天');
    return '每 ' + n + ' ' + u;
  }
  var LOOKBACK_DAYS = 90;

  /* ========== Supabase ========== */
  var sb = null;
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  async function getClient() {
    if (sb) return sb;
    if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined') return null;
    try {
      if (!window.supabase) await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
      // 沿用 config.js 的共用連線（與各頁同一個登入狀態），金鑰只寫在 config.js
      if (typeof window.getClient === 'function') sb = window.getClient();
      else sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false }
      });
    } catch (e) { sb = null; }
    return sb;
  }

  /* ========== 設定與定期提醒清單（雲端 + 本機快取） ========== */
  function emptyCfg() { return { tasks: [], settings: Object.assign({}, DEFAULT_SETTINGS) }; }
  function readCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CFG_CACHE_KEY) || 'null');
      if (c && Array.isArray(c.tasks)) { c.settings = Object.assign({}, DEFAULT_SETTINGS, c.settings || {}); return c; }
    } catch (e) {}
    return emptyCfg();
  }
  function writeCache(cfg) { try { localStorage.setItem(CFG_CACHE_KEY, JSON.stringify(cfg)); } catch (e) {} }

  async function loadConfig() {
    var cfg = readCache();
    var c = await getClient();
    if (!c) return cfg;
    try {
      var res = await c.from(TABLE).select('scope_key,note')
        .eq('roc_year', 0).eq('scope_type', 'recurring_tasks');
      if (res.error) return cfg;
      // 讀到 0 筆通常是尚未登入或權限擋下，不可用空白蓋掉本機已有的清單
      if (!res.data || !res.data.length) return cfg;
      var fresh = emptyCfg();
      (res.data || []).forEach(function (row) {
        try {
          var v = JSON.parse(row.note || 'null');
          if (row.scope_key === 'items' && Array.isArray(v)) fresh.tasks = v;
          if (row.scope_key === 'settings' && v && typeof v === 'object') {
            fresh.settings = Object.assign({}, DEFAULT_SETTINGS, v);
          }
        } catch (e) {}
      });
      writeCache(fresh);
      return fresh;
    } catch (e) { return cfg; }
  }

  async function saveConfig(cfg) {
    writeCache(cfg);
    var c = await getClient();
    if (!c) return { ok: false, error: '尚未連線 Supabase' };
    var now = new Date().toISOString();
    var rows = [
      { roc_year: 0, scope_type: 'recurring_tasks', scope_key: 'items', task_key: 'items',
        task_label: '定期提醒清單', is_done: true, note: JSON.stringify(cfg.tasks || []), updated_at: now },
      { roc_year: 0, scope_type: 'recurring_tasks', scope_key: 'settings', task_key: 'settings',
        task_label: '提醒規則設定', is_done: true, note: JSON.stringify(cfg.settings || DEFAULT_SETTINGS), updated_at: now }
    ];
    var res = await c.from(TABLE).upsert(rows, { onConflict: 'roc_year,scope_type,scope_key,task_key' });
    if (res.error) return { ok: false, error: res.error.message };
    return { ok: true };
  }

  async function fetchDoneRows(ids, from, to) {
    var c = await getClient();
    if (!c) return [];
    var q = c.from(TABLE).select('scope_key,task_key,is_done').eq('scope_type', 'recurring_done').eq('is_done', true);
    if (ids && ids.length) q = q.in('task_key', ids);
    if (from) q = q.gte('scope_key', from);
    if (to) q = q.lte('scope_key', to);
    var res = await q;
    return res.error ? [] : (res.data || []);
  }

  async function markDone(task, dueISO) {
    var c = await getClient();
    if (!c) return { ok: false, error: '尚未連線 Supabase' };
    var t0 = today0();
    var floor = addDays(t0, -LOOKBACK_DAYS);
    var due = parseISO(dueISO);
    var dates = occurrences(task, floor, due).filter(function (x) { return x <= dueISO; });
    if (dates.indexOf(dueISO) < 0) dates.push(dueISO);
    var now = new Date().toISOString();
    var rows = dates.map(function (ds) {
      return { roc_year: parseISO(ds).getFullYear() - 1911, scope_type: 'recurring_done', scope_key: ds,
        task_key: task.id, task_label: task.label, is_done: true, note: '', updated_at: now };
    });
    var res = await c.from(TABLE).upsert(rows, { onConflict: 'roc_year,scope_type,scope_key,task_key' });
    if (res.error) return { ok: false, error: res.error.message };
    return { ok: true, count: dates.length };
  }

  // 每個定期提醒的「上次完成」與「下次待辦日」，供設定頁顯示
  async function getStatuses(tasks) {
    var t0 = today0();
    var floorBase = addDays(t0, -LOOKBACK_DAYS);
    var ids = tasks.map(function (t) { return t.id; });
    var rows = ids.length ? await fetchDoneRows(ids, null, null) : [];
    var out = {};
    tasks.forEach(function (t) {
      var mine = rows.filter(function (r) { return r.task_key === t.id; }).map(function (r) { return r.scope_key; });
      mine.sort();
      var anchor = parseISO(t.anchor);
      var floor = anchor && anchor > floorBase ? anchor : floorBase;
      var set = {}; mine.forEach(function (d) { set[d] = true; });
      var horizon = addDays(t0, 800);
      var next = occurrences(t, floor, horizon).filter(function (d) { return !set[d]; })[0] || null;
      out[t.id] = { lastDone: mine.length ? mine[mine.length - 1] : null, nextDue: next };
    });
    return out;
  }

  /* ========== 備忘錄（memos 資料表，與舊版備忘錄同一張表） ==========
   * 畫面上的一筆備忘（m）與資料表欄位的對應：
   *   m.kind  memo＝提醒（kind 'due'）、task＝工作清單（'task'）、idea＝靈感（'idea'）
   *   m.text＝title　m.detail＝content（備註）　m.must＝important（必辦）
   *   m.date（提醒日期）／m.deadline（工作截止日）＝due_date　m.lead＝remind_days（提前幾天提醒）
   *   m.time＝remind_time　m.plan＝plan_date（排進哪天）　m.order＝sort_order（今天安排的順序）
   *   m.done＝status 'done'　m.doneAt＝done_at　m.created＝created_at
   * remind_time、plan_date、sort_order 是新加的欄位；雲端還沒加時自動略過，其他功能照常 */
  var EXTRA_COLS = ['remind_time', 'plan_date', 'sort_order'];
  var memoNoExtra = false;          // true＝雲端 memos 還沒加新欄位（要執行 SQL）
  function nowHHMM() { var d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function normKind(k) { return k === 'task' || k === 'idea' ? k : 'memo'; }
  function dbKind(k) { return k === 'task' || k === 'idea' ? k : 'due'; }
  function day10(v) { return v ? String(v).slice(0, 10) : ''; }
  function localDay(ts) { if (!ts) return ''; var d = new Date(ts); return isNaN(d) ? day10(ts) : toISO(d); }
  function memoFromRow(r) {
    var k = r.kind === 'task' ? 'task' : r.kind === 'idea' ? 'idea' : 'memo';
    var due = day10(r.due_date);
    return {
      id: String(r.id), text: r.title || '', detail: r.content || '', kind: k,
      date: k === 'memo' ? due : '', deadline: k === 'task' ? due : '', _due: due,
      time: r.remind_time ? String(r.remind_time).slice(0, 5) : '', lead: Math.max(0, parseInt(r.remind_days, 10) || 0),
      plan: day10(r.plan_date), order: r.sort_order != null && !isNaN(Number(r.sort_order)) ? Number(r.sort_order) : 0,
      must: !!r.important, pinned: !!r.pinned, status: r.status || 'open',
      done: r.status === 'done', doneAt: localDay(r.done_at), _doneAtRaw: r.done_at || null,
      created: r.created_at || ''
    };
  }
  function rowFromMemo(m) {
    var k = normKind(m.kind);
    var due = k === 'memo' ? (m.date || null) : k === 'task' ? (m.deadline || null) : (m._due || null);
    var status = m.done ? 'done' : (m.status && m.status !== 'done' ? m.status : 'open');
    var row = {
      kind: dbKind(k), title: String(m.text || '').trim(), content: m.detail || '',
      due_date: due, remind_days: k === 'memo' ? Math.max(0, parseInt(m.lead, 10) || 0) : 0,
      important: k !== 'idea' && !!m.must, status: status,
      done_at: m.done ? (m._doneAtRaw || new Date().toISOString()) : null,
      updated_at: new Date().toISOString(),
      remind_time: k === 'memo' && m.time ? m.time : null,
      plan_date: k === 'task' && m.plan ? m.plan : null,
      sort_order: typeof m.order === 'number' ? m.order : 0
    };
    return row;
  }
  function stripExtra(row) { var o = Object.assign({}, row); EXTRA_COLS.forEach(function (k) { delete o[k]; }); return o; }
  function isExtraColError(err) {
    var t = String((err && (err.message || err.details || err.hint)) || '') + ' ' + String((err && err.code) || '');
    return /remind_time|plan_date|sort_order|PGRST204|42703/.test(t);
  }
  // 寫入 memos：新欄位不存在時自動改用舊欄位再存一次
  async function writeMemoRow(c, id, row) {
    var send = memoNoExtra ? stripExtra(row) : row;
    var q = id ? c.from(MEMO_TABLE).update(send).eq('id', id) : c.from(MEMO_TABLE).insert(send);
    var res = await q.select().single();
    if (res.error && !memoNoExtra && isExtraColError(res.error)) {
      memoNoExtra = true;
      send = stripExtra(row);
      q = id ? c.from(MEMO_TABLE).update(send).eq('id', id) : c.from(MEMO_TABLE).insert(send);
      res = await q.select().single();
    }
    return res;
  }
  function sortMemos(a, b) {
    return String(a.date || '9999').localeCompare(String(b.date || '9999')) ||
      String(a.time || '99').localeCompare(String(b.time || '99')) || String(a.created).localeCompare(String(b.created));
  }
  var memoErr = '';
  async function listMemos(opts) {
    var c = await getClient();
    if (!c) { memoErr = '尚未連線 Supabase'; return []; }
    var q = c.from(MEMO_TABLE).select('*');
    if (!(opts && opts.includeDone)) q = q.neq('status', 'done');
    var res = await q.order('created_at', { ascending: true });
    if (res.error) { memoErr = res.error.message || String(res.error); return []; }
    memoErr = '';
    var rows = res.data || [];
    if (rows.length && !('remind_time' in rows[0])) memoNoExtra = true;
    else if (rows.length) memoNoExtra = false;
    return rows.map(memoFromRow).sort(sortMemos);
  }
  function memoChanged(from) {
    try { window.dispatchEvent(new CustomEvent('lz-memo-changed', { detail: { from: from || 'remind' } })); } catch (e) {}
    // 改了備忘：導覽列的提醒數稍後一起更新（連續存好幾筆只更新一次，不會每存一筆就整個重讀）
    var P = parentRemind();
    try { if (P && P.refreshSoon) P.refreshSoon(); else if (P) P.refresh(); else refreshSoon(); } catch (e) {}
  }
  async function saveMemo(m) {
    var c = await getClient();
    if (!c) return { ok: false, error: '尚未連線 Supabase' };
    if (!String(m.text || '').trim()) return { ok: false, error: '請輸入內容' };
    var res = await writeMemoRow(c, m.id || null, rowFromMemo(m));
    if (res.error) return { ok: false, error: res.error.message };
    var back = memoFromRow(res.data || {});
    Object.assign(m, { id: back.id, created: back.created || m.created, _doneAtRaw: back._doneAtRaw, status: back.status });
    memoChanged();
    return { ok: true, memo: m, noExtra: memoNoExtra };
  }
  async function addMemo(o) {
    var text = String((o && o.text) || '').trim();
    if (!text) return { ok: false, error: '請輸入內容' };
    var kind = normKind(o && o.kind), noDate = kind !== 'memo';
    return saveMemo({ id: '', text: text, kind: kind,
      date: noDate ? '' : ((o && o.date) || toISO(today0())), time: noDate ? '' : ((o && o.time) || ''),
      lead: noDate ? 0 : Math.max(0, parseInt(o && o.lead, 10) || 0),
      deadline: (o && o.deadline) || '', plan: (o && o.plan) || '', order: (o && typeof o.order === 'number') ? o.order : Date.now() / 1e6,
      detail: (o && o.detail) || '', must: kind !== 'idea' && !!(o && o.must), done: false, doneAt: '', created: new Date().toISOString() });
  }
  async function setMemoDone(m, done) {
    m.done = !!done; m.doneAt = done ? toISO(today0()) : '';
    if (!done) { m._doneAtRaw = null; if (m.status === 'done') m.status = 'open'; }
    return saveMemo(m);
  }
  async function removeMemo(id) {
    var c = await getClient();
    if (!c) return { ok: false, error: '尚未連線 Supabase' };
    var res = await c.from(MEMO_TABLE).delete().eq('id', id);
    if (res.error) return { ok: false, error: res.error.message };
    memoChanged();
    return { ok: true };
  }
  // 提醒開始的日期：有設「提前 N 天」就從到期日前 N 天開始
  function memoStart(m) { var d = parseISO(m.date); return d ? toISO(addDays(d, -(m.lead || 0))) : ''; }
  // 到了沒：提醒開始日已到；當天才開始的，有填時間的要到了那個時間
  function memoIsDue(m) {
    var td = toISO(today0());
    if (m.kind !== 'memo' || !m.date || m.done) return false;
    var st = memoStart(m);
    if (st < td) return true;
    if (st > td) return false;
    return m.lead > 0 || !m.time || m.time <= nowHHMM();
  }

  /* ---------- 給年度課程安排行事曆用：直接讀寫 memos 原始欄位（與舊版 memo.js 相同介面） ---------- */
  var MEMO_RAW = {
    list: async function (opts) {
      var c = await getClient();
      if (!c) throw new Error('尚未連線 Supabase');
      var q = c.from(MEMO_TABLE).select('*');
      if (opts && opts.openOnly) q = q.neq('status', 'done');
      var r = await q.order('pinned', { ascending: false }).order('due_date', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false });
      if (r.error) throw r.error;
      return r.data || [];
    },
    add: async function (row, from) {
      var c = await getClient();
      var r = await c.from(MEMO_TABLE).insert(row).select().single();
      if (r.error) throw r.error;
      memoChanged(from); return r.data;
    },
    update: async function (id, patch, from) {
      var c = await getClient();
      patch = Object.assign({}, patch, { updated_at: new Date().toISOString() });
      if (patch.status) patch.done_at = patch.status === 'done' ? new Date().toISOString() : null;
      var r = await c.from(MEMO_TABLE).update(patch).eq('id', id).select().single();
      if (r.error) throw r.error;
      memoChanged(from); return r.data;
    },
    remove: async function (id, from) {
      var c = await getClient();
      var r = await c.from(MEMO_TABLE).delete().eq('id', id);
      if (r.error) throw r.error;
      memoChanged(from);
    },
    mount: function () {},
    open: function () { openMemo(); }
  };
  function readSeen() { try { return JSON.parse(localStorage.getItem(MEMO_SEEN_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function markMemosSeen(list) {
    var s = readSeen(), td = toISO(today0());
    Object.keys(s).forEach(function (k) { if (s[k] < td) delete s[k]; });
    list.forEach(function (x) { s[x.memoId] = td; });
    try { localStorage.setItem(MEMO_SEEN_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function unseenDueMemos() {
    var s = readSeen(), td = toISO(today0());
    return state.visible.filter(function (x) { return x.memoId && x.memoDue && s[x.memoId] !== td; });
  }

  /* ========== 複製文字（LINE 訊息） ========== */
  async function copyText(t) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); return { ok: true, msg: '已複製，可貼到 LINE' }; }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy'); ta.remove();
      if (ok) return { ok: true, msg: '已複製，可貼到 LINE' };
    } catch (e) {}
    window.prompt('請按 Ctrl+C 複製這段訊息：', t);
    return { ok: true, msg: '複製 LINE 訊息' };
  }

  /* ========== 略過（今天不再提醒） ========== */
  function readSnooze() { try { return JSON.parse(localStorage.getItem(SNOOZE_KEY) || '{}'); } catch (e) { return {}; } }
  function snoozeToday(key) {
    var m = readSnooze(), td = toISO(today0());
    Object.keys(m).forEach(function (k) { if (m[k] < td) delete m[k]; });
    m[key] = td;
    try { localStorage.setItem(SNOOZE_KEY, JSON.stringify(m)); } catch (e) {}
  }
  function isSnoozed(key) { var m = readSnooze(); return m[key] && m[key] >= toISO(today0()); }

  /* ========== 前往行事曆／檢核表 ========== */
  function goCalendar(iso, hash) {
    var d = parseISO(iso) || today0();
    var search = '?roc=' + (d.getFullYear() - 1911) + '&month=' + (d.getMonth() + 1);
    var cur = decodeURIComponent(location.pathname.split('/').pop() || '');
    if (cur === CAL_PAGE && location.search === search) {
      location.hash = hash || '';
      location.reload();
    } else {
      location.href = CAL_PAGE + search + (hash ? '#' + hash : '');
    }
  }
  function goChecklist(hash) {
    var target = CHK_PAGE + (hash ? ':' + hash : '');   // 注意事項.html#check:month → 開工作檢核的「每月」
    try { if (IN_FRAME) { window.top.location.href = target; return; } } catch (e) {}
    location.href = target;
  }

  /* ========== 蒐集提醒 ========== */
  var state = { items: [], visible: [], loading: false, error: '' };

  async function collect() {
    var cfg = await loadConfig();
    var S = cfg.settings;
    var c = await getClient();
    var items = [];
    var t0 = today0(), tISO = toISO(t0);

    if (!c) {
      state.error = '尚未連線資料庫，無法讀取雲端提醒';
      return { items: items, cfg: cfg };
    }
    state.error = '';
    var jobs = [];   // 各區提醒同時向雲端讀取（不再一項等一項），開頁與存檔後更新快很多

    /* --- 1 & 2. 行事曆（course_schedules） --- */
    jobs.push((async function () { try {
      var months = Math.max(0, Math.min(6, parseInt(S.instructorMonths, 10) || 0));
      var lead = Math.max(0, parseInt(S.calLeadDays, 10) || 0);
      var rangeEnd = addDays(t0, Math.max(lead, 0));
      if (months > 0) {
        var endM = new Date(t0.getFullYear(), t0.getMonth() + months, 0);
        if (endM > rangeEnd) rangeEnd = endM;
      }
      if (months > 0 || lead > 0) {
        var res = await c.from('course_schedules')
          .select('id,course_date,course_name,plan_type,instructor_name,time_slot')
          .gte('course_date', tISO).lte('course_date', toISO(rangeEnd))
          .order('course_date', { ascending: true }).order('id', { ascending: true });
        if (!res.error) {
          var rows = res.data || [];
          var flagFixed = (localStorage.getItem('hd_flag_care_fixed') === '1');   // 行事曆「待指派講師標示」的設定
          // 1. 未指派講師（依月份彙整）
          if (months > 0) {
            var byMonth = {};
            rows.forEach(function (r) {
              // 規則同行事曆的紅色「待指派講師」：提醒、停課不算；認知促進常態課預設不算
              if (!r || r.plan_type === '提醒' || r.plan_type === '停課') return;
              if (String(r.instructor_name || '').trim()) return;
              if (!flagFixed && r.plan_type === '認知促進') return;
              var ym = String(r.course_date).slice(0, 7);
              (byMonth[ym] = byMonth[ym] || []).push(r);
            });
            Object.keys(byMonth).sort().forEach(function (ym) {
              var list = byMonth[ym];
              var first = parseISO(list[0].course_date);
              var days = diffDays(first, t0);
              var mNum = parseInt(ym.slice(5, 7), 10);
              var preview = list.slice(0, 4).map(function (r) {
                var dd = parseISO(r.course_date);
                return (dd.getMonth() + 1) + '/' + dd.getDate() + ' ' + String(r.course_name || '').replace('｜', ' - ');
              }).join('、') + (list.length > 4 ? ' …等' : '');
              items.push({
                key: 'ins:' + ym, kind: 'instructor',
                level: days <= 7 ? 'urgent' : 'soon', sort: days,
                title: mNum + ' 月有 ' + list.length + ' 堂課尚未指派講師',
                detail: '最近一堂：' + shortDate(first) + (days === 0 ? '（今天）' : '（' + days + ' 天後）') + '。' + preview,
                goLabel: '前往指派講師',
                go: function () { goCalendar(list[0].course_date, 'assign'); }
              });
            });
          }
          // 2. 行事曆提醒事項
          if (lead > 0) {
            var limit = addDays(t0, lead);
            rows.forEach(function (r) {
              if (!r || r.plan_type !== '提醒') return;
              var dd = parseISO(r.course_date);
              if (!dd || dd > limit) return;
              var days2 = diffDays(dd, t0);
              items.push({
                key: 'cal:' + r.id, kind: 'calendar',
                level: days2 <= 0 ? 'urgent' : 'soon', sort: days2,
                title: String(r.course_name || '行事曆提醒'),
                detail: shortDate(dd) + (days2 === 0 ? '（今天）' : '（' + days2 + ' 天後）') + (r.time_slot ? '。' + r.time_slot : ''),
                goLabel: '開啟行事曆',
                go: function () { goCalendar(r.course_date); },
                del: async function () {
                  var dr = await c.from('course_schedules').delete().eq('id', r.id);
                  return dr.error ? { ok: false, error: dr.error.message } : { ok: true };
                }
              });
            });
          }
        }
      }
    } catch (e) {} })());

    /* --- 3. 定期提醒 --- */
    jobs.push((async function () { try {
      var active = (cfg.tasks || []).filter(function (t) { return t && t.active !== false && parseISO(t.anchor); });
      if (active.length) {
        var maxLead = 0;
        active.forEach(function (t) { maxLead = Math.max(maxLead, parseInt(t.lead, 10) || 0); });
        var doneRows = await fetchDoneRows(active.map(function (t) { return t.id; }),
          toISO(addDays(t0, -LOOKBACK_DAYS - 7)), toISO(addDays(t0, maxLead + 7)));
        active.forEach(function (t) {
          var lead2 = Math.max(0, parseInt(t.lead, 10) || 0);
          var anchor = parseISO(t.anchor);
          var floor = addDays(t0, -LOOKBACK_DAYS);
          if (anchor > floor) floor = anchor;
          var doneSet = {};
          doneRows.forEach(function (r) { if (r.task_key === t.id) doneSet[r.scope_key] = true; });
          var pending = occurrences(t, floor, addDays(t0, lead2)).filter(function (d) { return !doneSet[d]; });
          if (!pending.length) return;
          var latest = pending[pending.length - 1];
          var ld = parseISO(latest);
          var days3 = diffDays(ld, t0);
          var missed = pending.length - 1;
          var when = days3 < 0 ? '已逾期 ' + (-days3) + ' 天' : (days3 === 0 ? '今天到期' : days3 + ' 天後到期');
          var mustNow = !!t.must && days3 <= 0;   // 必辦：到期當天起（含逾期）導覽列閃爍
          items.push({
            key: 'rt:' + t.id + ':' + latest, kind: mustNow ? 'must' : 'recurring', pinned: mustNow,
            navLabel: mustNow ? mustLabel(t.label) : '',
            level: days3 <= 0 ? 'urgent' : 'soon', sort: days3,
            title: (mustNow ? '【必辦】' : '') + t.label,
            detail: shortDate(ld) + ' ' + when + '（' + cycleText(t) + '）' +
              (missed > 0 ? '，另有 ' + missed + ' 次更早的未完成' : '') + (t.note ? '。' + t.note : ''),
            goLabel: '',
            doneLabel: '已完成',
            done: async function () {
              var r = await markDone(t, latest);
              return r;
            }
          });
        });
      }
    } catch (e) {} })());

    /* --- 4. 每月固定工作檢核 --- */
    jobs.push((async function () { try {
      var monthEnd = parseInt(S.monthEndDays, 10) || 0;
      var prevDays = parseInt(S.prevMonthDays, 10) || 0;
      var y = t0.getFullYear(), m = t0.getMonth() + 1, dd0 = t0.getDate();
      // 工作事項表：有勾「跳出提醒」的每月工作已個別提醒，這裡只彙整其餘項目
      var workList = null;
      try {
        var rw = await c.from(TABLE).select('note').eq('roc_year', 0).eq('scope_type', 'work_items').eq('scope_key', 'items');
        if (!rw.error && rw.data && rw.data.length) {
          var pw = JSON.parse(rw.data[0].note || '{}');
          var arrW = Array.isArray(pw) ? pw : (pw.items || []);
          workList = arrW.filter(function (t) { return t && t.freq === 'monthly' && t.active !== false && !t.remind; })
            .map(function (t) { return { key: t.id, label: t.label }; });
        }
      } catch (e) { workList = null; }
      var dim = daysInMonth(y, m);
      var checks = [];
      if (monthEnd > 0 && (dim - dd0) < monthEnd) checks.push({ y: y, m: m, prev: false, left: dim - dd0 });
      if (prevDays > 0 && dd0 <= prevDays) {
        var py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
        checks.push({ y: py, m: pm, prev: true, left: 0 });
      }
      for (var i = 0; i < checks.length; i++) {
        var ck = checks[i], ry = ck.y - 1911;
        var r1 = await c.from(TABLE).select('task_key,is_done')
          .eq('roc_year', ry).eq('scope_type', 'monthly').eq('scope_key', 'M' + pad2(ck.m));
        if (r1.error) continue;
        var doneMap = {};
        (r1.data || []).forEach(function (r) { if (r.is_done) doneMap[r.task_key] = true; });
        var all, r2 = { data: [] };
        if (workList) all = workList.slice();
        else {
          all = MONTHLY_DEFAULTS.map(function (x) { return { key: x[0], label: x[1] }; });
          r2 = await c.from(TABLE).select('note')
            .eq('roc_year', ry).eq('scope_type', 'custom_tasks').eq('scope_key', 'items');
        }
        (r2.data || []).forEach(function (row) {
          try {
            var arr = JSON.parse(row.note || '[]');
            if (Array.isArray(arr)) arr.forEach(function (t) {
              if (t && t.group && String(t.group).indexOf('monthly_') === 0) all.push({ key: t.id, label: t.label });
            });
          } catch (e) {}
        });
        var undone = all.filter(function (x) { return !doneMap[x.key]; });
        if (!undone.length) continue;
        items.push({
          key: 'mon:' + ry + '-' + pad2(ck.m), kind: 'monthly',
          level: (ck.prev || ck.left <= 2) ? 'urgent' : 'soon', sort: ck.prev ? -1 : ck.left,
          title: ck.m + ' 月的每月工作還有 ' + undone.length + ' 項未勾選',
          detail: (ck.prev ? '上個月的項目，請補完成並勾選。' : '本月剩 ' + ck.left + ' 天。') +
            undone.slice(0, 5).map(function (x) { return x.label; }).join('、') + (undone.length > 5 ? ' …等' : ''),
          goLabel: '前往檢核表',
          go: function () { goChecklist('month'); }
        });
      }
    } catch (e) {} })());

    /* --- 0e. 課程提醒：要帶的東西、當天活動、集合（行事曆課程勾選，跟著課程日期走） --- */
    jobs.push((async function () { try {
      var rys = [t0.getFullYear() - 1911, t0.getFullYear() - 1910];
      var rr = await c.from(TABLE).select('roc_year,scope_key,note').in('roc_year', rys).eq('scope_type', 'course_remind').eq('is_done', false);
      var rrows = rr.error ? [] : (rr.data || []);
      if (rrows.length) {
        var rIds = rrows.map(function (r) { return parseInt(r.scope_key, 10); }).filter(function (x) { return !isNaN(x); });
        var rcs2 = rIds.length ? await c.from('course_schedules').select('id,course_date,course_name,plan_type,time_slot,actual_time_slot,instructor_name').in('id', rIds) : { data: [] };
        var cMap2 = {};
        (rcs2.error ? [] : (rcs2.data || [])).forEach(function (x) { cMap2[String(x.id)] = x; });
        rrows.forEach(function (r) {
          var cs = cMap2[String(r.scope_key)];
          if (!cs || cs.plan_type === '停課' || cs.plan_type === '提醒') return;
          var nt = {}; try { nt = JSON.parse(r.note || '{}') || {}; } catch (e) {}
          var rMsg = String(nt.msg || '').trim();
          if (!rMsg) return;
          var dn = parseISO(cs.course_date);
          if (!dn || cs.course_date < tISO) return;
          var rLead = parseInt(nt.lead, 10); if (isNaN(rLead) || rLead < 0) rLead = 3;
          var days6 = diffDays(dn, t0);
          if (days6 > rLead) return;
          var cName = String(cs.course_name || '').split('｜').pop();
          items.push({
            key: 'courseremind:' + cs.id, kind: 'courseremind',
            level: days6 <= 1 ? 'urgent' : 'soon', sort: days6,
            title: '課程提醒：' + shortDate(dn) + ' ' + cName + (cs.instructor_name ? '（' + cs.instructor_name + '）' : '') +
              (days6 === 0 ? '　今天' : days6 === 1 ? '　明天' : '　' + days6 + ' 天後'),
            detail: rMsg,
            goLabel: '開啟行事曆', go: function () { goCalendar(cs.course_date); },
            doneLabel: '已處理',
            done: async function () {
              var res6 = await c.from(TABLE).update({ is_done: true, updated_at: new Date().toISOString() })
                .eq('roc_year', r.roc_year).eq('scope_type', 'course_remind').eq('scope_key', String(r.scope_key)).eq('task_key', 'remind');
              return res6.error ? { ok: false, error: res6.error.message } : { ok: true };
            }
          });
        });
      }
    } catch (e) {} })());

    /* --- 7. 待辦備忘：已到期的跳出；明天的先列在「即將到來」 --- */
    jobs.push((async function () { try {
      var memos = await listMemos();
      var tmrISO = toISO(addDays(t0, 1));
      // 工作清單：截止日快到或已過；今天安排的進度
      var tasks = memos.filter(function (m) { return m.kind === 'task'; });
      tasks.forEach(function (m) {
        // 必辦的工作：有設截止日則「截止日當天起」才閃爍；未設截止日但勾「今天要做」則今天閃爍（與「提醒」統一邏輯）
        var taskMustDue = m.deadline ? (m.deadline <= tISO) : (m.plan === tISO);
        if (m.must && taskMustDue) {
          items.push({
            key: 'must:' + m.id, kind: 'must', pinned: true, memoId: m.id, memoDue: false,
            level: 'urgent', sort: -50, navLabel: mustLabel(m.text),
            title: '【必辦】' + m.text,
            detail: '工作清單' + (m.deadline ? '・截止 ' + shortDate(parseISO(m.deadline)) : '・今天要做') + (m.detail ? '。' + m.detail : ''),
            doneLabel: '已完成', done: function () { return setMemoDone(m, true); },
            del: function () { return removeMemo(m.id); },
            goLabel: '打開工作清單', go: function () { location.href = MEMO_PAGE; }
          });
          return;
        }
        if (!m.deadline || m.deadline > tmrISO) return;
        var dl = parseISO(m.deadline);
        if (!dl) return;
        var dd2 = diffDays(dl, t0);
        items.push({
          key: 'task:' + m.id, kind: 'memo', memoId: m.id, memoDue: false,
          level: dd2 <= 0 ? 'urgent' : 'soon', sort: dd2,
          title: m.text,
          detail: '工作清單・截止 ' + shortDate(dl) + (dd2 < 0 ? '（已過 ' + (-dd2) + ' 天）' : dd2 === 0 ? '（今天截止）' : '（明天截止）') + (m.detail ? '。' + m.detail : ''),
          doneLabel: '已完成', done: function () { return setMemoDone(m, true); },
          del: function () { return removeMemo(m.id); },
          goLabel: '打開工作清單', go: function () { location.href = MEMO_PAGE; }
        });
      });
      var planned = tasks.filter(function (m) { return m.plan === tISO; }).sort(function (a, b) { return a.order - b.order; });
      var leftover = tasks.filter(function (m) { return m.plan && m.plan < tISO; });
      if (planned.length) {
        items.push({
          key: 'plan:' + tISO + ':' + planned.length, kind: 'plan', level: 'soon', sort: 0,
          title: '今天安排的工作還有 ' + planned.length + ' 項',
          detail: planned.slice(0, 5).map(function (m, i) { return (i + 1) + '. ' + m.text; }).join('　') + (planned.length > 5 ? ' …' : '') +
            (leftover.length ? '。另有 ' + leftover.length + ' 項之前排的還沒做完' : ''),
          goLabel: '打開今天安排', go: function () { location.href = MEMO_PAGE; }
        });
      }
      // 今天還沒安排工作順序：不提醒（避免提醒視窗太亂）
      memos.forEach(function (m) {
        if (m.kind !== 'memo' || !m.date) return;
        var due = memoIsDue(m);
        if (!due && m.date > tmrISO) return;
        var md = parseISO(m.date);
        if (!md) return;
        var dd = diffDays(md, t0);
        if (m.must && due) {
          items.push({
            key: 'must:' + m.id, kind: 'must', pinned: true, memoId: m.id, memoDue: true,
            level: 'urgent', sort: -50 + dd, navLabel: mustLabel(m.text),
            title: '【必辦】' + m.text,
            detail: '備忘錄・' + shortDate(md) + (m.time ? ' ' + m.time : '') + (dd < 0 ? '（已過 ' + (-dd) + ' 天）' : dd === 0 ? '（今天）' : '（' + dd + ' 天後到期，提前提醒）') + (m.detail ? '。' + m.detail : ''),
            doneLabel: '已完成', done: function () { return setMemoDone(m, true); },
            del: function () { return removeMemo(m.id); }
          });
          return;
        }
        var whenTxt = dd < 0 ? '（已過 ' + (-dd) + ' 天）' : dd === 0 ? '（今天）' : dd === 1 ? '（明天）' : '（' + dd + ' 天後到期，提前提醒）';
        items.push({
          key: 'memo:' + m.id + (due ? '' : ':pre'), kind: 'memo', memoId: m.id, memoDue: due,
          level: due ? 'urgent' : 'soon', sort: dd,
          title: m.text,
          detail: '備忘錄・' + shortDate(md) + (m.time ? ' ' + m.time : '') + whenTxt + (m.detail ? '。' + m.detail : ''),
          doneLabel: '已完成',
          done: function () { return setMemoDone(m, true); },
          del: function () { return removeMemo(m.id); },
          extra: due && !m.lead ? [{ label: '明天再提醒', fn: function () { m.date = tmrISO; m.time = ''; return saveMemo(m); } }] : []
        });
      });
    } catch (e) {} })());

    await Promise.all(jobs);

    var RANK = { must: -2, courseremind: -1.3, memo: -1, plan: -0.5, instructor: 0, calendar: 1, recurring: 4, monthly: 5 };
    items.sort(function (a, b) {
      var la = a.level === 'urgent' ? 0 : 1, lb = b.level === 'urgent' ? 0 : 1;
      return la - lb || (RANK[a.kind] - RANK[b.kind]) || a.sort - b.sort;
    });
    return { items: items, cfg: cfg };
  }

  /* ========== 畫面 ========== */
  var CSS = [
    '#lz-remind-overlay{display:none;position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:1200;align-items:flex-start;justify-content:center;padding:70px 14px 20px 14px;overflow-y:auto}',
    '#lz-remind-overlay.open{display:flex}',
    '#lz-remind-overlay,#lz-remind-overlay *{box-sizing:border-box;font-family:"Microsoft JhengHei",sans-serif}',
    '#lz-remind-box{background:#fff;border-radius:10px;width:100%;max-width:640px;box-shadow:0 12px 32px rgba(0,0,0,.3);overflow:hidden}',
    '#lz-remind-box .rm-head{display:flex;justify-content:space-between;align-items:center;background:#444f82;color:#fff;padding:12px 18px}',
    '#lz-remind-box .rm-head h3{margin:0;font-size:1.08rem}',
    '#lz-remind-box .rm-close{background:rgba(255,255,255,.18);color:#fff;border:none;border-radius:5px;padding:5px 12px;cursor:pointer;font-weight:bold}',
    '#lz-remind-box .rm-body{padding:14px 18px;max-height:60vh;overflow-y:auto}',
    '#lz-remind-box .rm-group{font-size:.84rem;font-weight:bold;color:#64748b;margin:10px 0 6px 0}',
    '#lz-remind-box .rm-group:first-child{margin-top:0}',
    '#lz-remind-box .rm-item{border:1px solid #e2e8f0;border-left:5px solid #f59e0b;border-radius:6px;padding:10px 12px;margin-bottom:8px;background:#fffbeb}',
    '#lz-remind-box .rm-item.urgent{border-left-color:#dc2626;background:#fef2f2}',
    '#lz-remind-box .rm-title{font-weight:bold;color:#1e293b;font-size:.96rem}',
    '#lz-remind-box .rm-detail{font-size:.86rem;color:#475569;margin-top:3px;line-height:1.5}',
    '#lz-remind-box .rm-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}',
    '#lz-remind-box .rm-btn{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:5px;padding:4px 11px;font-size:.84rem;font-weight:bold;cursor:pointer}',
    '#lz-remind-box .rm-btn:hover{background:#f1f5f9}',
    '#lz-remind-box .rm-btn.primary{background:#5b6aa8;border-color:#5b6aa8;color:#fff}',
    '#lz-remind-box .rm-btn.primary:hover{background:#444f82}',
    '#lz-remind-box .rm-btn.danger{border-color:#fecaca;color:#b91c1c;background:#fff}',
    '#lz-remind-box .rm-btn.danger:hover{background:#fee2e2}',
    '#lz-remind-box .rm-empty{text-align:center;color:#64748b;padding:26px 8px}',
    '#lz-remind-box .rm-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;border-top:1px solid #e2e8f0;padding:10px 18px;background:#f8fafc;font-size:.84rem;color:#64748b}',
    '#lz-remind-box .rm-foot a{color:#444f82;font-weight:bold;text-decoration:none}',
    '#lz-memo-fab{position:fixed;right:18px;bottom:18px;z-index:1100;border:none;border-radius:999px;background:#0f766e;color:#fff;font-family:"Microsoft JhengHei",sans-serif;font-weight:bold;font-size:1rem;padding:12px 20px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}',
    '#lz-memo-fab:hover{background:#115e59}',
    '@media (max-width:640px){#lz-memo-fab{right:12px;bottom:14px;padding:11px 16px;font-size:.95rem}}',
    'body.lz-has-fab .msg{bottom:82px!important}body.lz-has-fab .to-top{bottom:82px!important}',
    '#lz-memo-ov{display:none;position:fixed;inset:0;background:rgba(35,48,61,.42);z-index:1250;align-items:flex-start;justify-content:center;padding:64px 12px 20px;overflow-y:auto}',
    '#lz-memo-ov.open{display:flex}',
    '#lz-memo-ov,#lz-memo-ov *{box-sizing:border-box;font-family:"Microsoft JhengHei","微軟正黑體","PingFang TC",sans-serif}',
    '#lz-memo-box{--k:#b45309;--k-bg:#fffbeb;--k-tint:#fef3c7;--k-border:#fcd34d;--k-list:#fdf6e7;background:var(--k-bg);border-radius:16px;width:100%;max-width:500px;box-shadow:0 18px 40px rgba(35,48,61,.3);overflow:hidden;border:2px solid var(--k-border);border-top:6px solid var(--k);transition:background .18s,border-color .18s}',
    '#lz-memo-box[data-kind=task]{--k:#0284c7;--k-bg:#f0f9ff;--k-tint:#e0f2fe;--k-border:#7dd3fc;--k-list:#e6f4fd}',
    '#lz-memo-box[data-kind=idea]{--k:#0f766e;--k-bg:#f0fdfa;--k-tint:#ccfbf1;--k-border:#5eead4;--k-list:#e6f7f4}',
    '#lz-memo-box .mm-head{display:flex;align-items:center;gap:8px;padding:11px 16px;background:var(--k-tint);color:var(--k);border-bottom:1px solid var(--k-border);transition:background .18s}',
    '#lz-memo-box .mm-head b{font-size:1.02rem;letter-spacing:.05em;display:inline-flex;align-items:center;gap:6px}',
    '#lz-memo-box .mm-mode-pill{font-size:.78rem;padding:2px 9px;border-radius:999px;background:var(--k);color:#fff;font-weight:bold;letter-spacing:.04em}',
    '#lz-memo-box .mm-head a{margin-left:auto;color:var(--k);font-size:.84rem;text-decoration:none;font-weight:bold}',
    '#lz-memo-box .mm-head a:hover{text-decoration:underline}',
    '#lz-memo-box .mm-x{border:1px solid var(--k-border);background:#fff;color:#475569;border-radius:999px;padding:3px 11px;font-size:.8rem;cursor:pointer;font-weight:bold}',
    '#lz-memo-box .mm-x:hover{background:#f8fafc}',
    '#lz-memo-box .mm-body{padding:12px 16px 6px;display:flex;flex-direction:column;gap:9px}',
    '#lz-memo-box .mm-seg{display:flex;background:rgba(15,23,42,.07);border-radius:999px;padding:3px;gap:3px}',
    '#lz-memo-box .mm-seg button{flex:1;border:none;background:transparent;border-radius:999px;padding:7px 6px;font-size:.9rem;font-weight:bold;color:#475569;cursor:pointer;transition:all .15s}',
    '#lz-memo-box .mm-seg button:hover:not(.on){background:rgba(255,255,255,.55);color:#1e293b}',
    '#lz-memo-box .mm-seg button.on{background:var(--k);color:#fff;box-shadow:0 2px 6px rgba(15,23,42,.18)}',
    '#lz-memo-box textarea{width:100%;min-height:84px;padding:10px 12px;border:1.5px solid var(--k-border);border-left:5px solid var(--k);border-radius:10px;font-size:16px;line-height:1.5;resize:vertical;background:#fff;color:#1e293b}',
    '#lz-memo-box textarea:focus{outline:none;border-color:var(--k);box-shadow:0 0 0 3px var(--k-tint)}',
    '#lz-memo-box .mm-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.88rem;color:#334155}',
    '#lz-memo-box .mm-lbl{font-weight:bold;color:var(--k);margin-right:2px}',
    '#lz-memo-box .mm-hint{font-size:.78rem;color:#64748b}',
    '#lz-memo-box .mm-chk{display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-weight:bold;color:#1e293b;margin-right:8px}',
    '#lz-memo-box .mm-must{color:#be123c}',
    '#lz-memo-box .mm-chip{border:1px solid var(--k-border);background:#fff;border-radius:999px;padding:5px 12px;font-size:.86rem;font-weight:bold;cursor:pointer;color:#334155;transition:all .12s}',
    '#lz-memo-box .mm-chip:hover:not(.on){background:var(--k-tint)}',
    '#lz-memo-box .mm-chip.on{background:var(--k);border-color:var(--k);color:#fff}',
    '#lz-memo-box input[type=date],#lz-memo-box input[type=time]{padding:5px 8px;border:1px solid var(--k-border);border-radius:8px;font-size:16px;background:#fff;color:#1e293b}',
    '#lz-memo-box .mm-foot{display:flex;gap:8px;padding:8px 16px 14px;align-items:center}',
    '#lz-memo-box .mm-msg{margin-right:auto;font-size:.84rem;color:#0f766e;font-weight:bold}',
    '#lz-memo-box .mm-msg.err{color:#be123c}',
    '#lz-memo-box .mm-btn{border:none;border-radius:999px;padding:8px 22px;font-weight:bold;cursor:pointer;font-size:.92rem;box-shadow:0 2px 6px rgba(15,23,42,.15)}',
    '#lz-memo-box .mm-btn.primary{background:var(--k);color:#fff}',
    '#lz-memo-box .mm-btn:disabled{opacity:.6}',
    '#lz-memo-box .mm-list-wrap{background:var(--k-list);border-top:1px solid var(--k-border);padding:10px 12px 12px;transition:background .18s}',
    '#lz-memo-box .mm-list-head{display:flex;justify-content:space-between;align-items:center;font-size:.8rem;font-weight:bold;color:#4a5866;padding:0 4px 6px;letter-spacing:.04em}',
    '#lz-memo-box .mm-list-head a{color:#3b5f80;text-decoration:none;font-weight:normal}',
    '#lz-memo-box #mm-list{display:flex;flex-direction:column;gap:5px;max-height:38vh;overflow-y:auto}',
    '#lz-memo-box .mm-item{display:flex;align-items:flex-start;gap:8px;background:#f2f5f7;border-radius:9px;padding:7px 10px;cursor:pointer;transition:opacity .3s,background .3s}',
    '#lz-memo-box .mm-item input{width:17px;height:17px;margin-top:2px;accent-color:#3b5f80;flex:none;cursor:pointer}',
    '#lz-memo-box .mm-item.new{background:#fbf6d9;box-shadow:inset 3px 0 0 #c9a227}',
    '#lz-memo-box .mm-item.gone{opacity:.25}',
    '#lz-memo-box .mm-tag{flex:none;font-size:.7rem;font-weight:bold;padding:1px 7px;border-radius:999px;margin-top:2px;background:#f0e5d4;color:#7a5a33}',
    '#lz-memo-box .k-task .mm-tag{background:#e0f2fe;color:#0369a1}',
    '#lz-memo-box .k-idea .mm-tag{background:#ccfbf1;color:#0f766e}',
    '#lz-memo-box .mm-txt{flex:1;min-width:0;font-size:.9rem;color:#23303d;word-break:break-word;white-space:pre-wrap}',
    '#lz-memo-box .mm-txt small{display:block;font-size:.74rem;color:#7c8a98;margin-top:1px}',
    '#lz-memo-box .mm-musttag{font-size:.7rem;background:#a14450;color:#fff;border-radius:999px;padding:0 6px;margin-right:4px}',
    '#lz-memo-box .mm-empty{font-size:.84rem;color:#7c8a98;padding:6px 4px}',
    '#lz-memo-box .mm-seg .mm-n{font-weight:normal;font-size:.76rem;margin-left:4px;opacity:.75}',
    '#lz-memo-box .mm-saved{display:block;font-size:.74rem;color:#3f7a5f;font-weight:bold;margin-top:1px}',
    '#lz-memo-box .mm-msg.ok{color:#3f7a5f}',
    '@media (max-width:600px){#lz-memo-ov{padding:10px 8px}#lz-memo-box .mm-key{display:none}}',
    /* 導覽列閃爍的「必辦」按鈕 */
    '@keyframes lzPinBlink{0%,100%{background:#b91c1c;box-shadow:0 0 0 0 rgba(185,28,28,.55)}50%{background:#f97316;box-shadow:0 0 0 6px rgba(249,115,22,0)}}',
    '#lz-nav #lz-pin-alert{background:#b91c1c!important;border-color:#b91c1c!important;color:#fff!important;font-weight:700;animation:lzPinBlink 1.1s ease-in-out infinite!important}',
    '#lz-nav #lz-pin-alert:hover{animation-play-state:paused;background:#991b1b;color:#fff}',
    '#lz-nav #lz-remind-btn{animation:none!important}',
    '#lz-remind-box .rm-item.pinned{border-left-color:#b91c1c;background:#fee2e2;border-color:#fca5a5}',
    '#lz-remind-box .rm-item.pinned .rm-title{color:#991b1b;font-size:1.02rem}',
    '@media print{#lz-remind-overlay,#lz-memo-fab,#lz-memo-ov,#lz-pin-alert{display:none!important}}'
  ].join('\n');

  var ui = {};
  function buildUi() {
    if (ui.built) return;
    ui.built = true;
    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    var ov = document.createElement('div');
    ov.id = 'lz-remind-overlay';
    ov.innerHTML = '<div id="lz-remind-box" role="dialog" aria-label="提醒事項">' +
      '<div class="rm-head"><h3 id="rm-title">提醒事項</h3><button type="button" class="rm-close">關閉</button></div>' +
      '<div class="rm-body" id="rm-body"></div>' +
      '<div class="rm-foot"><span id="rm-note"></span><a href="' + CHK_PAGE + ':items">工作事項表與提醒設定</a></div>' +
      '</div>';
    document.body.appendChild(ov);
    ui.overlay = ov;
    ov.querySelector('.rm-close').addEventListener('click', closePanel);
    ov.addEventListener('click', function (e) { if (e.target === ov) closePanel(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });

    // 按鈕由 nav.js 建立（點擊事件也在 nav.js）；這裡只負責更新數字
    ui.btn = document.getElementById('lz-remind-btn');
    if (ui.btn) ui.badge = ui.btn.querySelector('.lz-badge');
  }

  function updateBadge() {
    // 導覽列「＋ 備忘」上的數字：今天要做（含已過期）的備忘
    var mb = document.getElementById('lz-memo-btn');
    var mbb = mb && mb.querySelector('.lz-badge');
    if (mbb) {
      var mn = state.items.filter(function (x) { return (x.kind === 'memo' || x.kind === 'must') && x.memoId && x.memoDue; }).length;
      var pl = state.items.filter(function (x) { return x.kind === 'plan' && /^今天安排/.test(x.title); })[0];
      if (pl) { var pm = /還有 (\d+) 項/.exec(pl.title); if (pm) mn += parseInt(pm[1], 10); }
      mbb.textContent = mn;
      mbb.style.display = mn > 0 ? 'inline-block' : 'none';
    }
    updatePinAlert();
    if (!ui.btn || !ui.badge) return;
    var n = state.visible.length;
    var urgent = state.visible.some(function (x) { return x.level === 'urgent'; });
    ui.badge.textContent = n;
    ui.badge.style.display = n > 0 ? 'inline-block' : 'none';
    ui.btn.classList.toggle('has-urgent', urgent);
  }

  // 導覽列閃爍按鈕：有必辦提醒時出現在「提醒」左邊，按了就打開提醒
  function updatePinAlert() {
    var pins = state.visible.filter(function (x) { return x.pinned; });
    var btn = document.getElementById('lz-pin-alert');
    if (!pins.length) { if (btn) btn.remove(); return; }
    var anchor = document.getElementById('lz-memo-btn') || document.getElementById('lz-remind-btn');
    if (!anchor || !anchor.parentNode) return;
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'lz-pin-alert'; btn.className = 'lz-btn';
      btn.addEventListener('click', function (ev) { ev.stopPropagation(); openPanel(); });
    }
    if (btn.nextSibling !== anchor) anchor.parentNode.insertBefore(btn, anchor);
    btn.textContent = pins.length === 1 ? (pins[0].navLabel || pins[0].title) : pins.length + ' 項必辦提醒';
    btn.title = pins.map(function (x) { return x.title; }).join('\n') + '\n（按一下開啟提醒，確認後就不再閃爍）';
  }

  function renderPanel() {
    var body = document.getElementById('rm-body');
    if (!body) return;
    var vis = state.visible;
    document.getElementById('rm-title').textContent = '提醒事項（' + vis.length + '）';
    document.getElementById('rm-note').textContent = state.error || '';
    if (!vis.length) {
      body.innerHTML = '<div class="rm-empty">目前沒有需要處理的提醒</div>';
      return;
    }
    var urgent = vis.filter(function (x) { return x.level === 'urgent'; });
    var soon = vis.filter(function (x) { return x.level !== 'urgent'; });
    body.innerHTML = '';
    function addGroup(label, list) {
      if (!list.length) return;
      var g = document.createElement('div');
      g.className = 'rm-group'; g.textContent = label;
      body.appendChild(g);
      list.forEach(function (it) {
        var el = document.createElement('div');
        el.className = 'rm-item' + (it.level === 'urgent' ? ' urgent' : '') + (it.pinned ? ' pinned' : '');
        el.innerHTML = '<div class="rm-title">' + esc(it.title) + '</div>' +
          '<div class="rm-detail">' + esc(it.detail) + '</div><div class="rm-acts"></div>';
        var acts = el.querySelector('.rm-acts');
        if (it.go) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'rm-btn primary'; b.textContent = it.goLabel || '前往處理';
          b.addEventListener('click', it.go);
          acts.appendChild(b);
        }
        if (it.done) {
          var d = document.createElement('button');
          d.type = 'button'; d.className = 'rm-btn primary'; d.textContent = it.doneLabel || '已完成';
          d.addEventListener('click', async function () {
            d.disabled = true; d.textContent = '儲存中…';
            var r = await it.done();
            if (!r || !r.ok) { d.disabled = false; d.textContent = it.doneLabel || '已完成'; alert('儲存失敗：' + (r && r.error ? r.error : '未知錯誤')); return; }
            await refresh(true);
          });
          acts.appendChild(d);
        }
        if (it.del) {
          var delBtn = document.createElement('button');
          delBtn.type = 'button'; delBtn.className = 'rm-btn danger'; delBtn.textContent = '刪除';
          delBtn.title = '直接刪除此提醒（不列入已完成紀錄）';
          delBtn.addEventListener('click', async function () {
            if (!confirm('確定要刪除「' + it.title + '」嗎？')) return;
            delBtn.disabled = true; delBtn.textContent = '刪除中…';
            var r = await it.del();
            if (!r || !r.ok) { delBtn.disabled = false; delBtn.textContent = '刪除'; alert('刪除失敗：' + (r && r.error ? r.error : '未知錯誤')); return; }
            await refresh(true);
          });
          acts.appendChild(delBtn);
        }
        (it.extra || []).forEach(function (ex) {
          var e2 = document.createElement('button');
          e2.type = 'button'; e2.className = 'rm-btn'; e2.textContent = ex.label;
          e2.addEventListener('click', async function () {
            e2.disabled = true;
            var r = await ex.fn();
            if (r && r.ok === false) { e2.disabled = false; alert('儲存失敗：' + (r.error || '')); return; }
            if (ex.noRefresh) { e2.disabled = false; e2.textContent = (r && r.msg) || ex.label; setTimeout(function () { e2.textContent = ex.label; }, 2500); return; }
            await refresh(true);
          });
          acts.appendChild(e2);
        });
        if (it.pinned) { body.appendChild(el); return; }   // 常駐提醒：不能略過
        var s = document.createElement('button');
        s.type = 'button'; s.className = 'rm-btn'; s.textContent = '今天不再提醒';
        s.addEventListener('click', function () {
          snoozeToday(it.key);
          applyVisible();
          updateBadge();
          renderPanel();
        });
        acts.appendChild(s);
        body.appendChild(el);
      });
    }
    addGroup('需要立即處理（已逾期、今天或 7 天內）', urgent);
    addGroup('即將到來', soon);
  }

  function applyVisible() {
    state.visible = state.items.filter(function (x) { return x.pinned || !isSnoozed(x.key); });
  }

  function openPanel() { buildUi(); renderPanel(); ui.overlay.classList.add('open'); }
  function closePanel() { if (ui.overlay) ui.overlay.classList.remove('open'); }
  function panelIsOpen() { return !!(ui.overlay && ui.overlay.classList.contains('open')); }

  /* ---------- 「＋ 備忘」快速記錄 ---------- */
  var memoUi = null;
  var MEMO_KIND_KEY = 'hd_memo_last_kind';
  var KIND_TEXT = { memo: '備忘', task: '工作', idea: '靈感' };
  function nextMonday() { var t = today0(); var add = ((8 - t.getDay()) % 7) || 7; return addDays(t, add); }
  // 建立時間（ISO）轉本機日期
  function createdDay(m) { var d = m.created ? new Date(m.created) : null; return d && !isNaN(d) ? toISO(d) : ''; }
  function memoSubText(m) {
    var td = toISO(today0());
    if (m.kind === 'memo' && m.date) {
      var dd = diffDays(parseISO(m.date), today0());
      return shortDate(parseISO(m.date)) + (m.time ? ' ' + m.time : '') + (dd < 0 ? '・已過 ' + (-dd) + ' 天' : dd === 0 ? '・今天' : dd === 1 ? '・明天' : '');
    }
    if (m.kind === 'task') {
      var bits = [];
      if (m.plan === td) bits.push('排在今天');
      if (m.deadline) bits.push('截止 ' + shortDate(parseISO(m.deadline)));
      return bits.join('・') || '工作清單';
    }
    var cd = createdDay(m);
    return cd ? shortDate(parseISO(cd)) + ' 記下' : '';
  }
  function buildMemoUi() {
    if (memoUi) return memoUi;
    buildUi();
    var ov = document.createElement('div');
    ov.id = 'lz-memo-ov';
    ov.innerHTML = '<div id="lz-memo-box" role="dialog" aria-label="新增備忘錄">' +
      '<div class="mm-head"><b>＋ 備忘錄 <span class="mm-mode-pill" id="mm-mode-pill">⏰ 提醒</span></b><a href="' + MEMO_PAGE + '">打開備忘錄頁</a><button type="button" class="mm-x" id="mm-x" title="關閉">關閉</button></div>' +
      '<div class="mm-body">' +
      '<div class="mm-seg" id="mm-seg"><button type="button" data-k="memo">⏰ 提醒</button><button type="button" data-k="task">📋 工作清單</button><button type="button" data-k="idea">💡 靈感</button></div>' +
      '<textarea id="mm-text" placeholder=""></textarea>' +
      '<div class="mm-row mm-k-task"><label class="mm-chk"><input type="checkbox" id="mm-today"> 今天要做</label><span class="mm-lbl">截止日</span><input type="date" id="mm-deadline"><span class="mm-hint">選填</span></div>' +
      '<div class="mm-row mm-k-memo"><span class="mm-lbl">哪天</span>' +
      '<button type="button" class="mm-chip" data-d="0">今天</button><button type="button" class="mm-chip" data-d="1">明天</button>' +
      '<button type="button" class="mm-chip" data-d="2">後天</button><button type="button" class="mm-chip" data-d="mon">下週一</button>' +
      '<input type="date" id="mm-date"></div>' +
      '<div class="mm-row mm-k-memo"><span class="mm-lbl">幾點</span><input type="time" id="mm-time"><span class="mm-hint">不填＝當天一開系統就提醒</span></div>' +
      '<div class="mm-row mm-k-idea"><span class="mm-hint">只記下來，不會跳提醒；之後可在備忘錄頁「轉成工作」。</span></div>' +
      '<div class="mm-row mm-k-must"><label class="mm-chk mm-must"><input type="checkbox" id="mm-must"> 必辦</label><span class="mm-hint" id="mm-must-hint">當天導覽列閃爍，按「已完成」才消失</span></div>' +
      '</div>' +
      '<div class="mm-foot"><span class="mm-msg" id="mm-msg"></span><span class="mm-hint mm-key">Ctrl＋Enter 儲存</span><button type="button" class="mm-btn primary" id="mm-save">儲存</button></div>' +
      '<div class="mm-list-wrap"><div class="mm-list-head"><span id="mm-list-title"></span><a href="' + MEMO_PAGE + '" id="mm-list-count">全部看 →</a></div><div id="mm-list"><div class="mm-empty">讀取中…</div></div></div>' +
      '</div>';
    document.body.appendChild(ov);
    var dateEl = ov.querySelector('#mm-date');
    var kind = 'memo';
    function markChips() {
      ov.querySelectorAll('.mm-chip').forEach(function (b) {
        var v = b.getAttribute('data-d');
        var ds = v === 'mon' ? toISO(nextMonday()) : toISO(addDays(today0(), parseInt(v, 10)));
        b.classList.toggle('on', ds === dateEl.value);
      });
    }
    ov.querySelectorAll('.mm-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-d');
        dateEl.value = v === 'mon' ? toISO(nextMonday()) : toISO(addDays(today0(), parseInt(v, 10)));
        markChips();
      });
    });
    dateEl.addEventListener('change', markChips);
    var PH = { memo: '例如：通知家屬下週戶外活動要帶水壺', task: '例如：整理本月出席簽到表、核銷前準備', idea: '突然想到的點子，先記下來…' };
    function setKind(k) {
      kind = (k === 'task' || k === 'idea') ? k : 'memo';
      try { localStorage.setItem(MEMO_KIND_KEY, kind); } catch (e) {}
      ov.querySelectorAll('#mm-seg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') === kind); });
      ov.querySelectorAll('.mm-k-task').forEach(function (r) { r.style.display = kind === 'task' ? 'flex' : 'none'; });
      ov.querySelectorAll('.mm-k-memo').forEach(function (r) { r.style.display = kind === 'memo' ? 'flex' : 'none'; });
      ov.querySelectorAll('.mm-k-idea').forEach(function (r) { r.style.display = kind === 'idea' ? 'flex' : 'none'; });
      ov.querySelectorAll('.mm-k-must').forEach(function (r) { r.style.display = kind === 'idea' ? 'none' : 'flex'; });
      ov.querySelector('#mm-text').placeholder = PH[kind];
      ov.querySelector('#lz-memo-box').setAttribute('data-kind', kind);
      var pill = ov.querySelector('#mm-mode-pill');
      if (pill) pill.textContent = KIND_ICON[kind];
      var mh = ov.querySelector('#mm-must-hint');
      if (mh) mh.textContent = MUST_HINT[kind] || '';
      if (cache) drawList();
    }
    ov.querySelectorAll('#mm-seg button').forEach(function (b) {
      b.addEventListener('click', function () { setKind(b.getAttribute('data-k')); ov.querySelector('#mm-text').focus(); });
    });

    // 下方清單：只列目前分頁（到期提醒／工作清單／靈感）的未完成項目；剛存好的那筆排最上面並標「已存到雲端」
    var cache = null, savedId = '';
    var KIND_ICON = { memo: '⏰ 提醒', task: '📋 工作清單', idea: '💡 靈感' };
    var KIND_NAME = { memo: '提醒', task: '工作清單', idea: '靈感' };
    var MUST_HINT = {
      memo: '指定日期當天（若有設時間則到點時）導覽列閃爍，按「已完成」才消失',
      task: '截止日當天起（未設截止日則勾「今天要做」當天）導覽列閃爍，按「已完成」才消失',
      idea: ''
    };
    var EMPTY = { memo: '沒有未完成的提醒', task: '工作清單是空的', idea: '還沒有靈感' };
    function sortKind(list) {
      var td = toISO(today0());
      if (kind === 'memo') return list.sort(sortMemos);
      if (kind === 'task') return list.sort(function (a, b) {
        return ((b.plan === td) - (a.plan === td)) || String(a.deadline || '9999').localeCompare(String(b.deadline || '9999')) ||
          String(b.created).localeCompare(String(a.created));
      });
      return list.sort(function (a, b) { return String(b.created).localeCompare(String(a.created)); });
    }
    function drawList() {
      var box = ov.querySelector('#mm-list');
      var all = cache || [];
      var cnt = { memo: 0, task: 0, idea: 0 };
      all.forEach(function (m) { cnt[m.kind] = (cnt[m.kind] || 0) + 1; });
      ov.querySelectorAll('#mm-seg button').forEach(function (b) {
        var k = b.getAttribute('data-k');
        b.innerHTML = KIND_ICON[k] + '<span class="mm-n">' + cnt[k] + '</span>';
      });
      var mine = sortKind(all.filter(function (m) { return m.kind === kind; }));
      var i = mine.findIndex(function (m) { return m.id === savedId; });
      if (i > 0) mine.unshift(mine.splice(i, 1)[0]);
      ov.querySelector('#mm-list-title').textContent = KIND_NAME[kind] + '（' + mine.length + '）';
      if (!mine.length) { box.innerHTML = '<div class="mm-empty">' + EMPTY[kind] + '</div>'; return; }
      box.innerHTML = '';
      mine.forEach(function (m) {
        var row = document.createElement('label');
        row.className = 'mm-item k-' + m.kind + (m.id === savedId ? ' new' : '');
        row.innerHTML = '<input type="checkbox" title="完成">' +
          '<span class="mm-txt">' + (m.must ? '<b class="mm-musttag">必辦</b>' : '') + esc(m.text) + '<small>' + esc(memoSubText(m)) + '</small>' +
          (m.id === savedId ? '<span class="mm-saved">✓ 已存到雲端</span>' : '') + '</span>';
        row.querySelector('input').addEventListener('change', async function (ev) {
          ev.target.disabled = true;
          var r = await setMemoDone(m, true);
          if (!r.ok) { ev.target.disabled = false; ev.target.checked = false; alert('儲存失敗：' + r.error); return; }
          row.classList.add('gone');
          setTimeout(function () { renderList(); refresh(false); }, 350);
        });
        box.appendChild(row);
      });
    }
    var listSeq = 0;
    async function renderList() {
      var my = ++listSeq;
      var all = await listMemos();   // 每次都重新從雲端讀
      if (my !== listSeq) return all;
      cache = all;
      drawList();
      return all;
    }

    function close() { ov.classList.remove('open'); }
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('#mm-x').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('open')) close(); });
    ov.querySelector('#mm-text').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ov.querySelector('#mm-save').click(); }
    });
    ov.querySelector('#mm-save').addEventListener('click', async function () {
      var btn = this, msg = ov.querySelector('#mm-msg');
      var text = ov.querySelector('#mm-text').value.trim();
      if (!text) { msg.className = 'mm-msg err'; msg.textContent = '請先輸入內容'; ov.querySelector('#mm-text').focus(); return; }
      btn.disabled = true; msg.className = 'mm-msg'; msg.textContent = '儲存中…';
      var must = kind !== 'idea' && ov.querySelector('#mm-must').checked;
      var r = kind === 'task'
        ? await addMemo({ text: text, kind: 'task', deadline: ov.querySelector('#mm-deadline').value, must: must,
            plan: ov.querySelector('#mm-today').checked ? toISO(today0()) : '', order: Date.now() / 1e6 })
        : kind === 'idea'
          ? await addMemo({ text: text, kind: 'idea' })
          : await addMemo({ text: text, kind: 'memo', date: dateEl.value || toISO(today0()), time: ov.querySelector('#mm-time').value, must: must });
      if (!r.ok) { btn.disabled = false; msg.className = 'mm-msg err'; msg.textContent = '儲存失敗：' + r.error; return; }
      // 存完重新從雲端讀一次，讀得到這筆才算儲存成功
      msg.textContent = '確認中…';
      savedId = r.memo.id;
      var back = await renderList();
      btn.disabled = false;
      if (!back.some(function (m) { return m.id === savedId; })) {
        msg.className = 'mm-msg err'; msg.textContent = '雲端讀不到剛存的這筆，請重新整理後確認';
        return;
      }
      msg.className = 'mm-msg ok';
      msg.textContent = '✓ 已儲存' + (kind === 'task' ? (r.memo.plan ? '，排在今天' : '到工作清單')
        : kind === 'idea' ? '到靈感' : '，' + shortDate(parseISO(r.memo.date)) + (r.memo.time ? ' ' + r.memo.time : '') + ' 會提醒');
      ov.querySelector('#mm-text').value = '';
      ov.querySelector('#mm-must').checked = false;
      ov.querySelector('#mm-today').checked = false;
      ov.querySelector('#mm-text').focus();
      refresh(false);
    });
    memoUi = { ov: ov, markChips: markChips, setKind: setKind, renderList: renderList, clearNew: function () { savedId = ''; } };
    return memoUi;
  }
  function openMemo(preset) {
    var u = buildMemoUi();
    var last = 'memo';
    try { last = localStorage.getItem(MEMO_KIND_KEY) || 'memo'; } catch (e) {}
    u.ov.querySelector('#mm-text').value = (preset && preset.text) || '';
    u.ov.querySelector('#mm-date').value = (preset && preset.date) || toISO(addDays(today0(), 1));
    u.ov.querySelector('#mm-time').value = (preset && preset.time) || '';
    u.ov.querySelector('#mm-msg').textContent = '';
    u.ov.querySelector('#mm-today').checked = false;
    u.ov.querySelector('#mm-must').checked = !!(preset && preset.must);
    u.ov.querySelector('#mm-deadline').value = '';
    u.setKind((preset && preset.kind) || last);
    u.markChips();
    u.clearNew();
    u.ov.querySelector('#mm-list').innerHTML = '<div class="mm-empty">讀取中…</div>';
    u.renderList();
    u.ov.classList.add('open');
    setTimeout(function () { u.ov.querySelector('#mm-text').focus(); }, 50);
  }

  /* ---------- 手機通知（用網站本身的 sw.js，與手機 App 同一個背景程式） ----------
   * 1. 通知列快速記錄：常駐一則「記靈感／記待辦」，按了直接開 備忘錄.html?quick=idea／task（每台裝置各自開啟）
   * 2. 今日提醒通知：當天有到期或必辦的備忘時，通知一次（提醒規則設定的 phoneNotify，預設開） */
  var QN_KEY = 'hd_memo_quick_notify', QN_TAG = 'memo-quick', AL_KEY = 'hd_memo_notified';
  function qnSupported() { return ('serviceWorker' in navigator) && ('Notification' in window) && window.isSecureContext; }
  function qnEnabled() { try { return localStorage.getItem(QN_KEY) === '1'; } catch (e) { return false; } }
  async function swReg() {
    var reg = await navigator.serviceWorker.getRegistration();
    if (!reg) reg = await navigator.serviceWorker.register('sw.js');
    var wait = new Promise(function (res) { setTimeout(function () { res(null); }, 8000); });
    return (await Promise.race([navigator.serviceWorker.ready, wait])) || reg;
  }
  async function showQuickNotif() {
    var reg = await swReg();
    await reg.showNotification('全人據點・快速記錄', {
      body: '按「記靈感」或「記待辦」直接輸入', tag: QN_TAG, renotify: false, silent: true, requireInteraction: true,
      icon: 'icon-192.png', badge: 'icon-192.png', data: { url: '備忘錄.html?quick=idea' },
      actions: [{ action: 'idea', title: '記靈感' }, { action: 'task', title: '記待辦' }]
    });
  }
  async function enableQuickNotif() {
    if (!qnSupported()) return { ok: false, error: '這個瀏覽器不支援通知（iPhone 要先「加入主畫面」，從主畫面圖示打開才能用）' };
    var p = await Notification.requestPermission();
    if (p !== 'granted') return { ok: false, error: '沒有允許通知。請到手機的瀏覽器設定，把本網站的「通知」改成允許' };
    try { localStorage.setItem(QN_KEY, '1'); } catch (e) {}
    try { await showQuickNotif(); } catch (e) { return { ok: false, error: '通知送不出去（請確認 sw.js 已上傳到網站）：' + e.message }; }
    return { ok: true };
  }
  async function disableQuickNotif() {
    try { localStorage.setItem(QN_KEY, '0'); } catch (e) {}
    try {
      var reg = await navigator.serviceWorker.getRegistration();
      if (reg) (await reg.getNotifications({ tag: QN_TAG })).forEach(function (n) { n.close(); });
    } catch (e) {}
    return { ok: true };
  }
  async function ensureQuickNotif() {
    if (!qnEnabled() || !qnSupported() || Notification.permission !== 'granted') return;
    try {
      var reg = await navigator.serviceWorker.getRegistration();
      if (reg && (await reg.getNotifications({ tag: QN_TAG })).length) return;
      await showQuickNotif();
    } catch (e) {}
  }
  function quickNotifStatus() {
    return { supported: qnSupported(), enabled: qnEnabled(), permission: ('Notification' in window) ? Notification.permission : 'unsupported' };
  }
  // 今日提醒通知：備忘到期、必辦（每天、或內容有變時通知一次）
  async function notifyToday() {
    try {
      if (!lastCfg || !lastCfg.settings || lastCfg.settings.phoneNotify === false) return;
      if (!('Notification' in window) || Notification.permission !== 'granted' || !qnSupported()) return;
      var list = state.visible.filter(function (x) { return x.pinned || (x.memoId && x.memoDue) || x.kind === 'recurring' && x.level === 'urgent'; });
      if (!list.length) return;
      var sig = toISO(today0()) + '|' + list.map(function (x) { return x.key; }).join(',');
      try { if (localStorage.getItem(AL_KEY) === sig) return; } catch (e) {}
      var lines = list.slice(0, 4).map(function (x) { return x.title; });
      if (list.length > 4) lines.push('…還有 ' + (list.length - 4) + ' 件');
      var reg = await swReg();
      await reg.showNotification('今天有 ' + list.length + ' 件提醒', {
        tag: 'memo-alerts', body: lines.join('\n'), icon: 'icon-192.png', badge: 'icon-192.png', renotify: true,
        data: { url: MEMO_PAGE }
      });
      try { localStorage.setItem(AL_KEY, sig); } catch (e) {}
    } catch (e) {}
  }
  function addFab() {
    // 右下角常駐「記錄靈感」浮動按鈕（仿 TRIZ 資料庫）：按了直接開備忘視窗、預設切到「靈感」分頁
    // 備忘錄頁本身已有輸入框，不再顯示；頁面可用 <body data-lz-memo-fab="off"> 關閉
    if (document.getElementById('lz-memo-fab') || document.body.getAttribute('data-lz-memo-fab') === 'off') return;
    if (/備忘錄\.html$/.test(decodeURIComponent(location.pathname))) return;
    buildUi();
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'lz-memo-fab'; b.textContent = '💡 記錄靈感';
    b.title = '隨時快速記下靈感（也可在視窗上方切換成提醒或工作清單），即時存到雲端';
    b.addEventListener('click', function () { openMemo({ kind: 'idea' }); });
    document.body.appendChild(b);
    document.body.classList.add('lz-has-fab');   // 頁面右下角的存檔提示、回到頂端按鈕往上移，不被擋住
  }

  var lastCfg = null;
  var refreshAgain = false, refreshTimer = null;
  async function refresh(keepOpen) {
    if (state.loading) { refreshAgain = true; return state.visible.length; }   // 讀取中又有變動：讀完再更新一次
    state.loading = true;
    try {
      var r = await collect();
      state.items = r.items; lastCfg = r.cfg;
      applyVisible();
      buildUi();
      updateBadge();
      if (keepOpen) renderPanel();
    } finally {
      state.loading = false;
      if (refreshAgain) { refreshAgain = false; refreshSoon(); }
    }
    return state.visible.length;
  }
  // 稍後更新（1 秒內的多次變動合併成一次）
  function refreshSoon() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () { refresh(panelIsOpen()); }, 1000);
  }
  // 頁面自己的資料先讀完，再讀提醒（不跟頁面搶網路）；手機「分享」或快速記錄打開時更晚一點、也不自動跳出提醒視窗
  function isQuickOpen() { return !!window.LZ_QUICK; }
  function afterPageLoad(ms) {
    return new Promise(function (res) {
      function go() { setTimeout(res, ms); }
      if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
    });
  }

  function popupMode() { return (lastCfg && lastCfg.settings && lastCfg.settings.popup) || 'daily'; }
  // 等登入完成再讀資料（還沒登入時資料表權限會擋下、讀到 0 筆）
  async function waitLogin() {
    var c = await getClient();
    if (!c || !c.auth) return;
    try {
      var ss = await c.auth.getSession();
      if (ss && ss.data && ss.data.session) return;
      await new Promise(function (res) {
        var sub = c.auth.onAuthStateChange(function (ev, sess) {
          if (sess) { try { sub.data.subscription.unsubscribe(); } catch (e) {} res(); }
        });
      });
    } catch (e) {}
  }
  async function start() {
    await waitLogin();
    var quick = isQuickOpen();
    await afterPageLoad(quick ? 4000 : 800);
    await refresh(false);
    notifyToday();
    // 每 5 分鐘檢查一次：新加的備忘（例如用手機記的）或設定時間到了，就跳出
    setInterval(async function () {
      if (document.hidden) return;
      await refresh(panelIsOpen());
      notifyToday();
      var un = unseenDueMemos();
      if (un.length && popupMode() !== 'off') { markMemosSeen(un); openPanel(); }
    }, 5 * 60 * 1000);
    var mode = popupMode();
    if (quick) return;   // 快速記錄（手機分享、通知列）打開：不自動跳出提醒視窗，導覽列「提醒」數字照常顯示
    if (state.visible.length === 0 || mode === 'off') return;
    var td = toISO(today0());
    var last = null;
    try { last = localStorage.getItem(POPUP_KEY); } catch (e) {}
    var un = unseenDueMemos();
    var pinned = state.visible.some(function (x) { return x.pinned; });   // 有必辦：每次開頁面都跳出
    if (mode === 'every' || last !== td || un.length || pinned) {
      try { localStorage.setItem(POPUP_KEY, td); } catch (e) {}
      markMemosSeen(state.visible.filter(function (x) { return x.memoId && x.memoDue; }));
      openPanel();
    }
  }

  var readyResolve;
  var ready = new Promise(function (res) { readyResolve = res; });

  window.LZ_REMIND = {
    version: '20261219a',
    ready: ready,
    defaults: DEFAULT_SETTINGS,
    monthlyDefaults: MONTHLY_DEFAULTS,
    loadConfig: loadConfig,
    saveConfig: saveConfig,
    getStatuses: getStatuses,
    markDone: markDone,
    occurrences: occurrences,
    collect: collect,
    cycleText: cycleText,
    refreshSoon: refreshSoon,
    refresh: function () {
      var P = parentRemind();
      if (P) { try { return P.refresh(); } catch (e) {} }
      return refresh(true);
    },
    open: openPanel,
    close: closePanel,
    listMemos: listMemos,
    addMemo: addMemo,
    saveMemo: saveMemo,
    setMemoDone: setMemoDone,
    removeMemo: removeMemo,
    memoIsDue: memoIsDue,
    memoStart: memoStart,
    memoNeedsSql: function () { return memoNoExtra; },
    memoError: function () { return memoErr; },
    openMemo: openMemo,
    enableQuickNotif: enableQuickNotif,
    disableQuickNotif: disableQuickNotif,
    quickNotifStatus: quickNotifStatus,
    ensureQuickNotif: ensureQuickNotif
  };
  if (!window.LZ_MEMO) window.LZ_MEMO = MEMO_RAW;   // 年度課程安排行事曆（通知個案）用
  window.dispatchEvent(new Event('lz-remind-ready'));
  readyResolve(window.LZ_REMIND);

  function boot() {
    if (IN_FRAME) return;   // 分頁裡只提供功能，不重複跳提醒
    if (document.body.getAttribute('data-lz-nav') === 'off') return;
    addFab();
    start();
    ensureQuickNotif();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
