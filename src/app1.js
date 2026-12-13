"use strict";
const APP_VER="1.3";
const KEY="rider_garage_pi_v1";
// Share links must use the PiNet address (Pi rule). Change to the Mainnet pi_url when the Production app exists.
let PI_SHARE_URL=""; // set from /api/config (testnet and mainnet have different PiNet addresses)
// Pi login + Garage Pro state (filled in by pi.js). Pro is decided by our server; the flag is only a cache.
const PI={sdk:false,user:null,busy:false,tried:false,error:"",token:null,pro:false,paying:false,pending:null};
const PRO_PRICE=20;
function isPro(){return PI.pro||flag("rg_pro")==="1";}
// Pi Browser on Android: keep the bottom tabs above the system button bar
const IS_ANDROID=/Android/i.test(navigator.userAgent||"");
function markPiAndroid(){if(IS_ANDROID){document.documentElement.classList.add("pi-android");flag("rg_pi_android","1");}}
if(IS_ANDROID&&(/PiBrowser/i.test(navigator.userAgent||"")||flag("rg_pi_android")==="1"))document.documentElement.classList.add("pi-android");

/* ---------- basic tools ---------- */
const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);
function flag(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
const num=v=>parseInt(String(v==null?"":v).replace(/[^0-9]/g,""))||0;
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function uid(){return "x"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function today(){return iso(new Date());}
function dOff(n){const d=new Date();d.setDate(d.getDate()+n);return iso(d);}
function dayDiff(a,b){return Math.round((new Date(a+"T00:00:00")-new Date(b+"T00:00:00"))/86400000);}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.remove("has-act");t.classList.add("show");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("show"),2300);}

/* ---------- language (English / 한국어) ---------- */
function detectLang(){const l=(navigator.language||"en").toLowerCase();return l.indexOf("ko")===0?"ko":"en";}
let LANG=(function(){const s=flag("rg_lang");return (s==="ko"||s==="en")?s:detectLang();})();
const LOC=()=>LANG==="ko"?"ko-KR":"en-US";
function t(k,v){
  let s=STR[LANG]&&STR[LANG][k];if(s==null)s=STR.en[k];if(s==null)s=k;
  if(v)s=s.replace(/\{(\w+)\}/g,(m,n)=>v[n]!=null?v[n]:m);
  return s;
}
const fmt=n=>Number(n||0).toLocaleString(LOC());
function applyI18n(root){
  const r=root||document;
  r.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n);});
  r.querySelectorAll("[data-i18n-html]").forEach(el=>{el.innerHTML=t(el.dataset.i18nHtml);});
  r.querySelectorAll("[data-i18n-ph]").forEach(el=>{el.setAttribute("placeholder",t(el.dataset.i18nPh));});
  r.querySelectorAll("[data-i18n-aria]").forEach(el=>{el.setAttribute("aria-label",t(el.dataset.i18nAria));el.setAttribute("title",t(el.dataset.i18nAria));});
  document.documentElement.setAttribute("lang",LANG);
}

/* ---------- distance units (km / miles) — data is always stored in km and liters ---------- */
const KM_PER_MI=1.609344,L_PER_GAL=3.785411784,MPG_PER_KMPL=2.352145833;
function defaultUnit(){const l=(navigator.language||"").toLowerCase();return (l==="en-us"||l==="en-gb"||l==="my"||l.indexOf("-lr")>0)?"mi":"km";}
let UNIT=(function(){const s=flag("rg_unit");return (s==="km"||s==="mi")?s:defaultUnit();})();
const isMi=()=>UNIT==="mi";
const uL=()=>isMi()?"mi":"km";                                  // distance label
function dU(km){return Math.round(isMi()?(Number(km)||0)/KM_PER_MI:(Number(km)||0));} // km -> shown number
function fD(km){return fmt(dU(km));}                             // formatted, no unit
function fDU(km){return fD(km)+" "+uL();}                        // formatted with unit
function inKm(v){const n=num(v);return isMi()?Math.round(n*KM_PER_MI):n;} // typed number -> km
const vL=()=>isMi()?"gal":"L";
function volShow(L){const v=isMi()?L/L_PER_GAL:L;return Math.round(v*100)/100;}
function inLiters(v){const x=parseFloat(String(v==null?"":v).replace(/[^0-9.]/g,""))||0;return isMi()?Math.round(x*L_PER_GAL*1000)/1000:Math.round(x*100)/100;}
function ecoText(kmpl){return isMi()?(kmpl*MPG_PER_KMPL).toFixed(1)+" mpg":kmpl.toFixed(1)+" km/L";}

