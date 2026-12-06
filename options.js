/*
 * 全人關懷失智社區服務據點 雲端系統：共用下拉選項（options.js）
 *
 * 用途：各頁的下拉選單（性別、失智程度、轉介來源…）統一從「系統設定」頁維護的
 *       system_options 資料表讀取，以後要增減選項只要到系統設定頁修改，不用改程式。
 * 用法：頁面先載入 config.js 與 supabase-js，再加一行 <script src="options.js"></script>
 *       登入後：
 *         await HDOptions.fill(document.getElementById('gender'), '性別', 目前的值);
 *       或只取文字清單：
 *         const list = await HDOptions.list('性別');   // ['男', '女']
 *       停用的選項不會出現在新選單裡；但舊資料已經用到的值，fill 時仍會保留顯示。
 */
(function () {
  'use strict';
  if (window.HDOptions) return;
  var cache = null;

  async function loadAll() {
    if (cache) return cache;
    var r = await getClient().from('system_options')
      .select('category,label,active,sort_order').order('category').order('sort_order').order('label');
    if (r.error) { console.warn('讀取下拉選項失敗', r.error.message); return {}; }
    cache = {};
    (r.data || []).forEach(function (o) {
      (cache[o.category] = cache[o.category] || []).push(o);
    });
    return cache;
  }

  window.HDOptions = {
    // 某一類的啟用中選項（文字清單）
    list: async function (category) {
      var all = await loadAll();
      return (all[category] || []).filter(function (o) { return o.active; }).map(function (o) { return o.label; });
    },
    // 把選項放進 <select>；current 是這筆資料原本的值
    fill: async function (sel, category, current, placeholder) {
      var items = await this.list(category);
      if (current && items.indexOf(current) < 0) items.push(current);
      sel.innerHTML = '';
      var first = document.createElement('option');
      first.value = ''; first.textContent = placeholder || '請選擇';
      sel.appendChild(first);
      items.forEach(function (t) {
        var o = document.createElement('option');
        o.value = t; o.textContent = t;
        if (t === current) o.selected = true;
        sel.appendChild(o);
      });
    },
    // 系統設定頁修改後，重新讀取
    reload: function () { cache = null; return loadAll(); }
  };
})();
