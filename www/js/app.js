
/* ===== أدوات عامة والمكان ===== */
const $=i=>document.getElementById(i),el=(t,x,f)=>{const e=document.createElement(t);e.textContent=x;if(f)e.onclick=f;return e};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
setTimeout(()=>$("splash").style.display="none",1400);
let geo=load("geo",null),ci=load("city",0);
const place=()=>ci=="g"&&geo?["موقعي",geo[0],geo[1],Intl.DateTimeFormat().resolvedOptions().timeZone]:C[ci]||C[0];
function cities(){$("city").innerHTML=C.map((c,i)=>`<option value="${i}">${c[0]}</option>`).join("")+'<option value="g">📍 موقعي الحالي</option>';$("city").value=ci}
const R=Math.PI/180,sin=a=>Math.sin(a*R),cos=a=>Math.cos(a*R),tan=a=>Math.tan(a*R),fix=(a,b)=>((a%b)+b)%b;
const H=d=>new Date(+d+load("hadj",0)*864e5),hijriMonth=d=>+new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",{month:"numeric"}).format(H(d));
let dmode=load("dmode","h"),sel=load("mz",M[0]),db=null,lib=load("lib",[]),audio=null,ac=null,timer=0,token=0;
const files=Object.fromEntries(B);if(!files[sel]&&!load("names",[]).includes(sel))sel=M[0];
const ps=load("ps",{}),cfg=n=>({on:true,vol:100,off:0,mz:"",mode:"full",pre:10,pres:"a",dua:1,sil:0,iq:0,iqs:"audio/iq_makkah.mp3",...ps[n]});

/* ===== المواقيت ===== */
function computeTimes(off){
const [,lat,lng,tz]=place();
const day=new Intl.DateTimeFormat("en-CA",{timeZone:tz}).format(Date.now()+off*864e5);
const base=Date.parse(day+"T00:00:00Z"),d=base/864e5+.5-10957.5;
const g=357.529+.98560028*d,q=280.459+.98564736*d,L=q+1.915*sin(g)+.02*sin(2*g),e=23.439-36e-8*d;
const ra=Math.atan2(cos(e)*sin(L),cos(L))/R/15,dec=Math.asin(sin(e)*sin(L))/R;
const noon=12-lng/15-(fix(q/15-ra+12,24)-12);
const T=a=>Math.acos((-sin(a)-sin(lat)*sin(dec))/(cos(lat)*cos(dec)))/R/15;
const asr=-Math.atan(1/(1+tan(Math.abs(lat-dec))))/R;
const m=$("method").value,fa={eg:19.5,mk:18.5,mwl:18}[m],set=noon+T(.833);
const isha=m=="mk"?set+(hijriMonth(base)==9?2:1.5):noon+T(m=="eg"?17.5:17);
return [["الفجر",noon-T(fa)],["الشروق",noon-T(.833)],["الظهر",noon],["العصر",noon+T(asr)],["المغرب",set],["العشاء",isha]].map(([n,h])=>[n,base+Math.round(h*60)*6e4])}
const fmt=t=>new Intl.DateTimeFormat("ar-EG",{hour:"numeric",minute:"2-digit",timeZone:place()[3]}).format(t);
function qibla(){const [,a,b]=place(),k=21.4225,x=39.8262-b;return fix(Math.atan2(sin(x),cos(a)*tan(k)-sin(a)*cos(x))/R,360)}
const online={};
// مواقيت الإنترنت إن وجدت، ثم التصحيح اليدوي والتوقيت الصيفي
function times(off){
const t=computeTimes(off),[,a,b,tz]=place(),day=new Intl.DateTimeFormat("en-CA",{timeZone:tz}).format(Date.now()+off*864e5),m={eg:5,mk:4,mwl:3}[$("method").value],key=[day,a,b,m].join();
if(!(key in online)){online[key]=null;const [y,M2,d]=day.split("-");fetch(`https://api.aladhan.com/v1/timings/${d}-${M2}-${y}?latitude=${a}&longitude=${b}&method=${m}&iso8601=true&timezonestring=${tz}`).then(r=>r.json()).then(j=>{online[key]=["Fajr","Sunrise","Dhuhr","Asr","Maghrib","Isha"].map(n=>Date.parse(j.data.timings[n]));$("net").textContent="المواقيت من الإنترنت (AlAdhan)";schedule()}).catch(()=>{setTimeout(()=>delete online[key],60000);$("net").textContent="بدون إنترنت: المواقيت محسوبة على الجهاز"})}
return (online[key]?t.map((x,i)=>[x[0],online[key][i]]):t).map(x=>[x[0],x[1]+(cfg(x[0]).off+load("dst",0))*6e4])}

/* ===== التنقل بين الصفحات ===== */
cities();$("method").value=load("method","eg");
let cur="home",pname="الفجر";
const up={one:"prayers",libp:"set"};
function go(p){cur=p;document.querySelectorAll("section").forEach(s=>s.classList.toggle("show",s.id==p));scrollTo(0,0);$("back").hidden=p=="home";if(p=="set")refreshSettings()}
const back=el("button","‹ رجوع",()=>go(up[cur]||"home"));back.id="back";back.hidden=true;back.style.marginBottom="10px";document.body.prepend(back);
document.addEventListener("backbutton",e=>{e.preventDefault();cur=="home"?navigator.app?.exitApp():back.click()});
function refreshSettings(){xCard();salCard();fastCard()}
function openRamadan(){go("set");const c=$("ram");c.classList.remove("col");c.scrollIntoView()}

/* ===== تشغيل الصوت ===== */
const label=x=>x.replace(/\.mp3$/,"").replace(/_/g," ");
const FAV={"audio/fav_basit.mp3":"عبد الباسط عبد الصمد","audio/fav_basit_fajr.mp3":"عبد الباسط عبد الصمد - الفجر"},nice=k=>{if(FAV[k])return FAV[k];const a=k.match(/\((.*)\)/),n=k.split("(")[0].match(/ (\d+)\b/),hq=/HQ/.test(k)?" HQ":"";return a?a[1]+(n?" "+n[1]:"")+hq:k};
const URLS={};LIB.forEach(f=>URLS[label(f)]=RAW+encodeURIComponent(f));
const put=(k,b)=>{files[k]=b;try{db.transaction("a","readwrite").objectStore("a").put(b,k)}catch(e){}};
async function get(k){if(k.startsWith("audio/"))return (await fetch(k)).blob();let f=files[k];if(typeof f=="string"){const r=await fetch(f);f=files[k]=await r.blob()}if(!f&&URLS[k]){const r=await fetch(URLS[k]);if(!r.ok)throw 0;f=await r.blob();put(k,f)}return f}
function chime(){ac=ac||new AudioContext();ac.resume();[523,659,784].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.5;o.frequency.value=f;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.8);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.8)})}
const halt=()=>{token++;if(audio){audio.pause();audio=null}};
const speak=text=>{if(window.TTS)TTS.speak({text,locale:"ar-EG",rate:.9});else if(window.speechSynthesis){const u=new SpeechSynthesisUtterance(text);u.lang="ar-EG";speechSynthesis.speak(u)}};
async function sound(k,vol=100,short=false){halt();const my=token;if(k?.startsWith("tts:")){speak(k.slice(4));return}if(!k){chime();return}
try{const f=await get(k);if(my!=token)return;const a=audio=new Audio(URL.createObjectURL(f));a.volume=vol/100;await a.play();if(short)setTimeout(()=>{if(audio==a)halt()},20000)}catch(e){if(my==token){$("st").textContent="تعذر تشغيل الصوت: "+(e&&e.name||"تأكد من الإنترنت");chime()}}}
const preFile=(n,v)=>v=="a"||v=="b"?`audio/pre${P.indexOf(n)}${v}.mp3`:v;
const IQ=[["audio/iq_qad.mp3","قد قامت الصلاة (تسجيلك)"],["audio/iq_hayya.mp3","حي على الصلاة، حي على الفلاح (تسجيلك)"],...[["makkah","الحرم المكي"],["dosari","الدوسري"],["qatami","القطامي"],["hashem","هاشم"],["jihad","جهاد"]].map(([f,n])=>[`audio/iq_${f}.mp3`,"قد قامت الصلاة: "+n])];
const adhanSound=n=>{const c=cfg(n);if(c.mode!="note")sound(c.mz||sel,c.vol,c.mode=="short").then(()=>{if(+c.dua&&audio)audio.onended=()=>sound(DUAS[c.dua],c.vol)})};
function show(title,text){$("adhan").style.display="flex";$("at").textContent=title;$("ad").textContent=text;$("as").textContent="";clearInterval(timer);autoClose()}
// تقفل لوحدها بعد 15 ثانية من انتهاء الصوت (وبعد وقت الصمت لو مفعّل)
let autoT=0;function autoClose(){clearInterval(autoT);let idle=0;autoT=setInterval(()=>{const busy=(audio&&!audio.paused&&!audio.ended)||$("as").textContent.startsWith("وقت الصمت");idle=busy?0:idle+1;if(idle>=($("at").textContent.startsWith("معاينة")?5:15))$("stop").onclick()},1000)}
function fire(n,type){$("qa").pause();paintBg(load("bg",0));const c=cfg(n);if(type=="pre"){show("اقتربت صلاة "+n,"");sound(preFile(n,c.pres),c.vol)}else if(type=="iq"){show("إقامة صلاة "+n,"");sound(c.iqs,c.vol)}else{show("أذان "+n,"");adhanSound(n);
if(c.sil){const end=Date.now()+c.sil*6e4;timer=setInterval(()=>{const s=Math.max(0,Math.ceil((end-Date.now())/1000));$("as").textContent=s?`وقت الصمت ${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`:"انتهى وقت الصمت"},1000)}}}
$("stop").hidden=true;$("stop").style.display="none";$("adhan").onclick=()=>$("stop").onclick();
$("stop").onclick=()=>{halt();clearInterval(timer);clearInterval(autoT);$("adhan").style.display="none"};

