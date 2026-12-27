// All sound is made in the browser.
let A,master,wind,wg,nb;
export function start(){if(A){A.resume();return}try{A=new(window.AudioContext||window.webkitAudioContext)();master=A.createGain();master.gain.value=.8;master.connect(A.destination);const l=A.sampleRate*3;nb=A.createBuffer(1,l,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<l;i++)d[i]=Math.random()*2-1;const s=A.createBufferSource();s.buffer=nb;s.loop=true;wind=A.createBiquadFilter();wind.type='lowpass';wind.frequency.value=320;wg=A.createGain();wg.gain.value=0;s.connect(wind).connect(wg).connect(master);s.start()}catch(e){A=null}}
export const mute=m=>{if(master)master.gain.value=m?0:.8};
function burst(t,dur,type,f0,f1,g,q=.7){if(!A)return;const s=A.createBufferSource();s.buffer=nb;const f=A.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);const e=A.createGain();e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.0004,t+dur);s.connect(f).connect(e).connect(master);s.start(t,Math.random()*2,dur+.05)}
function tone(t,dur,f0,f1,g,type='sine',a=.01){if(!A)return;const o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);const e=A.createGain();e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(.0003,t+dur);o.connect(e).connect(master);o.start(t);o.stop(t+dur+.02)}
const now=()=>A?A.currentTime:0;
export const S={
 wind(ws,k){if(wg){const t=now();wg.gain.setTargetAtTime(Math.min(.22,.015+ws*.016*k),t,.6);wind.frequency.setTargetAtTime(220+ws*45*k,t,.6)}},
 shot(){const t=now();burst(t,.09,'highpass',2500,900,1);burst(t,.5,'lowpass',2400,90,1);tone(t,.22,130,38,.8);burst(t+.32,1.1,'lowpass',700,110,.16);burst(t+.75,1.6,'lowpass',420,90,.09)},
 thump(d){const t=now()+d/340+.03;burst(t,.12,'lowpass',420,90,.38);tone(t,.09,150,70,.22)},
 bolt(){const t=now();burst(t,.03,'bandpass',2600,2000,.22,3);burst(t+.13,.05,'bandpass',1700,1300,.2,3);burst(t+.42,.05,'bandpass',1900,1500,.22,3);burst(t+.55,.03,'bandpass',2900,2400,.22,3)},
 click(){burst(now(),.03,'bandpass',2600,2100,.14,4)},
 step(k,soft){burst(now(),soft?.10:.13,'bandpass',soft?420:1500,soft?240:700,.014*k,soft?.8:.6)},
 twig(){burst(now(),.05,'bandpass',3200,1500,.12,2)},
 bark(sp,d){const t=now(),g=Math.max(.03,.28*(1-d/300));if(sp==='sika'){tone(t,.55,1900,2900,g*.55,'sine',.05);tone(t+.62,.4,2700,1500,g*.4)}else{tone(t,.16,sp==='red'?330:480,sp==='red'?170:230,g,'sawtooth');burst(t,.14,'bandpass',900,500,g*.7,2)}},
 robin(){const t=now();let u=t;const n=4+Math.random()*6|0;for(let i=0;i<n;i++){const f=2600+Math.random()*2600;tone(u,.05+Math.random()*.1,f,f*(.75+Math.random()*.6),.012+Math.random()*.012);u+=.07+Math.random()*.12}},
 crow(){const t=now();for(let i=0;i<3;i++)burst(t+i*.32,.2,'bandpass',1150,850,.045,6)},
 dog(){const t=now();for(let i=0;i<2;i++){tone(t+i*.25,.13,520,260,.22,'sawtooth');burst(t+i*.25,.1,'bandpass',900,600,.14,2)}},
 puff(){burst(now(),.18,'highpass',3000,2000,.06)}
};
