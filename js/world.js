// Terrain, cover, trees, plants, sky and light for one ground.
import * as T from 'three';
export let SIZE=1600,HALF=800,N=257,CELL=SIZE/(N-1),CN=512,CC=SIZE/CN;
const setSize=g=>{SIZE=g.size||1600;HALF=SIZE/2;N=g.n||257;CELL=SIZE/(N-1);CN=g.cn||512;CC=SIZE/CN};
export const distRoad=(g,x,z)=>{let m=1e9;for(const r of g.roads||(g.road?[g.road]:[])){const d=distLine(r,x,z);if(d<m)m=d}return m};
export const C={PASTURE:0,MATURE:1,THICKET:2,CLEAR:3,BROAD:4,HEATH:5,RIDE:6,ROAD:7,ROUGH:8,WATER:9,HEDGE:10,TRACK:11,PLOUGH:12,EUC:13,LARCH:14};
export const COVERNAME=['pasture','mature spruce','thicket','clearfell','broadleaf wood','heath','forest ride','road','rough grass','water','hedge','track','stubble','eucalyptus','larch'];
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const h2=(x,y,s)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export function noise(x,y,s=0){const xi=Math.floor(x),yi=Math.floor(y);let u=x-xi,v=y-yi;u=u*u*(3-2*u);v=v*v*(3-2*v);
 return(h2(xi,yi,s)*(1-u)+h2(xi+1,yi,s)*u)*(1-v)+(h2(xi,yi+1,s)*(1-u)+h2(xi+1,yi+1,s)*u)*v}
export const fbm=(x,y,s,o=4)=>{let a=.5,r=0,t=0;for(let i=0;i<o;i++){r+=a*noise(x,y,s+i*17);t+=a;a*=.5;x=x*2.03+5.1;y=y*2.03-3.7}return r/t};
export function inPoly(p,x,z){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c}
export function distLine(l,x,z){let m=1e9;for(let i=0;i<l.length-1;i++){const[a,b]=l[i],[c,d]=l[i+1];const vx=c-a,vz=d-b;let t=((x-a)*vx+(z-b)*vz)/(vx*vx+vz*vz);t=t<0?0:t>1?1:t;const e=Math.hypot(x-a-vx*t,z-b-vz*t);if(e<m)m=e}return m}
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

