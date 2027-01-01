// Banana Rally Party's road, from the app's kart page. The race runs on the server (server/kart.js), and this drives the same car (kartcar.js) here too, so
// it answers right away. The room is together.js, and what goes on between races is party.js.
import {Car,lim,MAX,EDGE,abs,sign,spread} from './kartcar.js';
import {nth} from './party.js';
import {COLORS,drawCar,sheet} from './garage.js';
let E;export const use=e=>{E=e};
const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.className='road';document.body.append(cv);
let busy=false,poll_,race=null,LAG=.05;

// ---- The race ----
const HALF=10,BACK=4.6,UP=5,DEPTH=.84,BEND=.005,DRAG=2.4,THING_W=8,THING_H=10,VIEW=190,GATE=100,CITY=200,RES=24,LOW=.5,R=40;
let W=0,H=0,X=0,/** The bar with the room's code, above the road. */ TOP=0;
function size(){const r=Math.min(devicePixelRatio||1,2);TOP=document.getElementById('strip').offsetHeight;H=innerHeight-TOP;W=Math.min(innerWidth,H*.8);X=(innerWidth-W)/2;cv.style.top=TOP+'px';cv.style.height=H+'px';cv.style.left=X+'px';cv.style.width=W+'px';cv.width=W*r;cv.height=H*r;g.setTransform(r,0,0,r,0,0)}
addEventListener('resize',()=>{if(race)size()});
const picture=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
export function leave(){if(race){race=null;clearTimeout(poll_);keys.clear();fingers.clear();cv.classList.remove('on')}}
/** Shows the race. False if we aren't in it. */
export function drive(s){
  if(!s.c){leave();return false}
  if(!race||race.round!==s.round){
    const r=race={round:s.round,offset:null,ready:false,car:null,others:new Map(),bits:[],note:'',noteAt:-9,wetAt:-9,gotAt:-9,shake:0,sky:0,t:0,heard:-1,s:null};mouse=null;cv.classList.add('on');size();
    // Tries again if the line drops something.
    const load=async()=>{const k=await(await fetch(`kart/road-${s.road}.json`)).json();[r.things,r.art]=await Promise.all([picture(`race/things-${k.track}.png`),picture('kart/art.png')]);k.names=s.who.map(w=>w[0]);k.colors=s.who.map(w=>COLORS[w[1][0]]);r.looks=s.who.map(w=>sheet(w[1]));
      const n=k.length;k.wet=spread(k.wet,n,1/30);k.ice=spread(k.ice,n);k.shut=spread(k.shut,n);k.town=spread(k.city,n);k.stripes=spread(k.stripes,n);k.falls=new Set(k.falls);k.sides=new Map(k.side.map(([i,...l])=>[i,l]));k.things=k.things.map(([id,kind,z,x,phase])=>({id,kind:k.kinds[kind],z,x,phase,hop:-9}));k.byId=new Map(k.things.map(t=>[t.id,t]));
      r.road=k;r.car=new Car(k);r.hills=hills(k);r.car.hear(r.s.c,0);r.car.behind=0;r.car.x=r.s.c.x;r.ready=true};
    (async()=>{while(race===r&&!r.ready)try{await load()}catch(e){await new Promise(k=>setTimeout(k,500))}})();requestAnimationFrame(frame);poll()}
  const r=race,now=performance.now()/1000,to=s.t+LAG-now;
  // How far apart the two clocks are, evened out.
  r.offset=r.offset==null||abs(to-r.offset)>.4?to:r.offset+(to-r.offset)*.1;r.s=s;
  if(!r.ready)return true;
  r.car.hear(s.c,s.t>0?lim(now+r.offset-s.t,0,.4):0);
  for(const[look,z,x,speed,turn,air,spin,mood,with_,item]of s.cars){let o=r.others.get(look);const first=!o;if(first)r.others.set(look,o={look,z,x,turn});if(abs(z-o.z)>25)o.z=z;Object.assign(o,{toZ:z,at:s.t,toX:x,toTurn:turn,speed,air,spin,mood,with_,item})}
  for(const[id,z]of s.moved){const t=r.road.byId.get(id);if(t)t.z=z}for(const[id,at]of s.hops){const t=r.road.byId.get(id);if(t)t.hop=at}
  r.off=new Set(s.off);for(const[n,e]of s.news)if(n>r.heard){r.heard=n;told(e)}
  return true}
