// Grounds, rifles, law, quiz. Facts come from the sources listed in SOURCES.
import {WOODS} from './woods.js';
export const SOURCES={
 season:['Open season dates, S.I. 66 of 2024','https://www.irishstatutebook.ie/2024/en/si/0066.html'],
 night:['Wildlife Act 1976, s.37 (night hunting)','https://revisedacts.lawreform.ie/eli/1976/act/39/section/37/revised/en/html'],
 lamp:['Wildlife Act 1976, s.38 (lamps and mirrors)','https://revisedacts.lawreform.ie/eli/1976/act/39/section/38/revised/en/html'],
 vehicle:['Wildlife Act 1976, s.36 (vehicles)','https://revisedacts.lawreform.ie/eli/1976/act/39/section/36/revised/en/html'],
 calibre:['Firearms for deer, S.I. 239 of 1977','https://faolex.fao.org/docs/pdf/ire29183.pdf'],
 guide:['NPWS deer hunting guidance 2021-22','https://www.npws.ie/sites/default/files/files/Deer%20Hunting%20Guidance%20Document%202021-2022.pdf'],
 licence:['NPWS deer hunting licences','https://www.npws.ie/node/5415'],
 cop:['Coillte Code of Practice, March 2025','https://www.coillte.ie/wp-content/uploads/2025/04/Coillte-Code-of-Practice-Sustainable-Hunting-March-2025.pdf'],
 idc:['Irish Deer Commission submission, 2024','https://irishdeercommission.ie/read-our-submission-review-of-wildlife-legislation/'],
 bpg:['Best Practice Guides: firearms legislation','http://bestpracticeguides.ie/guides/deer-legislation/firearms-legislation/'],
 hams:['HAMS.online: the science behind the shot','https://hams.online/en/blog/the-science-behind-the-shot-deer-physiology-during-hunting'],
 tender:['Coillte tender scoring, 2024','https://www.coillte.ie/wp-content/uploads/2024/02/Tender-Scoring-Update-Feb-2024-Publish.pdf'],
 gral:['Deer Initiative: gralloching guide','https://thedeerinitiative.co.uk/wp-content/uploads/2024/07/RHMC0822_Gralloching-Guide-V3.pdf'],
 fsai:['FSAI: hunting and processing wild game','https://www.fsai.ie/getmedia/909877be-8c95-4e21-a43d-045af46d2545/9716_FSAI-Wild-Game-Guidance-Doc-Accessible.pdf?ext=.pdf'],
 hcap:['Deer Alliance: HCAP range test','http://deeralliance.ie/blog/deer-alliance-hunter-competence-assessment-programme-hcap-change-to-range-test-requirements/']
};
export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const DIM=[31,28,31,30,31,30,31,31,30,31,30,31];
// month 0-11, day 1-31
export function inSeason(sp,antlerless,m,county){
 if(sp==='red'&&county==='Kerry')return false;
 return antlerless?(m===10||m===11||m<=2):(m>=7||m<=3);
}
export function seasonText(sp,county){
 if(sp==='red'&&county==='Kerry')return 'Red deer: no open season in Kerry';
 const n={red:['Red stag','Red hind'],sika:['Sika stag','Sika hind'],fallow:['Fallow buck','Fallow doe']}[sp];
 return `${n[0]}: 1 Aug to 30 Apr. ${n[1]} and antlerless: 1 Nov to 31 Mar`;
}
export const RIFLES=[
 {id:'243',name:'.243 Winchester',gr:100,fps:2960,bc:.40,kick:.7},
 {id:'65',name:'6.5×55 Swedish',gr:140,fps:2650,bc:.50,kick:.8},
 {id:'270',name:'.270 Winchester',gr:130,fps:3060,bc:.43,kick:1.05},
 {id:'308',name:'.308 Winchester',gr:150,fps:2820,bc:.41,kick:1.05},
 {id:'22250',name:'.22-250 Remington',gr:55,fps:3680,bc:.25,kick:.35},
 {id:'223',name:'.223 Remington',gr:55,fps:3240,bc:.25,kick:.3}
];
export const energy=r=>Math.round(r.gr*r.fps*r.fps/450240);
export const legalRifle=r=>r.gr>=55&&energy(r)>=1700;

