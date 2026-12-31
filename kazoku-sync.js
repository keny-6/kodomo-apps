// あそびば かぞく どうき（シールちょう などを 複数の たんまつで いっしょに する）
// しくみ：
//  - 最初に1回だけ「かぞくコード」（ランダム16文字）で たんまつを つなぐ。
//  - 各たんまつは 自分のぶん だけを Firestore の fam/<コード> の d.<アプリ>_<たんまつID> に書く（ほかの たんまつの ぶんは さわらない → けんかしない）。
//  - よみこんだ ほかの たんまつの ぶんは この たんまつにも 保存しておくので、オフラインでも 見られる。
//  - 書けなかった ときは あとで（オンラインに なった／アプリを ひらいた とき）もう一度 送る。
//  - 保存するのは アプリの きろく と ランダムな ID だけ。名前やメールは あつかわない。
// つかいかた（アプリ側）：
//   const sync = KazokuSync.init({app:'block', mine:()=>({stk:SAVE.stk,best:SAVE.best}), onChange:()=>{...}});
//   sync.changed();            // 自分の きろくを 保存した あとに よぶ
//   sync.others();             // ほかの たんまつの ぶん（mine() と 同じ形の オブジェクトの 配列）
//   sync.openPanel();          // おとな むけ の せってい画面
(function(){
'use strict';
// ↓ Firebase のプロジェクト（Keny さんが作成）。空なら どうきは しない。
const CFG = { projectId: 'asobiba-sticker', apiKey: 'AIzaSyDXUatCh-d6Y-Bo3VED2z_hy82ckwWCxlE' };

const LS = 'kazoku_sync_v1';
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function rnd(n){const a=new Uint8Array(n);crypto.getRandomValues(a);let s='';for(let i=0;i<n;i++)s+=ABC[a[i]%ABC.length];return s;}
let ST = {fid:'', dev:'', cache:{}, sent:{}, last:0};
try{const j=JSON.parse(localStorage.getItem(LS)||'null');if(j&&typeof j==='object')ST=Object.assign(ST,j);}catch(e){}
if(!/^[a-z][a-z0-9]{9}$/.test(ST.dev)) ST.dev = 'd' + rnd(9).toLowerCase();
function persist(){try{localStorage.setItem(LS,JSON.stringify(ST));}catch(e){}}
persist();

const enabled = !!(CFG.projectId && CFG.apiKey);
const URL0 = () => 'https://firestore.googleapis.com/v1/projects/'+CFG.projectId+'/databases/(default)/documents/fam/'+ST.fid;
const apps = {};          // app名 → {mine,onChange}
let busy = false, again = false, status = '';

function fmtCode(c){return c.replace(/(.{4})(?=.)/g,'$1-');}
function normCode(s){return String(s||'').toUpperCase().split('').filter(c=>ABC.indexOf(c)>=0).join('');}

async function pull(){
  const r = await fetch(URL0()+'?key='+CFG.apiKey, {cache:'no-store'});
  if(r.status===404) return null;
  if(!r.ok) throw new Error('get '+r.status);
  const j = await r.json();
  const f = (((j.fields||{}).d||{}).mapValue||{}).fields||{};
  const out = {};
  for(const k in f) if(typeof f[k].stringValue==='string') out[k]=f[k].stringValue;
  return out;
}
async function push(key, json){
  const body = {fields:{d:{mapValue:{fields:{[key]:{stringValue:json}}}}}};
  const r = await fetch(URL0()+'?key='+CFG.apiKey+'&updateMask.fieldPaths=d.'+key,
    {method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  if(!r.ok) throw new Error('patch '+r.status);
}

// どうき 1回：よみこむ → 自分の ぶんが かわっていたら おくる
async function run(){
  if(!enabled || !ST.fid) return;
  if(busy){again=true;return;}
  busy = true;
  try{
    const d = await pull();
    if(d){ST.cache = d;}
    for(const app in apps){
      const key = app+'_'+ST.dev, json = JSON.stringify(apps[app].mine());
      if(ST.sent[key]!==json || !d || d[key]!==json){ await push(key, json); ST.sent[key]=json; ST.cache[key]=json; }
    }
    ST.last = Date.now(); status = 'ok'; persist();
  }catch(e){ status = navigator.onLine===false ? 'offline' : 'err'; }
  busy = false;
  for(const app in apps){try{apps[app].onChange&&apps[app].onChange();}catch(e){}}
  updPanel();
  if(again){again=false;setTimeout(run,300);}
}
let tm = 0;
function later(ms){clearTimeout(tm);tm=setTimeout(run,ms);}
if(enabled){
  addEventListener('online', ()=>later(500));
  document.addEventListener('visibilitychange', ()=>{if(document.visibilityState==='visible')later(300);});
  setInterval(()=>{if(document.visibilityState==='visible')run();}, 60000);
}

function others(app){
  const out = [];
  for(const k in ST.cache){
    if(k.indexOf(app+'_')!==0 || k===app+'_'+ST.dev) continue;
    try{const o=JSON.parse(ST.cache[k]);if(o&&typeof o==='object')out.push(o);}catch(e){}
  }
  return out;
}

/* ---------- おとな むけ せってい画面 ---------- */
let pan = null;
function el(h){const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild;}
function css(){
  if(document.getElementById('kzCss'))return;
  const s=document.createElement('style');s.id='kzCss';
  s.textContent='#kzPan{position:fixed;inset:0;z-index:9000;background:rgba(60,40,30,.45);display:flex;align-items:center;justify-content:center;font-family:inherit;color:#5b4636}'+
  '#kzPan .bx{background:#fffaf2;border-radius:22px;padding:20px 22px;width:min(92vw,460px);max-height:90vh;overflow:auto;box-shadow:0 8px 30px rgba(0,0,0,.25);font-size:16px;line-height:1.6}'+
  '#kzPan h2{font-size:19px;margin:0 0 8px}#kzPan p{margin:6px 0}#kzPan small{opacity:.7}'+
  '#kzPan .code{font:700 24px/1.3 ui-monospace,Menlo,monospace;letter-spacing:.06em;background:#fff;border:2px dashed #e6a0b0;border-radius:12px;padding:8px 10px;text-align:center;-webkit-user-select:all;user-select:all;margin:8px 0}'+
  '#kzPan button{font:inherit;font-weight:700;border:0;border-radius:14px;padding:10px 14px;margin:6px 6px 0 0;background:#f3e6d3;color:#5b4636;cursor:pointer}'+
  '#kzPan button.pri{background:#e8577a;color:#fff}#kzPan input{font:700 20px ui-monospace,Menlo,monospace;width:100%;box-sizing:border-box;padding:8px 10px;border:2px solid #e6d3bb;border-radius:12px;text-transform:uppercase;margin-top:6px}'+
  '#kzPan .st{font-size:14px;margin-top:10px}#kzPan .ng{color:#c0392b}';
  document.head.appendChild(s);
}
function stText(){
  if(!ST.fid) return '';
  if(busy) return '🔄 どうき ちゅう…';
  if(!ST.last && !status) return '🔄 どうき ちゅう…';
  const t = ST.last ? new Date(ST.last).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}) : 'まだ';
  if(status==='offline'||status==='err') return '📴 いまは つながりません（つながったら じどうで おくります）・さいご：'+t;
  return '✅ どうき ずみ：'+t;
}
function updPanel(){
  if(!pan)return;
  const b = pan.querySelector('.bx');
  if(!enabled){
    b.innerHTML='<h2>☁️ かぞくで いっしょ</h2><p>この きのうは まだ じゅんび ちゅう です。</p><button data-a="close">とじる</button>';return;
  }
  if(ST.fid){
    b.innerHTML='<h2>☁️ かぞくで いっしょ</h2><p>この たんまつは つながって います。ほかの たんまつで この コードを いれると、おなじ きろく・シールちょう に なります。</p>'+
      '<div class="code">'+fmtCode(ST.fid)+'</div><p><small>コードは メモして おいてください（アプリを けしても、コードを いれれば もどせます）。</small></p>'+
      '<div class="st">'+stText()+'</div>'+
      '<button class="pri" data-a="now">いま どうき</button><button data-a="close">とじる</button><button data-a="off">つなぎを はずす</button>';
  }else{
    b.innerHTML='<h2>☁️ かぞくで いっしょ</h2><p>ほかの たんまつ（iPad・iPhone など）と きろく・シールちょう を いっしょに します。ネットに つながって いれば じどうで ほぞん・よみこみ します。</p>'+
      '<p><b>はじめての たんまつ：</b></p><button class="pri" data-a="new">かぞくコードを つくる</button>'+
      '<p style="margin-top:14px"><b>2だいめ から：</b>1だいめ に でている コードを いれる</p><input id="kzIn" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false">'+
      '<button class="pri" data-a="join">つなぐ</button><button data-a="close">とじる</button><div class="st" id="kzMsg"></div>';
  }
}
async function act(a){
  const msg = t=>{const m=pan&&pan.querySelector('#kzMsg');if(m)m.innerHTML=t;};
  if(a==='close'){pan.remove();pan=null;return;}
  if(a==='now'){run();updPanel();return;}
  if(a==='off'){
    if(!confirmOff())return;
    ST.fid='';ST.cache={};ST.sent={};ST.last=0;persist();
    for(const k in apps){try{apps[k].onChange&&apps[k].onChange();}catch(e){}}
    updPanel();return;
  }
  if(a==='new'){ST.fid=rnd(16);ST.cache={};ST.sent={};persist();updPanel();run();return;}
  if(a==='join'){
    const c = normCode(pan.querySelector('#kzIn').value);
    if(c.length!==16){msg('<span class="ng">コードは 16もじ です（いま '+c.length+'もじ）</span>');return;}
    const keep = ST.fid; ST.fid = c;
    msg('🔄 さがして います…');
    try{
      const d = await pull();
      if(!d){ST.fid=keep;msg('<span class="ng">その コードは みつかりません。1だいめ の コードを たしかめてね。</span>');return;}
      ST.cache=d;ST.sent={};persist();updPanel();run();
    }catch(e){ST.fid=keep;msg('<span class="ng">つながりません。ネットを たしかめて もう一度 おしてね。</span>');}
  }
}
// confirm() は つかわず 2回おしで はずす
let offArm=0;
function confirmOff(){
  const now=Date.now();
  if(now-offArm<4000){offArm=0;return true;}
  offArm=now;
  const b=pan.querySelector('[data-a=off]');if(b)b.textContent='もう一度 おすと はずします';
  return false;
}
function openPanel(){
  css();
  if(!pan){
    pan = el('<div id="kzPan"><div class="bx"></div></div>');
    pan.addEventListener('click',e=>{
      if(e.target===pan){act('close');return;}
      const b=e.target.closest('button[data-a]');if(b)act(b.dataset.a);
    });
    document.body.appendChild(pan);
  }
  updPanel();
  if(ST.fid) run();
}

window.KazokuSync = {
  enabled,
  init(o){
    apps[o.app] = {mine:o.mine, onChange:o.onChange};
    if(enabled && ST.fid) later(800);
    return {
      changed(){ if(enabled && ST.fid) later(1500); },
      others(){ return others(o.app); },
      openPanel, linked:()=>!!ST.fid
    };
  }
};
})();