/* ---------- currency (display only — amounts are not converted) ---------- */
const CURRENCIES=["USD","KRW","EUR","GBP","JPY","CNY","HKD","TWD","SGD","INR","PHP","VND","IDR","MYR","THB","PKR","BDT","NGN","KES","GHS","ZAR","TRY","AED","SAR","BRL","MXN","CAD","AUD"];
function defaultCur(){
  const l=(navigator.language||"en-US");if(LANG==="ko"||/^ko/i.test(l))return "KRW";
  const reg=(l.split("-")[1]||"").toUpperCase();
  const m={US:"USD",GB:"GBP",JP:"JPY",CN:"CNY",HK:"HKD",TW:"TWD",SG:"SGD",IN:"INR",PH:"PHP",VN:"VND",ID:"IDR",MY:"MYR",TH:"THB",PK:"PKR",BD:"BDT",NG:"NGN",KE:"KES",GH:"GHS",ZA:"ZAR",TR:"TRY",AE:"AED",SA:"SAR",BR:"BRL",MX:"MXN",CA:"CAD",AU:"AUD",DE:"EUR",FR:"EUR",IT:"EUR",ES:"EUR",NL:"EUR",PT:"EUR",IE:"EUR",AT:"EUR",BE:"EUR",FI:"EUR",GR:"EUR"};
  return m[reg]||"USD";
}
let CUR=(function(){const s=flag("rg_cur");return CURRENCIES.indexOf(s)>=0?s:defaultCur();})();
function curDec(){try{return new Intl.NumberFormat("en",{style:"currency",currency:CUR}).resolvedOptions().maximumFractionDigits;}catch(e){return 0;}}
function money(n){try{return new Intl.NumberFormat(LOC(),{style:"currency",currency:CUR,maximumFractionDigits:curDec()}).format(Number(n)||0);}catch(e){return fmt(n);}}
function moneyShort(n){try{return new Intl.NumberFormat(LOC(),{style:"currency",currency:CUR,notation:"compact",maximumFractionDigits:1}).format(Number(n)||0);}catch(e){return money(n);}}
function curSymbol(c){try{const p=new Intl.NumberFormat("en",{style:"currency",currency:c||CUR,currencyDisplay:"narrowSymbol"}).formatToParts(1).find(x=>x.type==="currency");return p?p.value:c;}catch(e){return c||CUR;}}
function parseMoney(v){const x=parseFloat(String(v==null?"":v).replace(/[^0-9.]/g,""))||0,p=Math.pow(10,curDec());return Math.round(x*p)/p;}

/* ---------- storage ---------- */
function load(){try{const r=localStorage.getItem(KEY);if(r)return JSON.parse(r);}catch(e){}return null;}
let saveWarned=false;
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(state));return true;}
  catch(e){if(!saveWarned){saveWarned=true;setTimeout(()=>toast(t("t_storage_full")),60);}return false;}
}

/* ---------- photo store (IndexedDB) ---------- */
let idb=null;const photoCache=new Map();
const isData=r=>typeof r==="string"&&r.indexOf("data:")===0;
function idbOpen(){return new Promise(res=>{try{
  const r=indexedDB.open("rider_garage_pi",1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("photos"))r.result.createObjectStore("photos");};
  r.onsuccess=()=>{idb=r.result;res(true);};r.onerror=()=>res(false);r.onblocked=()=>res(false);
}catch(e){res(false);}});}
function idbReq(mode,fn){return new Promise(res=>{if(!idb)return res(null);try{
  const tx=idb.transaction("photos",mode),st=tx.objectStore("photos");const rq=fn(st);
  tx.oncomplete=()=>res(rq&&rq.result!==undefined?rq.result:true);tx.onerror=()=>res(null);tx.onabort=()=>res(null);
}catch(e){res(null);}});}
const idbPut=(id,data)=>idbReq("readwrite",st=>st.put(data,id)).then(r=>r!==null);
const idbGet=id=>idbReq("readonly",st=>st.get(id));
const idbDel=id=>idbReq("readwrite",st=>st.delete(id));
const idbClear=()=>idbReq("readwrite",st=>st.clear());
function idbAll(){return new Promise(res=>{const out={};if(!idb)return res(out);try{
  const tx=idb.transaction("photos","readonly"),rq=tx.objectStore("photos").openCursor();
  rq.onsuccess=()=>{const c=rq.result;if(c){out[c.key]=c.value;c.continue();}};
  tx.oncomplete=()=>res(out);tx.onerror=()=>res(out);
}catch(e){res(out);}});}
async function getPhoto(ref){
  if(!ref)return null;if(isData(ref))return ref;
  if(photoCache.has(ref))return photoCache.get(ref);
  const d=await idbGet(ref);if(d&&typeof d==="string"){photoCache.set(ref,d);return d;}return null;
}
function imgTag(ref){return isData(ref)?`<img src="${ref}" alt="">`:`<img data-pid="${esc(ref)}" alt="">`;}
function hydrate(root){(root||document).querySelectorAll("img[data-pid]").forEach(img=>{
  if(img.getAttribute("src"))return;getPhoto(img.dataset.pid).then(src=>{if(src)img.src=src;});});}
async function migratePhotos(){
  if(!idb)return false;let changed=false;
  for(const b of state.bikes)for(const l of b.logs){if(!l.photos)continue;
    for(let i=0;i<l.photos.length;i++){const r=l.photos[i];
      if(isData(r)){const id="p_"+uid();if(await idbPut(id,r)){photoCache.set(id,r);l.photos[i]=id;changed=true;}}}}
  if(changed)save();return changed;
}

