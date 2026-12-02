// 各アプリの左上に「🏠」ボタンを出す。1回目のタップで「メニューへ もどる？」に広がり、もう1回で入り口へ。
(function(){
  var b=document.createElement('button');
  b.type='button';b.textContent='🏠';b.setAttribute('aria-label','メニューへ もどる');
  b.style.cssText='position:fixed;z-index:2147483647;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 8px);'+
    'height:40px;min-width:40px;padding:0 8px;border-radius:999px;border:2px solid #eadcc6;background:rgba(255,253,248,.85);'+
    'font:700 16px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;color:#5b4636;opacity:.55;cursor:pointer;'+
    'box-shadow:0 2px 6px rgba(91,70,54,.15);-webkit-tap-highlight-color:transparent;touch-action:manipulation';
  var armed=false,t=0;
  function reset(){armed=false;b.textContent='🏠';b.style.opacity='.55';b.style.background='rgba(255,253,248,.85)';b.style.color='#5b4636';}
  b.addEventListener('click',function(e){
    e.preventDefault();e.stopPropagation();
    if(armed){location.href='../index.html';return;}
    armed=true;b.textContent='🏠 メニューへ もどる？';b.style.opacity='1';b.style.background='#e8607a';b.style.color='#fff';
    clearTimeout(t);t=setTimeout(reset,3000);
  },true);
  ['pointerdown','touchstart','touchend','pointerup','mousedown'].forEach(function(ev){b.addEventListener(ev,function(e){e.stopPropagation();},false);});
  function add(){document.body.appendChild(b);}
  if(document.body)add();else document.addEventListener('DOMContentLoaded',add);
})();
