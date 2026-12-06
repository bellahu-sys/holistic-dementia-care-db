/*
 * 全人關懷失智社區服務據點 雲端系統：個案欄位共用程式（case-fields.js）
 *
 * 個案資料要有哪些欄位，不寫在程式裡，而是存在 case_fields 資料表，
 * 在「個案欄位設定」頁就能新增、改名、排序、停用，不用改程式。
 * 姓名（name）與狀態（status）是固定欄位，存在 cases 資料表本身；
 * 其他欄位都存在 cases.data（jsonb）裡，以欄位代號（field_key）為名稱。
 *
 * 用法：頁面載入 config.js、supabase-js、options.js 後，再載入本檔；登入後先 await HDCase.prepare()
 */
(function () {
  'use strict';
  if (window.HDCase) return;

  var TYPES = {
    text: '文字', tel: '電話', number: '數字', date: '日期', textarea: '多行文字',
    select: '下拉單選', multiselect: '多選', checkbox: '是／否'
  };
  var CORE = { name: 1, status: 1 };
  var fields = [], allFields = [], optMap = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function age(d) {
    if (!d) return '';
    var b = new Date(d), n = new Date();
    if (isNaN(b)) return '';
    var a = n.getFullYear() - b.getFullYear();
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
    return a >= 0 ? a : '';
  }

  window.HDCase = {
    TYPES: TYPES,
    CORE: CORE,
    esc: esc,
    age: age,
    get fields() { return fields; },
    get allFields() { return allFields; },

    // 讀取欄位設定與下拉選項
    prepare: async function () {
      var r = await getClient().from('case_fields').select('*').order('sort_order').order('id');
      if (r.error) throw new Error(r.error.message);
      allFields = r.data || [];
      fields = allFields.filter(function (f) { return f.active; });
      var cats = {};
      fields.forEach(function (f) { if (f.options_category) cats[f.options_category] = 1; });
      if (window.HDOptions) await HDOptions.reload();
      for (var c in cats) optMap[c] = window.HDOptions ? await HDOptions.list(c) : [];
      return fields;
    },

    // 依群組分組（保持順序）
    groups: function (list) {
      var out = [], idx = {};
      (list || fields).forEach(function (f) {
        var g = f.group_name || '其他';
        if (idx[g] == null) { idx[g] = out.length; out.push({ name: g, fields: [] }); }
        out[idx[g]].fields.push(f);
      });
      return out;
    },

    // 讀取某個案的某欄位值
    get: function (c, f) {
      var k = f.field_key || f;
      if (k === 'name') return c.name;
      if (k === 'status') return c.status;
      return (c.data || {})[k];
    },

    // 列表顯示用文字
    show: function (c, f) {
      var v = this.get(c, f);
      if (v == null || v === '') return '';
      if (Array.isArray(v)) return v.join('、');
      if (f.field_type === 'checkbox') return v ? '是' : '';
      if (f.field_type === 'date' && /birth|生/.test(f.field_key + f.label)) {
        var a = age(v); return v + (a !== '' ? '（' + a + ' 歲）' : '');
      }
      return String(v);
    },

    // 產生輸入欄位
    input: function (f, v, big) {
      var id = 'f_' + f.field_key, req = f.required ? ' required' : '', cls = big ? ' class="big"' : '';
      var opts = f.options_category ? (optMap[f.options_category] || []).slice() : [];
      switch (f.field_type) {
        case 'textarea':
          return '<textarea id="' + id + '" data-k="' + esc(f.field_key) + '" rows="3"' + req + cls + '>' + esc(v) + '</textarea>';
        case 'select':
          if (v && opts.indexOf(v) < 0) opts.push(v);
          return '<select id="' + id + '" data-k="' + esc(f.field_key) + '"' + req + cls + '><option value="">請選擇</option>' +
            opts.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
        case 'multiselect':
          var arr = Array.isArray(v) ? v : [];
          arr.forEach(function (o) { if (opts.indexOf(o) < 0) opts.push(o); });
          return '<div class="multi" id="' + id + '" data-k="' + esc(f.field_key) + '" data-multi="1">' +
            (opts.length ? opts.map(function (o) {
              return '<label><input type="checkbox" value="' + esc(o) + '"' + (arr.indexOf(o) >= 0 ? ' checked' : '') + '> ' + esc(o) + '</label>';
            }).join('') : '<span class="muted">（請到系統設定新增「' + esc(f.options_category || '') + '」的選項）</span>') + '</div>';
        case 'checkbox':
          return '<label class="chk"><input type="checkbox" id="' + id + '" data-k="' + esc(f.field_key) + '"' + (v ? ' checked' : '') + '> 是</label>';
        default:
          var t = { tel: 'tel', number: 'number', date: 'date' }[f.field_type] || 'text';
          return '<input type="' + t + '" id="' + id + '" data-k="' + esc(f.field_key) + '" value="' + esc(v) + '"' + req + cls +
            (t === 'tel' ? ' inputmode="tel"' : '') + '>';
      }
    },

    // 從輸入欄位取值
    read: function (el) {
      if (el.dataset.multi) {
        return Array.prototype.map.call(el.querySelectorAll('input:checked'), function (i) { return i.value; });
      }
      if (el.type === 'checkbox') return el.checked;
      if (el.type === 'number') return el.value === '' ? null : Number(el.value);
      return el.value.trim();
    },

    // 把一組 { 欄位代號: 值 } 轉成 cases 資料表的一列
    toRow: function (vals, base) {
      var row = { data: Object.assign({}, (base && base.data) || {}) };
      Object.keys(vals).forEach(function (k) {
        if (k === 'name') row.name = vals[k];
        else if (k === 'status') row.status = vals[k] || '服務中';
        else if (vals[k] === '' || vals[k] == null || (Array.isArray(vals[k]) && !vals[k].length)) delete row.data[k];
        else row.data[k] = vals[k];
      });
      return row;
    }
  };
})();
