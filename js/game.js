import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {World,U,C,COVERNAME,inPoly,distLine,distRoad,hot,sunAt,sunTimes,patchFog,HALF,SIZE,CN} from './world.js';
import {Herd,Deer,Group,think,refine,warmth,UNIT} from './deer.js';
import {GROUNDS,RANGE,SPECIES,RIFLES,LAW,MONTHS,DIM,inSeason,energy,legalRifle} from './data.js';
import {start as audioStart,S} from './audio.js';
export const $=s=>document.querySelector(s);
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const touch=matchMedia('(pointer:coarse)').matches;
const small=Math.min(innerWidth,innerHeight)<700&&touch;
export const save={quality:small?1:2,help:true,log:[],theory:0,range:0,sens:1,pace:1.5,herd:1.6};
// a damaged save loses only its bad parts
try{const o=JSON.parse(localStorage.getItem('fl_save')||'{}')||{},num=(k,a,b)=>{if(Number.isFinite(o[k])&&o[k]>=a&&o[k]<=b)save[k]=o[k]},yes=k=>{if(typeof o[k]==='boolean')save[k]=o[k]};
 num('quality',0,2);save.quality=Math.round(save.quality);num('theory',0,99);num('range',0,1);num('sens',.1,5);num('pace',.5,4);num('herd',.5,4);num('pal',0,2);num('hcap',0,1e6);num('hcapTries',0,1e6);yes('help');yes('side');yes('shotcam');
 if(Array.isArray(o.log))save.log=o.log.filter(a=>a&&typeof a.g==='string'&&Array.isArray(a.deer)&&Number.isFinite(a.s)).map(a=>({...a,w:String(a.w||''),deer:a.deer.filter(d=>d&&d.n)}))}catch(e){}
export const persist=()=>{try{localStorage.setItem('fl_save',JSON.stringify(save))}catch(e){}};
export const hhmm=h=>{h=(h+24)%24;const m=Math.round(h*60);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};

let ren;try{ren=new T.WebGLRenderer({canvas:$('#c'),antialias:!small,powerPreference:'high-performance'})}catch(e){$('#bar').hidden=true;$('#bar').style.display='none';$('#lt').textContent='This game needs 3D graphics, and this browser has them switched off or does not have them. Try Chrome, or another phone or computer.';throw e}
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.08,9000);cam.rotation.order='YXZ';scene.add(cam);
let maxPR=Math.min(devicePixelRatio||1,[1.1,1.5,2][save.quality]),pr=maxPR;
function size(){ren.setPixelRatio(pr);ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
export const G={mode:'load',world:null,deer:[],groups:[],p:null,tpl:{},tex:{}};
window.G=G;

// ---------- loading
const TL=new T.TextureLoader(),GL=new GLTFLoader();
async function tex(n,rep){const t=await TL.loadAsync('a/'+n);t.colorSpace=T.SRGBColorSpace;t.anisotropy=rep?8:2;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
async function model(n){const r=await fetch('a/'+n+'.json');if(!r.ok)throw new Error(n);const b=atob((await r.json()).glb),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return GL.parseAsync(u.buffer,'')}
export async function load(prog){let n=0;const tot=14,step=p=>p.then(v=>{prog(++n/tot);return v});
 const names=[['grass','grass.jpg',1],['litter','litter.jpg',1],['trail','trail.jpg',1],['forest','forest.jpg',1],['beech','beech.jpg',1],['trees','trees.webp'],['veg','veg.webp'],['sky_overcast','sky_overcast.jpg'],['sky_broken','sky_broken.jpg'],['sky_clear','sky_clear.jpg']];
 const res=await Promise.all([...names.map(a=>step(tex(a[1],a[2]))),...['deer','stag','husky','worker'].map(m=>step(model(m)))]);
 names.forEach((a,i)=>G.tex[a[0]]=res[i]);for(const k of['sky_overcast','sky_broken','sky_clear'])G.tex[k].wrapS=T.RepeatWrapping;
 const [deer,stag,husky,worker]=res.slice(names.length);G.herd=new Herd({deer,stag});G.herd.prep();
 // hound
 {const r=husky.scene;const col={'Material':0x0e0e10,'Material.001':0x121214,'Material.006':0x050506,'Material.003':0x141416,'Material.002':0x020202};r.traverse(o=>{if(o.isMesh){o.material=patchFog(new T.MeshLambertMaterial({color:col[o.material.name.replace(/(\d{3})$/,'.$1').replace('..','.')]||0x0f0f11}));hot(o.material,.86);o.frustumCulled=false;o.geometry.deleteAttribute('normal');o.geometry.computeVertexNormals()}});r.scale.setScalar(.23);G.tpl.dog={r,a:husky.animations}}
 {const r=worker.scene;const col={Shirt:0xe8601c,Pants:0x23303c,Skin:0xa8795c,Hair:0x2a1d14,Socks:0x3a3a3a,Eyes:0x111111};r.traverse(o=>{if(o.isMesh){const n0=o.material.name;o.material=patchFog(new T.MeshLambertMaterial({color:col[o.material.name]||0x444444}));hot(o.material,{Skin:.95,Hair:.62,Shirt:.66,Pants:.60}[n0]||.45);o.frustumCulled=false}});r.scale.setScalar(.362);G.tpl.man={r,a:worker.animations}}
 {// rest-pose side silhouettes for diagrams
  for(const n of['deer','stag']){const g=G.herd.tpl[n].body.geometry;G['sil_'+n]={p:g.attributes.aRest.array,i:g.index.array}}}
}
function buildVehicle(){const g=new T.Group(),m=(c,o={})=>patchFog(new T.MeshStandardMaterial({color:c,roughness:.45,metalness:.25,...o}));const body=m(0x2c3a2e),dark=m(0x15181a,{roughness:.8}),glass=m(0x1b262c,{roughness:.1,metalness:.6});
 const sh=(pts,d,mat,z)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));const e=new T.Mesh(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}),mat);e.position.z=z;g.add(e)};
 sh([[-2.2,.5],[-2.24,1.2],[-2.12,1.92],[.55,1.94],[1.0,1.24],[2.2,1.16],[2.3,.55]],1.62,body,-.81);sh([[-1.98,1.28],[-1.92,1.80],[-1.02,1.81],[-1.02,1.28]],1.74,glass,-.87);sh([[-.90,1.28],[-.90,1.81],[.46,1.82],[.80,1.28]],1.74,glass,-.87);sh([[-2.62,.72],[-2.62,1.42],[-2.36,1.42],[-2.36,.72]],.6,dark,-.3);sh([[-2.42,.42],[-2.42,.62],[2.48,.62],[2.48,.42]],1.62,dark,-.81);
 for(const x of[-1.5,1.55])for(const z of[-.82,.82]){const w=new T.Mesh(new T.CylinderGeometry(.39,.39,.26,20).rotateX(Math.PI/2),dark);w.position.set(x,.39,z);g.add(w);const h=new T.Mesh(new T.CylinderGeometry(.2,.2,.28,10).rotateX(Math.PI/2),m(0x8a8f92));h.position.copy(w.position);g.add(h)}
 for(const z of[-.6,.6]){const l=new T.Mesh(new T.BoxGeometry(.06,.14,.3),new T.MeshBasicMaterial({color:0xcfd3cc}));l.position.set(2.42,.86,z);g.add(l);const r=new T.Mesh(new T.BoxGeometry(.06,.24,.12),new T.MeshBasicMaterial({color:0x5a1010}));r.position.set(-2.41,.9,z*1.25);g.add(r)}return g}
function buildRifle(){const g=new T.Group();const cv=document.createElement('canvas');cv.width=256;cv.height=64;const c=cv.getContext('2d');c.fillStyle='#5a3216';c.fillRect(0,0,256,64);for(let i=0;i<420;i++){c.strokeStyle=`rgba(${Math.random()<.5?'25,12,5':'150,90,45'},${Math.random()*.22})`;c.beginPath();const y=Math.random()*64;c.moveTo(0,y);c.bezierCurveTo(80,y+Math.random()*16-8,170,y+Math.random()*16-8,256,y);c.stroke()}
 const t=new T.CanvasTexture(cv);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2.2,5);t.colorSpace=T.SRGBColorSpace;const wood=new T.MeshStandardMaterial({color:0x2f322e,roughness:.8}),steel=new T.MeshStandardMaterial({color:0x4a4d52,roughness:.42,metalness:.2}),blk=new T.MeshStandardMaterial({color:0x2b2d30,roughness:.5,metalness:.05});
 const s=new T.Shape();s.moveTo(-.34,-.15);s.lineTo(-.33,-.015);s.lineTo(-.06,-.005);s.lineTo(0,-.045);s.lineTo(.06,-.012);s.lineTo(.62,-.006);s.quadraticCurveTo(.66,-.02,.62,-.045);s.lineTo(.24,-.065);s.lineTo(.08,-.07);s.quadraticCurveTo(.02,-.115,-.02,-.12);s.lineTo(-.05,-.075);s.closePath();
 const st=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.009,bevelThickness:.009,bevelSegments:3}),wood);st.position.z=-.015;g.add(st);const cyl=(r1,r2,l,x,y,m)=>{const q=new T.Mesh(new T.CylinderGeometry(r1,r2,l,18).rotateZ(-Math.PI/2),m);q.position.set(x,y,0);g.add(q);return q};
 cyl(.0095,.014,.62,.52,.008,steel);cyl(.016,.016,.24,.13,.008,steel);cyl(.024,.024,.24,.90,.008,blk);for(const q of[-1,1]){const l=new T.Mesh(new T.CylinderGeometry(.006,.007,.24,8).rotateZ(Math.PI/2),steel);l.position.set(.50,-.045,q*.018);g.add(l)}{const l=new T.Mesh(new T.BoxGeometry(.04,.03,.06),blk);l.position.set(.62,-.04,0);g.add(l)}
 cyl(.0145,.0145,.26,.10,.062,blk);cyl(.026,.0145,.06,.255,.062,blk);cyl(.026,.026,.05,.31,.062,blk);cyl(.0145,.021,.05,-.045,.062,blk);cyl(.021,.021,.04,-.09,.062,blk);const tr=cyl(.012,.012,.05,.1,.085,blk);tr.rotation.z=Math.PI/2;for(const x of[.03,.18]){const r=new T.Mesh(new T.BoxGeometry(.02,.05,.036),blk);r.position.set(x,.04,0);g.add(r)}
 const b=new T.Mesh(new T.CylinderGeometry(.005,.005,.06),steel);b.position.set(.02,-.012,.045);b.rotation.x=1.9;g.add(b);const k=new T.Mesh(new T.SphereGeometry(.011,10,8),blk);k.position.set(.02,-.03,.072);g.add(k);g.rotation.y=Math.PI/2;const o=new T.Group();o.add(g);o.scale.setScalar(1);return o}
const rifle=buildRifle();rifle.visible=false;cam.add(rifle);
const sticks=new T.Group();{const m=patchFog(new T.MeshLambertMaterial({color:0x2a2a28}));for(const[a,b]of[[-.3,.12],[.3,.12],[-.22,-.25],[.22,-.25]]){const s=new T.Mesh(new T.CylinderGeometry(.011,.014,1.55,6),m);s.position.set(a*.5,.72,b);s.rotation.z=a*.42;sticks.add(s)}sticks.visible=false;scene.add(sticks)}
// blood spots
const blood=new T.InstancedMesh(new T.CircleGeometry(.07,7).rotateX(-Math.PI/2),hot(patchFog(new T.MeshBasicMaterial({color:0x5a0a08,polygonOffset:true,polygonOffsetFactor:-3})),.34),500);blood.count=0;blood.frustumCulled=false;scene.add(blood);
const puffs=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(120),3)),new T.PointsMaterial({color:0xe8e8e2,size:.035,transparent:true,opacity:.0,depthWrite:false}));puffs.frustumCulled=false;scene.add(puffs);
const rainN=900,rain=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(rainN*6),3)),new T.LineBasicMaterial({color:0xaab4bb,transparent:true,opacity:.28}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);const rp=Array.from({length:rainN},()=>[rnd(-14,14),rnd(0,12),rnd(-14,14)]);