/* ===== إعدادات الصلاة واختيار الأصوات ===== */
const opts=(i,list)=>{$(i).innerHTML="";list.forEach(([v,t])=>$(i).add(new Option(t,v)))};
const KEYS=["on","vol","off","mz","mode","pre","pres","dua","sil","iq","iqs"];
const mins=a=>a.map(m=>[m,m?m+" دقيقة":"بدون"]);
const searchBox=(ph)=>{const i=document.createElement("input"),d=el("div","");i.placeholder=ph;d.className="mini";return[i,d]};
const item=(t,on,f)=>{const b=el("button",t,f);if(on)b.className="on";return b};
const norm=t=>t.replace(/[\u064B-\u0652]/g,"").replace(/[أإآ]/g,"ا").toLowerCase(),ar=(a,b)=>a.localeCompare(b,"ar");
const [mq,ml]=searchBox("ابحث عن المؤذن"),pl=el("div","");pl.className="mini";
$("mz").style.display=$("pres").style.display="none";$("mz").after(mq,ml);$("pres").after(pl);
const isFajr=k=>/فجر|fajr|fagr/i.test(k);
function mzList(){ml.innerHTML="";const all=[...new Set([...Object.keys(files),...Object.keys(URLS)])].filter(k=>!k.startsWith("تنبيه")&&!k.startsWith("صوت ")&&!/audio\/(pre|iq_)/.test(k)&&norm(nice(k)).includes(norm(mq.value.trim()))).sort((a,b)=>ar(nice(a),nice(b)));
const cur2=cfg(pname).mz,pick=k=>{$("mz").value=k;$("mz").onchange().then(mzList)};
ml.append(item("المؤذن الافتراضي",!cur2,()=>pick("")));
const g=[["🌌 مؤذنو أذان الفجر",all.filter(isFajr)],["🕌 مؤذنو باقي الصلوات",all.filter(k=>!isFajr(k))]];if(pname!="الفجر")g.reverse();
const fv=Object.keys(FAV).filter(k=>norm(FAV[k]).includes(norm(mq.value.trim())));
if(fv.length){ml.append(el("h4","⭐ المفضلة"));fv.forEach(k=>ml.append(item("✓ "+FAV[k],k==cur2,()=>pick(k))))}
g.forEach(([h,l])=>{if(l.length){ml.append(el("h4",h));l.forEach(k=>ml.append(item((files[k]?"✓ ":"⬇ ")+nice(k),k==cur2,()=>pick(k))))}})}
const PRE=[...P.map((x,i)=>[`audio/pre${i}a.mp3`,"اقتربت صلاة "+x]),["tts:الصلاة خير من النوم","الصلاة خير من النوم"],...P.map((x,i)=>[`audio/pre${i}b.mp3`,"صلاة "+x+" بعد قليل"]),["","نغمة قصيرة"]];
let preOpen=false;
function preList(){pl.innerHTML="";const all=[...PRE,...Object.keys(files).filter(k=>k.startsWith("تنبيه ")).map(k=>[k,k])],v0=cfg(pname).pres,now=preFile(pname,v0),sl=$("pres");
all.forEach(([v,t])=>{if(![...sl.options].some(o=>o.value==v))sl.add(new Option(t,v));pl.append(item(t,v==now,()=>{ps[pname]={...cfg(pname),pres:v};save("ps",ps);sl.value=v;preOpen=false;shown="";schedule();preList();sound(v,cfg(pname).vol)}))});sl.value=v0;
if(!preOpen){const cur=pl.querySelector(".on")||pl.firstChild,head=item(cur.textContent+" ▾",true,()=>{preOpen=true;preList()});pl.innerHTML="";pl.append(head)}}
// مربع اختيار المؤذن: زر باسم المختار، وبالضغط يفتح البحث
const mzBox=el("div","");mzBox.className="drop";mq.before(mzBox);mzBox.append(mq,ml);ml.hidden=true;
const openList=()=>{ml.hidden=false;mzList()};mq.onfocus=mq.onclick=mq.oninput=openList;
const mzHead=el("button","",()=>{mzHead.hidden=true;mzBox.hidden=false;openList()});mzHead.className="on";mzHead.style.cssText="width:100%;margin:4px 0 12px;white-space:normal";mzBox.before(mzHead);
function showChosen(){const k=cfg(pname).mz,name=k?nice(k):"المؤذن الافتراضي";mq.value="";mq.placeholder="🔍 "+name+" — ابحث عن المؤذن";mzHead.textContent="🕌 "+name+" ▾";mzHead.hidden=false;mzBox.hidden=true}
ml.addEventListener("click",e=>{if(e.target.tagName=="BUTTON"){ml.hidden=true;mq.blur();setTimeout(showChosen)}});
function fill(){preOpen=false;const all=[...new Set([...Object.keys(files),...Object.keys(URLS)])],mark=k=>(files[k]?"✓ ":"⬇ ")+nice(k);
opts("mz",[["","المؤذن الافتراضي"],...Object.entries(FAV),...all.map(k=>[k,mark(k)])]);const mine=Object.keys(files).map(k=>[k,nice(k)]);opts("pres",[["a","بصوت: اقتربت صلاة "+pname],["b","بصوت: صلاة "+pname+" بعد قليل"],["","نغمة قصيرة"],...mine]);opts("iqs",[...IQ,["","نغمة قصيرة"],...mine]);
const c=cfg(pname);KEYS.forEach(k=>k=="on"?$(k).checked=c.on:$(k).value=c[k]);mzList();preList();showChosen()}
function openP(n){pname=n;$("tabs").innerHTML="";P.forEach(x=>$("tabs").append(Object.assign(el("button",x,()=>openP(x)),{className:x==n?"on":""})));$("st").textContent="";fill();go("one")}
opts("off",[-10,-5,-3,-2,-1,0,1,2,3,5,10].map(m=>[m,m?(m>0?"+":"")+m+" دقيقة":"بدون"]));opts("mode",[["full","الأذان كامل"],["short","مقطع قصير (20 ثانية)"],["note","إشعار فقط"]]);
opts("dua",["بدون","دعاء قصير","دعاء قصير - الشعراوي","دعاء طويل - الشعراوي"].map((t,i)=>[i,t]));opts("pre",mins([0,5,10,15,20,30]));opts("sil",mins([0,5,10,15,20,30]));opts("iq",mins([0,5,10,15,20,25]));
const keep=()=>{const o={};KEYS.forEach(k=>o[k]=k=="on"?$(k).checked:["mz","mode","pres","iqs"].includes(k)?$(k).value:+$(k).value);ps[pname]=o;save("ps",ps);shown="";schedule()};
KEYS.forEach(k=>$(k).onchange=keep);
$("mz").onchange=async()=>{keep();const k=$("mz").value;if(!k||files[k])return;$("st").textContent="جار تنزيل المؤذن…";try{await get(k);fill();$("st").textContent="تم التنزيل ✓"}catch(e){$("st").textContent="تعذر التنزيل، تأكد من الإنترنت ثم اختره مرة أخرى"}};
$("ptest").onclick=()=>{if(audio&&!audio.paused)halt();else{$("st").textContent="";sound(cfg(pname).mz||sel,cfg(pname).vol)}};
const tryIt=f=>{if(audio&&!audio.paused)halt();else sound(f,cfg(pname).vol)};$("tpre").onclick=()=>tryIt(preFile(pname,cfg(pname).pres));$("tiq").onclick=()=>tryIt(cfg(pname).iqs);
$("tdua").onclick=()=>{if(audio){halt();return}const v=+$("dua").value;if(v)sound(DUAS[v],+$("vol").value)};
const own=document.createElement("input");own.type="file";own.accept="audio/*";
const lb=el("label","أضف صوت التنبيه من جهازك لهذه الصلاة");lb.append(own);$("tpre").closest(".card").append(lb);
own.onchange=()=>{const f=own.files[0];if(!f)return;const k="تنبيه "+pname+": "+f.name.replace(/\.\w+$/,"");put(k,f);fill();$("pres").value=k;keep();own.value=""};

/* ===== الشاشة الرئيسية ===== */
let last=Date.now(),alerts=load("al",false),shown="";
function tick(){const now=Date.now(),t=times(0),all=[...times(-1),...t,...times(1)].filter(x=>x[0]!="الشروق"),nx=all.find(x=>x[1]>now);
if(alerts&&!window.RezkAdhan)all.forEach(x=>{const c=cfg(x[0]);if(!c.on)return;[["pre",c.pre&&x[1]-c.pre*6e4],["",x[1]],["iq",c.iq&&x[1]+c.iq*6e4]].forEach(([k,at])=>{if(at&&at>last&&at<=now&&now-at<6e4)fire(x[0],k)})});last=now;
const s=Math.floor((nx[1]-now)/1000),p=n=>String(n).padStart(2,"0");$("cd").textContent=p(s/3600|0)+":"+p((s/60|0)%60)+":"+p(s%60);$("np").textContent=nx[0];$("nt").textContent=fmt(nx[1]);$("wc").textContent="📍 "+place()[0];
showDate(now);
const key=t.map(x=>x[1]).join()+nx[1];if(key==shown)return;shown=key;$("strip").innerHTML="";$("list").innerHTML="";
const IC={"الفجر":"🌌","الشروق":"🌅","الظهر":"☀️","العصر":"🌤️","المغرب":"🌇","العشاء":"🌙"};
t.forEach(x=>{const c=el("div",""),cl=x[1]==nx[1]?"next":"";c.className=cl;c.append(el("div",x[0]),el("i",IC[x[0]]),el("b",fmt(x[1]).split(" ")[0]));$("strip").append(c);
if(x[0]=="الشروق")return;const b=el("button","",()=>openP(x[0]));b.className="pr "+cl;b.append(el("span",x[0]),el("span",fmt(x[1])+"  ⚙️"));$("list").append(b)})}
function showDate(now){const h=dmode=="h",p={};new Intl.DateTimeFormat(h?"ar-EG-u-ca-islamic-umalqura-nu-latn":"ar-EG-u-ca-gregory-nu-latn",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:place()[3]}).formatToParts(h?H(now):now).forEach(x=>p[x.type]=x.value);
p.weekday=new Intl.DateTimeFormat("ar-EG",{weekday:"long",timeZone:place()[3]}).format(now);
$("hijri").textContent=`${p.weekday} ${p.day} ${p.month} ${p.year} ${h?"هـ":"م"} ⇄`}
$("hijri").onclick=()=>{dmode=dmode=="h"?"g":"h";save("dmode",dmode);showDate(Date.now())};

