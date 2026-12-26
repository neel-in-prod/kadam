const R=Math.PI/180,T1=165,T2=165,A1=119,A2=119,TL=190,G=578;
const lp=(a,b,k)=>a+(b-a)*k,la=(a,b,k)=>{let d=((b-a+540)%360+360)%360-180;return a+d*k},pol=(p,a,l)=>[p[0]+l*Math.cos(a*R),p[1]+l*Math.sin(a*R)],dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),ang=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0])/R;
const LIMB=['rl','ll','ra','la'];
function origins(o,front){const H=o.h,Sh=pol(H,o.t,TL),u=[Math.cos(o.t*R),Math.sin(o.t*R)];
 if(front){const p=[u[1],-u[0]],w=o.sw;return{Sh,rl:[H[0]-24,H[1]],ll:[H[0]+24,H[1]],ra:[Sh[0]+p[0]*w,Sh[1]+p[1]*w],la:[Sh[0]-p[0]*w,Sh[1]-p[1]*w]}}
 return{Sh,rl:H,ll:[H[0]+6,H[1]-2],ra:[Sh[0],Sh[1]+2],la:[Sh[0]+8,Sh[1]-3]}}
function ik(o,to,l1,l2,pick){const d=dist(o,to);if(d>=l1+l2-.5){const m=[lp(o[0],to[0],l1/(l1+l2)),lp(o[1],to[1],l1/(l1+l2))];return m}
 const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a)),u=[(to[0]-o[0])/d,(to[1]-o[1])/d],b=[o[0]+u[0]*a,o[1]+u[1]*a];
 const c=[[b[0]-u[1]*h,b[1]+u[0]*h],[b[0]+u[1]*h,b[1]-u[0]*h]];return pick(c[0])<=pick(c[1])?c[0]:c[1]}
const PK={u:p=>p[1],d:p=>-p[1],l:p=>p[0],r:p=>-p[0]};
const warn=[];
function resolve(k,front,name){const o={h:k.h,t:k.t??-90,bow:k.bow||0,n:k.n??k.t??-90,nl:k.nl||84,r:k.r||0,sw:k.sw??50,m:k.m||0,wrap:k.wrap||0,glow:k.glow??-1,flip:k.flip??1,circ:k.circ||0};const O=origins(o,front);
 for(const L of LIMB){const s=k[L],leg=L[1]=='l',q=s.s||1,l1=(leg?T1:A1)*q,l2=(leg?T2:A2)*q;const j=s.via||(s.x?lerpP(O[L],s.to,.5):0)||ik(O[L],s.to,l1,l2,PK[s.b||(leg?'r':'l')]);
  if(dist(O[L],s.to)>(l1+l2)*1.05&&!s.via)warn.push(`${name}.${L} stretched ${(dist(O[L],s.to)/(l1+l2)).toFixed(2)}`);
  o[L]={a1:ang(O[L],j),l1:dist(O[L],j),a2:ang(j,s.to),l2:dist(j,s.to),f:s.f??0,fl:s.fl||46,to:s.to}}
 return o}
function mix(A,B,k,front){const o={h:[lp(A.h[0],B.h[0],k),lp(A.h[1],B.h[1],k)],t:la(A.t,B.t,k),n:la(A.n,B.n,k),r:la(A.r,B.r,k)};for(const x of['bow','nl','sw','m','wrap','glow','flip','circ'])o[x]=lp(A[x],B[x],k);if(A.glow<0||B.glow<0)o.glow=-1;
 const O=origins(o,front);o.O=O;
 for(const L of LIMB){const a=A[L],b=B[L],l1=lp(a.l1,b.l1,k),l2=lp(a.l2,b.l2,k);let a1=la(a.a1,b.a1,k),a2=la(a.a2,b.a2,k);
  if(!front&&L[1]=='a'){const w=(v,lo)=>((v-lo)%360+720)%360+lo,q=z=>[w(z.a1-(z===a?A.t:B.t),-60),w(z.a2-z.a1,-200)],x=q(a),y=q(b);a1=o.t+lp(x[0],y[0],k);a2=a1+lp(x[1],y[1],k)}
  let j=pol(O[L],a1,l1),e=pol(j,a2,l2),pin=dist(a.to,b.to)<4;
  const fl=L[1]=='l'?G:590;if(pin)e=[lp(a.to[0],b.to[0],k),lp(a.to[1],b.to[1],k)];else if(e[1]>fl){e=[e[0],fl];pin=1}
  if(pin){const g=j;j=ik(O[L],e,l1,l2,p=>dist(p,g))}
  if(j[1]>G+4)j=[j[0],G+4];
  if(o.circ&&L[1]=='a'){const c=o.circ*R;e=[e[0]+(L=='la'?1:-1)*20*(Math.cos(c)-1),e[1]-38*Math.sin(c)];j=lerpP(O[L],e,.5)}
  o[L]={o:O[L],j,e,f:la(a.f,b.f,k),fl:lp(a.fl,b.fl,k)}}
 return o}
