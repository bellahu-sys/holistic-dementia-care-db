/* 待用素材（全人）：列出「我的素材收藏資料庫」裡用途有「全人」、還沒用過的素材，按「加入」變成教案靈感。
   素材留在原處，這裡只帶標題、連結、筆記，並在素材上記錄「用在哪份教案」。做法和 TRIZ 的 materials-pick.js 相同。
   用到 教案資料庫.html 的 sb、plans、current、pageView、esc、typeOptions、filterType、ensureVisibleInDir、flushPlan、openPlan、renderReview、renderDirectoryBody、renderBoard。 */
window.MatPick = (() => {
  'use strict';
  // 手機只能檢視；本機版沒有連雲端，都不顯示
  if (window.HD_LOCAL || (window.LZ_PHONE && window.LZ_PHONE.on)) return {start() {}};
  const M = Cloud.MAT, USE = '全人', PRE = 'material:', BUCKET = 'game-images';
  const PAGE = 'https://playcraft-lab.github.io/design-db/' + encodeURIComponent('素材收藏.html');
  let list = [], status = 'idle', at = 0, box = null, dlg = null, redraw = null, pics = {};
  const c = () => Cloud.client(M.url, M.key);
  const must = r => { if (r.error) throw r.error; return r.data; };
  const arr = v => Array.isArray(v) ? v : [];
  const web = u => /^https?:\/\//i.test(u || '') ? u : '';
  const yt = u => (String(u).match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/) || [])[1];
  const usedHere = m => m.used.filter(x => x && x.db === USE);
  const fresh = () => list.filter(m => !usedHere(m).length);
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const nameOf = m => m.title || (m.url ? host(m.url) + ' 的' + m.kind : '沒有標題的' + m.kind);
  const linkOf = m => m.url || PAGE + '#m=' + m.id;
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; }

  async function load() {
    if (status === 'loading') return;
    status = 'loading';
    try {
      if (!await Cloud.signedIn(M.url, M.key)) { status = 'login'; list = []; return; }
      let rows = [];
      for (let n = 0; ; n += 1000) {
        const d = must(await c().from('app_settings').select('key,value').like('key', PRE + '%').order('key').range(n, n + 999));
        rows = rows.concat(d); if (d.length < 1000) break;
      }
      list = rows.map(r => { const v = r.value || {}; return {id: r.key.slice(PRE.length), title: String(v.title || ''), url: web(v.url), note: String(v.note || ''), kind: String(v.kind || '網頁'), at: Number(v.at) || 0,
        uses: arr(v.uses).length ? v.uses : [v.use], used: arr(v.used), images: arr(v.images).map(String)}; })
        .filter(m => m.uses.includes(USE)).sort((a, b) => b.at - a.at);
      status = 'ok'; at = Date.now();
    } catch (e) { console.warn(e); status = 'error'; }
    finally { paint(); if (redraw) redraw(); }
  }
  async function covers() {
    const need = list.map(m => m.images[0]).filter(p => p && !pics[p]);
    for (let i = 0; i < need.length; i += 200) must(await c().storage.from(BUCKET).createSignedUrls(need.slice(i, i + 200), 21600)).forEach(x => { if (x.signedUrl) pics[x.path] = x.signedUrl; });
  }
  // 讀最新的一筆再改，不蓋掉素材收藏那邊剛改的內容
  async function setUsed(m, change) {
    const key = PRE + m.id, d = must(await c().from('app_settings').select('value').eq('key', key));
    if (!d.length) throw new Error('這筆素材已經刪除');
    const used = change(arr(d[0].value.used));
    if (!must(await c().from('app_settings').update({value: Object.assign({}, d[0].value, {used})}).eq('key', key).select('key')).length) throw new Error('沒有存成功');
    m.used = used;
  }

  /* ---------- 教案上方的一行提示 ---------- */
  function paint() {
    if (!box) return;
    const n = fresh().length, btn = (t, f, ghost) => el('button', {type: 'button', className: 'small' + (ghost ? ' ghost' : ''), textContent: t, onclick: f});
    box.replaceChildren(...(status === 'login' ? [el('span', {textContent: '登入素材收藏，就能在這裡看到標了「全人」的素材。'}), btn('登入素材收藏', login)]
      : status === 'error' ? [el('span', {textContent: '讀不到素材收藏。'}), btn('再試一次', load, true)]
      : status === 'ok' ? [el('b', {textContent: '待用素材 ' + n + ' 筆'}), btn(n ? '打開來用' : '打開', open, !n)]
      : [el('span', {textContent: '讀取待用素材…'})]));
  }
  async function login() {
    if (await Cloud.ask(M.url, M.key, '登入素材收藏', '用「我的素材收藏資料庫」的帳號和密碼。在這台電腦登入一次就會記住。')) { status = 'idle'; await load(); open(); }
  }

  /* ---------- 挑選視窗 ---------- */
  function open() {
    if (dlg) return;
    const here = pageView === 'plan' && current && current.id ? current : null;
    let tab = 'new', q = '', busy = false, touched = false;
    const dest = el('select', {}, el('option', {value: 'new', textContent: '新增一筆教案靈感'}), here && el('option', {value: 'here', textContent: '加進正在看的教案「' + (here.title || '') + '」'}));
    const cat = el('select', {innerHTML: '<option value="">（先不分類）</option>' + typeOptions(filterType() || '', false)});
    const catL = el('label', {}, '活動類型', cat);
    dest.onchange = () => { catL.style.visibility = dest.value === 'here' ? 'hidden' : ''; };
    const find = el('input', {type: 'search', placeholder: '找標題或筆記'}); find.setAttribute('aria-label', '找標題或筆記');
    const tabs = el('div', {className: 'mp-row'}), msg = el('p', {className: 'mp-msg'}), wrap = el('div'); msg.setAttribute('role', 'status');
    const say = (t, bad, go) => { msg.replaceChildren(t, ...(go ? [' ', el('button', {type: 'button', className: 'small ghost', textContent: '打開這份教案', onclick: () => show(go)})] : [])); msg.style.color = bad ? '#b3261e' : '#2f5f54'; };
    async function show(id) {
      await flushPlan();
      const p = plans.find(x => String(x.id) === String(id));
      if (!p) return say('找不到這份教案，可能已經刪除。', true);
      touched = false; dlg.close(); openPlan(p);
    }
    find.oninput = () => { q = find.value.trim().toLowerCase(); redraw(); };
    dlg = el('dialog', {className: 'mp-dlg'},
      el('div', {className: 'mp-head'}, el('h3', {textContent: '待用素材'}), el('button', {type: 'button', className: 'ghost', textContent: '關閉', onclick: () => dlg.close()})),
      el('div', {className: 'mp-to'}, el('label', {}, '加到哪裡', dest), catL), el('div', {className: 'mp-to'}, tabs, find), msg, wrap);
    dlg.setAttribute('aria-label', '待用素材');
    dlg.addEventListener('close', () => {
      dlg.remove(); dlg = redraw = null;
      if (!touched) return;
      if (pageView === 'plan') renderReview(); else if (pageView === 'board') renderBoard(); else if (pageView === 'dir') renderDirectoryBody();
    });

    async function add(m) {
      if (busy) return;
      const mine = dest.value === 'here', text = ['【素材收藏】' + m.kind, linkOf(m), m.note].filter(Boolean).join('\n');
      if (mine && usedHere(m).some(x => String(x.id) === String(here.id))) return say('這筆已經加進這份教案了。', true);
      busy = true; redraw();
      let undo = null, left = '';
      try {
        let p = here;
        if (mine) {
          await flushPlan();
          const old = here.inspiration || null, put = async v => { must(await sb.from('lesson_plans').update({inspiration: v}).eq('id', here.id).select('id').single()); here.inspiration = v; };
          await put([old, text].filter(Boolean).join('\n\n')); undo = () => put(old);
        } else {
          p = must(await sb.from('lesson_plans').insert({title: nameOf(m).slice(0, 60), status: '靈感', category: cat.value || null, inspiration: text}).select().single());
          undo = async () => { must(await sb.from('lesson_plans').delete().eq('id', p.id)); };
        }
        await setUsed(m, u => u.concat({db: USE, id: String(p.id), name: p.title || '', kind: mine ? '教案' : '靈感', at: Date.now()}));
        if (!mine) { plans.unshift(p); lastPlanId = p.id; ensureVisibleInDir(p.category); }
        touched = true; say(mine ? '已加進「' + p.title + '」的靈感來源。' : '已新增教案靈感「' + p.title + '」。', false, p.id);
      } catch (e) {
        console.warn(e);
        // 素材沒有記錄成功就退回，避免重按後出現兩份
        if (undo) await undo().catch(x => { console.warn(x); left = '教案裡可能已經有這筆，請重新整理確認。'; });
        say('沒有加入，請確認網路後再按一次。' + left, true);
      }
      busy = false; paint(); if (redraw) redraw();
    }
    async function back(m) {
      if (busy) return;
      busy = true; redraw();
      try { await setUsed(m, u => u.filter(x => !x || x.db !== USE)); say('已改回待用。已經寫進教案的內容沒有刪除。'); }
      catch (e) { console.warn(e); say('沒有改成功，請確認網路後再按一次。', true); }
      busy = false; paint(); if (redraw) redraw();
    }
    redraw = () => {
      const a = fresh(), b = list.filter(m => usedHere(m).length), isUsed = tab === 'used';
      tabs.replaceChildren(...[['new', '待用 ' + a.length], ['used', '用過 ' + b.length]].map(([k, t]) => { const x = el('button', {type: 'button', className: 'small' + (tab === k ? '' : ' ghost'), textContent: t, onclick: () => { tab = k; redraw(); }}); x.setAttribute('aria-pressed', String(tab === k)); return x; }));
      const r = (isUsed ? b : a).filter(m => !q || (m.title + '\n' + m.note).toLowerCase().includes(q));
      wrap.replaceChildren(...(r.length ? r.map(m => {
        const y = yt(m.url), src = pics[m.images[0]] || (y ? 'https://i.ytimg.com/vi/' + y + '/hqdefault.jpg' : '');
        return el('div', {className: 'mp-card'}, src ? el('img', {src, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer'}) : el('div', {className: 'mp-no', textContent: m.kind}),
          el('div', {className: 'mp-body'}, el('b', {textContent: nameOf(m)}), m.note && el('p', {textContent: m.note}),
            isUsed && el('p', {textContent: '用在：' + usedHere(m).map(x => '「' + x.name + '」').join('、')}),
            el('div', {className: 'mp-row'}, el('button', {type: 'button', className: 'small', disabled: busy, textContent: isUsed ? '再加入一次' : '加入', onclick: () => add(m)}),
              isUsed && el('button', {type: 'button', className: 'small ghost', textContent: '打開教案', onclick: () => show(usedHere(m).slice(-1)[0].id)}),
              isUsed && el('button', {type: 'button', className: 'small ghost', disabled: busy, textContent: '改回待用', onclick: () => back(m)}),
              el('a', {href: linkOf(m), target: '_blank', rel: 'noopener', textContent: m.url ? '看原本的內容' : '看圖片'}))));
      }) : [el('p', {textContent: q ? '沒有找到，換個字看看。' : isUsed ? '還沒有用過的素材。' : '沒有待用的素材。在素材收藏把用途選成「全人」，就會出現在這裡。'})]));
    };
    document.body.append(dlg); redraw(); dlg.showModal();
    const pull = () => covers().catch(e => console.warn(e)).then(() => { if (redraw) redraw(); });
    if (Date.now() - at > 60000) load().then(pull); else pull();
  }
  // 從素材收藏切回這個分頁時更新；一分鐘最多一次
  document.addEventListener('visibilitychange', () => { if (!document.hidden && status === 'ok' && Date.now() - at > 60000) load(); });
  return {start() { box = document.getElementById('matBar'); box.hidden = false; paint(); load(); }};
})();