/* ===== الجدولة والإعدادات العامة ===== */
let st=0;function schedule(){clearTimeout(st);st=setTimeout(()=>{if(window.RezkAdhan)nativeSchedule()},2000)}
const paint=()=>{$("alert").textContent=alerts?"تنبيه الأذان مفعّل ✓":"تشغيل تنبيه الأذان";$("alert").className=alerts?"on":""};
$("alert").onclick=()=>{alerts=!alerts;save("al",alerts);paint();schedule()};
const changed=()=>{shown="";last=Date.now();tick();schedule()};
$("city").onchange=e=>{const v=e.target.value;if(v!="g"){ci=+v;save("city",ci);changed();return}const no=()=>{$("net").textContent="تعذر تحديد الموقع";cities()};navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{geo=[p.coords.latitude,p.coords.longitude];ci="g";save("geo",geo);save("city",ci);changed()},no):no()};
$("method").onchange=e=>{save("method",e.target.value);changed()};
$("upd").onclick=()=>check(true);
// أيقونة التحديث: الموقع يعيد التحميل، والتطبيق يفحص وينزّل على طول
const update=()=>REPO.startsWith("__")?location.reload():check(true);
$("dst").value=load("dst",0);$("dst").onchange=()=>{save("dst",+$("dst").value);changed()};

/* ===== القبلة والتقويم ===== */
let head=0;
// سهم القبلة: ذهبي بوجهين، وفي رأسه الكعبة
const ARROW=`<svg viewBox="0 0 200 200"><defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset="1" stop-color="#d4a12f"/></linearGradient><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4a12f"/><stop offset="1" stop-color="#8a6212"/></linearGradient></defs>
<path d="M100 40 122 108 100 96Z" fill="url(#g2)"/><path d="M100 40 78 108 100 96Z" fill="url(#g1)"/>
<path d="M100 164 110 104 100 96Z" fill="#8a6212" opacity=".55"/><path d="M100 164 90 104 100 96Z" fill="#d4a12f" opacity=".55"/>
<circle cx="100" cy="100" r="9" fill="#fff6dc" stroke="#b8860b" stroke-width="3"/><circle cx="100" cy="100" r="3" fill="#8a6212"/>
<g><rect x="88" y="14" width="24" height="24" rx="2" fill="#111" stroke="#e8c268" stroke-width="1.5"/><path d="M88 21h24" stroke="#e8c268" stroke-width="3"/><rect x="102" y="27" width="6" height="11" fill="#e8c268"/></g></svg>`;
const TICKS=`<svg class="ticks" viewBox="0 0 200 200">${[...Array(72)].map((_,i)=>`<line x1="100" y1="5" x2="100" y2="${i%9?10:15}" stroke="#e8c268" stroke-width="${i%9?.8:2}" opacity="${i%9?.55:1}" transform="rotate(${i*5} 100 100)"/>`).join("")}<circle cx="100" cy="100" r="80" fill="none" stroke="#e8c268" stroke-width=".8" opacity=".35"/></svg>`;
/* ===== القبلة ===== */
// الانحراف المغناطيسي (شرقا) بالدرجات: البوصلة تقيس الشمال المغناطيسي والقبلة محسوبة من الشمال الحقيقي
const DECL={"المنصورة":4.8,"القاهرة":4.7,"الإسكندرية":4.8,"طنطا":4.8,"أسيوط":4.4,"أسوان":4,"مكة المكرمة":3.5,"الرياض":3.4,"دبي":2.3};
let sensed=false,roseA=0,arrowA=0,aligned=false;
const unwrap=(prev,to)=>prev+((to-prev)%360+540)%360-180;
$("dial").innerHTML=(()=>{let t="";for(let i=0;i<72;i++){const big=i%18==0,mid=i%9==0;t+=`<line x1="150" y1="14" x2="150" y2="${big?30:mid?26:21}" transform="rotate(${i*5} 150 150)" stroke="#e8c268" stroke-width="${big?3:mid?2:1}" opacity="${big||mid?1:.5}"/>`}
const n=[["ش",0],["ق",90],["ج",180],["غ",270]].map(([x,d])=>`<g transform="rotate(${d} 150 150)"><text x="150" y="50" text-anchor="middle" font-size="17" font-weight="bold" fill="${d?"#f5e6bd":"#ff7b6b"}">${x}</text></g>`).join("");
return`<svg viewBox="0 0 300 300" role="img" aria-label="اتجاه القبلة"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff0bd"/><stop offset="1" stop-color="#d9a62e"/></linearGradient><linearGradient id="g2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c8931f"/><stop offset="1" stop-color="#7d5a0e"/></linearGradient></defs>
<circle id="ring" cx="150" cy="150" r="144" fill="var(--card)" stroke="#e8c268" stroke-width="4"/><circle cx="150" cy="150" r="136" fill="none" stroke="#e8c268" opacity=".35"/>
<g opacity=".16" fill="none" stroke="#e8c268" stroke-width="1.5"><path d="M88 88h124v124H88z"/><path d="M88 88h124v124H88z" transform="rotate(45 150 150)"/><circle cx="150" cy="150" r="62"/><circle cx="150" cy="150" r="88"/></g>
<g id="rose">${t}${n}<g id="kaaba"><circle cx="150" cy="30" r="21" fill="#fff6da" stroke="#e8c268" stroke-width="2.5"/><path d="M137 24l13-6 13 6-13 5z" fill="#3a3a3a"/><path d="M137 24l13 5v15l-13-6z" fill="#111"/><path d="M163 24l-13 5v15l13-6z" fill="#262626"/><path d="M137 28l13 5 13-5v3.500l-13 5-13-5z" fill="#f0c14b"/><path d="M153 41v-7l5-2v7z" fill="#f0c14b"/></g></g>
<g id="arrow" stroke-linejoin="round">
<path d="M150 54L129 104L150 94z" fill="url(#g1)"/><path d="M150 54L171 104L150 94z" fill="url(#g2)"/>
<path d="M150 94L143 150H150z" fill="url(#g1)"/><path d="M150 94L157 150H150z" fill="url(#g2)"/>
<path d="M150 54L171 104L150 94L129 104z" fill="none" stroke="#fff3c4" stroke-width="1"/>
<path d="M146 150h8l-2 62h-4z" fill="url(#g2)"/>
<path d="M133 214a17 17 0 0 0 34 0a19 19 0 0 1-34 0z" fill="url(#g1)"/><circle cx="150" cy="214" r="4" fill="url(#g1)"/>
<circle cx="150" cy="150" r="19" fill="var(--card)" stroke="url(#g1)" stroke-width="4"/><path d="M150 138l3.500 8.500 8.500 3.500-8.500 3.500-3.500 8.500-3.500-8.500-8.500-3.500 8.500-3.500z" fill="#ffe7a0"/></g>
<path id="mark" d="M150 16L139 -6h22z" fill="#ffe7a0" stroke="#8a641a" stroke-width="1.5"/></svg>`})();
function needle(){const q=qibla();roseA=unwrap(roseA,-head);arrowA=unwrap(arrowA,q-head);
$("rose").style.transform=`rotate(${roseA}deg)`;$("arrow").style.transform=`rotate(${arrowA}deg)`;$("kaaba").setAttribute("transform",`rotate(${q} 150 150)`);
const off=((q-head)%360+540)%360-180,ok=sensed&&Math.abs(off)<=3;if(ok&&!aligned)navigator.vibrate?.(80);aligned=ok;$("dial").classList.toggle("ok",ok);
$("dt").textContent="القبلة";$("qt").innerHTML=`<b>${Math.round(q)}°</b><span>${ok?"✓ أنت الآن باتجاه القبلة":!sensed?"من الشمال، باتجاه عقارب الساعة":off>0?"لف يمين ↻":"لف شمال ↺"}</span>`}
const turn=e=>{const v=e.webkitCompassHeading??(e.absolute&&e.alpha!=null?360-e.alpha:null);if(v!=null){sensed=true;head=(v+(DECL[place()[0]]??0))%360;if(cur=="dir")needle()}};addEventListener("deviceorientationabsolute",turn);addEventListener("deviceorientation",turn);
let mo=new Date(new Date().getFullYear(),new Date().getMonth(),1,12);
const hj=(d,o)=>new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura",o).format(H(d));
const EV={"1/1":"رأس السنة الهجرية","10/1":"عيد الفطر","12/9":"يوم عرفة","12/10":"عيد الأضحى","9/1":"أول رمضان"};
function calendar(){$("mn").textContent=mo.toLocaleDateString("ar-EG",{month:"long",year:"numeric"});$("cal").innerHTML="";$("day").textContent="";["ح","ن","ث","ر","خ","ج","س"].forEach(x=>$("cal").append(el("div",x)));
for(let i=0;i<mo.getDay();i++)$("cal").append(el("div",""));const len=new Date(mo.getFullYear(),mo.getMonth()+1,0).getDate(),now=new Date();now.setHours(12,0,0,0);
for(let i=1;i<=len;i++){const d=new Date(mo.getFullYear(),mo.getMonth(),i,12),b=el("button",i,()=>{const [hd,hm]=new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",{month:"numeric",day:"numeric"}).formatToParts(H(d)).filter(p=>p.type=="day"||p.type=="month").sort(a=>a.type=="day"?-1:1).map(p=>p.value);const ev=EV[hm+"/"+hd];
$("day").textContent=hj(d,{day:"numeric",month:"long",year:"numeric"})+(ev?" - "+ev:"")+" | "+times(Math.round((d-now)/864e5)).map(x=>x[0]+" "+fmt(x[1])).join("، ")});b.append(el("small",hj(d,{day:"numeric"})));if(d.getTime()==now.getTime())b.className="on";$("cal").append(b)}}
$("prev").onclick=()=>{mo.setMonth(mo.getMonth()-1);calendar()};$("nxt").onclick=()=>{mo.setMonth(mo.getMonth()+1);calendar()};