/* ---------- maintenance interval presets by bike type (general guide, km) ---------- */
const CATEGORY_PRESETS={
  scooter:[["p_oil","🛢️",3000,12],["p_gearoil","⚙️",10000],["p_belt","⛓️",10000],["p_tires","🛞",10000],["p_pads","🛑",15000],["p_airf","💨",10000]],
  small:[["p_oil","🛢️",4000,12],["p_oilf","⭕",8000],["p_chain","⛓️",12000],["p_tires","🛞",10000],["p_pads","🛑",18000],["p_airf","💨",12000]],
  mid:[["p_oil","🛢️",5000,12],["p_oilf","⭕",10000],["p_chain","⛓️",15000],["p_tires","🛞",12000],["p_pads","🛑",20000],["p_airf","💨",15000]],
  big:[["p_oil","🛢️",6000,12],["p_oilf","⭕",12000],["p_chain","⛓️",18000],["p_tires","🛞",10000],["p_pads","🛑",22000],["p_airf","💨",18000]],
  offroad:[["p_oil","🛢️",3000,12],["p_oilf","⭕",6000],["p_chain","⛓️",8000],["p_tires","🛞",6000],["p_pads","🛑",12000],["p_airf","💨",5000]],
  electric:[["p_reduct","⚙️",20000],["p_tires","🛞",15000],["p_pads","🛑",20000],["p_bfluid","🧪",20000,24],["p_tirepress","💨",3000]]
};
const PRESET_KEYS=["p_oil","p_oilf","p_gearoil","p_belt","p_chain","p_tires","p_pads","p_airf","p_reduct","p_bfluid","p_tirepress","p_dbelt","p_shaft","p_plug"];
function catLabel(k){return t("cat_"+(k||"mid"));}
function consumablesFromCat(key){
  const p=CATEGORY_PRESETS[key]||CATEGORY_PRESETS.mid;
  return p.map(([k,emoji,cycle,months])=>({id:uid(),name:t(k),emoji,cycle,months:months||0,last:0,lastDate:""}));
}

/* ---------- cost categories ---------- */
const EXP_ICONS={fuel:"⛽",maint:"🔧",ins:"🛡️",tax:"🧾",gear:"🪖",park:"🅿️",etc:"💬"};
const expName=k=>t("x_"+(EXP_ICONS[k]?k:"etc"));
const expIcon=k=>EXP_ICONS[k]||"💬";

/* ---------- pre-ride checklist ---------- */
const CK_RIDE=8,CK_TOUR=7;
function defaultCheckItems(){
  const out=[];
  for(let i=0;i<CK_RIDE;i++)out.push({id:"r"+i,g:"ride",t:t("ck_r"+i)});
  for(let i=0;i<CK_TOUR;i++)out.push({id:"t"+i,g:"tour",t:t("ck_t"+i)});
  return out;
}

/* When the language changes, rename built-in labels (preset parts, default checklist) that the user hasn't edited */
function relabelDefaults(from,to){
  if(from===to)return;
  const map={};
  PRESET_KEYS.forEach(k=>{if(STR[from][k])map[STR[from][k]]=STR[to][k];});
  state.bikes.forEach(b=>{
    b.consumables.forEach(c=>{if(map[c.name])c.name=map[c.name];});
    b.history.forEach(h=>{if(map[h.item])h.item=map[h.item];});
  });
  state.checkItems.forEach(i=>{const k="ck_"+i.id;if(STR[from][k]&&i.t===STR[from][k])i.t=STR[to][k];});
}

