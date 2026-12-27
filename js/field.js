// Gralloching a deer, shown as a plain diagram. The deer lies on its right side with its legs towards you.
import {silPath} from './game.js';
const L=(a,b,n=14)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
const ring=(z,y,r)=>Array.from({length:33},(_,i)=>[z+Math.sin(i/32*6.283)*r,y+Math.cos(i/32*6.283)*r]);
const belly=Array.from({length:31},(_,i)=>{const t=i/30,z=-.60+t*1.36;return[z,1.90-.07*Math.sin(t*Math.PI)]});
export const STEPS=[
 {n:'Is it dead?',cam:[2.0,3.6,330],tap:[[2.06,3.90]],t:'Rifle unloaded and laid safe. Come in from behind and touch the eye with a stick.',ok:'No blink. It is dead. Gloves on.'},
 {n:'Bleed it',cam:[1.4,2.35,400],line:L([1.44,2.12],[1.10,2.34]),t:'Knife in just above the breastbone, pointed at the heart. Slide along the line.',ok:'Bled where it lies, so the meat cools and keeps.'},
 {n:'Tie the foodpipe',cam:[1.7,2.75,400],tap:[[1.70,2.86],[1.56,2.58]],t:'Free the foodpipe from the windpipe, then tie it. Tap each mark.',ok:'Tied, so nothing leaks when it comes back through the chest.'},
 {n:'Open the belly',cam:[.08,1.98,385],line:belly,gut:1,t:'Groin to breastbone. Blade facing out, a finger over the point. Follow the line and do not stray up into the gut.',ok:'Opened from the inside out, so little hair is cut.'},
 {n:'Free the back passage',cam:[-1.15,2.45,430],line:ring(-1.22,2.42,.16),t:'Cut a ring round it, then tie it off. Follow the circle.',ok:'Tied off. Nothing dirty gets pulled through.'},
 {n:'Take out the gut',cam:[0,1.62,250],move:[[.08,2.05],[.08,.92]],t:'Ease it out through the opening and into the bag. Drag it down.',ok:'Out in one piece.'},
 {n:'Inspect',cam:[.72,2.36,162],tap:[[1.86,3.50],[.80,2.42],[.08,.92]],look:1,t:'Look at the glands and organs. Tap each mark.',ok:'Looked over.'},
 {n:'Head and feet off',cam:[.25,2.1,140],tap:[[1.72,3.50],[1.09,.98],[-1.42,1.28]],off:1,t:'Head off at the top of the neck, feet off at the knee and hock. Tap each mark.',ok:'Off at the joints, no sawing. The head goes in the bag too.'}];
