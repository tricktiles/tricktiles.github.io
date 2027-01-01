// Turbo Tour Party's road, from the app's race page. Everybody drives their own car (car.js) and says where it is; the room is together.js, and what goes
// on between races is party.js.
import {Car,lim,MAX,GATE,VIEW,abs} from './car.js';
import {nth} from './party.js';
import {COLORS,drawCar,sheet,tune} from './garage.js';
let E;export const use=e=>{E=e};
const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.className='road';document.body.append(cv);
let busy=false,poll_,race=null,LAG=.05;

// ---- The race ----
const HALF=10,BACK=4.6,UP=5,DEPTH=.84,BEND=.005,DRAG=2.4,THING_W=8,THING_H=10;
let W=0,H=0,X=0,/** The bar with the room's code, above the road. */ TOP=0;
function size(){const r=Math.min(devicePixelRatio||1,2);TOP=document.getElementById('strip').offsetHeight;H=innerHeight-TOP;W=Math.min(innerWidth,H*.8);X=(innerWidth-W)/2;cv.style.top=TOP+'px';cv.style.height=H+'px';cv.style.left=X+'px';cv.style.width=W+'px';cv.width=W*r;cv.height=H*r;g.setTransform(r,0,0,r,0,0)}
addEventListener('resize',()=>{if(race)size()});
const picture=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
export function leave(){if(race){race=null;clearTimeout(poll_);keys.clear();fingers.clear();cv.classList.remove('on')}}
/** Shows the race. False if we aren't in it. */
export function drive(s){
  const me=s.cars.find(c=>c.id===s.id);if(!me){leave();return false}
  if(!race||race.round!==s.round){
    const r=race={round:s.round,id:s.id,startAt:0,ready:false,car:null,bits:[],note:'',noteAt:-9,shake:0,sky:0,t:0,told:0,mine:sheet(me.ride)};mouse=null;cv.classList.add('on');size();
    // Tries again if the line drops something.
    const load=async()=>{const n=s.road,[road,things]=await Promise.all([fetch(`race/road-${n}.json`).then(a=>a.json()),picture(`race/things-${n}.png`)]);r.things=things;if(road.inside)r.vista=await picture(`race/vista-${n}.jpg`);const[top,pull,grip,loose,rough]=tune(me.ride);r.car=new Car(road,[top,pull,s.loose?loose:grip,rough],me.z,me.x);r.road=road;r.hills=hills(road);r.ready=true};
    (async()=>{while(race===r&&!r.ready)try{await load()}catch(e){await new Promise(k=>setTimeout(k,500))}})();requestAnimationFrame(frame);poll()}
  const r=race,at=performance.now()+s.wait*1000;
  // The quickest answer is the closest to the main phone's clock.
  r.startAt=r.startAt?Math.min(r.startAt,at):at;
  r.live=s.cars=s.cars.map(c=>({...c,color:COLORS[c.ride[0]]}));
  if(r.car){if(!r.car.traffic.length)r.car.traffic=(s.traffic??[]).map(([z,x,speed,...look])=>({from:z,z,lane:x,x,speed,turn:0,look:sheet(look)}));s.blocks.forEach((b,i)=>r.car.block(i,...b));for(const c of s.cars){if(c.id===s.id)continue;let o=r.car.others.find(o=>o.id===c.id);if(!o)r.car.others.push(o={id:c.id,name:c.name,look:sheet(c.ride),color:c.color,z:c.z,x:c.x,turn:0});
      if(o.heard===c.z&&c.s>0&&c.time==null)continue;o.heard=c.z;if(abs(c.z-o.z)>25)o.z=c.z;o.toZ=c.z+(c.time==null?c.s*(LAG+c.age):0);o.toX=c.x;o.toTurn=c.t;o.speed=c.s}
    r.car.others=r.car.others.filter(o=>s.cars.some(c=>c.id===o.id))}
  return true}
