// 各アプリの すみに「🏠 もどる」ボタンを出す。1回目のタップで「メニューへ もどる？」に広がり、もう1回で入り口へ。
// 2026-12-06：見出しや ボタンに かさならないよう、あいている すみ（左上→右上→左下→右下）に じどうで うごく。
(function(){
  var b=document.createElement('button');
  b.type='button';b.setAttribute('aria-label','メニューへ もどる');
  // 2026-12-07：すこし 大きく（52px）、こい ふちどりで 見やすく。「もどる」の 文字つき。
  var IDLE='<span style="font-size:24px;line-height:1">🏠</span><span style="font-size:10px;line-height:1;margin-top:2px">もどる</span>';
  b.innerHTML=IDLE;
  b.style.cssText='position:fixed;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;'+
    'height:52px;min-width:52px;padding:0 6px;border-radius:18px;border:3px solid #e8607a;background:rgba(255,253,248,.92);'+
    'font:700 16px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;color:#c8455f;opacity:.85;cursor:pointer;'+
    'box-shadow:0 3px 8px rgba(91,70,54,.22);-webkit-tap-highlight-color:transparent;touch-action:manipulation';
  var armed=false,t=0,corner='';
  var SA={l:'env(safe-area-inset-left)',r:'env(safe-area-inset-right)',t:'env(safe-area-inset-top)',b:'env(safe-area-inset-bottom)'};
  function place(c){corner=c;var s=b.style;s.left=s.right=s.top=s.bottom='auto';
    s[c[0]==='t'?'top':'bottom']='calc('+SA[c[0]]+' + 8px)';s[c[1]==='l'?'left':'right']='calc('+SA[c[1]]+' + 8px)';}
  function reset(){armed=false;b.innerHTML=IDLE;b.style.flexDirection='column';b.style.padding='0 6px';b.style.opacity='.85';b.style.background='rgba(255,253,248,.92)';b.style.color='#c8455f';}
  b.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
    if(armed){location.href='../index.html';return;}
    armed=true;b.textContent='🏠 メニューへ もどる？';b.style.flexDirection='row';b.style.padding='0 14px';b.style.opacity='1';b.style.background='#e8607a';b.style.color='#fff';
    clearTimeout(t);t=setTimeout(function(){reset();setTimeout(fit,50);},3000);
  },true);
  ['pointerdown','touchstart','touchend','pointerup','mousedown'].forEach(function(ev){b.addEventListener(ev,function(e){e.stopPropagation();},false);});

  // そこに 文字・ボタン・絵が あるか
  var BUSY=/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|IMG|SVG|CANVAS|VIDEO)$/;
  function busyEl(el){
    for(var k=0;el&&k<4&&el!==document.body&&el!==document.documentElement;k++,el=el.parentElement){
      var tn=(el.tagName||'').toUpperCase();
      if(BUSY.test(tn)||el.ownerSVGElement||el.getAttribute('role')==='button'||el.onclick)return true;
      if(k===0){for(var n=el.firstChild;n;n=n.nextSibling)if(n.nodeType===3&&/\S/.test(n.nodeValue))return true;
        // 小さめの かたまり（カード・数字の箱など）で 中に文字が あるもの
        var r=el.getBoundingClientRect();if(r.width*r.height<innerWidth*innerHeight*.12&&/\S/.test(el.textContent||''))return true;}
    }
    return false;
  }
  function score(c){
    var W=innerWidth,H=innerHeight,m=8,sz=54;
    var x0=c[1]==='l'?m:W-m-sz,y0=c[0]==='t'?m:H-m-sz;
    var pts=[[x0+4,y0+4],[x0+sz-4,y0+4],[x0+4,y0+sz-4],[x0+sz-4,y0+sz-4],[x0+sz/2,y0+sz/2]],bad=0;
    for(var i=0;i<pts.length;i++){
      var els=document.elementsFromPoint?document.elementsFromPoint(pts[i][0],pts[i][1]):[];
      for(var j=0;j<els.length;j++){var el=els[j];if(el===b||b.contains(el))continue;if(busyEl(el))bad++;break;}
    }
    return bad;
  }
  function free(c){return score(c)===0;}
  function fit(){
    if(armed||!document.body)return;
    if(corner&&free(corner))return;
    var order=['tl','tr','bl','br'];
    // どこも ふさがっていたら、かさなりが いちばん すくない すみへ
    var best=null,bs=99;
    for(var i=0;i<order.length;i++){var sc=score(order[i]);if(sc===0){best=order[i];bs=0;break;}if(sc<bs){bs=sc;best=order[i];}}
    if(best&&best!==corner&&(!corner||score(corner)>bs||bs===0))place(best);
  }
  function add(){place('tl');document.body.appendChild(b);fit();
    var q=0;function soon(){clearTimeout(q);q=setTimeout(fit,400);}
    document.addEventListener('click',soon,true);document.addEventListener('pointerup',soon,true);
    addEventListener('resize',soon);setInterval(fit,1500);}
  if(document.body)add();else document.addEventListener('DOMContentLoaded',add);
})();
