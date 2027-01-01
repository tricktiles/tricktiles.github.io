// Banana Rally's car, from the app's kart page (kart.html there, and Kart.kt). The page drives with it, and so does the server (server/kart.js), so
// what somebody sees and what counts are the same. Copy it over again when the app's changes.
export const MAX=54,GRAVITY=26,EDGE=1.04,NEAR=.35;
export const lim=(v,a,b)=>Math.min(b,Math.max(a,v)),sign=Math.sign,abs=Math.abs;
export class Car{
  constructor(road){Object.assign(this,{road,z:0,x:0,speed:0,turn:0,slide:0,spin:0,boost:0,stuck:0,sleep:0,dizzy:0,kite:0,pull:0,tow:false,shield:0,air:0,up:0,bump:0,coins:0,place:8,over:false,item:null,left:0,aim:null,brake:false,behind:0})}
  at(a,z=this.z){return a[lim(Math.floor(z),0,this.road.length-1)]}
  get flying(){return this.air>.25||this.kite>0}
  drag(by){this.aim=lim(lim((this.aim??this.x)+by,this.x-.8,this.x+.8),-1.2,1.2)}
  /** Where the main phone says it was [ago] seconds back. */
  hear(s,ago){
    const seen=this.z+this.behind,x=this.x;let near=abs(s.x-x)<NEAR;
    if(abs(s.bump)>abs(this.bump)+.3)this.bump=s.bump;const bump=this.bump;Object.assign(this,s,{bump});
    if(near)this.x=x;const from=this.x;
    for(let t=Math.min(ago,.4);t>0;t-=1/60)this.run(Math.min(t,1/60),this.top());
    this.x=from;this.bump=bump;this.behind=seen-this.z;if(abs(this.behind)>14)this.behind=0;
  }
  top(){let top=MAX*(1+Math.min(this.coins,20)*.0015);if(abs(this.x)>EDGE&&!this.flying)top*=.55;if(this.brake&&!this.over)top*=.4;return top}
  run(dt,top){
    for(const k of['dizzy','sleep','stuck','shield','kite','pull'])this[k]-=dt;if(this.boost>0)this.boost-=dt;
    let limit=top*(this.boost>0?1.28:this.pull>0&&this.tow?1.2:1);if(this.stuck>0)limit*=.45;if(this.sleep>0)limit*=.35;if(this.over)limit=MAX*.6;
    if(this.spin>0){this.spin-=dt;this.speed*=1-dt*1.4}
    else if(this.speed<limit)this.speed+=((limit-this.speed)*(this.boost>0?1.5:.55)+1.5)*dt;
    else this.speed-=(this.speed-limit)*(this.stuck>0||this.sleep>0?5:1.3)*dt;
    if(this.air>0||this.up>0){this.up-=GRAVITY*dt;this.air+=this.up*dt;if(this.kite>0&&this.air<2.6){this.air=Math.min(2.6,this.air+12*dt);this.up=0}if(this.air<=0)this.air=this.up=0}
    else if(this.kite>0)this.air=.3;
    if(this.bump){this.x+=this.bump*dt*1.8;this.bump-=sign(this.bump)*Math.min(abs(this.bump),dt*3)}
    const shut=this.at(this.road.shut);this.z=Math.min(this.z+this.speed*dt,this.road.length-200);
    if(shut&&!this.flying&&sign(this.x)===shut&&abs(this.x)>.04)this.x+=(-.05*shut-this.x)*Math.min(1,dt*14);
  }
  step(dt,wind){
    const share=this.speed/MAX,a=this.aim,wet=this.at(this.road.wet);
    const want=this.over?lim(-this.x*2,-.8,.8):a==null||this.spin>0||this.sleep>0?0:lim((a-this.x)*3.4,-1,1);
    this.turn+=(want-this.turn)*Math.min(1,dt*14);
    const out=share*share*this.at(this.road.curve)*.42*(a==null?1:.35),side=this.turn*1.9*Math.min(1,share*1.8)-(this.kite>0?0:out)+wind*.22,hold=this.flying?6:wet>0?11-8.6*wet:14;
    this.slide+=(side-this.slide)*Math.min(1,dt*hold);this.x=lim(this.x+this.slide*dt,-1.7,1.7);
    const top=this.top();if(this.speed>top&&(this.brake||abs(this.x)>EDGE)&&this.boost<=0)this.speed-=(this.speed-top)*1.6*dt;
    this.run(dt,top);this.behind*=1-Math.min(1,dt*6);
  }
}
/** A number for every piece of road, from stretches of it. */
export function spread(runs,n,by=1){const a=new Float32Array(n);for(const[i,j,v]of runs)a.fill(v*by,i,j);return a}