// ---------- world set-up
const doyOf=(m,d)=>DIM.slice(0,m).reduce((a,b)=>a+b,0)+d;
export const dstOf=m=>m>=3&&m<=9?1:0;
export function times(g,m){return sunTimes(g.lat,doyOf(m,15),g.lon,dstOf(m))}
function clear(){for(const d of G.deer){scene.remove(d.obj,d.blob);d.body.material.dispose()}G.deer=[];G.groups=[];for(const k of['dog','man','car'])if(G[k]){scene.remove(G[k].o||G[k]);G[k]=null}if(G.world){scene.remove(G.world.group);G.world.dispose();G.world=null}for(const t of G.targets||[])scene.remove(t.m);G.targets=[];blood.count=0;sticks.visible=false;rope.visible=false;tray.visible=false;G.drag=null}
const FEED=[C.CLEAR,C.RIDE,C.ROUGH,C.HEATH,C.PASTURE],COVER=[C.THICKET,C.MATURE,C.BROAD,C.EUC,C.LARCH];
function pick(w,ok,tries=500){let b=null;for(let i=0;i<tries;i++){const x=rnd(60-HALF,HALF-60),z=rnd(60-HALF,HALF-60),s=ok(x,z,w.cover(x,z));if(s===true)return[x,z];if(s&&(!b||s>b[2]))b=[x,z,s]}return b||[0,0]}
// a spot near s that is not in water
const dry=(w,s,r)=>{for(let i=0;i<60;i++){const x=s[0]+rnd(-r,r),z=s[1]+rnd(-r,r);if([[0,0],[2,0],[-2,0],[0,2],[0,-2]].every(([a,b])=>w.cover(x+a,z+b)!==C.WATER))return[x,z];if(i>20)r+=3}return[...s]};
function spawn(w,g,m,evening,menuAt){const add=(sp,cls,x,z)=>{const d=new Deer(G.herd,w,sp,cls,m,x,z);scene.add(d.obj,d.blob);G.deer.push(d);return d};
 const mk=(sp,list,feed,cover)=>{const s=evening&&!menuAt?cover:feed;const L=list.map(c=>add(sp,c,...dry(w,s,9)));const moth=L.filter(d=>d.cls==='female');L.filter(d=>d.cls==='calf').forEach((c,i)=>{if(moth[i]){c.mother=moth[i];moth[i].calf=c}});const G0=new Group(L,feed,cover);G0.goal=s;G.groups.push(G0);return G0};
 if(menuAt){mk('fallow',['male','female','female','young'],menuAt,menuAt);return}
 const calves=m>=6||m<=3;let used=[];const q=save.quality;
 const mul=save.herd||1,gap=170/Math.sqrt(mul);for(const[sp,n]of g.species)for(let i=0;i<Math.round(n*mul);i++){
  const feed=pick(w,(x,z,c)=>{if(!FEED.includes(c))return 0;const ds=Math.hypot(x-g.start[0],z-g.start[1]);if(ds<(g.size>2000?330:230)||ds>(g.size>2500?i<3?800:1700:900))return 0;if(!inPoly(g.poly,x,z))return 0;if(used.some(u=>Math.hypot(u[0]-x,u[1]-z)<gap))return 0;if(g.houses.some(h=>Math.hypot(h[0]-x,h[1]-z)<150))return 0;if(distRoad(g,x,z)<90)return 0;return c===C.CLEAR||c===C.ROUGH||c===C.RIDE?true:Math.random()});if(!feed[0]&&!feed[1])continue;used.push(feed);
  const cover=pick(w,(x,z,c)=>{const d=Math.hypot(x-feed[0],z-feed[1]);if(d>300||d<60||!inPoly(g.poly,x,z))return 0;return COVER.includes(c)?true:c===C.WATER||c===C.ROAD?0:.1+Math.random()*.3},900);
  let list;const r=i%3;const rut=m===9||m===10;if(r===0)list=['female','female',...(calves?['calf']:[]),...(q&&Math.random()<.5?['female']:[]),...(rut?['male']:Math.random()<.5?['young']:[])];else if(r===1)list=Math.random()<.5?['male']:['male','young'];else list=['female',...(calves?['calf']:[]),...(Math.random()<.6?['young']:[])];
  if(sp==='sika')list=list.slice(0,3);mk(sp,list,feed,cover)}
}
export function build(g,month,evening,opt={}){clear();blood.count=0;const wx=opt.weather||{};G.g=g;G.month=month;
 const kinds=[['Clear and cold','clear',.12,.25,.0007],['Broken cloud','broken',.5,.15,.0009],['Overcast','overcast',1,.12,.0012],['Low mist','broken',.6,.8,.0016],['Drizzle','overcast',1,.35,.0024]];const k=wx.k??Math.floor(Math.random()*5),K=kinds[k];
 G.weather={k,name:K[0],cloud:K[2],mist:evening?K[3]*.4:K[3],fog:K[4],rain:k===4};G.tex.sky=G.tex['sky_'+K[1]];rain.visible=k===4;
 G.world=new World(g,G.tex,month,save.quality);scene.add(G.world.group);G.windA=wx.a??rnd(0,6.28);G.windS=wx.s??(k===3?rnd(.8,1.8):rnd(1.5,6.5));
 G.sun=times(g,month);G.time=0;G.lat=g.lat;G.evening=evening;return G.world}
export function menuScene(){const g=GROUNDS[0];build(g,10,false,{weather:{k:1,a:1,s:2.5}});const w=G.world;
 // a spot with open ground and trees behind
 let best=null;for(let i=0;i<700;i++){const x=rnd(-420,420),z=rnd(-520,520),c=w.cover(x,z);if(c!==C.CLEAR&&c!==C.RIDE&&c!==C.ROUGH||!inPoly(g.poly,x,z))continue;const a=rnd(0,6.28);const fx=Math.sin(a),fz=Math.cos(a);let s=0;for(let d=2;d<36;d+=3){const cc=w.cover(x+fx*d,z+fz*d);s+=cc===C.CLEAR||cc===C.ROUGH||cc===C.RIDE?1:-2}for(let d=44;d<90;d+=5){const cc=w.cover(x+fx*d,z+fz*d);s+=cc===C.MATURE||cc===C.THICKET?1.2:0}const az=sunAt(g.lat,doyOf(10,15),G.sun.rise+.7,g.lon,0).az;const sx=Math.sin(az),sz=-Math.cos(az);s+=4*(fx*sx+fz*sz);s-=Math.abs(w.height(x+fx*20,z+fz*20)-w.height(x,z))*1.2;if(!best||s>best.s)best={s,x,z,a}}
 const b=best;G.clock=G.sun.rise+.45;spawn(w,g,10,false,[b.x+Math.sin(b.a)*13,b.z+Math.cos(b.a)*13]);const nw=innerWidth<innerHeight,off=nw?[[-.1,12],[2.3,17],[-2.6,20],[1.2,24]]:[[-2.0,11],[1.6,14],[4.4,18],[-4.6,19]],rx=Math.cos(b.a),rz=-Math.sin(b.a);G.deer.forEach((d,i)=>{const[o,f]=off[i];d.x=b.x+Math.sin(b.a)*f+rx*-o;d.z=b.z+Math.cos(b.a)*f+rz*-o;d.yaw=d.ty=b.a+[1.9,-1.3,2.2,-1.8][i];d.t=6+i*3;if(!i)d.play('Idle')});
 w.farVeg.uniforms.uNear.value=15;G.menuCam=b;G.mode='menu'}
export function goStalking(o){ // {g,month,evening,rifle,reserve,checkin,signs}
 const g=o.g,range=g.range;build(g,o.month,o.evening,range?{weather:{k:1,s:1.5}}:{});G.o=o;const w=G.world;
 if(!range)spawn(w,g,o.month,o.evening);G.clock=range?G.sun.rise+3:o.evening?G.sun.set-2.3:G.sun.rise-1.1;
 const[x,z]=g.start;let yaw=range?Math.PI:Math.atan2(-x,-z);
 if(!range){let b=-1e9;const y0=yaw;for(let i=0;i<72;i++){const a=i*Math.PI/36;let q=Math.cos(a-y0)*7;for(let d=6;d<60;d+=3){const c=w.cover(x+Math.sin(a)*d,z+Math.cos(a)*d);q+=c===C.TRACK||c===C.ROAD||c===C.RIDE?1:c===C.WATER||c===C.THICKET||c===C.MATURE?-.6:0}if(q>b){b=q;yaw=a}}}
 G.p={x,z,yaw:yaw,pitch:0,st:range?2:0,eye:1.65,v:0,seat:null,sticks:false,aim:null,zoom:6,loaded:range,mag:5,bolt:0,breath:1,hold:false,tired:0,bob:0,slow:false,rec:0,recY:0,dist:0,out:0};
 G.cal=o.rifle;zeroRifle(G.cal);G.shots=[];G.kills=[];G.breach=[];G.strikes=[];G.over=false;G.hc=null;G.drag=null;G.warned=0;G.si={t:3,d:0,dry:0,s:0,n:0};G.alerts=0;G.spooked=0;G.lastRob=0;G.wait=0;G.manT=o.evening?G.sun.set-rnd(1.2,1.9):G.sun.rise+rnd(.1,.7);
 if(!range){if(!o.reserve)breach('reserve');if(!o.signs)breach('signs');if(w.sign)w.sign.visible=!!o.signs;const c=buildVehicle();c.position.set(x-3.5,w.height(x-3.5,z+2)-.02,z+2);c.rotation.y=.6;scene.add(c);G.car=c;const n=w.normal(x-3.5,z+2);c.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n))}
 else if(o.test)hcStart();else makeTargets();
 rifle.visible=true;G.mode='play';G.paused=false;audioStart();mapBase=null}
function makeTargets(){G.targets=[];for(const[d,x]of[[50,-5],[100,0],[150,5],[200,-10]]){const cv=document.createElement('canvas');cv.width=cv.height=512;const c=cv.getContext('2d');c.fillStyle='#e9e4d6';c.fillRect(0,0,512,512);c.save();c.translate(275,452);c.scale(98,-98);silPath(c,'sil_deer');c.fillStyle='#6b5844';c.fill();c.restore();c.strokeStyle='#faf6ea';c.lineWidth=2;const vx=275-.83*98,vy=452-2.26*98;c.beginPath();c.arc(vx,vy,34,0,7);c.stroke();c.beginPath();c.arc(vx,vy,3,0,7);c.fillStyle='#faf6ea';c.fill();c.fillStyle='#3a352b';c.font='bold 30px sans-serif';c.fillText(d+' m',18,42);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;const S=1.45,g=new T.Group();const b=new T.Mesh(new T.PlaneGeometry(S,S),patchFog(new T.MeshLambertMaterial({map:t})));b.position.y=1.15;const po=patchFog(new T.MeshLambertMaterial({color:0x5a4d3e}));for(const q of[-.7,.7]){const p=new T.Mesh(new T.BoxGeometry(.07,2,.07),po);p.position.set(q,.9,-.05);g.add(p)}g.add(b);const y=G.world.height(x,-d);g.position.set(x,y,-d);scene.add(g);G.targets.push({m:g,c,t,d,x,y:y+1.15,z:-d,S,vx,vy,hits:[]})}}
// ---------- HCAP range test: 3 grouped at 100 m, then 3 each at 100 m prone, 60 m kneeling, 40 m standing
const IN=.0254,HK=.74/UNIT;export const HSTR=[{d:100,st:2,t:'Prone at 100 m'},{d:60,st:1,t:'Kneeling at 60 m'},{d:40,st:0,t:'Standing at 40 m'}];
function hcBoard(k,x,S,y){const cv=document.createElement('canvas');cv.width=cv.height=1024;const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const g=new T.Group(),b=new T.Mesh(new T.PlaneGeometry(S,S),patchFog(new T.MeshLambertMaterial({map:t})));b.position.y=y;g.add(b);const po=patchFog(new T.MeshLambertMaterial({color:0x5a4d3e}));for(const q of[-S*.48,S*.48]){const p=new T.Mesh(new T.BoxGeometry(.06,y+S/2+.1,.06),po);p.position.set(q,(y+S/2+.1)/2-.05,-.05);g.add(p)}const h=G.world.height(x,-100);g.position.set(x,h,-100);scene.add(g);const B={k,m:g,cv,c:cv.getContext('2d'),t,d:100,x,y:h+y,z:-100,S,K:1024/S,cx:550,cy:904,hits:[]};hcDraw(B);G.targets.push(B);return B}
export function hcVital(B,c,fill){const k=B.K*HK;for(const f of[0,1])for(const e of ZONES.slice(0,2)){c.beginPath();c.ellipse(B.cx-e[1]*k,B.cy-e[2]*k,e[3]*k,e[4]*k,0,0,7);if(f){c.fillStyle=fill;c.fill()}else c.stroke()}}
function hcDraw(B){const c=B.c;B.hits=[];if(B.k==='g'){c.fillStyle='#a8885c';c.fillRect(0,0,1024,1024);for(const[r,f]of[[3,'#f4f1e6'],[2,'#11110f']]){c.beginPath();c.arc(512,512,r*IN*B.K,0,7);c.fillStyle=f;c.fill()}}
 else{c.fillStyle='#e9e4d6';c.fillRect(0,0,1024,1024);const k=B.K*HK;c.save();c.translate(B.cx,B.cy);c.scale(k,-k);silPath(c,'sil_deer');c.fillStyle='#5f4a36';c.fill();c.restore();if(save.help){c.strokeStyle='#a08a6c';c.lineWidth=5;hcVital(B,c,'#5f4a36')}}B.t.needsUpdate=true}