export const U={uCam:{value:new T.Vector3()},uTime:{value:0},uWind:{value:new T.Vector3(1,0,3)},uSun:{value:new T.Vector3(0,1,0)},uSunCol:{value:new T.Color()},uAmb:{value:new T.Color()},uFogCol:{value:new T.Color()},uFog:{value:new T.Vector4(.0009,0,0,14)},uTh:{value:new T.Vector4(0,0,.001,0)}};
const FOG=`uniform vec3 uFogCol;uniform vec4 uFog;
vec3 applyFog(vec3 c,vec3 wp,vec3 cam){float d=distance(wp,cam);float f=1.-exp(-pow(d*uFog.x,1.35));
 float m=uFog.y*(1.-exp(-d*.012))*exp(-max(0.,wp.y-uFog.z)/uFog.w);return mix(c,uFogCol,clamp(f+m*(1.-f),0.,1.));}
uniform vec4 uTh;vec3 thPal(float h){h=clamp(h,0.,1.);if(uTh.y<.5)return vec3(pow(h,.9));if(uTh.y<1.5)return vec3(1.-pow(h,.8)*.96);vec3 g=vec3(pow(min(h,.62),.95)*.9);return mix(g,mix(vec3(1.,.28,.05),vec3(1.,.86,.25),smoothstep(.7,.95,h)),smoothstep(.55,.68,h));}
vec3 thermal(float h,vec3 wp,vec3 cam){float d=distance(wp,cam);h=mix(.17,h,exp(-d*uTh.z));float n=fract(sin(dot(gl_FragCoord.xy+uTh.w,vec2(12.9898,78.233)))*43758.5453);return thPal(h+(n-.5)*.035);}`;
// heat of a material: 0 means the surroundings, judged from its colour
export const hot=(m,h)=>{(m.userData.heat||(m.userData.heat={value:0})).value=h;return m};
export function patchFog(mat){ // give built-in materials the same mist
 const prev=mat.onBeforeCompile;mat.fog=false;const key='fog'+prev.toString();mat.customProgramCacheKey=()=>key;
 mat.onBeforeCompile=(s,r)=>{prev&&prev.call(mat,s,r);s.uniforms.uFogCol=U.uFogCol;s.uniforms.uFog=U.uFog;s.uniforms.uTh=U.uTh;s.uniforms.uHeat=mat.userData.heat||(mat.userData.heat={value:0});
  if(!s.vertexShader.includes('vWP;'))s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 wpq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpq=instanceMatrix*wpq;\n#endif\nvWP=(modelMatrix*wpq).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float uHeat;float heatK=1.;\n'+FOG).replace('#include <tonemapping_fragment>','gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP,cameraPosition);\n#include <tonemapping_fragment>').replace('#include <colorspace_fragment>','#include <colorspace_fragment>\nif(uTh.x>.5){float el=dot(diffuseColor.rgb,vec3(.33));gl_FragColor.rgb=thermal(uHeat>0.?uHeat*heatK:.06+.32*sqrt(clamp(el,0.,1.)),vWP,cameraPosition);}')};
 return mat}

export class World{
 constructor(g,tex,month,quality){
  setSize(g);this.g=g;this.tex=tex;this.month=month;this.q=quality;this.group=new T.Group();this.r=rng(g.terr.seed*991+month);
  this.genHeight();this.genCover();this.genTrees();this.buildGround();this.buildTrees();this.buildVeg();this.buildSky();this.buildProps();
 }
 raw(x,z){const t=this.g.terr,s=t.seed,G=this.g.grid;
  if(G){const q=v=>Math.min(G.n-1.001,Math.max(0,(v+G.h)/(2*G.h)*(G.n-1))),u=q(x),v=q(z),i=u|0,j=v|0,b=(a,y)=>G.d[Math.min(G.n-1,Math.max(0,y))*G.n+Math.min(G.n-1,Math.max(0,a))],w=f=>[((-.5*f+1)*f-.5)*f,(1.5*f-2.5)*f*f+1,((-1.5*f+2)*f+.5)*f,(.5*f-.5)*f*f],A=w(u-i),B=w(v-j);let h=0;for(let a=0;a<4;a++)for(let c=0;c<4;c++)h+=A[a]*B[c]*b(i+a-1,j+c-1);return h+(fbm(x/70,z/70,s+90,3)-.5)*4.5}
  let h=fbm(x/t.sc+9,z/t.sc+9,s,4);
  if(t.ridge){const r=1-Math.abs(2*fbm(x/t.sc/1.3+3,z/t.sc/1.3-4,s+50,3)-1);h=h*.55+r*r*.45}
  h=(h-.35)*t.amp+(fbm(x/60,z/60,s+90,2)-.5)*Math.min(5,t.amp*.12);
  if(t.valley){const c=x*.25+z*.97+60*Math.sin(x/300);h+=t.valley*smooth(90,1000,Math.abs(c+80))*(.75+.5*fbm(x/300,z/300,s+7,3))}
  h+=(t.tilt||0)*z;
  if(this.g.range){h=(fbm(x/90,z/90,3,2)-.5)*.8+16*smooth(212,240,-z)*smooth(330,290,-z)+7*smooth(26,60,Math.abs(x))}
  return h}
 genHeight(){const H=this.H=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)H[j*N+i]=this.raw(i*CELL-HALF,j*CELL-HALF);
  if(this.g.lake){this.lake=-1e9;let v=[...H].sort((a,b)=>a-b);this.lake=v[Math.floor(v.length*.07)]}
  let mn=1e9;for(const h of H)if(h<mn)mn=h;this.minH=mn}
 height(x,z){let u=(x+HALF)/CELL,v=(z+HALF)/CELL;if(u<0||v<0||u>=N-1||v>=N-1)return this.raw(x,z);const i=u|0,j=v|0;u-=i;v-=j;const H=this.H,k=j*N+i;return(H[k]*(1-u)+H[k+1]*u)*(1-v)+(H[k+N]*(1-u)+H[k+N+1]*u)*v}
 normal(x,z,o=new T.Vector3()){const e=3;return o.set(this.height(x-e,z)-this.height(x+e,z),2*e,this.height(x,z-e)-this.height(x,z+e)).normalize()}
 cover(x,z){const i=((x+HALF)/CC)|0,j=((z+HALF)/CC)|0;return i<0||j<0||i>=CN||j>=CN?0:this.cov[j*CN+i]}
 genCover(){const g=this.g,cov=this.cov=new Uint8Array(CN*CN),tone=this.tone=new Float32Array(CN*CN),cs=Math.cos(g.rot),sn=Math.sin(g.rot),s=g.terr.seed;const box=(g.areas||[]).map(([t,p])=>({t,p,b:[Math.min(...p.map(q=>q[0]))-4,Math.min(...p.map(q=>q[1]))-4,Math.max(...p.map(q=>q[0]))+4,Math.max(...p.map(q=>q[1]))+4]}));
  for(let j=0;j<CN;j++)for(let i=0;i<CN;i++){const x=(i+.5)*CC-HALF,z=(j+.5)*CC-HALF,k=j*CN+i;let c,t=.5;
   const inside=inPoly(g.poly,x,z);const rd=(g.road||g.roads)?distRoad(g,x,z):1e9;
   if(g.range)c=Math.abs(x)<9&&z>-215?C.PASTURE:(Math.abs(x)>70||z<-300||z>60?C.MATURE:C.ROUGH);
   else if(inside&&g.areas){c=C.MATURE;for(const a of box)if(x>a.b[0]&&x<a.b[2]&&z>a.b[1]&&z<a.b[3]&&inPoly(a.p,x+5*(noise(x/22,z/22,s)-.5),z+5*(noise(x/22,z/22,s+1)-.5)))c=a.t;t=.5;
    if(c===C.MATURE&&noise(x/30,z/30,s+44)>.86)c=C.ROUGH;if(c===C.THICKET&&noise(x/26,z/26,s+45)>.74)c=C.CLEAR;if(c===C.CLEAR&&noise(x/24,z/24,s+46)>.80)c=C.THICKET;
    if(rd>6&&rd<20)c=C.BROAD;for(const l of g.lines){if(l[1]===6&&c===C.PASTURE)continue;const d=distLine(l[2],x,z);if(d<l[0]+(l[1]===11?2.2:0))c=d<l[0]?l[1]:C.RIDE}
   }else if(inside||g.style!=='farm'){const w=16*(noise(x/70,z/70,s)-.5),u=x*cs-z*sn+w,v=x*sn+z*cs+w,ci=Math.floor(u/g.cs),cj=Math.floor(v/(g.cs*.8)),du=Math.abs(u-Math.round(u/g.cs)*g.cs),dv=Math.abs(v-Math.round(v/(g.cs*.8))*g.cs*.8);
    c=g.comp[Math.floor(h2(ci,cj,s+5)*g.comp.length)];t=h2(ci,cj,s+6);
    if(!inside)c=C.HEATH;
    if(inside&&g.open&&g.open.some(o=>((x-o[0])/o[2])**2+((z-o[1])/o[3])**2<.75+.5*noise(x/40,z/40,s+61)))c=C.CLEAR;
    if(g.style==='hill')c=noise(x/90,z/90,s+3)>.72?C.ROUGH:C.HEATH;
    if(g.style==='moor'&&inside&&c!==C.HEATH){const hh=this.height(x,z);if(hh>g.terr.amp*.36+14*(noise(x/80,z/80,s)-.5))c=C.HEATH}
    const wood=c===C.MATURE||c===C.THICKET||c===C.CLEAR;
    if(inside&&g.style!=='hill'&&c!==C.HEATH&&(du<6.5||dv<5.5))c=C.RIDE;
    if(wood&&c===C.MATURE&&noise(x/34,z/34,s+44)>.80)c=C.ROUGH;
    if(c===C.BROAD&&noise(x/45,z/45,s+45)>.70)c=C.ROUGH;
   }else{const w=10*(noise(x/120,z/120,s+2)-.5),u=x*.94-z*.34+w,v=x*.34+z*.94+w*1.4,fj=Math.floor(v/118),off=h2(fj,3,s)*90,fi=Math.floor((u+off)/150),du=Math.abs(u+off-Math.round((u+off)/150)*150),dv=Math.abs(v-Math.round(v/118)*118);
    t=h2(fi,fj,s+9);c=t>.80&&(this.month>7||this.month<3)?C.PLOUGH:C.PASTURE;if(du<1.7||dv<1.7)c=C.HEDGE;
    if(h2(fi,fj,s+11)>.90)c=C.BROAD}
   if(g.trail&&!g.lines&&distLine(g.trail,x,z)<2.6)c=C.TRACK;
   if(rd<8){const d=rd;if(d<(g.roads?3:4))c=C.ROAD;else if(d<8&&c!==C.TRACK)c=d<6?C.ROUGH:C.HEDGE}
   for(const h of g.houses)if(Math.hypot(h[0]-x,h[1]-z)<26)c=C.PASTURE;
   if(Math.hypot(x-g.start[0],z-g.start[1])<13&&!g.range)c=g.lines?C.ROAD:C.TRACK;
   if(this.lake!==undefined&&this.height(x,z)<this.lake+.25)c=C.WATER;
   cov[k]=c;tone[k]=t}
 }
 genTrees(){const g=this.g,r=rng(g.terr.seed*7+1),L=this.trees=[];const dens=this.q>1?1:this.q>0?.8:.55;this.leaf=this.month>=4&&this.month<=9;
  const put=(x,z,w,h,f,rad,tint,k)=>L.push({x,z,y:this.height(x,z)-.25,w,h,f,rad,tint,k});
  const st=g.size>2500?7:6.4,E0=HALF*1.44,R=g.rot,cs=Math.cos(R),sn=Math.sin(R);
  for(let a=-E0;a<E0;a+=st)for(let b=-E0;b<E0;b+=st){const x=a*cs+b*sn+(r()-.5)*2.2,z=-a*sn+b*cs+(r()-.5)*2.2;const q=r(),q2=r(),q3=r();if(Math.abs(x)>HALF-4||Math.abs(z)>HALF-4)continue;const c=this.cover(x,z);
   if(c===C.MATURE&&g.areas){if(q<dens){let ed=0;for(const[dx,dz]of[[9,0],[-9,0],[0,9],[0,-9]]){const k=this.cover(x+dx,z+dz);if(k!==C.MATURE&&k!==C.THICKET)ed=1}if(ed&&q3<.55)put(x,z,7+q2*2,14+q2*6,(q3*7.2)|0,.17,.74+q2*.22,1);else put(x,z,7.6+q2*1.6,18+q2*5,8+(q3>.5?1:0),.16,.72+q2*.24,5)}}
   else if(c===C.EUC){if(q<dens){put(x,z,6.4+q2*2,19+q2*6,10,.13,.8+q2*.3,5);if(q3<.5)put(x+3*cs,z-3*sn,6+q2*2,17+q3*8,10,.12,.75+q3*.3,5)}}
   else if(c===C.LARCH){if(q<dens*.8)put(x,z,7+q2*2,14+q2*6,this.leaf?((q3*4)|0):11,.17,this.leaf?1.25+q2*.2:.85+q2*.25,this.leaf?6:5)}
   else if(c===C.MATURE){if(q<dens&&!(g.range&&(Math.abs(x)>190||z<-430||z>150)))put(x,z,7.4+q2*2.2,15.5+q2*5,(q3*4)|0,.17,.72+q2*.22,1)}
   else if(c===C.THICKET){if(q<dens){put(x,z,4.4+q2*1.6,5.4+q2*3,(q3*4)|0,.07,.85+q2*.25,2);const X=x+3.2*cs,Z=z-3.2*sn;if(q2<.75&&this.cover(X,Z)===c)put(X,Z,4+q3*1.8,4.4+q3*2.6,(q2*5.3)|0,.07,.85+q3*.25,2)}}
   else if(c===C.BROAD){if(q<.30){const f=this.leaf?6+(q3>.6?1:0):4+(q3>.5?1:0);put(x,z,9+q2*4,13+q2*6,f,.3,.75+q2*.3,3)}}
   else if(c===C.CLEAR){if(q<.018)put(x,z,6,12+q2*5,(q3*4)|0,.16,.8,1)}
   else if(c===C.HEDGE){if(q<.42){const f=this.leaf?7:(q3>.5?5:4);put(x,z,5.5+q2*4,6+q2*7,f,.2,.7+q2*.3,4)}}
   else if(c===C.HEATH){if(q<.004)put(x,z,4,5+q2*3,(q3*4)|0,.09,.9,1)}
   else if(c===C.ROUGH&&g.style!=='hill'&&!g.range){if(q<.03)put(x,z,5+q2*3,6+q2*5,this.leaf?7:5,.14,.9,3)}}
  if(g.seats.length&&g.seats[0][2])for(let i=L.length-1;i>=0;i--){const t=L[i];for(const s of g.seats){const dx=t.x-s[0],dz=t.z-s[1],f=dx*Math.sin(s[3])+dz*Math.cos(s[3]),l=Math.abs(dx*Math.cos(s[3])-dz*Math.sin(s[3]));if(Math.hypot(dx,dz)<3.4||Math.hypot(t.x-g.start[0],t.z-g.start[1])<17||(f>0&&f<75&&l<2+f*.42&&t.k!==4)){L.splice(i,1);break}}}
  if(g.seats.length&&g.seats[0][2])for(const s of g.seats)if(s[2]==='l'){const x=s[0]-Math.sin(s[3])*.55,z=s[1]-Math.cos(s[3])*.55;L.push({x,z,y:this.height(x,z)+3.2,w:11,h:11,f:this.leaf?6:5,rad:.45,tint:.9,k:3})}
  // spatial hash for collisions and bullets
  this.hash=new Map();for(const t of L){const k=((t.x+HALF)>>3)*1000+((t.z+HALF)>>3);(this.hash.get(k)||this.hash.set(k,[]).get(k)).push(t)}
 }
 near(x,z,cb){const i=(x+HALF)>>3,j=(z+HALF)>>3;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=this.hash.get((i+a)*1000+j+b);if(l)for(const t of l)if(cb(t))return t}return null}
 // how much of the view gets through, 0..1
 seeThrough(ax,az,ay,bx,bz,by){const d=Math.hypot(bx-ax,bz-az),n=Math.max(2,Math.ceil(d/4));let t=1;for(let i=1;i<n;i++){const f=i/n,x=ax+(bx-ax)*f,z=az+(bz-az)*f,y=ay+(by-ay)*f,g=this.height(x,z);if(y<g+.1)return 0;const c=this.cover(x,z),dy=y-g,s=d/n;
   if(c===C.MATURE&&dy<18)t*=1-.026*s;else if(c===C.EUC&&dy<18)t*=1-.02*s;else if(c===C.LARCH&&dy<14)t*=1-.018*s;else if(c===C.THICKET&&dy<6)t*=1-.11*s;else if(c===C.BROAD&&dy<14)t*=1-.012*s;else if(c===C.HEDGE&&dy<6)t*=1-.13*s;else if(dy<.7&&(c===C.CLEAR||c===C.HEATH))t*=1-.02*s;if(t<.03)return 0}return t}
 buildGround(){
  const pos=new Float32Array(N*N*3),idx=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*3;pos[k]=i*CELL-HALF;pos[k+1]=this.H[j*N+i];pos[k+2]=j*CELL-HALF;if(i<N-1&&j<N-1){const a=j*N+i;idx.push(a,a+N,a+1,a+1,a+N,a+N+1)}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  if(this.g.lines)this.tracks();
  const W=new Uint8Array(CN*CN*4),D=new Uint8Array(CN*CN*4),lush=this.month>3&&this.month<9;
  const lay={13:[.25,.55,0,.2],14:[.2,.35,0,.45],0:[1,0,0,0],1:[0,.85,0,.15],2:[.1,.5,0,.4],3:[.12,.38,.12,.38],4:[.1,.35,0,.55],5:[.35,.1,0,.55],6:[.65,.1,.05,.2],7:[0,0,1,0],8:[.55,0,0,.45],9:[0,.4,.6,0],10:[.5,.2,0,.3],11:[.15,.05,.75,.05],12:[.05,.55,.4,0]};
  const G=lush?[98,114,66]:[96,104,68];
  const tint={13:[104,90,72],14:[104,86,62],0:G,1:[66,57,47],2:[80,76,56],3:[116,103,82],4:lush?[88,92,54]:[112,86,56],5:lush?[88,86,60]:[92,80,62],6:[98,105,70],7:this.g.lines?[64,61,57]:[96,96,98],8:lush?[100,106,68]:[110,102,74],9:[60,54,44],10:[84,92,54],11:[122,117,108],12:[118,101,78]};
  for(let k=0;k<CN*CN;k++){const c=this.cov[k],w=lay[c],t=tint[c],n=.84+.32*noise((k%CN)/9,((k/CN)|0)/9,5),f=c===0?.86+this.tone[k]*.3:1;for(let a=0;a<4;a++){W[k*4+a]=w[a]*255;D[k*4+a]=a<3?Math.min(255,t[a]*n*f*1.14):255}
   if(c===0){D[k*4]=Math.min(255,D[k*4]*(1+(this.tone[k]-.5)*.35))}}
  const mk=(d)=>{const t=new T.DataTexture(d,CN,CN);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t};
  this.wt=mk(W);this.dt=mk(D);
  const mat=new T.MeshLambertMaterial();const tx=this.tex;
  mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{tG:{value:tx.grass},tL:{value:tx.litter},tR:{value:tx.trail},tF:{value:tx.forest},tW:{value:this.wt},tT:{value:this.dt}});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vG;varying float vUp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=position;vUp=normal.y;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vG;varying float vUp;uniform sampler2D tG,tL,tR,tF,tW,tT;
