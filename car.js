// The app's car (race.html there, and Turbo.kt). Copy it over again when that one changes, so both drive the same.
// The same car as in the app (Turbo.kt): keep the numbers here in step with the ones there.
export const MAX=54,STEER=2.3,PULL=.27,FALL=62,WIDTH=.36,VIEW=190,GATE=100,PICKUP=.42,PUSH=.6,FOLLOW=2.8,SHARP=.8,LEAN=.4,REACH=.8,BLOCK=.3,KNOCKED=.55;
export const lim=(v,a,b)=>Math.min(b,Math.max(a,v)),sign=Math.sign,abs=Math.abs;
export class Car{
  constructor(road,tune,z,x){
    const n=road.curve.length;this.lap=n;this.finish=n*road.laps;this.size=this.finish+400;this.road=road;[this.top,this.pull,this.gripBy,this.rough]=tune;
    this.sides=new Map(road.side.map(([i,...s])=>[i,s]));this.z=z;this.x=x;this.speed=0;this.vy=0;this.steer=0;this.brake=false;this.aim=null;this.turn=0;this.charge=.5;this.turboLeft=0;this.spin=0;this.time=0;this.over=false;this.slip=false;this.others=[];this.blocks=[];this.traffic=[];this.knocked=new Set();this.place=1;this.y=this.ground();
  }
  curve(i){return this.road.curve[i%this.lap]}
  hill(i){return this.road.y[i%this.lap]}
  side(i){return this.sides.get(i%this.lap)||[]}
  height(at){const i=lim(Math.floor(at),0,this.size-2),a=this.hill(i);return a+(this.hill(i+1)-a)*lim(at-i,0,1)}
  ground(){return this.height(this.z)}
  get flying(){return this.y>this.ground()+.12}
  get off(){return abs(this.x)>1.02}
  get lapNow(){return lim(Math.floor(this.z/this.lap),0,this.road.laps-1)+1}
  drag(by){const a=(this.aim==null?this.x:this.aim)+by;this.aim=lim(lim(a,this.x-REACH,this.x+REACH),-1.3,1.3)}
  boost(){if(this.charge<1||this.turboLeft>0||this.over)return false;this.charge=0;this.turboLeft=2.2;return true}
  block(i,n,z,x){const b=this.blocks[i]??={z,x,toZ:z,toX:x,n:0,rest:0};if(n<b.n)return;b.n=n;b.toZ=z;b.toX=x}
  ahead(z,from){const l=this.lap;return((z-from+l/2)%l+l)%l-l/2}
  /** Ordinary cars, [z,x,speed] each. They only follow the clock, so everybody sees them in the same place, and they keep clear of things in the way. */
  cruise(t){for(const c of this.traffic){const at=c.from+c.speed*Math.max(0,t);c.z=this.z+this.ahead(at,this.z);let x=c.lane;for(const b of this.blocks){const d=abs(this.ahead(b.z,at));if(d<16&&abs(b.x-c.lane)<.5)x+=(b.x>=c.lane?-1:1)*.6*(1-d/16)}c.turn=lim((x-(c.x??x))*8,-1,1);c.x=lim(x,-.8,.8)}}
  roll(dt){const k=Math.min(1,dt*5);for(const b of this.blocks){b.z=((b.z+this.ahead(b.toZ,b.z)*k)%this.lap+this.lap)%this.lap;b.x+=(b.toX-b.x)*k;b.rest-=dt}}
  knock(out){this.blocks.forEach((b,i)=>{
    if(b.rest>0||abs(this.ahead(b.z,this.z))>1.1||abs(b.x-this.x)>BLOCK||this.y-this.ground()>1)return;
    const way=b.x>=this.x?1:-1,side=b.x+way*.5;b.toX=abs(side)>.8?b.x-way*.6:side;b.toZ=(this.z+8+this.speed*.25)%this.lap;
    b.n++;b.rest=1;this.knocked.add(i);this.speed*=KNOCKED;this.turboLeft=0;out.push('knock')})}
  others_(dt){for(const c of this.others){c.toZ+=c.speed*dt;c.z=Math.min(c.z+c.speed*dt+(c.toZ-c.z)*Math.min(1,dt*8),this.size-30);c.x+=(c.toX-c.x)*Math.min(1,dt*10);c.turn+=(c.toTurn-c.turn)*Math.min(1,dt*10)}}
  step(dt){
    const out=[];this.roll(dt);
    if(this.over){this.speed*=1-dt*.8;this.z=Math.min(this.z+this.speed*dt,this.size-60);this.y=this.ground();this.others_(dt);return out}
    this.time+=dt;
    const bend=this.curve(Math.floor(this.z)),share=this.speed/MAX,grip=this.road.grip*this.gripBy;
    if(this.aim==null)this.turn+=(this.steer-this.turn)*Math.min(1,dt*9);
    else{const hold=share*bend*PULL/grip/grip/Math.min(1.6,1/Math.max(share,.01));
      this.turn+=lim(lim((this.aim-this.x)*FOLLOW,-SHARP,SHARP)+hold*LEAN-this.turn,-1-this.turn,1-this.turn)*Math.min(1,dt*14)}
    const boost=this.turboLeft>0;if(boost)this.turboLeft-=dt;
    const limit=MAX*this.top*(boost?1.28:this.slip?1.06:1);
    if(this.spin>0){this.spin-=dt;this.speed*=1-dt*1.5}
    else if(this.brake)this.speed-=MAX*.75*dt;
    else if(this.speed<limit)this.speed+=(limit-this.speed)*(boost?1.3:PICKUP)*this.pull*dt+PUSH*this.pull*dt;
    else this.speed-=(this.speed-limit)*1.2*dt;
    if(!this.flying){
      this.x+=this.turn*STEER*Math.min(1,share*1.6)*grip*dt;this.x-=STEER*share*share*bend*PULL/grip*dt;
      if(abs(bend)>1.6&&sign(bend)===sign(this.turn)&&abs(this.turn)>.5&&share>.6&&!this.off)this.charge=Math.min(1,this.charge+dt*.2)}
    if(this.off&&!this.flying&&this.speed>MAX*.33)this.speed-=(this.speed-MAX*.3)*(this.road.rally?.7:1.5)*this.rough*dt;
    this.x=lim(this.x,-3.2,3.2);this.speed=Math.max(0,this.speed);
    const was=this.z;this.z+=this.speed*dt;
    const floor=this.ground(),before=this.height(was);
    this.vy-=FALL*dt;this.y+=this.vy*dt;
    if(this.y<=floor){if(this.vy<-14&&this.y<floor&&!this.flying)out.push('land');this.y=floor;this.vy=(floor-before)/Math.max(dt,.001)}
    if(this.spin<=0&&this.off&&!this.flying)for(let i=Math.floor(was);i<=Math.floor(this.z);i++)for(const[kind,at]of this.side(i))
      if(kind!==GATE&&abs(at-this.x)<.3&&this.speed>MAX*.2){this.spin=.9;this.speed*=.25;this.x=sign(this.x)*.75;this.turboLeft=0;out.push('crash');return out}
    this.others_(dt);this.knock(out);this.slip=false;
    for(const c of[...this.others,...this.traffic]){const gap=c.z-this.z;
      if(gap>=1.5&&gap<=9&&abs(c.x-this.x)<.3&&share>.5){this.slip=true;this.charge=Math.min(1,this.charge+dt*.16)}
      if(abs(gap)<1.1&&abs(c.x-this.x)<WIDTH&&this.y-this.ground()<1.5){
        if(gap>=0&&this.speed>c.speed){this.speed=c.speed*.9;this.z=c.z-1.15;this.turboLeft=0;out.push('bump')}
        this.x+=(this.x<c.x?-1:1)*dt*1.4}}
    const now=1+this.others.filter(c=>c.z>this.z).length;if(now<this.place)out.push('pass');this.place=now;
    if(Math.floor(was/this.lap)!==Math.floor(this.z/this.lap)&&this.z<this.finish)out.push('lap');
    if(this.z>=this.finish){this.over=true;out.push('finish')}
    return out}
}