const say=n=>{race.note=n;race.noteAt=race.t};
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
function spray(color,big){race.bits.push({x:(Math.random()-.5)*3.2,y:-.2,vx:(Math.random()-.5)*5,vy:-2-Math.random()*4*big,size:(.2+Math.random()*.3)*big,color,at:race.t,life:.35+Math.random()*.3})}
const SAYS={PAD:'Zoom!',SPIN:'Whoops!',STUCK:'Sticky!',FALL:'Slippery!',WALKER:'Oops, sorry!',DUCKS:'Quack!',CRASH:'Bonk!',JUMP:'Wheee!',POP:'The bubble saved you!',HIT:'Got one!',SLEEP:'Zzz…',SWAP:'Switcheroo!',INCOMING:'Look out!'};
function told(e){const r=race,c=r.car;
  if(SAYS[e])say(SAYS[e]);if(e==='PASS')say(nth(c.place));if(e==='GOT')r.gotAt=r.t;
  if(e==='SPIN'){r.shake=1.6;for(let i=0;i<12;i++)spray('#fff0a0',1.3)}if(e==='CRASH'){r.shake=1.6;for(let i=0;i<10;i++)spray('#ffc27a',1.4);if(c.at(r.road.shut)&&c.aim!=null){c.aim=-c.at(r.road.shut)*.25;c.slide=0}}
  if(e==='SPLASH')for(let i=0;i<16;i++)spray('#8a5f3c',1.4);if(e==='FALL'){r.wetAt=r.t;for(let i=0;i<24;i++)spray('#d9f4ff',1.8)}if(e==='BUMP')r.shake=.8;if(e==='SWAP'){r.shake=1;if(c.aim!=null)c.aim=c.x}
  buzz(['SPIN','CRASH','STUCK','WALKER','DUCKS','POP','SWAP','INCOMING','FINISH','FALL'].includes(e)?40:10)}

const across=(t,phase,speed,every)=>{const q=t+phase,go=q%every*speed-1.35,way=Math.floor(q/every)%2?-1:1;return go>1.35?1.35*way:go*way};
let before=0;
function frame(now){
  const r=race;if(!r)return;requestAnimationFrame(frame);
  const dt=Math.min(.25,(now-before)/1000||0);before=now;r.t+=dt;
  if(!r.ready){g.fillStyle='#25155e';g.fillRect(0,0,W,H);words('Getting the road ready…',W/2,H/2,20,'#fff');return}
  const c=r.car,k=r.road,T=now/1000+r.offset;r.now=T;r.wind=k.windy&&T>0?Math.sin(T*.35+k.same):0;
  // A key steers for a spot to that side, further over the longer it's held.
  if(way){r.held=r.way===way?r.held+dt:0;c.aim=lim(c.x+way*Math.min(.3,.08+r.held*.3),-1.2,1.2)}else if(r.way)c.aim=null;r.way=way;follow(c);
  if(T>0){const n=Math.max(1,Math.ceil(dt*60));for(let i=0;i<n;i++)c.step(dt/n,r.wind)}
  for(const o of r.others.values()){const z=o.toZ+(T>0?o.speed*lim(T-Math.max(0,o.at),0,.5):0);o.z+=o.speed*(T>0?dt:0);o.z+=(z-o.z)*Math.min(1,dt*10);o.x+=(o.toX-o.x)*Math.min(1,dt*12);o.turn+=(o.toTurn-o.turn)*Math.min(1,dt*10);if(o.spin>0)o.spin-=dt}
  for(const t of k.things)if(t.kind==='WALKER')t.x=across(Math.max(T,0),t.phase,.34,9);else if(t.kind==='DUCK')t.x=across(Math.max(T,0),t.phase,.3,9.5);else if(t.kind==='BALL')t.x=1.25*Math.sin(Math.max(T,0)*.9+t.phase);
  r.sky+=c.at(k.curve)*c.speed/MAX*dt*26;
  if(!c.flying&&c.speed>12&&Math.random()<dt*40){if(c.at(k.wet)>.2&&!c.at(k.ice))spray('#bfebff',1);else if(abs(c.x)>EDGE)spray(k.grass[1],1)}
  if(c.boost>0&&Math.random()<dt*50)spray(Math.random()<.5?'#ffb92e':'#ff6a3c',.9);
  r.shake*=1-Math.min(1,dt*7);r.bits=r.bits.filter(b=>r.t-b.at<b.life);
  draw(r,c,k,T)}

