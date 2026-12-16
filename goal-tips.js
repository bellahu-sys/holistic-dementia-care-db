/*
 * 全人關懷失智社區服務據點：據點目標提醒（課程規劃時的思考提醒）
 * 由 nav.js 在「課程與活動」區的頁面自動載入，在導覽列下方顯示一則提醒，可換一則、可隱藏。
 * 提醒內容整理自在職訓練講義《超高齡化社會下的關懷據點發展》與《共生社區理念融入社區關懷照顧據點之策略》，完整內容請看 據點目標.html。
 * 要增減提醒，只改下面的 TIPS；整站關閉請在 pages.js 的 site 加上 goalTips: false。
 */
(function () {
  'use strict';
  if (window.LZ_GOALS) return;

  var TIPS = [
    '長者不是受助者，是社區資產：這堂課長輩可以「教」別人什麼、「貢獻」什麼？',
    '這堂課偏「被動關懷」還是「主動預防」？能不能往右再推一步？',
    '避免課程同質化（摺紙、量血壓）：加入一點挑戰性、科技感或技術傳承。',
    '身、心、社、靈：這堂課照顧到全人的哪一面？靈性與生命意義有沒有被看見？',
    '今天有沒有讓長輩說出一段自己的生命故事？可以用 AI 幫忙保存下來。',
    '數位近用：長輩今天有沒有接觸一次手機、視訊或 AI？（防詐騙也算）',
    '男性長輩會想來嗎？試試任務型、技術型的活動（木工、咖啡、文史導覽）。',
    '照顧者也是服務對象：這堂課有沒有家屬可以一起參與或帶回家練習的部分？',
    '成果能不能走出據點？展示、送給家人、義賣，讓長輩成為服務提供者。',
    '能結合 10 分鐘生活圈的資源嗎？藥局、診所、學校、教會、在地商家。',
    '營養與肌少症：共餐和點心能不能成為課程的一部分（高蛋白、家鄉菜主廚）？',
    '全齡共融：能不能邀請孩子、學生或身心障礙朋友一起來上這堂課？',
    '行政減壓：這堂課的照片與紀錄，能不能用 AI 整理成活動紀錄、成果報告初稿？',
    '個資提醒：用 AI 時只用代號，不貼長輩全名、身分證、病歷與清楚的臉部照片。',
    '3 個月、6 個月、1 年後，這門課要看見長輩哪些改變？要怎麼記錄？',
    '分層任務：同一個活動有沒有高、中、低三種做法，讓每個人都進得來、一起完成同一個目標？',
    '不用語言也能參與嗎？聲音、氣味、觸感、動作，給認知或語言退化的長輩一條路。',
    '今天誰是小主人？讓被照顧的長輩當一次點名官、茶水招待、說書人或指揮。',
    '長輩坐不住、一直走動時，先想「他在找什麼」：給一件可以走動的小任務，比請他坐下更好。',
    '幫忙前先問「需要我幫忙嗎？」幫太多會讓長輩覺得沒尊嚴（替代式照顧 vs 賦權式支持）。',
    '照顧者也需要喘息：陪同上課時有人分擔他的目光，他可以在靜心角休息一下。',
    '有沒有看得到、卻進不來的長輩？獨居、身障、雙老家庭，下一步怎麼邀請他？',
    '高對比、大字、圖像化：視力退化和失智長輩看得清楚這堂課的材料與標示嗎？'
  ];

  var KEY = 'hd_goal_tip_hide';
  var idx = Math.floor(Math.random() * TIPS.length);

  window.LZ_GOALS = { tips: TIPS };

  function mount() {
    var root = document.getElementById('lz-nav');
    if (!root || document.getElementById('lz-goal')) return;
    try { if (sessionStorage.getItem(KEY) === '1') return; } catch (e) {}

    var css = document.createElement('style');
    css.textContent = [
      '#lz-goal{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:6px 20px;background:#f8f1e7;border-bottom:1px solid #ead9c2;font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif;font-size:15px;color:#2b2a28}',
      '#lz-goal b{background:#f3e6d4;color:#8a5a2a;border:1px solid #d9b88f;padding:1px 10px;border-radius:999px;font-size:13px;white-space:nowrap}',
      '#lz-goal .lz-goal-text{flex:1 1 320px;line-height:1.5}',
      '#lz-goal button,#lz-goal a{font-size:14px;font-weight:bold;border:1px solid #d9b88f;background:#fff;color:#8a5a2a;border-radius:6px;padding:3px 10px;cursor:pointer;text-decoration:none;white-space:nowrap;transition:background .15s}',
      '#lz-goal button:hover,#lz-goal a:hover{background:#f3e6d4}',
      '@media print{#lz-goal{display:none!important}}'
    ].join('\n');
    document.head.appendChild(css);

    var bar = document.createElement('div');
    bar.id = 'lz-goal';
    var label = document.createElement('b');
    label.textContent = '據點目標提醒';
    var text = document.createElement('span');
    text.className = 'lz-goal-text';
    var next = document.createElement('button');
    next.type = 'button';
    next.textContent = '換一則';
    var all = document.createElement('a');
    all.href = '據點目標.html';
    all.textContent = '看全部目標';
    var hide = document.createElement('button');
    hide.type = 'button';
    hide.textContent = '這次先隱藏';

    function paint() { text.textContent = TIPS[idx]; }
    next.addEventListener('click', function () { idx = (idx + 1) % TIPS.length; paint(); });
    hide.addEventListener('click', function () {
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      bar.parentNode && bar.parentNode.removeChild(bar);
    });

    bar.appendChild(label); bar.appendChild(text); bar.appendChild(next); bar.appendChild(all); bar.appendChild(hide);
    paint();
    root.appendChild(bar);
  }

  if (document.getElementById('lz-nav')) mount();
  else window.addEventListener('lz-nav-ready', mount);
})();