function hcStart(){G.targets=[];G.hc={ph:'g',str:0,n:0,gt:1,dt:0,sh:[],B:{g:hcBoard('g',-.75,.5,1.15),d:hcBoard('d',.75,1.35,1.15)}};hcPlace()}
export const hcNow=()=>HSTR[G.hc.ph==='g'?0:G.hc.str];
function hcPlace(){const H=G.hc,p=G.p,s=hcNow(),B=H.B[H.ph];p.x=B.x;p.z=s.d-100;p.st=s.st;p.eye=[1.65,1.0,.36][p.st];p.ey=G.world.height(p.x,p.z)+p.eye;p.yaw=Math.atan2(B.x-p.x,B.z-p.z);p.pitch=Math.atan2(B.y-p.ey,s.d);p.loaded=false;p.mag=0;p.aim=null;p.shot=null;p.hold=false;p.sticks=false;p.rec=0;p.breath=1;p.v=0;document.body.dataset.aim='';H.n=0;H.busy=0;H.wait=1}
// retry the group, start the deer target, or shoot the deer target again
export function hcGo(k){const H=G.hc;if(k==='g')H.gt++;else H.dt++;H.ph=k;H.str=0;H.sh=[];hcDraw(H.B[k]);hcPlace();ui.msg(k==='g'?'Second go at the group. Prone, 100 metres.':'Deer target. Nine shots, all in the heart and lungs. Prone first.',5)}
function hcLoad(){const p=G.p,H=G.hc;if(p.loaded||p.bolt>0)return;if(H.n>=3){ui.msg('That is your three. Bolt open.',2);return}p.loaded=true;p.mag=3;p.bolt=.9;S.bolt();ui.msg(`Three rounds loaded. ${hcNow().t}. In your own time.`,3)}
function hcShot(r){const H=G.hc,B=H.B[H.ph],q=r.target;H.n++;S.thump(hcNow().d);let s={miss:true,ok:false};if(q){const T0=q.T0,c=T0.c,px=512+q.x*T0.K,py=512-q.y*T0.K;c.beginPath();c.arc(px,py,.0039*T0.K,0,7);c.fillStyle=T0.k==='g'?'#b9b2a0':'#0c0b09';c.fill();c.strokeStyle='#e33a1c';c.lineWidth=T0.k==='g'?4:3;c.beginPath();c.arc(px,py,.0039*T0.K+(T0.k==='g'?5:6),0,7);c.stroke();T0.t.needsUpdate=true;
  if(T0===B){const k=B.K*HK,z=(B.cx-px)/k,y=(B.cy-py)/k;s={x:q.x*100,y:q.y*100,px,py,ok:B.k==='g'?Math.hypot(q.x,q.y)<=3*IN:ZONES.slice(0,2).some(e=>inEl(z,y,0,e))}}}
 s.str=H.str;H.sh.push(s);ui.msg(s.miss?'Off the target':H.ph==='g'?(s.ok?H.n<3?`On the white, ${3-H.n} to go`:'On the white. That is your three.':'Outside the six-inch white'):s.ok?'Heart and lungs':'On the board, outside the vitals',3)}
// size of the smallest circle that holds the shots, in cm
export function groupSize(l){let g=0;const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);const[a,b,c]=l,s=[D(a,b),D(b,c),D(c,a)].sort((p,q)=>p-q);g=s[2];if(s[0]**2+s[1]**2>s[2]**2){const A=Math.abs((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y))/2;if(A>1e-9)g=s[0]*s[1]*s[2]/(2*A)}return g}
function hcStep(dt){const H=G.hc,p=G.p;if(H.n>=3&&!H.busy&&!p.shot&&(H.wait-=dt)<=0){H.busy=1;p.loaded=false;p.aim=null;p.hold=false;document.body.dataset.aim='';
  if(H.ph==='g'){const all=H.sh.every(s=>!s.miss),size=all?groupSize(H.sh):null,ok=all&&size<=4*IN*100&&H.sh.every(s=>s.ok);ui.hcap({ph:'g',ok,size,again:!ok&&H.gt<2,B:H.B.g,H})}
  else if(H.str<2)ui.msg('Bolt open, rifle clear. Move up when you are ready.',4);
  else{const inn=H.sh.filter(s=>s.ok).length,ok=inn===9;ui.hcap({ph:'d',ok,inn,again:!ok&&H.gt===1&&H.dt<2,B:H.B.d,H})}}
 return H.n>=3?(H.busy&&H.ph==='d'&&H.str<2?{k:'hnext',t:`Move up to ${HSTR[H.str+1].d} metres`}:null):p.loaded?null:{k:'hload',t:'Load three rounds'}}
export function silPath(c,k){const s=G[k],p=s.p,i=s.i;c.beginPath();for(let a=0;a<i.length;a+=3){let q=i[a]*3,r=i[a+1]*3;const t=i[a+2]*3;if((p[r+2]-p[q+2])*(p[t+1]-p[q+1])-(p[r+1]-p[q+1])*(p[t+2]-p[q+2])<0){const x=q;q=r;r=x}c.moveTo(-p[q+2],p[q+1]);c.lineTo(-p[r+2],p[r+1]);c.lineTo(-p[t+2],p[t+1]);c.closePath()}}

