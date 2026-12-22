{const q=document.querySelector('form'),b=q.querySelector('.btn'),er=q.querySelector('.err'),ok=document.querySelector('.done')
// הפניות נשמרות בטופס Google של תלמידהון. Google לא מחזיר אישור קריא, ולכן רק תקלת רשת מזוהה כאן
const to='https://docs.google.com/forms/d/e/1FAIpQLSdlf0vLUxtYwZW-JiGOj6NvcQrOMJJM-Ch_DgI62kJrr4-55w/formResponse'
const [t,m]=q.querySelectorAll('.two input'),F=[[t,'מספר טלפון לא תקין',v=>/^(0[2-9]\d{7,8}|\+\d{8,15}|1[5789]00\d{6}|\*\d{3,5})$/.test(v.replace(/[\s()-]/g,''))],[m,'כתובת מייל לא תקינה',v=>/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v)]]
const good=()=>F.every(([x,,f])=>!x.value.trim()||f(x.value.trim()))&&F.some(([x])=>x.value.trim())
// שגיאה מופיעה רק כשיש טקסט, אחרי הפסקה קצרה בהקלדה או ביציאה מהשדה, ונעלמת מיד כשמתקנים
for(const [x,msg,f] of F){let w;const show=()=>{const v=x.value.trim(),bad=!!v&&!f(v);x.setAttribute('aria-invalid',bad);x.nextElementSibling.textContent=bad?msg:''}
x.oninput=()=>{clearTimeout(w);b.disabled=!good();const v=x.value.trim();if(!v||f(v))show();else w=setTimeout(show,900)};x.onblur=()=>{clearTimeout(w);show()}}
b.disabled=!good()
q.onsubmit=async e=>{e.preventDefault();if(!good())return;er.hidden=true;b.disabled=true
try{await fetch(to,{method:'POST',mode:'no-cors',body:new URLSearchParams(new FormData(q))});q.style.visibility='hidden';ok.hidden=false;ok.focus({preventScroll:true});ok.scrollIntoView({block:'nearest',behavior:'smooth'})}
catch{er.hidden=false;b.disabled=false}}}
{
// הקווים מחושבים לפי גודל המסך: יוצאים מהספר ומגיעים עד לקצוות.
// לכל קו: מרחק ההתחלה מהמרכז, גובה, כמה מהדרך לקצה הוא עובר, וכיפופים [מיקום לאורך הקו, שינוי גובה]. המידות מהבאנר המקורי.
const W=[[216,-88,.7,[[.3,-14],[.58,-44]]],[197,-27,.86,[[.52,-35]]],[230,0,1.1,[]],[221,36,.79,[[.36,33]]],[209,88,.6,[[.26,27],[.52,44]]]]
const hero=document.querySelector('.hero'),stage=document.querySelector('.stage'),svg=document.querySelector('.wires'),ns='http://www.w3.org/2000/svg',els=[]
const add=(n,c,r)=>{const e=svg.appendChild(document.createElementNS(ns,n));e.setAttribute('class',c);e.style.setProperty('--r',r);if(n==='path')e.setAttribute('pathLength',1);return e}
for(const side of[-1,1])W.forEach((w,i)=>{const k=side<0?'c':'v',r=Math.random().toFixed(2);els.push([side,w,add('path',k+' base',r),add('path',k+' pulse',r),add('circle',k,r)])})
function lay(){const H=hero.clientWidth/2,bw=stage.offsetWidth,s=bw/386,cy=stage.offsetTop+bw*.7125/2,tight=H-216*s<170
for(const[side,[x0,y0,f,b],base,pulse,dot]of els){const a=x0*s-8,len=(H-a)*(tight?1.1:f),pts=[[a,cy+y0*s]];let y=cy+y0*s
for(const[t,dy]of b){const d=dy*s*(tight?.45:1),x=a+len*t;pts.push([x,y]);y+=d;pts.push([x+Math.abs(d),y])}
pts.push([a+len,y]);const d='M'+pts.map(([x,y])=>(H+side*x).toFixed(1)+' '+y.toFixed(1)).join('L')
base.setAttribute('d',d);pulse.setAttribute('d',d);dot.setAttribute('cx',H+side*(a+len+5));dot.setAttribute('cy',y);dot.setAttribute('r',5);dot.style.display=tight||f>1?'none':''}}
const bar=document.querySelector("header"),top=()=>bar.classList.toggle("top",scrollY<8);top();addEventListener("scroll",top,{passive:true});lay();new ResizeObserver(lay).observe(hero);// הכול נח אחרי 20 שניות בלי פעילות בדף, וגם כשהחלק העליון לא נראה
let seen=true,rest=false,idle;const upd=()=>hero.classList.toggle('off',!seen||rest),wake=()=>{clearTimeout(idle);idle=setTimeout(()=>{rest=true;upd()},20000);if(rest){rest=false;upd()}}
for(const t of['pointermove','pointerdown','scroll','keydown'])addEventListener(t,wake,{passive:true});wake();new IntersectionObserver(([e])=>{seen=e.isIntersecting;upd()}).observe(hero)
// נקודות האור: ארבע רצות במקביל, כל אחת בוחרת בכל פעם קו פנוי, מהירות והפסקה באקראי. הצד עם פחות נקודות מקבל עדיפות, כדי שלא יתרוקן.
const rnd=(a,b)=>a+Math.random()*(b-a),busy=new Set,calm=matchMedia('(prefers-reduced-motion:reduce)');let last
function run(){if(calm.matches||document.hidden||hero.classList.contains('off'))return setTimeout(run,600)
const n=q=>[...busy].filter(e=>e[0]===q).length,side=Math.sign(n(1)-n(-1))*-1||(Math.random()<.5?-1:1),free=els.filter(e=>e[0]===side&&!busy.has(e)&&e!==last),e=free[Math.random()*free.length|0]
busy.add(e);last=e
e[3].animate([{strokeDashoffset:.08,opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.88},{strokeDashoffset:-1.02,opacity:0}],{duration:rnd(1400,2500),easing:'cubic-bezier(.35,.2,.6,.9)'}).onfinish=()=>{busy.delete(e);setTimeout(run,rnd(100,900))}}
[650,rnd(800,1100),rnd(1200,1700),rnd(1800,2500)].forEach(t=>setTimeout(run,t))}