const swapKey=(k,front)=>{const o={...k,rl:k.ll,ll:k.rl,ra:k.la,la:k.ra,wrap:-(k.wrap||0)};if(!front)return o;const X=p=>p&&[800-p[0],p[1]],F={l:'r',r:'l',u:'u',d:'d'};
 o.h=X(k.h);o.t=-180-(k.t??-90);o.n=-180-(k.n??k.t??-90);o.r=-(k.r||0);for(const L of LIMB){const s=o[L];o[L]={...s,to:X(s.to),via:X(s.via),b:F[s.b||(L[1]=='l'?'r':'l')],f:180-(s.f??0)}}return o};
const C={skin:'#A86B45',skin2:'#8A5636',k:'#B5452F',k2:'#A23C28',k3:'#8E3322',s:'#3E7C7B',s2:'#2F6463',hair:'#3A322E',gold:'#E9B44C',ink:'#2A1B12'};
const f=p=>p[0].toFixed(1)+' '+p[1].toFixed(1);
function leg(l,far,cut){const c=far?C.s2:C.s,sk=far?C.skin2:C.skin,t=pol(l.e,l.f,l.fl);let s='';
 if(cut!='thigh')s+=`<path d="M${f(l.e)}L${f(t)}" stroke="${sk}" stroke-width="22"/><path d="M${f(l.j)}L${f(l.e)}" stroke="${c}" stroke-width="42"/>`;
 if(cut!='shin')s+=`<path d="M${f(l.o)}L${f(l.j)}" stroke="${c}" stroke-width="58"/>`;return s}
function skirt(l,far){const e=[lp(l.o[0],l.j[0],.45),lp(l.o[1],l.j[1],.45)],a=ang(l.o,l.j)+90,g=[lp(l.o[0],l.j[0],.58),lp(l.o[1],l.j[1],.58)],d=dist(l.o,l.j);
 return `<path d="M${f(l.o)}L${f(e)}" stroke="${far?C.k2:C.k}" stroke-width="66"/>`+(far||d<70?'':`<path d="M${f(pol(g,a,28))}L${f(pol(g,a,-28))}" stroke="${C.gold}" stroke-width="5"/>`)}