// ---------- ballistics
const GR=9.81;function dragK(r){return .000318/r.bc}
function zeroRifle(r){let t=0,v=r.fps*.3048,k=dragK(r),x=0,vy=0,y=0;while(x<100){const dt=.0005;v-=k*v*v*dt;vy-=GR*dt;y+=vy*dt;x+=v*dt}G.zero=(-y+0)/100}
// zones in model units: [name, z, y, rz, ry, halfWidth]
export const ZONES=[['heart',.98,2.12,.24,.21,.22],['lungs',.80,2.42,.48,.48,.38],['shoulder',1.24,2.42,.16,.42,.50],['liver',.25,2.30,.18,.38,.38],['gut',-.33,2.22,.46,.44,.46]];
const inEl=(z,y,x,e)=>((z-e[1])/e[3])**2+((y-e[2])/e[4])**2+(x/e[5])**2<1;
function zoneAt(z,y,x,hz,hy,hx){const s=[];for(const e of ZONES)if(inEl(z,y,x,e))s.push(e[0]);
 if(Math.abs(x)<.1&&z>-1.3&&z<1.45&&Math.abs(y-2.90)<.10)s.push('spine');
 {const ax=1.42,ay=2.82,bx=hz-.25,by=hy-.2,vx=bx-ax,vy=by-ay,t=clamp(((z-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy),0,1),d=Math.hypot(z-ax-vx*t,y-ay-vy*t,x-hx*t);if(d<.30-.09*t){s.push('neck')}}
 if(Math.hypot((z-hz)/.38,(y-hy)/.24,(x-hx)/.2)<1)s.push('head');
 if(inEl(z,y,x,['',-1.05,2.32,.50,.62,.54]))s.push('haunch');
 if(y<1.80&&y>0){const f=Math.abs(z-1.12)<.14,b=Math.abs(z-(-1.2-(y<.8?.12:0)))<.14;if((f||b)&&Math.abs(Math.abs(x)-.24)<.11)s.push('leg')}
 if(inEl(z,y,x,['',0,2.42,1.5,.66,.54]))s.push('body');return s}
const tv=new T.Vector3();
export function trace(o,dir,r,opt={}){const v=dir.clone().multiplyScalar(r.fps*.3048),p=o.clone(),k=dragK(r),w=G.world,wx=Math.sin(G.windA)*G.windS,wz=Math.cos(G.windA)*G.windS;let t=0,d=0;const res={hits:[],path:[],ground:null,tree:null,min:{}};const rel=new T.Vector3();const D=opt.deer?G.deer:[];const st=new Map();let men=1e9,road=1e9,house=1e9,out=false;
 const step=opt.fast?.012:.0022;let n=0;
 while(t<3&&d<1500){const dt=step;rel.set(v.x-wx,v.y,v.z-wz);const s=rel.length();v.addScaledVector(rel,-k*s*dt);v.y-=GR*dt;const q=p.clone().addScaledVector(v,dt),L=v.length()*dt;
  if(opt.targets)for(const T0 of G.targets)if(p.z>T0.z&&q.z<=T0.z){const f=(p.z-T0.z)/(p.z-q.z),x=p.x+(q.x-p.x)*f,y=p.y+(q.y-p.y)*f;if(Math.abs(x-T0.x)<T0.S/2&&Math.abs(y-T0.y)<T0.S/2){res.target={T0,x:x-T0.x,y:y-T0.y};return res}}
  for(const e of D){const dx=p.x-e.x,dz=p.z-e.z;if(dx*dx+dz*dz>14)continue;const u=e.h/UNIT,cs=Math.cos(e.yaw),sn=Math.sin(e.yaw),by=w.height(e.x,e.z);let S0=st.get(e);if(!S0){e.headPos(tv);const hx=tv.x-e.x,hz=tv.z-e.z;S0={hz:(hx*sn+hz*cs)/u+.18,hx:(hx*cs-hz*sn)/u,hy:(tv.y-by)/u+.02,z:[],first:null};st.set(e,S0)}
   const ns=Math.ceil(L/.02);for(let i=0;i<ns;i++){const f=i/ns,x=p.x+(q.x-p.x)*f-e.x,z=p.z+(q.z-p.z)*f-e.z,y=p.y+(q.y-p.y)*f-by;const lz=(x*sn+z*cs)/u,lx=(x*cs-z*sn)/u,ly=y/u;if(!e.alive&&true)continue;{const cx=x-sn*.83*u,cz=z-cs*.83*u,cy=y-2.26*u,m=Math.hypot(cx,cy,cz);if(!S0.mn||m<S0.mn.m)S0.mn={m,e,up:cy,rt:(cz*v.x-cx*v.z)/Math.hypot(v.x,v.z),d:d+L*f}}const zs=zoneAt(lz,ly,lx,S0.hz,S0.hy,S0.hx);if(zs.length){if(!S0.first){S0.first={z:lz,y:ly,x:lx,d:d+L*f,ang:Math.abs((v.x*cs-v.z*sn)/Math.hypot(v.x,v.z))};res.hits.push({e,s:S0})}for(const a of zs)if(!S0.z.includes(a))S0.z.push(a)}}}
  if(!opt.fast||n%2===0){const g=w.height(q.x,q.z);if(q.y<=g){const nn=w.normal(q.x,q.z);res.ground={x:q.x,z:q.z,y:g,d:d+L,inc:Math.asin(clamp(-v.clone().normalize().dot(nn),-1,1))};p.copy(q);break}}
  if(!opt.fast){const tr=w.near(q.x,q.z,a=>{const lx=q.x-p.x,lz=q.z-p.z,l=lx*lx+lz*lz,f=clamp(((a.x-p.x)*lx+(a.z-p.z)*lz)/l,0,1);return Math.hypot(p.x+lx*f-a.x,p.z+lz*f-a.z)<a.rad&&q.y<a.y+a.h&&d>2});if(tr){res.tree={x:q.x,z:q.z,d:d+L};break}}
  if(G.man)men=Math.min(men,Math.hypot(q.x-G.man.x,q.z-G.man.z));
  if(n%6===0||opt.fast){road=Math.min(road,distRoad(G.g,q.x,q.z));for(const h of G.g.houses)house=Math.min(house,Math.hypot(q.x-h[0],q.z-h[1]));if(!inPoly(G.g.poly,q.x,q.z)&&res.outD===undefined)res.outD=d}
  p.copy(q);t+=dt;d+=L;n++}
 for(const q of st.values())if(q.mn&&(!res.near||q.mn.m<res.near.m))res.near=q.mn;res.min={men,road,house};res.d=d;return res}
const _d=new T.Vector3();
function aimRay(sway=true){const p=G.p;const e=new T.Euler((sway?p.sy||0:0)+p.pitch+G.zero,p.yaw+Math.PI+(sway?p.sx||0:0),0,'YXZ');_d.set(0,0,-1).applyEuler(e);return{o:new T.Vector3(p.x,p.ey,p.z),d:_d.clone()}}
const safeStop=(r,dd)=>r.ground&&r.ground.d-dd<95&&r.ground.inc>.014;
export function breach(k,x){if(G.breach.some(b=>b.k===k&&k!=='quota'&&k!=='season'))return;G.breach.push({k,t:LAW[k][0]+(x?' '+x:''),law:LAW[k][1],pts:LAW[k][2],grave:!!LAW[k][3]})}
export const legalLight=()=>G.g.range||(G.clock>=G.sun.rise-1&&G.clock<=G.sun.set+1);
const ui={msg(){},prompt(){},modal(){},end(){}};export const hook=o=>Object.assign(ui,o);
export function fire(){const p=G.p;if(G.mode!=='play'||G.paused)return;if(p.shot&&p.shot.t<p.shot.T-.5){p.shot=null;return}if(p.bolt>0)return;if(G.drag){ui.msg('Rifle is on your back. Let go of the rope first.',2);return}if(p.aim==='bino'||p.aim==='therm'){S.click();ui.msg('Lower the '+(p.aim==='bino'?'binoculars':'thermal')+' and use the scope.',2);return}if(G.hc&&p.loaded&&p.st!==hcNow().st){S.click();ui.msg(`This string is ${hcNow().t.toLowerCase()}. Change your stance.`,3);return}if(!p.loaded){S.click();ui.msg('Rifle is unloaded. Load it first.');return}if(p.mag<=0){S.click();ui.msg('Magazine empty. Press Load.');return}
 const{o,d}=aimRay();if(p.aim!=='scope')d.applyEuler(new T.Euler(rnd(-.012,.012),rnd(-.012,.012),0));else if(p.v>.3)d.applyEuler(new T.Euler(rnd(-.004,.004),rnd(-.004,.004),0));
 const r=trace(o,d,G.cal,{deer:true,targets:G.g.range});S.shot();p.mag--;p.bolt=1.25;setTimeout(S.bolt,380);p.rec=.028*G.cal.kick*(p.st===2?.7:1);p.recY=rnd(-.3,.3)*p.rec;p.back=[p.pitch,p.yaw];
 const pre=p.aim==='scope'&&save.shotcam!==false;if(G.g.range){if(G.hc)hcShot(r);else rangeShot(r);if(pre){const q=r.target;p.shot=q?{t:2.6,T:2.6,p:new T.Vector3(q.T0.x+q.x,q.T0.y+q.y,q.T0.z),w:q.T0.k==='g'?.2:.42}:r.ground?{t:1.6,T:1.6,p:new T.Vector3(r.ground.x,r.ground.y,r.ground.z),w:2}:null}return}
 const shot={t:G.clock,hits:[]};G.shots.push(shot);
 if(!legalLight())breach('night',`(${hhmm(G.clock)})`);if(!legalRifle(G.cal))breach('calibre',`(${G.cal.name}, ${energy(G.cal)} ft-lb)`);if(!G.o.checkin)breach('checkin');
 if(r.min.men<28){if(r.min.men<1.1&&!r.hits.length){G.over=true;ui.end('person');return}breach('people')}
 if(r.min.road<14||r.min.house<45)breach('road');
 const main=r.hits[0];const near=main?null:nearest(o,d,r);const dd=main?main.s.first.d:near?near.dist:r.d;
 if(r.outD!==undefined&&(r.outD<dd+40))breach('bounds');
 if(!r.tree&&!safeStop(r,dd))breach('backstop');
 if(r.hits.length>1)breach('two');
 for(const h of r.hits){const e=h.e;const mv=e.v>.45,wasHit=!!e.hit;const sp=e.sp;shot.hits.push(e);
  if(!wasHit){ // legality of the animal is judged on the first bullet
   if(!inSeason(sp,e.antlerless,G.month,G.g.county))breach(sp==='red'&&G.g.county==='Kerry'?'kerryred':'season',`(${e.label()}, ${MONTHS[G.month]})`);
   if(mv)breach('moving');if(h===main&&h.s.first.ang<.80&&!h.s.z.includes('head'))breach('angle');if(h.s.z.includes('head')||(h.s.z.includes('neck')&&!h.s.z.includes('lungs')&&!h.s.z.includes('heart')))breach('head');
   if(e.calf&&e.calf.alive&&!e.calf.hit&&Math.hypot(e.calf.x-e.x,e.calf.z-e.z)<60)breach('mother')}
  resolve(e,h.s,main===h?dd:h.s.first.d)}
 const tgt=main?main.e:near&&near.e;if(pre)p.shot=tgt?{t:2.3,T:2.3,e:tgt,w:1.9}:r.tree||r.ground?{t:1.3,T:1.3,p:new T.Vector3((r.tree||r.ground).x,(r.ground?r.ground.y:G.world.height(r.tree.x,r.tree.z)+1.2),(r.tree||r.ground).z),w:2.5}:null;for(const h of r.hits)if(h!==main&&!G.strikes.some(q=>q.hit&&q.e===h.e))G.strikes.push({x:h.e.x,z:h.e.z,e:h.e,hit:true,done:false,t:G.clock,dist:h.s.first.d});if(tgt){G.strikes.push({x:main?main.e.x:tgt.x,z:main?main.e.z:tgt.z,e:tgt,hit:!!main,done:false,t:G.clock,dist:dd,tree:r.tree&&!main});S.thump(main?dd:dd+999*0)}
 report(r,main,dd,tgt);
 for(const e of G.deer){if(!e.alive||e.hit)continue;const q=Math.hypot(e.x-p.x,e.z-p.z);if(q<420&&e.g.mode!=='flee'){const g=e.g;setTimeout(()=>g.flee(p.x,p.z,'shot'),200+Math.random()*700)}}}
function nearest(o,d,r){let b=null;for(const e of G.deer){if(!e.alive)continue;const x=e.x-o.x,z=e.z-o.z,q=Math.hypot(x,z),y=G.world.height(e.x,e.z)+e.h*.7-o.y;const c=(x*d.x+z*d.z+y*d.y),L=Math.hypot(x,y,z);const m=Math.sqrt(Math.max(0,L*L-c*c));if(c>0&&m<3.5&&q<r.d+30&&(!b||m<b.m))b={e,m,dist:q}}return b}
const chest=h=>['heart','lungs','shoulder'].includes(h.zone);
function resolve(e,s,dist){const z=s.z,has=a=>z.includes(a);const h={t:0,zone:'',delay:.12,every:3,gone:0,run:60,speed:8.4,kill:true,mode:'run',at:G.clock,first:s.first,dist,trail:[[e.x,e.z]]};
 if(has('head')){h.zone='head';if(Math.random()<.65)h.mode='drop';else Object.assign(h,{kill:false,run:320,every:9,dieAt:G.clock+3})}
 else if(has('spine')&&!has('gut')){h.zone='spine';h.mode='drop'}
 else if(has('neck')&&!has('lungs')){h.zone='neck';if(Math.random()<.6)h.mode='drop';else Object.assign(h,{kill:false,run:260,every:6,dieAt:G.clock+1})}
 else if(has('heart')){h.zone='heart';h.react='Idle_HitReact_Left';h.delay=.4;h.run=Math.random()<.35?rnd(3,14):rnd(15,60);h.every=1.6}
 else if(has('lungs')){h.zone='lungs';h.delay=.25;h.run=has('shoulder')?rnd(3,25):Math.random()<.3?rnd(4,18):rnd(20,80);h.every=2.4;if(has('gut'))h.every=5}
 else if(has('liver')){h.zone='liver';Object.assign(h,{kill:false,run:rnd(90,190),speed:5.5,every:7,dieAt:G.clock+rnd(.10,.2),react:'Idle_HitReact_Right',delay:.5})}
 else if(has('gut')||has('body')&&s.first.z<.42&&s.first.z>-.9&&s.first.y<2.72){h.zone='gut';Object.assign(h,{kill:false,run:rnd(80,170),speed:1.3,every:19,dieAt:G.clock+rnd(.8,2),react:'Idle_HitReact_Right',delay:1.1})}
 else if(has('shoulder')){h.zone='shoulder';h.run=rnd(10,60)}
 else if(has('haunch')){h.zone='haunch';Object.assign(h,{kill:false,run:rnd(180,300),speed:6,every:6,dieAt:G.clock+rnd(.7,1.6)})}
 else if(has('leg')){h.zone='leg';Object.assign(h,{kill:false,run:rnd(260,420),speed:6.4,every:9,dieAt:G.clock+5})}
 else{h.zone='muscle';Object.assign(h,{kill:false,run:rnd(240,380),speed:7.5,every:15,dieAt:G.clock+8})}
 if(e.hit){h.trail=e.hit.trail;h.first0=e.hit.first0||e.hit.first;h.zone0=e.hit.zone0||e.hit.zone;h.at0=e.hit.at0||e.hit.at;if(e.hit.mode==='lie'&&(has('heart')||has('lungs')||has('neck')||has('head')||has('spine')||has('shoulder')))h.mode='drop';else if(h.kill&&h.mode==='run'){h.run=Math.min(h.run,rnd(2,10));h.delay=.1}}
 else e.nshot=0;e.nshot++;h.lb=e.dist;e.hit=h;}
// what the shot did, in plain words
const PART={heart:'heart',lungs:'lungs',shoulder:'shoulder',liver:'liver, too far back',gut:'gut, too far back',haunch:'back leg, too far back',leg:'lower leg',muscle:'flesh wound, no vital organ',head:'head',neck:'neck',spine:'spine'};
function report(r,main,dd,tgt){if(main){const h=main.e.hit,z=h.zone;ui.msg(`Hit: ${PART[z]}, at ${Math.round(dd)} m.`+(!save.help?'':h.mode==='drop'?' It is down.':chest(h)?' It may run a bit, but it will drop. Watch where it goes.':z==='head'||z==='neck'||z==='leg'?' It is still on its feet. Shoot again if you have a safe shot.':' Give it time before you follow.'),6,1);return}
 const cm=v=>{const c=Math.abs(v)*100;return c<95?`${Math.max(5,Math.round(c/5)*5)} cm`:`${(c/100).toFixed(1)} m`},n=r.near;
 if(r.tree&&(!n||r.tree.d<n.d+3)){ui.msg(`Missed. The bullet hit a tree ${Math.round(r.tree.d)} m out.`,6,1);return}
 if(n){const o=[];if(Math.abs(n.up)>.12)o.push(cm(n.up)+(n.up>0?' high':' low'));if(Math.abs(n.rt)>.12)o.push(cm(n.rt)+(n.rt>0?' right':' left'));ui.msg(`Missed at ${Math.round(n.d)} m. ${o.length?`You were ${o.join(' and ')} of its chest.`.replace(/(high|low) of its chest/,'$1'):'It slipped past.'}`,6,1);return}
 ui.msg(tgt&&r.ground?`Missed. The bullet hit the ground ${Math.round(r.ground.d)} m out, short of the deer.`:'Missed. There was no deer near that shot.',6,1)}
function addBlood(e,h){h.trail.push([e.x,e.z]);const n=h.zone==='gut'?1:h.zone==='heart'||h.zone==='lungs'?4:2;const M=new T.Matrix4();for(let i=0;i<n;i++){if(blood.count>=500)break;const x=e.x+rnd(-.35,.35),z=e.z+rnd(-.35,.35),s=rnd(.4,1.3);M.makeScale(s,1,s*rnd(.6,1.2)).setPosition(x,G.world.height(x,z)+.05,z);blood.setMatrixAt(blood.count++,M)}blood.instanceMatrix.needsUpdate=true}
function rangeShot(r){const q=r.target;if(!q){ui.msg('Off the board');return}const{T0}=q,px=256+q.x/T0.S*512,py=256-q.y/T0.S*512;T0.hits.push([px,py]);const c=T0.c;c.beginPath();c.arc(px,py,4,0,7);c.fillStyle='#0c0b09';c.fill();c.strokeStyle='#e33a1c';c.lineWidth=2;c.beginPath();c.arc(px,py,8,0,7);c.stroke();T0.t.needsUpdate=true;S.thump(T0.d);
 const cm=v=>v/512*T0.S*100,off=Math.hypot(px-T0.vx,py-T0.vy),inn=off<34;const dy=cm(T0.vy-py),dx=cm(px-T0.vx);G.rangeN=(G.rangeN||0)+1;let t=`${T0.d} m: ${inn?'in the heart and lungs':'outside the vitals'}, ${Math.abs(dx).toFixed(0)} cm ${dx>0?'right':'left'}, ${Math.abs(dy).toFixed(0)} cm ${dy>0?'high':'low'}`;const last=T0.hits.slice(-3);if(last.length===3){let g=0;for(const a of last)for(const b of last)g=Math.max(g,cm(Math.hypot(a[0]-b[0],a[1]-b[1])));t+=`. Last 3 group ${g.toFixed(1)} cm`;if(T0.d===100&&last.every(a=>Math.hypot(a[0]-T0.vx,a[1]-T0.vy)<34)&&!save.range){save.range=1;persist();t='Range passed: three in the vitals at 100 m';}}ui.msg(t,6)}

// ---------- actions
export function act(){const a=G.ctx;if(!a||G.paused)return;const p=G.p;
 if(a.k==='hload')hcLoad();else if(a.k==='hnext')ui.fade(()=>{G.hc.str++;hcPlace();ui.msg(hcNow().t+'. Three shots. Use your sticks.',5)});
 else if(a.k==='seat'){if(p.loaded&&!a.s.hide)breach('seatloaded');p.seat=a.s;p.x=a.s.ex??a.s.x;p.z=a.s.ez??a.s.z;if(a.s.yaw!==undefined){p.yaw=a.s.yaw;p.pitch=0}p.sticks=false;p.st=1;ui.msg(a.s.hide?'Seated in the hide, rifle on the rail.':p.loaded?'You climbed with a loaded rifle. Unload first next time.':'Up safely. Load when you are settled.')}
 else if(a.k==='down'){if(p.loaded&&!p.seat.hide)breach('seatloaded');const s=p.seat;p.seat=null;p.x=s.x+(s.yaw!==undefined?Math.sin(s.yaw)*(s.hide?-1.2:2):1.9);p.z=s.z+(s.yaw!==undefined?Math.cos(s.yaw)*(s.hide?-1.2:2):0);p.st=0}
 else if(a.k==='car'){if(G.deer.some(d=>d.found&&!d.out)){if(!G.warned){G.warned=1;ui.msg('Your deer is still out there. Go back and drag it in, or press again to leave it.',6);return}breach('leftdeer')}if(p.loaded)breach('carloaded');ui.end('home')}
 else if(a.k==='drag'){if(p.loaded){ui.msg('Unload the rifle before you take the rope.',3);return}if(a.d.way===undefined)ui.how(a.d,()=>dragOn(a.d));else dragOn(a.d)}
 else if(a.k==='drop'){G.drag=null;rope.visible=false;ui.msg('Rope down.',1.5)}
 else if(a.k==='load'){const d=G.drag;G.drag=null;rope.visible=false;tray.visible=false;d.out=true;d.outAt=G.clock;d.obj.visible=d.blob.visible=false;S.thump(0);const m=Math.round((G.clock-(d.downAt??G.clock))*60);ui.msg(`${d.label()} in the jeep, ${m} minutes after it went down. Get it chilled to 7°C.`,6)}
 else if(a.k==='deer')ui.carcass(a.d);
 else if(a.k==='strike'){const s=a.s;s.done=true;const e=s.e,h=e.hit;let t;const early=(G.clock-s.t)*60;
  if(!s.hit)t=s.tree?'Fresh bark is knocked off a trunk short of where the deer stood. No hair, no blood. The bullet hit the tree.':'Clean slots where the deer pushed off. No hair, no bone, no blood. You missed.';
  else{const z=h.zone0||h.zone;t={heart:'Cut hair and bright red blood sprayed to both sides. Heart. It will not be far.',lungs:'Pink blood with bubbles in it. Lungs. Follow it in.',shoulder:'Splinters of bone and bright blood. Shoulder.',liver:'Dark red blood, not much of it. Liver. Leave it time.',gut:'Greenish, sour matter and almost no blood. Gut. Wait, then use the dog.',haunch:'Dark blood and thick hair. Hit too far back.',leg:'A chip of leg bone and drips of blood. You need the dog and a second shot.',muscle:'A clump of hair and a few drops. A flesh wound. Follow it up anyway.',head:'Hair and bone, high up.',neck:'Long neck hair and blood.',spine:'Hair and deep slots. It went down here.'}[z];
   if(early<10&&e.hit.mode!=='drop'&&e.alive)t+=' You came in early. If it is lying up you could push it.'}
  ui.note(s.hit?'Where it was hit':'Where it stood',t)}}
// ---------- keeping it interesting. If you go a while without seeing deer, a group that is far off and out of sight
// is moved to feed over the next rise ahead of you, never straight downwind. Off when deer are set to Normal
const seen=(d,x,z,y)=>G.world.seeThrough(x,z,y,d.x,d.z,G.world.height(d.x,d.z)+d.h*.85);
function sightings(dt){const p=G.p,w=G.world,e=G.si;if(!e||G.g.range||(e.t-=dt)>0)return;e.t=.8;const dm=p.dist-e.d;e.d=p.dist;e.dry+=dm;e.s+=.8;
 let hit=null,best=1e9;for(const g of G.groups)for(const d of g.m){if(!d.alive||d.hit)continue;const q=Math.hypot(d.x-p.x,d.z-p.z);if(q<270&&q<best&&seen(d,p.x,p.z,p.ey)>.3){best=q;hit=g;e.dd=d}}
 if(hit){e.dry=0;e.s=0;e.n=(e.n||0)+(e.last===hit?0:1);e.last=hit;if(save.help&&!p.aim&&!G.drag&&G.time-(hit.told||-999)>100&&hit.mode!=='flee'){hit.told=G.time;const a=Math.atan2(e.dd.x-p.x,e.dd.z-p.z)-p.yaw,k=Math.atan2(Math.sin(a),Math.cos(a));ui.msg(`Deer, ${Math.round(best/10)*10} metres, ${Math.abs(k)<.3?'straight ahead':Math.abs(k)>2.4?'behind you':k<0?'to your right':'to your left'}. Stop and use the binos.`,5)}return}
 const m=save.herd>2?80:140;if((save.herd||1)<1.5||G.drag||p.seat&&e.s<60||G.strikes.some(s=>s.hit&&!s.e.found)||!(e.dry>(e.n?m:m*.6)||e.s>(e.n?90:60)))return;
 const open=G.g.style==='hill',free=G.groups.filter(g=>g.mode!=='flee'&&g.m.some(d=>d.alive)&&g.m.every(d=>{const q=Math.hypot(d.x-p.x,d.z-p.z);return d.alive&&!d.hit&&q>190&&(open&&q>380||seen(d,p.x,p.z,p.ey)<.12)}));if(!free.length)return;
 const g=free[Math.random()*free.length|0],wx=Math.sin(G.windA),wz=Math.cos(G.windA);let b=null;
 for(let i=0;i<(open?320:140);i++){const a=p.yaw+rnd(-1,1)*(open?1.3:1),r=rnd(105,open?280:215),dx=Math.sin(a),dz=Math.cos(a),x=p.x+dx*r,z=p.z+dz*r;if(!inPoly(G.g.poly,x,z)||!FEED.includes(w.cover(x,z)))continue;if(dx*wx+dz*wz>.72)continue;if(distRoad(G.g,x,z)<45||G.g.houses.some(h=>Math.hypot(h[0]-x,h[1]-z)<120)||G.groups.some(o=>o!==g&&o.m.some(d=>d.alive&&Math.hypot(d.x-x,d.z-z)<70)))continue;
  const y=w.height(x,z)+.8;let vis=0;for(const[ox,oz]of[[0,0],[6,4],[-5,6],[4,-6]])vis=Math.max(vis,w.seeThrough(p.x,p.z,p.ey,x+ox,z+oz,w.height(x+ox,z+oz)+.9));if(vis>.12)continue;
  let q=0;for(const f of p.seat?[0]:open?[25,45,65,85,110,140]:[25,45,65,85]){const X=p.x+Math.sin(p.yaw)*f,Z=p.z+Math.cos(p.yaw)*f;q=Math.max(q,w.seeThrough(X,Z,w.height(X,Z)+1.65,x,z,y)*(1-f/240))}q+=.15*Math.cos(a-p.yaw)-.25*Math.max(0,dx*wx+dz*wz);if(!b||q>b.q)b={x,z,q}}
 if(!b||b.q<.3){e.s=Math.max(0,e.s-(open?2:6));return}
 g.feed=[b.x,b.z];g.goal=g.feed;g.told=-999;g.m.forEach((d,i)=>{[d.x,d.z]=i?dry(w,[b.x,b.z],6):[b.x,b.z];d.v=0;d.sus=0;d.state='graze';d.t=4+Math.random()*8;d.place(0)});e.dry=e.n?0:m*.2;e.s=0;
 if(save.help)ui.msg(['Fresh slots in the ground. Deer are close. Go slow.','Warm droppings on the path. They are not far ahead.','A strong smell of deer. Slow down and look.'][Math.random()*3|0],4)}
// ---------- dragging a deer out
const rope=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(6),3)),new T.LineBasicMaterial({color:0xd8c48a}));rope.frustumCulled=false;rope.visible=false;scene.add(rope);
// green plastic drag tray with sloping sides, a rolled rim and a rope through the front
const tray=new T.Group();{const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d');c.fillStyle='#4d9462';c.fillRect(0,0,128,128);for(let i=0;i<900;i++){c.fillStyle=i%3?'#7dbb8b':'#356f47';c.fillRect(Math.random()*128,Math.random()*128,1.6,1.6)}const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);const m=patchFog(new T.MeshLambertMaterial({map:t,side:T.DoubleSide}));
 const rr=(w,l,q)=>{const o=[];for(const[sx,sz,a]of[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=5;i++){const g=(a+i/5)*Math.PI/2;o.push([sx*(w-q)+Math.cos(g)*q,sz*(l-q)+Math.sin(g)*q])}return o};
 const R=[[.27,.56,.10,.02],[.31,.61,.10,.05],[.37,.70,.11,.30],[.41,.74,.12,.31],[.415,.745,.12,.26]].map(([w,l,q,y])=>rr(w,l,q).map(p=>[p[0],y,p[1]])),P=[],U=[],I=[],n=R[0].length;for(const a of R)a.forEach((p,i)=>{P.push(...p);U.push(p[0]+p[1],p[2]+p[1])});for(let k=0;k<R.length-1;k++)for(let i=0;i<n;i++){const a=k*n+i,b=k*n+(i+1)%n;I.push(a,a+n,b,b,a+n,b+n)}const o=P.length/3;P.push(0,.02,0);U.push(0,0);for(let i=0;i<n;i++)I.push(o,i,(i+1)%n);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const h=new T.Mesh(g,m);tray.add(h);tray.visible=false;scene.add(tray)}
// speed, dirt and effort for: head first, by the back legs, in the tray
const WAY=[[1,1,1],[.62,2.5,1.15],[1.25,.08,.55]];
const _b=new T.Vector3();function trayUnder(d){const w=G.world;d.place(0);d.obj.position.y+=.19;d.obj.updateMatrixWorld(true);const s=Math.sin(d.yaw),k=Math.cos(d.yaw);let a=9,b=-9,e=9,f=-9;d.obj.traverse(o=>{if(!/^(Neck[1-3]|Torso\d?|Back|Tail1|BackLeg[LR]|FrontShoulder[LR]|(Front|Back)LowerLeg[LR])$/.test(o.name))return;o.getWorldPosition(_b);const x=_b.x-d.x,z=_b.z-d.z,l=x*s+z*k,q=x*k-z*s;a=Math.min(a,l);b=Math.max(b,l);e=Math.min(e,q);f=Math.max(f,q)});const l=(a+b)/2,q=(e+f)/2,x=d.x+s*l+k*q,z=d.z+k*l-s*q;tray.position.set(x,w.height(x,z)+.10,z);d.blob.position.set(x,w.height(x,z)+.04,z);tray.rotation.set(d.obj.rotation.x,d.yaw,0,'YXZ');tray.visible=true;tray.updateMatrixWorld(true)}
const RL=2.1;function dragOn(d){const p=G.p;G.drag=d;p.aim=null;p.st=0;p.sticks=false;p.hold=false;document.body.dataset.aim='';if(d.way===2)trayUnder(d);else if(tray.userData.d===d)tray.visible=false;tray.userData.d=d;ui.msg(`Dragging ${d.kg} kg${d.way===2?' in the tray':''}. Walk with it, and rest when you tire. The map works too.`,5)}
export const grime=c=>c===C.TRACK||c===C.ROAD?.05:c===C.PLOUGH?.08:.012; // dirt picked up per metre
const dragSpeed=()=>{const d=G.drag;return G.p.blown?0:1.2*clamp(1.12-d.kg/130,.5,1)*WAY[d.way][0]*(1-.35*G.p.tired)};
function dragStep(){const d=G.drag,p=G.p;if(!d)return;const w=G.world,x=d.x-p.x,z=d.z-p.z,L=Math.hypot(x,z);if(L>RL){const m=L-RL;d.x=p.x+x/L*RL;d.z=p.z+z/L*RL;d.dirt=(d.dirt||0)+m*grime(w.cover(d.x,d.z))*WAY[d.way][1];const ty=Math.atan2(-x,-z)+(d.way===1?Math.PI:0),k=Math.atan2(Math.sin(ty-d.yaw),Math.cos(ty-d.yaw));d.yaw+=k*Math.min(1,m*1.2);d.way===2?trayUnder(d):d.place(0)}
 d.obj.updateMatrixWorld(true);const q=d.headPos(new T.Vector3()),A=rope.geometry.attributes.position,by=w.height(d.x,d.z);if(d.way===2)q.set(0,.27,.75).applyMatrix4(tray.matrixWorld);else if(d.way===1)q.set(d.x*2-q.x,by+.2,d.z*2-q.z);A.setXYZ(0,p.x+Math.sin(p.yaw)*.1,p.ey-.45,p.z+Math.cos(p.yaw)*.1);A.setXYZ(1,q.x,Math.max(by+.12,q.y),q.z);A.needsUpdate=true;rope.visible=true}
export function waitTen(){if(G.paused||G.mode!=='play'||G.g.range)return;G.waiting=1;ui.fade(()=>{G.clock+=1/6;const e=env(true);e.clock=G.clock;for(let i=0;i<150;i++){for(const d of G.deer)if(d.hit?d.alive:true)think(d,.2,e)}goals();ui.msg('10 minutes later, '+hhmm(G.clock))})}
// shortest sensible way round, staying on the ground and out of water. Dragging keeps to easier ground
function route(x0,z0,x1,z1,drag){const S0=15,n=Math.ceil(SIZE/S0),g=G.g,w=G.world,id=(x,z)=>clamp((z+HALF)/S0|0,0,n-1)*n+clamp((x+HALF)/S0|0,0,n-1),X=i=>(i%n+.5)*S0-HALF,Z=i=>((i/n|0)+.5)*S0-HALF,a=id(x0,z0),b=id(x1,z1),memo=new Float32Array(n*n),off=!inPoly(g.poly,x0,z0),cost=i=>{if(memo[i])return memo[i];const x=X(i),z=Z(i),c=w.cover(x,z);let k=i===a||i===b&&w.cover(x1,z1)!==C.WATER?1:c===C.WATER?1e9:!inPoly(g.poly,x,z)&&Math.hypot(x-g.start[0],z-g.start[1])>45?off?5:1e9:c===C.THICKET?2.2:c===C.TRACK||c===C.RIDE||c===C.PASTURE||c===C.ROAD?1:c===C.CLEAR&&drag?1.8:1.3;return memo[i]=k};
 const D=new Float32Array(n*n).fill(1e9),P=new Int32Array(n*n).fill(-1),B=[];const push=(i,d)=>{(B[d*2|0]=B[d*2|0]||[]).push(i)};D[a]=0;push(a,0);for(let q=0;q<B.length;q++){const l=B[q];if(!l)continue;for(let h=0;h<l.length;h++){const i=l[h];if((D[i]*2|0)!==q)continue;if(i===b){q=1e9;break}const cx=i%n,cz=i/n|0;for(let e=-1;e<2;e++)for(let f=-1;f<2;f++){if(!e&&!f)continue;const x=cx+e,z=cz+f;if(x<0||z<0||x>=n||z>=n)continue;const j=z*n+x,k=cost(j);if(k>=1e9)continue;const d=D[i]+k*(e&&f?1.414:1);if(d<D[j]-1e-4){D[j]=d;P[j]=i;push(j,d)}}}}
 if(D[b]>=1e9)return null;const r=[[x1,z1]];for(let i=P[b];i>=0&&i!==a;i=P[i])r.push([X(i),Z(i)]);r.reverse();
 // cut the corners the grid leaves
 const clear=(p,q)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1]),m=Math.ceil(L/6);for(let i=1;i<m;i++)if(cost(id(p[0]+(q[0]-p[0])*i/m,p[1]+(q[1]-p[1])*i/m))>1.35)return false;return true};
 const o=[];let c=[x0,z0],i=0;while(i<r.length){let j=i;for(let k=Math.min(r.length-1,i+14);k>i;k--)if(clear(c,r[k])){j=k;break}o.push(r[j]);c=r[j];i=j+1}return o}