const say=n=>{race.note=n;race.noteAt=race.t};
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
function spray(color,big){race.bits.push({x:(Math.random()-.5)*3.2,y:-.2,vx:(Math.random()-.5)*5,vy:-2-Math.random()*4*big,size:(.25+Math.random()*.35)*big,color,at:race.t,life:.35+Math.random()*.3})}
let before=0;
function frame(now){
  const r=race;if(!r)return;requestAnimationFrame(frame);
  const dt=Math.min(.25,(now-before)/1000||0);before=now;r.t+=dt;
  if(!r.ready){g.fillStyle='#25155e';g.fillRect(0,0,W,H);words('Getting the road ready…',W/2,H/2,20,'#fff');return}
  const c=r.car,wait=(r.startAt-now)/1000;c.cruise(-wait);
  if(wait<=0){
    // A key or an arrow starts gently and turns harder the longer it's held.
    r.held=way?(r.way===way?r.held+dt:0):0;r.way=way;c.steer=way*Math.min(1,.3+r.held*.9);follow(c);
    // Somebody who loaded late starts late, but the clock is the same for everybody.
    const n=Math.max(1,Math.ceil(dt*60));
    for(let i=0;i<n;i++)for(const e of c.step(dt/n)){
      if(e==='bump'){r.shake=1;buzz(10)}else if(e==='knock'){r.shake=1.6;buzz(40);say('Bonk!');for(let k=0;k<8;k++)spray('#b8b2c8',1)}else if(e==='crash'){r.shake=2.2;buzz(60);say('Crash!');for(let k=0;k<14;k++)spray('#e8e2d4',1.6)}else if(e==='land'){r.shake=.8;for(let k=0;k<5;k++)spray('#fff',.8)}
      else if(e==='pass')say(nth(c.place));else if(e==='lap'){say(c.lapNow===r.road.laps?'Last lap!':'Lap '+c.lapNow);buzz(30)}else if(e==='finish'){r.finished=-wait;buzz(60)}}
    r.sky+=c.curve(Math.floor(c.z))*c.speed/MAX*dt*26;
    if(!c.flying&&c.speed>10&&(c.off||r.road.rally)&&Math.random()<dt*40)spray(r.road.grass[1],1)}
  else{c.others_(0);c.place=1+c.others.filter(o=>o.z>c.z).length}
  r.shake*=1-Math.min(1,dt*7);r.bits=r.bits.filter(b=>r.t-b.at<b.life);
  draw(r,c,wait)}