/* ---------- data model (several bikes) ---------- */
function newBike(cat){
  return {id:uid(),nick:"",mfr:"",model:"",year:"",plate:"",odo:0,category:cat||"mid",purchase:"",
    consumables:consumablesFromCat(cat||"mid"),history:[],expenses:[],logs:[],checked:{},checkedDate:"",lastCheck:""};
}
function emptyState(){
  const b=newBike("mid");
  return {v:2,isExample:false,settings:{},activeBikeId:b.id,bikes:[b],checkItems:defaultCheckItems(),tourChecked:{}};
}
function sampleState(){
  const b=newBike("mid"),ko=LANG==="ko";
  const N=k=>t(k);
  Object.assign(b,{nick:ko?"주황이":"Orange",mfr:"Honda",model:"CB650R",year:"2023",plate:ko?"12가 3456":"MOTO 650",odo:14200,purchase:"used",lastCheck:dOff(-3),
    consumables:[
      {id:"c1",name:N("p_oil"),emoji:"🛢️",cycle:5000,months:12,last:8800,lastDate:dOff(-190)},
      {id:"c2",name:N("p_oilf"),emoji:"⭕",cycle:10000,months:0,last:9000,lastDate:dOff(-200)},
      {id:"c3",name:N("p_chain"),emoji:"⛓️",cycle:15000,months:0,last:1200,lastDate:""},
      {id:"c4",name:N("p_tires"),emoji:"🛞",cycle:12000,months:0,last:8500,lastDate:dOff(-250)},
      {id:"c5",name:N("p_pads"),emoji:"🛑",cycle:20000,months:0,last:6000,lastDate:""},
      {id:"c6",name:N("p_airf"),emoji:"💨",cycle:18000,months:0,last:2000,lastDate:""},
      {id:"c7",name:N("p_bfluid"),emoji:"🧪",cycle:0,months:24,last:0,lastDate:dOff(-700)}],
    logs:ko?[
      {id:"l1",date:dOff(-3),title:"남한강 라이딩",place:"양평 두물머리",dist:190,memo:"아침 안개 걷히고 강변 따라 달렸다. 두물머리에서 커피 한 잔.\n노면 좋고 차량 적어서 쾌적했음.",photos:[]},
      {id:"l2",date:dOff(-10),title:"미시령 옛길",place:"인제 → 속초",dist:220,memo:"코너 연습하기 좋은 코스. 정상 휴게소에서 쉬고 속초에서 회 한 접시.",photos:[]}]
      :[
      {id:"l1",date:dOff(-3),title:"Morning coast ride",place:"Coastal highway",dist:190,memo:"Fog lifted early and the road was empty.\nCoffee stop at the lookout, smooth tarmac all the way.",photos:[]},
      {id:"l2",date:dOff(-10),title:"Mountain pass loop",place:"Old pass road",dist:220,memo:"Great corners for practice. Rested at the summit and grabbed lunch in town.",photos:[]}],
    history:[
      {id:"h1",date:dOff(-190),km:8800,item:N("p_oil"),emoji:"🛢️",cost:ko?65000:55,memo:ko?"순정 + 오일필터 동시 교체":"OEM oil, filter changed too"},
      {id:"h2",date:dOff(-200),km:9000,item:N("p_oilf"),emoji:"⭕",cost:ko?12000:12,memo:""},
      {id:"h3",date:dOff(-250),km:8500,item:N("p_tires"),emoji:"🛞",cost:ko?340000:280,memo:"Michelin Road 5"}],
    expenses:[
      {id:"e1",date:dOff(-2),cat:"fuel",amount:ko?18000:16,memo:ko?"고급유 가득":"Premium, full tank",liters:10.2,odo:14200},
      {id:"e2",date:dOff(-5),cat:"park",amount:ko?3000:3,memo:ko?"두물머리 주차":"Lookout parking"},
      {id:"e3",date:dOff(-9),cat:"fuel",amount:ko?21000:18,memo:"",liters:11.9,odo:14010},
      {id:"e6",date:dOff(-16),cat:"fuel",amount:ko?19500:17,memo:"",liters:11.0,odo:13790},
      {id:"e4",date:dOff(-12),cat:"gear",amount:ko?45000:40,memo:ko?"헬멧 실드 교체":"New helmet visor"},
      {id:"e5",date:dOff(-344),cat:"ins",amount:ko?420000:360,memo:ko?"책임+종합":"Full coverage",insurer:ko?"다이렉트 보험":"Direct Insurance",expiry:dOff(21)}]
  });
  const s=emptyState();s.isExample=true;s.bikes=[b];s.activeBikeId=b.id;return s;
}
function migrate(s){
  if(!s||typeof s!=="object")return null;
  if(Array.isArray(s.bikes)&&s.bikes.length){
    s.settings=s.settings||{};
    s.bikes.forEach(b=>{["consumables","history","expenses","logs"].forEach(k=>{if(!Array.isArray(b[k]))b[k]=[];});
      b.checked=b.checked||{};b.checkedDate=b.checkedDate||"";b.lastCheck=b.lastCheck||"";if(!b.id)b.id=uid();});
    if(!s.bikes.find(b=>b.id===s.activeBikeId))s.activeBikeId=s.bikes[0].id;
    if(!Array.isArray(s.checkItems)||!s.checkItems.length)s.checkItems=defaultCheckItems();
    s.tourChecked=s.tourChecked||{};s.v=2;return s;
  }
  if(s.profile){ // backup from the very first Korean version (one bike)
    const p=s.profile,b=newBike(p.category||"mid");
    Object.assign(b,{nick:p.nick||"",mfr:p.mfr||"",model:p.model||"",year:p.year||"",plate:p.plate||"",odo:p.odo||0,purchase:p.purchase||""});
    if(Array.isArray(s.consumables))b.consumables=s.consumables;
    if(Array.isArray(s.history))b.history=s.history;
    if(Array.isArray(s.logs))b.logs=s.logs;
    const n=emptyState();n.isExample=!!s.isExample;n.bikes=[b];n.activeBikeId=b.id;return n;
  }
  return null;
}
let firstRun=false;
let state=(function(){const s=migrate(load());if(s)return s;firstRun=true;return emptyState();})();
if(!firstRun)save();
function B(){return state.bikes.find(b=>b.id===state.activeBikeId)||state.bikes[0];}
function bikeName(b){return b.model||b.mfr||b.nick||t("new_bike");}
function yearText(y){return y?t("year_fmt",{y}):"";}

/* ---------- theme ---------- */
const themeBtn=$("#themeBtn");
function applyTheme(th){if(th==="dark"||th==="light")document.documentElement.setAttribute("data-theme",th);else document.documentElement.removeAttribute("data-theme");}
let userTheme=flag("rg_theme");
if(userTheme){applyTheme(userTheme);const tc0=$('meta[name="theme-color"]');if(tc0&&userTheme==="dark")tc0.setAttribute("content","#13151a");}
themeBtn.onclick=()=>{
  const isDark=document.documentElement.getAttribute("data-theme")==="dark";
  userTheme=isDark?"light":"dark";applyTheme(userTheme);flag("rg_theme",userTheme);
  const tc=$('meta[name="theme-color"]');if(tc)tc.setAttribute("content",userTheme==="dark"?"#13151a":"#ec5a13");
};