/* ===== الأذكار والأدعية ===== */
const today=()=>new Date().toDateString(),doneList=()=>{const d=load("dz",{});return d.day==today()?d.list:[]};
const tools=el("div",""),sum=el("p",""),sq=document.createElement("input");sum.className="card";sq.placeholder="ابحث في الأذكار والأدعية";
tools.append(sum,sq,el("button","🌐 ابحث في النت",()=>{const u="https://www.google.com/search?hl=ar&q="+encodeURIComponent((sq.value.trim()+(isD?" دعاء":" أذكار")).trim());window.cordova?.InAppBrowser?cordova.InAppBrowser.open(u,"_blank","location=yes,hardwareback=yes"):window.open(u,"_blank")}));$("cats").before(tools);
let isD=false,opened="";
function azTiles(){const q=sq.value.trim(),plain=t=>norm(t.replace(/[\u0670\u0640]/g,""));$("cats").className="tiles";$("cats").innerHTML="";$("dhikr").innerHTML="";const dn=doneList();
sum.textContent="أذكار اليوم: "+["الصباح","المساء","النوم"].map(k=>(dn.includes(k)?"✅ ":"◯ ")+k).join("   ");
Object.keys(A).filter(k=>q?plain(k).includes(plain(q))||A[k].some(x=>plain(x[0]).includes(plain(q))):ADHKAR.has(k)!=isD).forEach(k=>$("cats").append(el("button",(dn.includes(k)?"✅ ":(IM[k]||"🤲")+" ")+k,()=>openCat(k))))}
function openCat(k){opened=k;$("cats").className="row";$("cats").innerHTML="";$("cats").append(el("button","‹ كل الأقسام",azTiles));$("dhikr").innerHTML="";let rest=A[k].length;
A[k].forEach(([x,n])=>{let left=n;const b=el("button","",()=>{if(!left)return;left--;navigator.vibrate?.(20);c.textContent=left?"المتبقي "+left:"تم ✓";if(!left){b.classList.add("done");if(!--rest){const d=doneList();if(!d.includes(k))d.push(k);save("dz",{day:today(),list:d})}}});
b.className="dk";const t=el("p",x),c=el("span","اضغط للعد، المتبقي "+n);c.className="mut";b.append(t,c);$("dhikr").append(b)});scrollTo(0,0)}
sq.oninput=azTiles;
function book(d){isD=d;sq.value="";go("az");document.querySelector("#az h1").textContent=d?"مكتبة الأدعية":"أذكار المسلم";azTiles()}

/* ===== أيقونات الرئيسية والمسبحة ===== */
[["🕌","الصلوات",()=>go("prayers")],["🌅","الأذكار",()=>book(false)],["🤲","الأدعية",()=>book(true)],["📿","المسبحة",()=>go("tas")],["🕋","القبلة",()=>{needle();go("dir")}],["🏮","أصوات رمضان",openRamadan],["📅","التقويم",()=>{calendar();go("cald")}],["⚙️","الإعدادات",()=>go("set")]].forEach(([i,n,f])=>{const b=el("button","",f);b.append(el("b",i),n);$("tiles").append(b)});
let n=load("n",0),total=load("total",0);const draw=()=>{$("bead").textContent=n;$("stat").textContent=`الدورات: ${Math.floor(n/$("goal").value)}، الإجمالي: ${total}`};
$("bead").onclick=()=>{n++;total++;navigator.vibrate?.(n%$("goal").value?20:[200]);save("n",n);save("total",total);draw()};$("reset").onclick=$("word").onchange=()=>{n=0;save("n",0);draw()};$("goal").onchange=draw;

/* ===== مكتبة المؤذنين ===== */
function list(){const q=$("q").value.trim().toLowerCase(),m=lib.filter(x=>label(x.name).toLowerCase().includes(q));$("lib").innerHTML="";$("ls").textContent=lib.length?`${m.length} أذان. اضغط للتنزيل والاختيار كمؤذن افتراضي`:"اتصل بالإنترنت لتحميل القائمة";
m.slice(0,q?250:25).forEach(x=>{const k=label(x.name),b=el("button",(files[k]?"✓ ":"⬇ ")+nice(k),async()=>{try{if(!files[k]){b.textContent="جار التنزيل…";const r=await fetch(URLS[k]||x.download_url);if(!r.ok)throw 0;put(k,await r.blob())}sel=k;save("mz",k);list()}catch(e){b.textContent="تعذر التنزيل: "+k}});b.className="dk"+(k==sel?" on":"");$("lib").append(b)})}
$("q").oninput=list;$("golib").onclick=()=>{list();go("libp")};
$("file").onchange=e=>{const f=e.target.files[0];if(!f)return;const k=label(f.name);put(k,f);sel=k;save("mz",k);list()};
try{const r=indexedDB.open("rezk",1);r.onupgradeneeded=()=>r.result.createObjectStore("a");r.onsuccess=()=>{db=r.result;db.transaction("a").objectStore("a").openCursor().onsuccess=e=>{const c=e.target.result;if(c){files[c.key]=c.value;c.continue()}}}}catch(e){}
fetch("https://api.github.com/repos/Kiwifu/adhan-mp3/contents").then(r=>r.json()).then(d=>{if(Array.isArray(d)){lib=d.filter(x=>x.name.endsWith(".mp3")).map(x=>({name:x.name,download_url:x.download_url}));save("lib",lib)}}).catch(()=>{});

/* ===== التحديثات ===== */
const newer=(a,b)=>a.localeCompare(b,undefined,{numeric:true})>0;
async function check(manual){$("ver").textContent=manual?"جاري الفحص…":"الإصدار "+VER;try{const r=await fetch(`https://api.github.com/repos/${REPO}/releases/latest`);if(!r.ok)throw 0;const j=await r.json(),v=String(j.tag_name).replace(/^v/,""),a=(j.assets||[]).find(x=>x.name.endsWith(".apk"));
if(a&&newer(v,VER)&&a.browser_download_url.startsWith(`https://github.com/${REPO}/`)){$("newv").hidden=false;$("newv").textContent="⬆️ تحديث جديد "+v+" - اضغط للتنزيل";$("newv").onclick=()=>window.open(a.browser_download_url,"_system");$("ver").textContent="يوجد تحديث "+v;if(manual){$("ver").textContent="جاري تنزيل "+v+"… بعد التنزيل افتح الملف ودوس تثبيت";$("newv").onclick()}}else if(manual)$("ver").textContent="أنت على أحدث إصدار "+VER}catch(e){if(manual)$("ver").textContent="تعذر فحص التحديثات"}}

/* ===== القرآن الكريم ===== */
const q=document.createElement("section");q.id="quran";q.innerHTML='<h1>القرآن الكريم</h1><p class="mut" id="qs"></p><audio id="qa" controls style="width:100%"></audio>';
$("home").after(q);const [qq,ql]=searchBox("ابحث عن القارئ أو السورة");$("qa").after(qq,ql);
let recs=load("recs",[]),suwar=load("suwar",[]),mo2=null,now2=0,rname="";
const api=async p=>(await fetch("https://mp3quran.net/api/v3/"+p+"?language=ar")).json();
function reciters(){mo2=null;ql.innerHTML="";recs.filter(r=>norm(r.name).includes(norm(qq.value.trim()))).sort((a,b)=>ar(a.name,b.name)).forEach(r=>r.moshaf.forEach(m=>ql.append(item(r.name+" — "+m.name,false,()=>{mo2=m;rname=r.name;qq.value="";surahs()}))))}
function surahs(){ql.innerHTML="";ql.append(el("button","‹ كل القراء",()=>{qq.value="";reciters()}));const have=mo2.surah_list.split(",").map(Number);
suwar.filter(s=>have.includes(s.id)&&norm(s.name).includes(norm(qq.value.trim()))).forEach(s=>ql.append(item(s.id+". سورة "+s.name,s.id==now2,()=>play(s.id))))}
// التلاوة لها حالتها: تصفح قارئ تاني أو الخروج من الصفحة ما يوقفش السورة اللي بعدها
let pm=null,pr="",tries=0;
function play(id){if(mo2){pm=mo2;pr=rname}tries=0;start(id);surahs()}
function start(id){halt();now2=id;const a=$("qa");a.src=pm.server+String(id).padStart(3,"0")+".mp3";a.play().catch(()=>{});$("qs").textContent=pr+" — سورة "+(suwar.find(s=>s.id==id)?.name||id)}
function nextSura(){const l=pm.surah_list.split(",").map(Number);start(l.find(x=>x>now2)??l[0]);if(mo2)surahs()}
$("qa").onended=()=>{if(pm){tries=0;nextSura()}};
// لو النت قطع: يعيد نفس السورة 3 مرات قبل ما يقف
$("qa").onerror=()=>{if(!pm)return;const id=now2;if(tries++<3)setTimeout(()=>{if(now2==id)start(id)},3000);else $("qs").textContent="تعذر التشغيل، تأكد من الإنترنت"};
$("qa").onplaying=()=>tries=0;
qq.oninput=()=>mo2?surahs():reciters();
async function openQuran(){go("quran");reciters();try{recs=(await api("reciters")).reciters;suwar=(await api("suwar")).suwar;save("recs",recs);save("suwar",suwar);$("qs").textContent=recs.length+" قارئ";if(!mo2)reciters()}catch(e){if(!recs.length)$("qs").textContent="تحتاج إنترنت لتحميل أسماء القراء"}}
const qb=el("button","",openQuran);qb.append(el("b","📖"),"القرآن");document.querySelector("#home .grid").prepend(qb);

