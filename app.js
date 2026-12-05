(() => {
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const TITLES={"left-hand": "The Left Hand", "right-hand": "The Right Hand", "visitor": "The Visitor", "callatians": "The Greeks and the Callatians", "mission": "The Civilizing Mission", "child": "The Left-Handed Child", "1850": "The Fugitive Slave Act", "1852": "Frederick Douglass speaks", "1857": "Dred Scott v. Sandford", "loop": "The Suspicion Loop", "unsaid": "What Relativism Cannot Say"};
const note=t=>{const n=$('#note');if(n)n.textContent=t;};

/* turn pictures around */
$$('.ex').forEach(ex=>{
  const slide=ex.closest('.slide,.fpanel'),t=slide&&slide.querySelector('.turn');
  const flip=()=>{const on=ex.getAttribute('aria-pressed')!=='true';ex.setAttribute('aria-pressed',String(on));if(t)t.innerHTML=on?'Turn it back <i>↺</i>':'Turn it around <i>↻</i>';};
  ex.addEventListener('click',flip);
  ex.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip();}});
  if(t)t.addEventListener('click',flip);
});

/* picture series */
const track=$('#track');
if(track){
  const slides=$$('.slide',track),cnt=$('#count'),dots=$('#dots'),prev=$('#prev'),next=$('#next');
  dots.innerHTML=slides.map((s,i)=>`<button type="button" data-i="${i}" aria-label="Picture ${i+1}">${i+1}</button>`).join('');
  let cur=0;
  const mark=i=>{cur=i;cnt.textContent=`${i+1} / ${slides.length}`;$$('button',dots).forEach((b,j)=>b.setAttribute('aria-current',String(j===i)));prev.disabled=i===0;next.disabled=i===slides.length-1;};
  const go=i=>{i=Math.max(0,Math.min(slides.length-1,i));const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;track.scrollTo({left:slides[i].offsetLeft,behavior:rm?'auto':'smooth'});mark(i);};
  const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting)mark(slides.indexOf(e.target));});},{root:track,threshold:.6});
  slides.forEach(s=>io.observe(s));
  prev.addEventListener('click',()=>go(cur-1));next.addEventListener('click',()=>go(cur+1));
  dots.addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i);});
  document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea'))return;if(e.key==='ArrowRight'){e.preventDefault();go(cur+1);}if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1);}});
  mark(0);
  const k=location.hash.slice(1),start=slides.findIndex(s=>s.id===k);if(start>0)setTimeout(()=>go(start),60);
}

/* uploaded photos */
const slots=$$('[data-slot]');
const orig=new Map(slots.map(s=>[s,s.innerHTML]));
let state={};
const render=()=>{
  slots.forEach(s=>{
    const d=state[s.dataset.slot],id=d&&typeof d.assetId==='string'?d.assetId:'';
    if(id&&s.dataset.cur!==id){s.dataset.cur=id;s.innerHTML='';const img=new Image();img.className='photo';img.alt=s.dataset.alt||'';img.src='/_blob/'+encodeURIComponent(id);s.appendChild(img);}
    else if(!id&&s.dataset.cur){delete s.dataset.cur;s.innerHTML=orig.get(s);}
  });
  $$('[data-credit]').forEach(p=>{const d=state[p.dataset.credit];p.textContent=d&&typeof d.credit==='string'&&d.credit?'Photo: '+d.credit:'';});
  $$('[data-restore]').forEach(b=>{b.hidden=!state[b.dataset.restore];});
  $$('[data-upload]').forEach(b=>{b.textContent=state[b.dataset.upload]?'Replace photo':'Use my photo';});
  $$('[data-credit-form]').forEach(f=>{const d=state[f.dataset.creditForm];f.hidden=!(d&&document.body.classList.contains('curator'));const inp=f.querySelector('input');if(d&&document.activeElement!==inp)inp.value=typeof d.credit==='string'?d.credit:'';});
  const pc=$('#photo-cites');
  if(pc){const rows=Object.keys(state).filter(k=>TITLES[k]&&typeof state[k].credit==='string'&&state[k].credit);pc.innerHTML='';rows.forEach(k=>{const p=document.createElement('p');p.textContent=state[k].credit+' (photograph used for "'+TITLES[k]+'").';pc.appendChild(p);});}
};

(async()=>{
  const c=window.claude;if(!c||typeof c.use!=='function')return;
  const [db,user,assets]=await Promise.all([c.use('db'),c.use('user'),c.use('assets')]);
  if(!db)return;
  const timer=setTimeout(()=>{if($('.cur-grid'))note('Saved photos cannot be reached yet.');},10000);
  db.collection('pictures').onSnapshot(snap=>{
    if(!snap.metadata.fromCache)clearTimeout(timer);
    const next={};snap.docs.forEach(d=>{if(d.exists){const v=d.data();if(v&&typeof v==='object')next[d.id]=v;}});
    state=next;render();
  },()=>clearTimeout(timer));
  let can=false;try{can=!!assets&&!!(user&&await user.canEdit());}catch(e){}
  if(!can)return;
  document.body.classList.add('curator');render();
  const input=document.createElement('input');input.type='file';input.accept='image/*';input.hidden=true;document.body.appendChild(input);
  let target=null;
  document.addEventListener('click',async e=>{
    const u=e.target.closest('[data-upload]'),r=e.target.closest('[data-restore]'),sc=e.target.closest('[data-save-credit]');
    if(u){target=u.dataset.upload;input.value='';input.click();}
    if(r){const id=r.dataset.restore,old=state[id]&&state[id].assetId;r.disabled=true;
      try{await db.doc('pictures/'+id).delete();if(old)assets.delete(old).catch(()=>{});note('Original drawing restored.');}catch(err){note('Could not restore that picture. Try again.');}
      r.disabled=false;}
    if(sc){const id=sc.dataset.saveCredit,v=$('#credit-'+id).value.trim().slice(0,200);sc.disabled=true;
      try{await db.doc('pictures/'+id).update({credit:v});note('Credit saved.');}catch(err){note('Could not save that credit.');}
      sc.disabled=false;}
  });
  input.addEventListener('change',async()=>{
    const f=input.files&&input.files[0],id=target;if(!f||!id)return;
    if(!f.type.startsWith('image/')){note('Please choose an image file.');return;}
    note('Uploading your photo…');
    try{
      const a=await assets.upload(f);
      const prevD=state[id]||{},old=prevD.assetId;
      await db.doc('pictures/'+id).set({assetId:a.id,credit:typeof prevD.credit==='string'?prevD.credit:''});
      if(old&&old!==a.id)assets.delete(old).catch(()=>{});
      note('Photo saved. Everyone who opens the museum will see it.');
    }catch(err){note('The upload did not work'+(err&&err.code==='quota_exceeded'?': storage is full.':'. Try a smaller image (under 20 MB).'));}
  });
})();
})();