export const GROUNDS=[
{id:'curraghfola',name:'Curraghfola Wood',county:'Waterford',lat:52.24,lon:-7.50,
 blurb:'Fallow. A big hill of spruce and larch, with a steep wooded glen down one side.',note:'Invented wood. The name, map and deer numbers are made up.',
 species:[['fallow',9]],terr:{amp:34,sc:430,seed:41},style:'farm',comp:[1],rot:.42,cs:190,plan:{male:2,antlerless:4},barrier:1,far:1,...WOODS.curraghfola},
{id:'glenasheerin',name:'Glenasheerin',county:'Waterford',lat:52.24,lon:-7.50,
 blurb:'Fallow. Oak and beech either side of a stream, with spruce above. Close work, and the wind swirls in the valley.',note:'Invented wood. The name, map and deer numbers are made up.',
 species:[['fallow',6]],terr:{amp:30,sc:400,seed:62},style:'farm',comp:[4],rot:-.18,cs:165,plan:{male:1,antlerless:3},barrier:1,...WOODS.glenasheerin},
{id:'knockavarra',name:'Knockavarra Forest',county:'Tipperary',lat:52.62,lon:-7.95,
 blurb:'Fallow, with some sika up high. Climbs all the way from the road to heather and larch.',note:'Invented wood. The name, map and deer numbers are made up.',
 species:[['fallow',5],['sika',3]],terr:{amp:40,sc:480,seed:77},style:'farm',comp:[1],rot:.15,cs:200,plan:{male:2,antlerless:5},barrier:1,far:1,...WOODS.knockavarra},
{id:'derrynafola',name:'Derrynafola Wood',county:'Tipperary',lat:52.62,lon:-7.95,
 blurb:'Fallow in low, rolling mixed wood. Eucalyptus, oak and young spruce, with farms on every side.',note:'Invented wood. The name, map and deer numbers are made up.',
 species:[['fallow',6]],terr:{amp:16,sc:380,seed:95},style:'farm',comp:[4],rot:-.5,cs:160,plan:{male:1,antlerless:4},barrier:1,...WOODS.derrynafola},
{id:'wicklow',name:'Wicklow uplands',county:'Wicklow',lat:52.93,lon:-6.40,
 blurb:'Sika country. Steep heather over dark spruce, and deer that go to ground fast.',note:'Invented lease in a real sika stronghold.',
 species:[['sika',5]],poly:[[-560,-420],[-120,-560],[330,-520],[560,-210],[520,260],[300,560],[-140,520],[-520,330],[-620,-60]],road:null,
 trail:[[-600,420],[-380,250],[-160,210],[60,90],[240,-90],[420,-330],[520,-520]],houses:[[-690,560,.5]],start:[-420,330],seats:[[60,240]],
 terr:{amp:120,sc:620,seed:21,tilt:.05,ridge:1},style:'moor',comp:[1,2,5,5,1,3,5,2],rot:-.3,cs:210,plan:{male:2,antlerless:4}},
{id:'donegal',name:'Donegal hill',county:'Donegal',lat:54.95,lon:-8.02,
 blurb:'Red deer on open hill. Little cover, long views, wind that never settles.',note:'Invented lease in a real red deer area.',
 species:[['red',4]],poly:[[-640,-560],[180,-620],[620,-420],[640,240],[380,600],[-260,620],[-620,280]],road:null,
 trail:[[-700,120],[-430,60],[-180,110],[60,60],[300,130],[700,90]],houses:[],start:[-520,150],seats:[],
 terr:{amp:55,sc:520,seed:33,valley:150},style:'hill',comp:[5,5,5,5,5,8,5,5],rot:.1,cs:260,lake:true,plan:{male:1,antlerless:3}},
{id:'kerry',name:'Kerry oakwood',county:'Kerry',lat:51.97,lon:-9.60,
 blurb:'Oak wood below, bog above. Sika are open, red deer are not. Know which one is in the scope.',note:'Invented lease. The red deer rule is real.',
 species:[['sika',3],['red',2]],poly:[[-560,-480],[-60,-600],[480,-460],[620,-40],[460,480],[-40,560],[-520,420],[-600,-40]],road:null,
 trail:[[-640,-160],[-330,-130],[-60,-20],[190,60],[470,250],[660,330]],houses:[[-680,330,.4]],start:[-480,-90],seats:[[90,-150]],
 terr:{amp:95,sc:560,seed:58,tilt:-.05,ridge:1},style:'moor',comp:[4,4,5,4,5,5,4,8],rot:.25,cs:220,plan:{male:1,antlerless:3}},
{id:'offaly',name:'Slieve Bloom foothills',county:'Offaly',lat:53.10,lon:-7.60,
 blurb:'Midland fallow in mixed wood. Bigger herds, more eyes, and other people about.',note:'Invented lease in real fallow country.',
 species:[['fallow',5]],poly:[[-600,-300],[-220,-560],[360,-540],[620,-160],[480,340],[120,560],[-360,480],[-620,160]],road:[[-780,-520],[-690,-120],[-700,300],[-560,780]],
 trail:[[-620,60],[-360,20],[-120,-70],[140,-40],[380,60],[600,-60]],houses:[[-740,120,1.6],[650,420,.2]],start:[-500,20],seats:[[-60,150],[270,-230]],
 terr:{amp:48,sc:480,seed:80,tilt:.02},style:'farm',comp:[4,1,3,4,2,1,3,4],rot:-.22,cs:190,plan:{male:1,antlerless:4}}
];
export const RANGE={id:'range',name:'Practice range',county:'Tipperary',lat:52.5,lon:-7.9,range:true,species:[],poly:[[-60,-330],[60,-330],[60,40],[-60,40]],road:null,trail:null,houses:[],start:[0,0],seats:[],terr:{amp:3,sc:500,seed:3},style:'range',comp:[0],rot:0,cs:900,plan:{male:0,antlerless:0}};