/* ===== المصحف: صوتي / قراءة ===== */
const qaud=el("div",""),qread=el("div",""),qtabs=el("div","");qtabs.className="qtabs";
qaud.append($("qs"),$("qa"),qq,ql);q.append(qtabs,qaud,qread);
const [rq,rl]=searchBox("ابحث عن اسم السورة أو رقمها"),rv=el("div","");qread.append(rq,rl,rv);
const num=n=>n.toLocaleString("ar-EG",{useGrouping:false});
const bare=t=>norm(t.normalize("NFC")).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g,"").replace(/ٱ/g,"ا");
function qmode(m){save("qmode",m);qaud.hidden=m!="a";qread.hidden=m!="r";[...qtabs.children].forEach(b=>b.classList.toggle("on",b.dataset.m==m));if(m=="r")loadMushaf()}
[["a","🎧","صوتي"],["r","📖","قراءة"]].forEach(([m,i,t])=>{const b=el("button","",()=>qmode(m));b.dataset.m=m;b.append(el("b",i),t);qtabs.append(b)});
function loadMushaf(){if(window.MUSHAF&&window.PAGES)return rv.childNodes.length?null:index();rl.textContent="جاري فتح المصحف…";
const add=(name,src)=>window[name]?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
Promise.all([add("MUSHAF","js/mushaf.js"),add("PAGES","js/pages.js")]).then(index,()=>rl.textContent="تعذر فتح المصحف، اضغط قراءة مرة تانية")}
// رقم الصفحة التي تبدأ فيها السورة (أو تحتوي أول آية منها)
const pageOf=(s,a=1)=>{let p=0;while(p<PAGES.length-1&&(PAGES[p+1][0]<s||(PAGES[p+1][0]==s&&PAGES[p+1][1]<=a)))p++;return p+1};
const lastPage=()=>load("qpage",0)||(load("qlast",0)?pageOf(load("qlast",0)):0);
const gp=document.createElement("input");gp.type="number";gp.inputMode="numeric";gp.min=1;gp.max=604;gp.placeholder="اذهب إلى صفحة (1 - 604)";
gp.onchange=()=>{const n=Math.round(+gp.value);if(n>=1&&n<=604)readPage(n);gp.value=""};rq.before(gp);
function index(){if(!window.MUSHAF||!window.PAGES)return;rv.textContent="";rq.hidden=gp.hidden=false;rl.textContent="";const t=bare(rq.value.trim()),last=lastPage();
if(last&&!t)rl.append(item("↩ تابع القراءة: صفحة "+num(last),true,()=>readPage(last)));
MUSHAF.forEach(([n,v],i)=>{if(!t||bare(n).includes(t)||String(i+1)==t)rl.append(item((i+1)+". سورة "+n+" — صفحة "+num(pageOf(i+1)),false,()=>readPage(pageOf(i+1))))})}
const qbgs=[["p","ورقي"],["g","أخضر هادي"],["d","داكن"]];
function readPage(n){n=Math.min(604,Math.max(1,n));save("qpage",n);rl.textContent="";rv.textContent="";rq.hidden=gp.hidden=true;
const [s0,a0]=PAGES[n-1],[s1,a1]=PAGES[n]||[115,1];
const page=el("div","");page.className="mushaf";
const head=el("div","");head.className="phead";const names=[],body=el("div","");
for(let s=s0;s<=Math.min(s1,114);s++){const [name,v]=MUSHAF[s-1],from=s==s0?a0:1,to=s==s1?a1-1:v.length;if(to<from)continue;names.push(name);
if(from==1){body.append(el("h2","سورة "+name));if(s!=1&&s!=9){const b=el("p",MUSHAF[0][1][0]);b.className="basmala";body.append(b)}}
const p=el("p","");for(let a=from;a<=to;a++)p.append(v[a-1]+"\u00a0\u06dd"+num(a)+" ");body.append(p)}
head.append(el("span",names.join("، ")),el("span","الجزء "+num(JUZ.filter(([s,a])=>s<s0||(s==s0&&a<=a0)).length)));
const foot=el("div",num(n));foot.className="pnum";page.append(head,body,foot);
const size=d=>{const z=Math.min(2,Math.max(.9,load("qsize3",1.12)+d));save("qsize3",z);page.style.fontSize=z+"rem"};
const go2=m=>{readPage(m);rv.scrollIntoView()};
const bar=()=>{const r=el("div","");r.className="qbar";const pv=el("button","السابقة",()=>go2(n-1)),nx=el("button","التالية",()=>go2(n+1));pv.disabled=n==1;nx.disabled=n==604;r.append(pv,el("button","الفهرس",()=>{rq.value="";index();scrollTo(0,0)}),nx);return r};
const tools=el("div","");tools.className="qbar";
const paint=()=>{const k=load("qbg","p"),i=Math.max(0,qbgs.findIndex(x=>x[0]==k));page.dataset.bg=qbgs[i][0];bgb.textContent="🎨 "+qbgs[i][1];return i};
const bgb=el("button","",()=>{save("qbg",qbgs[(paint()+1)%3][0]);paint()});
tools.append(el("button","أ−",()=>size(-.1)),el("button","أ+",()=>size(.1)),bgb);paint();
// السحب مثل المصحف الورقي: لليمين = الصفحة التالية، لليسار = السابقة
let x=0,y=0;page.addEventListener("touchstart",e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
page.addEventListener("touchend",e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy)){const m=n+(dx>0?1:-1);if(m>=1&&m<=604)go2(m)}});
rv.append(bar(),tools,page,bar());size(0)}
rq.oninput=index;
qmode(load("qmode","a"));