/* ---------- calculations ---------- */
function addMonths(dstr,m){const d=new Date(dstr+"T00:00:00"),day=d.getDate();d.setMonth(d.getMonth()+m);if(d.getDate()<day)d.setDate(0);return iso(d);}
function status(c){ // whichever comes first: distance or time
  const b=B(),cycle=Number(c.cycle)||0;
  let kmFrac=Infinity,remain=0;
  if(cycle>0){const used=Math.max(0,(b.odo||0)-(c.last||0));remain=cycle-used;kmFrac=remain/cycle;}
  let tFrac=Infinity,days=0;
  if(c.months>0&&c.lastDate){const due=addMonths(c.lastDate,Number(c.months)),total=Math.max(1,dayDiff(due,c.lastDate));days=dayDiff(due,today());tFrac=days/total;}
  const frac=Math.min(kmFrac,tFrac),none=(frac===Infinity);
  let cls="good",label=t("st_good");
  if(none){label=t("st_none");}
  else if(frac<=0){cls="crit";label=t("st_crit");}
  else if(frac<=0.15){cls="warn";label=t("st_warn");}
  let text;
  if(none)text=t("txt_set_cycle");
  else if(tFrac<kmFrac)text=days>0?(days>60?t("txt_months_left",{n:Math.round(days/30)}):t("txt_days_left",{n:days})):(days===0?t("txt_today"):t("txt_days_over",{n:-days}));
  else text=remain>0?t("txt_dist_left",{d:fD(remain),u:uL()}):t("txt_dist_over",{d:fD(-remain),u:uL()});
  return {cls,label,text,frac:none?9:frac,pct:none?0:Math.min(100,Math.max(0,(1-frac)*100))};
}
function cycleText(c){return [c.cycle>0?fDU(c.cycle):"",c.months>0?t("months_fmt",{n:c.months}):""].filter(Boolean).join(t("or_join"))||t("not_set");}
function bumpOdo(b,km){if(km>(b.odo||0)){b.odo=km;return true;}return false;}
function fuelStats(b){
  const f=b.expenses.filter(e=>e.cat==="fuel"&&e.odo>0&&e.liters>0).sort((x,y)=>x.odo-y.odo);
  const per={};let dist=0,lit=0;
  for(let i=1;i<f.length;i++){const d=f[i].odo-f[i-1].odo;if(d<=0)continue;const eco=d/f[i].liters;
    if(eco>=3&&eco<=80){per[f[i].id]=eco;dist+=d;lit+=f[i].liters;}}
  return {per,avg:lit>0?dist/lit:0,count:Object.keys(per).length};
}
function allCosts(b){
  const a=b.expenses.map(e=>Object.assign({},e));
  b.history.forEach(h=>{if(h.cost>0)a.push({id:"h:"+h.id,date:h.date,cat:"maint",amount:h.cost,memo:h.item+(h.memo?" · "+h.memo:""),fromHist:h.id});});
  return a;
}
function sumOf(list){return list.reduce((s,x)=>s+(Number(x.amount)||0),0);}
function insInfo(b){
  const withExp=b.expenses.filter(e=>e.cat==="ins"&&e.expiry).sort((a,c)=>a.expiry<c.expiry?1:-1);
  if(!withExp.length)return null;const e=withExp[0];
  return {expiry:e.expiry,insurer:e.insurer||"",days:dayDiff(e.expiry,today()),id:e.id};
}
function dLabel(days){return days<0?t("txt_days_over",{n:-days}):(days===0?t("d_today"):"D-"+days);}
function todoItems(b){
  const out=[];
  b.consumables.forEach(c=>{const s=status(c);if(s.cls!=="good")out.push({cls:s.cls,emoji:c.emoji||"🔧",title:c.name,label:s.label,sub:s.text,sort:s.frac,go:"parts",cid:c.id});});
  const ins=insInfo(b);
  if(ins&&ins.days<=30)out.push({cls:ins.days<0?"crit":"warn",emoji:"🛡️",title:t("ins_expiry"),label:dLabel(ins.days),
    sub:ins.expiry+(ins.insurer?" · "+ins.insurer:""),sort:-1e9+ins.days,go:"cost"});
  const rank={crit:0,warn:1};
  return out.sort((a,c)=>(rank[a.cls]-rank[c.cls])||(a.sort-c.sort));
}

