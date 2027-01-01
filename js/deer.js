// Deer: smoothed models, coats, antlers, senses and behaviour.
import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {patchFog,hot,C,inPoly,fbm,HALF} from './world.js';
import {SPECIES} from './data.js';
export const UNIT=3.1; // model height at the withers
const gc=(a,i,c)=>c?c===1?a.getY(i):c===2?a.getZ(i):a.getW(i):a.getX(i);
// weld + one round of Loop subdivision, carrying skin weights and coat parts
export function refine(root,rounds,partOf){const ms=[];root.traverse(o=>o.isSkinnedMesh&&ms.push(o));const V=[],key=new Map(),F=[];
 for(const m of ms){const g=m.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,ix=g.index,pt=partOf(m.material.name),map=[];
  for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(5)).join();let v=key.get(k);if(v===undefined){v=V.length;key.set(k,v);const w=new Map();for(let c=0;c<4;c++){const q=gc(sw,i,c);if(q>0){const j=gc(si,i,c);w.set(j,(w.get(j)||0)+q)}}V.push({p:[p.getX(i),p.getY(i),p.getZ(i)],w,c:[0,0,0,0],n:0})}map[i]=v}
  for(let i=0;i<ix.count;i+=3){const t=[map[ix.getX(i)],map[ix.getX(i+1)],map[ix.getX(i+2)]];if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2])continue;for(const v of t){V[v].c[pt]++;V[v].n++}F.push(t)}}
 for(const v of V)if(v.n)v.c=v.c.map(x=>x/v.n);let vs=V,fs=F;
 for(let r=0;r<rounds;r++){const E=new Map(),nb=vs.map(()=>new Set()),bd=vs.map(()=>[]);const ek=(a,b)=>a<b?a*1e6+b:b*1e6+a;for(const[a,b,c]of fs)for(const[x,y,z]of[[a,b,c],[b,c,a],[c,a,b]]){const k=ek(x,y);let e=E.get(k);if(!e)E.set(k,e={a:x,b:y,o:[]});e.o.push(z);nb[x].add(y);nb[y].add(x)}
  const out=[];const mixW=(l)=>{const w=new Map();for(const[v,k]of l)for(const[j,q]of vs[v].w)w.set(j,(w.get(j)||0)+q*k);return w},mixP=(l,f)=>{const n=vs[l[0][0]][f].length,o=new Array(n).fill(0);for(const[v,k]of l)for(let i=0;i<n;i++)o[i]+=vs[v][f][i]*k;return o};
  for(const e of E.values())if(e.o.length!==2){bd[e.a].push(e.b);bd[e.b].push(e.a)}
  vs.forEach((v,i)=>{let l;if(bd[i].length===2)l=[[i,.75],[bd[i][0],.125],[bd[i][1],.125]];else if(bd[i].length)l=[[i,1]];else{const n=nb[i].size,b=n===3?3/16:3/(8*n);l=[[i,1-n*b],...[...nb[i]].map(q=>[q,b])]}out.push({p:mixP(l,'p'),w:v.w,c:v.c})});
  for(const e of E.values()){e.i=out.length;const h=[[e.a,.5],[e.b,.5]];out.push({p:e.o.length===2?mixP([[e.a,.375],[e.b,.375],[e.o[0],.125],[e.o[1],.125]],'p'):mixP(h,'p'),w:mixW(h),c:mixP(h,'c')})}
  const nf=[];for(const[a,b,c]of fs){const x=E.get(ek(a,b)).i,y=E.get(ek(b,c)).i,z=E.get(ek(c,a)).i;nf.push([a,x,z],[x,b,y],[z,y,c],[x,y,z])}vs=out;fs=nf}
 const n=vs.length,P=new Float32Array(n*3),I=new Uint16Array(n*4),W=new Float32Array(n*4),K=new Float32Array(n*4);vs.forEach((v,i)=>{P.set(v.p,i*3);K.set(v.c,i*4);const l=[...v.w].sort((a,b)=>b[1]-a[1]).slice(0,4),s=l.reduce((a,b)=>a+b[1],0)||1;l.forEach(([j,q],c)=>{I[i*4+c]=j;W[i*4+c]=q/s})});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('skinIndex',new T.BufferAttribute(I,4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4));g.setAttribute('aPart',new T.BufferAttribute(K,4));g.setIndex(fs.flat());g.computeVertexNormals();
 const f=ms[0],mesh=new T.SkinnedMesh(g,f.material);mesh.name='body';mesh.bind(f.skeleton,f.bindMatrix);mesh.position.copy(f.position);mesh.quaternion.copy(f.quaternion);mesh.scale.copy(f.scale);f.parent.add(mesh);for(const m of ms)m.parent.remove(m);mesh.frustumCulled=false;
 // rest-pose world coordinates, for coat pattern and diagrams
 root.updateMatrixWorld(true);mesh.skeleton.update();const R=new Float32Array(n*3),v=new T.Vector3();for(let i=0;i<n;i++){mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);R.set([v.x,v.y,v.z],i*3)}g.setAttribute('aRest',new T.BufferAttribute(R,3));return mesh}