vec3 two(sampler2D t,vec2 p,float far){vec3 a=texture2D(t,p*.37).rgb,b=texture2D(t,p.yx*.053+.3).rgb;return mix(a,b,.35+.4*far)*1.1;}`).replace('#include <map_fragment>',`
vec2 q=vG.xz;float dd=distance(vG,cameraPosition),far=smoothstep(20.,160.,dd);
vec2 uvw=(q+${HALF}.)/${SIZE}.;vec2 jt=(texture2D(tF,q*.09).rg-.5)*.006;vec4 w=texture2D(tW,uvw+jt);vec3 ti=texture2D(tT,uvw+jt).rgb;
float rock=smoothstep(.80,.66,vUp);w=mix(w,vec4(.1,0.,.9,0.),rock);ti=mix(ti,vec3(.42,.41,.39),rock);
vec3 c=(two(tG,q,far)*w.r+two(tL,q,far)*w.g+two(tR,q,far)*w.b+two(tF,q,far)*w.a)/max(.001,w.r+w.g+w.b+w.a);
float lum=dot(c,vec3(.33));vec3 tl=ti*ti;float ct=mix(1.35,.8,far);diffuseColor.rgb=mix(c/max(lum,.001),vec3(1.),.72)*pow(lum/.105,ct)*tl*.66;`)};
  patchFog(mat);const m=this.ground=new T.Mesh(geo,mat);this.group.add(m);
  // distant hills
  const fn=140,fp=[],fc=[],fi=[],ext=6500,col=new T.Color();for(let j=0;j<=fn;j++)for(let i=0;i<=fn;i++){const u=i/fn*2-1,v=j/fn*2-1,x=Math.sign(u)*Math.pow(Math.abs(u),2.1)*ext,z=Math.sign(v)*Math.pow(Math.abs(v),2.1)*ext;const inside=Math.max(Math.abs(x),Math.abs(z));const y=this.raw(x,z)+(inside<HALF-1?-30:-.6)+smooth(1500,6000,Math.hypot(x,z))*(this.g.style==='farm'?70:260)*fbm(x/1500,z/1500,99,3)+(this.g.far?smooth(-3900,-5600,z)*330*(.45+.75*fbm(x/1100,3,77,3)):0);fp.push(x,y,z);
   const a=noise(x/150,z/150,31),b=noise(x/420,z/420,32);if(b>.62)col.setRGB(.030,.045,.024);else if(this.g.style==='farm')col.setRGB(.10+.08*a,.15+.05*a,.045+.02*a);else col.setRGB(.13+.05*a,.10+.04*a,.05+.02*a);fc.push(col.r,col.g,col.b);if(i<fn&&j<fn){const q=j*(fn+1)+i;fi.push(q,q+fn+1,q+1,q+1,q+fn+1,q+fn+2)}}
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fp,3));fg.setAttribute('color',new T.Float32BufferAttribute(fc,3));fg.setIndex(fi);fg.computeVertexNormals();const fm=new T.Mesh(fg,patchFog(new T.MeshLambertMaterial({vertexColors:true})));fm.frustumCulled=false;this.group.add(fm);
  if(this.lake!==undefined){const w=new T.Mesh(new T.PlaneGeometry(SIZE,SIZE).rotateX(-Math.PI/2),patchFog(new T.MeshStandardMaterial({color:0x1a2226,roughness:.18,metalness:.3,transparent:true,opacity:.92})));w.position.y=this.lake;this.water=w;this.group.add(w)}
 }
 // gravel road with two wheel tracks and a grass strip, draped along each line
 tracks(){const P=[],Uv=[],I=[];let n=0;for(const l of this.g.lines){if(l[1]!==11)continue;const L=l[2];let run=0;for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.ceil(d/3),p=L[i-1]||a,q=L[i+2]||b;for(let k=i?1:0;k<=m;k++){const t=k/m,cr=(x0,x1,x2,x3)=>.5*(2*x1+(x2-x0)*t+(2*x0-5*x1+4*x2-x3)*t*t+(3*x1-x0-3*x2+x3)*t*t*t);const w=Math.min(1,d/60)*.0;const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;const ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d;const wob=.35*Math.sin((run+t*d)*.05);for(let c=0;c<=6;c++){const s=(c/6*2-1)*2.5+wob,X=x-uz*s,Z=z+ux*s;P.push(X,this.height(X,Z)+.09,Z);Uv.push(c/6*2-1,(run+t*d));}if(n>0&&!(i===0&&k===0))for(let c=0;c<6;c++){const o=(n-1)*7+c;I.push(o,o+1,o+7,o+1,o+8,o+7)}n++}run+=d}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setIndex(I);const N1=new Float32Array(P.length),v=new T.Vector3();for(let i=0;i<P.length;i+=3){this.normal(P[i],P[i+2],v);N1.set([v.x,v.y,v.z],i)}g.setAttribute('normal',new T.BufferAttribute(N1,3));
  const m=new T.MeshLambertMaterial({transparent:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,depthWrite:false});const tx=this.tex;m.onBeforeCompile=s=>{s.uniforms.tR={value:tx.trail};s.uniforms.tG={value:tx.grass};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vT;varying vec3 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=uv;vQ=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vT;varying vec3 vQ;uniform sampler2D tR,tG;').replace('#include <map_fragment>',`vec3 st=texture2D(tR,vQ.xz*.42).rgb,gr=texture2D(tG,vQ.xz*.3).rgb;float n=texture2D(tG,vQ.xz*.11).g-.32;float a=abs(vT.x)*2.5+n*.9;float rut=smoothstep(.30,.55,a)*smoothstep(1.55,1.22,a);