export const SPECIES={
 fallow:{name:'Fallow',male:'buck',young:'pricket',female:'doe',calf:'fawn',h:[.92,.84,.80,.60],kg:[62,38,34,17]},
 sika:{name:'Sika',male:'stag',young:'pricket',female:'hind',calf:'calf',h:[.86,.78,.74,.57],kg:[44,30,27,15]},
 red:{name:'Red',male:'stag',young:'pricket',female:'hind',calf:'calf',h:[1.2,1.05,1.06,.80],kg:[120,75,68,36]}
};
export const LAW={
 season:['Shot out of season','S.I. 66 of 2024',45,1],kerryred:['Shot a red deer in Kerry, where they have no open season','S.I. 66 of 2024',60,1],
 night:['Shot outside legal light','Wildlife Act s.37: no hunting from one hour after sunset to one hour before sunrise',45,1],
 calibre:['Rifle below the legal minimum for deer','S.I. 239 of 1977: 1,700 ft-lb and 55 grains',45,1],
 bounds:['Shot onto land you have no permission for','You need the landowner’s or lease holder’s permission',30,1],
 trespass:['Carried a rifle over the lease boundary','You need the landowner’s or lease holder’s permission',12],
 people:['Fired towards a person','Coillte Code: never fire toward areas the public uses',100,1],
 road:['Fired towards a road or house','Coillte Code: never fire toward roads, paths or buildings',45,1],
 backstop:['No solid backstop behind the shot','Coillte Code: solid earth, not trees or bushes',25],
 quota:['Shot more than the cull plan allows','Coillte Code: only animals in the annual cull programme',20],
 checkin:['Never checked in on HAMS','Coillte asks for reservation, check-in and cull report',10],
 reserve:['No reservation made','Coillte Code: agree the outing on HAMS at least 48 hours ahead',10],
 signs:['No notices at the entrances','Coillte Code: post signs before hunting, remove them after',6],
 seatloaded:['Climbed a high seat with a loaded rifle','Coillte Code: unload before you climb',15],
 carloaded:['Loaded rifle at the vehicle','Coillte Code: chamber and magazine empty, bolt out, rifle in its slip',12],
 head:['Head or neck shot','Coillte Code: broadside chest shots only',10],moving:['Shot at a moving deer','Coillte Code: only as a follow-up',12],
 angle:['Deer was not broadside','Coillte Code: broadside chest shots only',8],
 rush:['Followed up too soon','Coillte Code: wait at least 10 minutes if the deer is lost from view',10],
 thermal:['Used a thermal without a licence that covers it','Wildlife Act s.38(1)(b): heat-seeking devices, unless a licence or permit allows it',25],leftdeer:['Left a dead deer behind','You shot it, so you bring it out. Everything you remove leaves the property',20],lost:['Hit deer never recovered','Coillte Code: make every effort to recover it',30],nocheck:['Left without checking where the shot struck','Coillte Code: assume every deer shot at is hit',15],
 mother:['Shot the mother before her young','Coillte Code: cull the juvenile first',15],
 gralloch:['Gralloch left on the ground','Coillte Code: take all removed parts off the property',8],disease:['Suspect glands not reported','Coillte Code: report signs of notifiable disease at once',15],
 idwrong:['Cull return filled in wrong','Coillte Code: record species, sex and age',8],two:['Two deer hit with one bullet','Check what stands behind the deer',20]
};
export const HANDBOOK=[
 {t:'Licence and training',s:['licence','guide','tender'],b:['You need a deer hunting licence from NPWS (Wildlife Acts, section 29) as well as your firearm certificate. Licences run from 1 August to 31 July.','First-time applicants need a certificate from one of three approved courses: Deer Alliance HCAP, Country Sports Ireland, or NARGC.','You also need permission for the ground. NPWS guidance from 2021-22 asks for at least 100 acres unless the land is your own.','Every licence year ends with a return of what you shot, even if that is nothing.']},
 {t:'Open seasons',s:['season'],b:['Males (red, sika, fallow): 1 August to 30 April.','Females and antlerless deer: 1 November to 31 March. A male calf under a year with no antlers counts as antlerless.','Red deer in County Kerry have no open season.'],chart:1},
 {t:'Legal light, lamps and vehicles',s:['night','lamp','vehicle'],b:['No hunting from one hour after sunset until one hour before sunrise.','Using a lamp, torch, mirror or other dazzling device to hunt deer is an offence unless you hold a specific licence.','Hunting from a vehicle is an offence whether it is moving or parked.']},
 {t:'Thermal and night vision',s:['lamp','idc','bpg'],b:['Section 38 covers any device for illuminating, image intensifying or heat seeking a target when hunting protected animals, unless a licence allows it.','The Irish Deer Commission reads that as covering handheld thermals. The Best Practice Guides say there is no ban on handhelds. If you own one, ask NPWS before you carry it hunting.','Some section 42 permits allow thermal. Read the conditions on yours.','A thermal finds heat. It does not tell you species, sex or what is behind. Always identify with binoculars.']},
 {t:'Rifle and bullet',s:['calibre','cop'],b:['Legal minimum: centre-fire rifle of at least .22 calibre, 1,700 ft-lb at the muzzle, and a bullet of at least 55 grains.','Coillte recommends at least .240 calibre. Bullets must expand on impact.','A common .223 load falls short on energy. Check the figures for your own load, not just the calibre.','No zeroing or target practice on Coillte land unless you are licensed for it.']},
 {t:'Before you go: HAMS',s:['cop','tender'],b:['Agree the outing on HAMS at least 48 hours ahead. Telling the forester is not enough, they must agree.','Put up notices at every gate and entrance, and take them down after.','Check in before you start, check out when you finish, and log the cull.','If more than one of you is out, everyone wears a high-vis cap or vest.']},
 {t:'The safe shot',s:['cop'],b:['No solid backstop, no shot. Earth is a backstop. Trees and bushes are not.','Never fire toward roads, paths, buildings or anywhere the public uses. If other people turn up, stop.','Unload before climbing into a high seat. For the drive, rifle empty, bolt out, in its slip.']},
 {t:'Where to put it',s:['cop','hams'],b:['Broadside, standing still, just behind the front leg and about a third of the way up the chest: heart and lungs. From a high seat, hold a little higher.','Do not take head shots. Do not shoot moving deer except to finish a wounded one.','If a doe or hind has young with her, take the young one first.'],placement:1},
 {t:'Reading the reaction',s:['hams','cop'],b:['Heart: hind legs kick, then a hard run.','Both lungs: may look like a clean miss.','Gut: hunched up, walks off slowly.','Spine: drops at once, but may get up. Be ready for a second shot.','If the deer goes out of sight, wait at least 10 minutes, then look for hair, bone and blood where it stood. Treat every shot as a hit until you have checked. Have a trained dog you can call on.']},
 {t:'After the shot',s:['cop'],b:['Record date, place, species, sex, age, weight, condition and any disease.','Take the gralloch and everything else you remove off the property.','Report any sign of notifiable disease immediately.']},
 {t:'Gralloch and drag',s:['gral','fsai'],b:['Bleed and gralloch as soon as you can. In cool weather you have about an hour. In hot sun it can be 15 minutes, and less again if the gut is burst.','Order: check it is dead, bleed, tie the foodpipe, open the belly from inside out, free the back passage, ease out the gut, inspect, then head and feet off.','Swollen or gritty glands, or lumps in the lungs, mean stop and report.','A plastic drag tray keeps the carcass out of the muck and slides easily. Without one, keep the cut small and pull it by the front legs, so the hair lies flat and the opening stays clean.','Taking the head and feet off in the field makes it lighter to move. The UK guides prefer to leave them for the larder, because each cut is another place for dirt to get in.','Going to a game dealer without a trained person’s declaration? The head and the organs, except stomach and gut, must go with the carcass.','Get the whole carcass down to 7°C or below.']},
 {t:'The HCAP range test',s:['hcap'],b:['Three shots prone at 100 m, inside a four-inch circle on a six-inch white target.','Nine shots at a deer target, all in the heart and lungs: three prone at 100 m, three sitting or kneeling at 60 m, three standing at 40 m.','Sticks, bipods and tripods are allowed.','You may repeat one of the two stages, not both.']},
 {t:'Which deer is it?',s:[],b:['Fallow: long black-striped tail, always flicking, on a white rump edged in black. Bucks grow flat, palmed antlers.','Sika: small, dark in winter, bright white rump that flares when alarmed. Up to eight points. Sharp whistle or scream.','Red: the biggest, plain brown, with a cream rump and short tail. Round, many-tined antlers.','Antlers drop in spring, so in April and May a buck or stag can look antlerless.']}
];
export const QUIZ=[
 ['Why tie the foodpipe before you take out the gut?',['So nothing leaks onto the meat','To stop it bleeding','To keep the lungs in place','To make it lighter'],0,'It comes back through the chest, so a leak would foul the meat.'],
 ['How cold must a deer carcass get all the way through?',['7°C or below','12°C or below','Frozen solid','Air temperature'],0,'FSAI: 7°C or below throughout the meat.'],
 ['You open a deer and the glands are swollen and gritty. What now?',['Keep it aside and report it','Trim it and carry on','Leave it for the foxes','Bury it on the spot'],0,'It could be TB, which must be reported.'],
 ['When can you shoot fallow does?',['1 Nov to 31 Mar','1 Aug to 30 Apr','1 Sep to 31 Dec','All year'],0,'Females and antlerless deer: 1 November to 31 March.'],
 ['When can you shoot a sika stag?',['1 Aug to 30 Apr','1 Nov to 31 Mar','1 Sep to 31 Jan','Only during the rut'],0,'Males of all three species: 1 August to 30 April.'],
 ['A red stag walks out in front of you in Co. Kerry in October. Can you shoot?',['No, red deer have no open season in Kerry','Yes, stags are open from August','Yes, if it is under eight points','Only on Coillte land'],0,'The open season for red deer excludes County Kerry.'],
 ['Sunrise is 8:40. What is the earliest legal shot?',['7:40','8:10','8:40','As soon as you can see'],0,'Legal light starts one hour before sunrise.'],
 ['What is the least muzzle energy for a deer rifle?',['1,700 ft-lb','1,000 ft-lb','2,500 ft-lb','There is no figure'],0,'S.I. 239 of 1977 also sets a minimum bullet of 55 grains.'],
 ['A 55 grain .223 gives about 1,280 ft-lb. Is it legal for deer?',['No, too little energy','Yes, it is centre-fire','Yes, for sika only','Yes, inside 100 metres'],0,'It meets the bullet weight but not the 1,700 ft-lb.'],
 ['Which of these is a safe backstop?',['A bank of solid earth','A thick stand of spruce','A gorse hedge','Open sky above a ridge'],0,'Trees and bushes do not stop a bullet safely.'],
 ['Your deer runs into thick cover after the shot. What now?',['Wait at least 10 minutes, then check where it stood','Run after it','Fire into the cover','Go home, it was a miss'],0,'Pushing a wounded deer makes it run further.'],
 ['The deer kicks out its back legs and bolts. What does that suggest?',['A heart shot','A miss','A gut shot','A leg wound'],0,'HAMS describes it as a “bronco kick”.'],
 ['The deer hunches and walks away slowly. What does that suggest?',['A gut shot','A heart shot','A clean miss','A spine shot'],0,'Give it time and use a dog.'],
 ['A doe has a fawn beside her. Both are on your cull plan. Which first?',['The fawn','The doe','Whichever is closer','Neither, ever'],0,'The Coillte Code says juveniles before the adult.'],
 ['What must you do before climbing a high seat?',['Unload the rifle','Put on the safety only','Load a full magazine','Nothing special'],0,'Unload, close the bolt and apply the safety.'],
 ['How far ahead must a Coillte outing be agreed on HAMS?',['48 hours','1 hour','7 days','No notice needed'],0,'The forest manager has to agree it, not just be told.'],
 ['Can you use a thermal monocular to find deer while out hunting on an ordinary licence?',['Not unless a licence or permit covers it','Yes, handhelds are always allowed','Yes, before sunrise only','Yes, if it is under 640 pixels'],0,'Section 38 names heat-seeking devices when hunting protected animals.'],
 ['Can you shoot a deer from a parked jeep?',['No','Yes, if the engine is off','Yes, on private land','Yes, in daylight'],0,'Section 36 covers vehicles both moving and stationary.'],
 ['What do you do with the gralloch on Coillte land?',['Take it off the property','Bury it in the wood','Leave it for foxes','Hang it at the gate'],0,'All removed parts leave with you.'],
 ['A walker appears on the trail beyond your deer. What now?',['Stop hunting','Shoot quickly','Shout, then shoot','Aim lower'],0,'Stop when other people are seen.'],
 ['Which deer has a long tail with a black stripe and flat palmed antlers?',['Fallow','Sika','Red','Muntjac'],0,'Fallow bucks carry palmed antlers.'],
 ['You shot nothing all season. Do you still send a return?',['Yes','No','Only if asked','Only on Coillte land'],0,'NPWS wants the return even if it is zero.']
];
// lon,lat outline, simplified
export const IRELAND=[[-7.26,55.05],[-7.39,55.38],[-7.95,55.20],[-8.30,55.10],[-8.45,54.85],[-8.80,54.70],[-8.15,54.63],[-8.55,54.42],[-8.65,54.28],[-9.20,54.22],[-9.35,54.32],[-10.05,54.28],[-10.05,54.02],[-9.60,53.88],[-9.90,53.76],[-10.15,53.50],[-10.00,53.35],[-9.60,53.25],[-8.95,53.24],[-9.20,53.12],[-9.45,52.95],[-9.90,52.57],[-9.35,52.60],[-9.65,52.48],[-9.78,52.25],[-10.45,52.17],[-10.00,52.12],[-9.80,52.10],[-10.35,51.88],[-10.05,51.78],[-9.65,51.85],[-10.10,51.62],[-9.55,51.68],[-9.80,51.46],[-9.35,51.48],[-8.90,51.56],[-8.50,51.62],[-8.20,51.80],[-7.85,51.95],[-7.55,52.08],[-7.05,52.14],[-6.60,52.18],[-6.36,52.18],[-6.32,52.42],[-6.12,52.75],[-6.02,53.00],[-6.10,53.28],[-6.10,53.55],[-6.25,53.80],[-6.15,54.02],[-5.90,54.12],[-5.55,54.30],[-5.45,54.45],[-5.60,54.68],[-5.92,54.62],[-5.72,54.80],[-6.05,55.08],[-6.20,55.22],[-6.75,55.18],[-7.02,55.10]];
