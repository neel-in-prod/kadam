const st=(x,o={})=>({to:[x,578],b:'r',f:12,x:1,...o}),dn=x=>({to:[x,294],b:'l'});
const S0={h:[400,248],rl:st(398),ll:st(408),ra:dn(410),la:dn(420)};
const NM={ra:{to:[474,96],b:'d'},la:{to:[480,92],b:'d'}};
const UP={ra:{to:[408,-178],b:'l'},la:{to:[416,-178],b:'l'}};
// front standing
const fl=(x,b)=>({to:[x,574],b,f:90,x:1,fl:18}),F0={h:[400,246],rl:fl(382,'l'),ll:fl(418,'r'),ra:{to:[330,288],b:'l'},la:{to:[470,288],b:'r'}};
const KS={rl:{via:[436,562],to:[264,575],f:176},ll:{via:[440,560],to:[270,573],f:176}};
const V0={h:[278,502],t:-88,...KS,ra:{to:[372,500],b:'l'},la:{to:[382,498],b:'l'}};
const KU={h:[432,398],t:-90,rl:{via:[436,562],to:[264,575],f:176},ll:{via:[440,560],to:[270,573],f:176},ra:{to:[446,440],b:'l'},la:{to:[454,438],b:'l'}};
// lying on the back, head on the left
const LL={to:[690,574],f:-82,x:1},LY={h:[360,562],t:180,n:180,r:-90,rl:LL,ll:{...LL,to:[694,572]},ra:{to:[398,580],b:'d'},la:{to:[402,576],b:'d'}};
const SIT={h:[360,560],t:-90,rl:LL,ll:{...LL,to:[694,572]},ra:{to:[476,528],b:'l'},la:{to:[484,526],b:'l'}};
const LB={h:[360,560],t:-132,n:-112,r:-18,rl:LL,ll:{...LL,to:[694,572]},ra:{to:[196,586],b:'l'},la:{to:[204,582],b:'l'}};
// seated, legs forward
const D0={h:[250,560],t:-90,rl:{to:[580,574],f:-82,x:1},ll:{to:[586,572],f:-82,x:1},ra:{to:[366,528],b:'l'},la:{to:[374,526],b:'l'}};
const FB={via:[372,566],to:[300,578],f:10};
// sun salutation: standing foot x 300, hands x 350, back foot x -130
const sx=k=>{const m=p=>[p[0]-100,p[1]],o={...k,h:m(k.h)};for(const L of['rl','ll','ra','la'])o[L]={...k[L],to:m(k[L].to)};return o};
const HF={ra:{to:[350,588],b:'l'},la:{to:[358,586],b:'l'}},BK={to:[-130,562],x:1,f:48},BK2={to:[-124,560],x:1,f:48};
const DOG={h:[30,298],t:42.7,n:50,r:128,rl:BK,ll:BK2,...HF};
const LUN={h:[155,468],t:-37,n:-62,r:-8,rl:{via:[28,560],to:[-130,562],f:48},ll:{to:[306,576],b:'u',f:12},...HF};
// exercises: ten counts at most, said by the voice and shown on screen by build.py
const N=['One.','Two.','Three.','Four.','Five.','Six.','Seven.','Eight.','Nine.','Ten.'],count=(n,...moves)=>N.slice(0,n).map((w,i)=>[w,moves[i%moves.length]]);
const chair=x=>`<path d="M${x} 262V592M${x} 466H${x+178}M${x+170} 470V592M${x} 300H${x+4}" stroke="#8A6B3E" stroke-width="17"/><path d="M${x+6} 458H${x+176}" stroke="#C9A063" stroke-width="16"/>`;
const CH={h:[296,414],t:-90,rl:{to:[452,578],f:12},ll:{to:[462,576],f:12},ra:{to:[304,436],b:'l'},la:{to:[314,434],b:'l'}};
const SQ={h:[440,248],rl:st(438),ll:st(450),ra:dn(450),la:dn(460)};
const WF={...F0,h:[400,250],rl:fl(362,'l'),ll:fl(438,'r')},OUT={...WF,ra:{to:[114,60],x:1},la:{to:[686,60],x:1}};
const SL={h:[400,552],t:-157,n:-122,r:-12,rl:{to:[728,576],x:1,f:-60,fl:26},ll:{to:[728,560],x:1,f:-60,fl:26},ra:{to:[408,512],b:'u'},la:{via:[222,580],to:[336,584]}};
const SU={h:[400,556],t:-96,rl:{to:[728,576],x:1,f:-70,fl:34},ll:{to:[728,566],x:1,f:-70,fl:34},ra:{to:[500,530],b:'u'},la:{to:[330,584],b:'l'}};
const POSES={
'pavana-mukta-asana':{name:'Wind-releasing Pose',lie:1,bun:0,view:[-30,10,820],keys:{
 L:LY,K:{...LY,rl:{via:[262,430],to:[412,470],f:-20},ra:{to:[290,450],b:'d',s:.82},la:{to:[298,446],b:'d',s:.82}},
 H:{...LY,t:-168,bow:12,n:-108,r:-40,rl:{via:[252,430],to:[402,466],f:-20},ra:{to:[282,450],b:'d',s:.7},la:{to:[290,446],b:'d',s:.7}}},
 loop:['L','K','H','K','L','~K','~H','~K','L'],lines:[
 ['If you have neck, back or hip pain, or had a recent stomach operation, do not do this pose. Stop if anything hurts.','L'],
 ['Lie on your back, with your legs straight and your arms by your sides.'],
 ['Breathe in, bend your right knee, and hold it with both hands just below the knee.','K'],
 ['Gently pull the knee towards your chest. Keep the left leg on the floor.'],
 ['Breathe out, and lift your head and shoulders a little towards the knee. If your neck hurts, keep your head down.','H'],
 ['Breathe in, and slowly lower your head to the floor.','K'],
 ['Breathe out, and stretch the right leg back down.','L'],
 ['Now do the same with your left knee.',['~K','~H','~K']],
 ['Bring the leg down, and rest.','L',2],
 ['Well done. Breathe gently.']]},
'shava-asana':{name:'Corpse Pose',lie:1,bun:0,glow:[80,700],view:[-30,10,820],keys:{S:SIT,B:LB,L:{...LY},G0:{...LY,glow:0},G1:{...LY,glow:1}},
 loop:['S','B','L','L','B','S'],lines:[
 ['This is a resting pose. If lying flat hurts your back, put a pillow under your knees.','S'],
 ['Sit down, and slowly lie on your back, using your hands for support.',['B','L']],
 ['Keep your legs a little apart, and your arms close to your body, with your palms facing up.'],
 ['Close your eyes. Let your face become soft.'],
 ['Breathe slowly and deeply through your nose.',null,3],
 ['Now slowly relax your whole body, from your head down to your feet.',['G0',['G1',9]]],
 ['Stay like this for three to five minutes. Let your body become heavy and quiet.','L',5],
 ['To get up, first turn to one side, and then sit up slowly with the help of your hands.',['B','S']],
 ['Well done.']]},
'tada-asana':{name:'Mountain Pose',front:1,view:[40,-130,770],keys:{A:{...F0,h:[400,256],rl:fl(350,'l'),ll:fl(450,'r'),ra:{to:[312,276],b:'l',s:.96},la:{to:[488,276],b:'r',s:.96}},T:F0,
 W:{...F0,h:[410,247]},X:{...F0,h:[390,247]}},loop:['A','T','W','X','T','A'],lines:[
 ['If you feel dizzy when you stand, keep a wall or a chair near you.','A'],
 ['Stand straight, and bring your feet together.','T'],
 ['Keep your arms by your sides, with your palms facing in.'],
 ['Put your weight equally on both feet.',['W','X','T']],
 ['Lightly tighten your knees, thighs and stomach.'],
 ['Keep your back straight, and look ahead.'],
 ['Breathe slowly through your nose, and stand still like a mountain.',null,6],
 ['Now relax your body.','A'],
 ['Well done.']]},
'ardha-chandra-asana':{name:'Half Moon Pose',view:[-40,-240,900],keys:{S:S0,N:{...S0,...NM},U:{...S0,...UP},B:{...S0,h:[416,249],t:-103,bow:-9,n:-106,r:-20,ra:{to:[270,-148],b:'l'},la:{to:[278,-150],b:'l'}}},
 loop:['S','N','U','B','U','N','S'],lines:[
 ['If you have back or neck pain, high blood pressure or dizziness, do not do this pose.','S'],
 ['Stand straight, with your feet together.'],
 ['Join your palms in front of your chest.','N'],
 ['Breathe in, and raise your joined hands straight up.','U'],
 ['Now bend back just a little, with your arms beside your ears. Keep your knees straight.','B'],
 ['Do not force it. Stay here and breathe gently.',null,3],
 ['Slowly come back up straight.','U'],
 ['Bring your hands down to your sides.',['N','S']],
 ['Well done. Rest for a moment.']]},
'siddha-asana':{name:'Accomplished Pose',front:1,sit:1,view:[60,30,680],keys:(()=>{const h=[400,535],o=(x,s)=>({to:[400+x*150,540],b:s});const A={h,rl:{via:[262,520],to:[322,576],f:120,fl:26},ll:{via:[538,520],to:[478,576],f:60,fl:26},ra:{to:[272,508],b:'l'},la:{to:[528,508],b:'r'}};
 const l1={via:[545,556],to:[408,584],f:178},r1={via:[255,556],to:[388,572],f:2};
 return{A,B:{...A,ll:l1,ra:{to:[400,560],b:'l'},la:{to:[440,560],b:'r'}},C:{...A,ll:l1,rl:r1,ra:{to:[360,556],b:'l'},la:{to:[402,556],b:'r'}},D:{...A,ll:l1,rl:r1,ra:{to:[262,535],b:'l'},la:{to:[538,535],b:'r'}}}})(),
 loop:['A','B','C','D','A'],lines:[
 ['If your knees or hips hurt, do not force your legs. You can sit on a folded blanket.','A'],
 ['Sit on the floor, with your knees bent out to the sides.'],
 ['With your hands, bring your left foot in, close to your body.','B'],
 ['Now bring your right foot in, and place it in front of the left ankle.','C'],
 ['Put your hands on your knees, with your palms facing up.','D'],
 ['Touch your thumb and first finger together. Keep the other fingers straight.'],
 ['Keep your back straight, and close your eyes.'],
 ['Breathe gently. Stay for one minute, or as long as you are comfortable.',null,6],
 ['Slowly open your legs, and rest.','A'],
 ['Well done.']]},
'simha-asana':{name:'Lion Pose',view:[95,20,720],keys:{V:{...V0,ra:{to:[420,512],b:'l'},la:{to:[428,508],b:'l'}},M:{...V0,t:-76,n:-74,r:0,m:1,ra:{to:[438,522],b:'l'},la:{to:[446,520],b:'l'}}},
 loop:['V','M','V'],lines:[
 ['If your knees hurt, sit on a chair for this pose. If your jaw hurts, do not open your mouth too wide.','V'],
 ['Sit back on your heels, and keep your back straight.'],
 ['Put your hands on your knees, and straighten your arms.'],
 ['Breathe in, and lean forward a little.'],
 ['Open your mouth wide, and stretch your tongue out and down. Spread your fingers.','M'],
 ['Stay like this for a moment.',null,2],
 ['Breathe out, close your mouth, and sit back.','V'],
 ['Do it once more. Lean forward, and stretch your tongue out.','M',1],
 ['Sit back, and relax your face.','V'],
 ['Well done.']]},
'trikona-asana':{name:'Triangle Pose',front:1,laTop:1,view:[-30,-190,860],keys:{S:F0,W:{...F0,h:[400,262],rl:fl(285,'l'),ll:fl(515,'r')},
 O:{...F0,h:[400,262],rl:fl(285,'l'),ll:fl(515,'r'),ra:{to:[114,76],b:'u'},la:{to:[686,76],b:'u'}},
 T:{h:[378,264],t:12,n:4,r:62,sw:-40,rl:fl(285,'l'),ll:fl(515,'r'),ra:{to:[512,552],b:'l'},la:{to:[580,26],b:'l'}}},
 loop:['S','W','O','T','O','~T','O','W','S'],lines:[
 ['If you have back pain, high blood pressure or dizziness, do not do this pose. Keep a wall near you.','S'],
 ['Stand straight, and place your feet wide apart.','W'],
 ['Breathe in, and raise both arms to the sides, up to your shoulders.','O'],
 ['Breathe out, turn to the left, and slowly bend down. Take your right hand towards your left ankle.','T'],
 ['If you cannot reach the ankle, hold your shin. Keep your left arm pointing up.'],
 ['Look up at your left hand, and breathe gently.',null,2],
 ['Breathe in, and slowly come back up.','O'],
 ['Now do the same on the right side. Take your left hand towards your right ankle.','~T',2],
 ['Slowly come back up.','O'],
 ['Lower your arms, and bring your feet together.',['W','S']],
 ['Well done. Rest for a moment.']]},
'vajra-asana':{name:'Diamond Pose',view:[95,20,720],keys:{K:KU,V:V0},loop:['K','V','K'],lines:[
 ['If your knees or ankles hurt, do not do this pose. You can put a pillow under your hips.','K'],
 ['Kneel on the floor, with your knees and feet together.'],
 ['Slowly sit back on your heels.','V'],
 ['Put your hands on your thighs, with your palms facing down.'],
 ['Keep your back and neck straight.'],
 ['Breathe gently through your nose. Stay for up to three minutes, or as long as you are comfortable.',null,8],
 ['Slowly rise up from your heels.','K'],
 ['Well done.']]},
'vira-asana':{name:'Hero Pose',view:[60,-20,760],keys:(()=>{const k={rl:{via:[452,564],to:[282,577],f:176},ll:{via:[456,562],to:[288,575],f:176}},V={h:[292,530],t:-89,...k,ra:{to:[440,528],b:'l'},la:{to:[448,526],b:'l'}};
 return{K:{...KU,h:[448,400],...k,ra:{to:[462,440],b:'l'},la:{to:[470,438],b:'l'}},V,U:{...V,ra:{to:[302,104],b:'l'},la:{to:[310,104],b:'l'}},F:{...V,t:-8,bow:16,n:38,r:118,ra:{to:[262,574],b:'u'},la:{to:[270,572],b:'u'}}}})(),
 loop:['K','V','U','F','V','K'],lines:[
 ['If your knees or ankles hurt, do not do this pose. You can sit on a cushion.','K'],
 ['Kneel on the floor, with your knees together and your feet a little apart.'],
 ['Slowly sit down between your feet.','V'],
 ['Put your hands on your knees, and keep your back straight. Take six slow breaths.',null,5],
 ['Breathe in, stretch both arms up, and join your fingers.','U'],
 ['Stay here and breathe slowly.',null,3],
 ['Breathe out, and slowly bend forward. Put your hands on the soles of your feet.','F'],
 ['Go only as far as you can. Breathe gently.',null,3],
 ['Breathe in, and slowly sit up again.','V'],
 ['Rise up from the floor, and rest your knees.','K'],
 ['Well done.']]},
'surya-namaskar':{name:'Sun Salutation',view:[-240,-290,930],keys:(()=>{const S=sx({...S0,...NM}),B=sx({...S0,h:[414,249],t:-101,bow:-8,n:-104,r:-18,ra:{to:[278,-152],b:'l'},la:{to:[286,-154],b:'l'}}),U=sx({...S0,...UP});
 const legs={rl:st(298),ll:st(308)};return{S,U,B,F:{h:[282,252],t:72,bow:8,n:98,r:150,...legs,...HF},L:LUN,D:DOG,
 E:{h:[122,446],t:33,bow:-4,n:6,r:112,rl:{via:[28,564],to:[-130,562],f:48},ll:{via:[34,562],to:[-124,560],f:48},ra:{to:[350,588],b:'u',s:.62},la:{to:[358,586],b:'u',s:.62}},
 C:{h:[186,556],t:-48,bow:-10,n:-68,r:-12,rl:{to:[-130,574],x:1,f:172},ll:{to:[-124,572],x:1,f:172},...HF}}})(),
 loop:['S','U','B','F','L','D','E','C','D','~L','F','U','B','S'],lines:[
 ['If you have high blood pressure, heart trouble, or back, knee or wrist pain, do not do this without asking your doctor.','S'],
 ['Stand straight, with your feet together. Join your palms at your chest.'],
 ['Breathe in, raise your arms, and bend back just a little.',['U','B']],
 ['Breathe out, and slowly bend forward. Put your hands beside your feet. You can bend your knees.',[['F',3.4]]],
 ['Breathe in, and take your right leg far back. Look up.','L'],
 ['Breathe out, and take the left leg back too. Lift your hips up.','D'],
 ['Now lower your knees, chest and forehead to the floor.','E'],
 ['Breathe in, and slowly lift your head and chest.','C'],
 ['Breathe out, and lift your hips up again.','D'],
 ['Breathe in, and bring your right foot forward, between your hands. Look up.','~L'],
 ['Breathe out, and bring the left foot forward. Bend down over your legs.','F'],
 ['Breathe in, slowly rise up, and raise your arms.',[['U',3.4],'B']],
 ['Breathe out, and join your palms at your chest.','S'],
 ['Well done. Rest, and breathe gently.',null,1.5]]},
'garuda-asana':{name:'Eagle Pose',front:1,view:[0,-150,800],keys:{S:F0,L:{...F0,h:[400,268],rl:{via:[380,424],to:[392,574],f:90,fl:18},ll:{via:[352,408],to:[412,520],f:60,fl:28},wrap:1},
 E:{...F0,h:[400,268],rl:{via:[380,424],to:[392,574],f:90,fl:18},ll:{via:[352,408],to:[412,520],f:60,fl:28},wrap:1,ra:{via:[408,190],to:[388,92]},la:{via:[392,174],to:[410,90]}}},
 loop:['S','L','E','L','S','~L','~E','~L','S'],lines:[
 ['In this pose you stand on one leg. Keep a wall or a chair near you. If your knees hurt, do not do it.','S'],
 ['Stand straight, with your feet together.'],
 ['Bend your knees a little, and wrap your left leg around your right leg.','L'],
 ['If you cannot wrap the foot, keep your toes on the floor.'],
 ['Cross your arms at the elbows, left over right, and bring your palms together.','E'],
 ['Look at one point in front of you, and breathe gently.',null,3],
 ['Slowly open your arms and legs, and stand straight.',['L','S']],
 ['Now do the same on the other side.',['~L','~E'],3],
 ['Slowly open your arms and legs.',['~L','S']],
 ['Well done. Rest for a moment.']]},
'hasta-pada-angusta-asana':{name:'Hand to Big Toe Pose',view:[20,30,700],keys:{S:D0,B:{...D0,ll:{...FB,via:[368,552],to:[310,566]}},R:{...D0,ll:{...FB,via:[368,552],to:[310,566]},ra:{to:[486,388],b:'d'},la:{to:[494,384],b:'d'}},
 U:{...D0,ll:{...FB,via:[368,552],to:[310,566]},ra:{to:[262,136],b:'l'},la:{to:[270,136],b:'l'}},F:{...D0,t:-36,bow:14,n:-6,r:58,ll:{...FB,via:[368,552],to:[310,566]},ra:{to:[588,534],b:'d'},la:{to:[596,530],b:'d'}}},
 loop:['S','B','R','U','F','U','B','S','~B','~R','~U','~F','~U','~B','S'],lines:[
 ['If you have back or leg pain, do not bend far. Never pull hard.','S'],
 ['Sit on the floor, with your legs straight in front and a little apart.'],
 ['Bend your left knee, and place the left foot against your right thigh.','B'],
 ['Stretch both arms forward, over your right leg.','R'],
 ['Breathe in, and raise your arms up.','U'],
 ['Breathe out, and slowly bend forward. Hold your right big toe.',[['F',3]]],
 ['If you cannot reach it, hold your shin. Breathe gently.',null,3],
 ['Breathe in, and slowly sit up again.',['U','B']],
 ['Straighten your left leg.','S'],
 ['Now bend your right knee, and do the same on the other side.',['~B','~R','~U',['~F',3]],3],
 ['Slowly sit up, and straighten your leg.',['~U','~B','S']],
 ['Well done.']]},
'matsya-asana':{name:'Fish Pose',lie:1,bun:0,view:[-30,10,820],keys:{L:LY,A:{...LY,ra:{via:[206,582],to:[322,584]},la:{via:[214,578],to:[330,580]}},
 F:{...LY,t:-164,bow:-13,n:152,nl:74,r:-120,ra:{via:[206,582],to:[322,584]},la:{via:[214,578],to:[330,580]}}},loop:['L','A','F','A','L'],lines:[
 ['If you have neck or back pain, high blood pressure or dizziness, do not do this pose.','L'],
 ['Lie on your back, with your legs straight.'],
 ['Bend your elbows, and press them into the floor beside you.','A'],
 ['Breathe in, press down on your elbows, and slowly lift your chest.','F'],
 ['Gently let your head tilt back, until the top of your head lightly touches the floor.'],
 ['Keep your weight on your elbows, not on your head or neck.'],
 ['Stay here and breathe gently.',null,4],
 ['Press on your elbows, lift your head a little, and slowly lie down again.','A'],
 ['Straighten your arms, and rest.','L',2],
 ['Well done.']]},
'nataraja-asana':{name:'King of the Dance Pose',view:[-60,-230,880],keys:{S:S0,H:{...S0,rl:{via:[396,412],to:[306,276],f:-150},ra:{to:[306,270],b:'l'},la:{to:[640,58],b:'d'}},
 N:{...S0,h:[398,249],t:-80,bow:-7,n:-78,r:-6,ll:st(408),rl:{via:[294,376],to:[276,214],f:-120},ra:{to:[276,206],b:'l'},la:{to:[634,-60],b:'d'}}},
 loop:['S','H','N','H','S','~H','~N','~H','S'],lines:[
 ['In this pose you stand on one leg. Stand near a wall, and hold it if you need to. If your knee or back hurts, do not do it.','S'],
 ['Stand straight, with your feet together.'],
 ['Bend your right leg back, and hold the right foot with your right hand. Stretch your left arm in front.','H'],
 ['Slowly raise your left arm, and lift the right leg a little higher behind you.','N'],
 ['Look at one point in front of you, and breathe gently.',null,3],
 ['Slowly lower your arm and leg, and stand straight.',['H','S']],
 ['Now do the same with your left leg.',['~H','~N'],3],
 ['Slowly lower your arm and leg.',['~H','S']],
 ['Well done. Rest for a moment.']]},
'seated-knee-extensions':{name:'Seated Knee Extensions',prop:chair(222),view:[40,-60,760],keys:{S:CH,R:{...CH,rl:{to:[620,436],x:1,f:-66}}},
 loop:['S','R','S','~R','S'],lines:[
 ['If your knee hurts, lift the foot only a little. Stop if the pain grows.','S'],
 ['Sit straight on a strong chair, with both feet on the floor.'],
 ['Hold the sides of the seat with your hands.'],
 ['Slowly lift your right foot, until the leg is straight in front of you.','R'],
 ['Slowly bring it down.','S'],
 ['Now do the same with your left leg.',['~R','S']],
 ['Now do it ten times with me, first the right leg, then the left leg. Keep breathing.'],
 ...count(10,[['R',1.5],['S',1.4]],[['~R',1.5],['S',1.4]]),
 ['Rest both feet on the floor.'],
 ['Well done.']]},
'gentle-stretching':{name:'Gentle Stretching',front:1,view:[-20,-190,840],keys:{S:WF,O:OUT,F:{...OUT,circ:360},B:{...OUT,circ:-360}},
 loop:['S','O','F','S'],lines:[
 ['If your shoulders hurt, keep your arms lower. Stop if the pain grows.','S'],
 ['Stand straight, with your feet a little apart. You can also sit on a chair.'],
 ['Raise both arms to the sides, up to your shoulders.','O'],
 ['Make small circles forward with your arms, six times.'],
 ...count(6,[['O',0],['F',2.2]]),
 ['Lower your arms, and rest for a moment.','S'],
 ['Raise your arms again. Now make small circles backward, six times.','O'],
 ...count(6,[['O',0],['B',2.2]]),
 ['Slowly lower your arms, and breathe gently.','S'],
 ['Well done.']]},
'arm-raises':{name:'Arm Raises',front:1,bells:1,view:[-20,-255,880],keys:{S:{...WF,ra:{via:[296,152],to:[282,262]},la:{via:[504,152],to:[518,262]}},H:{...WF,ra:{via:[284,150],to:[290,40]},la:{via:[516,150],to:[510,40]}},U:{...WF,ra:{to:[312,-166],b:'l'},la:{to:[488,-166],b:'r'}}},
 loop:['S','H','U','H','U','H','S'],lines:[
 ['If your shoulders or neck hurt, do not lift your arms high. Stop if the pain grows.','S'],
 ['Stand straight, with your feet a little apart. You can also sit on a chair.'],
 ['Hold two light dumbbells, or two small water bottles. Empty hands are fine too.'],
 ['Bend your elbows, and bring your hands up to your shoulders.','H'],
 ['Breathe out, and slowly raise both arms up.','U'],
 ['Breathe in, and bring your hands back to your shoulders.','H'],
 ['Now do it eight times with me.'],
 ...count(8,[['U',1.6],['H',1.6]]),
 ['Slowly lower your arms, and rest.','S'],
 ['Well done.']]},
'marching-in-place':{name:'Marching in Place',view:[10,-150,790],keys:{S:S0,K:{...S0,rl:{via:[556,302],to:[540,466],f:14},ra:{to:[322,212],b:'l'},la:{to:[508,120],b:'d'}}},
 loop:['S','K','S','~K','S'],lines:[
 ['Stand near a wall or a chair, and hold it if you feel unsteady. If your knees or hips hurt, lift your feet only a little.','S'],
 ['Stand straight, and look ahead.'],
 ['Lift your right knee, only as high as is easy for you, and put the foot down.',[['K',2],['S',1.6]]],
 ['Now lift your left knee, and put the foot down.',[['~K',2],['S',1.6]]],
 ['Swing your arms, as you do when you walk.',[['K',1],['S',.8],['~K',1],['S',.8]]],
 ['Now do it ten times with me. Each time, lift the right knee, and then the left knee.'],
 ...count(10,[['K',.8],['S',.7],['~K',.8],['S',.7]]),
 ['Stop, and stand still. Breathe gently.'],
 ['Well done.']]},
'chair-squats':{name:'Chair Squats',prop:chair(222),view:[40,-110,760],keys:{S:SQ,A:{...SQ,ra:{to:[672,70],x:1},la:{to:[680,66],x:1}},
 D:{...SQ,h:[306,412],t:-60,n:-72,rl:{to:[438,578],f:12},ll:{to:[450,578],f:12},ra:{to:[632,238],x:1},la:{to:[640,234],x:1}}},
 loop:['S','A','D','A','D','A','S'],lines:[
 ['If your knees or hips hurt, go down only a little. If you feel dizzy, sit down and rest.','S'],
 ['Put a strong chair against a wall, so that it does not slide.'],
 ['Stand in front of the chair, with your feet a little apart.'],
 ['Stretch both arms forward, to keep your balance.','A'],
 ['Push your hips back, and slowly go down, until you just touch the seat.',[['D',3]]],
 ['Press your feet down, and stand up again.','A'],
 ['Now do it eight times with me. Do not hold your breath.'],
 ...count(8,[['D',2],['A',1.7]]),
 ['Lower your arms, and rest.','S'],
 ['Well done.']]},
'leg-lifts':{name:'Leg Lifts',view:[-20,0,840],keys:(()=>{const U={...SL,ll:{to:[688,398],x:1,f:-80,fl:26}},m=k=>({...k,flip:-1});return{S:SU,L:SL,U,S2:m(SU),L2:m(SL),U2:m(U)}})(),
 loop:['S','L','U','L','U','L','S'],lines:[
 ['If your hips or back hurt, or you had a hip operation, ask your doctor before you do this.','S'],
 ['Sit on a mat, and slowly lie down on your right side. Rest on your right elbow.',[['L',3]]],
 ['Keep both legs straight, one on top of the other.'],
 ['Slowly lift your left leg, and bring it down. It does not have to go high.',['U','L']],
 ['Now do it six times with me.'],
 ...count(6,[['U',1.6],['L',1.6]]),
 ['Slowly sit up, and turn to the other side.',['S',['S2',1.4]]],
 ['Lie down on your left side. Now lift your right leg, six times.',[['L2',3]]],
 ...count(6,[['U2',1.6],['L2',1.6]]),
 ['Slowly sit up, and rest.',['S2']],
 ['Well done.']]}
};