// walk to a spot tapped on the map. Time passes, and you stop well short of any deer
export function walkTo(x,z){const p=G.p,g=G.g;if(p.seat)return'Climb down first.';const D=G.drag;if(D&&p.tired>.7)return'Get your breath first.';if(Math.hypot(x-g.start[0],z-g.start[1])<70){x=g.start[0]+2.5;z=g.start[1]+1}const L=Math.hypot(x-p.x,z-p.z);if(L<40)return Math.hypot(p.x-g.start[0],p.z-g.start[1])<40?'You are at the jeep.':'You are already there.';let d=0,dirt=0,nx=p.x,nz=p.z,why='';const R=route(p.x,p.z,x,z,!!D);if(!R)return'No way there inside your ground.';let yaw=p.yaw;out:for(const q of R){for(;;){const l=Math.hypot(q[0]-nx,q[1]-nz);if(l<1)break;const m=Math.min(10,l),a=nx+(q[0]-nx)*m/l,b=nz+(q[1]-nz)*m/l;if(G.deer.some(e=>{const r=Math.hypot(e.x-a,e.z-b);return e.alive&&r<170&&r<Math.hypot(e.x-nx,e.z-nz)})){why='You slow down here. From now on, stalk.';break out}yaw=Math.atan2(a-nx,b-nz);nx=a;nz=b;d+=m;dirt+=m*grime(G.world.cover(a,b))}}
 if(d<20)return why;ui.fade(()=>{G.clock+=d/(D?.5*clamp(1.12-D.kg/130,.5,1)*WAY[D.way][0]:1.15)/3600;p.dist+=d;p.yaw=yaw;p.x=nx;p.z=nz;if(D){D.x=nx-Math.sin(p.yaw)*RL;D.z=nz-Math.cos(p.yaw)*RL;D.yaw=p.yaw+(D.way===1?Math.PI:0);D.dirt=(D.dirt||0)+dirt*WAY[D.way][1];D.way===2?trayUnder(D):D.place(0);p.tired=D.way===2?.35:.6}p.pitch=0;p.st=0;p.sticks=false;p.aim=null;goals();if(G.man){scene.remove(G.man.o);G.man=null;G.manT=G.clock+.1}if(G.dog){scene.remove(G.dog.o);G.dog=null}ui.msg((why||'You are there.')+' '+hhmm(G.clock),4)});return''}