/* ---------- 1. dashboard ---------- */
function renderDash(){
  const b=B(),hasBike=!!(b.model||b.mfr);
  let html="";
  if(hasBike){
    html+=`<div class="card bike-hero">
      <div class="band">
        <button class="switch" id="garageBtn">${esc(t("my_garage"))}${state.bikes.length>1?" "+esc(t("bikes_n",{n:state.bikes.length})):""} ▾</button>
        <div class="mfr">${esc(b.mfr||t("f_mfr"))} ${b.year?"· "+esc(yearText(b.year)):""}</div>
        <div class="model">${esc(b.model||t("bike"))}</div>
        <div class="meta">${b.nick?`<span class="chip">${esc(b.nick)}</span>`:""}${b.plate?`<span class="chip">${esc(b.plate)}</span>`:""}</div>
        <div class="moto">🏍️</div>
      </div>
      <div class="odo"><div><div class="label">${esc(t("odo_total"))}</div><div class="val num">${fD(b.odo)}<small>${uL()}</small></div></div>
        <button class="btn primary" id="heroOdoBtn">${esc(t("odo_update"))}</button></div>
    </div>`;
  }else{
    html+=`<div class="card cta-card"><div class="e-emoji">🏍️</div>
      <h3>${esc(t("cta_title"))}</h3>
      <p>${esc(t("cta_desc"))}</p>
      <button class="btn primary block" id="goRegister">${esc(t("cta_btn"))}</button></div>`;
  }
  if(hasBike){
    const todos=todoItems(b);
    html+=`<div class="row-head"><h2>${esc(t("todo_title"))}</h2><button class="btn ghost tiny" id="goParts">${esc(t("all_parts"))} ›</button></div>
      <div class="card" style="padding:5px 14px">`;
    if(todos.length){
      html+=todos.slice(0,3).map(x=>`<div class="todo-row" data-go="${x.go}">
        <span class="t-emoji">${x.emoji}</span>
        <div class="t-main"><div class="t-title">${esc(x.title)}</div><div class="t-sub">${esc(x.sub)}</div></div>
        <div class="t-side"><span class="pill ${x.cls}">${esc(x.label)}</span>${x.cid?`<button class="todo-done" data-cid="${esc(x.cid)}" aria-label="${esc(t("mark_replaced"))}: ${esc(x.title)}">✓ ${esc(t("done_short"))}</button>`:""}</div></div>`).join("");
      if(todos.length>3)html+=`<div class="todo-more">${esc(t("todo_more",{n:todos.length-3}))}</div>`;
    }else{
      const next=[...b.consumables].sort((x,y)=>status(x).frac-status(y).frac)[0];
      html+=`<div class="todo-row" data-go="parts"><span class="t-emoji">✅</span>
        <div class="t-main"><div class="t-title">${esc(t("all_good"))}</div>
          <div class="t-sub">${next?esc(t("next_change",{n:next.name,s:status(next).text})):esc(t("add_parts_hint"))}</div></div>
        <span class="pill good">${esc(t("st_good"))}</span></div>`;
    }
    html+=`</div>
      <div class="quick">
        <button data-q="check"><span class="q-i">🧰</span>${esc(t("q_check"))}</button>
        <button data-q="cost"><span class="q-i">💸</span>${esc(t("q_cost"))}</button>
        <button data-q="hist"><span class="q-i">🔧</span>${esc(t("q_hist"))}</button>
        <button data-q="log"><span class="q-i">📸</span>${esc(t("q_log"))}</button>
      </div>`;
    const m=today().slice(0,7),costs=allCosts(b).filter(x=>(x.date||"").indexOf(m)===0);
    const rides=b.logs.filter(l=>(l.date||"").indexOf(m)===0).length;
    let chk=t("chk_never"),chkSmall="";
    if(b.lastCheck){const d=dayDiff(today(),b.lastCheck);if(d<=0)chk=t("chk_today");else{chk=String(d);chkSmall=t("chk_days_ago");}}
    html+=`<div class="row-head"><h2>${esc(t("this_month"))}</h2><span class="hint">${m.replace("-",".")}</span></div>
      <div class="tiles">
        <div class="tile" data-t="cost"><div class="tl-k">${esc(t("tile_spent"))}</div><div class="tl-v num">${esc(moneyShort(sumOf(costs)))}</div></div>
        <div class="tile" data-t="log"><div class="tl-k">${esc(t("tile_rides"))}</div><div class="tl-v num">${rides}<small>${esc(t("times_unit"))}</small></div></div>
        <div class="tile" data-t="check"><div class="tl-k">${esc(t("q_check"))}</div><div class="tl-v">${esc(chk)}<small>${esc(chkSmall)}</small></div></div>
      </div>`;
    const last=[...b.logs].sort((x,y)=>x.date<y.date?1:-1)[0];
    html+=`<div class="row-head"><h2>${esc(t("recent_ride"))}</h2><button class="btn ghost tiny" id="goLogs">${esc(t("all_logs"))} ›</button></div>`;
    html+=last?`<div class="card recent" id="recentRide">
        <div class="r-thumb">${(last.photos&&last.photos.length)?imgTag(last.photos[0]):"🏞️"}</div>
        <div style="min-width:0"><div class="r-date num">${esc(last.date)}${last.dist?" · "+esc(t("ridden_fmt",{d:fD(last.dist),u:uL()})):""}</div>
          <div class="r-title">${esc(last.title||t("untitled"))}</div>
          ${last.place?`<div class="r-place">📍 ${esc(last.place)}</div>`:""}</div></div>`
      :`<div class="card empty" style="padding:22px"><p style="margin:0">${esc(t("no_logs_dash"))}</p></div>`;
  }
  html+=`<button class="btn ghost block fb-dash" id="fbDash">💬 ${esc(t("fb_dash"))}</button>`;
  const el=$("#dashBody");el.innerHTML=html;hydrate(el);
  $("#fbDash").onclick=()=>openFeedback();
  if(hasBike){
    $("#heroOdoBtn").onclick=openOdo;$("#garageBtn").onclick=openGarage;
    $("#goParts").onclick=()=>goMaint("parts");$("#goLogs").onclick=()=>switchTab("log");
    el.querySelectorAll(".todo-row").forEach(r=>r.onclick=()=>goMaint(r.dataset.go));
    el.querySelectorAll(".todo-done").forEach(btn=>btn.onclick=e=>{e.stopPropagation();quickDone(btn.dataset.cid);});
    el.querySelectorAll(".quick button").forEach(q=>q.onclick=()=>{const k=q.dataset.q;
      if(k==="check")openCheck("ride");else if(k==="cost")openExpense(null);else if(k==="hist")openHist(null);else openLogEdit(null);});
    el.querySelectorAll(".tile").forEach(x=>x.onclick=()=>{const k=x.dataset.t;
      if(k==="cost")goMaint("cost");else if(k==="log")switchTab("log");else openCheck("ride");});
    const rr=$("#recentRide");if(rr)rr.onclick=()=>switchTab("log");
  }else $("#goRegister").onclick=()=>switchTab("set");
  $("#sampleBanner").hidden=!state.isExample;
}

