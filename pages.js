/*
 * 全人關懷失智社區服務據點 雲端系統：頁面清單（全站唯一的名稱／說明／顏色／分區來源）
 * （與老庄社區據點系統同一套寫法）
 *
 * 要改標籤、說明、顏色、頁面歸屬或新增頁面，只要改這個檔案：
 *   首頁卡片、上方導覽列下拉選單、第二列快速切換列，都會自動跟著變。
 *
 * 零、site    ：系統名稱、瀏覽器暫存前綴（與老庄分開，避免同網域互相干擾）
 * 一、colors  ：各區塊的顏色（首頁區塊與快速切換列共用）
 * 二、pages   ：每一頁的檔名與說明
 *                file  = 真實檔名
 *                name  = 頁面名稱，一律等於檔名（不含 .html）；首頁卡片、導覽列、
 *                        頁面大標題、瀏覽器分頁都用這個名稱，請勿另取別名
 *                desc／badge = 首頁卡片說明與標籤
 *                share = true 表示此頁可產生「唯讀分享連結」（會出現在分享連結管理的頁面選單）
 *                        頁面本身也要支援唯讀檢視（載入 share.js），資料庫也要有對應的分享讀取函式
 * 三、sections：首頁區塊與分頁，決定首頁卡片排列，也決定導覽列下拉選單內容
 *                項目可寫頁面代號，或 { page: '代號', desc/badge: '此處專用文字' } 覆寫說明（名稱不可覆寫）
 *                navHide: true 的分頁不會出現在導覽列（只是首頁的篩選檢視）
 *                plan：此區還沒有頁面時，首頁顯示的規劃說明
 * 四、quick   ：第二列快速切換列的分組（from 指定來源區塊或分頁，名稱自動帶入）
 *
 * 新增頁面的步驟：
 *   1. 在 pages 加一行（代號: { file, desc, badge }）
 *   2. 把代號放進 sections 對應區塊的 items
 *   3. 新頁面 </head> 前加入：<script src="pages.js"></script> 與 <script src="nav.js" defer></script>
 */