export function dogCall(){const s=G.strikes.find(s=>s.hit&&!s.e.found);if(!s){ui.msg('No blood trail for the dog to follow.');return}if(G.dog){scene.remove(G.dog.o)}const o=clone(G.tpl.dog.r),mx=new T.AnimationMixer(o);const A=n=>mx.clipAction(G.tpl.dog.a.find(a=>a.name===n));G.dog={o,mx,run:A('Gallop'),walk:A('Walk'),idle:A('Idle'),x:G.p.x+1,z:G.p.z+1,i:0,e:s.e,cur:null};scene.add(o);S.dog();ui.msg('The Lab is on the trail. Stay close.')}
function dogStep(dt){const g=G.dog;if(!g)return;const e=g.e,h=e.hit,tr=h.trail;const done=g.i>=tr.length;const tx=done?e.x:tr[g.i][0],tz=done?e.z:tr[g.i][1];const q=Math.hypot(tx-g.x,tz-g.z),pd=Math.hypot(G.p.x-g.x,G.p.z-g.z);let v=0;if(done&&q<3){if(!g.bark||G.time-g.bark>4){g.bark=G.time;S.dog();if(!g.told){g.told=1;ui.msg(e.alive?'The Lab has it at bay. Finish it with a safe shot.':'The Lab has found your deer.')}}g.yaw=Math.atan2(tx-g.x,tz-g.z)}else if(pd<22){v=q>30?5:2.6;g.yaw=Math.atan2(tx-g.x,tz-g.z);g.x+=Math.sin(g.yaw)*v*dt;g.z+=Math.cos(g.yaw)*v*dt;if(q<.6&&!done)g.i++}
 const c=v>4?g.run:v?g.walk:g.idle;if(c!==g.cur){c.reset().fadeIn(.2).play();g.cur&&g.cur.fadeOut(.2);g.cur=c}g.mx.update(dt*(v?1.5:1));g.o.position.set(g.x,G.world.height(g.x,g.z),g.z);g.o.rotation.y=g.yaw||0}
function manStep(dt){const tr=G.g.trail;if(!tr||G.g.range)return;if(!G.man){if(G.clock<G.manT||G.clock>G.sun.set+.3)return;const o=clone(G.tpl.man.r),mx=new T.AnimationMixer(o);mx.clipAction(G.tpl.man.a.find(a=>/Walk/.test(a.name))).play();const back=Math.random()<.5;G.man={o,mx,l:back?[...tr].reverse():tr,i:0,x:0,z:0};G.man.x=G.man.l[0][0];G.man.z=G.man.l[0][1];scene.add(o)}
 const m=G.man,t=m.l[m.i+1];if(!t){scene.remove(m.o);G.man=null;G.manT=G.clock+rnd(.4,1);return}const q=Math.hypot(t[0]-m.x,t[1]-m.z),y=Math.atan2(t[0]-m.x,t[1]-m.z);m.x+=Math.sin(y)*1.35*dt;m.z+=Math.cos(y)*1.35*dt;if(q<1)m.i++;m.mx.update(dt*1.1);m.o.position.set(m.x,G.world.height(m.x,m.z),m.z);m.o.rotation.y=y;
 if(!m.told&&Math.hypot(m.x-G.p.x,m.z-G.p.z)<260&&G.world.seeThrough(G.p.x,G.p.z,G.p.ey,m.x,m.z,m.o.position.y+1.5)>.3){m.told=1;if(save.help)ui.msg('Walker on the trail. No shots in that direction.')}}
export function toggleLoad(){const p=G.p;if(G.mode!=='play'||p.bolt>0)return;if(G.hc)return hcLoad();if(G.drag){ui.msg('Let go of the rope first.',2);return}if(p.loaded&&p.mag===5){p.loaded=false;ui.msg('Unloaded. Bolt open, chamber clear.')}else{p.loaded=true;p.mag=5;ui.msg('Loaded, five rounds. Safety on.')}p.bolt=.9;S.bolt()}
export function toggleBreath(){const p=G.p;if(!p||p.aim!=='scope')return;if(p.hold){p.hold=false;return}if(p.breath<.3){ui.msg('Get your breath back first.',1.5);return}p.hold=true}
export function setAim(m){const p=G.p;if(G.mode!=='play'||G.paused)return;if(G.drag){ui.msg('Let go of the rope first.',2);return}if(m==='therm'&&!G.g.range&&p.aim!=='therm'){if(!G.o.thermal){ui.msg('You left the thermal at home. Tick it when you plan the outing.',4);return}if(!G.o.thermLic&&!G.breach.some(b=>b.k==='thermal')){breach('thermal');if(save.help)ui.msg('No licence covers this. Section 38 names heat-seeking devices.',5)}}p.aim=p.aim===m?null:m;p.hold=false;p.shot=null;p.idT=0;p.idD=null;document.body.dataset.aim=p.aim||'';S.click()}
export function stance(){const p=G.p;if(p.seat||G.drag)return;p.st=(p.st+1)%3;if(p.st===2)p.sticks=false;ui.msg(['Standing','Kneeling','Prone'][p.st],1.2)}
export function toggleSticks(){const p=G.p;if(G.drag)return;if(p.seat||p.st===2){ui.msg('You already have a rest here.',1.5);return}p.sticks=!p.sticks;ui.msg(p.sticks?'Sticks up':'Sticks folded',1.2)}
export function zoom(d){const p=G.p;if(p.aim==='therm'){p.tz=clamp((p.tz||2.5)+d*1.25,2.5,7.5);return}p.zoom=clamp(Math.round((p.zoom+d)*2)/2,3,12)}
let pf={t:-1};export function windInfo(){const from=(Math.atan2(-Math.sin(G.windA),Math.cos(G.windA))*180/Math.PI+360)%360,c=Math.cos(G.windA-G.p.yaw);return{from:['N','NE','E','SE','S','SW','W','NW'][Math.round(from/45)%8],kmh:Math.round(G.windS*3.6),rel:c<-.6?'In your face':c>.6?'On your back':Math.sin(G.windA-G.p.yaw)>0?'From your right':'From your left',good:c<-.6?1:c>.6?-1:0}}
export function checkWind(){S.puff();pf={t:0,p:Array.from({length:40},()=>[0,0,0,rnd(-.15,.15),rnd(-.1,.18),rnd(-.15,.15)])};const p=G.p;const f=[-Math.sin(p.yaw+Math.PI)*.8,-Math.cos(p.yaw+Math.PI)*.8];for(const q of pf.p){q[0]=p.x+f[0]*1.1;q[1]=p.ey-.15;q[2]=p.z+f[1]*1.1}
 const rel=G.windA-p.yaw,c=Math.cos(rel);ui.msg(`Wind ${G.windS<2?'light':G.windS<4.5?'steady':'strong'}, ${c<-.5?'in your face. Good.':c>.5?'on your back. Anything ahead will smell you.':'across you.'}`)}
function goals(){for(const g of G.groups){if(g.mode==='flee'){if(g.m.every(d=>!d.alive||d.hit||d.state!=='flee'))g.mode='calm';continue}g.goal=G.evening?(G.clock>G.sun.set-1.5?g.feed:g.cover):(G.clock<G.sun.rise+1.1?g.feed:g.cover)}}

// ---------- input
const K={};export const joy={x:0,y:0,t:0};let locked=false;
addEventListener('keydown',e=>{if(G.mode!=='play'||G.paused)return;const k=e.code;if(e.repeat){K[k]=1;return}K[k]=1;if(k==='KeyC')stance();if(k==='KeyV')toggleSticks();if(k==='KeyR')toggleLoad();if(k==='KeyB')setAim('bino');if(k==='KeyN')setAim('therm');if(k==='KeyH'&&G.p.aim==='therm')palette();if(k==='KeyF')checkWind();if(k==='KeyE')act();if(k==='KeyT')waitTen();if(k==='KeyG')dogCall();if(k==='KeyM')ui.map();if(k==='KeyQ'){G.p.slow=!G.p.slow;ui.msg(G.p.slow?'Slow, careful steps':'Normal pace',1.2)}if(k==='Equal')zoom(1);if(k==='Minus')zoom(-1);if(k==='Space'){G.p.hold=true;e.preventDefault()}if(k==='KeyP'||k==='Escape')ui.pause()});
addEventListener('keyup',e=>{K[e.code]=0;if(e.code==='Space'&&G.p)G.p.hold=false});addEventListener('blur',()=>{for(const k in K)K[k]=0});
export function lock(){if(!touch){try{const r=$('#c').requestPointerLock();r&&r.catch&&r.catch(()=>{G.noLock=1})}catch(e){}}}
document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===$('#c');if(locked&&!l&&G.mode==='play'&&!G.paused&&!G.modal)ui.pause();locked=l;if(l)G.noLock=0});
function look(dx,dy){const p=G.p;if(!p)return;const k=(p.aim?cam.fov/60:1)*save.sens;p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.3,1.2)}
const cv=$('#c');
cv.addEventListener('mousedown',e=>{if(touch||G.mode!=='play'||G.paused)return;if(!locked){lock();if(!G.noLock)return}if(e.button===2)setAim('scope');else if(e.button===0)fire()});document.addEventListener('pointerlockerror',()=>G.noLock=1);
cv.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(G.mode!=='play'||G.paused||touch)return;if(locked||G.noLock)look(e.movementX*.0021,e.movementY*.0021)});
addEventListener('wheel',e=>{if(G.mode==='play'&&!G.paused&&(G.p.aim==='scope'||G.p.aim==='therm'))zoom(e.deltaY<0?1:-1)},{passive:true});
const TP={};cv.addEventListener('touchstart',e=>{e.preventDefault();if(G.mode!=='play'||G.paused)return;if(G.p.shot)G.p.shot.t=Math.min(G.p.shot.t,.25);for(const t of e.changedTouches){const left=t.clientX<innerWidth*.5&&t.clientY>innerHeight*.45,a=TP[t.identifier]={l:left&&!Object.values(TP).some(a=>a.l),x:t.clientX,y:t.clientY,ox:t.clientX,oy:t.clientY};if(a.l)stickTo(a,t)}},{passive:false});
// the stick starts wherever the thumb lands. Up and down walk; left and right turn you, so you always walk where you look
function stickTo(a,t){let x=(t.clientX-a.ox)/52,y=(t.clientY-a.oy)/52;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}ui.stick(a.ox,a.oy,x,y);const r=Math.min(1,m);joy.x=joy.y=joy.t=0;if(r<.16)return;const g=Math.atan2(Math.abs(x),Math.abs(y));
 if(save.side){const k=g<.45?0:Math.min(1,(g-.45)/.5);joy.x=Math.sign(x)*Math.sin(g*k)*r;joy.y=Math.sign(y)*Math.cos(g*k)*r;return}
 joy.t=g<.5?0:Math.sign(x)*Math.min(1,(g-.5)/.7)*r;joy.y=g>1.25?0:Math.sign(y)*r}
cv.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){const a=TP[t.identifier];if(!a)continue;if(a.l)stickTo(a,t);else{look((t.clientX-a.x)*.0052,(t.clientY-a.y)*.0052);a.x=t.clientX;a.y=t.clientY}}},{passive:false});
const te=e=>{for(const t of e.changedTouches){const a=TP[t.identifier];if(a&&a.l){joy.x=joy.y=joy.t=0;ui.stick(null)}delete TP[t.identifier]}};cv.addEventListener('touchend',te);cv.addEventListener('touchcancel',te);

