(() => {
const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* islands: zoom into a room */
document.querySelectorAll('svg.wm').forEach(svg=>{
  svg.addEventListener('click',e=>{
    const a=e.target.closest('a.isl');if(!a||rm)return;
    e.preventDefault();
    const vw=+svg.dataset.vw,vh=+svg.dataset.vh;
    svg.style.transformOrigin=(a.dataset.cx/vw*100)+'% '+(a.dataset.cy/vh*100)+'%';
    svg.classList.add('zoom');
    setTimeout(()=>{location.href=a.getAttribute('href');},620);
  });
});
window.addEventListener('pageshow',()=>document.querySelectorAll('svg.wm.zoom').forEach(s=>s.classList.remove('zoom')));

/* round room */
const stage=document.getElementById('stage');
if(!stage)return;
const items=[...stage.querySelectorAll('.item')],N=items.length,step=Math.PI*2/N;
const floor=stage.querySelector('.floor'),cnt=document.getElementById('ringcount'),lab=document.getElementById('ringlabel');
const focus=document.getElementById('focus'),panels=[...focus.querySelectorAll('.fpanel')];
let a=0,target=0,raf=0,Rx=300;
const front=()=>((Math.round(-target/step)%N)+N)%N;
const layout=()=>{
  const W=stage.clientWidth,H=stage.clientHeight;
  const iw=W<600?96:W<900?124:150;stage.style.setProperty('--iw',iw+'px');
  Rx=Math.min(W*(W<600?.34:.33),430);const Ry=Rx*.27,cy=H*(W<600?.55:.66);
  floor.style.cssText=`left:${W/2-(Rx+iw*.9)}px;top:${cy-(Ry+iw*.32)}px;width:${2*(Rx+iw*.9)}px;height:${2*(Ry+iw*.32)}px`;
  items.forEach((el,i)=>{
    const t=a+i*step,z=Math.cos(t),x=Math.sin(t)*Rx,y=cy+z*Ry,s=.48+.52*(z+1)/2;
    el.style.transform=`translate(${(W/2+x).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${s.toFixed(3)}) perspective(900px) rotateY(${(-Math.sin(t)*30).toFixed(1)}deg)`;
    el.style.zIndex=String(Math.round((z+1)*100));
    el.style.opacity=(.4+.6*(z+1)/2).toFixed(2);
  });
  const f=front();
  if(cnt)cnt.textContent=(f+1)+' / '+N;
  if(lab)lab.textContent=items[f].dataset.title;
  items.forEach((el,i)=>el.setAttribute('aria-current',String(i===f)));
};
const tick=()=>{a+=(target-a)*.13;if(Math.abs(target-a)<.0015){a=target;raf=0;layout();return;}layout();raf=requestAnimationFrame(tick);};
const go=t=>{target=t;if(rm){a=t;layout();return;}if(!raf)raf=requestAnimationFrame(tick);};
const toIndex=i=>{const base=-i*step,k=Math.round((target-base)/(Math.PI*2));return base+k*Math.PI*2;};
const rot=d=>go(Math.round(target/step)*step-d*step);
new ResizeObserver(layout).observe(stage);
layout();

/* drag to walk around */
let sx=0,sa=0,down=false,moved=false;
stage.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('.hud'))return;down=true;moved=false;sx=e.clientX;sa=target;});
window.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-sx;if(Math.abs(dx)>6){moved=true;stage.classList.add('dragging');}if(moved){target=a=sa+dx/Math.max(Rx,200)*1.1;layout();}});
window.addEventListener('pointerup',()=>{if(!down)return;down=false;stage.classList.remove('dragging');if(moved)go(Math.round(target/step)*step);});

/* raise a picture */
let cur=-1,lastItem=null;
const open=i=>{
  i=((i%N)+N)%N;cur=i;
  panels.forEach((p,j)=>{p.hidden=j!==i;});
  const ex=panels[i].querySelector('.ex'),t=panels[i].querySelector('.turn');
  ex.setAttribute('aria-pressed','false');if(t)t.innerHTML='Turn it around <i>↻</i>';
  focus.hidden=false;focus.classList.remove('raised');void focus.offsetWidth;focus.classList.add('raised');
  document.body.style.overflow='hidden';
  if(history.replaceState)history.replaceState(null,'','#'+items[i].dataset.key);
  setTimeout(()=>(t||ex).focus({preventScroll:true}),40);
};
const lower=()=>{
  focus.hidden=true;document.body.style.overflow='';cur=-1;
  if(history.replaceState)history.replaceState(null,'',location.pathname+location.search);
  (lastItem||items[front()]).focus({preventScroll:true});
};
items.forEach((el,i)=>el.addEventListener('click',()=>{
  if(moved){moved=false;return;}
  lastItem=el;
  if(i===front()){open(i);return;}
  go(toIndex(i));setTimeout(()=>open(i),rm?0:520);
}));
document.getElementById('rl').addEventListener('click',()=>rot(-1));
document.getElementById('rr').addEventListener('click',()=>rot(1));
document.getElementById('raise').addEventListener('click',()=>{lastItem=items[front()];open(front());});
focus.querySelectorAll('.lower').forEach(b=>b.addEventListener('click',lower));
focus.querySelectorAll('.fprev').forEach(b=>b.addEventListener('click',()=>{const n=cur-1;go(toIndex(((n%N)+N)%N));open(n);}));
focus.querySelectorAll('.fnext').forEach(b=>b.addEventListener('click',()=>{const n=cur+1;go(toIndex(n%N));open(n);}));
focus.addEventListener('click',e=>{if(e.target===focus)lower();});
document.addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea'))return;
  if(!focus.hidden){
    if(e.key==='Escape'){e.preventDefault();lower();}
    else if(e.key==='ArrowRight'){e.preventDefault();focus.querySelector('.fpanel:not([hidden]) .fnext').click();}
    else if(e.key==='ArrowLeft'){e.preventDefault();focus.querySelector('.fpanel:not([hidden]) .fprev').click();}
    return;
  }
  if(e.key==='ArrowRight'){e.preventDefault();rot(1);}
  if(e.key==='ArrowLeft'){e.preventDefault();rot(-1);}
});
const k=location.hash.slice(1),hi=items.findIndex(el=>el.dataset.key===k);
if(hi>=0){a=target=toIndex(hi);layout();open(hi);}
})();