window.LZ_REGISTRY = {

  /* ===== 零、系統設定 ===== */
  site: {
    brand: '全人關懷失智社區服務據點 ｜ 雲端系統',
    storePrefix: 'hd',        // 瀏覽器暫存名稱前綴
    reminders: false,         // 共用提醒中心（reminders.js）尚未建立，先不顯示「提醒」按鈕
    logout: true,             // 導覽列顯示「登出」（本系統使用帳號密碼登入）
    memo: true,               // 導覽列顯示「備忘錄」按鈕（memo.js）：到期閃爍、快速新增、手機通知
    goalTips: true,           // 課程與活動區的頁面顯示「據點目標提醒」（goal-tips.js）
    zoom: 0.8                 // 電腦版畫面預設縮放比例（1 = 100%、0.8 = 80%）；手機與列印不受影響
  },

  /* ===== 一、各區塊的顏色（低彩度同色系；main 用於色點、上緣細線與按鈕） ===== */
  colors: {
    case:    { main: '#3f7d6e', dark: '#2f5f54', bg: '#eef5f2', border: '#d3e4dd', badgeBg: '#e3efea', badgeText: '#2f5f54', hotBg: '#f4f9f7', hotBorder: '#a9cbbf', tint: '#ffffff' },
    service: { main: '#b7793a', dark: '#8a5a2a', bg: '#f8f1e7', border: '#ead9c2', badgeBg: '#f3e6d4', badgeText: '#8a5a2a', hotBg: '#fbf6ef', hotBorder: '#d9b88f', tint: '#ffffff' },
    admin:   { main: '#6f7438', dark: '#53572a', bg: '#f3f4ea', border: '#dcdec8', badgeBg: '#e9ebd9', badgeText: '#53572a', hotBg: '#f8f9f1', hotBorder: '#b9bd8e', tint: '#ffffff' },
    course:  { main: '#5b6aa8', dark: '#444f82', bg: '#eff0f7', border: '#d6d9ea', badgeBg: '#e4e6f2', badgeText: '#444f82', hotBg: '#f5f6fb', hotBorder: '#aab1d4', tint: '#ffffff' },
    staff:   { main: '#4a86a8', dark: '#366581', bg: '#edf4f8', border: '#d1e2ec', badgeBg: '#e1edf4', badgeText: '#366581', hotBg: '#f4f8fb', hotBorder: '#a3c4d7', tint: '#ffffff' },
    fund:    { main: '#a8556a', dark: '#824052', bg: '#f8eef1', border: '#ead4da', badgeBg: '#f2e2e7', badgeText: '#824052', hotBg: '#fbf5f7', hotBorder: '#d4a5b2', tint: '#ffffff' },
    share:   { main: '#7d6a9e', dark: '#5f5079', bg: '#f2eff7', border: '#ddd6e9', badgeBg: '#e9e4f1', badgeText: '#5f5079', hotBg: '#f7f5fa', hotBorder: '#bcb0d2', tint: '#ffffff' },
    system:  { main: '#6b7280', dark: '#4b5160', bg: '#f1f1f0', border: '#dedcd6', badgeBg: '#e8e7e3', badgeText: '#4b5160', hotBg: '#f6f6f4', hotBorder: '#b8b6ae', tint: '#ffffff' },
  },

  /* ===== 二、每一頁的名稱與說明 ===== */
  pages: {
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
    groupPlan:   { file: '團體活動設計.html', desc: '依社工團體工作格式設計團體：團體概述與運作特質、各次團體目標、每次的活動流程與時間，可多份設計、複製、自動核對時間，列印成範本格式，即時存入雲端。', badge: '團體設計・雲端即時儲存' },
    groupDesign: { file: '團體活動設計範本.html', desc: '固定保留的團體工作設計參考範本（身心障礙兒少表意參與團體），只供參考與列印，可一鍵帶入「團體活動設計」當作起點。', badge: '參考範本・不可修改' },
    memo:     { file: '備忘錄.html', desc: '隨時記下到期通知、工作任務與靈感；重要事項到期時導覽列「備忘錄」按鈕會閃爍，點按鈕就能快速新增，也能在手機通知列提醒與常駐快速記事。即時存入雲端。', badge: '隨手記・到期提醒', hot: true },
    rules:    { file: '規則說明.html', desc: '平時想到的教室規則與上課規範隨手記下，分類、排序、標記草稿或定稿；據點開始運作後一次列印成大字版，向長輩與家屬說明。即時存入雲端。', badge: '規則記錄・大字列印' },
    photos:   { file: '活動照片.html', desc: '每次活動一筆紀錄，可放多張照片：一般活動照貼 Dropbox 分享連結，拍到長輩的照片自動壓縮後存到私人空間（要登入才看得到）；可選日期範圍，一頁 2／4／6 張列印成果照片。', badge: '照片紀錄・可列印' },
    goals:    { file: '據點目標.html', desc: '在職訓練講義《超高齡化社會下的關懷據點發展》整理：據點 1.0→2.0、四大趨勢、失智據點轉譯、週課表逐堂對照、AI 銀髮好物設計教案與排課前五問。', badge: '排課依據・時時提醒', hot: true },
    handover: { file: '交接打包.html', desc: '一鍵把目前所有頁面與資料打包成「本機版」壓縮檔，交給接手的人在自己電腦使用，不需要 Supabase、GitHub 帳號。', badge: '交接用・本機版' },
  },

  /* ===== 三、首頁區塊與分頁（也是導覽列下拉選單的來源） ===== */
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
      key: 'admin', title: '二、行政與記錄', short: '行政與記錄', tag: '橄欖綠專區',
      plan: '據點規則、行政事項與各類記錄。',
      tabs: [ { key: 'main', title: '', items: [
        'memo',
        'rules',
      ] } ]
    },
    {
      key: 'course', title: '三、課程與活動', short: '課程與活動', tag: '靛紫藍專區',
      tabs: [ { key: 'main', title: '', items: [
        'goals',
        'calendar',
        'weekly',
        'lessons',
        'sources',
        'groupPlan',
        'groupDesign',
        'photos',
      ] } ]
    },
    {
      key: 'staff', title: '四、人員與志工', short: '人員與志工', tag: '天青藍專區',
      plan: '工作人員、志工、講師資料與出勤時數。',
      tabs: [ { key: 'main', title: '', items: [] } ]
    },
    {
      key: 'fund', title: '五、經費與核銷', short: '經費與核銷', tag: '玫瑰酒紅專區',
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
      key: 'share', title: '六、分享連結', short: '分享連結', tag: '葡萄紫專區',
      plan: '唯讀分享連結的建立與管理。',
      tabs: [ { key: 'main', title: '', items: [
        'shares',
      ] } ]
    },
    {
      key: 'system', title: '七、報表與系統', short: '報表與系統', tag: '石板灰專區',
      plan: '政府報表、統計分析、資料修改紀錄與系統設定。',
      tabs: [ { key: 'main', title: '', items: [
        'audit',
        'backup',
        'settings',
        'handover',
      ] } ]
    },
  ],

  /* ===== 四、第二列「快速切換」分組（還沒有頁面的區塊不必列） ===== */
  quick: [
    { key: 'case', title: '個案與照顧者', from: ['case'] },
    { key: 'admin', title: '行政與記錄', from: ['admin'] },
    { key: 'course', title: '課程與活動', from: ['course'] },
    { key: 'fund', title: '經費與核銷', from: ['fund'] },
    { key: 'share', title: '分享連結', from: ['share'] },
    { key: 'system', title: '報表與系統', from: ['system'] }
  ]
};

/* ===== 以下是讀取上面清單的小工具（一般不用改；與老庄版相同，另加：空區塊不進導覽列） ===== */
(function (R) {
  'use strict';

  // 全站畫面縮放：依 site.zoom 設定，只套用在電腦螢幕（寬度大於 760px），手機與列印維持原尺寸
  (function () {
    var z = Number(R.site && R.site.zoom);
    if (!z || z === 1 || document.getElementById('lz-zoom-style')) return;
    var s = document.createElement('style');
    s.id = 'lz-zoom-style';
    s.textContent = '@media screen and (min-width:761px){html{zoom:' + z + '}}';
    (document.head || document.documentElement).appendChild(s);
  })();

  // 把清單裡的一個項目（頁面代號或覆寫物件）整理成完整資料
  R.resolve = function (item) {
    var o = (typeof item === 'string') ? { page: item } : item;
    var p = R.pages[o.page];
    if (!p) return null;
    var name = String(p.file).replace(/\.html$/i, '');   // 名稱一律等於檔名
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

  // 檔名對照表：每一頁在首頁哪個區塊／分頁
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

  // 可產生唯讀分享連結的頁面（pages 裡標 share: true 的）
  R.sharePages = function () {
    return Object.keys(R.pages).filter(function (k) { return R.pages[k].share; }).map(function (k) { return R.resolve(k); });
  };

  R.section = function (key) {
    for (var i = 0; i < R.sections.length; i++) if (R.sections[i].key === key) return R.sections[i];
    return null;
  };

  // 上方導覽列下拉選單：每個區塊一個選單，每個（未隱藏的）分頁一欄；沒有頁面的區塊不顯示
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

  // 第二列快速切換：依 quick 設定組成；每個項目帶著來源區塊（顏色用）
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
