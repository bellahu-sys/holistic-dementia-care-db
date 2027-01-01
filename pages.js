/*
 * 全人關懷失智社區服務據點 雲端系統：頁面清單（全站唯一的名稱／說明／顏色／分區來源）
 */
window.LZ_REGISTRY = {

  /* ===== 零、系統設定 ===== */
  site: {
    brand: '全人關懷失智社區服務據點 ｜ 雲端系統',
    storePrefix: 'hd',
    reminders: true,       // 導覽列「提醒」按鈕＋提醒中心（reminders.js，仿老庄版）
    logout: true,
    memo: false,           // 舊版 memo.js 的「備忘錄」按鈕：已由 reminders.js 取代（備忘錄資料表 memos 不變）
    goalTips: false,   // 2026-12-19 使用者要求全站不顯示「據點目標提醒」條；要恢復改回 true
    zoom: 0.8
  },

  /* ===== 一、各區塊的顏色（據點目標同款・柔霧莫蘭迪護眼色系） ===== */
  colors: {
    case:    { main: '#3f7d6e', dark: '#2f5f54', bg: '#eef5f2', border: '#d3e4dd', badgeBg: '#e3efea', badgeText: '#2f5f54', hotBg: '#f4f9f7', hotBorder: '#a9cbbf', tint: '#ffffff' },
    service: { main: '#b7793a', dark: '#8a5a2a', bg: '#f8f1e7', border: '#ead9c2', badgeBg: '#f3e6d4', badgeText: '#8a5a2a', hotBg: '#fbf6ef', hotBorder: '#d9b88f', tint: '#ffffff' },
    admin:   { main: '#6f7438', dark: '#53572a', bg: '#f3f4ea', border: '#dcdec8', badgeBg: '#e9ebd9', badgeText: '#53572a', hotBg: '#f8f9f1', hotBorder: '#b9bd8e', tint: '#ffffff' },
    course:  { main: '#5b6aa8', dark: '#444f82', bg: '#eff0f7', border: '#d6d9ea', badgeBg: '#e4e6f2', badgeText: '#444f82', hotBg: '#f5f6fb', hotBorder: '#aab1d4', tint: '#ffffff' },
    staff:   { main: '#4a86a8', dark: '#366581', bg: '#edf4f8', border: '#d1e2ec', badgeBg: '#e1edf4', badgeText: '#366581', hotBg: '#f4f8fb', hotBorder: '#a3c4d7', tint: '#ffffff' },
    fund:    { main: '#a8556a', dark: '#824052', bg: '#f8eef1', border: '#ead4da', badgeBg: '#f2e2e7', badgeText: '#824052', hotBg: '#fbf5f7', hotBorder: '#d4a5b2', tint: '#ffffff' },
    share:   { main: '#7d6a9e', dark: '#5f5079', bg: '#f2eff7', border: '#ddd6e9', badgeBg: '#e9e4f1', badgeText: '#5f5079', hotBg: '#f7f5fa', hotBorder: '#bcb0d2', tint: '#ffffff' },
    print:   { main: '#2f7f86', dark: '#225f65', bg: '#eaf4f5', border: '#cbe0e2', badgeBg: '#dceced', badgeText: '#225f65', hotBg: '#f2f8f9', hotBorder: '#98c2c6', tint: '#ffffff' },
    system:  { main: '#6b7280', dark: '#4b5160', bg: '#f1f1f0', border: '#dedcd6', badgeBg: '#e8e7e3', badgeText: '#4b5160', hotBg: '#f6f6f4', hotBorder: '#b8b6ae', tint: '#ffffff' },
  },

  /* ===== 二、每一頁的名稱與說明 ===== */
  pages: {
    lessonPlan: { file: '課程教案規畫.html', desc: '【備課第三步：課前工作台】帶入四季主題或《教案資料庫》教案進行課前準備，上完課記錄長輩反應與修訂重點，一鍵回寫《教案資料庫》並自動記入執行紀錄。', badge: '步驟③・課前備課與檢討', hot: true },
    weekly:   { file: '四季週課表總覽.html', desc: '【備課第一步：定四季主題】規劃 Q1–Q4 每季主題與週課表方向，支援一鍵複製 AI 生成教案指令、送去《課程教案規畫》備課，並列印申請書／核銷或海報版課表。', badge: '步驟①・四季主題與AI指令', hot: true },
    calendar: { file: '年度課程安排行事曆.html', desc: '1–12 月跨月拖曳排課、上午／下午認知促進常態課一鍵鋪設、調課停課、右鍵貼上，以及各計畫排定日期總覽與一鍵複製。', badge: '課程安排・可分享唯讀', share: true },
    budget:   { file: '經費預算表.html', desc: '依辦公日曆計算服務天數，填寫申請書的經費需求表與經費概算表，自動核對兩表與認知促進上限，即時存入雲端。', badge: '申請用・雲端即時儲存' },
    actual:   { file: '經費實支.html', desc: '記錄人事費、業務費、管理費與認知促進模組的實際支出，修改後自動存入雲端，並記錄修改人員。', badge: '實支・雲端即時儲存' },
    equip:    { file: '設備材料.html', desc: '列出設備費（≥1萬元）與材料費（＜1萬元），標記優先購買等級並勾選列入計算，即時同步雲端。', badge: '採購試算・雲端即時儲存' },
    capacity: { file: '服務量能記錄.html', desc: '每日登錄各時段出席人次，依 115 年須知自動試算服務費與照顧者課程費，並控管每月可動用的業務費。', badge: '服務費試算・雲端即時儲存', hot: true },
    lecture:  { file: '講師鐘點費試算.html', desc: '依每週請講師的時段數試算鐘點費（每週、每月、全年），對照服務費收入與延緩失能模組上限，附 115 年須知規定摘要，可列印給主管。', badge: '鐘點費試算・可列印' },
    lyrics:   { file: '歌詞套印.html', desc: '貼上歌詞就自動排成一張 A4 四格，附裁切線、歌名粗體，太長自動印到背面，裁開可發給 4 個人。歌詞存在雲端，下次選歌就能再印。', badge: 'A4 四格・可雙面列印' },
    audit:    { file: '資料修改紀錄.html', desc: '所有頁面的新增、修改、刪除都由資料庫自動記錄：誰、什麼時候、改了哪一頁、改前改後的內容，可依日期、頁面、修改人查詢。', badge: '稽核紀錄・自動記錄' },
    shares:   { file: '分享連結管理.html', desc: '產生給老闆或其他人看的唯讀連結（不用登入、只能看不能改），一張表列出分享了哪些頁面、給了誰、開啟幾次，可隨時停用或刪除。', badge: '唯讀分享・隨時可停用' },
    ledger:   { file: '核銷支出記帳.html', desc: '依市府核銷表格式每日記帳：人事費、業務費、管理費、認知促進模組分欄，自動加總核定經費、累計支用與剩餘，可匯出 Excel、列印，即時存入雲端。', badge: '核銷記帳・雲端即時儲存', hot: true },
    backup:   { file: '資料匯出匯入.html', desc: '一鍵把全部資料匯出成 Excel 與備份檔，可指定存放資料夾；也能用備份檔還原資料（還原前自動先備份目前資料）。', badge: '備份還原・交接用' },
    settings: { file: '系統設定.html', desc: '維護據點基本資料，以及各頁下拉選單的選項（性別、失智程度、轉介來源、課程類別…），在畫面上就能增減、排序、停用。', badge: '下拉選項・不用改程式' },
    cases:    { file: '個案資料.html', desc: '個案名單與完整資料，可搜尋、依狀態篩選；手機版用卡片顯示、電話可直接撥打，可自己勾選要顯示的欄位。修改後自動存入雲端。', badge: '個案管理・手機可用', hot: true },
    caseAdd:  { file: '個案快速新增.html', desc: '只填常用欄位、大字大按鈕，手機也好填；會檢查是否已有相同姓名或身分證字號。', badge: '手機快速登錄' },
    caseFields: { file: '個案欄位設定.html', desc: '個案資料要有哪些欄位、分在哪個群組、哪些出現在列表與快速新增，都在這裡調整，不用改程式。', badge: '欄位自訂' },
    lessons:  { file: '教案資料庫.html', desc: '【備課第二步：素材與定稿總庫】平時收集活動靈感、分類保存完整教案與歷史執行紀錄，隨時可一鍵「帶去課前備課」送進《課程教案規畫》。', badge: '步驟②・素材與定稿總庫', hot: true },
    healthLessons: { file: '健康促進教案資料庫.html', desc: '銀髮健康操、防跌操、椅子操等健康促進教案：貼上 YouTube 連結就能邊看影片邊記錄，記下音樂、BPM、舞步拍數與口令，每個動作可畫火柴人動作圖，列印成教案或大字動作卡。即時存入雲端。', badge: '健康操・防跌操・動作圖' },
    sources:  { file: '素材收集.html', desc: '看到好的 YouTube、短影音或網頁，貼上連結（手機可直接從 App 分享過來）就能存進素材庫，依課程與活動類型分類、寫下用途，一鍵轉成教案靈感。', badge: '影片素材・手機分享' },
    elderContest: { file: '樂齡競賽與活動.html', desc: '彙整適合據點長輩參加的外部競賽（如樂齡盃 AI 製圖／影音）、展演與活動海報、報名時程與準備進度，即時存入雲端。', badge: '賽事海報・報名追蹤', hot: true },
    groupPlan:   { file: '團體活動設計.html', desc: '依社工團體工作格式設計團體：團體概述與運作特質、各次團體目標、每次的活動流程與時間，可多份設計、複製、自動核對時間，列印成範本格式，即時存入雲端。', badge: '團體設計・雲端即時儲存' },
    groupDesign: { file: '團體活動設計範本.html', desc: '固定保留的團體工作設計參考範本（身心障礙兒少表意參與團體），只供參考與列印，可一鍵帶入「團體活動設計」當作起點。', badge: '參考範本・不可修改' },
    memo:     { inHub: true, file: '備忘錄.html', desc: '提醒、工作清單與靈感：每天排今天要做的事，到了指定日期或時間會列入提醒，勾「必辦」導覽列會閃爍直到完成；導覽列可隨時記一筆，手機可在通知列一按就記靈感。即時存入雲端。', badge: '提醒 ＋ 工作清單 ＋ 靈感', hot: true },
    dailyCheck: { inHub: true, file: '工作檢核.html', desc: '每日、每週流程與每月、每季、每年、週期工作的檢核表，工作事項像 Excel 一樣直接輸入，選「提醒」或「必辦」到期前自動跳出提醒。', badge: '工作檢核 ＋ 跳出提醒', hot: true },
    workNotes:  { inHub: true, file: '工作注意事項.html', desc: '代班與請假、開關門與鑰匙、外出上課等據點日常要注意的事，依分類記錄並即時存雲端；可一鍵排進某天的提醒，或複製給代班同事。', badge: '注意事項 ＋ 排進提醒', hot: true },
    reimburseNotes: { inHub: true, file: '核銷注意事項.html', desc: '核銷時想到要注意的事先隨手記下，不分類；像 Excel 表格直接打字，停下來就自動存雲端，可複製貼到 Excel／Word，整理好後再分類。', badge: '核銷筆記 ＋ 自動儲存', hot: true },
    notesHub:   { file: '注意事項.html', desc: '工作檢核、備忘錄、工作注意事項、核銷注意事項集中在同一頁，用上方分頁切換；導覽列「提醒」按鈕也能直接查看所有要做的事。', badge: '工作檢核 ＋ 備忘 ＋ 注意事項', hot: true },
    rules:    { file: '規則說明.html', desc: '平時想到的教室規則與上課規範隨手記下，分類、排序、標記草稿或定稿；據點開始運作後一次列印成大字版，向長輩與家屬說明。即時存入雲端。', badge: '規則記錄・大字列印' },
    photos:   { file: '活動照片.html', desc: '每次活動一筆紀錄，可放多張照片：一般活動照貼 Dropbox 分享連結，拍到長輩的照片自動壓縮後存到私人空間（要登入才看得到）；可選日期範圍，一頁 2／4／6 張列印成果照片。', badge: '照片紀錄・可列印' },
    goals:    { file: '據點目標.html', desc: '在職訓練講義《超高齡化社會下的關懷據點發展》整理：據點 1.0→2.0、四大趨勢、失智據點轉譯、週課表逐堂對照、AI 銀髮好物設計教案與排課前五問。', badge: '排課依據・時時提醒', hot: true },
    aiLog:    { file: 'AI交接紀錄.html', desc: 'Claude、Antigravity 等 AI 輪流修改本系統的進度表與交接鐵律，直接讀取 GitHub 上的交接檔，AI 每次收工更新後自動顯示最新版。', badge: '最新進度・交接鐵律' },
    phoneView: { file: '手機顯示設定.html', desc: '在電腦上勾選手機要看到哪些頁面；手機只能檢視，不會誤改資料。', badge: '手機精簡檢視' },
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
      key: 'admin', title: '三、行政與記錄', short: '行政與記錄', tag: '橄欖綠專區',
      plan: '據點規則、行政事項與各類記錄。',
      tabs: [ { key: 'main', title: '', items: [
        'notesHub',
        'rules',
      ] } ]
    },
    {
      key: 'course', title: '四、課程與活動', short: '課程與活動', tag: '靛紫藍專區',
      tabs: [ { key: 'main', title: '', items: [
        'goals',
        'weekly',
        'calendar',
        'sources',
        'lessons',
        'healthLessons',
        'lessonPlan',
        'groupPlan',
        'groupDesign',
        'elderContest',
        'photos',
      ] } ]
    },
    {
      key: 'staff', title: '五、人員與志工', short: '人員與志工', tag: '天青藍專區',
      plan: '工作人員、志工、講師資料與出勤時數。',
      tabs: [ { key: 'main', title: '', items: [] } ]
    },
    {
      key: 'fund', title: '六、經費與核銷', short: '經費與核銷', tag: '玫瑰酒紅專區',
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
      key: 'share', title: '七、分享連結', short: '分享連結', tag: '葡萄紫專區',
      plan: '唯讀分享連結的建立與管理。',
      tabs: [ { key: 'main', title: '', items: [
        'shares',
      ] } ]
    },
    {
      key: 'print', title: '八、報表套印', short: '報表套印', tag: '湖水綠專區',
      plan: '各種固定格式的列印套版。',
      tabs: [ { key: 'main', title: '', items: [
        'lyrics',
      ] } ]
    },
    {
      key: 'system', title: '九、報表與系統', short: '報表與系統', tag: '石板灰專區',
      plan: '政府報表、統計分析、資料修改紀錄與系統設定。',
      tabs: [ { key: 'main', title: '', items: [
        'audit',
        'backup',
        'settings',
        'phoneView',
        'handover',
        'aiLog',
      ] } ]
    },
  ],

  /* ===== 三之一、注意事項.html 的分頁（也是導覽列「提醒」選單內容） =====
   * key：網址 # 後面的代號（例如 注意事項.html#memo）　page：二、pages 裡的頁面代號
   * 標 inHub: true 的頁面不放首頁，改放在 注意事項.html 的分頁裡 */
  hub: {
    file: '注意事項.html',
    tabs: [
      { key: 'check', page: 'dailyCheck' },
      { key: 'memo', page: 'memo' },
      { key: 'work', page: 'workNotes' },
      { key: 'reimburse', page: 'reimburseNotes' }
    ]
  },

  /* ===== 四、第二列「快速切換」分組 ===== */
  quick: [
    { key: 'case', title: '個案與照顧者', from: ['case'] },
    { key: 'admin', title: '行政與記錄', from: ['admin'] },
    { key: 'course', title: '課程與活動', from: ['course'] },
    { key: 'fund', title: '經費與核銷', from: ['fund'] },
    { key: 'share', title: '分享連結', from: ['share'] },
    { key: 'print', title: '報表套印', from: ['print'] },
    { key: 'system', title: '報表與系統', from: ['system'] }
  ]
};

