/* =====================================================================
   office-calendar.js　政府行政機關辦公日曆（共用）
   資料來源：行政院人事行政總處「中華民國政府行政機關辦公日曆表」CSV
   資料表：office_calendar、office_calendar_years（見 辦公日曆表.sql）
   需要：config.js 的 getClient()

   在頁面上使用：
     <script src="office-calendar.js"></script>
     await OfficeCalendar.load();                    // 從資料庫讀取
     OfficeCalendar.holiday('2026-09-28')            // → '教師節'（平日放假才有值）
     OfficeCalendar.makeup('2028-02-19')             // → '補行上班'（週末上班才有值）
     OfficeCalendar.hasYear(2027)                    // → true／false
     OfficeCalendar.missingYears('2027-03-01','2028-03-31') // → [2028]
     OfficeCalendar.mountBar(元素, {onChange})        // 放「匯入辦公日曆 CSV」按鈕列
   ===================================================================== */
(function(){
  const DATASET_URL='https://data.gov.tw/dataset/14718';
  const W='日一二三四五六';
  const pad=n=>String(n).padStart(2,'0');
  const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  const roc=y=>(y-1911)+' 年';
  const bars=[];

  const OC={
    hol:{},          // 星期一至五的放假日 { 'YYYY-MM-DD': 名稱 }
    work:{},         // 星期六日的補行上班日 { 'YYYY-MM-DD': 名稱 }
    years:new Set(), // 已匯入的西元年
    err:'',          // 讀取失敗訊息
    loaded:false,
    ymd,roc,

    holiday(ds){return this.hol[ds]||'';},
    makeup(ds){return this.work[ds]||'';},
    hasYear(y){return this.years.has(+y);},
    missingYears(start,end){
      if(!start||!end)return [];
      const a=+String(start).slice(0,4),b=+String(end).slice(0,4),out=[];
      for(let y=a;y<=b;y++)if(!this.years.has(y))out.push(y);
      return out;
    },

    async load(){
      const hol={},work={},years=new Set();let err='';
      try{
        const c=getClient();
        const y=await c.from('office_calendar_years').select('year').order('year');
        if(y.error)throw y.error;
        y.data.forEach(r=>years.add(r.year));
        // 只取會影響天數的日子：平日放假、週末補行上班
        const d=await c.from('office_calendar').select('date,is_holiday,note')
          .or('and(is_holiday.eq.true,weekday.gte.1,weekday.lte.5),and(is_holiday.eq.false,weekday.in.(0,6))')
          .order('date');
        if(d.error)throw d.error;
        d.data.forEach(r=>{if(r.is_holiday)hol[r.date]=r.note||'放假';else work[r.date]=r.note||'補行上班';});
      }catch(e){err=e.message||String(e);}
      this.hol=hol;this.work=work;this.years=years;this.err=err;this.loaded=true;
      bars.forEach(b=>b.render());
      return this;
    },

    decode(buf){
      try{return new TextDecoder('utf-8',{fatal:true}).decode(buf);}
      catch(e){return new TextDecoder('big5').decode(buf);}
    },

    // CSV 文字 → { years:[{year,rows,hol,mk,workdays}] } 或 { error }
    parse(txt){
      const csvLine=l=>{
        const out=[];let cur='',q=false;
        for(let i=0;i<l.length;i++){
          const ch=l[i];
          if(q){if(ch==='"'){if(l[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}
          else if(ch==='"')q=true;
          else if(ch===','){out.push(cur);cur='';}
          else cur+=ch;
        }
        out.push(cur);return out.map(x=>x.trim());
      };
      const lines=String(txt).replace(/^﻿/,'').split(/\r?\n/).filter(l=>l.trim());
      const hi=lines.findIndex(l=>l.includes('西元日期'));
      if(hi<0)return {error:'找不到「西元日期」欄位。請下載「中華民國政府行政機關辦公日曆表」的一般 CSV，不是「Google行事曆專用」版。'};
      const h=csvLine(lines[hi]),iD=h.findIndex(x=>x.includes('西元日期')),iH=h.findIndex(x=>x.includes('是否放假')),iN=h.findIndex(x=>x.includes('備註'));
      if(iH<0)return {error:'找不到「是否放假」欄位，檔案格式不符。'};
      const years=new Map(),bad=[];
      lines.slice(hi+1).forEach((l,k)=>{
        const c=csvLine(l),raw=(c[iD]||'').replace(/\D/g,''),hv=(c[iH]||'').trim();
        if(raw.length!==8||(hv!=='0'&&hv!=='2')){bad.push('第 '+(hi+k+2)+' 行：'+l);return;}
        const y=+raw.slice(0,4),m=+raw.slice(4,6),d=+raw.slice(6,8),dt=new Date(y,m-1,d);
        if(dt.getFullYear()!==y||dt.getMonth()!==m-1||dt.getDate()!==d){bad.push('第 '+(hi+k+2)+' 行日期不存在：'+raw);return;}
        if(!years.has(y))years.set(y,new Map());
        years.get(y).set(ymd(dt),{date:ymd(dt),weekday:dt.getDay(),is_holiday:hv==='2',note:iN>=0?(c[iN]||'').trim():''});
      });
      if(bad.length)return {error:'有 '+bad.length+' 行無法辨識：\n'+bad.slice(0,5).join('\n')};
      if(!years.size)return {error:'檔案裡沒有任何日期資料。'};
      const out=[];
      for(const [y,map] of years){
        const need=new Date(y,1,29).getMonth()===1?366:365;
        if(map.size!==need)return {error:roc(y)+'只有 '+map.size+' 天的資料（應為 '+need+' 天），檔案不完整，沒有匯入。'};
        const rows=Array.from(map.values()).sort((a,b)=>a.date<b.date?-1:1);
        out.push({year:y,rows,
          hol:rows.filter(r=>r.is_holiday&&r.weekday>=1&&r.weekday<=5),
          mk:rows.filter(r=>!r.is_holiday&&(r.weekday===0||r.weekday===6)),
          workdays:rows.filter(r=>!r.is_holiday).length});
      }
      return {years:out.sort((a,b)=>a.year-b.year)};
    },

    // 匯入一個 CSV 檔：解析 → 請使用者核對 → 寫入資料庫 → 重新讀取
    // 回傳匯入的年度陣列；取消或失敗回傳 null（失敗會 throw）
    async importFile(file,who){
      const res=this.parse(this.decode(await file.arrayBuffer()));
      if(res.error){alert(res.error);return null;}
      const md=r=>+r.date.slice(5,7)+'/'+(+r.date.slice(8,10))+'（'+W[r.weekday]+'）';
      const msg=res.years.map(Y=>roc(Y.year)+(this.years.has(Y.year)?'（會覆蓋已匯入的資料）':'')+'\n'
        +'　平日放假 '+Y.hol.length+' 天：'+(Y.hol.map(r=>md(r)+r.note).join('、')||'無')+'\n'
        +'　補行上班 '+Y.mk.length+' 天'+(Y.mk.length?'：'+Y.mk.map(md).join('、'):'')).join('\n\n');
      if(!confirm('請對照人事總處的辦公日曆表，確認以下內容正確再匯入：\n\n'+msg))return null;
      const c=getClient(),now=new Date().toISOString();
      for(const Y of res.years){
        const rows=Y.rows.map(r=>Object.assign({},r,{updated_by:who,updated_at:now}));
        for(let i=0;i<rows.length;i+=200){
          const {error}=await c.from('office_calendar').upsert(rows.slice(i,i+200));
          if(error)throw error;
        }
        const {error}=await c.from('office_calendar_years').upsert({year:Y.year,days:Y.rows.length,workdays:Y.workdays,file_name:file.name,updated_by:who,imported_at:now});
        if(error)throw error;
      }
      await this.load();
      return res.years.map(Y=>Y.year);
    },

    // 在 el 裡放「已匯入年度＋匯入按鈕＋下載連結」
    // opts.getOperator()：回傳操作人員姓名（空字串＝不允許匯入）
    // opts.onChange(years)：匯入成功後呼叫
    // opts.onStatus(text,isError)：顯示狀態（選填）
    mountBar(el,opts){
      opts=opts||{};
      if(!document.getElementById('oc-style')){
        const s=document.createElement('style');s.id='oc-style';
        s.textContent='.oc-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:13px;color:var(--mut,#6b756e)}'
          +'.oc-bar a{color:var(--acc,#2f6b4f)}.oc-bar .oc-err{color:#b3261e;font-weight:700}';
        document.head.appendChild(s);
      }
      el.classList.add('oc-bar');
      el.innerHTML='<span class="oc-info">辦公日曆讀取中…</span>'
        +'<button type="button" class="sm oc-imp">匯入辦公日曆 CSV</button>'
        +'<input type="file" class="oc-file" accept=".csv,text/csv" hidden>'
        +'<a href="'+DATASET_URL+'" target="_blank" rel="noopener">到政府資料開放平臺下載</a>';
      const info=el.querySelector('.oc-info'),file=el.querySelector('.oc-file');
      const status=(t,bad)=>{if(opts.onStatus)opts.onStatus(t,bad);};
      const bar={render:()=>{
        if(OC.err){info.innerHTML='<span class="oc-err">辦公日曆讀取失敗：'+esc(OC.err)+'</span>';return;}
        if(!OC.loaded){info.textContent='辦公日曆讀取中…';return;}
        const ys=Array.from(OC.years).sort();
        info.textContent=ys.length?'已匯入辦公日曆：'+ys.map(roc).join('、')+'（人事總處）':'尚未匯入任何年度的辦公日曆';
      }};
      bars.push(bar);bar.render();
      el.querySelector('.oc-imp').addEventListener('click',()=>{
        const who=opts.getOperator?String(opts.getOperator()||'').trim():'匿名';
        if(!who){alert('請先填寫操作人員姓名');return;}
        file.click();
      });
      file.addEventListener('change',async()=>{
        const f=file.files[0];file.value='';if(!f)return;
        const who=opts.getOperator?String(opts.getOperator()||'').trim():'匿名';
        try{
          status('匯入辦公日曆中…');
          const ys=await OC.importFile(f,who);
          if(!ys){status('已取消匯入');return;}
          status('已匯入 '+ys.map(roc).join('、')+' 辦公日曆');
          if(opts.onChange)opts.onChange(ys);
        }catch(e){status('匯入失敗：'+(e.message||e),1);alert('匯入失敗：'+(e.message||e));}
      });
      return bar;
    }
  };
  window.OfficeCalendar=OC;
})();

/* =====================================================================
   OfficeCal（與老庄系統相同的介面，給「年度課程安排行事曆」用）
   建在上面的 OfficeCalendar 之上，不改動它原本的功能（經費預算表、經費實支照常使用）。
   另外提供「照常服務」設定：假日或補行上班日據點照常開，存在 daily_work_checklists
     scope_type = 'office_day_override'、scope_key = 日期、task_key = 'open'
   讀完會發出 office-calendar-loaded 事件；改了照常服務或匯入 CSV 後發出 office-calendar-changed
   ===================================================================== */
(function(){
  const OC=window.OfficeCalendar;
  if(!OC||window.OfficeCal)return;
  const SCOPE='office_day_override';
  const W='日一二三四五六';
  const pad=n=>String(n).padStart(2,'0');
  const toIso=d=>{
    if(d instanceof Date)return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
    const m=String(d||'').match(/(\d{4})\D?(\d{1,2})\D?(\d{1,2})/);
    return m?m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]):'';
  };
  const toAd=y=>{const n=parseInt(String(y).slice(0,4),10);return n&&n<1911?n+1911:n;};
  const wd=iso=>{const p=iso.split('-').map(Number);return new Date(p[0],p[1]-1,p[2]).getDay();};
  const emit=(n,d)=>{try{window.dispatchEvent(new CustomEvent(n,{detail:d||{}}));}catch(e){}};
  const db=()=>getClient();
  let opens=new Map(),loading=null;
  const bars=[];

  const api={
    loaded:false,error:'',overrideError:'',
    load(force){
      if(loading&&!force)return loading;
      const p=(async()=>{
        try{
          await OC.load();
          if(OC.err)throw new Error(OC.err);
          const m=new Map();
          try{
            const r=await db().from('daily_work_checklists').select('scope_key,note').eq('scope_type',SCOPE).eq('is_done',true);
            if(r.error)throw r.error;
            (r.data||[]).forEach(x=>{let info={};try{info=JSON.parse(x.note||'{}');}catch(e){}m.set(toIso(x.scope_key),info);});
            api.overrideError='';
          }catch(e){api.overrideError='「照常服務」設定讀取失敗：'+(e.message||e)+'（假日一律先當成據點不開）';}
          opens=m;api.error='';api.loaded=true;
          bars.forEach(b=>b.refresh());
          emit('office-calendar-loaded',{ok:true});
          return api;
        }catch(e){
          api.error='辦公日曆讀取失敗：'+(e.message||e)+'。假日與上班日目前都無法判斷，請重新整理頁面。';
          api.loaded=false;opens=new Map();
          bars.forEach(b=>b.refresh());
          emit('office-calendar-loaded',{ok:false,error:api.error});
          throw new Error(api.error);
        }finally{if(loading===p)loading=null;}
      })();
      loading=p;return p;
    },
    holiday(d){const iso=toIso(d);const n=OC.hol[iso];return n!=null?{date:iso,weekday:wd(iso),note:n||'放假'}:null;},
    makeup(d){const iso=toIso(d);const n=OC.work[iso];return n!=null?{date:iso,weekday:wd(iso),note:n||'補行上班'}:null;},
    hasYear(y){return OC.years.has(toAd(y));},
    importedYears(){return Array.from(OC.years).sort((a,b)=>a-b);},
    missingYears(from,to){
      const a=toAd(from),b=(to===undefined||to===null||to==='')?a:toAd(to);
      if(!a||!b)return [];
      const out=[];for(let y=Math.min(a,b);y<=Math.max(a,b);y++)if(!OC.years.has(y))out.push(y);
      return out;
    },
    isOpenOverride(d){return opens.has(toIso(d));},
    // 據點是否開：平日放假、週末補行上班 → 預設不開（可改照常服務）；一般週末 → 不開；其他 → 開；無法判斷回傳 null
    isServiceDay(d){
      if(api.error||!api.loaded)return null;
      const iso=toIso(d);if(!iso)return null;
      if(OC.hol[iso]!=null)return opens.has(iso);
      const w=wd(iso);
      if(w===0||w===6)return OC.work[iso]!=null?opens.has(iso):false;
      return true;
    },
    closedReason(d){
      const iso=toIso(d);
      if(!iso||!api.loaded||opens.has(iso))return '';
      const h=api.holiday(iso);if(h)return '國定假日「'+h.note+'」，據點不開';
      const m=api.makeup(iso);if(m)return '星期'+W[m.weekday]+'補行上班，據點預設不開';
      return '';
    },
    async setStationOpen(d,open,by){
      const iso=toIso(d);if(!iso)throw new Error('日期格式不正確');
      const c=db();
      if(open){
        const now=new Date().toISOString(),h=api.holiday(iso),m=api.makeup(iso);
        const who=by||(typeof currentUserName==='function'?currentUserName():'')||'';
        const info={by:who,at:now,kind:h?'holiday':(m?'makeup':'other'),note:(h||m||{}).note||''};
        const {error}=await c.from('daily_work_checklists').upsert([{
          roc_year:parseInt(iso.slice(0,4),10)-1911,scope_type:SCOPE,scope_key:iso,task_key:'open',
          task_label:('照常服務 '+iso+' '+(info.note||'')).trim().slice(0,200),
          is_done:true,note:JSON.stringify(info),updated_at:now
        }],{onConflict:'roc_year,scope_type,scope_key,task_key'});
        if(error)throw new Error(error.message);
        opens.set(iso,info);
      }else{
        const {error}=await c.from('daily_work_checklists').delete().eq('scope_type',SCOPE).eq('scope_key',iso);
        if(error)throw new Error(error.message);
        opens.delete(iso);
      }
      emit('office-calendar-changed',{date:iso,open:!!open});
    },
    // 匯入工具列＋目前年度是否已匯入的提示；opts.range() 回傳 [起日, 迄日]
    mountBar(el,opts){
      opts=opts||{};
      if(typeof el==='string')el=document.getElementById(el)||document.querySelector(el);
      if(!el)throw new Error('mountBar：找不到要放工具列的元素');
      const host=document.createElement('div');
      const warn=document.createElement('div');
      warn.style.cssText='font-size:13px;font-weight:bold;color:#b3261e;margin-top:4px;';
      el.innerHTML='';el.appendChild(host);el.appendChild(warn);
      OC.mountBar(host,{
        getOperator:()=>(typeof currentUserName==='function'&&currentUserName())||'使用者',
        onStatus:opts.onStatus,
        onChange:async ys=>{try{await api.load(true);}catch(e){}emit('office-calendar-changed',{years:ys});if(opts.onChange)opts.onChange(ys);}
      });
      const bar={refresh(){
        if(api.error){warn.textContent='';return;}
        if(!api.loaded){warn.textContent='';return;}
        const r=opts.range?opts.range():null;
        const miss=r?api.missingYears(r[0],r[1]):[];
        warn.textContent=miss.length?miss.map(y=>(y-1911)+' 年').join('、')+'辦公日曆尚未匯入：國定假日、補行上班無法判斷，請按「匯入辦公日曆 CSV」。':'';
        if(api.overrideError)warn.textContent+=(warn.textContent?' ':'')+api.overrideError;
      }};
      bars.push(bar);bar.refresh();
      return bar;
    }
  };
  Object.defineProperty(api,'hol',{get:()=>OC.hol});
  window.OfficeCal=api;
})();
