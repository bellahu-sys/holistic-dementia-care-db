/*
 * 全人關懷失智社區服務據點：手機安裝成 App 用的背景程式（sw.js）
 * 不暫存任何網頁或資料：每次都直接向網路讀取最新版本，資料一樣即時存進 Supabase。
 * 只有在沒有網路、打不開頁面時，顯示「目前沒有網路」的提示。
 * 另外處理備忘錄（reminders.js）的手機通知：點通知或通知上的按鈕，打開 備忘錄.html 對應畫面。
 */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (e) {
  if (e.request.mode !== 'navigate') return;   // 只處理開啟頁面，其他（資料、圖片）照常連網
  e.respondWith(fetch(e.request).catch(function () {
    return new Response(
      '<!DOCTYPE html><html lang="zh-Hant-TW"><head><meta charset="UTF-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>目前沒有網路</title></head>' +
      '<body style="margin:0;font-family:\'Microsoft JhengHei\',sans-serif;background:#eef2f6;color:#1e293b;display:flex;align-items:center;justify-content:center;min-height:100vh">' +
      '<div style="background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:24px;max-width:340px;text-align:center;font-size:18px;line-height:1.6">' +
      '<b style="font-size:20px;color:#2c5e4f">目前沒有網路</b><br>資料都存在雲端，需要連上網路才能使用。<br>' +
      '<button onclick="location.reload()" style="margin-top:14px;font-size:18px;padding:8px 20px;border:0;border-radius:8px;background:#2c5e4f;color:#fff">重新整理</button>' +
      '</div></body></html>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }));
});

/* ========== 備忘錄通知：點一下打開備忘錄 ========== */
self.addEventListener('notificationclick', function (e) {
  var d = e.notification.data || {};
  var url = d.url || '注意事項.html#memo';
  // 通知列快速記錄（reminders.js）：記靈感／記待辦 → 備忘錄.html?quick=idea／task
  if (e.action === 'idea' || e.action === 'task') url = '備忘錄.html?quick=' + e.action;
  else if (e.action === 'due') url = '備忘錄.html?quick=memo';
  else if (e.action === 'add') url = '備忘錄.html?quick=idea';
  else if (e.action === 'open') url = '注意事項.html#memo';
  var keep = e.notification.tag === 'memo-quick';   // 快速記錄通知保留在通知列，下次還能再按
  if (!keep) e.notification.close();
  var target = new URL(url, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      if ('navigate' in w) {
        return w.navigate(target).then(function (nw) { return (nw || w).focus(); })
          .catch(function () { return self.clients.openWindow(target); });
      }
    }
    return self.clients.openWindow(target);
  }));
});