/* ===== 讀取清單的小工具 ===== */
(function (R) {
  'use strict';

  (function () {
    var z = Number(R.site && R.site.zoom);
    if (!z || z === 1 || document.getElementById('lz-zoom-style')) return;
    // 放在 注意事項.html 分頁（iframe）裡：外層已縮放，由 nav.js 檢查是否需要補縮放，這裡不重複縮小
    var inFrame = false;
    try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
    if (inFrame) return;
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
      if (r && !seen[r.file]) { seen[r.file] = 1; out.push({ file: r.file, name: r.name, where: R.pages[k].inHub ? '行政與記錄／注意事項.html 的分頁' : '（未放在首頁）', desc: r.desc || '' }); }
    });
    return out;
  };

  // 注意事項.html 的分頁清單：[{ key, file, name, desc, url }]
  R.hubTabs = function () {
    var h = R.hub || { file: '注意事項.html', tabs: [] };
    return h.tabs.map(function (t) {
      var r = R.resolve(t.page);
      return r ? { key: t.key, file: r.file, name: r.name, desc: r.desc, url: h.file + '#' + t.key } : null;
    }).filter(Boolean);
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

  // 手機精簡檢視：只留下在「手機顯示設定.html」勾選的頁面
  if (window.LZ_PHONE) window.LZ_PHONE.filter(R);
})(window.LZ_REGISTRY);