// ---------- frame
const setTherm=on=>{if(!!G.thOn===!!on)return;G.thOn=on;U.uTh.value.x=on?1:0;if(on){G.prSave=pr;const D=Math.min(innerWidth,innerHeight)*(innerWidth<innerHeight?.96:.90);pr=Math.min(pr,430/D)}else pr=G.prSave||maxPR;size()};
export function palette(){save.pal=((save.pal||0)+1)%3;persist();U.uTh.value.y=save.pal;ui.msg(['White hot','Black hot','Red hot'][save.pal],1.2)}
// the walking speed setting only saves you time: deer judge you as if you moved at the normal pace
const pace=()=>save.pace||1;
function env(menu){const p=G.p,w=G.world,c=w.cover(p.x,p.z);const wood=c===C.EUC||c===C.LARCH||c===C.MATURE||c===C.THICKET||c===C.BROAD||c===C.HEDGE,veg=c===C.CLEAR||c===C.HEATH||c===C.ROUGH;const pv=p.v/pace();const mv=pv<.05?.34:pv<.7?.5:pv<2?1:1.6;let vis=[1,.55,.2][p.st]*mv*(wood?.5:1)*(veg&&p.st?.6:1);if(p.seat)vis=.22*mv*1.4;
 const surf={[C.CLEAR]:1.5,[C.THICKET]:1.6,[C.MATURE]:.65,[C.BROAD]:1.25,[C.PASTURE]:.5,[C.RIDE]:.55,[C.TRACK]:1.05,[C.ROAD]:.9,[C.HEATH]:.85,[C.ROUGH]:.75}[c]||.8;const noise=(pv<.05?0:pv<.7?.14:pv<2?.55:1.35)*surf*(p.st?.65:1);
 return{x:p.x,z:p.z,eye:p.ey-.1,wx:Math.sin(G.windA),wz:Math.cos(G.windA),ws:G.windS,vis:clamp(vis,0,1.7),noise,light:clamp(.25+w.lum,.25,1),time:G.time,clock:G.clock,menu,bark:d=>S.bark(d.sp,Math.hypot(d.x-p.x,d.z-p.z)),onAlert(d){G.alerts++;const q=Math.hypot(d.x-p.x,d.z-p.z);if(save.help&&q<220&&G.time-(G.la||-9)>5&&w.seeThrough(p.x,p.z,p.ey,d.x,d.z,w.height(d.x,d.z)+d.h)>.2){G.la=G.time;ui.msg('A deer has its head up. Freeze.',2.5)}},
  onFlee(g,d){G.spooked++;const q=Math.hypot(d.x-p.x,d.z-p.z);if(q<280)ui.msg({wind:'They got your wind and ran.',sight:'They saw you and ran.',sound:'They heard you and ran.'}[d.why]||'They are gone.',4)},
  blood:addBlood,onDown(d){d.downAt=G.clock;const s=w.seeThrough(p.x,p.z,p.ey,d.x,d.z,w.height(d.x,d.z)+.6);d.seenDown=s>.35;if(G.waiting)return;const q=Math.hypot(d.x-p.x,d.z-p.z),a=Math.atan2(d.x-p.x,d.z-p.z)-p.yaw,k=Math.atan2(Math.sin(a),Math.cos(a)),m=Math.max(5,Math.round(q/5)*5),dir=Math.abs(k)<.35?'ahead of you':Math.abs(k)>2.4?'behind you':k<0?'to your right':'to your left';if(s>.35)ui.msg(`Deer down: ${PART[d.hit.zone]}. ${m} metres, ${dir}.`,6,1);else if(save.help&&q<260)ui.msg(`You hear it crash down out of sight, about ${m} metres, ${dir}. Start at the X on your map and follow the blood.`,8,1)},onBump(d){breach('rush');ui.msg('You pushed it. It is up and running.',4)}}}
let menuEnv=()=>({x:9999,z:9999,eye:1,wx:1,wz:0,ws:1,vis:0,noise:0,light:1,time:G.time,clock:0,menu:true,bark(){},onAlert(){},onFlee(){},blood(){},onDown(){},onBump(){}});
const e3=new T.Euler(0,0,0,'YXZ');
function stepPlay(dt){const p=G.p,w=G.world;G.time+=dt;if(!G.g.range)G.clock+=dt*5/3600;
 G.windA+=Math.sin(G.time*.05)*.0006+Math.sin(G.time*.31)*.0004;const gust=1+.35*Math.sin(G.time*.4)+.2*Math.sin(G.time*1.1);
 // walk
 let ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+joy.x,iy=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-joy.y;let m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m;m=1}
 const jm=Math.hypot(joy.x,joy.y);let sp=[1.7,.9,.4][p.st];if(p.slow)sp*=.42;if((K.ShiftLeft||K.ShiftRight||(jm>.97&&G.runT>1.2))&&p.st===0&&!p.aim)sp=4.2;G.runT=jm>.97?(G.runT||0)+dt:0;if(p.aim)sp*=.35;if(G.drag)sp=dragSpeed();sp*=p.aim?1:pace();
 const c=w.cover(p.x,p.z);if(c===C.THICKET)sp*=.5;else if(c===C.CLEAR)sp*=.8;if(joy.t&&!p.shot)p.yaw-=joy.t*1.5*Math.min(1,cam.fov/60)*save.sens*dt;if(p.seat||G.hc)m=0;if(m>.05&&p.sticks)p.sticks=false;
 if(m>.05){const s=Math.sin(p.yaw),k=Math.cos(p.yaw);let dx=(s*iy-k*ix)*sp*dt,dz=(k*iy+s*ix)*sp*dt;const gy=w.height(p.x+dx*3,p.z+dz*3)-w.height(p.x,p.z),sl=gy/(sp*dt*3+1e-6);const q=clamp(1-sl*.7,.35,1.1);dx*=q;dz*=q;let nx=p.x+dx,nz=p.z+dz;w.near(nx,nz,t=>{const a=nx-t.x,b=nz-t.z,d=Math.hypot(a,b),r=t.rad+.28;if(d<r){nx=t.x+a/d*r;nz=t.z+b/d*r}});if((w.cover(nx,nz)!==C.WATER||c===C.WATER)&&Math.abs(nx)<HALF-8&&Math.abs(nz)<HALF-8){p.x=nx;p.z=nz}p.v=Math.hypot(dx,dz)/dt;p.dist+=p.v*dt;p.bob+=p.v*dt;if(p.bob>(sp>3*pace()?1.25:.8)*Math.sqrt(pace())){p.bob=0;const nn=env().noise;S.step(clamp(nn*1.5,.15,1.6),![C.CLEAR,C.TRACK,C.ROAD,C.THICKET].includes(c));if((c===C.CLEAR||c===C.THICKET||c===C.BROAD)&&p.v>pace()&&Math.random()<.05/pace()){S.twig();for(const d of G.deer)if(d.alive&&Math.hypot(d.x-p.x,d.z-p.z)<120)d.sus+=.22}}}else p.v=0;
 if(G.drag){const up=p.v>.1?w.height(p.x+Math.sin(p.yaw)*3,p.z+Math.cos(p.yaw)*3)-w.height(p.x,p.z):0;p.tired=clamp(p.tired+(p.v>.1?dt*WAY[G.drag.way][2]*(.011+G.drag.kg/3800)*clamp(1+up*1.4,.4,2.6):-dt*.13),0,1);if(p.tired>=1&&!p.blown){p.blown=true;ui.msg('You are blown. Stand and get your breath.',3)}if(p.blown&&p.tired<.35)p.blown=false}else{p.blown=false;p.tired=clamp(p.tired+(p.v>2*pace()?dt*.16:p.v>pace()?dt*.02:-dt*.07),0,1)}
 // eye and aim
 const eh=p.seat?p.seat.top+(p.seat.eye||1.25)-w.height(p.x,p.z):[1.65,1.0,.36][p.st];p.eye+=(eh-p.eye)*Math.min(1,dt*7);p.ey=w.height(p.x,p.z)+p.eye+(p.v>.1?Math.sin(p.bob/(.8*Math.sqrt(pace()))*Math.PI)*.025:0);
 p.breath=clamp(p.breath+(p.hold&&p.breath>0?-dt/8:dt/4),0,1);if(p.breath<=0&&p.hold){p.hold=false;ui.msg('Out of breath. Let it settle.',1.5)}const holding=p.hold&&p.breath>.02;
 let sw=p.seat?.0006:p.st===2?.00035:p.sticks?(p.st?.0005:.0008):p.st?.0021:.0044;sw*=(1+p.tired*2)*(holding?.10:1)*(p.v>.1?3:1)*(1+(p.breath<.25&&!holding?.8:0));const t=G.time;p.swa=(p.swa||0)+(sw-(p.swa||0))*Math.min(1,dt*(holding?9:4));p.sx=p.swa*(Math.sin(t*1.13)+.6*Math.sin(t*2.7+1)+.3*Math.sin(t*6.1));p.sy=p.swa*(1.2*Math.sin(t*1.45+2)+.5*Math.sin(t*3.3)+.25*Math.sin(t*7.3));
 p.bolt=Math.max(0,p.bolt-dt);if(p.rec>0){p.pitch+=p.rec*dt*9;p.yaw+=p.recY*dt*9;p.rec=Math.max(0,p.rec-dt*.12-p.rec*dt*9);}
 // trespass
 if(!G.g.range&&!inPoly(G.g.poly,p.x,p.z)&&Math.hypot(p.x-G.g.start[0],p.z-G.g.start[1])>45){p.out+=dt;if(p.out>1&&!p.outTold){p.outTold=1;ui.msg('You are over the boundary. Go back inside your ground.',5)}if(p.out>18)breach('trespass')}else{p.out=0;p.outTold=0}
 const e=env();S.wind(G.windS,gust);U.uWind.value.set(e.wx,e.wz,G.windS*gust);
 const aimT=p.aim==='therm'?1:0;setTherm(aimT===1);if(aimT){U.uTh.value.z=.00055+G.weather.mist*.0022+(G.weather.rain?.0016:0);U.uTh.value.w=(G.time*24|0)%64;U.uTh.value.y=save.pal||0}rain.visible=G.weather.rain&&!aimT;
 for(const d of G.deer){const v=Math.hypot(d.x-p.x,d.z-p.z)<(p.aim?900:G.deer.length>34?340:480);d.obj.visible=v&&!d.out;d.blob.visible=v&&aimT!==1&&!d.out;if(aimT===1)d.body.material.userData.heat.value=warmth(d,G.clock);think(d,dt,e)}goals();sightings(dt);G.waiting=0;dogStep(dt);manStep(dt);
 if(Math.random()<dt*.10&&w.lum>.2){Math.random()<.75?S.robin():S.crow()}
 // context
 let a=null;const near=(x,z)=>Math.hypot(x-p.x,z-p.z);if(p.seat)a={k:'down',t:p.seat.hide?'Leave the hide':'Climb down'};else{for(const d of G.deer)if(!d.alive&&!d.found&&near(d.x,d.z)<3.2)a={k:'deer',d,t:'Check the deer'};if(!a&&!G.drag)for(const d of G.deer)if(d.found&&!d.out&&near(d.x,d.z)<3.2)a={k:'drag',d,t:'Drag it out'};if(!a)for(const s of G.strikes)if(!s.done&&near(s.x,s.z)<5)a={k:'strike',s,t:'Look at the ground'};if(!a)for(const s of w.seats)if(near(s.x,s.z)<2.8)a={k:'seat',s,t:s.hide?'Sit in the hide':'Climb the '+(s.name||'high seat')};if(!a&&!G.g.range&&near(...G.g.start)<8&&p.dist>25)a={k:'car',t:'Check out and go home'}}if(G.drag)a=near(...G.g.start)<8?{k:'load',t:'Load it into the jeep'}:{k:'drop',t:p.blown?'Getting your breath':'Let go of the rope'};if(G.hc)a=hcStep(dt);G.ctx=a;dragStep();
 if(!G.g.range&&G.clock>G.sun.set+1.15&&!G.darkTold){G.darkTold=1;ui.msg('Legal light is over. Unload and head for the jeep.',7)}
 // camera
 const aim=p.aim;e3.set(p.pitch+(aim==='scope'?p.sy:aim?p.sy*.25:0),p.yaw+Math.PI+(aim==='scope'?p.sx:aim?p.sx*.25:0),0);cam.position.set(p.x,p.ey,p.z);cam.quaternion.setFromEuler(e3);
 const D=Math.min(innerWidth,innerHeight)*(innerWidth<innerHeight?.96:.90);let fov=innerWidth<innerHeight?74:60;if(aim==='scope')fov=2*Math.atan(Math.tan(16/p.zoom*Math.PI/180)*innerHeight/D)*180/Math.PI;else if(aim==='therm')fov=2*Math.atan(Math.tan(15/(p.tz||2.5)*Math.PI/180)*innerHeight/D)*180/Math.PI;else if(aim==='bino')fov=2*Math.atan(Math.tan(3.9*Math.PI/180)*innerHeight/D)*180/Math.PI;
 if(p.shot){const s=p.shot;s.t-=dt;if(p.back&&s.T-s.t>.45){const r=Math.min(1,dt*4)*.9;p.pitch+=(p.back[0]-p.pitch)*r;p.yaw+=(p.back[1]-p.yaw)*r}if(s.t<=0||aim!=='scope'){p.shot=null}else if(s.T-s.t>.14){const q=s.e?_d.set(s.e.x,w.height(s.e.x,s.e.z)+s.e.h*.62,s.e.z):_d.copy(s.p),L=q.distanceTo(cam.position),k=Math.min(1,(s.T-s.t-.14)/.35)*Math.min(1,s.t/.25);const q0=cam.quaternion.clone();cam.lookAt(q);cam.quaternion.slerpQuaternions(q0,cam.quaternion.clone(),k*k*(3-2*k));const f2=2*Math.atan(Math.min(s.w/L,Math.tan(fov*Math.PI/360)*D/innerHeight)*innerHeight/D)*180/Math.PI;fov=fov+(f2-fov)*k}}
 cam.fov+=(fov-cam.fov)*Math.min(1,dt*(aim?14:10));cam.updateProjectionMatrix();
 rifle.visible=!aim&&!G.modal&&!G.drag;const k=p.v>.1?Math.sin(p.bob/(.8*Math.sqrt(pace()))*Math.PI*2)*.006:0;const nar=innerWidth<innerHeight;rifle.scale.setScalar(nar?.82:1);rifle.position.set((nar?.05:.21)+k,(nar?-.29:-.27)+Math.abs(k)-p.rec*.6-(p.v>2.1*pace()?.05:0),-.52+p.rec*2.2);rifle.rotation.set(.03+p.rec*3,nar?-.035:.02,0);
 if(p.sticks){sticks.visible=true;sticks.position.set(p.x+Math.sin(p.yaw)*.62,p.ey-(p.st?1.36:1.62),p.z+Math.cos(p.yaw)*.62);sticks.rotation.y=p.yaw}else sticks.visible=false;
 // wind puff
 if(pf.t>=0){pf.t+=dt;const A=puffs.geometry.attributes.position;pf.p.forEach((q,i)=>{q[0]+=(e.wx*G.windS*.55+q[3])*dt;q[1]+=(q[4]*.4-.02)*dt;q[2]+=(e.wz*G.windS*.55+q[5])*dt;A.setXYZ(i,q[0],q[1],q[2])});A.needsUpdate=true;puffs.material.opacity=Math.max(0,.75*(1-pf.t/3.2));if(pf.t>3.2)pf.t=-1}
 // what is in the glass
 if(aim){G.scanT=(G.scanT||0)-dt;if(G.scanT<0){G.scanT=.16;scan()}}else G.scan=null}
