// The photobooth in a room: one strip for everybody. Runs after booth.html's own script, and only changes what's different here.
// The design goes back and forth a piece at a time, so two people can move two stickers at once. Photos go up one by one, and come back to everyone.
var slotTag,slotTap,shotTaken;
if(ROOM){
  const KEYS=['layout','frame','color','filter','amount','text','font','ink'],uid=()=>Math.random().toString(36).slice(2,10),none=()=>({set:{},items:new Map(),strokes:new Map()});
  let S=null,n=-1,asking=false,known=none(),here=[],sending=new Set(),turn='';
  const who=id=>S?.players.find(p=>p.id===id),mine_=i=>S?.claims[i]===S?.id,myTurn=()=>S?.phase==='SHOOT'&&mine_(S.turn),ink=s=>[s.p.length,s.p[0],s.p[1],s.p.at(-2),s.p.at(-1)].join();
  const act=ROOM.act,status=make('b','','status');
  $('leave').hidden=true;$('leave').after(status);const other=button('Pick another game',()=>act('menu'),'quiet');$('link').after(other);
  document.head.append(Object.assign(document.createElement('style'),{textContent:'.status{flex:1;min-width:0;padding:4px;line-height:1.25}#edit .bar .gap{display:none}#edit .bar{flex-wrap:nowrap}#do .muted{flex:1;align-self:center;text-align:center;font-size:1rem}'}));

  // ---- The design ----
  const learn=()=>{known=none();for(const k of KEYS)known.set[k]=D[k];for(const i of D.items)known.items.set(i.id,JSON.stringify(i));for(const s of D.strokes)known.strokes.set(s.id,ink(s))};
  async function fetch_(){if(asking)return;asking=true;try{const[c,r]=await ROOM.raw('strip');if(c===200&&r.set){D=tidy({...FRESH(),...r.set,items:r.items,strokes:r.strokes});n=r.n;learn();past=[];picked=null;choose(null);size();panel();actions()}}catch{}asking=false}
  /** Tells the room what's changed here since last time. */
  function sync(){
    if(n<0||asking)return;const p={set:{},items:[],gone:[],off:[]},pens=[],ids=new Set(),lines=new Set();let any=false;
    for(const k of KEYS)if(D[k]!==known.set[k]){known.set[k]=p.set[k]=D[k];any=true}
    for(const i of D.items){if(!i.id||ids.has(i.id))i.id=uid();ids.add(i.id);const j=JSON.stringify(i);if(known.items.get(i.id)!==j){known.items.set(i.id,j);p.items.push(i);any=true}}
    for(const s of D.strokes){if(grab?.s===s)continue;if(!s.id||lines.has(s.id))s.id=uid();lines.add(s.id);const j=ink(s);if(known.strokes.get(s.id)!==j){known.strokes.set(s.id,j);pens.push(s)}}
    for(const id of known.items.keys())if(!ids.has(id)){known.items.delete(id);p.gone.push(id);any=true}
    for(const id of known.strokes.keys())if(!lines.has(id)){known.strokes.delete(id);p.off.push(id);any=true}
    const send=o=>ROOM.raw('edit',{...o,end:grab?0:1}).then(([c,r])=>{if(c===200&&r.n)n=r.n;else n=-1},()=>n=-1).then(()=>{if(n<0)fetch_()});
    if(any)send(p);else if(!pens.length&&moved&&!grab){moved=false;send({})}moved=!!grab&&(any||moved);
    // Long lines go in a few goes.
    for(let i=0;i<pens.length;){const some=[];let size=0;while(i<pens.length&&(!some.length||size+pens[i].p.length<8000)){size+=pens[i].p.length;some.push(pens[i++])}send({strokes:some})}
  }
  let moved=false;setInterval(sync,120);
  /** Puts somebody else's change into a design. */
  const put=(d,p,t)=>{for(const k in p.set)if(KEYS.includes(k))d[k]=t[k];d.items=d.items.filter(i=>!p.gone.includes(i.id));d.strokes=d.strokes.filter(s=>!p.off.includes(s.id));for(const[all,list]of[[d.items,t.items],[d.strokes,t.strokes]])for(const x of list){const o=all.find(o=>o.id===x.id);if(o){if(!(o===picked&&grab))Object.assign(o,x)}else all.push(x)}};
  ROOM.patch=p=>{
    if(n<0)return fetch_();if(p.n!==n+1)return fetch_();n=p.n;const t=tidy({...D,...p.set,items:p.items,strokes:p.strokes}),was=D.layout;put(D,p,t);
    // Undo only takes back what was done here.
    past=past.map(x=>{const d=JSON.parse(x);put(d,p,structuredClone(t));return JSON.stringify(d)});
    for(const k in p.set)known.set[k]=D[k];for(const id of p.gone)known.items.delete(id);for(const id of p.off)known.strokes.delete(id);for(const x of t.items){const o=D.items.find(o=>o.id===x.id);if(o&&!(o===picked&&grab))known.items.set(o.id,JSON.stringify(o))}for(const s of t.strokes)known.strokes.set(s.id,ink(s));
    if(picked&&!D.items.includes(picked))choose(null);if(was!==D.layout)size();else draw(!!(p.strokes.length||p.off.length||Object.keys(p.set).length));if(Object.keys(p.set).length&&!$('box').contains(document.activeElement))panel();if(was!==D.layout)actions();
  };

  // ---- Who's in which photo ----
  slotTag=(c,i,s)=>{const p=who(S?.claims[i]),text=p?p.name:S?.phase==='DESIGN'?'Tap to be here':'',k=p?ROOM.colors[p.color]??'#fff':'#ffffffcc',h=Math.min(s.h*.36,22*1000/(sheet.clientWidth||300));if(p){c.strokeStyle=k;c.lineWidth=12;c.strokeRect(s.x+6,s.y+6,s.w-12,s.h-12)}if(!text)return;c.fillStyle=k;c.fillRect(s.x,s.y+s.h-h,s.w,h);c.font=`800 ${h*.64}px system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#1b1055';c.fillText(text,s.x+s.w/2,s.y+s.h-h/2,s.w-24);c.textBaseline='alphabetic'};
  slotTap=i=>{if(i<0||!S)return false;if(S.phase==='DESIGN'){if(S.claims[i]==null||mine_(i))act('claim',{i});else say(`${who(S.claims[i])?.name??'Somebody'} is in that one`);return true}return !photos[i]||!mine_(i)||S.phase!=='STRIP'};
  const camera=shoot;shoot=which=>act('again',{i:which[0]});
  shotTaken=async(i,b)=>{sending.add(i);const k=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);
    try{let f;for(const q of[.9,.8,.6]){f=await new Promise(r=>c.toBlob(r,'image/jpeg',q));if(f.size<1.7e6)break}const r=await ROOM.shot(i,f),o=await r.json();if(!r.ok)throw new Error(o.error);here[i]=o.n}catch(e){photos[i]=undefined;say(e.message==='Failed to fetch'?"Couldn't send that photo. Take it again":e.message)}sending.delete(i);news(ROOM.s)};
  async function get(i,v){here[i]=v;try{const r=await ROOM.shot(v);if(!r.ok)throw 0;const b=await createImageBitmap(await r.blob());if(here[i]!==v||S.shots[i]!==v)return b.close();const c=document.createElement('canvas');c.width=b.width;c.height=b.height;c.getContext('2d').drawImage(b,0,0);b.close();photos[i]=c;draw(true);actions()}catch{if(here[i]===v)here[i]=0;setTimeout(()=>{if(S.shots[i]===v&&!here[i])get(i,v)},2000)}}

  // ---- What there is to do ----
  actions=()=>{if(!S)return;const d=$('do'),host=S.host,note=t=>make('span',t,'muted'),up=who(S.claims[S.turn]),n_=S.claims.slice(0,S.frames).filter(id=>id===S.id).length;d.replaceChildren();other.hidden=!S.host;$('link').hidden=true;
    if(S.phase==='DESIGN'){status.textContent=n_?`You're in ${n_===1?'one photo':n_+' photos'}`:'Tap the photos you want to be in';d.append(host?button('📸 Take the photos',()=>act('snap'),'hot'):note(`Decorate it together. ${S.hostName} starts the photos.`))}
    else if(S.phase==='SHOOT'){const mine=myTurn();status.textContent=sending.size?'Sending your photo…':mine?'Your turn!':`${up?.name??'Somebody'} is taking photo ${S.turn+1} of ${S.frames}`;if(mine&&!sending.size)d.append(button('📸 Take your photo',()=>camera([S.turn]),'hot'));if(host&&!mine)d.append(button('Give this one to someone else',()=>act('pass'),'quiet'));if(!d.childElementCount)d.append(note('Get your pose ready…'))}
    else{const all=missing()<0;status.textContent=S.claims.slice(0,S.frames).includes(S.id)?'All done! Tap your own photo to take it again':'All done!';if(S.host)d.append(button('Start over',async()=>{if(await ask('Start over?','The photos go for everybody. The design stays.','Start over'))act('fresh')},'quiet'));d.append(Object.assign(button(all?'💾 Save photo':'Getting the photos…',save,'hot'),{disabled:!all}))}};
  function news(s){
    S=s;if(n<0)fetch_();
    s.shots.forEach((v,i)=>{if(sending.has(i))return;if(!v){if(photos[i]){photos[i]=undefined;ready[i]=undefined}here[i]=0}else if(here[i]!==v)get(i,v)});
    const now=s.phase==='SHOOT'?s.turn+' '+s.claims[s.turn]+' '+s.shots.join():'';if(now!==turn){turn=now;if(myTurn())camera([s.turn]);else if(!$('cam').hidden){closeCam();edit()}}
    if(spot!=null&&s.phase!=='STRIP')choose(null);actions();draw(true);
  }
  ROOM.news=news;try{mine=JSON.parse(PHONE.designs()||'[]').map(tidy)}catch{}S=ROOM.s;edit();news(ROOM.s);
}