// colours are linear rgb: body, belly, neck, dark
const COAT={
 fallow:{w:[[.105,.083,.060],[.27,.235,.19],[.115,.093,.070],[.03,.025,.02]],s:[[.27,.135,.055],[.48,.40,.30],[.25,.13,.06],[.05,.03,.02]],spotW:.05,spotS:1,rump:[.62,.60,.55],horse:1,line:.8},
 sika:{w:[[.088,.055,.040],[.14,.115,.095],[.062,.050,.044],[.022,.017,.015]],s:[[.24,.115,.045],[.40,.33,.25],[.20,.10,.045],[.04,.03,.02]],spotW:.015,spotS:.8,rump:[.80,.79,.76],horse:.55,line:.5},
 red:{w:[[.115,.074,.044],[.19,.15,.11],[.085,.056,.036],[.03,.022,.016]],s:[[.23,.098,.040],[.33,.23,.15],[.19,.085,.038],[.04,.025,.017]],spotW:0,spotS:0,rump:[.42,.32,.20],horse:.1,line:.15}};
// body heat fades over hours once a deer is down
export const warmth=(d,clock)=>d.alive?.84:.22+.60*Math.exp(-Math.max(0,clock-(d.downAt??clock))/2.4);
export function coatMat(sp,month,male,young,vary=0){const c=COAT[sp],sum=month>=4&&month<=8,a=(sum?c.s:c.w).map(x=>x.map(v=>v*(1+vary*.25)*(male&&!sum&&!young?.8:1)));
 const spot=young&&sum&&sp==='red'?.7:sum?c.spotS:c.spotW;
 const m=new T.MeshStandardMaterial({roughness:.92,metalness:0,envMapIntensity:0});const u={uB:{value:new T.Vector3(...a[0])},uL:{value:new T.Vector3(...a[1])},uN:{value:new T.Vector3(...a[2])},uD:{value:new T.Vector3(...a[3])},uR:{value:new T.Vector3(...c.rump)},uK:{value:new T.Vector4(spot,c.horse,c.line,0)}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aPart;attribute vec3 aRest;varying vec4 vPt;varying vec3 vRs;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPt=aPart;vRs=aRest;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vPt;varying vec3 vRs;uniform vec3 uB,uL,uN,uD,uR;uniform vec4 uK;
float hs(vec3 p){p=fract(p*.3183+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
  .replace('#include <map_fragment>',`vec3 r=vRs;float neck=smoothstep(.75,1.35,r.z),belly=smoothstep(1.95,1.62,r.y)*smoothstep(1.0,1.35,r.y)*(1.-neck);
vec3 col=mix(uB,uN,neck);col=mix(col,uL,clamp(vPt.y*.75*(1.-neck*.55)+belly*.55,0.,1.));
float leg=smoothstep(1.35,.7,r.y);col=mix(col,uB*1.12,leg*.7);
col*=mix(.80,1.,smoothstep(2.9,2.45,r.y+abs(r.x)*.8)*1.);float line=smoothstep(.10,.02,abs(r.x))*smoothstep(2.2,2.5,r.y)*(1.-smoothstep(1.4,1.9,r.z));col=mix(col,uD,line*uK.z);
vec3 q=vec3(r.x*0.+sign(r.x)*3.,r.y*5.2,r.z*4.4);vec2 g=q.yz;g.y+=floor(g.x)*.5;vec2 ce=floor(g);vec2 jt=vec2(hs(vec3(ce,1.)),hs(vec3(ce,2.)))-.5;float sd=length(fract(g)-.5-jt*.35);
float sm=smoothstep(.24,.15,sd)*smoothstep(1.75,1.95,r.y)*smoothstep(1.05,.75,r.z)*smoothstep(.12,.2,abs(r.x));col=mix(col,vec3(.62,.55,.44),sm*uK.x);
float rd=length(vec2(r.x*1.15,(r.y-2.12)*.95));float back=smoothstep(-1.18,-1.36,r.z);float ru=smoothstep(.44,.36,rd)*back*smoothstep(1.55,1.7,r.y);float ed=smoothstep(.60,.48,rd)*back*(1.-ru)*smoothstep(1.55,1.7,r.y);col=mix(col,uD,ed*uK.y);col=mix(col,uR,ru);
col=mix(col,uD*.55,clamp(vPt.z,0.,1.));col=mix(col,vec3(.004),smoothstep(.4,.7,vPt.w));
float fur=ns(vec3(r.x*30.,r.y*42.,r.z*11.))*.55+ns(r*5.)*.45;col*=.72+.56*fur;heatK=mix(.80,.98,belly)*mix(1.,.86,leg);heatK=mix(heatK,1.12,smoothstep(1.9,2.5,r.z)*smoothstep(3.2,3.5,r.y));heatK=mix(heatK,1.2,smoothstep(.4,.7,vPt.w));heatK*=mix(1.,1.12,ru)*(.94+.12*fur);diffuseColor.rgb=col;`)
  .replace('#include <opaque_fragment>','float rimf=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);outgoingLight+=diffuseColor.rgb*rimf*.5*ambientLightColor;\n#include <opaque_fragment>')};
 return hot(patchFog(m),.84)}
const antlerMat=patchFog(new T.MeshStandardMaterial({color:0x6d5a42,roughness:.7})),velvetMat=patchFog(new T.MeshStandardMaterial({color:0x584332,roughness:1}));
function tine(pts,r0,r1,mat,seg=9){const cv=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),g=new T.TubeGeometry(cv,seg,1,6,false),p=g.attributes.position;const c=new T.Vector3(),v=new T.Vector3();for(let i=0;i<p.count;i++){const s=Math.floor(i/7),t=s/seg;cv.getPointAt(Math.min(1,t),c);v.fromBufferAttribute(p,i).sub(c).multiplyScalar(r0+(r1-r0)*t).add(c);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return new T.Mesh(g,mat)}
// one antler, right side, forward +z, up +y, in model units
function antler(sp,cls,velvet){const g=new T.Group(),m=velvet?velvetMat:antlerMat,k=velvet?1.6:1.25,a=(...x)=>g.add(tine(x[0],x[1]*k,x[2]*k,m));
 if(cls==='young'){a([[0,0,0],[.06,.3,-.05],[.09,.62,-.06]],.045,.012);return g}
 if(sp==='red'){a([[0,0,0],[.30,.35,-.28],[.58,.95,-.40],[.52,1.55,-.18]],.075,.03);a([[.03,.06,0],[.10,.10,.32],[.14,.32,.55]],.05,.01);a([[.12,.16,-.06],[.24,.28,.22],[.28,.48,.40]],.042,.01);a([[.46,.72,-.38],[.60,.80,-.08],[.62,.98,.10]],.045,.01);a([[.55,1.35,-.28],[.72,1.55,-.30],[.78,1.78,-.22]],.035,.008);a([[.54,1.42,-.24],[.42,1.62,-.38],[.36,1.80,-.40]],.032,.008)}
 else if(sp==='sika'){a([[0,0,0],[.22,.40,-.22],[.36,.90,-.26],[.30,1.35,-.10]],.06,.012);a([[.03,.08,0],[.08,.22,.24],[.10,.46,.36]],.042,.01);a([[.32,.72,-.26],[.42,.86,-.04],[.42,1.04,.06]],.036,.01);a([[.35,1.02,-.24],[.24,1.14,-.30],[.18,1.30,-.30]],.026,.007)}
 else{a([[0,0,0],[.26,.30,-.24],[.52,.72,-.40],[.60,1.0,-.38]],.065,.05);a([[.03,.06,0],[.08,.14,.26],[.10,.34,.42]],.042,.01);a([[.40,.52,-.34],[.48,.60,-.10],[.50,.78,.04]],.038,.01);
  const s=new T.Shape();s.moveTo(-.08,0);s.quadraticCurveTo(.02,.35,.10,.75);s.lineTo(.02,.95);s.lineTo(-.10,.80);s.lineTo(-.17,.90);s.lineTo(-.24,.70);s.lineTo(-.34,.76);s.lineTo(-.34,.54);s.lineTo(-.44,.52);s.lineTo(-.36,.34);s.quadraticCurveTo(-.24,.14,-.08,0);const e=new T.ExtrudeGeometry(s,{depth:.035*k,bevelEnabled:true,bevelSize:.012,bevelThickness:.015,bevelSegments:1,curveSegments:5});const pm=new T.Mesh(e,m);pm.rotation.y=-Math.PI/2-.35;pm.scale.setScalar(1.0);pm.position.set(.60,.88,-.40);g.add(pm)}
 return g}
export class Herd{
 constructor(models){this.models=models;this.tpl={};this.cache=new Map()}
 prep(){for(const n of['deer','stag']){const g=this.models[n],root=g.scene;let horn=null;root.traverse(o=>{if(/Horns/.test(o.name)&&!horn)horn=o});const mx=new T.AnimationMixer(root),cl=Object.fromEntries(g.animations.map(a=>[a.name,a]));mx.clipAction(cl.Idle).play();mx.update(0);root.updateMatrixWorld(true);
   const part=n=>/Eye_Black|\.011/.test(n)?3:/Hooves|^Material\.001|\.010/.test(n)?2:/Light|White|\.003|Eye/.test(n)?1:0;
   const body=refine(root,1,part);if(horn)horn.parent.remove(horn);const head=root.getObjectByName('Head');this.tpl[n]={root,body,head,clips:cl}}}
 make(sp,cls,month,vary,scale){ // cls: male, young, female, calf
  const k=sp+cls+month;let t=this.cache.get(k);const base=this.tpl[cls==='male'?'stag':'deer'];
  if(!t){const root=clone(base.root);const head=root.getObjectByName('Head');root.updateMatrixWorld(true);
   const has=cls==='male'?!(month===3||month===4&&sp!=='sika'||month===4):cls==='young'?month>6||month<4:false;
   if(has){const vel=cls==='male'?(month>=5&&month<=7&&!(month===7&&sp==='red')):month===7;const hp=head.getWorldPosition(new T.Vector3());for(const s of[1,-1]){const a=antler(sp,cls,vel);const w=new T.Group();w.add(a);if(month===5)a.scale.setScalar(.55);w.scale.set(s,1,1);w.position.set(hp.x+s*.13,hp.y+(cls==='male'?.40:.22),hp.z+(cls==='male'?.02:.10));w.traverse(o=>o.isMesh&&(o.material.side=T.DoubleSide));root.add(w);w.updateMatrixWorld(true);head.attach(w)}}
   this.cache.set(k,t=root)}
  const o=clone(t);const h=o.getObjectByName('Head');if(cls==='calf'&&h)h.scale.multiplyScalar(1.12);let body;o.traverse(m=>{if(m.name==='body')body=m});body.material=coatMat(sp,month,cls==='male',cls==='calf',vary);body.frustumCulled=false;o.scale.setScalar(scale/UNIT);return{obj:o,head:h,body,clips:base.clips}}
}
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
let NID=1;
export class Deer{
 constructor(herd,world,sp,cls,month,x,z){const S=SPECIES[sp],i={male:0,young:1,female:2,calf:3}[cls];this.id=NID++;this.sp=sp;this.cls=cls;this.h=S.h[i]*(.95+Math.random()*.1);this.kg=Math.round(S.kg[i]*(.88+Math.random()*.24));const m=herd.make(sp,cls,month,Math.random()*2-1,this.h);Object.assign(this,m);this.w=world;this.x=x;this.z=z;this.yaw=Math.random()*6.28;this.ty=this.yaw;this.v=0;this.state='graze';this.t=Math.random()*8;this.sus=0;this.alive=true;this.hit=null;this.dist=0;
  this.antlered=cls==='male'?!(month===3||month===4):cls==='young'?(month>6||month<4):false;
  this.mix=new T.AnimationMixer(this.obj);this.act={};this.play('Eating');this.mix.update(Math.random()*5);this.obj.position.set(x,world.height(x,z),z);
  const bl=new T.Mesh(new T.CircleGeometry(1,16).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));bl.scale.set(this.h*.32,1,this.h*.62);this.blob=bl}
 label(){const s=SPECIES[this.sp];return s.name+' '+{male:s.male,young:s.young,female:s.female,calf:s.calf}[this.cls]}
 get antlerless(){return this.cls==='female'||this.cls==='calf'}
 play(n,rate=1,once){if(this.cur===n){this.act[n].timeScale=rate;return}const c=this.clips[n];if(!c)return;const a=this.act[n]||(this.act[n]=this.mix.clipAction(c));a.reset();a.timeScale=rate;if(once){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}else a.setLoop(T.LoopRepeat);a.fadeIn(once?.12:.28).play();if(this.cur)this.act[this.cur].fadeOut(once?.12:.28);this.cur=n}
 // head and lower legs taken off in the field: fold those parts into the joint above
 trim(){if(this.cut)return;this.cut=true;const b={};this.obj.traverse(o=>{if(o.isBone)b[o.name]=o});this.obj.updateMatrixWorld(true);const p=this.obj.position.clone();
  for(const[k,f]of[['FrontLowerLegL',['IKFrontLegL','FFL']],['FrontLowerLegR',['IKFrontLegR','FFR']],['BackLowerLegL',['IKBackLegL','FFBL']],['BackLowerLegR',['IKBackLegR','FFBR']]]){if(!b[k])continue;b[k].getWorldPosition(p);for(const n of f)if(b[n]&&b[n].parent!==b[k]){b[n].position.copy(b[n].parent.worldToLocal(p.clone()));b[n].scale.setScalar(.001);b[n].updateMatrixWorld(true)}b[k].scale.setScalar(.001)}
  (b.Neck3||b.Head).scale.setScalar(.001);this.obj.updateMatrixWorld(true)}
 headPos(o){return this.head.getWorldPosition(o)}
 move(dt,sp,turn=2.2){const d=wrap(this.ty-this.yaw);this.yaw=wrap(this.yaw+Math.max(-turn*dt,Math.min(turn*dt,d)));this.v+=(sp-this.v)*Math.min(1,dt*3);const nx=this.x+Math.sin(this.yaw)*this.v*dt,nz=this.z+Math.cos(this.yaw)*this.v*dt;
  if(this.v>.05){const t=this.w.near(nx,nz,t=>Math.hypot(t.x-nx,t.z-nz)<t.rad+.3);if(t){const s=Math.sign(wrap(Math.atan2(t.x-this.x,t.z-this.z)-this.yaw))||1;this.yaw-=s*dt*4;this.x+=Math.sin(this.yaw-s*.8)*this.v*dt;this.z+=Math.cos(this.yaw-s*.8)*this.v*dt}else if(this.w.cover(nx,nz)===C.WATER&&this.w.cover(this.x,this.z)!==C.WATER){ // along the shore, never out on the water
    for(const a of[.5,-.5,1,-1,1.5,-1.5,2.1,-2.1,3.1]){const y=this.yaw+a,x=this.x+Math.sin(y)*this.v*dt,z=this.z+Math.cos(y)*this.v*dt;if(this.w.cover(x,z)!==C.WATER){this.yaw=wrap(y);this.x=x;this.z=z;break}}}
   else{this.x=nx;this.z=nz}this.dist+=this.v*dt}
  const L=HALF-20;if(Math.abs(this.x)>L||Math.abs(this.z)>L){this.x=Math.max(-L,Math.min(L,this.x));this.z=Math.max(-L,Math.min(L,this.z));this.ty=Math.atan2(-this.x,-this.z)}
  if(this.w.cover(this.x+Math.sin(this.yaw)*6,this.z+Math.cos(this.yaw)*6)===C.WATER)this.ty+=dt*4}
 place(dt){const y=this.w.height(this.x,this.z),e=.5*this.h,fx=Math.sin(this.yaw),fz=Math.cos(this.yaw);const p=Math.atan2(this.w.height(this.x-fx*e,this.z-fz*e)-this.w.height(this.x+fx*e,this.z+fz*e),2*e);this.obj.position.set(this.x,y,this.z);this.obj.rotation.set(p*.8,this.yaw,0,'YXZ');this.blob.position.set(this.x,y+.04,this.z);this.blob.rotation.y=this.yaw;if(this.cut);else if(this.obj.visible)this.mix.update(dt);else if(Math.random()<.1)this.mix.update(dt*10)}
}
export class Group{
 constructor(list,feed,cover){this.m=list;this.feed=feed;this.cover=cover;this.goal=feed;this.mode='calm';this.t=0;this.seen=0;for(const d of list)d.g=this}
 flee(px,pz,why){if(this.mode==='flee')return;this.mode='flee';this.t=9+Math.random()*6;this.why=why;let cx=0,cz=0;const L=this.m.filter(d=>d.alive);if(!L.length)return;for(const d of L){cx+=d.x/L.length;cz+=d.z/L.length}const w=L[0].w;let best=null,bs=-1e9;for(let i=0;i<26;i++){const a=Math.random()*6.28,r=180+Math.random()*260,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;if(Math.abs(x)>HALF-40||Math.abs(z)>HALF-40)continue;const c=w.cover(x,z);let s=Math.hypot(x-px,z-pz)*.6-Math.abs(wrapA(Math.atan2(x-cx,z-cz)-Math.atan2(cx-px,cz-pz)))*90+(c===C.THICKET?110:c===C.MATURE?80:c===C.BROAD||c===C.EUC||c===C.LARCH?60:0)-(c===C.WATER||c===C.ROAD?300:0)-(inPoly(w.g.poly,x,z)?0:70);if(s>bs){bs=s;best=[x,z]}}
  this.goal=best||this.cover;for(const d of L){if(d.hit)continue;d.state='flee';d.delay=Math.random()*.7;d.off=[(Math.random()-.5)*10,(Math.random()-.5)*10]}}
}
const wrapA=wrap;
// one behaviour step. env: player position, visibility, wind etc.
export function think(d,dt,env){d.t-=dt;const g=d.g,w=d.w;
 if(!d.alive){if(!d.cut)d.mix.update(dt);return}
 if(d.hit){hurt(d,dt,env);d.place(dt);return}
 const dx=env.x-d.x,dz=env.z-d.z,dist=Math.hypot(dx,dz);
 // senses, 4 times a second
 d.st=(d.st||Math.random()*.25)-dt;if(d.st<0&&!env.menu){d.st=.25;let s=0,why='';
  if(dist<260){const toX=-dx/dist,toZ=-dz/dist,c=toX*env.wx+toZ*env.wz;if(c>.86&&dist<70+env.ws*22){const k=(c-.86)/.14*(1-dist/(70+env.ws*22))*.42;if(k>.02){s+=k;why='wind'}}
   const a=Math.abs(wrap(Math.atan2(dx,dz)-d.yaw));if(a<2.6){const lift=d.cur==='Eating'?.45:1,v=env.vis*lift*env.light*Math.pow(Math.max(0,1-dist/(150+130*env.vis)),1.4);if(v>.004){const t=w.seeThrough(d.x,d.z,w.height(d.x,d.z)+d.h*1.25,env.x,env.z,env.eye);const k=v*t*.62;if(k>.01){s+=k;if(k>.05)why='sight'}}}
   const n=env.noise*Math.pow(Math.max(0,1-dist/(24+env.noise*105)),1.2)*Math.max(.25,1-env.ws*.055);if(n>.02){s+=n*.30;if(n>.15)why=why||'sound'}}
  d.sus=Math.max(0,d.sus+s-.022);if(why)d.why=why;
  if(d.sus>1&&g.mode!=='flee'){env.bark(d);g.flee(env.x,env.z,d.why);env.onFlee(g,d)}
  else if(d.sus>.4&&d.state!=='alert'&&d.state!=='flee'){d.state='alert';d.t=6+Math.random()*7;env.onAlert(d);for(const o of g.m)if(o!==d&&o.alive&&!o.hit&&o.state!=='flee'&&Math.random()<.6){o.state='alert';o.t=4+Math.random()*4}}}
 switch(d.state){
 case'alert':d.ty=d.sus>.25?Math.atan2(dx,dz):d.ty;if(Math.abs(wrap(d.ty-d.yaw))>1.1)d.move(dt,.0,1.2);else d.move(dt,0,.0);d.play('Idle');if(d.t<0&&d.sus<.38){d.state='graze';d.t=5+Math.random()*8}break;
 case'flee':if(d.delay>0){d.delay-=dt;d.play('Idle');d.move(dt,0);break}{const gx=g.goal[0]+d.off[0],gz=g.goal[1]+d.off[1],q=Math.hypot(gx-d.x,gz-d.z);d.ty=Math.atan2(gx-d.x,gz-d.z)+Math.sin(d.id+env.time*.8)*.18;const run=q>45&&g.t>0;const sp=run?8.6:1.5;d.move(dt,sp,run?2.6:1.6);if(d.v>3)d.play('Gallop',d.v/8.6*1.05);else d.play('Walk',1.25);if(q<9){d.state='alert';d.t=5+Math.random()*6;d.sus=Math.min(d.sus,.3)}}break;
 default:{ // grazing, drifting with the group toward its goal
  const gx=g.goal[0],gz=g.goal[1],q=Math.hypot(gx-d.x,gz-d.z);
  if(d.state==='walk'){d.move(dt,env.menu?.7:.95,1.3);d.play('Walk',d.v/.95*1.05*(.95/d.h));if(d.t<0){d.state='graze';d.t=6+Math.random()*14}}
  else{d.move(dt,0,0);if(d.cur!=='Eating'&&d.cur!=='Idle'&&d.cur!=='Idle_2')d.play('Eating',.9);if(d.t<0){const r=Math.random();if(r<.38&&q<30){d.play(Math.random()<.5?'Idle':'Idle_2');d.t=2.5+Math.random()*4;d.state='look'}else{d.state='walk';d.t=(q>30?6:2.2)+Math.random()*4;d.ty=q>22?Math.atan2(gx-d.x,gz-d.z)+(Math.random()-.5)*.7:Math.random()*6.28}}
   if(d.state==='look'&&d.t<.05){d.state='graze';d.play('Eating',.9);d.t=6+Math.random()*12}}}}
 d.place(dt)}
function hurt(d,dt,env){const h=d.hit;h.t+=dt;const away=()=>{if(h.dir===undefined)h.dir=Math.atan2(d.x-env.x,d.z-env.z)+(Math.random()-.5)*1.6};
 if(h.delay>0){h.delay-=dt;d.play(h.react||'Idle_HitReact_Left');return}
 if(h.mode==='run'){away();d.ty=h.dir+Math.sin(h.t*.9+d.id)*.35;const left=h.run-h.gone;const sp=h.speed*(left<18?Math.max(.45,left/18):1);const b=d.dist;d.move(dt,sp,2.4);h.gone+=d.dist-b;if(d.v>2.6)d.play('Gallop',Math.max(.6,d.v/8.6));else d.play('Walk',Math.max(.6,d.v));
  if(d.dist-(h.lb||0)>h.every){h.lb=d.dist;env.blood(d,h)}
  if(h.gone>=h.run||d.v<.12&&h.t>25){if(h.kill){d.alive=false;d.play('Death',1,true);env.onDown(d)}else{h.mode='lie';h.t=0;d.v=0}}}
 else if(h.mode==='lie'){d.v=0;d.play('Idle_Headlow');const q=Math.hypot(env.x-d.x,env.z-d.z);if(env.clock>=h.dieAt){d.alive=false;d.play('Death',1,true);env.onDown(d)}else if(q<45&&env.vis>.25&&!h.bumped){h.bumped=true;h.mode='run';h.run=h.gone+120+Math.random()*120;h.dir=undefined;h.speed=5.5;env.onBump(d)}}
 else if(h.mode==='drop'){if(d.alive){d.alive=false;d.play('Death',1.3,true);env.onDown(d)}}}
