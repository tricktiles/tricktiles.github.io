// What the photobooth is made of: filters, layouts, frames and stickers. Saved frames and links know them by id: add new ones, and never
// rename or remove one.

// ---- Filters ----
// Each says what it changes from here. The rest of the numbers stay as they are.
const PLAIN={ev:0,con:0,sat:1,warm:0,tint:0,fade:0,reds:0,greens:0,blues:0,lowR:0,lowG:0,lowB:0,highR:0,highG:0,highB:0,mono:0,soft:0,glow:0,grain:0,edge:0,flash:0,leak:0,split:0,lines:0,crisp:0};
const FILTERS=[
  ['none','Original','',{}],
  ['punch','Punch','Nature',{ev:.06,con:.22,sat:1.22,warm:.05,reds:.25,blues:.25,crisp:.3}],
  ['vista','Vista','Nature',{ev:.02,con:.2,sat:1.08,warm:.12,reds:.4,greens:.35,fade:.03,grain:.25,lowG:.015}],
  ['sunny','Sunny','Nature',{ev:.14,con:.06,sat:1.08,warm:.3,highR:.03,highG:.015,highB:-.03,glow:.12}],
  ['cherry','Cherry','Nature',{ev:.06,con:.16,sat:1.2,warm:.2,reds:.45,tint:.06}],
  ['meadow','Meadow','Nature',{ev:.1,con:.05,sat:.98,warm:.08,greens:.3,tint:-.08,fade:.05,lowG:.02,highR:.02}],
  ['pocket','Pocket','Bold',{ev:.1,con:.32,sat:1.28,warm:.08,flash:.22,edge:.28,grain:.25,crisp:.35}],
  ['slide','Slide film','Bold',{ev:-.02,con:.45,sat:1.2,reds:.25,blues:.2,edge:.2,grain:.2,crisp:.2}],
  ['crisp','Crisp','Bold',{ev:.08,con:.22,sat:1.05,warm:-.2,blues:.45,crisp:.55}],
  ['party','Party','Bold',{ev:.1,con:.28,sat:1.14,warm:.14,flash:.35,leak:.75,edge:.35,grain:.4,fade:.03}],
  ['noir','Noir','Moody',{ev:.02,con:.62,mono:1,edge:.35,grain:.6,crisp:.4}],
  ['haze','Haze','Moody',{ev:.02,con:-.04,sat:.82,warm:-.1,fade:.12,lowB:.05,lowG:.02,highR:.015,glow:.1}],
  ['attic','Attic','Moody',{ev:.03,con:-.08,sat:.72,warm:.18,fade:.15,lowR:.03,lowG:.012,grain:.45,edge:.2}],
  ['dusk','Dusk','Moody',{ev:-.08,con:.16,sat:.9,warm:.05,lowB:.07,lowR:.02,highR:.06,highG:.02,highB:-.04,edge:.3,grain:.2}],
  ['silver','Silver','Moody',{ev:.12,con:.1,mono:1,fade:.08,soft:.35,glow:.2,grain:.25}],
  ['glow','Glow','Face',{ev:.2,con:-.03,sat:1.02,warm:.14,soft:.55,glow:.28,fade:.02}],
  ['velvet','Velvet','Face',{ev:.1,con:-.02,sat:.94,warm:.05,tint:.03,soft:.65,glow:.12,fade:.035}],
  ['rosy','Rosy','Face',{ev:.12,con:.07,sat:1.04,warm:.1,tint:.14,soft:.5,glow:.16,highR:.02}],
  ['peach','Peach','Face',{ev:.15,con:.02,sat:1.05,warm:.2,tint:.08,soft:.5,glow:.15,lowR:.03,fade:.04}],
  ['digicam','Digicam','Y2K',{ev:.14,con:.26,sat:1.08,warm:-.07,flash:.4,edge:.3,crisp:.6,grain:.35,lowB:.02}],
  ['chrome','Chrome','Y2K',{ev:.12,con:.34,sat:.7,warm:-.28,lowB:.05,highB:.03,glow:.25,crisp:.4}],
  ['bubble','Bubblegum','Y2K',{ev:.16,con:.05,sat:1.12,tint:.3,lowR:.05,lowB:.06,highR:.03,soft:.4,glow:.35,fade:.05}],
  ['cyber','Cyber','Y2K',{ev:.04,con:.3,sat:1.15,lowB:.13,lowR:.05,highG:.04,highB:.05,split:.45,glow:.25,edge:.3}],
  ['frost','Frosted','Y2K',{ev:.2,con:-.02,sat:.78,warm:-.22,soft:.45,glow:.4,fade:.06,highB:.02}],
  ['tape','Camcorder','Y2K',{ev:.05,con:.06,sat:1.1,fade:.07,split:.7,lines:.6,grain:.5,soft:.25,lowB:.03,edge:.2}],
  ['flip','Flip phone','Y2K',{ev:.1,con:.24,sat:.86,warm:-.05,tint:-.1,lowG:.03,lowB:.02,grain:.75,glow:.2,edge:.25,soft:.2}],
  ['dreamy','Dreamy','Y2K',{ev:.14,con:-.06,sat:1.05,tint:.12,soft:.5,glow:.65,leak:.3,fade:.06,lowB:.04}],
];
const FILTER=Object.fromEntries(FILTERS.map(f=>[f[0],{...PLAIN,...f[3]}]));