/* ===== الطقس ===== */
const wx=el("div",""),say=el("button","🔊");say.id="say";say.setAttribute("aria-label","قراءة الطقس");wx.id="wx";$("hero").append(wx,say);
const sky=c=>c==0?"صافٍ":c<4?"غائم جزئياً":c<50?"شبورة":c<70?"ممطر":c<80?"ثلوج":c<95?"أمطار متفرقة":"عواصف رعدية";
let wtext="",wkey="",wat=0;
async function weather(){const [n,a,b]=place(),k=a+","+b;if(k==wkey&&Date.now()-wat<18e5)return;wkey=k;wat=Date.now();try{const c=(await(await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${a}&longitude=${b}&current=temperature_2m,relative_humidity_2m,weather_code`)).json()).current,t=Math.round(c.temperature_2m);wx.textContent=`🌡️ ${t}° · ${sky(c.weather_code)}`;wtext=`الطقس في ${n}: ${sky(c.weather_code)}، درجة الحرارة ${t}، والرطوبة ${c.relative_humidity_2m} بالمئة`}catch(e){wkey="";wx.textContent="الطقس غير متاح";wtext=""}}
say.onclick=()=>{const text=wtext||"الطقس غير متاح الآن";if(window.TTS)TTS.speak({text,locale:"ar-EG",rate:1}).then?.(()=>{},()=>alertText(text));else if(window.speechSynthesis){const u=new SpeechSynthesisUtterance(text);u.lang="ar-EG";speechSynthesis.speak(u)}else alertText(text)};
const alertText=t=>wx.textContent=t;
weather();setInterval(weather,6e4);

/* ===== خلفيات الأذان وسمات البرنامج ===== */
const bgs=el("div","");bgs.className="card";bgs.append(el("h3","خلفية الأذان"));
const scene=i=>{const [,a,c]=BG[i]||BG[0];return "data:image/svg+xml,"+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='720' height='1440' viewBox='0 0 400 800'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${c}'/></linearGradient></defs><path fill='url(#g)' d='M0 0h400v800H0z'/><g fill='#fff'>${[...Array(40)].map((_,k)=>`<circle cx='${k*97%400}' cy='${k*53%420}' r='${k%3*.5+.6}' opacity='.7'/>`).join("")}</g><circle cx='80' cy='120' r='62' fill='#fff' opacity='.15'/><circle cx='80' cy='120' r='46' fill='#f4f1e4'/><path fill='#000' opacity='.3' d='M0 590q110-70 220-20t180-30v260H0z'/><path fill='#000' opacity='.65' d='M280 640v-60h8v-110l7-22 7 22v110h12v-20q4-38 34-48l3-16 3 16q30 10 34 48v80z'/><path fill='#000' opacity='.85' d='M0 660q100-45 210-5t190-20v165H0z'/><g fill='#000'><path id='k' d='M40 648v-22l-4-2-2 22h-3l1-28q6-14 16-8 8-16 18 0 8 0 10-14l8-3 3 5-7 2q-2 20-14 20l1 28h-3l-4-24-14 2-2 22z'/><use href='#k' x='62' y='6'/></g></svg>`)};
const paintBg=i=>{if(!BG[i])i=Math.random()*BG.length|0;$("adhan").style.background=`url("${scene(i)}") center/cover no-repeat`;$("adhan").style.color="#fff";$("adhan").style.textShadow="0 2px 8px #000"};
[...BG.map((b,i)=>[i,b[0]]),[-1,"متغيرة كل أذان"]].forEach(([i,t])=>{const x=el("button",t,()=>{save("bg",i);show("معاينة: "+t,"");paintBg(i);changed()});x.style.cssText=i<0?"margin:4px;width:29%;height:130px":`margin:4px;width:29%;height:130px;color:#fff;font-size:.7rem;text-shadow:0 1px 4px #000;background:url("${scene(i)}") center/cover`;bgs.append(x)});$("set").append(bgs);
const bgFiles={};
async function nativeBg(i){if(bgFiles[i])return bgFiles[i];try{const m=new Image();m.src=scene(i);await m.decode();const k=document.createElement("canvas");k.width=720;k.height=1440;k.getContext("2d").drawImage(m,0,0,720,1440);return bgFiles[i]=await RezkAdhan.save("bg"+i+".jpg",k.toDataURL("image/jpeg",.85).split(",")[1])}catch(e){return""}}
function theme(i){const t=TH[i]||TH[0];["bg","card","ink","mut","brand","hot","line","h1c","h2c"].forEach((n,k)=>document.documentElement.style.setProperty("--"+n,t[k+1]));save("th",i)}
const tc=el("div","");tc.className="card";tc.append(el("h3","سمات البرنامج"));
TH.forEach((t,i)=>{const x=el("button",t[0],()=>theme(i));x.style.cssText=`margin:4px;width:46%;background:${t[2]};color:${t[3]};border:2px solid ${t[6]}`;tc.append(x)});$("set").append(tc);theme(load("th",0));
// المواقيت فوق الأيقونات
document.querySelector("#home .grid").before($("strip"));$("strip").style.marginTop="12px";

/* ===== المنبه الأصلي (Android) ===== */
const saved={};
async function nativeSound(k){if(!k)return"";if(k.startsWith("tts:"))return"";if(k.startsWith("audio/")){try{if((await fetch(k)).ok)return k}catch(e){}return""}if(saved[k])return saved[k];
try{const f=await get(k),b=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(",")[1]);r.onerror=no;r.readAsDataURL(f)});let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))|0;return saved[k]=await RezkAdhan.save("s"+(h>>>0)+".mp3",b)}catch(e){return sel.startsWith("audio/")?sel:B[0][1]}}
let planning=Promise.resolve();
function nativeSchedule(){planning=planning.then(async()=>{const l=[],bi=load("bg",0);
if(alerts)for(let d=0;d<10;d++){const t=times(d);for(let i=0;i<t.length;i++){const [n,at]=t[i],c=cfg(n);if(i==1||!c.on)continue;const bn=BG[bi]?bi:(d+i)%BG.length,bg=BG[bn],img=await nativeBg(bn);
const add=async(j,title,text,when,k,short)=>{if(when>Date.now())l.push({id:d*100+i*10+j,title,text,at:when,sound:k=="-"?"-":await nativeSound(k),vol:c.vol/100,short,c1:bg[1],c2:bg[2],img,say:k.startsWith("tts:")?k.slice(4):""})};
await add(1,"أذان "+n,"حان وقت الصلاة",at,c.mode=="note"?"-":c.mz||sel,c.mode=="short");
if(at>Date.now()&&c.mode!="note"&&DUAS[c.dua])l[l.length-1].next=DUAS[c.dua];
if(c.pre)await add(2,(preFile(n,c.pres)=="tts:الصلاة خير من النوم"?"الصلاة خير من النوم":"اقتربت صلاة "+n),"باقي "+c.pre+" دقيقة",at-c.pre*6e4,preFile(n,c.pres));
if(c.iq)await add(3,"إقامة صلاة "+n,"",at+c.iq*6e4,c.iqs)}}
const xn=BG[bi]?bi:0,ximg=await nativeBg(xn);
if(alerts)for(let d=0;d<10;d++)for(let j=0;j<XT.length;j++){const [key,title]=XT[j],c=xc(key),when=xTime(key,d);if(!c.on||when<=Date.now())continue;
l.push({id:d*100+90+j,title,text:"",at:when,sound:await nativeSound(c.snd),vol:1,c1:BG[xn][1],c2:BG[xn][2],img:ximg})}
fastingAlarms(l);ramadanAlarms(l);
const sc=sal();if(alerts&&sc.on){const busy=l.map(x=>x.at),snd=await nativeSound(sc.snd),step=sc.every*6e4;let count=0;
for(let at=Math.ceil(Date.now()/step)*step;count<150&&at<Date.now()+3*864e5;at+=step){const h=new Date(at).getHours();if(h<sc.from||h>=sc.to||busy.some(t=>Math.abs(t-at)<6e5))continue;
l.push({id:100000+count++,title:"صلِّ على محمد ﷺ",text:SAL,at,sound:snd,vol:1,quiet:true})}}
if(alerts){const r=new Date();r.setDate(r.getDate()+8);r.setHours(13,0,0,0);
l.push({id:300000,title:"افتح التطبيق لتجديد المواعيد",text:"حتى لا يتوقف الأذان والتنبيهات",at:+r,sound:"",vol:1,quiet:true,short:true})}
await RezkAdhan.schedule(l)}).catch(e=>console.log(e))}
document.addEventListener("deviceready",()=>{if(!window.RezkAdhan)return;if(alerts)RezkAdhan.setup();nativeSchedule()});
document.addEventListener("resume",()=>window.RezkAdhan&&nativeSchedule());
$("alert").addEventListener("click",()=>{if(alerts&&window.RezkAdhan)RezkAdhan.setup()});

/* ===== الشروق والضحى والقيام ===== */
const xs=load("xt",{}),REC={sh:"audio/duha.mp3",du:"audio/duha.mp3",qi:"audio/qiyam.mp3",th:"audio/qiyam.mp3"},xc=k=>{const c={on:false,min:20,...xs[k]};if(c.snd===undefined||c.snd=="tts"||c.snd=="audio/third.mp3"||(k=="sh"&&!c.snd))c.snd=REC[k];return c};
function xTime(k,d){const t=times(d);if(k=="th"){const mg=t[4][1];return mg+(times(d+1)[0][1]-mg)/3}if(k=="sh")return t[1][1];if(k=="du")return t[1][1]+xc("du").min*6e4;const m=times(d-1)[4][1];return m+(t[0][1]-m)*2/3}
function xCard(){xb.innerHTML="";xb.append(el("h3","الشروق والضحى والليل"));
XT.forEach(([k,title,say])=>{const c=xc(k),set=o=>{xs[k]={...xc(k),...o};save("xt",xs);if(o.on&&!alerts)$("alert").click();else schedule();xCard()};
const on=el("button",(c.on?"✅ ":"◯ ")+title+" — "+fmt(xTime(k,0)),()=>set({on:!c.on}));on.style.width="100%";xb.append(on);
if(k=="du"){const m=document.createElement("select");[15,20,30,45,60].forEach(v=>m.add(new Option("بعد الشروق بـ "+v+" دقيقة",v)));m.value=c.min;m.onchange=()=>set({min:+m.value});xb.append(m)}
const sn=document.createElement("select");sn.add(new Option(REC[k]?"تسجيل بصوت حقيقي":"نغمة قصيرة",REC[k]));Object.keys(files).filter(f=>f.startsWith("تنبيه ")).forEach(f=>sn.add(new Option(f,f)));sn.value=c.snd;sn.onchange=()=>set({snd:sn.value});
const up=document.createElement("input");up.type="file";up.accept="audio/*";up.onchange=()=>{const f=up.files[0];if(!f)return;const n="تنبيه "+title+": "+f.name.replace(/\.\w+$/,"");put(n,f);set({snd:n})};
xb.append(sn,el("button","▶ تجربة",()=>sound(c.snd,100)),el("p","أو أضف تسجيلا من جهازك:"),up)})}
const xb=el("div","");xb.className="card";$("set").append(xb);

/* ===== مربع الأدعية المتحرك ===== */
const tk=el("div","");tk.className="card tick";const tp=el("p","");tk.append(tp);document.querySelector("#home .grid").before(tk);
let di=Math.random()*99|0;
const nextDua=()=>{const SD=DU.filter(x=>x.length<80);tp.textContent=SD[di++%SD.length];tp.style.animation="none";void tp.offsetWidth;tp.style.animation=""};tk.onclick=nextDua;nextDua();setInterval(nextDua,9000);