diffuseColor.rgb=mix(mix(gr,vec3(dot(gr,vec3(.33))),.4)*vec3(.74,.78,.50),vec3(dot(st,vec3(.33)))*vec3(.80,.76,.72),rut);diffuseColor.a=smoothstep(2.35,1.6,a);`)};patchFog(m);const me=new T.Mesh(g,m);me.frustumCulled=false;me.renderOrder=1;this.group.add(me)}
 buildTrees(){const L=this.trees,n=L.length,geo=new T.InstancedBufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));geo.setIndex([0,1,2,0,2,3]);
  const p=new Float32Array(n*4),s=new Float32Array(n*4);L.forEach((t,i)=>{p.set([t.x,t.y,t.z,t.f],i*4);s.set([t.w,t.h,t.tint,t.k],i*4)});
  geo.setAttribute('iP',new T.InstancedBufferAttribute(p,4));geo.setAttribute('iS',new T.InstancedBufferAttribute(s,4));geo.instanceCount=n;
  const autumn=this.month===9||this.month===8;
  const m=new T.ShaderMaterial({uniforms:{...U,tex:{value:this.tex.trees},uAut:{value:autumn?(this.month===9?.85:.35):0}},vertexShader:`attribute vec4 iP,iS;varying vec2 vUv;varying vec3 vWP;varying vec3 vN;varying float vT,vB,vK;uniform float uTime;uniform vec3 uWind,uCam;
