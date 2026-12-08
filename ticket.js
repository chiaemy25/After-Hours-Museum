(() => {
const KEY='afterhours-ticket-v1';
const ROOMS=[['A','The Right Hand'],['B','A Body Bound'],['C','The Impasse'],['D','Closing Time']];
const TOTAL={A:5,B:5};
const CHOICE={A:'Gave up A: relativism',B:'Gave up B: the conviction',C:'Gave up C: the history'};
let mem=null;
const load=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&typeof v==='object')return v;}catch(e){}return mem;};
const save=()=>{mem=t;try{localStorage.setItem(KEY,JSON.stringify(t));}catch(e){}};
const fresh=()=>({name:'',no:String(1000+Math.floor(Math.random()*9000)),issued:Date.now(),stamps:{},turned:{},choice:''});
let t=load();
const pending=fresh();
const ensure=()=>{if(!t||typeof t!=='object'){t=pending;}t.stamps=t.stamps&&typeof t.stamps==='object'?t.stamps:{};t.turned=t.turned&&typeof t.turned==='object'?t.turned:{};return t;};
const tm=ms=>{try{return new Date(ms).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});}catch(e){return '';}};
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
const room=document.body.dataset.room||'';
let justStamped='';
let mini=null;

/* stamp this room */
if(room){ensure();if(!t.stamps[room]){t.stamps[room]=Date.now();justStamped=room;save();}}

/* draw a ticket */
const ticket=(full,preview)=>{
  const tk=t||pending;
  const w=el('div','tk');w.setAttribute('role','group');w.setAttribute('aria-label','Your ticket');
  const m=el('div','tk-main');
  const top=el('div','tk-top');top.append(el('span','', 'Admit one'),el('span','', 'No. '+tk.no));
  m.append(top,el('div','tk-title','After Hours'),el('div','tk-sub','A museum of reflective equilibrium'));
  const nm=el('div','tk-name');const shown=preview!=null?preview:tk.name;
  const who=el('span','who'+(shown?'':' empty'),shown||'Your name here');
  nm.append(el('span','lbl','Visitor'),who);m.append(nm);
  const sts=el('div','tk-stamps');
  ROOMS.forEach(([k,n],i)=>{const c=el('div','st');const s=el('div','stamp');
    if(tk.stamps&&tk.stamps[k]){s.classList.add('on');s.style.setProperty('--r',[-8,6,-4,9][i]+'deg');if(justStamped===k&&full)s.classList.add('fresh');}
    s.append(el('b','',k));
    c.append(s,el('span','rn',n));sts.append(c);});
  m.append(sts);
  const stub=el('div','tk-stub');stub.append(el('span','v','Admit one · After Hours'),el('span','no','№ '+tk.no));
  w.append(m,stub);return w;
};
let preview=null;
const renderAll=()=>{
  document.querySelectorAll('[data-ticket]').forEach(h=>{h.replaceChildren(ticket(true,preview));});
  const n=t?ROOMS.filter(([k])=>t.stamps&&t.stamps[k]).length:0;
  if(mini){mini.querySelectorAll('.dots span').forEach((s,i)=>s.classList.toggle('on',!!(t&&t.stamps&&t.stamps[ROOMS[i][0]])));
    mini.querySelector('.lab').textContent='Ticket · '+n+' of 4';mini.setAttribute('aria-label','Your ticket, '+n+' of 4 stamps');}
};

/* name form */
const form=document.getElementById('tform'),inp=document.getElementById('tname'),msg=document.getElementById('tsaved');
if(form&&inp){
  if(t&&t.name)inp.value=t.name;
  const btn=form.querySelector('button');const lbl=()=>{btn.textContent=t&&t.name?'Update ticket':'Issue ticket';};lbl();
  inp.addEventListener('input',()=>{preview=inp.value.trim().slice(0,40);renderAll();});
  form.addEventListener('submit',e=>{e.preventDefault();const v=inp.value.trim().slice(0,40);if(!v){inp.focus();if(msg)msg.textContent='Write a name for your ticket.';return;}
    ensure();t.name=v;save();preview=null;renderAll();lbl();if(msg)msg.textContent='Ticket issued to '+v+'. Have fun exploring!';});
}
const tear=document.getElementById('tear');
if(tear){let armed=false;tear.addEventListener('click',()=>{
  if(!armed){armed=true;tear.textContent='Tap again to tear it up';setTimeout(()=>{armed=false;tear.textContent='Tear up ticket';},3000);return;}
  t=null;mem=null;try{localStorage.removeItem(KEY);}catch(e){}preview=null;if(inp)inp.value='';renderAll();if(msg)msg.textContent='Ticket torn up. A new one starts at the entrance.';tear.textContent='Tear up ticket';armed=false;});}

/* small ticket in the corner */
if(!document.querySelector('.boxoffice')&&!document.body.classList.contains('title-page')){
  mini=el('button','tk-mini');mini.type='button';
  const d=el('span','dots');ROOMS.forEach(()=>d.append(el('span')));mini.append(d,el('span','lab','Ticket'));
  const hud=document.querySelector('.hud');
  const logo=document.querySelector('nav .logo');
  if(logo){mini.classList.add('innav');logo.after(mini);}else document.body.append(mini);
  const pop=el('div','tk-pop');pop.hidden=true;pop.setAttribute('role','dialog');pop.setAttribute('aria-modal','true');pop.setAttribute('aria-label','Your ticket');
  const inr=el('div','in'),slot=el('div');slot.dataset.ticket='';const close=el('button','close','Close');close.type='button';
  inr.append(slot,close);pop.append(inr);document.body.append(pop);
  const shut=()=>{pop.hidden=true;slot.replaceChildren();mini.focus();};
  mini.addEventListener('click',()=>{slot.replaceChildren(ticket(true,null));pop.hidden=false;close.focus();});
  close.addEventListener('click',shut);pop.addEventListener('click',e=>{if(e.target===pop)shut();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden)shut();});
  delete slot.dataset.ticket;
  if(justStamped){mini.classList.add('bump');const l=mini.querySelector('.lab');setTimeout(()=>{l.textContent='Stamped · Exhibition '+justStamped;},50);setTimeout(renderAll,2600);}
}
renderAll();
document.querySelectorAll('[data-visitor-name]').forEach(n=>{n.textContent=t&&t.name?', '+t.name:'';});document.querySelectorAll('[data-visitor-name-mid]').forEach(n=>{n.textContent=t&&t.name?', '+t.name+',':'';});
if(justStamped&&mini){mini.querySelector('.lab').textContent='Stamped · Exhibition '+justStamped;setTimeout(renderAll,2600);}
})();