/* ===== التسابيح والأدعية الصوتية ===== */
const au=document.createElement("section");au.id="aud";au.innerHTML='<h1 id="aut"></h1><p class="mut">▶ للاستماع. 📎 لإضافة ملف صوتي.</p><div id="aul"></div>';$("home").after(au);
const stopAll=()=>{halt();window.TTS?.speak({text:""});window.speechSynthesis?.cancel()};
function audioPage(title,id,list){go("aud");$("aut").textContent=title;const l=$("aul");l.innerHTML="";l.append(el("button","⏹ إيقاف",stopAll));
const mine=key=>sound(key,100).then(()=>{const a=audio;if(a)a.onended=()=>{if(audio!=a)return;const i=list.findIndex((x,n)=>key=="صوت "+id+" "+n);if(i<0)return;const n=list.findIndex((x,n)=>n>i&&files["صوت "+id+" "+n]);if(n>=0)mine("صوت "+id+" "+n)}});
const row=(label,key,text)=>{const d=el("div",""),up=document.createElement("input");d.className="row";up.type="file";up.accept="audio/*";up.hidden=true;
const play=el("button",(files[key]?"🔊 ":"▶ ")+label,()=>{stopAll();if(files[key])mine(key);else if(text)speak(text);else up.click()});play.style.flex="5";
up.onchange=()=>{const f=up.files[0];if(!f)return;put(key,f);audioPage(title,id,list)};d.append(play,el("button","📎",()=>up.click()),up);l.append(d)};
row("ملف صوتي كامل للقسم","صوت "+id+" كامل");list.forEach((x,n)=>row(x,"صوت "+id+" "+n,x))}
const grid=document.querySelector("#home .grid");
[["📿","تسابيح صوتية",()=>hisn("تسابيح صوتية",true,"tas",TAS)],["🎧","أدعية صوتية",()=>hisn("أدعية صوتية",false,"dua",DU)]].forEach(([i,t,f])=>{const b=el("button","",f);b.append(el("b",i),t);grid.append(b)});
let HS=null,hp=null;
const hstop=()=>{if(hp){hp.pause();hp=null}};
// بيكمّل لوحده، ولما المقطع الأخير يخلص ينادي done
function hplay(list,n,done){stopAll();hstop();const a=hp=new Audio(list[n][1]);a.onended=()=>{if(hp!=a)return;if(n+1<list.length)hplay(list,n+1,done);else done?.()};a.play().catch(()=>$("aut").textContent="تعذر التشغيل، تأكد من الإنترنت")}
async function hisn(title,tas,id,mine){go("aud");$("aut").textContent=title;const l=$("aul");l.innerHTML="جار التحميل…";
try{HS=HS||await(await fetch("hisn.json")).json()}catch(e){HS=null}
const cats=(HS||[]).filter(c=>!tas||/تسبيح|استغفار|يسبح/.test(norm(c.t)));
if(tas&&cats.length)cats.unshift({t:"📿 التسبيح الكامل",l:cats.flatMap(c=>c.l),all:true});
const [q,box]=[document.createElement("input"),el("div","")];q.placeholder="ابحث في الأقسام";
const home=()=>{hstop();box.innerHTML="";cats.filter(c=>norm(c.t).includes(norm(q.value.trim()))).forEach(c=>box.append(el("button",c.t,()=>open1(c))))};
// لما القسم يخلص يفتح اللي بعده ويكمّل ("التسبيح الكامل" جامع كل الأقسام فبيقف في آخره)
const play1=(c,n)=>hplay(c.l,n,()=>{const next=cats[cats.indexOf(c)+1];if(next&&!c.all){open1(next);play1(next,0)}});
const open1=c=>{box.innerHTML="";box.append(el("button","‹ كل الأقسام",home),el("button","▶ تشغيل الكل",()=>play1(c,0)),el("button","⏹ إيقاف",hstop));c.l.forEach((x,n)=>{const b=el("button","",()=>play1(c,n));b.className="dk";b.append(el("p",x[0]),el("span","▶ استمع"));box.append(b)})};
box.className="hs";q.oninput=home;l.innerHTML="";l.append(el("p",cats.length?"القراءة: حمد الدريهم، من موقع حصن المسلم. التشغيل يحتاج إنترنت.":"قائمة التسجيلات غير متاحة في هذا البناء."),q,box,el("button","🎙 تسجيلاتي",()=>audioPage(title,id,mine)));home()}
document.addEventListener("backbutton",hstop);$("back").addEventListener("click",hstop);

/* ===== منبه الصلاة على النبي ===== */
const sal=()=>{const c={on:false,every:60,from:8,to:22,snd:"audio/salawat.mp3",...load("sal",{})};if(c.snd=="tts")c.snd="audio/salawat.mp3";return c};
const sb=el("div","");sb.className="card";$("set").append(sb);
function salCard(){const c=sal(),set=o=>{save("sal",{...sal(),...o});if(o.on&&!alerts)$("alert").click();else schedule();salCard()};sb.innerHTML="";
sb.append(el("h3","منبه صلِّ على محمد ﷺ"),el("button",c.on?"✅ مفعّل":"◯ تشغيل المنبه",()=>set({on:!c.on})));
const pick=(label,k,list)=>{const m=document.createElement("select");list.forEach(([v,t])=>m.add(new Option(t,v)));m.value=c[k];m.onchange=()=>set({[k]:k=="snd"?m.value:+m.value});sb.append(el("p",label),m)};
pick("كل","every",[15,30,60,120,180].map(v=>[v,v+" دقيقة"]));
const hours=[...Array(25).keys()].map(h=>[h,h+":00"]);pick("من الساعة","from",hours);pick("إلى الساعة","to",hours);
pick("الصوت","snd",[["audio/salawat.mp3","تسجيل بصوت حقيقي"],...Object.keys(files).filter(f=>f.startsWith("تنبيه ")).map(f=>[f,f])]);
const up=document.createElement("input");up.type="file";up.accept="audio/*";up.onchange=()=>{const f=up.files[0];if(!f)return;const n="تنبيه الصلاة على النبي: "+f.name.replace(/\.\w+$/,"");put(n,f);set({snd:n})};
sb.append(el("p","أضف تسجيلا من جهازك:"),up,el("button","▶ تجربة",()=>sound(c.snd,100)))}

/* ===== تذكير الصيام ===== */
const fs=()=>({mt:false,white:false,hour:21,...load("fast",{})});
function fastName(d,c){const p={};new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",{day:"numeric",month:"numeric"}).formatToParts(H(d)).forEach(x=>p[x.type]=+x.value);const day=p.day,m=p.month;
if(m==9||(m==10&&day==1)||(m==12&&day>=10&&day<=13))return"";const n=[];
if(c.mt&&d.getDay()==1)n.push("الاثنين");if(c.mt&&d.getDay()==4)n.push("الخميس");if(c.white&&day>=13&&day<=15)n.push("الأيام البيض ("+day+")");return n.join(" و")}
function fastingAlarms(l){const c=fs();if(!alerts||!(c.mt||c.white))return;for(let i=0;i<=10;i++){const d=new Date();d.setDate(d.getDate()+i);d.setHours(12,0,0,0);const n=fastName(d,c);if(!n)continue;const at=new Date(d);at.setDate(at.getDate()-1);at.setHours(c.hour,0,0,0);
if(at>Date.now())l.push({id:200000+i,title:"تذكير بالصيام",text:"غداً صيام "+n,at:+at,sound:"",vol:1,quiet:true,short:true})}}
const fc=el("div","");fc.className="card";$("set").append(fc);
function fastCard(){const c=fs(),set=o=>{save("fast",{...fs(),...o});if((o.mt||o.white)&&!alerts)$("alert").click();else schedule();fastCard()};fc.innerHTML="";fc.append(el("h3","تذكير الصيام"));
[["mt","الاثنين والخميس"],["white","الأيام البيض 13 و14 و15"]].forEach(([k,t])=>{const b=el("button",(c[k]?"✅ ":"◯ ")+t,()=>set({[k]:!c[k]}));b.style.width="100%";fc.append(b)});
const m=document.createElement("select");[18,19,20,21,22,23].forEach(h=>m.add(new Option("الساعة "+h+":00",h)));m.value=c.hour;m.onchange=()=>set({hour:+m.value});fc.append(el("p","وقت التذكير (الليلة السابقة)"),m)}