void main(){vec3 to=uCam-iP.xyz;to.y=0.;float dl=length(to);to/=max(dl,.01);vec3 rt=vec3(to.z,0.,-to.x);vec2 p=position.xy;float flip=fract(iP.x*7.3)>.5?-1.:1.;
vec3 w=iP.xyz+rt*p.x*iS.x+vec3(0.,p.y*iS.y*1.05,0.);float fd=smoothstep(350.,1300.,dl);if(fract(iP.x*3.7+iP.z*5.3)<fd*.72){gl_Position=vec4(2.,2.,2.,1.);return;}w.xz+=rt.xz*p.x*iS.x*fd*.9;float sw=p.y*p.y*uWind.z*.022*(sin(uTime*1.3+iP.x*.4+iP.z*.3)+.5*sin(uTime*2.9+iP.x));w.xz+=uWind.xy*sw*iS.y*.08;
float f=iP.w;vec2 cell=vec2(mod(f,4.),floor(f/4.));float ux=p.x*flip+.5;vUv=vec2((cell.x+.004+ux*.992)/4.,1.-(cell.y+1.-p.y*.998)/3.);
vN=normalize(rt*p.x*1.8+to*.7+vec3(0.,.5,0.));vWP=w;vT=iS.z;vB=p.y;vK=iS.w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`uniform sampler2D tex;varying vec2 vUv;varying vec3 vWP;varying vec3 vN;varying float vT,vB,vK;uniform vec3 uSun,uSunCol,uAmb;uniform float uAut;${FOG}
void main(){vec4 c=texture2D(tex,vUv);float a=(c.a-.38)/max(fwidth(c.a),.0001)+.5;if(a<.5)discard;
vec3 al=c.rgb*vT;if(vK>5.5)al*=vec3(1.25,1.2,.7);if(vK>2.5&&vK<4.5)al=mix(al,vec3(dot(al,vec3(.5)))*vec3(1.5,.85,.28),uAut);float ao=vK<1.5?mix(.45,1.05,smoothstep(0.,.65,vB)):vK>4.5&&vK<5.5?mix(.8,1.02,vB):mix(.6,1.,vB);
vec3 l=uAmb*(.75+.25*vN.y)+uSunCol*max(0.,dot(vN,uSun)*.7+.3)*.8;vec3 o=al*l*ao*1.15;gl_FragColor=vec4(applyFog(o,vWP,cameraPosition),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
if(uTh.x>.5)gl_FragColor.rgb=thermal(.08+.36*sqrt(dot(c.rgb,vec3(.33)))*mix(.8,1.,vB),vWP,cameraPosition);
}`,side:T.DoubleSide});
  const mesh=new T.Mesh(geo,m);mesh.frustumCulled=false;this.treeMesh=mesh;this.group.add(mesh)}
 buildVeg(){
  const win=this.month>9||this.month<3,br=(this.month>=9||this.month<4)?7:6,ha=8;
  // [frame,width,height] choices per cover type, near and far layers
  const near={0:[[3,1.1,.26],[3,1.2,.22],[3,1,.2],[13,.9,.24]],1:[[5,.7,.34],[-1],[-1],[-1],[-1],[-1],[-1],[0,.8,.3]],2:[[0,1,.45],[1,1,.4],[-1],[5,.8,.4],[br,1.3,.6],[-1]],3:[[2,1.2,.6],[0,1.1,.5],[br,1.5,.75],[11,1.1,.55],[-1],[1,1.2,.55],[12,1.5,.6]],4:[[4,.9,.45],[5,.8,.4],[-1],[0,.9,.35],[-1],[br,1.3,.65]],5:[[ha,1.4,.5],[11,1.1,.6],[ha,1.2,.45],[13,1,.45],[11,1.2,.55],[0,1,.45]],6:[[3,1.1,.32],[0,1,.42],[13,1.1,.4],[10,.9,.6],[3,1,.3]],7:[[-1]],8:[[2,1.2,.62],[1,1.2,.55],[13,1.2,.55],[10,1.1,.75],[11,1.2,.6]],9:[[-1]],10:[[0,1.2,.5],[15,1.8,1],[2,1.2,.6],[12,1.5,.7]],11:[[-1],[-1],[-1],[-1],[3,.7,.2]],12:[[-1],[11,.5,.16],[-1],[11,.4,.14]]};
  const far={0:[[-1],[-1],[-1],[-1],[-1],[-1],[-1],[10,1.4,.6]],1:[[-1],[-1],[-1],[-1],[-1],[br,1.8,.8]],2:[[br,2.2,1.1],[-1],[-1],[2,1.8,.8],[-1],[9,2.4,1.2],[-1]],3:[[br,2.4,1.1],[11,1.9,.8],[14,3.6,1.9],[2,2,.85],[-1],[12,3.2,1.2],[2,2,.8],[9,2.4,1.1]],4:[[br,2.2,1.05],[-1],[-1],[15,2.6,1.3]],5:[[ha,2.6,.75],[11,2,.8],[ha,2.4,.7],[br,2.2,.95],[ha,2.4,.7],[10,1.6,.8],[11,2.1,.75],[9,2.6,1.2]],6:[[-1],[-1],[10,1.4,.8],[-1],[-1]],7:[[-1]],8:[[10,1.7,.95],[11,2,.85],[2,2,.9],[9,3,1.5],[13,2,.75]],9:[[-1]],10:[[9,3.6,2.1],[15,4,2.6],[15,3.6,2.2],[12,3,1.6],[15,4,2.9]],11:[[-1]],12:[[-1]]};
  near[13]=[[-1],[5,.7,.35],[0,.9,.4],[12,1.3,.5],[-1]];far[13]=[[15,3.6,2.4],[12,2.8,1.1],[br,2.2,1],[-1]];near[14]=[[br,1.3,.6],[0,1,.45],[5,.8,.4],[13,1,.4]];far[14]=[[br,2.2,1],[-1],[12,2.6,.9],[-1]];
  if(this.g.range){far[0]=[[-1]];far[8]=[[-1]];near[8]=[[3,1,.25],[13,1,.3]]}
  this.htex=new T.DataTexture(this.H,N,N,T.RedFormat,T.FloatType);this.htex.needsUpdate=true;
  const cd=new Float32Array(CN*CN);for(let i=0;i<cd.length;i++)cd[i]=this.cov[i];this.ctex=new T.DataTexture(cd,CN,CN,T.RedFormat,T.FloatType);this.ctex.needsUpdate=true;
  const tab=t=>{const d=new Float32Array(8*15*4);for(let c=0;c<15;c++)for(let i=0;i<8;i++){const l=t[c],e=l[i%l.length];d.set([e[0],e[1]||0,e[2]||0,0],(c*8+i)*4)}const x=new T.DataTexture(d,8,15,T.RGBAFormat,T.FloatType);x.needsUpdate=true;return x};
  this.vegs=[];
  const layer=(n,R,t,seed,near)=>{const geo=new T.InstancedBufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));geo.setIndex([0,1,2,0,2,3]);const r=rng(seed),a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=r();geo.setAttribute('iR',new T.InstancedBufferAttribute(a,4));geo.instanceCount=n;
   const m=new T.ShaderMaterial({uniforms:{...U,tex:{value:this.tex.veg},tH:{value:this.htex},tC:{value:this.ctex},tT:{value:tab(t)},uC:{value:new T.Vector2()},uR:{value:R},uNear:{value:near?.6:3}},vertexShader:`attribute vec4 iR;varying vec2 vUv;varying vec3 vWP;varying float vB,vT;uniform highp sampler2D tH,tC,tT;uniform vec2 uC;uniform float uR,uTime,uNear;uniform vec3 uWind,uCam;
float hh(ivec2 p){return texelFetch(tH,clamp(p,ivec2(0),ivec2(${N-1})),0).r;}
void main(){vec2 b=iR.xy*2.*uR;vec2 xz=uC-uR+mod(b-uC+uR,2.*uR);float d=distance(xz,uC);
ivec2 cp=ivec2(floor((xz+${HALF}.)/${CC}));float cv=texelFetch(tC,clamp(cp,ivec2(0),ivec2(${CN-1})),0).r;vec4 e=texelFetch(tT,ivec2(int(iR.z*7.99),int(cv+.5)),0);
float k=smoothstep(uR,uR*.72,d)*(.75+.5*iR.w);float dc=distance(xz,uCam.xz);k*=smoothstep(uNear*.4,uNear,dc);
if(e.x<-.5||k<.02||abs(xz.x)>${HALF-4}.||abs(xz.y)>${HALF-4}.){gl_Position=vec4(2.,2.,2.,1.);return;}
vec2 g=(xz+${HALF}.)/${CELL};ivec2 gi=ivec2(floor(g));vec2 f=fract(g);float h=mix(mix(hh(gi),hh(gi+ivec2(1,0)),f.x),mix(hh(gi+ivec2(0,1)),hh(gi+ivec2(1,1)),f.x),f.y);
vec3 to=vec3(uCam.x-xz.x,0.,uCam.z-xz.y);to/=max(.01,length(to));vec3 rt=vec3(to.z,0.,-to.x);vec2 p=position.xy;
vec3 w=vec3(xz.x,h-.05,xz.y)+rt*p.x*e.y*k*1.15+vec3(0.,p.y*e.z*k*1.15,0.);
w.xz+=uWind.xy*p.y*p.y*e.z*uWind.z*.035*(sin(uTime*2.1+xz.x*.8+xz.y*.5)+.6);
vec2 c=vec2(mod(e.x,4.),floor(e.x/4.));float ux=(fract(iR.w*13.)>.5?-p.x:p.x)+.5;vUv=vec2((c.x+.01+ux*.98)/4.,1.-(c.y+1.-p.y*.98)/4.);
vWP=w;vB=p.y;vT=.8+.4*fract(iR.w*7.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`uniform sampler2D tex;varying vec2 vUv;varying vec3 vWP;varying float vB,vT;uniform vec3 uSun,uSunCol,uAmb;${FOG}
void main(){vec4 c=texture2D(tex,vUv);float a=(c.a-.4)/max(fwidth(c.a),.0001)+.5;if(a<.5)discard;float lu=dot(c.rgb,vec3(.3,.55,.15));c.rgb=mix(c.rgb,vec3(1.08,1.,.74)*lu*1.15,.42);vec3 o=c.rgb*1.12*vT*(uAmb+uSunCol*max(0.,uSun.y*.6+.25))*mix(.78,1.12,vB);
gl_FragColor=vec4(applyFog(o,vWP,cameraPosition),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
if(uTh.x>.5)gl_FragColor.rgb=thermal(.10+.34*sqrt(dot(c.rgb,vec3(.33))),vWP,cameraPosition);
}`,side:T.DoubleSide});const me=new T.Mesh(geo,m);me.frustumCulled=false;this.group.add(me);this.vegs.push(m);return m};
  const q=[.5,.75,1][this.q];this.nearVeg=layer(Math.round(9500*q),34,near,3,true);this.farVeg=layer(Math.round(15000*q),190,far,4,false)}
 buildSky(){const geo=new T.SphereGeometry(5200,48,24);this.skyU={sky:{value:this.tex.sky},uHor:{value:new T.Color()},uTint:{value:new T.Color()},uGlow:{value:new T.Color()},uSun:U.uSun,uTh:U.uTh,uMist:{value:0}};
  const m=new T.ShaderMaterial({uniforms:this.skyU,vertexShader:`varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,fragmentShader:`varying vec3 vD;uniform sampler2D sky;uniform vec3 uHor,uTint,uGlow,uSun;uniform float uMist;uniform vec4 uTh;vec3 thPal(float h){h=clamp(h,0.,1.);if(uTh.y<.5)return vec3(pow(h,.9));if(uTh.y<1.5)return vec3(1.-pow(h,.8)*.96);vec3 g=vec3(pow(min(h,.62),.95)*.9);return mix(g,mix(vec3(1.,.28,.05),vec3(1.,.86,.25),smoothstep(.7,.95,h)),smoothstep(.55,.68,h));}

void main(){vec3 d=normalize(vD);float e=asin(clamp(d.y,-1.,1.))/1.5708;vec2 uv=vec2(atan(d.z,d.x)/6.28318+.5,clamp((e*256.+6.)/262.,.004,.996));vec3 c=texture2D(sky,uv).rgb*uTint;
float g=max(0.,dot(normalize(vec3(d.x,d.y*1.6,d.z)),normalize(vec3(uSun.x,max(uSun.y,-.02)*1.6,uSun.z))));c+=uGlow*(pow(g,6.)*.35+pow(g,60.)*.6)*smoothstep(-.02,.06,d.y+.02);
c=mix(uHor,c,smoothstep(0.,.16+uMist*.25,e));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
if(uTh.x>.5)gl_FragColor.rgb=thPal(.03+.05*dot(texture2D(sky,uv).rgb,vec3(.33))+.08*smoothstep(.12,0.,e));
}`,side:T.BackSide,depthWrite:false,depthTest:false});const s=new T.Mesh(geo,m);s.renderOrder=-10;s.frustumCulled=false;this.group.add(s);
  this.hemi=new T.HemisphereLight(0xffffff,0x554a38,1);this.sun=new T.DirectionalLight(0xffffff,1);this.group.add(this.hemi,this.sun,this.sun.target)}
 // alt, az in radians. weather: {cloud 0..1, mist 0..1, fog}
 light(alt,az,w){const a=alt*180/Math.PI,K=[[-14,.035,.035,.045,.07,0],[-8,.10,.11,.135,.20,.03],[-5,.20,.22,.25,.33,.16],[-1,.34,.44,.40,.42,.75],[3,.62,.62,.58,.55,1],[9,.85,.70,.72,.74,.6],[20,1.05,.72,.78,.84,.35]];
  let i=0;while(i<K.length-2&&a>K[i+1][0])i++;const A=K[i],B=K[i+1],t=Math.min(1,Math.max(0,(a-A[0])/(B[0]-A[0]))),v=j=>A[j]+(B[j]-A[j])*t;
  const cl=w.cloud,L=v(1),grey=(v(2)+v(3)+v(4))/3,mix=(x,y,k)=>x+(y-x)*k,hr=mix(v(2),grey*.92,cl*.75),hg=mix(v(3),grey*.96,cl*.75),hb=mix(v(4),grey,cl*.75);
  U.uSun.value.set(Math.sin(az)*Math.cos(alt),Math.sin(alt),-Math.cos(az)*Math.cos(alt));
  U.uFogCol.value.setRGB(hr*.95,hg*.95,hb*.95);const warm=Math.max(0,1-Math.abs(a-1)/9),sunk=Math.max(0,Math.min(1,(a+1)/4))*(1-cl*.86);
  U.uSunCol.value.setRGB(2.3*sunk,(2.3-1.0*warm)*sunk,(2.2-1.55*warm)*sunk);U.uAmb.value.setRGB(L*1.06,L*1.08,L*1.16).multiplyScalar(1.05-.15*cl);
  this.skyU.uHor.value.setRGB(hr,hg,hb);this.skyU.uTint.value.setRGB(L*1.05*mix(1,1.05,warm),L*1.05,L*1.1);this.skyU.uGlow.value.setRGB(1.5,.72,.32).multiplyScalar(v(5)*(1-cl*.8));this.skyU.uMist.value=w.mist;
  U.uFog.value.set(w.fog,w.mist*.85,this.minH+5,11);
  this.hemi.color.copy(U.uAmb.value);this.hemi.groundColor.setRGB(L*.42,L*.38,L*.28);this.hemi.intensity=3.0;this.sun.color.copy(U.uSunCol.value);this.sun.intensity=2.6;this.sun.position.copy(U.uSun.value).multiplyScalar(100);if(this.sun.position.y<4)this.sun.position.y=4;this.lum=L;return L}
 buildProps(){const g=this.g,add=o=>(this.group.add(o),o),P=(c,o={})=>patchFog(new T.MeshLambertMaterial({color:c,...o}));
  // boundary fence
  if(!g.range){const pts=[],wires=[];const p=g.poly;let prev=null;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(d/5));for(let k=0;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;const c=this.cover(x,z),ok=Math.abs(x)<HALF-3&&Math.abs(z)<HALF-3&&c!==C.ROAD&&c!==C.TRACK&&c!==C.WATER;const q=ok?[x,this.height(x,z),z]:null;if(q){pts.push(q);if(prev)for(const h of[.45,.8,1.1])wires.push(prev[0],prev[1]+h,prev[2],q[0],q[1]+h,q[2])}prev=q}}
   const im=new T.InstancedMesh(new T.BoxGeometry(.1,1.35,.1),P(0x5a4d3e),pts.length),M=new T.Matrix4();pts.forEach((q,i)=>{M.makeTranslation(q[0],q[1]+.6,q[2]);im.setMatrixAt(i,M)});im.frustumCulled=false;add(im);
   const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(wires,3));add(new T.LineSegments(wg,new T.LineBasicMaterial({color:0x4a4a48,transparent:true,opacity:.45})))}
  for(const[x,z,ry]of g.houses){const h=new T.Group();const w=new T.Mesh(new T.BoxGeometry(11,3.2,6),P(0xcfcabc));w.position.y=1.4;const rs=new T.Shape([new T.Vector2(-3.4,0),new T.Vector2(3.4,0),new T.Vector2(0,2.7)]);const roof=new T.Mesh(new T.ExtrudeGeometry(rs,{depth:11.4,bevelEnabled:false}),P(0x3a3d42));roof.rotation.y=Math.PI/2;roof.position.set(-5.7,3,0);h.add(w,roof);
   for(const cx of[-4.6,4.6]){const c=new T.Mesh(new T.BoxGeometry(.9,1.6,.7),P(0xb9b3a5));c.position.set(cx,5.8,0);h.add(c)}for(const wx of[-3.4,0,3.4]){const q=new T.Mesh(new T.BoxGeometry(wx?1.1:.95,wx?1.1:2,.1),wx===3.4?new T.MeshBasicMaterial({color:0xffcf86}):P(wx?0x20262b:0x7a2f24));q.position.set(wx,wx?1.7:1,3.02);h.add(q)}
   h.position.set(x,this.height(x,z),z);h.rotation.y=ry;add(h)}
  if(g.barrier){const q=g.lines[0][2],dx=q[1][0]-q[0][0],dz=q[1][1]-q[0][1],l=Math.hypot(dx,dz),x=q[0][0]+dx/l*52,z=q[0][1]+dz/l*52,b=new T.Group();for(let i=0;i<8;i++){const m=new T.Mesh(new T.BoxGeometry(.62,.11,.11),P(i%2?0xe9e4d2:0xd8b51f));m.position.set(-2.17+i*.62,.98,0);b.add(m)}for(const s of[-2.6,2.6]){const m=new T.Mesh(new T.BoxGeometry(.18,1.3,.18),P(0x55504a));m.position.set(s,.6,0);b.add(m)}b.position.set(x,this.height(x,z),z);b.rotation.y=Math.atan2(dx,dz);add(b)}
  this.seats=[];const wood=P(0x77654c);for(const st of g.seats){const[x,z,kind,ry]=st;if(!kind){const s=new T.Group();const b=(a,b2,c,px,py,pz,rx=0)=>{const m=new T.Mesh(new T.BoxGeometry(a,b2,c),wood);m.position.set(px,py,pz);m.rotation.x=rx;s.add(m)};for(const i of[-.75,.75])for(const k of[-.75,.75])b(.12,3.6,.12,i,1.6,k);b(1.8,.08,1.8,0,3.2,0);b(1.8,.07,.07,0,4.1,-.85);b(1.8,.07,.07,0,4.1,.85);b(.07,.07,1.8,-.85,4.1,0);for(const i of[-.85,.85])for(const k of[-.85,.85])b(.08,1,.08,i,3.7,k);for(let k=0;k<9;k++)b(.6,.05,.05,1.05,.3+k*.36,0);b(.06,3.6,.06,1.05,1.6,-.3);b(.06,3.6,.06,1.05,1.6,.3);const y=this.height(x,z);s.position.set(x,y,z);add(s);this.seats.push({x,z,y,top:y+3.24});
   // clear a small view around the seat
  continue}
   const s=new T.Group(),y=this.height(x,z),grn=P(0x8a9160),pal=P(0xb59a72),post=P(0x8f7a58);const bx=(m,a,b,c,px,py,pz,rx=0,ry2=0,rz=0)=>{const q=new T.Mesh(new T.BoxGeometry(a,b,c),m);q.position.set(px,py,pz);q.rotation.set(rx,ry2,rz);s.add(q);return q};s.position.set(x,y,z);s.rotation.y=ry;
   if(kind==='l'){ // lean-to ladder seat strapped to a beech. local +z is the way you look
    const tl=Math.atan2(1.25,4.2);for(const i of[-.27,.27])bx(grn,.045,4.7,.11,i,2.2,.62,-tl);for(let k=0;k<7;k++){const t=.35+k*.42;bx(grn,.58,.09,.045,0,t,1.25-t*Math.tan(tl)+.05)}bx(grn,.62,.05,.36,0,3.12,.42);for(const i of[-.33,.33]){bx(grn,.05,1.2,.09,i,3.18,.80,.42);bx(grn,.05,.09,.95,i,3.70,.62)}bx(grn,.75,.09,.06,0,3.70,1.08);
    const bk=this.tex.beech;const tm=P(0xb4b4aa,{map:bk});const tr=new T.Mesh(new T.CylinderGeometry(.34,.52,9.5,14,6),tm);{const p=tr.geometry.attributes.position;for(let i=0;i<p.count;i++){const h=p.getY(i)+4.75,a=Math.atan2(p.getZ(i),p.getX(i)),f=1+.35*Math.exp(-h*1.6)*(1+.4*Math.sin(a*5))+.05*Math.sin(a*3+h);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}tr.geometry.computeVertexNormals()}tr.position.set(0,4.55,-.55);s.add(tr);
    for(const[py,a,l]of[[4.9,.7,2.6],[5.3,-2.2,3],[5.9,2.6,3.2],[6.6,-.5,3]]){const b=new T.Mesh(new T.CylinderGeometry(.04,.10,l,7).translate(0,l/2,0),tm);b.position.set(0,py,-.55);b.rotation.set(0,a,-1.2,'YXZ');s.add(b)}
    this.seats.push({x,z,y,top:y+3.1,ex:x+Math.sin(ry)*.42,ez:z+Math.cos(ry)*.42,yaw:ry,eye:.98,name:'ladder seat'})}
   else{ // pallet hide: two pallets in a V, posts and a bench
    for(const d of[-1,1]){const h=new T.Group();for(let k=0;k<7;k++)for(const o of[0,.12]){const q=new T.Mesh(new T.BoxGeometry(1.5,.10,.022),pal);q.position.set(0,.1+k*.165,o);h.add(q)}for(const i of[-.68,0,.68]){const q=new T.Mesh(new T.BoxGeometry(.05,1.15,.1),pal);q.position.set(i,.6,.06);h.add(q)}const top=new T.Mesh(new T.BoxGeometry(1.5,.04,.2),pal);top.position.set(0,1.22,.05);h.add(top);h.position.set(d*.68,0,1.0);h.rotation.y=d*.42;s.add(h)}
    for(const[i,k]of[[-1.4,.75],[0,1.32],[1.4,.75]]){const q=new T.Mesh(new T.CylinderGeometry(.05,.055,1.6,9),post);q.position.set(i,.75,k);s.add(q)}bx(grn,1.9,.05,.28,0,.47,-.05);for(const i of[-.8,.8])bx(grn,.12,.47,.12,i,.22,-.05);
    this.seats.push({x,z,y,top:y,ex:x,ez:z,yaw:ry,eye:1.36,name:'pallet hide',hide:1})}
   add(s)}
  if(!g.range){const sg=new T.Group(),cv=document.createElement('canvas');cv.width=256;cv.height=160;const c=cv.getContext('2d');c.fillStyle='#e9c93a';c.fillRect(0,0,256,160);c.fillStyle='#1b1b16';c.textAlign='center';c.font='bold 38px sans-serif';c.fillText('WARNING',128,52);c.font='bold 25px sans-serif';c.fillText('Deer stalking',128,92);c.fillText('in progress',128,122);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;const s=new T.Mesh(new T.PlaneGeometry(.8,.5),P(0xffffff,{map:t,side:T.DoubleSide}));s.position.y=1.2;const po=new T.Mesh(new T.BoxGeometry(.07,1.4,.07),P(0x5a4d3e));po.position.set(0,.6,-.05);sg.add(s,po);const x=g.start[0]+4,z=g.start[1]-3;sg.position.set(x,this.height(x,z),z);this.sign=add(sg)}
 }
 update(cam,look,zoom){U.uCam.value.copy(cam);this.nearVeg.uniforms.uC.value.set(cam.x,cam.z);const d=zoom>1.5?130:60;this.farVeg.uniforms.uC.value.set(cam.x+look.x*d,cam.z+look.z*d);if(this.sun){this.sun.target.position.set(0,0,0)}}
 dispose(){this.group.traverse(o=>{o.geometry&&o.geometry.dispose();o.material&&o.material.dispose&&o.material.dispose()});for(const t of[this.wt,this.dt,this.htex,this.ctex])t.dispose()}
}
// sun position. hour is local solar-ish clock time already corrected
export function sunAt(lat,doy,hour,lon,dst){const D=Math.PI/180,dec=-23.44*D*Math.cos(2*Math.PI*(doy+10)/365),B=2*Math.PI*(doy-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);const st=hour-dst+lon/15+eot/60,H=(st-12)*15*D,la=lat*D;const alt=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(H));let az=Math.acos(Math.max(-1,Math.min(1,(Math.sin(dec)-Math.sin(alt)*Math.sin(la))/(Math.cos(alt)*Math.cos(la)))));if(H>0)az=2*Math.PI-az;return{alt,az}}
export function sunTimes(lat,doy,lon,dst){let r=0,s=0;for(let m=0;m<1440;m++){const a=sunAt(lat,doy,m/60,lon,dst).alt,b=sunAt(lat,doy,(m+1)/60,lon,dst).alt;const h=-.0145;if(a<h&&b>=h)r=m;if(a>=h&&b<h)s=m}return{rise:r/60,set:s/60}}