const VERT=`#version 300 es
in vec2 p; out vec2 v; void main(){ v=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
const FRAG=`#version 300 es
precision highp float; precision highp sampler2D;
in vec2 v; out vec4 o; uniform sampler2D t; uniform vec4 crop; uniform vec2 px; uniform float flip,amount,seed,shape,${Object.keys(PLAIN).join(',')};
const vec3 L=vec3(.299,.587,.114);
vec2 at(vec2 p){ if(flip>.5)p.x=1.-p.x; return crop.xy+clamp(p,.001,.999)*crop.zw; }
vec3 get(vec2 p,float lod){ return textureLod(t,at(p),lod).rgb; }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 one=vec2(1.,shape), wide=vec2(px.x*crop.z,px.y*crop.w); // the picture's own dots across it
  float lod=max(0.,log2(wide.x/900.));
  vec3 raw=get(v,0.), c=raw;
  if(split>0.){ float d=split*.004; c=vec3(get(v+vec2(d,0.),0.).r,c.g,get(v-vec2(d,0.),0.).b); }
  // Evens out skin without losing edges: only mixes in what's nearly the same color already.
  if(soft>0.){ vec3 s=c; float n=1.; for(int i=0;i<16;i++){ float a=float(i)*2.4,r=.0035+.0011*float(i); vec3 q=get(v+vec2(cos(a),sin(a))*r*one,lod); vec3 e=q-raw; float w=exp(-dot(e,e)*160.); s+=q*w; n+=w; } c=mix(c,s/n,soft); }
  if(crisp>0.){ vec3 b=get(v,lod+1.6); c+=clamp(c-b,-.12,.12)*crisp*.7; }
  c=pow(max(c,0.),vec3(2.2))*exp2(ev*1.6);
  if(flash>0.){ float d=length((v-vec2(.5,.45))/one*vec2(1.,1.)); c*=1.+flash*(.75-1.25*smoothstep(.1,.85,d)); }
  c=c/(1.+max(c-.75,0.)*.55); // bright parts roll off, rather than going flat white
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  if(glow>0.){ vec3 b=vec3(0.); float big=log2(max(wide.x,wide.y)/70.); for(int i=0;i<12;i++){ float a=float(i)*2.4,r=.008+.004*float(i); vec3 q=get(v+vec2(cos(a),sin(a))*r*one,big); b+=q*smoothstep(.45,1.,dot(q,L)); } b/=12.; c=1.-(1.-c)*(1.-b*glow*.75); }
  c*=vec3(1.+warm*.16+tint*.05,1.+warm*.02-tint*.09,1.-warm*.2+tint*.05);
  c=clamp(c,0.,1.); c=con>0.?mix(c,c*c*(3.-2.*c),con):mix(c,vec3(.5),-con);
  float l=dot(c,L); vec3 d=c-l;
  float r=smoothstep(.02,.4,c.r-max(c.g,c.b)),g=smoothstep(.0,.3,c.g-max(c.r*.96,c.b)),b=smoothstep(.0,.35,c.b-max(c.r,c.g*.96));
  c=l+d*max(0.,sat)*(1.+reds*r+greens*g+blues*b);
  c=mix(c,vec3(dot(c,vec3(.36,.52,.12))),mono);
  l=clamp(dot(c,L),0.,1.); c+=vec3(lowR,lowG,lowB)*(1.-l)*(1.-l)*1.6+vec3(highR,highG,highB)*l*1.5;
  c=c*(1.-fade)+fade*vec3(.95,.93,.98)*(1.-l*.6);
  vec2 m=(v-.5)*vec2(min(1.,1./shape),min(1.,shape))*1.5; c*=1.-edge*smoothstep(.28,1.15,length(m))*.75;
  if(leak>0.){ float side=seed<.5?v.x:1.-v.x, w=noise(vec2(v.y*2.6+seed*40.,seed*9.)), e=smoothstep(.34*w+.06,0.,side), e2=smoothstep(.12,0.,abs(v.y-.12-seed*.2+side*.35))*smoothstep(.7,.1,side)*.45;
    vec3 k=mix(vec3(1.,.25,.05),vec3(1.,.8,.3),e*e)*e+vec3(1.,.35,.25)*e2; c=1.-(1.-c)*(1.-k*leak*.8); }
  if(lines>0.){ c*=1.-lines*.13*(.5+.5*cos(v.y*6.2832*240.)); c+=(noise(vec2(v.y*90.,seed*50.))-.5)*.05*lines; }
  if(grain>0.){ vec2 q=v/one*820.+seed*300.; float n=noise(q)*.65+noise(q*2.1)*.35-.5; l=clamp(dot(c,L),0.,1.); c+=n*grain*.24*(1.-l*.65); }
  c=clamp(c,0.,1.);
  // Past 100% it's the whole filter, with its colors, contrast and light pushed further than they should go.
  float over=max(amount-1.,0.);
  if(over>0.){ l=dot(c,L); c=l+(c-l)*(1.+1.6*over); c+=clamp(l-dot(raw,L),-.3,.3)*over*.7; c=clamp((c-.5)*(1.+.6*over)+.5,0.,1.); }
  o=vec4(mix(raw,c,min(amount,1.)),1.);
}`;

/** Puts a filter on a picture or the camera. What it gives back is only good until the next one, so draw it somewhere right away. */
class Darkroom{
  constructor(){
    this.canvas=document.createElement('canvas');
    this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.g=null});
    this.canvas.addEventListener('webglcontextrestored',()=>this.begin());
    this.begin();
  }
  begin(){
    const g=this.g=this.canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!g)return;
    const make=(kind,s)=>{const h=g.createShader(kind);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(h));return h};
    const p=g.createProgram();g.attachShader(p,make(g.VERTEX_SHADER,VERT));g.attachShader(p,make(g.FRAGMENT_SHADER,FRAG));g.linkProgram(p);g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
    const a=g.getAttribLocation(p,'p');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
    g.bindTexture(g.TEXTURE_2D,g.createTexture());
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    this.most=Math.min(4096,g.getParameter(g.MAX_TEXTURE_SIZE));this.at={};this.p=p;this.has=null;
  }
  spot(n){return this.at[n]??=this.g.getUniformLocation(this.p,n)}
  /** [crop] is the part to use, from 0 to 1. [keep] is for the same picture again, so it isn't sent twice. */
  develop(source,sw,sh,crop,w,h,filter,amount=1,flip=false,seed=.3,keep=null){
    const g=this.g;if(!g){ // No graphics chip to ask: the picture as it is.
      const c=this.canvas2??=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(flip){x.translate(w,0);x.scale(-1,1)}
      x.drawImage(source,crop[0]*sw,crop[1]*sh,crop[2]*sw,crop[3]*sh,0,0,w,h);return c}
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h}
    g.viewport(0,0,w,h);
    if(!keep||this.has!==keep){g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.BROWSER_DEFAULT_WEBGL);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,source);g.generateMipmap(g.TEXTURE_2D);this.has=keep}
    const f=FILTER[filter]??PLAIN;for(const k in f)g.uniform1f(this.spot(k),f[k]);
    g.uniform4f(this.spot('crop'),...crop);g.uniform2f(this.spot('px'),sw,sh);g.uniform1f(this.spot('shape'),w/h);
    g.uniform1f(this.spot('flip'),flip?1:0);g.uniform1f(this.spot('amount'),filter==='none'?0:amount);g.uniform1f(this.spot('seed'),seed);
    g.drawArrays(g.TRIANGLES,0,3);return this.canvas;
  }
}
/** The biggest middle part of a w by h picture that's [ratio] wide for its height. */
const middle=(w,h,ratio)=>{const cw=Math.min(1,h*ratio/w),ch=Math.min(1,w/ratio/h);return[(1-cw)/2,(1-ch)/2,cw,ch]};

// ---- Layouts ----
// Everything is measured in thousandths of the width, so it comes out the same at any size.
const TOP=96,GAP=34;
function grid(across,down,ratio,side=56,foot=190){
  const w=(1000-side*2-GAP*(across-1))/across,h=w/ratio,slots=[];
  for(let y=0;y<down;y++)for(let x=0;x<across;x++)slots.push({x:side+x*(w+GAP),y:TOP+y*(h+GAP),w,h});
  return{w:1000,h:TOP+down*h+(down-1)*GAP+foot,slots,foot};
}
const LAYOUTS=[
  ['strip4','Strip of 4',()=>grid(1,4,4/3)],['strip3','Strip of 3',()=>grid(1,3,4/3)],['grid4','2 by 2',()=>grid(2,2,.8)],['grid6','2 by 3',()=>grid(2,3,1)],
  ['two','Two',()=>grid(1,2,1.15)],['big','Big and small',()=>{const a=grid(1,1,1.15),b=grid(3,1,.85),y=a.slots[0].y+a.slots[0].h+GAP-TOP;return{w:1000,h:y+b.h,foot:190,slots:[...a.slots,...b.slots.map(s=>({...s,y:s.y+y}))]}}],
  ['one','One tall',()=>grid(1,1,.8)],['square','One square',()=>grid(1,1,1)],['wide','One wide',()=>grid(1,1,4/3)],
];
/** [ratio] is only for a photo by itself, with no frame. */
const plan=(id,ratio=.75)=>id==='bare'?{w:1000,h:1000/ratio,foot:0,slots:[{x:0,y:0,w:1000,h:1000/ratio}]}:(LAYOUTS.find(l=>l[0]===id)??LAYOUTS[0])[2]();

// ---- Shapes, for frames and stickers. Each is about 2 across, around the middle. ----
const TAU=Math.PI*2;
const blob=(c,fill,path)=>{c.beginPath();path(c);c.fillStyle=fill;c.fill()};
const dot=(c,x,y,r,fill)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()};
const spikes=(c,n,a,b,turn=-Math.PI/2)=>{for(let i=0;i<n*2;i++){const r=i%2?b:a,t=turn+i*Math.PI/n;c[i?'lineTo':'moveTo'](Math.cos(t)*r,Math.sin(t)*r)}c.closePath()};
const heart=c=>{c.moveTo(0,.88);c.bezierCurveTo(-1.5,-.12,-.86,-1.22,0,-.42);c.bezierCurveTo(.86,-1.22,1.5,-.12,0,.88)};
const spark=c=>{c.moveTo(0,-1);c.quadraticCurveTo(.12,-.12,1,0);c.quadraticCurveTo(.12,.12,0,1);c.quadraticCurveTo(-.12,.12,-1,0);c.quadraticCurveTo(-.12,-.12,0,-1)};
const petals=(c,n,r,far,fill)=>{for(let i=0;i<n;i++)dot(c,Math.cos(i*TAU/n)*far,Math.sin(i*TAU/n)*far,r,fill)};
const shine=(c,...stops)=>{const g=c.createLinearGradient(-.7,-1,.7,1);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g};
const METAL=['#fff','#b9c4d8','#f7f9ff','#7f8ca8','#e8edf8','#a7b2ca'],RAINBOW=['#ffc8ee','#c9d4ff','#b8fff2','#fffbc2','#ffc8ee'];
const face=(c,ink='#3a2030')=>{dot(c,-.26,-.05,.075,ink);dot(c,.26,-.05,.075,ink);c.beginPath();c.arc(0,.05,.2,.35,Math.PI-.35);c.strokeStyle=ink;c.lineWidth=.07;c.lineCap='round';c.stroke()};
const SHAPES={
  heart:c=>{blob(c,shine(c,'#ff9ac6','#ff3d8b'),heart);c.save();c.translate(-.42,-.4);c.rotate(-.6);c.scale(.2,.1);dot(c,0,0,1,'#fffc');c.restore()},
  chromeheart:c=>{blob(c,shine(c,...METAL),heart);c.save();c.scale(.72,.72);blob(c,shine(c,...METAL.slice().reverse()),heart);c.restore()},
  star:c=>{c.lineJoin='round';c.beginPath();spikes(c,5,.86,.44);c.fillStyle=c.strokeStyle=shine(c,'#fff2a0','#ffc02e');c.lineWidth=.22;c.stroke();c.fill();face(c)},
  chromestar:c=>{blob(c,shine(c,...METAL),c=>spikes(c,5,1,.4));c.save();c.scale(.6,.6);blob(c,shine(c,...METAL.slice().reverse()),c=>spikes(c,5,1,.4));c.restore()},
  sparkle:c=>{blob(c,shine(c,'#fff','#bfe3ff'),spark)},
  glint:c=>{for(const[x,y,s,k]of[[-.2,.1,.8,'#ff8fd0'],[.6,-.55,.4,'#8fd8ff'],[.62,.6,.28,'#ffe27a']]){c.save();c.translate(x,y);c.scale(s,s);blob(c,k,spark);c.restore()}},
  daisy:c=>{petals(c,9,.27,.66,'#fff');petals(c,9,.2,.5,'#f6f2ff');dot(c,0,0,.36,'#ffcb3d');dot(c,-.08,-.08,.2,'#ffdf7a')},
  flower:c=>{petals(c,5,.42,.52,'#ff8fc2');petals(c,5,.26,.42,'#ffb3d7');dot(c,0,0,.3,'#fff3a8');face(c)},
  groovy:c=>{petals(c,6,.36,.6,'#9b7bff');dot(c,0,0,.5,'#9b7bff');dot(c,0,0,.34,'#ffd84d')},
  bow:c=>{const f=shine(c,'#ffc2de','#ff6fae');for(const s of[-1,1]){c.save();c.scale(s,1);blob(c,f,c=>{c.moveTo(.08,.1);c.quadraticCurveTo(.2,.7,.62,.95);c.lineTo(.62,.62);c.lineTo(.9,.66);c.quadraticCurveTo(.5,.4,.2,0)});blob(c,f,c=>{c.moveTo(0,0);c.bezierCurveTo(.4,-.85,1.15,-.8,1,-.1);c.bezierCurveTo(1.1,.5,.5,.4,0,0)});c.beginPath();c.moveTo(.2,-.06);c.quadraticCurveTo(.5,-.3,.72,-.26);c.strokeStyle='#d8437f88';c.lineWidth=.06;c.stroke();c.restore()}dot(c,0,0,.2,'#ff5a9f')},
  butterfly:c=>{for(const s of[-1,1]){c.save();c.scale(s,1);const f=shine(c,'#a9e2ff','#7a7bff');blob(c,f,c=>{c.moveTo(.04,0);c.bezierCurveTo(.3,-1.2,1.2,-1,.95,-.3);c.bezierCurveTo(.85,.05,.4,.1,.04,0)});blob(c,f,c=>{c.moveTo(.04,0);c.bezierCurveTo(.5,.05,.95,.3,.72,.72);c.bezierCurveTo(.5,1.05,.12,.6,.04,0)});dot(c,.62,-.5,.15,'#fffb');dot(c,.5,.45,.11,'#fffb');c.restore()}blob(c,'#3b2a6e',c=>c.ellipse(0,0,.07,.5,0,0,TAU))},
  cherry:c=>{c.strokeStyle='#4f8a3a';c.lineWidth=.09;c.lineCap='round';c.beginPath();c.moveTo(-.4,.35);c.quadraticCurveTo(-.3,-.4,.25,-.85);c.quadraticCurveTo(.35,-.2,.42,.25);c.stroke();blob(c,'#6fbf4f',c=>c.ellipse(.55,-.72,.34,.16,.35,0,TAU));for(const[x,y]of[[-.42,.55],[.42,.45]]){dot(c,x,y,.38,'#e8203f');dot(c,x-.12,y-.13,.09,'#fffc')}},
  berry:c=>{blob(c,shine(c,'#ff6b7f','#e41f45'),c=>{c.moveTo(0,1);c.bezierCurveTo(-1.3,.2,-.9,-.65,0,-.45);c.bezierCurveTo(.9,-.65,1.3,.2,0,1)});for(const[x,y]of[[-.4,-.1],[0,-.05],[.4,-.1],[-.22,.25],[.22,.25],[0,.58]])blob(c,'#ffe49a',c=>c.ellipse(x,y,.04,.075,0,0,TAU));c.save();c.translate(0,-.5);blob(c,'#58b04a',c=>spikes(c,5,.5,.18));c.restore()},
  cloud:c=>{const f=shine(c,'#fff','#cfe6ff');for(const[x,y,r]of[[-.55,.15,.4],[0,-.12,.55],[.55,.12,.42],[0,.25,.42]])dot(c,x,y,r,f);face(c,'#5a78a8')},
  moon:c=>{blob(c,shine(c,'#fff4b8','#ffcf4a'),c=>{c.arc(0,0,.9,-1.9,1.9,true);c.arc(.42,0,.66,1.55,-1.55)})},
  bolt:c=>{blob(c,shine(c,'#fff36b','#ffae1a'),c=>{for(const[i,p]of[[.2,-1],[-.55,.12],[-.05,.12],[-.25,1],[.6,-.22],[.08,-.22],[.45,-1]].entries())c[i?'lineTo':'moveTo'](...p)})},
  crown:c=>{blob(c,shine(c,'#ffe88a','#f5a91f'),c=>{for(const[i,p]of[[-.85,.6],[-.95,-.45],[-.45,0],[0,-.75],[.45,0],[.95,-.45],[.85,.6]].entries())c[i?'lineTo':'moveTo'](...p)});for(const[x,k]of[[-.5,'#ff5a9f'],[0,'#4bc8ff'],[.5,'#7be07b']])dot(c,x,.36,.11,k)},
  disc:c=>{const g=c.createConicGradient?c.createConicGradient(.4,0,0):shine(c,...RAINBOW);if(c.createConicGradient)['#e9edf7','#ffc8ee','#e9edf7','#b8f4ff','#f4f6ff','#fff3b8','#e9edf7','#c9c8ff','#e9edf7'].forEach((s,i)=>g.addColorStop(i/8,s));dot(c,0,0,.95,g);dot(c,0,0,.32,'#ffffffb0');dot(c,0,0,.15,'#8a90a8')},
  disco:c=>{c.save();c.beginPath();c.arc(0,0,.92,0,TAU);c.clip();c.fillStyle='#8f9cc4';c.fillRect(-1,-1,2,2);for(let y=-4;y<4;y++)for(let x=-4;x<4;x++){const k=((x*7+y*13)%5+5)%5,w=Math.sqrt(Math.max(.05,1-(y+.5)**2/20));c.fillStyle=['#fff','#cfd9f7','#ffc4ec','#a9e9ff','#aab4d8'][k];c.fillRect(x*.24*w+.015,y*.24+.015,.24*w-.03,.21)}c.restore();c.save();c.translate(-.4,-.45);c.scale(.35,.35);blob(c,'#fff',spark);c.restore()},
  lips:c=>{blob(c,shine(c,'#ff4f7d','#c9104a'),c=>{c.moveTo(-1,0);c.quadraticCurveTo(-.4,-.7,0,-.36);c.quadraticCurveTo(.4,-.7,1,0);c.quadraticCurveTo(0,1.1,-1,0)});blob(c,'#7d0730',c=>{c.moveTo(-.78,0);c.quadraticCurveTo(0,-.12,.78,0);c.quadraticCurveTo(0,.24,-.78,0)});blob(c,'#fff8',c=>c.ellipse(-.2,.4,.2,.05,.1,0,TAU))},
  smiley:c=>{dot(c,0,0,.92,shine(c,'#fff27a','#ffc91f'));blob(c,'#2b2020',c=>c.ellipse(-.3,-.22,.09,.17,0,0,TAU));blob(c,'#2b2020',c=>c.ellipse(.3,-.22,.09,.17,0,0,TAU));c.beginPath();c.arc(0,.02,.55,.25,Math.PI-.25);c.strokeStyle='#2b2020';c.lineWidth=.09;c.lineCap='round';c.stroke()},
  note:c=>{const f=shine(c,'#b18cff','#ff7ac8');c.save();c.rotate(.1);c.fillStyle=f;c.fillRect(-.42,-.8,.14,1.3);c.fillRect(.5,-.8,.14,1.15);c.fillRect(-.42,-.8,1.06,.3);for(const[x,y]of[[-.56,.5],[.36,.36]])blob(c,f,c=>c.ellipse(x,y,.3,.22,-.35,0,TAU));c.restore()},
  gem:c=>{blob(c,shine(c,'#d8fbff','#54b8ff'),c=>{for(const[i,p]of[[-.55,-.7],[.55,-.7],[1,-.2],[0,.9],[-1,-.2]].entries())c[i?'lineTo':'moveTo'](...p)});c.strokeStyle='#ffffffcc';c.lineWidth=.05;c.beginPath();c.moveTo(-1,-.2);c.lineTo(1,-.2);c.moveTo(-.55,-.7);c.lineTo(-.3,-.2);c.lineTo(0,.9);c.lineTo(.3,-.2);c.lineTo(.55,-.7);c.moveTo(-.3,-.2);c.lineTo(0,-.7);c.lineTo(.3,-.2);c.stroke()},
};
/** Puts a shape at x, y. */
const put=(c,name,x,y,r,turn=0)=>{c.save();c.translate(x,y);c.rotate(turn);c.scale(r,r);SHAPES[name](c);c.restore()};
const EMOJI=[...new Intl.Segmenter('en',{granularity:'grapheme'}).segment('😀😂🥹😍😘😎🤩🥳😜🤪😇🥰😭😱🤯😴🤠👻👽🤖💀😈🙈🐶🐱🐰🐻🐼🐸🐥🦋🐢🐙🦄🐝🌸🌷🌹🌻🌼🌵🌴🍀🍄🌈☀️🌙⭐🌟✨⚡🔥❄️☁️💧🌊❤️🧡💛💚💙💜🖤🤍🩷💕💖💘💋💯💥💫🎀🎈🎉🎊🎁🎂🧁🍰🍩🍪🍭🍓🍒🍑🍋🍉🥑🍕🍔🍟🍜🍣🧋☕🥤🍾👑💎💄💅👗👠🕶️👒🎧🎤🎸🎹🎮🕹️📸📷📼💿📀📱☎️💌📌✏️🖍️🎨🛼🛹⚽🏀🏆🚗✈️🚀🛸🗽🏖️🎡🎢🪩🧸🪞👋✌️🤞🤟🤘👌👍🙌👏🙏💪🫶🫰')].map(s=>s.segment);

// ---- Frames ----
const lucky=seed=>{let s=0;for(const k of seed)s=(s*31+k.charCodeAt(0))>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const fill=(c,g,k)=>{c.fillStyle=k;c.fillRect(0,0,g.w,g.h)};
const ramp=(c,x0,y0,x1,y1,...k)=>{const g=c.createLinearGradient(x0,y0,x1,y1);k.forEach((s,i)=>g.addColorStop(i/(k.length-1),s));return g};
const checks=(c,g,size,a,b)=>{fill(c,g,a);c.fillStyle=b;for(let y=0;y*size<g.h;y++)for(let x=y%2;x*size<g.w;x+=2)c.fillRect(x*size,y*size,size,size)};
const round=(c,s,r,grow=0)=>{c.beginPath();c.roundRect(s.x-grow,s.y-grow,s.w+grow*2,s.h+grow*2,Math.max(0,r+(r?grow:0)))};
const ring=(c,g,r,grow,width,k)=>{for(const s of g.slots){round(c,s,r,grow);c.strokeStyle=k;c.lineWidth=width;c.stroke()}};
/** Shapes dotted about the edges, a little over the photos but never over a face. */
const scatter=(c,g,seed,names,size,every=150)=>{const r=lucky(seed);for(let y=TOP+30;y<g.h-60;y+=every)for(const side of[0,1]){if(r()<.18)continue;const n=names[Math.floor(r()*names.length)],s=size*(.7+r()*.6);put(c,n,side?1000-26-r()*26:26+r()*26,y+r()*every*.6,s,(r()-.5)*.9)}};
/** Shapes all over, like wrapping paper. */
const paper=(c,g,seed,step,draw)=>{const r=lucky(seed);for(let y=0,n=0;y<g.h+step;y+=step,n++)for(let x=n%2?step/2:0;x<1000+step;x+=step)draw(x+(r()-.5)*step*.2,y+(r()-.5)*step*.2,r)};
// id, name, how round the photos' corners are, the ink for words, what goes behind, and what goes over.
const FRAMES=[
  ['plain','Your color',10,null,(c,g,k)=>fill(c,g,k)],
  ['white','Classic',4,'#2b2630',(c,g)=>fill(c,g,'#fffdf9')],
  ['black','Midnight',4,'#fff',(c,g)=>fill(c,g,'#121014')],
  ['chrome','Chrome',26,'#26304e',(c,g)=>{fill(c,g,ramp(c,0,0,1000,g.h,'#eef2fb','#aab6d0','#fff','#8593b4','#dfe6f5','#b3bfd8','#fff'));ring(c,g,26,9,12,ramp(c,0,0,1000,0,'#fff','#7583a6','#fff','#7583a6'))},(c,g)=>scatter(c,g,'chrome',['chromestar','chromeheart','sparkle'],40)],
  ['holo','Hologram',30,'#4b3f8f',(c,g)=>{fill(c,g,ramp(c,0,0,1000,g.h*.7,...RAINBOW,...RAINBOW.slice(1)));c.globalAlpha=.35;for(let i=-g.h;i<1000;i+=70){c.fillStyle='#fff';c.beginPath();c.moveTo(i,0);c.lineTo(i+18,0);c.lineTo(i+g.h+18,g.h);c.lineTo(i+g.h,g.h);c.fill()}c.globalAlpha=1;ring(c,g,30,7,8,'#ffffffd0')},(c,g)=>scatter(c,g,'holo',['sparkle','glint','butterfly'],38)],
  ['pink','Pink bows',24,'#c22a72',(c,g)=>{fill(c,g,'#ffd6e8');paper(c,g,'pink',74,(x,y)=>dot(c,x,y,7,'#fff'));ring(c,g,24,8,10,'#fff')},(c,g)=>{for(const s of g.slots)put(c,'bow',s.x+s.w/2,s.y-4,46)}],
  ['hearts','Hearts',22,'#b3123f',(c,g)=>{fill(c,g,'#ffe9ee');paper(c,g,'hearts',88,(x,y,r)=>{c.save();c.translate(x,y);c.rotate((r()-.5)*.6);c.scale(22,22);blob(c,['#ff5d8f','#ff9dbb','#e8325f'][Math.floor(r()*3)],heart);c.restore()});ring(c,g,22,7,12,'#fff');c.fillStyle='#ffe9ee';c.beginPath();c.roundRect(620,16,352,62,31);c.fill();c.beginPath();c.roundRect(160,g.h-g.foot+42,680,110,55);c.fill()}],
  ['check','Checkers',6,'#fff',(c,g)=>{checks(c,g,50,'#17131c','#fff');c.fillStyle='#17131c';c.fillRect(0,0,1000,TOP-14);c.fillRect(0,g.h-g.foot+22,1000,g.foot);ring(c,g,6,5,10,'#17131c')}],
  ['gingham','Picnic',10,'#b32031',(c,g)=>{fill(c,g,'#fff');c.fillStyle='#e2354866';for(let x=0;x<1000;x+=80)c.fillRect(x,0,40,g.h);for(let y=0;y<g.h;y+=80)c.fillRect(0,y,1000,40);c.fillStyle='#fffdf6';c.beginPath();c.roundRect(620,16,352,62,31);c.fill();c.beginPath();c.roundRect(180,g.h-g.foot+42,640,110,55);c.fill();ring(c,g,10,6,12,'#fff')},(c,g)=>scatter(c,g,'gingham',['berry','cherry','daisy'],36,220)],
  ['daisy','Daisies',28,'#2f6b46',(c,g)=>{fill(c,g,'#a8dcb5');paper(c,g,'daisy',128,(x,y,r)=>put(c,'daisy',x,y,34,r()*6));ring(c,g,28,8,12,'#fff');c.fillStyle='#a8dcb5';c.beginPath();c.roundRect(620,16,352,62,31);c.fill();c.beginPath();c.roundRect(160,g.h-g.foot+42,680,110,55);c.fill()}],
  ['film','Film roll',14,'#ffb45a',(c,g)=>{fill(c,g,'#15110f');c.fillStyle='#f3ece0';for(let y=22;y<g.h;y+=62)for(const x of[9,960]){c.beginPath();c.roundRect(x,y,31,38,7);c.fill()}c.fillStyle='#ffb45a';c.font='600 24px monospace';c.textAlign='left';g.slots.forEach((s,i)=>c.fillText(`▸ ${i+1}A`,s.x+6,s.y-9+(s.y>TOP+5?0:-4)))}],
  ['cow','Cow print',18,'#241c1c',(c,g)=>{fill(c,g,'#fffaf4');const r=lucky('cow');for(let i=0;i<g.h/16;i++){const x=r()*1000,y=r()*g.h,s=26+r()*48;c.fillStyle='#241c1c';c.beginPath();for(let k=0;k<=10;k++){const t=k/10*TAU,q=s*(.7+.45*Math.sin(t*2+i)*.6+.2*Math.cos(t*3+i*2));c[k?'lineTo':'moveTo'](x+Math.cos(t)*q*1.2,y+Math.sin(t)*q)}c.fill()}ring(c,g,18,8,14,'#ffb3cf');c.fillStyle='#fffaf4';c.beginPath();c.roundRect(620,16,352,62,31);c.fill();c.beginPath();c.roundRect(160,g.h-g.foot+42,680,110,55);c.fill()}],
  ['desktop','Desktop 98',0,'#fff',(c,g)=>{fill(c,g,'#008583');for(const[i,s]of g.slots.entries()){const b=s.w<500?26:32;c.fillStyle='#c8c6c2';c.fillRect(s.x-9,s.y-b,s.w+18,s.h+b+9);c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(s.x-9,s.y-b,s.w+18,s.h+b+9);c.fillStyle=ramp(c,s.x,0,s.x+s.w,0,'#0a1f8f','#4f9be8');c.fillRect(s.x-5,s.y-b+4,s.w+10,b-7);c.fillStyle='#fff';c.font=`700 ${b*.6}px sans-serif`;c.textAlign='left';c.fillText(`me_${i+1}.jpg`,s.x+4,s.y-b*.26);c.fillStyle='#c8c6c2';for(let k=0;k<3;k++)c.fillRect(s.x+s.w-2-(k+1)*b*.72,s.y-b+7,b*.6,b*.6);c.fillStyle='#222';c.font=`700 ${b*.55}px sans-serif`;c.textAlign='center';['×','□','–'].forEach((q,k)=>c.fillText(q,s.x+s.w-2-(k+1)*b*.72+b*.3,s.y-b*.3))}}],
  ['pixel','Pixel hearts',0,'#ffe3f6',(c,g)=>{fill(c,g,'#3b1d6e');const map=['0110110','1111111','1111111','0111110','0011100','0001000'];paper(c,g,'pixel',96,(x,y,r)=>{c.fillStyle=['#ff5fb0','#7af0ff','#ffe45c'][Math.floor(r()*3)];map.forEach((l,j)=>[...l].forEach((q,i)=>{if(q==='1')c.fillRect(Math.round(x)+i*6-21,Math.round(y)+j*6-18,6,6)}))});ring(c,g,0,7,12,'#7af0ff');c.fillStyle='#3b1d6e';c.beginPath();c.roundRect(620,16,352,62,31);c.fill();c.beginPath();c.roundRect(160,g.h-g.foot+42,680,110,55);c.fill()}],
  ['sky','Clouds',34,'#2d62a8',(c,g)=>{fill(c,g,ramp(c,0,0,0,g.h,'#8fc9ff','#dff1ff'));const r=lucky('sky');for(let y=20;y<g.h;y+=120)for(const x of[r()*300,600+r()*400]){c.globalAlpha=.9;for(const[a,b,q]of[[-44,8,30],[0,-10,42],[44,8,32],[0,16,32]])dot(c,x+a,y+b+r()*20,q,'#fff')}c.globalAlpha=1;ring(c,g,34,7,12,'#fff')},(c,g)=>scatter(c,g,'sky',['cloud','star','butterfly'],40,240)],
  ['stars','Starry night',20,'#ffe9a8',(c,g)=>{fill(c,g,ramp(c,0,0,0,g.h,'#120b36','#3a2378','#1a1048'));const r=lucky('stars');for(let i=0;i<g.h/5;i++)dot(c,r()*1000,r()*g.h,1+r()*3,`rgba(255,240,200,${.3+r()*.7})`);ring(c,g,20,6,5,'#ffe9a8')},(c,g)=>scatter(c,g,'stars',['moon','sparkle','star','sparkle'],36,190)],
  ['notebook','Notebook',8,'#3b4a8a',(c,g)=>{fill(c,g,'#fffdf3');c.strokeStyle='#9cc3e8';c.lineWidth=2;for(let y=60;y<g.h;y+=44){c.beginPath();c.moveTo(0,y);c.lineTo(1000,y);c.stroke()}c.strokeStyle='#f29aa8';c.lineWidth=3;c.beginPath();c.moveTo(34,0);c.lineTo(34,g.h);c.stroke();ring(c,g,8,5,8,'#fff')},(c,g)=>{for(const[i,s]of g.slots.entries()){c.save();c.translate(s.x+s.w/2,s.y);c.rotate(i%2?.04:-.05);c.fillStyle=['#ffb3d1cc','#b6e3ffcc','#fff0a0cc'][i%3];c.fillRect(-75,-20,150,38);c.restore()}}],
  ['groovy','Groovy',36,'#fff4d6',(c,g)=>{fill(c,g,'#e8603c');const k=['#f59a3b','#f7c95a','#e8603c','#c23a5a'];for(let i=0;i<70;i++){c.beginPath();for(let x=0;x<=1000;x+=25)c.lineTo(x,i*62-120+Math.sin(x/130+i*.12)*46);c.strokeStyle=k[i%4];c.lineWidth=63;c.stroke()}ring(c,g,36,7,12,'#fff4d6')},(c,g)=>scatter(c,g,'groovy',['groovy','smiley','daisy'],40,230)],
  ['disco','Disco',16,'#fff',(c,g)=>{const r=lucky('disco');const k=['#ff4fb0','#b04fff','#4f7bff','#ff8fd0','#e6d5ff','#7a2fd0'];for(let y=0;y<g.h;y+=34)for(let x=0;x<1000;x+=34){c.fillStyle=k[Math.floor(r()*k.length)];c.fillRect(x+1,y+1,32,32)}ring(c,g,16,7,12,'#fff');c.fillStyle='#4a1590d8';c.beginPath();c.roundRect(620,16,352,62,31);c.fill();c.beginPath();c.roundRect(160,g.h-g.foot+42,680,110,55);c.fill()},(c,g)=>{put(c,'disco',74,58,46);scatter(c,g,'disco',['sparkle'],36,200)}],
  ['berry','Strawberry milk',30,'#c02648',(c,g)=>{fill(c,g,'#ffeef1');c.fillStyle='#ffb8c6';c.beginPath();c.moveTo(0,0);c.lineTo(1000,0);c.lineTo(1000,60);for(let x=1000;x>0;x-=100)c.quadraticCurveTo(x-25,60+((x/100)%3+1)*34,x-50,64),c.quadraticCurveTo(x-75,44,x-100,60);c.fill();ring(c,g,30,8,12,'#ff9fb3')},(c,g)=>scatter(c,g,'berry',['berry','heart','flower'],40,200)],
  ['news','Front page',0,'#1d1a16',(c,g)=>{fill(c,g,'#f1eadb');const r=lucky('news');c.fillStyle='#1d1a16';c.fillRect(56,70,888,4);c.fillRect(56,78,888,1.5);c.font='900 44px Georgia,serif';c.textAlign='left';c.fillText('The Daily Us',56,56);c.fillStyle='#8a8170';for(let y=g.h-46;y<g.h-22;y+=11)for(let x=56;x<944;x+=228)c.fillRect(x,y,170+r()*34,3.5);ring(c,g,0,3,3,'#1d1a16')}],
];
const FRAME=id=>FRAMES.find(f=>f[0]===id)??FRAMES[1];
/** Black or white, whichever can be read on a color. */
const readable=k=>{const n=parseInt(k.slice(1),16);return((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)>150?'#2b2630':'#ffffff'};
const FONTS=[['Script','cursive'],['Bubbly','"Chalkboard SE","Comic Sans MS",casual,fantasy'],['Typed','"Courier New",monospace'],['Story','Georgia,serif'],['Bold','system-ui,"Arial Black",sans-serif']];