function scan(){const p=G.p,{o,d}=aimRay(false);const dir=new T.Vector3();cam.getWorldDirection(dir);let b=null;for(const e of G.deer){const x=e.x-o.x,z=e.z-o.z,y=G.world.height(e.x,e.z)+e.h*.72-o.y,L=Math.hypot(x,y,z),c=(x*dir.x+y*dir.y+z*dir.z);const m=Math.sqrt(Math.max(0,L*L-c*c));if(c>0&&m<Math.max(1.4,L*.012)&&(!b||m<b.m)&&G.world.seeThrough(o.x,o.z,o.y,e.x,e.z,o.y+y)>.22)b={e,m,L}}
 const s={deer:b&&b.e,L:b?b.L:null};if(b){if(p.idD===b.e)p.idT+=.16;else{p.idD=b.e;p.idT=0}const e=b.e,a=Math.abs(Math.sin(Math.atan2(dir.x,dir.z)-e.yaw)),fr=Math.cos(Math.atan2(dir.x,dir.z)-e.yaw);s.side=a>.8?'broadside':fr>0?'facing away':'facing you';s.known=p.idT>1.1}
 if(G.g.range)for(const t of G.targets){const f=(t.z-o.z)/dir.z,x=o.x+dir.x*f,y=o.y+dir.y*f;if(f>0&&Math.abs(x-t.x)<t.S/2&&Math.abs(y-t.y)<t.S/2&&!s.L)s.L=f}
 const r=trace(o,d,G.cal,{fast:true});if(!s.L)s.L=r.ground?r.ground.d:null;s.stop=safeStop(r,b?b.L:Math.max(0,(r.ground?r.ground.d:0)-10));s.danger=r.min.men<40?'person':r.min.road<14||r.min.house<45?'road or house':r.outD!==undefined&&r.outD<(b?b.L+40:1e9)&&!G.g.range?'boundary':'';G.scan=s}
let last=0,ft=16,fc=0,tickUI=0;
function rainStep(dt){if(!rain.visible)return;const A=rain.geometry.attributes.position,c=cam.position,wx=Math.sin(G.windA)*G.windS*.5,wz=Math.cos(G.windA)*G.windS*.5;for(let i=0;i<rainN;i++){const q=rp[i];q[1]-=8*dt;q[0]+=wx*dt;q[2]+=wz*dt;if(q[1]<-3){q[1]+=12;q[0]=rnd(-14,14);q[2]=rnd(-14,14)}A.setXYZ(i*2,c.x+q[0],c.y+q[1],c.z+q[2]);A.setXYZ(i*2+1,c.x+q[0]-wx*.02,c.y+q[1]+.16,c.z+q[2]-wz*.02)}A.needsUpdate=true}
export function step(dt){U.uTime.value+=dt;if(G.mode==='menu'){G.time+=dt;const b=G.menuCam,w=G.world,a=b.a+Math.PI+Math.sin(G.time*.05)*.03;const x=b.x,z=b.z,nar=innerWidth<innerHeight;cam.position.set(x+Math.sin(G.time*.07)*.5,w.height(x,z)+1.25,z);cam.rotation.set(nar?-.10:.02,a+(nar?0:.16),0);cam.fov=nar?52:36;cam.updateProjectionMatrix();rifle.visible=false;const e=menuEnv();for(const d of G.deer){d.g.goal=[d.x,d.z];if(d.state==='walk'){d.state='graze';d.play(Math.random()<.4?'Idle':'Eating',.9);d.t=5+Math.random()*9}think(d,dt,e)}U.uWind.value.set(1,0,2.5)}
 else if(G.mode==='play'&&!G.paused)stepPlay(G.p.shot?dt*.6:dt);else if(G.mode!=='play')setTherm(false);
 if(!G.world)return;const s=sunAt(G.lat,doyOf(G.month,15),G.clock,G.g.lon,dstOf(G.month));G.alt=s.alt;const L=G.world.light(s.alt,s.az,G.weather);ren.toneMappingExposure=(1.12+(G.p&&G.p.aim&&G.mode==='play'?.5*(1-Math.min(1,L*1.6)):0))*(1+.9*Math.max(0,.25-L)*2);
 const v=new T.Vector3();cam.getWorldDirection(v);G.world.update(cam.position,v,G.p&&G.p.aim&&G.mode==='play'?4:1);rainStep(dt)}
export const render=()=>ren.render(scene,cam);
export function loop(t){requestAnimationFrame(loop);if(G.hold)return;const raw=t-last;last=t;const dt=Math.min(.05,raw/1000);if(document.hidden||!G.world)return;step(dt);render();if(raw<200){ft+=(raw-ft)*.05;if(++fc>90&&!G.thOn){fc=0;if(ft>30&&pr>.6){pr=Math.max(.6,pr*.86);size()}else if(ft<15&&pr<maxPR){pr=Math.min(maxPR,pr*1.08);size()}}}if((tickUI+=dt)>.1){tickUI=0;ui.hud&&ui.hud()}}
export function setQuality(q){save.quality=q;persist();maxPR=pr=Math.min(devicePixelRatio||1,[1.1,1.5,2][q]);size()}

// ---------- map
let mapBase=null;
export function drawMap(cv){const w=G.world,N0=CN;if(!mapBase){mapBase=document.createElement('canvas');mapBase.width=mapBase.height=N0;const c=mapBase.getContext('2d'),im=c.createImageData(N0,N0);const col={0:[196,207,150],1:[88,122,82],2:[122,152,98],3:[196,178,140],4:[142,164,104],5:[198,184,152],6:[178,196,132],7:[90,90,92],8:[204,200,150],9:[120,160,184],10:[104,132,84],11:[150,128,96],12:[214,192,140],13:[132,160,140],14:[176,150,120]};
  for(let j=0;j<N0;j++)for(let i=0;i<N0;i++){const k=j*N0+i,x=(i+.5)*SIZE/N0-HALF,z=(j+.5)*SIZE/N0-HALF,h=w.height(x,z);const sh=clamp(1+(w.height(x+5,z+5)-h)*.09,.72,1.25);const ct=Math.floor(h/10)!==Math.floor(w.height(x+3,z)/10)||Math.floor(h/10)!==Math.floor(w.height(x,z+3)/10);const o=col[w.cov[k]];for(let a=0;a<3;a++)im.data[k*4+a]=o[a]*sh*(ct?.84:1);im.data[k*4+3]=255}c.putImageData(im,0,0)}
 const S0=cv.width,c=cv.getContext('2d'),f=S0/SIZE,X=x=>(x+HALF)*f,Z=z=>(z+HALF)*f;c.imageSmoothingEnabled=true;c.drawImage(mapBase,0,0,S0,S0);
 c.beginPath();G.g.poly.forEach((p,i)=>i?c.lineTo(X(p[0]),Z(p[1])):c.moveTo(X(p[0]),Z(p[1])));c.closePath();c.fillStyle='rgba(22,160,168,.16)';c.fill();c.strokeStyle='#0b8f98';c.lineWidth=S0/170;c.stroke();
 const lab=(t,x,z,b)=>{c.font=`${b?'700':'500'} ${S0/(innerWidth<700?27:42)}px "Alegreya Sans",sans-serif`;c.lineWidth=S0/130;c.strokeStyle='rgba(250,247,236,.95)';c.strokeText(t,X(x),Z(z));c.fillStyle='#22251c';c.fillText(t,X(x),Z(z))};
 for(const h of G.g.houses){c.fillStyle='#8a2f20';c.fillRect(X(h[0])-S0/110,Z(h[1])-S0/110,S0/55,S0/55)}
 for(const s of w.seats){c.fillStyle='#22251c';c.beginPath();c.moveTo(X(s.x),Z(s.z)-S0/60);c.lineTo(X(s.x)+S0/75,Z(s.z)+S0/100);c.lineTo(X(s.x)-S0/75,Z(s.z)+S0/100);c.fill();lab(s.hide?'Hide':s.name?'Ladder seat':'High seat',s.x+14,s.z+6)}
 if(G.g.trail){const t=G.g.trail[Math.floor(G.g.trail.length/2)];lab('Walking trail',t[0]+12,t[1]-10)}if(G.g.label)lab(...G.g.label,1);
 lab('Jeep',G.g.start[0]+14,G.g.start[1]+8,1);c.fillStyle='#22251c';c.beginPath();c.arc(X(G.g.start[0]),Z(G.g.start[1]),S0/100,0,7);c.fill();
 if(save.help)G.groups.slice(0,Math.ceil(G.groups.length*.6)).forEach(g=>{const p=G.evening?g.feed:g.feed;c.setLineDash([S0/90,S0/110]);c.strokeStyle='#a2521c';c.lineWidth=S0/260;c.beginPath();c.arc(X(p[0]+g.m[0].id%5*7-14),Z(p[1]+g.m[0].id%3*9-9),70*f,0,7);c.stroke();c.setLineDash([])});
 for(const s of G.strikes){c.strokeStyle='#b3201a';c.lineWidth=S0/200;const r=S0/90;c.beginPath();c.moveTo(X(s.x)-r,Z(s.z)-r);c.lineTo(X(s.x)+r,Z(s.z)+r);c.moveTo(X(s.x)+r,Z(s.z)-r);c.lineTo(X(s.x)-r,Z(s.z)+r);c.stroke()}
 for(const d of G.deer)if(d.found&&!d.out){c.fillStyle='#f2c81e';c.strokeStyle='#22251c';c.lineWidth=S0/300;c.beginPath();c.arc(X(d.x),Z(d.z),S0/85,0,7);c.fill();c.stroke();lab('Your deer',d.x+14,d.z+6,1)}
 const p=G.p;c.save();c.translate(X(p.x),Z(p.z));c.rotate(Math.PI-p.yaw);c.fillStyle='#d2541a';c.strokeStyle='#fff';c.lineWidth=S0/300;c.beginPath();c.moveTo(0,-S0/38);c.lineTo(S0/62,S0/70);c.lineTo(0,S0/140);c.lineTo(-S0/62,S0/70);c.closePath();c.fill();c.stroke();c.restore();
 // wind arrow, points the way it blows
 c.save();c.translate(S0*.92,S0*.09);c.fillStyle='rgba(250,247,236,.9)';c.beginPath();c.arc(0,0,S0*.055,0,7);c.fill();c.rotate(Math.PI-G.windA);c.fillStyle='#22251c';c.beginPath();c.moveTo(0,-S0*.04);c.lineTo(S0*.02,0);c.lineTo(S0*.007,0);c.lineTo(S0*.007,S0*.036);c.lineTo(-S0*.007,S0*.036);c.lineTo(-S0*.007,0);c.lineTo(-S0*.02,0);c.fill();c.restore()}
export {GROUNDS,RANGE,SPECIES,RIFLES,LAW,MONTHS,COVERNAME,inSeason,energy,legalRifle,touch};
// small hooks used by the automatic checks
export const simDeer=dt=>{G.time+=dt;const e=env();for(const d of G.deer)think(d,dt,e)};
export function testStop(o,d){const u=G.world.height(d.x,d.z)+d.h*.68,v=new T.Vector3(d.x-o.x,u-o.y,d.z-o.z);const L=v.length();v.normalize();v.y+=G.zero;return safeStop(trace(new T.Vector3(o.x,o.y,o.z),v.normalize(),G.cal,{fast:true}),L)}
export function testShot(o,t,d){const v=new T.Vector3(t.x-o.x,t.y-o.y,t.z-o.z).normalize();v.y+=G.zero*.9;const wd=G.windS;G.windS=0;const tr=G.world.near;G.world.near=()=>null;const r=trace(new T.Vector3(o.x,o.y,o.z),v.normalize(),G.cal,{deer:true});G.windS=wd;G.world.near=tr;const h=r.hits.find(h=>h.e===d);return h?h.s.z.join('+'):'miss '+r.hits.length}
export const inP=q=>inPoly(G.g.poly,q[0],q[1]);
export const mapSize=()=>SIZE;
export const V=()=>new T.Vector3();
G.camDir=()=>{const v=new T.Vector3();cam.getWorldDirection(v);return v};
export const tRoute=(x,z)=>route(x,z,G.g.start[0]+2.5,G.g.start[1]+1,true);