function arm(l,far){const sk=far?C.skin2:C.skin,c=[lp(l.o[0],l.j[0],.8),lp(l.o[1],l.j[1],.8)];return `<path d="M${f(l.j)}L${f(l.e)}" stroke="${sk}" stroke-width="25"/><path d="M${f(l.o)}L${f(l.j)}" stroke="${sk}" stroke-width="31"/><path d="M${f(l.o)}L${f(c)}" stroke="${far?C.k3:C.k2}" stroke-width="41"/><circle cx="${l.e[0]}" cy="${l.e[1]}" r="16" fill="${sk}"/>`}
function headSide(m,bun){return (bun?`<circle cx="-44" cy="-4" r="19" fill="${C.hair}"/>`:'')+`<path d="M-8 -43C22 -45 38 -26 38 -8L49 7Q50 12 40 13L39 22Q38 ${38+10*m} 18 ${39+10*m}L-8 34Z" fill="${C.skin}"/><path d="M30 -30C18 -52 -20 -52 -36 -28C-48 -6 -40 24 -20 36C-10 24 -8 8 -4 -4C8 -10 22 -18 30 -30Z" fill="${C.hair}"/><path d="M-30 -26C-24 -36 -12 -42 0 -43" stroke="#8D857D" stroke-width="3.5" fill="none"/><path d="M20 -1Q26 4 32 0" stroke="${C.ink}" stroke-width="3.2" fill="none"/><path d="M18 -11Q26 -15 33 -11" stroke="${C.ink}" stroke-width="3" fill="none"/>`+(m>.05?`<ellipse cx="32" cy="27" rx="${8*m}" ry="${9*m}" fill="#5A1F1A"/><path d="M31 28Q${31+16*m} ${26+4*m} ${31+17*m} ${28+20*m}" stroke="#D9606A" stroke-width="${10*m}" fill="none"/>`:`<path d="M27 24Q32 27 37 23" stroke="#6E2F22" stroke-width="3.2" fill="none"/>`)+`<circle cx="-4" cy="12" r="7" fill="${C.skin2}"/><circle cx="-3" cy="21" r="3.6" fill="${C.gold}"/>`}
const headFront=()=>`<circle cx="0" cy="-50" r="20" fill="${C.hair}"/><ellipse cx="0" cy="-6" rx="42" ry="44" fill="${C.hair}"/><circle cx="-37" cy="6" r="7" fill="${C.skin2}"/><circle cx="37" cy="6" r="7" fill="${C.skin2}"/><path d="M-35 -8C-30 -26 -10 -30 0 -36C10 -30 30 -26 35 -8C37 18 22 42 0 42C-22 42 -37 18 -35 -8Z" fill="${C.skin}"/><path d="M-22 0Q-15 5 -8 0M8 0Q15 5 22 0M-23 -10Q-15 -14 -8 -10M8 -10Q15 -14 23 -10" stroke="${C.ink}" stroke-width="3" fill="none"/><path d="M0 4L-3 15L3 16" stroke="${C.skin2}" stroke-width="3" fill="none"/><path d="M-10 26Q0 32 10 26" stroke="#6E2F22" stroke-width="3.4" fill="none"/><circle cx="0" cy="-16" r="3.4" fill="#8E1F1F"/><circle cx="-38" cy="16" r="3.6" fill="${C.gold}"/><circle cx="38" cy="16" r="3.6" fill="${C.gold}"/>`;
const bell=p=>`<path d="M${p[0]-24} ${p[1]}h48" stroke="#4A4F55" stroke-width="9"/><path d="M${p[0]-27} ${p[1]-13}v26M${p[0]+27} ${p[1]-13}v26" stroke="#2F6463" stroke-width="17"/>`;
function draw(o,P,b){const front=P.front,H=o.h,O=o.O,Sh=[O.Sh[0],O.Sh[1]];const [vx,vy,vw]=P.view;
 const a=o.t*R,n=[Math.sin(a),-Math.cos(a)],bw=o.bow,mid=[(H[0]+Sh[0])/2+n[0]*bw*2,(H[1]+Sh[1])/2+n[1]*bw*2],hd=pol(Sh,o.n,o.nl);
 const torso=front?`<path d="M${f([H[0]-22,H[1]])}L${f([H[0]+22,H[1]])}L${f(lerpP(O.la,Sh,.25))}L${f(lerpP(O.ra,Sh,.25))}Z" fill="${C.k}" stroke="${C.k}" stroke-width="${40+3*b}"/>`:`<path d="M${f(H)}Q${f(mid)} ${f(Sh)}" fill="none" stroke="${C.k}" stroke-width="${76+5*b}"/>`;
 const head=`<path d="M${f(Sh)}L${f(hd)}" stroke="${C.skin}" stroke-width="32"/><g stroke-linecap="round" transform="translate(${f(hd)}) rotate(${o.r.toFixed(1)})">${front?headFront():headSide(o.m,P.bun!==0)}</g>`;
 let z;
 if(front){const w=o.wrap;z= w>.5?leg(o.ll,1,'shin')+leg(o.rl)+leg(o.ll,0,'thigh'):w<-.5?leg(o.rl,1,'shin')+leg(o.ll)+leg(o.rl,0,'thigh'):P.sit?leg(o.ll)+leg(o.rl):leg(o.rl)+leg(o.ll);
  z+=skirt(o.rl)+skirt(o.ll)+torso+head+(P.laTop&&o.t!=-90&&o.t<-90?arm(o.ra)+arm(o.la):arm(o.la)+arm(o.ra))}
 else z=arm(o.la,1)+leg(o.ll,1)+(P.headBack?head:'')+skirt(o.ll,1)+leg(o.rl)+(P.headBack?'':head)+torso+skirt(o.rl)+arm(o.ra);
 if(P.bells)z+=bell(o.la.e)+bell(o.ra.e);
 if(o.flip!=1)z=`<g transform="translate(400) scale(${o.flip.toFixed(3)} 1) translate(-400)">${z}</g>`;
 z=(P.prop||'')+z;
 const gx=vx+vw*.06,gw=vw*.88;let gl='';
 if(o.glow>=0){const x=lp(P.glow[0],P.glow[1],o.glow);gl=`<ellipse cx="${x}" cy="555" rx="62" ry="62" fill="${C.gold}" opacity="${(.42*Math.min(1,Math.min(o.glow,1-o.glow)*8)).toFixed(2)}"/>`}
 const s=document.getElementById('s');s.setAttribute('viewBox',`${vx} ${vy} ${vw} ${vw}`);
 s.innerHTML=`<rect x="${vx}" y="${vy}" width="${vw}" height="${vw}" fill="#FFF8EB"/><ellipse cx="${vx+vw/2}" cy="${vy+vw*.48}" rx="${vw*.42}" ry="${vw*.4}" fill="#FAEED6"/><rect x="${gx}" y="598" width="${gw}" height="${22*vw/720}" rx="${11*vw/720}" fill="#14532D"/><rect x="${gx}" y="598" width="${gw}" height="${7*vw/720}" rx="3.5" fill="#2F7A4B"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${z}</g>${gl}`}
const lerpP=(p,q,k)=>[lp(p[0],q[0],k),lp(p[1],q[1],k)];
const E5=k=>k<=0?0:k>=1?1:k*k*k*(k*(6*k-15)+10);
const cache={};
function key(P,n){return cache[P.id+n]??=resolve(n[0]=='~'?swapKey(P.keys[n.slice(1)],P.front):P.keys[n],P.front,P.id+'/'+n)}
function show(id,a,b,k,br){const P=POSES[id];P.id=id;const A=key(P,a),B=key(P,b);const o=mix(A,B,E5(k),P.front);o.n=o.n;const bb=br||0;if(bb&&!P.lie){const d=2.5*bb;o.O.Sh=[o.O.Sh[0]+d*Math.cos(o.t*R),o.O.Sh[1]+d*Math.sin(o.t*R)]}draw(o,P,bb)}