function hills(road){const out=[];for(const layer of[0,1]){const w=W*2,tall=layer?38:62,pts=[];let x=0;while(x<w-1){let wide=Math.min(w-x,30+Math.random()*60);if(w-x-wide<20)wide=w-x;pts.push([x,wide,-tall*(.45+Math.random()*.55)]);x+=wide}
  const p=new Path2D();p.moveTo(0,60);for(const[x,wide,y]of pts){p.lineTo(x,-tall*.3);p.quadraticCurveTo(x+wide/2,y*1.5,x+wide,-tall*.3)}p.lineTo(w,60);p.closePath();out.push([p,road.hills[layer],w])}return out}
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mixed=new Map();
function mix(a,b,t){t=Math.round(t*24)/24;if(!t)return a;const k=a+b+t;let v=mixed.get(k);if(!v){const p=rgb(a),q=rgb(b);v='rgb('+p.map((n,i)=>Math.round(n+(q[i]-n)*t))+')';mixed.set(k,v)}return v}
function quad(color,x1,y1,w1,x2,y2,w2){g.fillStyle=color;g.beginPath();g.moveTo(x1-w1,y1+1);g.lineTo(x1+w1,y1+1);g.lineTo(x2+w2,y2-1);g.lineTo(x2-w2,y2-1);g.fill()}
function words(t,x,y,size,color,alpha=1){g.globalAlpha=alpha;g.font=`900 ${size}px system-ui,sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=Math.max(2,size/9);g.strokeStyle='rgba(20,10,50,.55)';g.strokeText(t,x,y);g.fillStyle=color;g.fillText(t,x,y);g.globalAlpha=1}
function gate(x,y,s,label){g.save();g.translate(x,y);g.scale(s,s);const b=HALF*1.2;for(const k of[-1,1]){g.fillStyle='#2b2a55';g.fillRect(k*b-.4,-7.4,.8,7.4)}g.fillStyle='#25155e';g.fillRect(-b-.8,-9.6,b*2+1.6,2.8);g.fillStyle='#ffe066';g.font='900 1.7px system-ui,sans-serif';g.textAlign='center';g.fillText(label,0,-7.7);g.restore()}
const N=VIEW+1,px=new Float32Array(N+1),py=new Float32Array(N+1),ps=new Float32Array(N+1),shown=new Uint8Array(N+1);
/** One of the pictures the main phone drew, standing at x, y. */
function art(r,name,x,y,s,flip,turn){const a=r.road.art[name];if(!a)return;const h=r.art.height,tall=a[2]+LOW;if(x+a[1]*s/2<0||x-a[1]*s/2>W)return;
  const put=(x,y)=>g.drawImage(r.art,a[0]*RES,h-tall*RES,a[1]*RES,tall*RES,x-a[1]*s/2,y-a[2]*s,a[1]*s,tall*s);
  if(!flip&&!turn)return put(x,y);g.save();g.translate(x,y-(turn?1.35*s:0));if(turn)g.rotate(turn);if(flip)g.scale(-1,1);put(0,turn?1.35*s:0);g.restore()}
function emoji(t,x,y,size,turn=0){if(size<2)return;size=Math.min(size,160);g.save();g.translate(x,y);if(turn)g.rotate(turn);g.font=size+'px system-ui,sans-serif';g.textAlign='center';g.fillStyle='#fff';g.fillText(t,0,size*.35);g.restore()}
const oval=(x,y,rx,ry,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()};
const shape=(color,...p)=>{g.fillStyle=color;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()};
function thing(r,t,x,y,s){
  const T=Math.max(r.now,0),hop=T-t.hop>=0&&T-t.hop<.6?Math.sin((T-t.hop)/.6*Math.PI):0,left=Math.floor((T+t.phase)/(t.kind==='DUCK'?9.5:9))%2===1;
  switch(t.kind){
    case'BOX':art(r,'BOX',x,y-(.12+.12*Math.sin(r.t*3+t.x*9))*s,s);break;
    case'WALKER':art(r,'WALKER'+Math.floor(t.phase*10)%12+(hop?2:Math.floor(r.t*3.5+t.phase)%2),x,y-(hop?hop-1:0)*1.6*s*(hop?1:0),s,left);break;
    case'DUCK':{const big=!r.road.things.some(o=>o.kind==='DUCK'&&abs(o.z-t.z)<1&&o.phase>t.phase);art(r,'DUCK'+(big?1:0)+(hop?1:0),x,y-(hop?(hop-1)*1.8*s:abs(Math.sin(r.t*9+t.phase))*.12*s),s,left);break}
    case'BALL':art(r,'BALL',x,y,s,false,t.x*7.3);break;
    case'PAD':g.save();g.translate(x,y);g.scale(s,s);for(let k=0;k<6;k++){const q=-k*.32;shape(Math.floor(r.t*8)%3===k%3?'#fff':'#ff7a1a',-2,q,0,q-.42,2,q,2,q+.2,0,q-.2,-2,q+.2)}g.restore();break;
    case'RAMP':g.save();g.translate(x,y);g.scale(s,s);shape('#8b4df2',-3,0,-2.7,-1.2,2.7,-1.2,3,0);for(let k=-1;k<2;k++)shape('#ffe066',k*1.7-.6,-.2,k*1.7,-.95,k*1.7+.6,-.2);g.restore();break;
    case'PUDDLE':oval(x,y,2.6*s,.39*s,'#4a2f1b');oval(x,y-.03*s,2.2*s,.29*s,'#7a5232');oval(x-.45*s,y-.12*s,.75*s,.08*s,'#a97c52');oval(x+1.15*s,y+.05*s,.35*s,.05*s,'#a97c52');break;
    case'HONEYPOT':oval(x,y,2.3*s,.36*s,'#e39a1ff2');oval(x-2*s,y+.06*s,.85*s,.18*s,'#e39a1ff2');oval(x-.3*s,y-.15*s,.9*s,.1*s,'#ffe08ab3');break;
    default:art(r,t.kind,x,y,s)}}
/** A car with whatever is going on around it. The canvas is at its wheels, a piece of road to a unit. */
function car(r,k,turn){
  if(k.air>.1)oval(0,0,1.6,.18,'#0004');g.translate(0,-k.air);if(k.spin>0)g.rotate(Math.sin(k.spin*18)*14*Math.min(1,k.spin)*Math.PI/180);
  if(k.fast)for(const x of[-.75,.75]){const f=.75+.25*Math.sin(r.t*50+x);oval(x,.1,.42*f,f*.8,'#35d6f0');oval(x,0,.2,.42*f,'#fff')}
  drawCar(g,r.looks[k.look],k.spin>0?Math.sin(k.spin*14):turn,0,0,1);
  if(k.kiting){const x=Math.sin(r.t*3)*.6;g.strokeStyle='#fff';g.lineWidth=.06;g.beginPath();g.moveTo(0,-2);g.lineTo(x,-6.4);g.stroke();shape('#f0449a',x,-8.6,x+1.3,-7.3,x,-5.4,x-1.3,-7.3)}
  if(k.safe){oval(0,-1.3,2.5,2.5,'#9fe8ff40');g.strokeStyle='#ffffffcc';g.lineWidth=.1;g.beginPath();g.arc(0,-1.3,2.5,0,7);g.stroke()}
  if(k.sticky)for(let i=-2;i<3;i++)oval(i*.7,-.25,.4,.42,'#e39a1fe6')}
const MOODS=[null,'💤','🎉','💫','🧲'];
function draw(r,c,road,T){
  const w=W,h=H,sky=h*.37,wide=w*.36,tall=h*.36,z=c.z+c.behind,camZ=z-BACK,flat=Math.floor(z),ground=road.y[flat]+(road.y[Math.min(flat+1,road.length-1)]-road.y[flat])*(z-flat),camY=ground+c.air*.55+UP;
  const fog=road.fog[0]>=0&&z>=road.fog[0]&&z<=road.fog[1],dark=road.dark>=0&&z>=road.dark,veil=fog?'#dde4ee':road.haze;
  g.save();if(r.shake>.05)g.translate(Math.sin(r.t*61)*r.shake*4,Math.sin(r.t*47)*r.shake*4);
  const grad=g.createLinearGradient(0,0,0,sky*1.15);road.sky.forEach((k,i)=>grad.addColorStop(i/(road.sky.length-1),k));g.fillStyle=grad;g.fillRect(-20,-20,w+40,sky+110);
  g.save();g.translate(0,sky+lim(ground*.25,-30,30));r.hills.forEach(([p,color,l],i)=>{const off=((r.sky*(.5+i*.35))%l+l)%l;g.fillStyle=color;for(const j of[0,1]){g.save();g.translate(j*l-off,0);g.fill(p);g.restore()}});g.fillStyle=road.haze;g.fillRect(-20,40,w+40,160);g.restore();
  if(fog){g.fillStyle='#dde4eeb3';g.fillRect(-20,-20,w+40,sky+110)}
  const base=Math.max(0,Math.floor(camZ)),part=camZ-base;let x=0,dx=-road.curve[base]*part*BEND,low=h+1;
  for(let i=0;i<=N;i++){const at=Math.min(base+i,road.length-1),far=i-part,s=DEPTH/Math.max(far,.35);px[i]=w/2+s*(x-c.x*HALF)*wide;py[i]=Math.floor(sky-s*(road.y[at]-camY)*tall);ps[i]=s*wide;x+=dx;dx+=road.curve[at]*BEND}
  for(let i=0;i<N;i++){shown[i]=i-part>-.65&&py[i+1]<py[i]&&py[i+1]<low?1:0;if(shown[i])low=Math.min(low,py[i+1])}
  const on=new Map(),put=(z,draw)=>{const at=Math.floor(z);if(z<base||z>=base+N)return;if(!on.has(at))on.set(at,[]);on.get(at).push([z-at,draw])};
  const spot=(i,f,x)=>{const s=ps[i]+(ps[i+1]-ps[i])*f;return[px[i]+(px[i+1]-px[i])*f+x*HALF*s,py[i]+(py[i+1]-py[i])*f,s]};
  for(const t of road.things)if(!r.off?.has(t.id))put(t.z,(i,f)=>{if(i-part>1)thing(r,t,...spot(i,f,t.x))});
  for(const[kind,z,x]of r.s.drops)put(z,(i,f)=>{if(i-part>1)thing(r,{kind:road.kinds[kind],z,x,phase:0,hop:-9},...spot(i,f,x))});
  for(const o of r.others.values())put(o.z,(i,f)=>{if(i-part<=.6)return;const[ox,oy,s]=spot(i,f,o.x),k=o.with_;if(ox<-4*s||ox>w+4*s)return;
    g.save();g.translate(ox,oy);g.scale(s,s);car(r,{look:o.look,air:o.air,spin:o.spin,fast:k&1,safe:k&2,sticky:k&4,kiting:k&8},lim(o.turn*.6-road.curve[base+i]*.08+(o.x-c.x)*-.25,-1,1));g.restore();
    const m=MOODS[o.mood];if(m)emoji(m,ox,oy-(3.4+o.air)*s,1.6*s);if(s*3.6>22)words(road.names[o.look]+(o.item?' '+o.item:''),ox,oy-(m?4.6:2.8+o.air)*s,12,'#fff')});
  const ago=lim(T-r.s.t,0,.4);for(const[icon,z,x,speed,up,still]of r.s.shots)put(z+speed*ago,(i,f)=>{if(i-part>.8){const[sx,sy,s]=spot(i,f,x);emoji(icon,sx,sy-up*4*s,2.6*s,still?0:r.t*12)}});
  const mine=Math.floor(z)-base,clear=fog?14:60,thick=fog?75:N;
  for(let i=N-1;i>=0;i--){
    const at=base+i;if(at>=road.length)continue;const f=lim((i-clear)/(thick-clear),0,1),haze=fog?f:f*f,s=ps[i];
    if(shown[i]){const odd=Math.floor(at/3)%2===0?0:1,y1=py[i],y2=py[i+1],w1=s*HALF,w2=ps[i+1]*HALF,x1=px[i],x2=px[i+1],town=road.town[at],wet=road.wet[at],ice=road.ice[at],shut=road.shut[at];
      const lane=(color,l,q)=>quad(color,x1+l*w1,y1,w1*q,x2+l*w2,y2,w2*q);
      g.fillStyle=mix(town?['#c9c4d6','#bdb7cc'][odd]:road.grass[odd],veil,haze);g.fillRect(-20,y2,w+40,y1+1-y2);
      lane(mix(town?['#f4f2fa','#e0dceb'][odd]:['#ffffff','#ff7ab8'][odd],veil,haze),0,1.08);lane(mix(road.road[odd],veil,haze),0,1);
      if(wet>0){g.globalAlpha=(ice?.85:.5)*wet*(1-haze);lane(ice?'#d5f2ff':'#5fa9d6',0,1);g.globalAlpha=1}
      if(road.stripes[at])for(let l=-4;l<5;l++)lane(mix('#ffffff',veil,haze),l*.22,.06);
      else if(shut)lane(mix('#c9925a',veil,haze),shut*.52,.48);
      else if(!odd&&i<120)for(const l of[-.34,.34])lane(mix(ice?'#ffffff':road.line,veil,haze),l,.014);
      if(wet>.3&&at*7%5===0)lane('#ffffff66',Math.sin(at*3)*.7,.05)}
    if(i-part>1.2&&haze<.98){
      for(const[kind,side]of road.sides.get(at)||[]){const sx=px[i]+side*HALF*s;
        if(kind===GATE){gate(px[i],py[i],s,'FINISH');continue}
        if(kind>=CITY){art(r,'HOUSE'+(kind-CITY)+(dark?1:0),sx,py[i],s);continue}
        const wx=THING_W*s,hy=THING_H*s;if(sx+wx/2<0||sx-wx/2>w)continue;const cw=r.things.width/10,k=kind>=101?kind-95:kind;g.globalAlpha=1-haze;g.drawImage(r.things,k*cw,0,cw,r.things.height,sx-wx/2,py[i]-hy,wx,hy);g.globalAlpha=1}
      if(road.shut[at]&&at%4===0)art(r,'CONE',px[i]+road.shut[at]*.05*HALF*s,py[i],s);
      if(road.windy&&at%60===0){g.save();g.translate(px[i]-1.3*HALF*s,py[i]);g.scale(s,s);g.strokeStyle='#e8ecf8';g.lineWidth=.18;g.beginPath();g.moveTo(0,0);g.lineTo(0,-5);g.stroke();g.translate(0,-4.9);g.scale(r.wind<0?-1:1,1);g.rotate(((1-Math.min(1,abs(r.wind)*1.4))*70+Math.sin(r.t*8)*5)*Math.PI/180);for(let k=0;k<5;k++){g.fillStyle=k%2?'#fff':'#ff7a2e';g.fillRect(k*.6,-.5+k*.05,.62,1-k*.1)}g.restore()}}
    if(haze<.95)on.get(at)?.sort((a,b)=>b[0]-a[0]).forEach(([f,d])=>d(i,f));
    if(road.falls.has(at)&&i-part>1.4)art(r,'FALL',px[i],py[i],s);
    if(i===mine)self(r,c,road,sky,tall,ground,camY)}
  if(dark){const cy=H-R*5.6,k=g.createRadialGradient(w/2,cy,0,w/2,cy,Math.max(w*.72,h*.36));k.addColorStop(0,'#08042000');k.addColorStop(.45,'#08042033');k.addColorStop(1,'#080420e0');g.fillStyle=k;g.fillRect(-20,-20,w+40,h+40)}
  g.restore();
  if(r.t-r.wetAt<1.3)for(let i=0;i<14;i++){const t=(r.t-r.wetAt)/1.3,q=6+i*7%13;g.globalAlpha=.65*(1-t);oval(i*61%100/100*w,i*37%100/100*h+t*120,q,q*1.25,'#d9f4ff');g.globalAlpha=1}
  if(c.dizzy>0)for(let i=0;i<70;i++){g.save();g.globalAlpha=Math.min(1,c.dizzy);g.translate(i*61%100/100*w+Math.sin(r.t*2+i)*14,(i*37%100/100*h+r.t*(60+i%5*25))%h);g.rotate(r.t*3.5+i*.7);g.fillStyle=['#ff5c7a','#ffc93b','#4cc96b','#35b6f0','#8b4df2'][i%5];g.fillRect(-9,-5,18,10);g.restore()}
  hud(r,c,road,T)}
function self(r,c,road,sky,tall,ground,camY){
  const s=DEPTH/BACK*W*.36,y=sky+DEPTH/BACK*(camY-ground)*tall;
  g.save();g.translate(W/2,y);g.scale(s,s);
  for(const b of r.bits){const t=r.t-b.at;g.globalAlpha=.8*Math.max(0,1-t/b.life);oval(b.x+b.vx*t,b.y+b.vy*t+6*t*t,b.size*(1+t*2),b.size*(1+t*2),b.color)}g.globalAlpha=1;
  if(c.speed>5&&!c.flying)g.translate(0,Math.sin(r.t*40)*(abs(c.x)>EDGE?.07:.015));g.rotate(c.turn*3*Math.PI/180);
  car(r,{look:r.s.c.look,air:c.air,spin:c.spin,fast:c.boost>0,safe:c.shield>0,sticky:c.stuck>0,kiting:c.kite>0},lim(c.turn+(c.slide-c.turn*1.9)*.15,-1,1));
  if(c.brake)for(const k of[-1.25,1.25])oval(k,-1,.5,.3,'#ff2b3fcc');g.restore();
  const m=c.sleep>0?1:c.dizzy>0?2:c.spin>0?3:c.pull>0?4:0;if(m)emoji(MOODS[m],W/2,y-(3.6+c.air)*s,1.8*s)}
const itemY=()=>H-R-34;
function hud(r,c,road,T){
  const w=W,h=H,y=8,l=w*.29,e=w*.72,q=y+24,at=z=>l+(e-l)*lim(z/road.finish,0,1);
  words(nth(c.place),w*.15,y+34,34,c.place<=3?'#ffe066':'#fff');words('of '+(r.others.size+1),w*.15,y+52,13,'#fff');if(road.coins)words('🪙 '+c.coins,w*.86,y+31,18,'#fff');
  // How far everyone is along the road.
  g.lineCap='round';for(const[wide,color]of[[7,'#120b3380'],[3,'#ffffffe6']]){g.lineWidth=wide;g.strokeStyle=color;g.beginPath();g.moveTo(l,q);g.lineTo(e,q);g.stroke()}
  for(const o of r.others.values()){oval(at(o.z),q,5,5,'#120b33');oval(at(o.z),q,4,4,road.colors[o.look])}oval(at(c.z),q,8,8,'#fff');oval(at(c.z),q,6,6,road.colors[r.s.c.look]);emoji('🏁',e+16,q,15);
  if(T<0){words(Math.ceil(-T),w/2,h*.21,80,'#ffe066');(matchMedia('(pointer:coarse)').matches?['Drag anywhere to steer. A second finger brakes.','Drive through a gift box, then tap the','button to use what you get.']:['Steer with the mouse or the arrow keys','Drive through a gift box, then press space','to use what you get.']).forEach((t,i)=>words(t,w/2,h*.21+32+i*22,Math.min(16,w/24),'#fff'))}
  else if(T<.9)words('GO!',w/2,h*.34,80,'#7df0a0');
  else if(c.over){words(nth(c.place)+' place!',w/2,h*.3,40,'#ffe066');words('Waiting for the others',w/2,h*.3+30,16,'#fff')}
  else if(r.t-r.noteAt<1.1)words(r.note,w/2,h*.28-(r.t-r.noteAt)*14,Math.min(32,w/12),'#ffe066',lim(2.2-(r.t-r.noteAt)*2,0,1));
  // What's in hand.
  const pop=lim(1-(r.t-r.gotAt)/.3,0,1),b=itemY(),k=R*(1+pop*.3),item=r.used?null:c.item;oval(w/2,b,k,k,'#25155eb3');g.lineWidth=4;g.strokeStyle=item?'#ffe066':'#ffffff66';g.beginPath();g.arc(w/2,b,k,0,7);g.stroke();
  if(item){emoji(item[0],w/2,b,R*1.05);if(c.left>1)words('×'+c.left,w/2+R*.7,b+R*.7,16,'#fff');words(item[1]+(item[2]?matchMedia('(pointer:coarse)').matches?' · swipe up to throw':' · up throws it':''),w/2,b-R-12,14,'#fff')}}

// ---- Fingers and the mouse ----
/** Where the mouse is across the road, from -1.1 to 1.1, or null while somebody steers with keys. The car heads for it, like it does for a finger. */
let mouse=null;
const point=e=>{if(race&&e.pointerType==='mouse'&&!keys.has('left')&&!keys.has('right'))mouse=Math.max(-1.1,Math.min(1.1,(e.clientX-innerWidth/2)/(W*.42)))};
// Anywhere on the page counts, not only the picture of the road.
addEventListener('pointermove',point);addEventListener('pointerdown',e=>{if(!race||e.pointerType!=='mouse'||e.target.closest?.('#pause,#strip'))return;e.preventDefault();point(e);if(e.button===0||e.button===2)use_(e.button===2)});
addEventListener('contextmenu',e=>{if(race)e.preventDefault()});
const follow=c=>{if(mouse!=null&&!way&&!fingers.size){c.aim=c.x;c.drag(mouse-c.x)}};
const fingers=new Map(),keys=new Set();let way=0;
function hands(){const c=race?.car;way=0;if(!c)return;const drags=[...fingers.values()].filter(f=>!f.item).length;if(drags){if(c.aim==null)c.drag(0)}else{way=(keys.has('right')?1:0)-(keys.has('left')?1:0);if(!way)c.aim=null}c.brake=drags>1||keys.has('down')}
cv.onpointerdown=e=>{e.preventDefault();if(e.pointerType==='mouse')return;try{cv.setPointerCapture(e.pointerId)}catch(x){}fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,item:Math.hypot(e.clientX-X-W/2,e.clientY-TOP-itemY())<R*1.35});hands()};
cv.onpointermove=e=>{const f=fingers.get(e.pointerId);if(!f||f.item)return;if(race?.car&&[...fingers.values()].find(o=>!o.item)===f)race.car.drag((e.clientX-f.x)/W*DRAG);f.x=e.clientX};
cv.onpointerup=e=>{const f=fingers.get(e.pointerId);fingers.delete(e.pointerId);if(f?.item)use_(e.clientY<f.y-45);hands()};
cv.onpointercancel=e=>{fingers.delete(e.pointerId);hands()};
for(const t of['touchstart','touchmove','contextmenu'])cv.addEventListener(t,e=>e.preventDefault(),{passive:false});

const doing=r=>({round:r.round,x:r.car.x.toFixed(3),...(r.car.aim==null?{}:{aim:r.car.aim.toFixed(3)}),...(r.car.brake?{brake:1}:{})});
/** Uses what's in hand. The button empties right away, so one tap is one peel. */
async function use_(ahead){const r=race,c=r?.car;if(!c?.item||r.used||r.now<0||c.over)return;r.used=true;buzz(20);try{await E.raw('use',{...doing(r),...(ahead?{ahead:1}:{})})}catch(e){}setTimeout(()=>r.used=false,120)}
/** Says where we're steering and hears where everything is, many times a second. */
async function poll(){
  clearTimeout(poll_);const r=race;if(!r||busy)return;busy=true;
  try{const from=performance.now(),[code,s]=r.car?await E.raw('at',doing(r)):await E.raw('state');LAG+=(Math.min(.4,(performance.now()-from)/2000)-LAG)*.2;if(code===200&&!s.gone)E.got(s)}catch(e){}
  busy=false;if(race)poll_=setTimeout(poll,70)}
const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down'};
addEventListener('keydown',e=>{if(!race)return;if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();if(!e.repeat)use_(e.code!=='Space')}else if(KEYS[e.code]){e.preventDefault();keys.add(KEYS[e.code]);if(e.code!=='ArrowDown'&&e.code!=='KeyS')mouse=null;hands()}});
addEventListener('keyup',e=>{if(KEYS[e.code]){keys.delete(KEYS[e.code]);hands()}});addEventListener('blur',()=>{mouse=null;keys.clear();fingers.clear();hands()});