/* ---------- 3. maintenance book (parts · costs · service history) ---------- */
let maintTab="parts",costPeriod="month";
function goMaint(tab){maintTab=tab;switchTab("maint");renderMaint();}
$$("#maintSeg button").forEach(x=>x.onclick=()=>{maintTab=x.dataset.m;renderMaint();window.scrollTo(0,0);});
function gaugeHTML(c){
  const s=status(c);
  const lastTxt=c.cycle>0?" · "+t("last_at",{v:fDU(c.last)}):(c.lastDate?" · "+t("last_at",{v:c.lastDate}):"");
  return `<div class="card gauge" data-id="${c.id}">
    <div class="g-top"><span class="g-emoji">${c.emoji||"🔧"}</span>
      <div style="min-width:0"><div class="g-name">${esc(c.name)}</div><div class="g-cycle">${esc(t("every",{v:cycleText(c)})+lastTxt)}</div></div>
      <div class="g-status"><span class="pill ${s.cls}">${esc(s.label)}</span>
        <div class="g-remain st-${s.cls}">${esc(s.text)}</div></div></div>
    <div class="bar"><span class="fill-${s.cls}" style="width:${s.pct}%"></span></div>
    <div class="g-actions"><button class="btn ${s.cls==='good'?'ghost':'primary'} tiny" data-act="done">${esc(t("mark_replaced"))}</button></div>
  </div>`;
}
function renderMaint(){
  $$("#maintSeg button").forEach(x=>x.classList.toggle("on",x.dataset.m===maintTab));
  const b=B(),el=$("#maintBody");
  if(maintTab==="parts"){
    const sorted=[...b.consumables].sort((x,y)=>status(x).frac-status(y).frac);
    el.innerHTML=`<div class="card"><div class="odo" style="padding:2px">
        <div><div class="label">${esc(bikeName(b))} · ${esc(t("odo_total"))}</div><div class="val num">${fD(b.odo)}<small>${uL()}</small></div></div>
        <button class="btn primary" id="maintOdoBtn">${esc(t("odo_update"))}</button></div></div>
      <div class="row-head"><h2>${esc(t("parts_life"))}</h2><span class="hint">${esc(t("parts_hint",{n:b.consumables.length}))}</span></div>
      <div id="maintGaugeList">${sorted.map(gaugeHTML).join("")||`<div class="card empty"><div class="e-emoji">🔧</div><p>${esc(t("add_parts_hint"))}</p></div>`}</div>
      <button class="btn ghost block" id="addConsumableBtn" style="margin-top:12px">＋ ${esc(t("add_part"))}</button>`;
    $("#maintOdoBtn").onclick=openOdo;$("#addConsumableBtn").onclick=()=>openConsumable(null);
    el.querySelectorAll(".gauge").forEach(g=>{const id=g.dataset.id;
      g.querySelectorAll("[data-act]").forEach(btn=>btn.onclick=e=>{e.stopPropagation();
        const c=b.consumables.find(x=>x.id===id);openHist(null,c?c.name:"");});
      g.onclick=()=>openConsumable(id);});
  }else if(maintTab==="cost"){
    const pre=costPeriod==="month"?today().slice(0,7):costPeriod==="year"?today().slice(0,4):"";
    const list=allCosts(b).filter(x=>(x.date||"").indexOf(pre)===0).sort((x,y)=>x.date<y.date?1:-1);
    const total=sumOf(list),byCat={};list.forEach(x=>{byCat[x.cat]=(byCat[x.cat]||0)+(Number(x.amount)||0);});
    const cats=Object.keys(byCat).sort((x,y)=>byCat[y]-byCat[x]),max=cats.length?byCat[cats[0]]:0;
    const ins=insInfo(b),fs=fuelStats(b),pl=t({month:"spent_month",year:"spent_year",all:"spent_all"}[costPeriod]);
    el.innerHTML=`<div class="seg" id="periodSeg" style="margin-bottom:14px">
        <button data-p="month" class="${costPeriod==="month"?"on":""}">${esc(t("this_month"))}</button>
        <button data-p="year" class="${costPeriod==="year"?"on":""}">${esc(t("this_year"))}</button>
        <button data-p="all" class="${costPeriod==="all"?"on":""}">${esc(t("all_time"))}</button></div>
      <div class="card total-card"><div class="tc-k">${esc(pl)} · ${esc(bikeName(b))}</div>
        <div class="tc-v num">${esc(money(total))}</div>
        ${cats.length?`<div class="catbars">${cats.map(k=>`<div class="catbar" title="${esc(expName(k))} ${esc(money(byCat[k]))}">
          <span class="cb-name">${expIcon(k)} ${esc(expName(k))}</span>
          <span class="cb-track"><span class="cb-fill" style="width:${Math.max(2,byCat[k]/max*100)}%;display:block"></span></span>
          <span class="cb-val num">${esc(money(byCat[k]))}</span></div>`).join("")}</div>`:""}
        ${fs.count?`<div class="ins-row"><span style="font-size:18px">⛽</span><div class="i-main"><b>${esc(t("avg_eco"))} <span class="num">${esc(ecoText(fs.avg))}</span></b>
          <div class="i-sub">${esc(t("eco_basis",{n:fs.count+1}))}</div></div></div>`:""}
        ${ins?`<div class="ins-row"><span style="font-size:18px">🛡️</span><div class="i-main"><b>${esc(t("ins_expiry"))} ${esc(ins.expiry)}</b>
          <div class="i-sub">${ins.insurer?esc(ins.insurer):esc(t("no_insurer"))}</div></div>
          <span class="pill ${ins.days<0?"crit":ins.days<=30?"warn":"good"}">${esc(dLabel(ins.days))}</span></div>`:""}
      </div>
      ${costChartHTML(b)}
      <button class="btn primary block" id="addExpBtn" style="margin:14px 0 4px;padding:13px">＋ ${esc(t("add_cost"))}</button>
      <div class="row-head"><h2>${esc(t("entries"))}</h2><span class="hint">${esc(t("entries_hint",{n:list.length}))}</span></div>
      <div class="card" id="expCard">${list.length?list.map(x=>`<div class="hist-item" data-id="${esc(x.id)}">
          <span class="h-icon">${expIcon(x.cat)}</span>
          <div class="h-main"><div class="h-name">${esc(expName(x.cat))}${x.insurer?" · "+esc(x.insurer):""}</div>
            <div class="h-sub">${esc(x.date)}${x.liters?" · "+volShow(x.liters)+" "+vL():""}${fs.per[x.id]?" · "+esc(ecoText(fs.per[x.id])):""}${x.memo?" · "+esc(x.memo):""}${x.expiry?" · "+esc(t("expires",{d:x.expiry})):""}</div></div>
          <div class="h-amt num">${esc(money(x.amount))}</div></div>`).join("")
        :`<div class="empty" style="padding:24px"><div class="e-emoji">💸</div><p>${t("no_costs_html")}</p></div>`}</div>`;
    el.querySelectorAll("#periodSeg button").forEach(x=>x.onclick=()=>{costPeriod=x.dataset.p;renderMaint();});
    $("#addExpBtn").onclick=()=>openExpense(null);
    el.querySelectorAll("#expCard .hist-item").forEach(r=>r.onclick=()=>{const id=r.dataset.id;
      if(id.indexOf("h:")===0)openHist(id.slice(2));else openExpense(id);});
  }else{
    const h=[...b.history].sort((x,y)=>(x.date<y.date?1:(x.date>y.date?-1:(y.km||0)-(x.km||0))));
    el.innerHTML=`<div class="btn-row"><button class="btn primary" id="addHistBtn">＋ ${esc(t("add_hist"))}</button>
        <button class="btn ghost" id="reportBtn">📄 ${esc(t("report"))}${isPro()?"":` <span class="pro-tag">PRO</span>`}</button></div>
      <div class="card" id="histCard">${h.length?h.map(x=>`<div class="hist-item" data-id="${esc(x.id)}"><span class="h-icon">${x.emoji||"🔧"}</span>
        <div class="h-main"><div class="h-name">${esc(x.item)}</div>
          <div class="h-sub">${esc(x.date)}${x.cost?" · "+esc(money(x.cost)):""}${x.memo?" · "+esc(x.memo):""}</div></div>
        <div class="h-km num">${fD(x.km)}<small>${uL()}</small></div></div>`).join("")
        :`<div class="empty" style="padding:24px"><div class="e-emoji">📋</div><p>${t("no_hist_html")}</p></div>`}</div>
      <div class="note" style="margin:10px 2px">${esc(t("hist_note"))}</div>`;
    $("#addHistBtn").onclick=()=>openHist(null);$("#reportBtn").onclick=()=>{if(!isPro()){openProSheet("report");return;}openReport();};
    el.querySelectorAll("#histCard .hist-item").forEach(r=>r.onclick=()=>openHist(r.dataset.id));
  }
}