const SITE=['Throat glands','Lungs and liver','Gut glands'];
const FINE=['small, pale and even.','smooth and clean, no lumps.','small and even along the gut.'],BAD=['swollen to a golf ball, yellow and gritty inside.','pale hard lumps through the lung.','a string of swollen, gritty glands.'];
export function dress(cv,o,ui,done){const c=cv.getContext('2d'),W=cv.width,H=cv.height;let i=0,k=0,prog=0,cam=[.3,2.1,150],nick=0,out=false,hold=null,off=[0,0],lock=false,run=true,t0=0;const seen=[],cuts=[];const bad=o.bad?Math.random()*3|0:-1;
 const S=()=>STEPS[i],px=([z,y])=>[W/2-(z-cam[0])*cam[2],H/2-(y-cam[1])*cam[2]],un=(x,y)=>[cam[0]-(x-W/2)/cam[2],cam[1]-(y-H/2)/cam[2]];
 const say=(t,cls)=>ui(i,S().n,t,cls,nick);
 const next=()=>{lock=true;const s=S();if(s.line)cuts.push(s.line);if(s.move)out=true;say(s.ok+(s.gut&&o.gut?' The bullet has burst the gut. Clear and trim what is fouled.':''),'ok');setTimeout(()=>{if(!run)return;lock=false;if(i===STEPS.length-1){run=false;done({nick,seen});return}i++;k=0;prog=0;off=[0,0];say(S().t)},1500)};
 const pos=e=>{const r=cv.getBoundingClientRect();return un((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height)};
 const at=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])*cam[2];
 const reach=()=>30*W/cv.getBoundingClientRect().width; // about a fingertip
 cv.style.touchAction='none';
 cv.onpointerdown=e=>{e.preventDefault();if(lock)return;const p=pos(e),s=S();try{cv.setPointerCapture(e.pointerId)}catch(_){}
  if(s.tap){const j=s.look?s.tap.findIndex((q,j)=>!seen[j]&&at(p,q)<reach()):at(p,s.tap[k])<reach()?k:-1;if(j<0)return;if(s.look){seen[j]=1;say(`${SITE[j]}: ${j===bad?BAD[j]:FINE[j]}`,j===bad?'warn':'ok')}k++;if(k>=s.tap.length){if(s.look){lock=true;setTimeout(()=>{if(!run)return;lock=false;i++;k=0;say(S().t)},1700)}else next()}return}
  if(s.move){if(at(p,s.move[0])<reach()*2)hold=[p[0]-off[0],p[1]-off[1]];return}hold=p;trace(p)};
 const trace=p=>{const s=S(),n=s.line.length;for(let j=Math.floor(prog)+1;j<n&&j<=prog+4;j++)if(at(p,s.line[j])<reach())prog=j;if(s.gut&&prog>0){const q=s.line[Math.floor(prog)];if((p[1]-q[1])*cam[2]>reach()*1.7){if(!off[2]){off[2]=1;nick++;hold=null;say('You nicked the gut. Wipe it clean and go again from where you stopped.','warn')}}}if(prog>=n-1){hold=null;next()}};
 cv.onpointermove=e=>{if(!hold||lock)return;const p=pos(e),s=S();if(s.line)trace(p);else if(s.move){off=[p[0]-hold[0],Math.min(0,p[1]-hold[1])];const q=[s.move[0][0]+off[0],s.move[0][1]+off[1]];if(at(q,s.move[1])<reach()*1.6){off=[s.move[1][0]-s.move[0][0],s.move[1][1]-s.move[0][1]];hold=null;next()}}};
 cv.onpointerup=cv.onpointercancel=()=>{hold=null;off[2]=0;if(S()&&S().move&&!lock)off=[0,0]};
 const blob=(z,y,s=1)=>{c.save();c.translate(...px([z,y]));const u=cam[2]*s;c.fillStyle='#8f9a72';c.strokeStyle='#5d6b3c';c.lineWidth=u*.02;c.beginPath();c.ellipse(-u*.1,0,u*.36,u*.23,-.1,0,7);c.fill();c.stroke();c.fillStyle='#a5ad8a';for(const[a,b,r]of[[.24,.05,.13],[.3,-.1,.1],[.14,.16,.11]]){c.beginPath();c.arc(u*a,u*b,u*r,0,7);c.fill();c.stroke()}c.restore()};
 const path=(l,n)=>{c.beginPath();for(let j=0;j<=n&&j<l.length;j++)c[j?'lineTo':'moveTo'](...px(l[j]))};
 const draw=t=>{if(!run||!cv.isConnected){run=false;return}requestAnimationFrame(draw);const s=S(),dt=Math.min(.05,(t-t0)/1000||0);t0=t;for(let j=0;j<3;j++)cam[j]+=(s.cam[j]-cam[j])*Math.min(1,dt*5);const u=cam[2];
  c.fillStyle='#5f7049';c.fillRect(0,0,W,H);c.strokeStyle='#75875a';c.lineWidth=2;for(let j=0;j<90;j++){const[a,b]=px([(j*.618%1)*7-2.6,(j*.377%1)*6-.6]);c.beginPath();c.moveTo(a,b);c.lineTo(a+u*.02,b-u*.07);c.stroke()}
  const b0=px([.08,.92]);if(s.move||s.look||s.off){c.fillStyle='#c9ced0';c.strokeStyle='#8d9598';c.lineWidth=3;c.beginPath();c.roundRect(b0[0]-u*.62,b0[1]-u*.36,u*1.24,u*.72,u*.1);c.fill();c.stroke()}
  const G=px([0,0]);c.save();const gone=s.off?k:0;if(gone){c.beginPath();c.rect(0,0,W,H);const P=[[[2.04,3.38],[1.30,3.60],[.2,3.6],[.2,6],[3.6,6],[3.6,3.38]],[[1.7,.98],[.7,.98],[.7,-.3],[1.7,-.3]],[[-1,1.28],[-2,1.28],[-2,-.3],[-1,-.3]]];for(const q of P.slice(0,gone)){q.forEach((v,j)=>c[j?'lineTo':'moveTo'](...px(v)));c.closePath()}c.clip('evenodd')}c.translate(...G);c.scale(u,-u);silPath(c,o.male?'sil_stag':'sil_deer');const g=c.createLinearGradient(0,1.6,0,3.2);g.addColorStop(0,'#c9b595');g.addColorStop(.28,'#8e7152');g.addColorStop(1,'#6a513a');c.fillStyle=g;c.fill();c.restore();
  const E=px([2.06,3.90]);c.fillStyle=gone?'#0000':'#1a1410';c.beginPath();c.ellipse(E[0],E[1],u*.05,u*.04,0,0,7);c.fill();
  c.lineCap=c.lineJoin='round';for(const l of cuts){path(l,99);c.strokeStyle='#8a4a3c';c.lineWidth=Math.max(3,u*.02);c.stroke()}
  if(out||s.look||s.off){const l=px([.80,2.42]);if(s.look){c.fillStyle='#d9a39b';c.strokeStyle='#8a4a3c';c.lineWidth=2;c.beginPath();c.ellipse(l[0],l[1],u*.42,u*.34,0,0,7);c.fill();c.stroke()}blob(.08,.92,1)}else if(s.move)blob(s.move[0][0]+off[0],s.move[0][1]+off[1],1);
  if(lock)return;const R=u?reach()*.62:0,pul=1+.12*Math.sin(t/220);const mark=(q,n)=>{const[a,b]=px(q);c.beginPath();c.arc(a,b,R*pul,0,7);c.strokeStyle='#f2c81e';c.lineWidth=5;c.stroke();if(n){c.fillStyle='#f2c81e';c.font=`700 ${W/26}px "Alegreya Sans",sans-serif`;c.textAlign='center';c.fillText(n,a,b-R*1.35)}};
  if(s.tap)s.tap.forEach((q,j)=>{if(s.look?!seen[j]:j===k)mark(q,s.look?SITE[j]:'')});
  if(s.line){path(s.line,99);c.setLineDash([14,12]);c.strokeStyle='#f2c81e';c.lineWidth=5;c.stroke();c.setLineDash([]);path(s.line,prog);c.strokeStyle='#a5402c';c.lineWidth=7;c.stroke();mark(s.line[Math.floor(prog)])}
  if(s.move){if(!hold)mark(s.move[0]);const[a,b]=px([.08,.92]);c.fillStyle='#4a5254';c.font=`700 ${W/24}px "Alegreya Sans",sans-serif`;c.textAlign='center';c.fillText('Bag',a,b+u*.05)}};
 say(S().t);requestAnimationFrame(draw);return{stop(){run=false},get step(){return i}}}