/* ===== رمضان والتاريخ الهجري ===== */
let ramadanAlarms,showImsakiya;
(()=>{const rm=()=>({su:0,im:false,can:true,du:true,...load("ram",{})}),num=(d)=>{const p={};new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",{day:"numeric",month:"numeric"}).formatToParts(H(d)).forEach(x=>p[x.type]=+x.value);return p},day=i=>{const d=new Date();d.setDate(d.getDate()+i);d.setHours(12,0,0,0);return d};
ramadanAlarms=function(l){const c=rm();if(!alerts)return;for(let i=0;i<10;i++){if(num(day(i)).month!=9)continue;const t=times(i);
const m=l.find(x=>x.id==i*100+41);
if(m){const quiet=m.sound=="-",after=c.du?"audio/ram_dua.mp3":m.next||"";m.adhan=m.sound;
if(c.can){m.next=[quiet?"":m.sound,quiet?"":after].filter(Boolean).join("|");m.sound="audio/ram_iftar.mp3"}else if(!quiet)m.next=after}
// المدفع يشتغل حتى لو أذان المغرب مقفول
else if(c.can&&t[4][1]>Date.now())l.push({id:400000+i*3+2,title:"مدفع الإفطار",text:"حان وقت الإفطار",at:t[4][1],sound:"audio/ram_iftar.mp3",next:c.du?"audio/ram_dua.mp3":"",vol:1});
[[c.su,t[0][1]-c.su*6e4,"السحور","قم للسحور","audio/ram_suhoor.mp3"],[c.im,t[0][1]-6e5,"الإمساك","باقي 10 دقائق على الفجر","audio/ram_imsak.mp3"]].forEach(([on,at,title,text,sound],j)=>{if(on&&at>Date.now())l.push({id:400000+i*3+j,title,text,at,sound,vol:1,quiet:true,short:!sound})})}}
const card=()=>{const c=el("div","");c.className="card";$("set").append(c);return c},pick=(c,label,list,val,fn)=>{const m=document.createElement("select");list.forEach(([v,t])=>m.add(new Option(t,v)));m.value=val;m.onchange=()=>fn(+m.value);c.append(el("p",label),m)};
const ram=card();ram.id="ram";ram.append(el("h3","رمضان"));
const set=o=>{save("ram",{...rm(),...o});if(!alerts)$("alert").click();else schedule()},c=rm();
pick(ram,"تنبيه السحور قبل الفجر",[[0,"بدون"],[30,"30 دقيقة"],[60,"ساعة"],[90,"ساعة ونصف"]],c.su,v=>set({su:v}));
pick(ram,"تنبيه الإمساك (10 دقائق قبل الفجر)",[[0,"بدون"],[1,"تفعيل"]],+c.im,v=>set({im:!!v}));
pick(ram,"مدفع الإفطار وقت المغرب",[[1,"تفعيل"],[0,"بدون"]],+c.can,v=>set({can:!!v}));
pick(ram,"دعاء الإفطار بعد أذان المغرب",[[1,"تفعيل"],[0,"بدون"]],+c.du,v=>set({du:!!v}));
[["ram_suhoor","المسحراتي"],["ram_imsak","مدفع الإمساك"],["ram_iftar","مدفع الإفطار"],["ram_dua","دعاء الإفطار"]].forEach(([k,t])=>ram.append(el("button","▶ "+t,()=>{if(audio)halt();else sound("audio/"+k+".mp3",100)})));
function imsakiya(){let a=0;while(a<400&&num(day(a)).month!=9)a++;
let h="<table><tr><th>رمضان</th><th>التاريخ</th><th>الإمساك</th><th>الفجر</th><th>المغرب</th></tr>";for(let i=a;i<a+30&&num(day(i)).month==9;i++){const t=times(i);h+=`<tr><td>${num(day(i)).day}</td><td>${day(i).getDate()}/${day(i).getMonth()+1}</td><td>${fmt(t[0][1]-6e5)}</td><td>${fmt(t[0][1])}</td><td>${fmt(t[4][1])}</td></tr>`}return h+"</table>"}
const table=el("div","");ram.append(el("button","📅 عرض إمساكية رمضان",()=>{table.innerHTML=imsakiya()}),table);
const hc=card();hc.append(el("h3","التاريخ الهجري"));pick(hc,"تعديل حسب رؤية بلدك",[[-1,"-1 يوم"],[0,"بدون"],[1,"+1 يوم"]],load("hadj",0),v=>{save("hadj",v);showDate(Date.now());schedule()});
$("set").append(el("p","الخصوصية: يُرسل موقعك إلى aladhan.com و open-meteo.com لحساب المواقيت وعرض الطقس فقط. التلاوات والتسجيلات تُشغّل من mp3quran.net و hisnmuslim.com، وفحص التحديثات من GitHub. لا إعلانات ولا حسابات."));
showImsakiya=()=>{const o=el("div","");o.id="imsk";o.append(el("h3","إمساكية رمضان"),el("button","✕ إغلاق",()=>o.remove()));o.insertAdjacentHTML("beforeend",imsakiya());document.body.append(o)};
})();
{const b=el("button","",showImsakiya),ic=el("span","🌙");b.className="clocktile";ic.style.fontSize="2rem";b.append(ic,el("span","الإمساكية"));grid.append(b)}

/* ===== زخارف الرئيسية (رسوم SVG) ===== */
(()=>{
const sky=`<svg class="sky" viewBox="0 0 70 60" aria-hidden="true"><path d="M34 6a22 22 0 1 0 22 33A19 19 0 0 1 34 6Z" fill="#ffd978"/><g fill="#fff6d8">${[[54,12,2.2],[64,30,1.3],[46,26,1],[8,8,1.2]].map(([a,b,r])=>`<circle cx="${a}" cy="${b}" r="${r}"/>`).join("")}</g></svg>`;
$("hero").insertAdjacentHTML("afterbegin",sky);
})();
/* ===== التشغيل ===== */
Object.keys(files).forEach(k=>get(k).catch(()=>{}));
check();paint();draw();tick();setInterval(tick,1000);weather();setInterval(weather,6e4);theme(load("th",0));refreshSettings();
// كروت الإعدادات تبدأ مقفولة
document.querySelectorAll("#set .card").forEach(x=>{if(x.querySelector(":scope>h3"))x.classList.add("col")});
$("set").addEventListener("click",e=>{if(e.target.tagName=="H3"&&e.target.parentNode.classList.contains("card"))e.target.parentNode.classList.toggle("col")});

/* ===== الإعدادات أيقونات ===== */
(()=>{const set=$("set"),cards=[...set.querySelectorAll(":scope>.card")],priv=set.lastElementChild,lab=id=>$(id).closest("label");
const grid=el("div",""),back=el("button","↩ كل الإعدادات",()=>show(null));grid.id="sg";back.style.width="100%";set.querySelector("h1").after(grid,back);
set.querySelectorAll(":scope>br").forEach(x=>x.remove());const panels=[];let fromHome=false,fromSet=false;
// زر الرجوع: من داخل أيقونة يرجع لأيقونات الإعدادات أولا
$("back").addEventListener("click",e=>{if(cur=="set"&&grid.hidden&&!fromHome){e.stopImmediatePropagation();hstop();halt();show(null)}else if(cur=="libp"&&fromSet){e.stopImmediatePropagation();fromSet=false;halt();go("set")}},true);
const deco=el("div","");deco.id="deco";deco.innerHTML=`<p>۞ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ۞</p>
<svg viewBox="0 0 320 130" aria-hidden="true" fill="currentColor"><path d="M250 12a14 14 0 1 0 12 24 12 12 0 0 1-12-24z"/><g><circle cx="60" cy="22" r="2"/><circle cx="96" cy="10" r="1.4"/><circle cx="212" cy="30" r="1.6"/><circle cx="290" cy="44" r="1.3"/></g><path d="M22 130V52l7-16 7 16v78zM284 130V52l7-16 7 16v78zM52 130V96q18-30 36 0v34zM232 130V96q18-30 36 0v34zM98 130V88h10q0-30 52-52 52 22 52 52h10v42h-48v-18q-14-24-28 0v18zM158 36V22h4v14z"/><path d="M0 130v-4h320v4z"/></svg>
<p class="nm">REZKISLAMIC PRO</p>`;grid.after(deco);
function show(p){fromHome=false;deco.hidden=!!p;panels.forEach(x=>x.hidden=x!==p);grid.hidden=!!p;back.hidden=true;if(p)p.querySelectorAll(".card").forEach(c=>c.classList.remove("col"));scrollTo(0,0)}
const tile=(icon,name,f)=>{const b=el("button","",f);b.append(el("b",icon),el("span",name));grid.append(b)};
const add=(icon,name,nodes)=>{const d=el("div","");d.hidden=true;d.append(...nodes);set.append(d);panels.push(d);tile(icon,name,()=>show(d));return d};
add("📍","المواقيت",[lab("city"),lab("method"),lab("dst"),$("net")]);
add("🔔","الأذان",[$("alert")]);
tile("🕌","المؤذنين",()=>{fromSet=true;$("golib").click()});$("golib").hidden=true;
const icons=[["خلفية","🖼️","الخلفية"],["سمات","🎨","السمات"],["الشروق","🌅","الشروق والليل"],["محمد","💚","الصلاة على النبي"],["الصيام","🌙","الصيام"],["رمضان","🏮","رمضان"],["الهجري","📅","التاريخ الهجري"]];
let ramPanel;cards.forEach(c=>{const t=c.querySelector("h3")?.textContent||"",m=icons.find(x=>t.includes(x[0]))||["","⚙️",t],d=add(m[1],m[2],[c]);if(c.id=="ram")ramPanel=d});
const up=add("🔄","التحديث",[$("upd"),$("ver")]);grid.lastElementChild.onclick=()=>{show(up);update()};
add("🔒","الخصوصية",[priv]);
const old=refreshSettings;refreshSettings=()=>{old();show(null)};
[...$("tiles").children].find(b=>b.textContent.includes("أصوات رمضان"))?.addEventListener("click",()=>{show(ramPanel);fromHome=true});
$("tiles").addEventListener("click",()=>fromSet=false,true);
show(null)})();

/* ===== فانوس رمضان ===== */
(()=>{const lantern=n=>`<svg class="lantern" viewBox="0 0 48 64" aria-hidden="true"><defs><linearGradient id="lm${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6b14"/><stop offset=".45" stop-color="#ffe7a0"/><stop offset="1" stop-color="#a8761a"/></linearGradient><radialGradient id="lg${n}" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#fff7cf"/><stop offset=".55" stop-color="#ffb238"/><stop offset="1" stop-color="#b4461c"/></radialGradient></defs>
<circle cx="24" cy="5" r="3.5" fill="none" stroke="url(#lm${n})" stroke-width="2"/><path d="M23 8h2v4h-2z" fill="url(#lm${n})"/><path d="M24 10C22 17 15 18 11 22h26c-4-4-11-5-13-12z" fill="url(#lm${n})"/><path d="M9 22h30v4H9z" fill="url(#lm${n})"/>
<path d="M12 26L8 37l6 14h20l6-14-4-11z" fill="url(#lg${n})"/><path d="M12 26L8 37l6 14h20l6-14-4-11M18 26l-2 11 3 14M30 26l2 11-3 14M8 37h32" fill="none" stroke="url(#lm${n})" stroke-width="1.8" stroke-linejoin="round"/><path d="M24 31c4 5 4 8 0 11-4-3-4-6 0-11z" fill="#fffbe6"/>
<path d="M11 51h26v4H11z" fill="url(#lm${n})"/><path d="M15 55h18l3 5H12z" fill="url(#lm${n})"/><path d="M22 60h4l-2 4z" fill="url(#lm${n})"/></svg>`;
document.querySelectorAll("#tiles b,#sg b").forEach((b,n)=>{if(b.textContent=="🏮")b.innerHTML=lantern(n)})})();

/* ===== أيقونة التقويم: التاريخ الهجري لليوم ===== */
(()=>{const icons=[...document.querySelectorAll("#tiles b,#sg b")].filter(b=>b.textContent=="📅");
const draw=()=>{const d=new Date();d.setHours(12,0,0,0);const get=o=>new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura-nu-latn",o).format(H(d)),day=parseInt(get({day:"numeric"}),10),month=get({month:"long"});
icons.forEach(b=>b.innerHTML=`<svg class="hcal" viewBox="0 0 48 48" role="img" aria-label="${day} ${month}"><rect x="3" y="6" width="42" height="39" rx="8" fill="#fff6da"/><path d="M3 14a8 8 0 0 1 8-8h26a8 8 0 0 1 8 8v5H3z" fill="#c8931f"/><path d="M13 2v8M35 2v8" stroke="#ffe7a0" stroke-width="4" stroke-linecap="round"/><text x="24" y="17" text-anchor="middle" font-size="9" font-weight="bold" fill="#fff" textLength="${month.length>6?34:""}" lengthAdjust="spacingAndGlyphs">${month}</text><text x="24" y="39" text-anchor="middle" font-size="21" font-weight="bold" fill="#2a1138">${day}</text></svg>`)};
draw();setInterval(draw,6e4)})();

/* ===== أبواب التسبيح من حصن المسلم تحت المسبحة (تشتغل من غير نت) ===== */
Object.keys(A).filter(k=>/تسبيح|استغفار|يسبح/.test(norm(k))).forEach(k=>{const b=el("button","📖 "+k,()=>{book(false);openCat(k)});b.style.cssText="width:100%;margin-top:8px";$("tas").append(b)});
