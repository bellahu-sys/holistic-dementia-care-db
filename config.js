// 全人關懷失智社區服務據點｜連線設定（所有頁面共用，金鑰只在此檔修改）
const SUPABASE_URL = 'https://請填入專案代碼.supabase.co';
const SUPABASE_ANON_KEY = '請填入 Supabase 的 publishable (anon) key';
const STATION_PASSCODE = '請自行設定通行密碼';
const AUTH_KEY = 'dementia_auth';

// 自動同步記憶登入狀態，同一台電腦輸入一次即可通行所有頁面
if (localStorage.getItem(AUTH_KEY) === 'true') {
  sessionStorage.setItem(AUTH_KEY, 'true');
} else if (sessionStorage.getItem(AUTH_KEY) === 'true') {
  localStorage.setItem(AUTH_KEY, 'true');
}
