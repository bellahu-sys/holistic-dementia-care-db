/*
 * 全人關懷失智社區服務據點 雲端系統：頁面清單（全站唯一的名稱／說明／顏色／分區來源）
 */
window.LZ_REGISTRY = {

  /* ===== 零、系統設定 ===== */
  site: {
    brand: '全人關懷失智社區服務據點 ｜ 雲端系統',
    storePrefix: 'hd',
    reminders: false,
    logout: true,
    memo: true,
    goalTips: true,
    zoom: 0.8
  },

  /* ===== 一、各區塊的顏色（活力暖橘主題・高辨識鮮明分區色） ===== */
  colors: {
    case:    { main: '#0d9488', dark: '#0f766e', bg: '#f0fdfa', border: '#99f6e4', badgeBg: '#ccfbf1', badgeText: '#115e59', hotBg: '#e6fffa', hotBorder: '#5eead4', tint: '#ffffff' },
    service: { main: '#ea580c', dark: '#c2410c', bg: '#fff7ed', border: '#fed7aa', badgeBg: '#ffedd5', badgeText: '#9a3412', hotBg: '#ffedd5', hotBorder: '#fdba74', tint: '#ffffff' },
    admin:   { main: '#ca8a04', dark: '#a16207', bg: '#fefce8', border: '#fde047', badgeBg: '#fef9c3', badgeText: '#854d0e', hotBg: '#fef9c3', hotBorder: '#facc15', tint: '#ffffff' },
    course:  { main: '#2563eb', dark: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe', badgeBg: '#dbeafe', badgeText: '#1e40af', hotBg: '#dbeafe', hotBorder: '#93c5fd', tint: '#ffffff' },
    staff:   { main: '#0284c7', dark: '#0369a1', bg: '#f0f9ff', border: '#bae6fd', badgeBg: '#e0f2fe', badgeText: '#075985', hotBg: '#e0f2fe', hotBorder: '#7dd3fc', tint: '#ffffff' },
    fund:    { main: '#e11d48', dark: '#be123c', bg: '#fff1f2', border: '#fecdd3', badgeBg: '#ffe4e6', badgeText: '#9f1239', hotBg: '#ffe4e6', hotBorder: '#fda4af', tint: '#ffffff' },
    share:   { main: '#7c3aed', dark: '#6d28d9', bg: '#f5f3ff', border: '#ddd6fe', badgeBg: '#ede9fe', badgeText: '#5b21b6', hotBg: '#ede9fe', hotBorder: '#c4b5fd', tint: '#ffffff' },
    system:  { main: '#475569', dark: '#334155', bg: '#f8fafc', border: '#cbd5e1', badgeBg: '#e2e8f0', badgeText: '#334155', hotBg: '#f1f5f9', hotBorder: '#94a3b8', tint: '#ffffff' },
  },

  /* ===== 二、每一頁的名稱與說明 ===== */
  pages: {
    lessonPlan: { file: '課程教案規畫.html', desc: '依每日作息時段與週課表卡片呈現各堂課程方向，點擊任一堂課卡面即可記錄開課前的課程規畫、流程構想、材料清單與靈感筆記，即時存入雲端。', badge: '課前規畫・卡片筆記', hot: true },
    weekly:   { file: '四季週課表總覽.html', desc: '依 08:30–16:30 作息規劃 Q1–Q4 每季主題與週課表，可存多個版本切換、指定正式版、存為預設值，並列印申請書／核銷格式或海報版課表。', badge: '版本切換・列印海報', hot: true },
    calendar: { file: '年度課程安排行事曆.html', desc: '1–12 月跨月拖曳排課、上午／下午認知促進常態課一鍵鋪設、調課停課、右鍵貼上，以及各計畫排定日期總覽與一鍵複製。', badge: '課程安排・可分享唯讀', share: true },
    budget:   { file: '經費預算表.html', desc: '依辦公日曆計算服務天數，填寫申請書的經費需求表與經費概算表，自動核對兩表與認知促進上限，即時存入雲端。', badge: '申請用・雲端即時儲存' },
    actual:   { file: '經費實支.html', desc: '記錄人事費、業務費、管理費與認知促進模組的實際支出，修改後自動存入雲端，並記錄修改人員。', badge: '實支・雲端即時儲存' },
    equip:    { file: '設備材料.html', desc: '列出設備費（≥1萬元）與材料費（＜1萬元），標記優先購買等級並勾選列入計算，即時同步雲端。', badge: '採購試算・雲端即時儲存' },
    capacity: { file: '服務量能記錄.html', desc: '每日登錄各時段出席人次，依 115 年須知自動試算服務費與照顧者課程費，並控管每月可動用的業務費。', badge: '服務費試算・雲端即時儲存', hot: true },
    lecture:  { file: '講師鐘點費試算.html', desc: '依每週請講師的時段數試算鐘點費（每週、每月、全年），對照服務費收入與延緩失能模組上限，附 115 年須知規定摘要，可列印給主管。', badge: '鐘點費試算・可列印' },
    audit:    { file: '資料修改紀錄.html', desc: '所有頁面的新增、修改、刪除都由資料庫自動記錄：誰、什麼時候、改了哪一頁、改前改後的內容，可依日期、頁面、修改人查詢。', badge: '稽核紀錄・自動記錄' },
    shares:   { file: '分享連結管理.html', desc: '產生給老闆或其他人看的唯讀連結（不用登入、只能看不能改），一張表列出分享了哪些頁面、給了誰、開啟幾次，可隨時停用或刪除。', badge: '唯讀分享・隨時可停用' },
    ledger:   { file: '核銷支出記帳.html', desc: '依市府核銷表格式每日記帳：人事費、業務費、管理費、認知促進模組分欄，自動加總核定經費、累計支用與剩餘，可匯出 Excel、列印，即時存入雲端。', badge: '核銷記帳・雲端即時儲存', hot: true },
    backup:   { file: '資料匯出匯入.html', desc: '一鍵把全部資料匯出成 Excel 與備份檔，可指定存放資料夾；也能用備份檔還原資料（還原前自動先備份目前資料）。', badge: '備份還原・交接用' },
    settings: { file: '系統設定.html', desc: '維護據點基本資料，以及各頁下拉選單的選項（性別、失智程度、轉介來源、課程類別…），在畫面上就能增減、排序、停用。', badge: '下拉選項・不用改程式' },
    cases:    { file: '個案資料.html', desc: '個案名單與完整資料，可搜尋、依狀態篩選；手機版用卡片顯示、電話可直接撥打，可自己勾選要顯示的欄位。修改後自動存入雲端。', badge: '個案管理・手機可用', hot: true },
    caseAdd:  { file: '個案快速新增.html', desc: '只填常用欄位、大字大按鈕，手機也好填；會檢查是否已有相同姓名或身分證字號。', badge: '手機快速登錄' },
    caseFields: { file: '個案欄位設定.html', desc: '個案資料要有哪些欄位、分在哪個群組、哪些出現在列表與快速新增，都在這裡調整，不用改程式。', badge: '欄位自訂' },
    lessons:  { file: '教案資料庫.html', desc: '隨手記活動靈感、撰寫完整教案（目標、材料、流程、分級調整、安全注意），可搜尋與依類別篩選、列印教案，並記錄每次執行的長輩反應與改進。', badge: '教案・靈感速記' },
    sources:  { file: '素材收集.html', desc: '看到好的 YouTube、短影音或網頁，貼上連結（手機可直接從 App 分享過來）就能存進素材庫，依課程與活動類型分類、寫下用途，一鍵轉成教案靈感。', badge: '影片素材・手機分享' },
    elderContest: { file: '樂齡競賽與活動.html', desc: '彙整適合據點長輩參加的外部競賽（如樂齡盃 AI 製圖／影音）、展演與活動海報、報名時程與準備進度，即時存入雲端。', badge: '賽事海報・報名追蹤', hot: true },
    groupPlan:   { file: '團體活動設計.html', desc: '依社工團體工作格式設計團體：團體概述與運作特質、各次團體目標、每次的活動流程與時間，可多份設計、複製、自動核對時間，列印成範本格式，即時存入雲端。', badge: '團體設計・雲端即時儲存' },
    groupDesign: { file: '團體活動設計範本.html', desc: '固定保留的團體工作設計參考範本（身心障礙兒少表意參與團體），只供參考與列印，可一鍵帶入「團體活動設計」當作起點。', badge: '參考範本・不可修改' },
    memo:     { file: '備忘錄.html', desc: '隨時記下到期通知、工作任務與靈感；重要事項到期時導覽列「備忘錄」按鈕會閃爍，點按鈕就能快速新增，也能在手機通知列提醒與常駐快速記事。即時存入雲端。', badge: '隨手記・到期提醒', hot: true },
    rules:    { file: '規則說明.html', desc: '平時想到的教室規則與上課規範隨手記下，分類、排序、標記草稿或定稿；據點開始運作後一次列印成大字版，向長輩與家屬說明。即時存入雲端。', badge: '規則記錄・大字列印' },
    photos:   { file: '活動照片.html', desc: '每次活動一筆紀錄，可放多張照片：一般活動照貼 Dropbox 分享連結，拍到長輩的照片自動壓縮後存到私人空間（要登入才看得到）；可選日期範圍，一頁 2／4／6 張列印成果照片。', badge: '照片紀錄・可列印' },
    goals:    { file: '據點目標.html', desc: '在職訓練講義《超高齡化社會下的關懷據點發展》整理：據點 1.0→2.0、四大趨勢、失智據點轉譯、週課表逐堂對照、AI 銀髮好物設計教案與排課前五問。', badge: '排課依據・時時提醒', hot: true },
    handover: { file: '交接打包.html', desc: '一鍵把目前所有頁面與資料打包成「本機版」壓縮檔，交給接手的人在自己電腦使用，不需要 Supabase、GitHub 帳號。', badge: '交接用・本機版' },
  },

  /* ===== 三、首頁區塊與分頁 ===== */
  sections: [
    {
      key: 'case', title: '一、個案與照顧者', short: '個案與照顧者', tag: '翡翠綠專區',
      plan: '個案基本資料、失智程度與評估結果、照顧者資料、轉介與追蹤。',
      tabs: [ { key: 'main', title: '', items: [
        'cases',
        'caseAdd',
        'caseFields',
      ] } ]
    },
    {
      key: 'service', title: '二、服務與評估記錄', short: '服務與評估記錄', tag: '琥珀橘專區',
      plan: '每日服務與出席、電話問安、健康管理、前後測評估、安全看視與事件記錄。',
      tabs: [ { key: 'main', title: '', items: [] } ]
    },
    {
      key: 'admin', title: '三、行政與記錄', short: '行政與記錄', tag: '向日金黃專區',
      plan: '據點規則、行政事項與各類記錄。',
      tabs: [ { key: 'main', title: '', items: [
        'memo',
        'rules',
      ] } ]
    },
    {
      key: 'course', title: '四、課程與活動', short: '課程與活動', tag: '晴海藍專區',
      tabs: [ { key: 'main', title: '', items: [
        'goals',
        'lessonPlan',
        'calendar',
        'weekly',
        'lessons',
        'sources',
        'elderContest',
        'groupPlan',
        'groupDesign',
        'photos',
      ] } ]
    },
    {
      key: 'staff', title: '五、人員與志工', short: '人員與志工', tag: '天青藍專區',
      plan: '工作人員、志工、講師資料與出勤時數。',
      tabs: [ { key: 'main', title: '', items: [] } ]
    },
    {
      key: 'fund', title: '六、經費與核銷', short: '經費與核銷', tag: '珊瑚玫紅專區',
      tabs: [ { key: 'main', title: '', items: [
        'budget',
        'actual',
        'equip',
        'capacity',
        'lecture',
        'ledger',
      ] } ]
    },
    {
      key: 'share', title: '七、分享連結', short: '分享連結', tag: '薰衣紫專區',
      plan: '唯讀分享連結的建立與管理。',
      tabs: [ { key: 'main', title: '', items: [
        'shares',
      ] } ]
    },
    {
      key: 'system', title: '八、報表與系統', short: '報表與系統', tag: '石板灰專區',
      plan: '政府報表、統計分析、資料修改紀錄與系統設定。',
      tabs: [ { key: 'main', title: '', items: [
        'audit',
        'backup',
        'settings',
        'handover',
      ] } ]
    },
  ],

  /* ===== 四、第二列「快速切換」分組 ===== */
  quick: [
    { key: 'case', title: '個案與照顧者', from: ['case'] },
    { key: 'admin', title: '行政與記錄', from: ['admin'] },
    { key: 'course', title: '課程與活動', from: ['course'] },
    { key: 'fund', title: '經費與核銷', from: ['fund'] },
    { key: 'share', title: '分享連結', from: ['share'] },
    { key: 'system', title: '報表與系統', from: ['system'] }
  ]
};

/* ===== 讀取清單的小工具 ===== */
(function (R) {
  'use strict';

  (function () {
    var z = Number(R.site && R.site.zoom);
    if (!z || z === 1 || document.getElementById('lz-zoom-style')) return;
    var s = document.createElement('style');
    s.id = 'lz-zoom-style';
    s.textContent = '@media screen and (min-width:761px){html{zoom:' + z + '}}';
    (document.head || document.documentElement).appendChild(s);
  })();

  R.resolve = function (item) {
    var o = (typeof item === 'string') ? { page: item } : item;
    var p = R.pages[o.page];
    if (!p) return null;
    var name = String(p.file).replace(/\.html$/i, '');
    return {
      key: o.page, file: p.file, name: name,
      short: name,
      desc: o.desc != null ? o.desc : p.desc,
      badge: o.badge != null ? o.badge : p.badge,
      hot: o.hot != null ? !!o.hot : !!p.hot,
      variant: o.variant || p.variant || '',
      homeHidden: !!p.homeHidden
    };
  };

  R.fileIndex = function () {
    var out = [], seen = {};
    R.sections.forEach(function (s) {
      s.tabs.forEach(function (t) {
        if (t.navHide) return;
        t.items.forEach(function (it) {
          var r = R.resolve(it);
          if (!r || seen[r.file]) return;
          seen[r.file] = 1;
          out.push({ file: r.file, name: r.name, where: (s.short || s.title) + (t.title ? '／' + t.title : ''), desc: r.desc || '' });
        });
      });
    });
    Object.keys(R.pages).forEach(function (k) {
      var r = R.resolve(k);
      if (r && !seen[r.file]) { seen[r.file] = 1; out.push({ file: r.file, name: r.name, where: '（未放在首頁）', desc: r.desc || '' }); }
    });
    return out;
  };

  R.sharePages = function () {
    return Object.keys(R.pages).filter(function (k) { return R.pages[k].share; }).map(function (k) { return R.resolve(k); });
  };

  R.section = function (key) {
    for (var i = 0; i < R.sections.length; i++) if (R.sections[i].key === key) return R.sections[i];
    return null;
  };

  R.navZones = function () {
    return R.sections.map(function (s) {
      return {
        key: s.key, label: s.short || s.title, color: R.colors[s.key],
        cols: s.tabs.filter(function (t) { return !t.navHide; }).map(function (t) {
          return { title: t.title, items: t.items.map(R.resolve).filter(Boolean) };
        }).filter(function (c) { return c.items.length; })
      };
    }).filter(function (z) { return z.cols.length; });
  };

  R.quickGroups = function () {
    return R.quick.map(function (g) {
      var items = [], seen = {}, secs = [];
      g.from.forEach(function (f) {
        var parts = String(f).split(':'), s = R.section(parts[0]);
        if (!s) return;
        if (secs.indexOf(s.key) < 0) secs.push(s.key);
        s.tabs.forEach(function (t) {
          if (parts[1] ? t.key !== parts[1] : t.navHide) return;
          t.items.forEach(function (it) {
            var r = R.resolve(it);
            if (!r || seen[r.file]) return;
            seen[r.file] = 1; r.section = s.key; items.push(r);
          });
        });
      });
      return { key: g.key, label: g.title, sections: secs, color: R.colors[secs[0]], items: items };
    }).filter(function (g) { return g.items.length; });
  };
})(window.LZ_REGISTRY);