function hills(road){const out=[];for(const layer of[0,1]){const w=W*2,tall=layer?38:62,pts=[];let x=0;while(x<w-1){let wide=Math.min(w-x,30+Math.random()*60);if(w-x-wide<20)wide=w-x;pts.push([x,wide,-tall*(.45+Math.random()*.55)]);x+=wide}
  const p=new Path2D();p.moveTo(0,60);for(const[x,wide,y]of pts)if(road.city){p.lineTo(x,y);p.lineTo(x+wide/2,y);p.lineTo(x+wide/2,y*.6);p.lineTo(x+wide,y*.6)}else{p.lineTo(x,-tall*.3);p.quadraticCurveTo(x+wide/2,y*1.5,x+wide,-tall*.3)}p.lineTo(w,60);p.closePath();out.push([p,road.hills[layer],w])}return out}
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mixed=new Map();
function mix(a,b,t){t=Math.round(t*24)/24;if(!t)return a;const k=a+b+t;let v=mixed.get(k);if(!v){const p=rgb(a),q=rgb(b);v='rgb('+p.map((n,i)=>Math.round(n+(q[i]-n)*t))+')';mixed.set(k,v)}return v}
function quad(color,x1,y1,w1,x2,y2,w2){g.fillStyle=color;g.beginPath();g.moveTo(x1-w1,y1+1);g.lineTo(x1+w1,y1+1);g.lineTo(x2+w2,y2-1);g.lineTo(x2-w2,y2-1);g.fill()}
function words(t,x,y,size,color,alpha=1){g.globalAlpha=alpha;g.font=`900 ${size}px system-ui,sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=Math.max(2,size/9);g.strokeStyle='rgba(20,10,50,.55)';g.strokeText(t,x,y);g.fillStyle=color;g.fillText(t,x,y);g.globalAlpha=1}
const N=VIEW+1,px=new Float32Array(N+1),py=new Float32Array(N+1),ps=new Float32Array(N+1),shown=new Uint8Array(N+1);
function draw(r,c,wait){
  const w=W,h=H,road=r.road,sky=h*.37,wide=w*.36,tall=h*.36,camZ=c.z-BACK,ground=c.ground(),camY=c.y*.8+ground*.2+UP;
  g.save();if(r.shake>.05)g.translate(Math.sin(r.t*61)*r.shake*4,Math.sin(r.t*47)*r.shake*4);
  const grad=g.createLinearGradient(0,0,0,sky*1.15);road.sky.forEach((k,i)=>grad.addColorStop(i/(road.sky.length-1),k));g.fillStyle=grad;g.fillRect(-20,-20,w+40,sky+110);
  g.save();g.translate(0,sky+lim(ground*.25,-30,30));r.hills.forEach(([p,color,l],i)=>{const off=((r.sky*(.5+i*.35))%l+l)%l;g.fillStyle=color;for(const j of[0,1]){g.save();g.translate(j*l-off,0);g.fill(p);g.restore()}});g.fillStyle=road.haze;g.fillRect(-20,40,w+40,160);g.restore();
  if(r.vista){const k=sky*1.12/500,l=1600*k,low=sky+lim(ground*.25,-30,30),off=(r.sky*.6%l+l)%l;g.fillStyle=road.haze;g.fillRect(-20,low,w+40,220);g.fillStyle=road.sky[0];g.fillRect(-20,-20,w+40,60);for(let q=-off-(off<20?l:0);q<w+20;q+=l)g.drawImage(r.vista,q,low-500*k,l+1,600*k)}
  const base=Math.max(0,Math.floor(camZ)),part=camZ-base;let x=0,dx=-c.curve(base)*part*BEND,low=h+1;
  for(let i=0;i<=N;i++){const at=Math.min(base+i,c.size-1),far=i-part,s=DEPTH/Math.max(far,.35);px[i]=w/2+s*(x-c.x*HALF)*wide;py[i]=Math.floor(sky-s*(c.hill(at)-camY)*tall);ps[i]=s*wide;x+=dx;dx+=c.curve(at)*BEND}
  for(let i=0;i<N;i++){shown[i]=i-part>-.65&&py[i+1]<py[i]&&py[i+1]<low?1:0;if(shown[i])low=Math.min(low,py[i+1])}
  const mine=Math.floor(c.z)-base;
  for(let i=N-1;i>=0;i--){
    const at=base+i;if(at>=c.size)continue;const f=lim((i-60)/(N-60),0,1),fog=f*f;
    if(shown[i]){const odd=Math.floor(at/3)%2===0?0:1,y1=py[i],y2=py[i+1],w1=ps[i]*HALF,w2=ps[i+1]*HALF;
      g.fillStyle=mix(road.grass[odd],road.haze,fog);g.fillRect(-20,y2,w+40,y1+1-y2);
      quad(mix(road.edge[odd],road.haze,fog),px[i],y1,w1*1.09,px[i+1],y2,w2*1.09);quad(mix(road.road[odd],road.haze,fog),px[i],y1,w1,px[i+1],y2,w2);
      if(!odd&&road.line&&i<120)for(const l of[-.34,.34])quad(mix(road.line,road.haze,fog),px[i]+l*w1,y1,w1*.014,px[i+1]+l*w2,y2,w2*.014);
      if(road.inside)inside(r,road,i,at,fog)}
    if(i-part>1.2)for(const[kind,side]of c.side(at)){const s=ps[i];
      if(kind===GATE){gate(px[i],py[i],s,at<c.finish-1?'LAP '+(Math.floor(at/c.lap)+2):'FINISH');continue}
      const sx=px[i]+side*HALF*s,wx=THING_W*s,hy=THING_H*s;if(sx+wx/2<0||sx-wx/2>w)continue;
      const cw=r.things.width/10,k=kind>=101?kind-95:kind;g.globalAlpha=1-fog;g.drawImage(r.things,k*cw,0,cw,r.things.height,sx-wx/2,py[i]-hy,wx,hy);g.globalAlpha=1}
    c.blocks.forEach((b,q)=>{if(Math.floor(b.z)!==at%c.lap||i-part<=.6)return;const s=ps[i],cw=r.things.width/10;g.globalAlpha=1-fog;g.drawImage(r.things,(8+q%2)*cw,0,cw,r.things.height,px[i]+b.x*HALF*s-THING_W/2*s,py[i]-THING_H*s,THING_W*s,THING_H*s);g.globalAlpha=1});
    for(const o of[...c.traffic,...c.others])if(Math.floor(o.z)===at&&i-part>.6){const f=o.z-at,s=ps[i]+(ps[i+1]-ps[i])*f,ox=px[i]+(px[i+1]-px[i])*f+o.x*HALF*s,oy=py[i]+(py[i+1]-py[i])*f;
      drawCar(g,o.look,o.turn*.6-c.curve(at)*.08+(o.x-c.x)*-.25,ox,oy,s);if(o.name&&s*3.6>18)words(o.name,ox,oy-3.4*s,12,'#fff')}
    if(i===mine)self(r,c,ground)}
  g.restore();hud(r,c,wait)}
// The lake, or whatever a special road goes round.
function inside(r,road,i,at,fog){const k=road.inside,y1=py[i],y2=py[i+1],w1=ps[i]*HALF,w2=ps[i+1]*HALF,s1=px[i]+3.5*w1,s2=px[i+1]+3.5*w2,e=W+20;if(Math.min(s1,s2)>e)return;
  let color=mix(k.near,k.far,Math.min(1,i/(N*.7)));g.fillStyle=color;g.beginPath();g.moveTo(s1,y1+1);g.lineTo(Math.max(e,s1),y1+1);g.lineTo(Math.max(e,s2),y2-1);g.lineTo(s2,y2-1);g.fill();
  if(k.hot){g.globalAlpha=.16+.16*Math.sin(r.t*2.2+at*.35);g.fillStyle=k.glint;g.fill();g.globalAlpha=1}
  if(fog>.02){g.globalAlpha=fog*.5;g.fillStyle=road.haze;g.fill();g.globalAlpha=1}
  quad(mix(k.bank,road.haze,fog),s1-w1*.1,y1,w1*.14,s2-w2*.1,y2,w2*.14);
  const tall=lim(y1-y2,1,5)*.55;g.fillStyle=k.glint;g.globalAlpha=.5*(1-fog);for(const j of[0,1,2]){const q=(at*37+j*71)%100/100,x=s1+((q+r.t*.03*(j+1))%1)*(W*1.3-s1+40),l=ps[i]*(3+j*2)*(.5+.5*Math.sin(r.t*3+at+j*2));if(l>1&&x<e)g.fillRect(x-l,y2,l*2,tall)}g.globalAlpha=1}
function gate(x,y,s,label){g.save();g.translate(x,y);g.scale(s,s);const b=HALF*1.2;for(const k of[-1,1]){g.fillStyle='#2b2a55';g.fillRect(k*b-.4,-7.4,.8,7.4)}g.fillStyle='#25155e';g.fillRect(-b-.8,-9.6,b*2+1.6,2.8);g.fillStyle='#ffe066';g.font='900 1.7px system-ui,sans-serif';g.textAlign='center';g.fillText(label,0,-7.7);g.restore()}
function self(r,c,ground){
  const s=DEPTH/BACK*W*.36,tall=H*.36,floor=H*.37+DEPTH/BACK*(c.y*.8+ground*.2+UP-ground)*tall,lift=DEPTH/BACK*(c.y-ground)*tall;
  g.save();g.translate(W/2,floor);g.scale(s,s);
  if(lift>2){g.fillStyle='#0004';g.beginPath();g.ellipse(0,0,1.7,.2,0,0,7);g.fill()}
  for(const b of r.bits){const t=r.t-b.at;g.globalAlpha=.75*Math.max(0,1-t/b.life);g.fillStyle=b.color;g.beginPath();g.arc(b.x+b.vx*t,b.y+b.vy*t+6*t*t,b.size*(1+t*2),0,7);g.fill()}g.globalAlpha=1;
  g.translate(0,-lift/s+(c.speed>5&&!c.flying?Math.sin(r.t*40)*(c.off?.07:.015):0));g.rotate((c.spin>0?Math.sin(c.spin*18)*14*c.spin:c.turn*3)*Math.PI/180);
  if(c.turboLeft>0)for(const x of[-.75,.75]){const f=.75+.25*Math.sin(r.t*50+x);g.fillStyle='#35d6f0';g.beginPath();g.ellipse(x,.1,.42*f,f*.8,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(x,0,.2,.42*f,0,0,7);g.fill()}
  drawCar(g,r.mine,c.spin>0?Math.sin(c.spin*14):c.turn,0,0,1);
  if(c.brake){g.fillStyle='#ff2b3fcc';for(const k of[-1.25,1.25]){g.beginPath();g.ellipse(k,-1,.5,.3,0,0,7);g.fill()}}
  g.restore()}
const R=36,boltY=()=>H-R-40;
function hud(r,c,wait){
  const w=W,h=H,y=34;
  words(nth(c.place),w*.16,y+22,34,'#ffe066');words('of '+(c.others.length+1),w*.16,y+40,13,'#fff');
  words(Math.round(c.speed/MAX*290),w/2,y+20,30,'#fff');words('km/h',w/2,y+35,12,'#fff');words('Lap '+c.lapNow+' of '+r.road.laps,w/2,y+56,15,'#fff');
  // The loop from above.
  const m=88,left=w-m-14,top=18,shape=r.road.shape,spot=z=>{const p=(z/c.lap%1)*(shape.length-1),i=Math.min(Math.floor(p),shape.length-2),f=p-i;return[left+(shape[i][0]+(shape[i+1][0]-shape[i][0])*f)*m,top+(shape[i][1]+(shape[i+1][1]-shape[i][1])*f)*m]};
  g.beginPath();shape.forEach(([x,y],i)=>i?g.lineTo(left+x*m,top+y*m):g.moveTo(left+x*m,top+y*m));g.closePath();g.lineJoin='round';g.strokeStyle='#120b338c';g.lineWidth=10;g.stroke();if(r.road.inside){g.fillStyle=r.road.inside.near;g.fill()}g.strokeStyle='#fffffff2';g.lineWidth=4;g.stroke();
  const mine=r.live.find(o=>o.id===r.id);for(const[z,color,q]of[...c.others.map(o=>[o.z,o.color,5]),[c.z,mine?.color||'#fff',7.5]]){const[x,y]=spot(z);g.fillStyle=q>6?'#fff':'#120b33';g.beginPath();g.arc(x,y,q+2,0,7);g.fill();g.fillStyle=color;g.beginPath();g.arc(x,y,q-1,0,7);g.fill()}
  if(wait>0){words(Math.ceil(wait),w/2,h*.36,90,'#ffe066');const touch=matchMedia('(pointer:coarse)').matches;words(touch?'Drag anywhere to steer, or hold the arrows.':'Steer with the mouse or the arrow keys',w/2,h*.36+34,15,'#fff');if(touch)words('Use a second finger to brake.',w/2,h*.36+56,15,'#fff')}
  else if(-wait<.9)words('GO!',w/2,h*.36,80,'#7df0a0');
  else if(c.over){const p=mine?.time!=null?1+r.live.filter(o=>o.time!=null&&o.time<mine.time).length:c.place;words(nth(p)+' place!',w/2,h*.32,40,'#ffe066');words('Waiting for the others',w/2,h*.32+30,16,'#fff')}
  else if(r.t-r.noteAt<1.1)words(r.note,w/2,h*.3-(r.t-r.noteAt)*14,32,'#ffe066',lim(2.2-(r.t-r.noteAt)*2,0,1));
  else if(c.slip)words('Slipstream!',w/2,h*.3,16,'#9fe8ff');
  const by=boltY();
  for(const k of[-1,1]){const on=c.brake||(k<0?held.left:held.right),cx=w/2+k*w*.35;g.fillStyle=on?'#ffffff73':'#ffffff33';g.beginPath();g.arc(cx,by,R*1.05,0,7);g.fill();g.fillStyle=on?'#25155e':'#ffffffd9';g.beginPath();g.moveTo(cx+k*R*.5,by);g.lineTo(cx-k*R*.3,by-R*.5);g.lineTo(cx-k*R*.3,by+R*.5);g.fill()}
  const full=c.charge>=1,cx=w/2,q=R*.5;g.fillStyle=full?(Math.floor(r.t*5)%2?'#ff6db5':'#f0449a'):'#00000059';g.beginPath();g.arc(cx,by,R,0,7);g.fill();g.lineWidth=5;g.strokeStyle='#ffffff40';g.stroke();
  g.strokeStyle='#35d6f0';g.beginPath();g.arc(cx,by,R,-Math.PI/2,-Math.PI/2+Math.PI*2*(c.turboLeft>0?c.turboLeft/2.2:c.charge));g.stroke();
  g.fillStyle=full?'#fff':'#ffffff99';g.beginPath();for(const[a,b]of[[.25,-1.15],[-.65,.15],[-.05,.15],[-.25,1.15],[.65,-.2],[.05,-.2]])g.lineTo(cx+q*a,by+q*b);g.fill()}

// ---- Fingers and the mouse ----
/** Where the mouse is across the road, from -1.1 to 1.1, or null while somebody steers with keys. The car heads for it, like it does for a finger. */
let mouse=null;
const point=e=>{if(race&&e.pointerType==='mouse'&&!keys.has('left')&&!keys.has('right'))mouse=Math.max(-1.1,Math.min(1.1,(e.clientX-innerWidth/2)/(W*.42)))};
// Anywhere on the page counts, not only the picture of the road.
addEventListener('pointermove',point);addEventListener('pointerdown',e=>{if(!race||e.pointerType!=='mouse'||e.target.closest?.('#pause,#strip'))return;e.preventDefault();point(e);if(e.button===0)turbo()});
const follow=c=>{if(mouse!=null&&!way&&!fingers.size){c.aim=c.x;c.drag(mouse-c.x)}};
const fingers=new Map(),keys=new Set(),held={left:false,right:false};let way=0;
const onButton=(x,y,k,reach)=>Math.hypot(x-W/2-k*W*.35,y-boltY())<R*reach;
function hands(){const c=race?.car;held.left=held.right=false;way=0;if(!c)return;
  let drags=0;for(const f of fingers.values()){if(f.does==='p'){if(f.x<W/2)held.left=true;else held.right=true}else if(f.does==='d')drags++}
  if(drags){if(c.aim==null)c.drag(0)}else c.aim=null;
  if(keys.has('left'))held.left=true;if(keys.has('right'))held.right=true;
  const l=held.left,r=held.right;c.brake=keys.has('down')||l&&r||drags>1||drags===1&&(l||r);way=drags||l===r?0:l?-1:1}
cv.onpointerdown=e=>{e.preventDefault();if(e.pointerType==='mouse')return;try{cv.setPointerCapture(e.pointerId)}catch(x){}const x=e.clientX-X,y=e.clientY-TOP;let does='d';
  if(Math.hypot(x-W/2,y-boltY())<R*1.35){does='b';turbo()}else if(onButton(x,y,-1,1.5)||onButton(x,y,1,1.5))does='p';
  fingers.set(e.pointerId,{x,does});hands()};
cv.onpointermove=e=>{const f=fingers.get(e.pointerId);if(!f)return;const x=e.clientX-X,y=e.clientY-TOP;
  if(f.does==='p'&&!onButton(x,y,-1,1.9)&&!onButton(x,y,1,1.9)){f.does='d';f.x=x}
  if(f.does==='d'&&race?.car&&[...fingers.values()].find(o=>o.does==='d')===f)race.car.drag((x-f.x)/W*DRAG);
  f.x=x;hands()};
cv.onpointerup=cv.onpointercancel=e=>{fingers.delete(e.pointerId);hands()};
for(const t of['touchstart','touchmove','contextmenu'])cv.addEventListener(t,e=>e.preventDefault(),{passive:false});

function turbo(){if(race?.car&&race.startAt<performance.now()&&race.car.boost()){say('Turbo!');buzz(30)}}
const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down'};
addEventListener('keydown',e=>{if(!race)return;if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();if(!e.repeat)turbo()}else if(KEYS[e.code]){e.preventDefault();keys.add(KEYS[e.code]);if(e.code!=='ArrowDown'&&e.code!=='KeyS')mouse=null;hands()}});
addEventListener('keyup',e=>{if(KEYS[e.code]){keys.delete(KEYS[e.code]);hands()}});addEventListener('blur',()=>{mouse=null;keys.clear();fingers.clear();hands()});

/** Says where our car is and hears where the others are, about ten times a second. */
async function poll(){
  clearTimeout(poll_);const r=race;if(!r||busy)return;busy=true;
  try{const c=r.car,hit=c?[...c.knocked]:[],from=performance.now();const[code,s]=c?await E.raw('at',{round:r.round,z:+c.z.toFixed(2),x:+c.x.toFixed(3),s:+c.speed.toFixed(2),t:+c.turn.toFixed(2),lag:+LAG.toFixed(3),...(r.finished?{time:+r.finished.toFixed(3)}:{}),...(hit.length?{hit:hit.map(i=>[i,c.blocks[i].toZ.toFixed(2),c.blocks[i].toX.toFixed(3)]).join(';')}:{})}):await E.raw('state');
    LAG+=(Math.min(.5,(performance.now()-from)/2000)-LAG)*.2;if(code===200){for(const i of hit)c.knocked.delete(i);if(!s.gone)E.got(s)}}catch(e){}
  busy=false;if(race)poll_=setTimeout(poll,90)}
