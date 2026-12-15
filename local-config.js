/*
 * 全人關懷失智社區服務據點｜本機版 config.js（交接打包時自動放進 zip，取代雲端版的 config.js）
 *
 * 本機版不連 Supabase，也不需要網路帳號：
 *   ‧所有資料存在您選的資料夾裡的 data 資料夾（每個資料表一個 .json 檔）
 *   ‧每天第一次開啟時，自動把 data 複製一份到「自動備份\日期」資料夾（保留 30 天）
 *   ‧修改人＝開啟時輸入的使用者名稱；所有新增、修改、刪除都會記到「資料修改紀錄」
 * 各頁原本的程式不用改：本檔模擬 Supabase 的常用功能（查詢、新增、修改、刪除）。
 * 需要 Chrome 或 Edge（要能存取電腦資料夾）。
 */
window.HD_LOCAL = true;
const SUPABASE_URL = 'local://hd';
const SUPABASE_ANON_KEY = 'local';
let _loginUser = null;

(function () {
  'use strict';

  var DATA_DIR = 'data', BACKUP_DIR = '自動備份', KEEP_BACKUPS = 30, AUDIT_MAX = 20000;
  var USER_KEY = 'hd_local_user', IDB_NAME = 'hd_local_folder';

  /* ===== 資料表的主鍵、唯一欄位、預設值（沒列到的資料表主鍵＝id） ===== */
  var PK = { app_settings: ['key'], sc_kv: ['k'], course_idea_bank: ['course_name'], office_calendar: ['date'], office_calendar_years: ['year'], expense_ledger_settings: ['year'] };
  var UNIQUE = {
    system_options: [['category', 'label']], case_fields: [['field_key']],
    daily_work_checklists: [['roc_year', 'scope_type', 'scope_key', 'task_key']]
  };
  var DEFAULTS = {
    cases: { status: '服務中', data: {} },
    system_options: { active: true, sort_order: 0 },
    case_fields: { field_type: 'text', sort_order: 0, required: false, show_list: false, show_mobile: false, quick_add: false, active: true },
    share_links: { revoked: false, view_count: 0 }
  };
  var CREATED_AT = { cases: 1, budget_need_plans: 1, budget_plans: 1, share_links: 1, memos: 1, work_notes: 1 };
  var NO_AUDIT = { audit_log: 1 };

  /* ===== 第一次使用、沒有匯入資料時的預設內容 ===== */
  function seedOptions() {
    var S = {
      '性別': ['男', '女'],
      '失智程度': ['疑似失智', '極輕度（CDR 0.5）', '輕度（CDR 1）', '中度（CDR 2）', '重度（CDR 3）'],
      '轉介來源': ['A單位', '出院準備', '失智共照中心', '長照管理中心', '醫院診所', '自行前來', '其他'],
      '照顧者關係': ['配偶', '兒子', '女兒', '媳婦', '女婿', '孫子女', '外籍看護', '其他'],
      '身分別': ['一般戶', '中低收入戶', '低收入戶'],
      '結案原因': ['入住機構', '失能程度改變', '搬遷', '個案過世', '家屬要求', '其他'],
      '課程類別': ['認知促進', '延緩失能', '照顧者支持', '健康促進', '其他'],
      '長照服務項目': ['居家服務', '日間照顧', '家庭托顧', '交通接送', '輔具', '喘息服務'],
      '個案狀態': ['服務中', '暫停', '結案'],
      '確診證明類型': ['診斷證明書', '身心障礙證明', '醫師臨床診斷證明＋CDR'],
      'BPSD類別': ['無', '一般戶', '第2類', '第1類']
    };
    var out = [], id = 1;
    Object.keys(S).forEach(function (c) { S[c].forEach(function (l, i) { out.push({ id: id++, category: c, label: l, sort_order: (i + 1) * 10, active: true, note: null }); }); });
    return out;
  }
  function seedFields() {
    var F = [
      ['name', '姓名', 'text', null, '基本資料', 1, 1, 1, 1], ['id_no', '身分證字號', 'text', null, '基本資料', 0, 0, 0, 1],
      ['gender', '性別', 'select', '性別', '基本資料', 0, 1, 0, 1], ['birthday', '出生日期', 'date', null, '基本資料', 0, 1, 0, 1],
      ['phone', '電話', 'tel', null, '基本資料', 0, 1, 1, 1], ['address', '地址', 'text', null, '基本資料', 0, 0, 0, 0],
      ['identity', '身分別', 'select', '身分別', '基本資料', 0, 0, 0, 0], ['cg_name', '主要照顧者', 'text', null, '緊急聯絡', 0, 1, 1, 1],
      ['cg_relation', '照顧者關係', 'select', '照顧者關係', '緊急聯絡', 0, 0, 0, 1], ['cg_phone', '照顧者電話', 'tel', null, '緊急聯絡', 0, 1, 1, 1],
      ['cdr', '失智程度', 'select', '失智程度', '失智資料', 0, 1, 0, 0], ['dx_proof', '確診證明類型', 'select', '確診證明類型', '失智資料', 0, 0, 0, 0],
      ['dx_date', '確診日期', 'date', null, '失智資料', 0, 0, 0, 0], ['bpsd', 'BPSD 類別', 'select', 'BPSD類別', '失智資料', 0, 0, 0, 0],
      ['status', '個案狀態', 'select', '個案狀態', '收案管理', 1, 1, 1, 0], ['referral', '轉介來源', 'select', '轉介來源', '收案管理', 0, 0, 0, 1],
      ['intake_date', '收案日期', 'date', null, '收案管理', 0, 1, 0, 1], ['consent_date', '服務說明書簽署日', 'date', null, '收案管理', 0, 0, 0, 0],
      ['close_date', '結案日期', 'date', null, '收案管理', 0, 0, 0, 0], ['close_reason', '結案原因', 'select', '結案原因', '收案管理', 0, 0, 0, 0],
      ['i_pre_date', 'I 表前測日期', 'date', null, '評估追蹤', 0, 0, 0, 0], ['i_post_date', 'I 表後測日期', 'date', null, '評估追蹤', 0, 0, 0, 0],
      ['meds', '用藥情形', 'textarea', null, '評估追蹤', 0, 0, 0, 0], ['ltc_services', '使用中的長照服務', 'multiselect', '長照服務項目', '其他', 0, 0, 0, 0],
      ['meal', '共餐', 'checkbox', null, '其他', 0, 0, 0, 0], ['note', '備註', 'textarea', null, '其他', 0, 0, 0, 0]
    ];
    return F.map(function (f, i) {
      return { id: i + 1, field_key: f[0], label: f[1], field_type: f[2], options_category: f[3], group_name: f[4], sort_order: (i + 1) * 10,
        required: !!f[5], show_list: !!f[6], show_mobile: !!f[7], quick_add: !!f[8], active: true };
    });
  }
  var SEED = { system_options: seedOptions, case_fields: seedFields };

  /* ===== 工具 ===== */
  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function nowIso() { return new Date().toISOString(); }
  function arr(v) { return Array.isArray(v) ? v : [v]; }
  function getVal(row, col) {
    var m = /^([^-]+)(->>?)(.+)$/.exec(col);
    if (!m) return row[col];
    var base = row[m[1]];
    var parts = m[3].split(/->>?/).map(function (p) { return p.replace(/^'|'$/g, ''); });
    var v = base;
    for (var i = 0; i < parts.length; i++) { if (v == null || typeof v !== 'object') return null; v = v[parts[i]]; }
    if (v === undefined) return null;
    if (col.lastIndexOf('->>') === col.length - parts[parts.length - 1].length - 3 && v != null && typeof v === 'object') return JSON.stringify(v);
    return v;
  }
  function eqv(a, b) {
    if (a == null || b == null) return false;
    if (typeof a === 'number' || typeof b === 'number') {
      if (a === '' || b === '') return false;
      return Number(a) === Number(b);
    }
    if (typeof a === 'object') return JSON.stringify(a) === JSON.stringify(b);
    return String(a) === String(b);
  }
  function cmp(a, b) {
    if ((typeof a === 'number' || typeof b === 'number') && !isNaN(Number(a)) && !isNaN(Number(b)) && a !== '' && b !== '') return Number(a) - Number(b);
    if (typeof a === 'boolean' || typeof b === 'boolean') { a = String(a); b = String(b); }
    a = typeof a === 'object' ? JSON.stringify(a) : String(a);
    b = typeof b === 'object' ? JSON.stringify(b) : String(b);
    return a < b ? -1 : a > b ? 1 : 0;
  }
  function likeRe(p, ci) {
    var s = String(p).replace(/[.+^${}()|[\]\\?]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.').replace(/\*/g, '.*');
    return new RegExp('^' + s + '$', ci ? 'i' : '');
  }
  function lit(s) {   // PostgREST 文字條件的值
    if (s === 'null') return null;
    if (s === 'true') return true;
    if (s === 'false') return false;
    return String(s).replace(/^"(.*)"$/, '$1');
  }
  function listLit(s) {
    s = String(s).replace(/^\(|\)$/g, '');
    return splitTop(s).map(lit);
  }
  function splitTop(s) {
    var out = [], depth = 0, cur = '', q = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === '"') q = !q;
      if (!q && ch === '(') depth++;
      if (!q && ch === ')') depth--;
      if (!q && ch === ',' && depth === 0) { out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    if (cur !== '') out.push(cur);
    return out.map(function (x) { return x.trim(); });
  }
  function makeCond(col, op, val) {
    switch (op) {
      case 'eq': return function (r) { return eqv(getVal(r, col), val); };
      case 'neq': return function (r) { var a = getVal(r, col); return a != null && val != null && !eqv(a, val); };
      case 'gt': return function (r) { var a = getVal(r, col); return a != null && cmp(a, val) > 0; };
      case 'gte': return function (r) { var a = getVal(r, col); return a != null && cmp(a, val) >= 0; };
      case 'lt': return function (r) { var a = getVal(r, col); return a != null && cmp(a, val) < 0; };
      case 'lte': return function (r) { var a = getVal(r, col); return a != null && cmp(a, val) <= 0; };
      case 'in': var list = Array.isArray(val) ? val : listLit(val);
        return function (r) { var a = getVal(r, col); return list.some(function (v) { return eqv(a, v); }); };
      case 'is': return function (r) { var a = getVal(r, col); return val === null || val === 'null' ? a == null : a === lit(String(val)); };
      case 'like': var re1 = likeRe(val, false); return function (r) { var a = getVal(r, col); return a != null && re1.test(String(a)); };
      case 'ilike': var re2 = likeRe(val, true); return function (r) { var a = getVal(r, col); return a != null && re2.test(String(a)); };
      case 'contains': return function (r) {
        var a = getVal(r, col); if (a == null) return false;
        if (Array.isArray(val)) return Array.isArray(a) && val.every(function (v) { return a.some(function (x) { return eqv(x, v); }); });
        if (typeof val === 'object') return Object.keys(val).every(function (k) { return eqv(a[k], val[k]); });
        return String(a).indexOf(String(val)) >= 0;
      };
      default: throw new Error('本機版不支援的查詢條件：' + op);
    }
  }
  function notCond(col, op, val) {
    var inner = makeCond(col, op, val);
    if (op === 'is') return function (r) { return !inner(r); };
    return function (r) { return getVal(r, col) != null && !inner(r); };
  }
  // PostgREST 的 or／and 文字條件，例如 and(a.eq.1,b.in.(0,6)),c.is.null
  function parseLogic(s) {
    var parts = splitTop(s);
    return parts.map(function (p) {
      var neg = false;
      if (p.indexOf('not.') === 0 && /^not\.(and|or)\(/.test(p)) { neg = true; p = p.slice(4); }
      var g = /^(and|or)\((.*)\)$/.exec(p);
      if (g) {
        var subs = parseLogic(g[2]), isAnd = g[1] === 'and';
        var f = function (r) { return isAnd ? subs.every(function (c) { return c(r); }) : subs.some(function (c) { return c(r); }); };
        return neg ? function (r) { return !f(r); } : f;
      }
      var i = p.indexOf('.');
      var col = p.slice(0, i), rest = p.slice(i + 1), n = false;
      if (rest.indexOf('not.') === 0) { n = true; rest = rest.slice(4); }
      var j = rest.indexOf('.');
      var op = rest.slice(0, j), val = rest.slice(j + 1);
      var v = op === 'in' ? listLit(val) : lit(val);
      return n ? notCond(col, op, v) : makeCond(col, op, v);
    });
  }
  function project(row, cols) {
    if (!cols || cols === '*' || /\*/.test(cols)) return clone(row);
    var o = {};
    splitTop(cols).forEach(function (c) {
      var m = /^(\w+):(.+)$/.exec(c), name = m ? m[1] : c, src = m ? m[2] : c;
      var v = getVal(row, src.trim());
      if (!m && /->/.test(src)) name = src.split(/->>?/).pop();
      o[name] = v === undefined ? null : clone(v);
    });
    return o;
  }
  function err(message, code) { return { data: null, error: { message: message, code: code || 'LOCAL' }, count: null, status: 400 }; }

  /* ===== 資料夾存取 ===== */
  var root = null, dataDir = null, readyResolve, ready = new Promise(function (r) { readyResolve = r; });
  var cache = {}, locks = {};
  var testStore = window.__HD_TEST_STORE__ || null;   // 測試用（一般使用不會有）

  async function readTable(name) {
    if (testStore) { if (!(name in testStore) && SEED[name]) testStore[name] = SEED[name](); return clone(testStore[name] || []); }
    var fh;
    try { fh = await dataDir.getFileHandle(name + '.json'); }
    catch (e) {
      if (SEED[name]) { var s = SEED[name](); await writeTable(name, s); return clone(s); }
      return [];
    }
    var f = await fh.getFile(), c = cache[name];
    if (c && c.mod === f.lastModified && c.size === f.size) return clone(c.rows);
    var text = await f.text(), rows;
    try { rows = text.trim() ? JSON.parse(text) : []; } catch (e) { throw new Error('資料檔 data\\' + name + '.json 內容損壞，請從「自動備份」資料夾複製前一天的檔案回來'); }
    if (!Array.isArray(rows)) rows = [];
    cache[name] = { mod: f.lastModified, size: f.size, rows: rows };
    return clone(rows);
  }
  async function writeTable(name, rows) {
    if (testStore) { testStore[name] = clone(rows); return; }
    var fh = await dataDir.getFileHandle(name + '.json', { create: true });
    var w = await fh.createWritable();
    await w.write('[\n' + rows.map(function (r) { return JSON.stringify(r); }).join(',\n') + '\n]\n');
    await w.close();
    var f = await fh.getFile();
    cache[name] = { mod: f.lastModified, size: f.size, rows: clone(rows) };
  }
  function withLock(name, fn) {
    var p = (locks[name] || Promise.resolve()).then(fn, fn);
    locks[name] = p.catch(function () {});
    return p;
  }
  function pkOf(t, row) {
    var pk = PK[t];
    if (pk && pk.every(function (k) { return row[k] != null; })) return pk;
    if (row.id != null || !pk) return ['id'];
    return pk;
  }
  function sameKey(a, b, keys) { return keys.every(function (k) { return a[k] != null && eqv(a[k], b[k]); }); }
  function newId(rows) {
    var ids = rows.map(function (r) { return r.id; }).filter(function (v) { return v != null; });
    if (ids.length && ids.some(function (v) { return typeof v === 'string' && isNaN(Number(v)); })) {
      return (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
    }
    return ids.reduce(function (m, v) { return Math.max(m, Number(v) || 0); }, 0) + 1;
  }
  function prepareNew(t, v, rows) {
    var row = clone(v), d = DEFAULTS[t] || {};
    Object.keys(d).forEach(function (k) { if (row[k] === undefined) row[k] = clone(d[k]); });
    if (row.id == null && (!PK[t] || rows.some(function (r) { return r.id != null; }))) row.id = newId(rows);
    if (row.created_at === undefined && (CREATED_AT[t] || rows.some(function (r) { return 'created_at' in r; }))) row.created_at = nowIso();
    return row;
  }
  function conflictWith(t, row, rows, skip) {
    var keysets = [pkOf(t, row)].concat(UNIQUE[t] || []);
    for (var i = 0; i < rows.length; i++) {
      if (rows[i] === skip) continue;
      for (var j = 0; j < keysets.length; j++) if (sameKey(rows[i], row, keysets[j])) return keysets[j].join(',');
    }
    return '';
  }
  function audit(list) {
    if (!list.length) return Promise.resolve();
    return withLock('audit_log', async function () {
      var rows = await readTable('audit_log'), id = newId(rows), who = currentUserName(), t = nowIso();
      list.forEach(function (a) { rows.push({ id: id++, table_name: a[0], action: a[1], old_data: a[2] || null, new_data: a[3] || null, changed_by: who, changed_at: t }); });
      if (rows.length > AUDIT_MAX) rows = rows.slice(rows.length - AUDIT_MAX);
      await writeTable('audit_log', rows);
    });
  }

  /* ===== 查詢（模擬 supabase-js 的寫法） ===== */
  function Query(t) {
    this.t = t; this.op = 'select'; this.conds = []; this.orders = []; this.cols = '*'; this.opts = {};
    this.ret = false; this.retCols = '*'; this.one = 0; this.from_ = null; this.to_ = null; this.lim = null;
  }
  var Q = Query.prototype;
  Q.select = function (cols, opts) {
    if (this.op === 'select') { this.cols = cols || '*'; this.opts = opts || {}; }
    else { this.ret = true; this.retCols = cols || '*'; }
    return this;
  };
  Q.insert = function (v) { this.op = 'insert'; this.vals = arr(v); return this; };
  Q.upsert = function (v, o) { this.op = 'upsert'; this.vals = arr(v); o = o || {}; this.conflict = o.onConflict; this.ignoreDup = o.ignoreDuplicates; return this; };
  Q.update = function (v) { this.op = 'update'; this.patch = v || {}; return this; };
  Q['delete'] = function () { this.op = 'delete'; return this; };
  ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'contains'].forEach(function (op) {
    Q[op] = function (c, v) { this.conds.push(makeCond(c, op, v)); return this; };
  });
  Q['in'] = function (c, v) { this.conds.push(makeCond(c, 'in', v || [])); return this; };
  Q.is = function (c, v) { this.conds.push(makeCond(c, 'is', v)); return this; };
  Q.not = function (c, op, v) { this.conds.push(notCond(c, op, op === 'in' ? listLit(v) : (typeof v === 'string' ? lit(v) : v))); return this; };
  Q.filter = function (c, op, v) {
    if (op.indexOf('not.') === 0) return this.not(c, op.slice(4), v);
    this.conds.push(makeCond(c, op, op === 'in' && typeof v === 'string' ? listLit(v) : v)); return this;
  };
  Q.match = function (o) { var self = this; Object.keys(o).forEach(function (k) { self.eq(k, o[k]); }); return this; };
  Q.or = function (s) { var subs = parseLogic(s); this.conds.push(function (r) { return subs.some(function (c) { return c(r); }); }); return this; };
  Q.order = function (c, o) { o = o || {}; this.orders.push({ c: c, asc: o.ascending !== false, nf: o.nullsFirst }); return this; };
  Q.range = function (a, b) { this.from_ = a; this.to_ = b; return this; };
  Q.limit = function (n) { this.lim = n; return this; };
  Q.single = function () { this.one = 1; return this; };
  Q.maybeSingle = function () { this.one = 2; return this; };
  Q.abortSignal = function () { return this; };
  Q.throwOnError = function () { return this; };
  Q.returns = function () { return this; };
  Q.then = function (res, rej) { return this.exec().then(res, rej); };
  Q['catch'] = function (rej) { return this.exec()['catch'](rej); };

  Q.match_ = function (r) { return this.conds.every(function (c) { return c(r); }); };
  Q.sortRows = function (list) {
    var ords = this.orders;
    if (!ords.length) return list;
    return list.slice().sort(function (a, b) {
      for (var i = 0; i < ords.length; i++) {
        var o = ords[i], x = getVal(a, o.c), y = getVal(b, o.c);
        var nf = o.nf == null ? !o.asc : o.nf;
        if (x == null && y == null) continue;
        if (x == null) return nf ? -1 : 1;
        if (y == null) return nf ? 1 : -1;
        var d = cmp(x, y);
        if (d) return o.asc ? d : -d;
      }
      return 0;
    });
  };
  Q.finish = function (rows, cols, count) {
    if (this.from_ != null) rows = rows.slice(this.from_, this.to_ + 1);
    if (this.lim != null) rows = rows.slice(0, this.lim);
    var data = rows.map(function (r) { return project(r, cols); });
    if (this.one) {
      if (data.length > 1) return err('JSON object requested, multiple (or no) rows returned', 'PGRST116');
      if (!data.length) return this.one === 2 ? { data: null, error: null, count: count, status: 200 } : err('JSON object requested, multiple (or no) rows returned', 'PGRST116');
      return { data: data[0], error: null, count: count, status: 200 };
    }
    return { data: data, error: null, count: count, status: 200 };
  };
  Q.exec = function () {
    var self = this;
    return ready.then(function () {
      return withLock(self.t, function () { return self.run(); });
    })['catch'](function (e) { console.error(e); return err(e.message || String(e)); });
  };
  Q.run = async function () {
    var t = this.t, self = this;
    var rows = await readTable(t), changed = false, out = [], logs = [];
    if (this.op === 'select') {
      var list = this.sortRows(rows.filter(function (r) { return self.match_(r); }));
      var count = this.opts.count ? list.length : null;
      if (this.opts.head) return { data: null, error: null, count: count, status: 200 };
      return this.finish(list, this.cols, count);
    }
    if (this.op === 'insert') {
      for (var i = 0; i < this.vals.length; i++) {
        var row = prepareNew(t, this.vals[i], rows), dup = conflictWith(t, row, rows);
        if (dup) return err('duplicate key value violates unique constraint（' + t + '：' + dup + ' 已存在）', '23505');
        rows.push(row); out.push(row); logs.push([t, '新增', null, row]);
      }
      changed = true;
    } else if (this.op === 'upsert') {
      for (var k = 0; k < this.vals.length; k++) {
        var v = this.vals[k], keys = this.conflict ? this.conflict.split(',').map(function (s) { return s.trim(); }) : pkOf(t, v);
        var ex = rows.find(function (r) { return sameKey(r, v, keys); });
        if (ex) {
          if (this.ignoreDup) continue;
          var before = clone(ex);
          Object.keys(v).forEach(function (c) { ex[c] = clone(v[c]); });
          out.push(ex);
          if (JSON.stringify(before) !== JSON.stringify(ex)) { logs.push([t, '修改', before, clone(ex)]); changed = true; }
        } else {
          var nr = prepareNew(t, v, rows);
          rows.push(nr); out.push(nr); logs.push([t, '新增', null, nr]); changed = true;
        }
      }
    } else if (this.op === 'update') {
      var patch = this.patch;
      for (var m = 0; m < rows.length; m++) {
        if (!this.match_(rows[m])) continue;
        var b = clone(rows[m]);
        Object.keys(patch).forEach(function (c) { rows[m][c] = clone(patch[c]); });
        var d2 = conflictWith(t, rows[m], rows, rows[m]);
        if (d2) { rows[m] = b; return err('duplicate key value violates unique constraint（' + t + '：' + d2 + ' 已存在）', '23505'); }
        out.push(rows[m]);
        if (JSON.stringify(b) !== JSON.stringify(rows[m])) { logs.push([t, '修改', b, clone(rows[m])]); changed = true; }
      }
    } else if (this.op === 'delete') {
      var keep = [];
      rows.forEach(function (r) { if (self.match_(r)) { out.push(r); logs.push([t, '刪除', clone(r), null]); } else keep.push(r); });
      if (out.length) { rows = keep; changed = true; }
    }
    if (changed) {
      await writeTable(t, rows);
      if (!NO_AUDIT[t]) await audit(logs);
    }
    if (!this.ret) return { data: null, error: null, count: null, status: 201 };
    return this.finish(out, this.retCols, null);
  };

  /* ===== 模擬 Supabase 用戶端 ===== */
  var client = {
    from: function (t) { return new Query(t); },
    rpc: function () { return Promise.resolve(err('本機版不提供這個功能（例如唯讀分享連結）')); },
    auth: {
      getSession: async function () { await ready; return { data: { session: { user: _loginUser, access_token: 'local', expires_at: 4102444800 } }, error: null }; },
      getUser: async function () { await ready; return { data: { user: _loginUser }, error: null }; },
      signInWithPassword: async function () { await ready; return { data: { user: _loginUser, session: { user: _loginUser } }, error: null }; },
      signOut: async function () { return { error: null }; },
      onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; }
    },
    channel: function () { var c = { on: function () { return c; }, subscribe: function () { return c; }, unsubscribe: function () {} }; return c; },
    removeChannel: function () {}
  };
  window.supabase = { createClient: function () { return client; } };

  /* ===== 資料夾記憶（存在這台電腦的瀏覽器裡） ===== */
  function idb() {
    return new Promise(function (ok, no) {
      var r = indexedDB.open(IDB_NAME, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
  }
  async function idbGet(k) { try { var d = await idb(); return await new Promise(function (ok) { var q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ok(null); }; }); } catch (e) { return null; } }
  async function idbSet(k, v) { try { var d = await idb(); await new Promise(function (ok) { var t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = ok; }); } catch (e) {} }

  async function autoBackup() {
    try {
      var bdir = await root.getDirectoryHandle(BACKUP_DIR, { create: true });
      var d = new Date(), name = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      try { await bdir.getDirectoryHandle(name); return; } catch (e) {}
      var files = [];
      for await (var entry of dataDir.values()) if (entry.kind === 'file' && /\.json$/.test(entry.name)) files.push(entry);
      if (!files.length) return;
      var today = await bdir.getDirectoryHandle(name, { create: true });
      for (var i = 0; i < files.length; i++) {
        var f = await files[i].getFile();
        var w = await (await today.getFileHandle(files[i].name, { create: true })).createWritable();
        await w.write(f); await w.close();
      }
      var names = [];
      for await (var e2 of bdir.values()) if (e2.kind === 'directory' && /^\d{4}-\d{2}-\d{2}$/.test(e2.name)) names.push(e2.name);
      names.sort();
      while (names.length > KEEP_BACKUPS) await bdir.removeEntry(names.shift(), { recursive: true });
    } catch (e) { console.warn('自動備份失敗', e); }
  }
  async function dataIsEmpty() {
    for await (var e of dataDir.values()) if (e.kind === 'file' && /\.json$/.test(e.name)) return false;
    return true;
  }
  async function importBackup(obj) {
    if (!obj || obj.format !== 'hd-backup' || typeof obj.tables !== 'object') throw new Error('這不是本系統匯出的備份檔');
    var n = 0;
    for (var t in obj.tables) { if (Array.isArray(obj.tables[t])) { await writeTable(t, obj.tables[t]); n += obj.tables[t].length; } }
    return n;
  }
  async function connect(handle) {
    root = handle;
    dataDir = await root.getDirectoryHandle(DATA_DIR, { create: true });
    await idbSet('dir', handle);
  }

  /* ===== 開啟畫面（取代雲端版的登入） ===== */
  var loginPromise = null;
  function finish() {
    var name = '';
    try { name = localStorage.getItem(USER_KEY) || ''; } catch (e) {}
    _loginUser = { id: 'local', email: '', user_metadata: { name: name } };
    readyResolve();
    if (root) autoBackup();
  }
  function overlay(html) {
    var m = document.getElementById('hd-local-mask');
    if (!m) {
      m = document.createElement('div');
      m.id = 'hd-local-mask';
      m.style.cssText = 'position:fixed;inset:0;background:#eef2f6;z-index:9999;display:flex;align-items:center;justify-content:center;font-family:"Microsoft JhengHei",sans-serif;font-size:17px;color:#1e293b;overflow:auto';
      document.body.appendChild(m);
    }
    m.innerHTML = '<div style="background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:24px;width:min(460px,92vw);line-height:1.6">' +
      '<h2 style="margin:0 0 12px;font-size:1.2rem;color:#2c5e4f">全人關懷失智社區服務據點（本機版）</h2>' + html + '</div>';
    return m;
  }
  var BTN = 'display:block;width:100%;margin-top:10px;padding:11px;border-radius:8px;font-size:17px;font-weight:bold;cursor:pointer;';
  var B1 = BTN + 'border:0;background:#2c5e4f;color:#fff;', B2 = BTN + 'border:1px solid #2c5e4f;background:#fff;color:#2c5e4f;';
  var INP = 'width:100%;padding:9px;border:1px solid #94a3b8;border-radius:7px;font-size:17px;margin-top:4px';

  function nameField() {
    var n = ''; try { n = localStorage.getItem(USER_KEY) || ''; } catch (e) {}
    return '<label style="font-weight:bold">使用者名稱（會記錄在修改紀錄裡）<input id="hdUser" style="' + INP + '" value="' + String(n).replace(/"/g, '&quot;') + '" placeholder="例：王小美"></label>';
  }
  function saveName() {
    var el = document.getElementById('hdUser'); if (!el) return true;
    var v = el.value.trim();
    if (!v) { alert('請輸入使用者名稱'); el.focus(); return false; }
    try { localStorage.setItem(USER_KEY, v); } catch (e) {}
    return true;
  }

  function startScreen(resolve) {
    if (!window.showDirectoryPicker) {
      overlay('<p style="color:#b91c1c;font-weight:bold">這個瀏覽器不能存取電腦資料夾。</p><p>請改用 <b>Google Chrome</b> 或 <b>Microsoft Edge</b> 開啟 index.html（在檔案上按右鍵 →「開啟檔案」→ 選 Chrome 或 Edge）。</p>');
      return;
    }
    idbGet('dir').then(function (h) {
      if (h) {
        h.queryPermission({ mode: 'readwrite' }).then(function (p) {
          var hasName = false; try { hasName = !!localStorage.getItem(USER_KEY); } catch (e) {}
          if (p === 'granted' && hasName) { connect(h).then(function () { done(resolve); }); return; }
          var m = overlay('<p>資料夾：<b>' + h.name + '</b></p>' + nameField() +
            '<button id="hdOpen" style="' + B1 + '">開啟系統</button><button id="hdPick" style="' + B2 + '">改選其他資料夾</button>' +
            '<p style="font-size:15px;color:#334155;margin-bottom:0">按「開啟系統」後，瀏覽器會問是否允許存取這個資料夾，請選「允許」（若有「每次造訪都允許」也可選它，以後就不用再問）。</p>');
          m.querySelector('#hdOpen').onclick = async function () {
            if (!saveName()) return;
            var q = await h.requestPermission({ mode: 'readwrite' });
            if (q !== 'granted') { alert('沒有取得資料夾權限，無法開啟資料。'); return; }
            await connect(h); afterConnect(resolve);
          };
          m.querySelector('#hdPick').onclick = function () { pick(resolve); };
        });
      } else {
        var m = overlay('<p>第一次使用，請先選一個<b>存放資料的資料夾</b>。</p>' +
          '<p style="font-size:15px;color:#334155">建議先在電腦建立一個新資料夾，例如「文件\\全人關懷據點資料」，再選它。（不要選「下載」或「桌面」本身，瀏覽器可能不允許。）資料會存在這個資料夾裡，請記得定期備份這個資料夾。</p>' +
          nameField() + '<button id="hdPick" style="' + B1 + '">選擇資料夾</button>');
        m.querySelector('#hdPick').onclick = function () { pick(resolve); };
      }
    });
  }
  async function pick(resolve) {
    if (!saveName()) return;
    var h;
    try { h = await window.showDirectoryPicker({ id: 'hd-local-data', mode: 'readwrite' }); }
    catch (e) { if (e.name !== 'AbortError') alert('無法使用這個資料夾：' + e.message + '\n請換一個資料夾（例如在「文件」裡新建一個）。'); return; }
    await connect(h); afterConnect(resolve);
  }
  async function afterConnect(resolve) {
    if (!(await dataIsEmpty())) { done(resolve); return; }
    var m = overlay('<p>這個資料夾還沒有資料。</p>' +
      '<p>如果有「資料匯出匯入」匯出的備份檔（.json），請選擇檔案匯入；沒有的話選「從空白開始」。</p>' +
      '<p style="font-size:15px;color:#334155">如果拿到的是附資料的交接壓縮檔，代表剛才選錯資料夾了，請按「重新選擇資料夾」，選解壓縮後<b>有 index.html 的那個資料夾</b>。</p>' +
      '<input type="file" id="hdFile" accept=".json,application/json" style="margin:6px 0;font-size:16px">' +
      '<button id="hdImp" style="' + B1 + '">匯入資料</button><button id="hdEmpty" style="' + B2 + '">從空白開始</button>' +
      '<button id="hdRe" style="' + B2 + '">重新選擇資料夾</button><div id="hdMsg" style="margin-top:8px;font-weight:bold"></div>');
    m.querySelector('#hdRe').onclick = function () { pick(resolve); };
    m.querySelector('#hdImp').onclick = async function () {
      var f = m.querySelector('#hdFile').files[0];
      if (!f) { alert('請先選擇檔案'); return; }
      m.querySelector('#hdMsg').textContent = '匯入中…';
      try { var n = await importBackup(JSON.parse(await f.text())); alert('匯入完成，共 ' + n + ' 筆資料。'); done(resolve); }
      catch (e) { m.querySelector('#hdMsg').textContent = '匯入失敗：' + e.message; }
    };
    m.querySelector('#hdEmpty').onclick = function () { done(resolve); };
  }
  function done(resolve) {
    var m = document.getElementById('hd-local-mask'); if (m) m.remove();
    finish();
    resolve({ user: _loginUser });
  }

  window.requireLogin = function () {
    if (testStore) { if (!loginPromise) { finish(); loginPromise = Promise.resolve({ user: _loginUser }); } return loginPromise; }
    if (!loginPromise) loginPromise = new Promise(function (resolve) {
      var go = function () { startScreen(resolve); };
      if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
    });
    return loginPromise;
  };
  window.getClient = function () { return client; };
  window.logout = function () { try { localStorage.removeItem(USER_KEY); } catch (e) {} location.reload(); };
  window.currentUserName = function () {
    var u = _loginUser; if (!u) return '';
    var m = u.user_metadata || {};
    return String(m.name || u.email || '').trim();
  };
  window.LocalDB = {
    importBackup: importBackup,
    folderName: function () { return root ? root.name : ''; },
    _test: { parseLogic: parseLogic, getVal: getVal }
  };
})();
