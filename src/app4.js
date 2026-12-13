/* ---------- v1.3: popular model presets · one-tap "done" · 6-month chart ---------- */

/* Popular models -> bike type + how the rear wheel is driven.
   Intervals are typical rider guides built from the bike-type presets; the owner's manual always wins. */
function modelPresets(){return [
  ["rebel500","Honda","Rebel 500","mid","chain"],
  ["rebel1100","Honda","Rebel 1100","big","chain"],
  ["cb650r","Honda","CB650R","mid","chain"],
  ["cbr650r","Honda","CBR650R","mid","chain"],
  ["c125","Honda","Super Cub C125","small","chain"],
  ["ct125","Honda","CT125 Hunter Cub","small","chain"],
  ["pcx125","Honda","PCX 125","scooter","cvt"],
  ["forza350","Honda","Forza 350","scooter","cvt"],
  ["goldwing","Honda","Gold Wing","big","shaft"],
  ["nmax125","Yamaha","NMAX 125","scooter","cvt"],
  ["xmax300","Yamaha","XMAX 300","scooter","cvt"],
  ["r3","Yamaha","YZF-R3","small","chain"],
  ["mt07","Yamaha","MT-07","mid","chain"],
  ["mt09","Yamaha","MT-09","big","chain"],
  ["ninja400","Kawasaki","Ninja 400","small","chain"],
  ["z900","Kawasaki","Z900","big","chain"],
  ["vstrom650","Suzuki","V-Strom 650","mid","chain"],
  ["r1250gs","BMW","R 1250 GS","big","shaft"],
  ["sportster","Harley-Davidson","Sportster S","big","belt"],
  ["streetglide","Harley-Davidson","Street Glide","big","belt"],
  ["classic350","Royal Enfield","Classic 350","small","chain"],
  ["t120","Triumph","Bonneville T120","big","chain"],
  ["duke390","KTM","390 Duke","small","chain"],
  ["gts300","Vespa","GTS 300","scooter","cvt"]
];}
function findModel(id){return modelPresets().find(m=>m[0]===id);}

/* parts list for a bike type + drive type */
function partsForModel(cat,drive){
  let list=(CATEGORY_PRESETS[cat]||CATEGORY_PRESETS.mid).map(x=>x.slice());
  if(drive==="belt"||drive==="shaft")list=list.filter(x=>x[0]!=="p_chain");
  if(drive==="belt")list.push(["p_dbelt","➰",20000,0]);
  if(drive==="shaft")list.push(["p_shaft","⚙️",24000,24]);
  if(cat!=="electric"){
    if(!list.some(x=>x[0]==="p_plug"))list.push(["p_plug","⚡",cat==="scooter"?10000:16000,0]);
    if(!list.some(x=>x[0]==="p_bfluid"))list.push(["p_bfluid","🧪",0,24]);
  }
  return list;
}
/* replace a bike's parts list, keeping last-change values of parts with the same name */
function applyPartsList(b,list){
  const byName={};b.consumables.forEach(c=>byName[c.name]=c);
  b.consumables=list.map(([k,emoji,cycle,months])=>{const name=t(k),ex=byName[name];
    return {id:ex?ex.id:uid(),name,emoji,cycle,months:months||0,last:ex?ex.last:0,lastDate:ex?(ex.lastDate||""):""};});
}

function fillModelPick(){
  const sel=$("#f-modelpick");if(!sel)return;
  const groups={};modelPresets().forEach(m=>{(groups[m[1]]=groups[m[1]]||[]).push(m);});
  sel.innerHTML=`<option value="">${esc(t("mp_none"))}</option>`+Object.keys(groups).map(g=>
    `<optgroup label="${esc(g)}">${groups[g].map(m=>`<option value="${m[0]}">${esc(m[1]+" "+m[2])}</option>`).join("")}</optgroup>`).join("");
  const b=B(),cur=modelPresets().find(m=>b.mfr===m[1]&&b.model===m[2]);
  sel.value=cur?cur[0]:"";
}
function onModelPick(){
  const sel=$("#f-modelpick"),m=findModel(sel.value);if(!m)return;
  const b=B(),label=m[1]+" "+m[2];
  openSheet(`<h3>${esc(t("mp_q",{m:label}))}</h3>
    <div class="note" style="margin-bottom:14px">${esc(t("mp_note"))}</div>
    <div class="sheet-actions"><button class="btn ghost" id="mpCancel">${esc(t("cancel"))}</button><button class="btn primary" id="mpOk">${esc(t("apply"))}</button></div>`);
  $("#mpCancel").onclick=()=>{closeSheet();fillModelPick();};
  $("#mpOk").onclick=()=>{
    const wasNewBike=!(b.model||b.mfr);
    b.mfr=m[1];b.model=m[2];b.category=m[3];
    applyPartsList(b,partsForModel(m[3],m[4]));
    state.isExample=false;save();closeSheet();fillSettings();renderAll();
    toast(t("t_mp_done",{m:label}));
    if(wasNewBike)openSetupWizard(true);
  };
}

/* one tap on the dashboard: this part was just replaced, at today's odometer */
function quickDone(cid){
  const b=B(),c=b.consumables.find(x=>x.id===cid);if(!c)return;
  const prev={last:c.last,lastDate:c.lastDate};
  const h={id:uid(),date:today(),km:b.odo||0,item:c.name,emoji:c.emoji||"🔧",cost:0,memo:""};
  b.history.unshift(h);c.last=b.odo||0;c.lastDate=today();
  save();renderAll();
  toastAction(t("t_quick_done",{n:c.name,d:fDU(b.odo||0)}),t("undo"),()=>{
    b.history=b.history.filter(x=>x.id!==h.id);c.last=prev.last;c.lastDate=prev.lastDate;
    save();renderAll();toast(t("t_undone"));});
}
function toastAction(msg,label,fn){
  const el=$("#toast");el.textContent="";
  const s=document.createElement("span");s.textContent=msg;el.appendChild(s);
  const btn=document.createElement("button");btn.className="toast-act";btn.type="button";btn.textContent=label;
  btn.onclick=()=>{el.classList.remove("show","has-act");fn();};el.appendChild(btn);
  el.classList.add("show","has-act");clearTimeout(el._t);
  el._t=setTimeout(()=>el.classList.remove("show","has-act"),6000);
}

/* last 6 months: spending bars + fuel economy per month */
function costChartHTML(b){
  const months=[];const d=new Date();d.setDate(1);
  for(let i=5;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1);months.push(iso(x).slice(0,7));}
  const costs=allCosts(b),fs=fuelStats(b);
  const tot=months.map(m=>sumOf(costs.filter(x=>(x.date||"").indexOf(m)===0)));
  if(!tot.some(v=>v>0))return "";
  const eco=months.map(m=>{const v=b.expenses.filter(e=>fs.per[e.id]&&(e.date||"").indexOf(m)===0).map(e=>fs.per[e.id]);
    return v.length?v.reduce((a,c)=>a+c,0)/v.length:0;});
  const max=Math.max(...tot),W=300,H=120,top=18,bw=30,gap=(W-bw*6)/6;
  let fmtM;try{fmtM=new Intl.DateTimeFormat(LOC(),{month:"short"});}catch(e){fmtM=null;}
  const name=m=>{const dt=new Date(m+"-15T00:00:00");return fmtM?fmtM.format(dt):m.slice(5);};
  const bars=tot.map((v,i)=>{const h=max>0?Math.max(v>0?3:0,(v/max)*(H-top-4)):0,x=gap/2+i*(bw+gap),y=H-h;
    const cur=i===5;
    return `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="5" class="${cur?"ch-bar cur":"ch-bar"}"/>
      ${v>0?`<text x="${x+bw/2}" y="${y-5}" class="ch-val">${esc(moneyShort(v))}</text>`:""}`;}).join("");
  const labels=months.map((m,i)=>`<span class="${i===5?"cur":""}">${esc(name(m))}</span>`).join("");
  const ecoRow=eco.some(v=>v>0)?`<div class="ch-eco"><span class="ch-k">⛽ ${esc(t("ch_eco"))}</span>
      <div class="ch-cols">${eco.map((v,i)=>`<span class="${i===5?"cur":""}">${v>0?esc(ecoText(v).split(" ")[0]):"–"}</span>`).join("")}</div>
      <span class="ch-u">${esc(isMi()?"mpg":"km/L")}</span></div>`:"";
  return `<div class="card chart-card"><div class="row-head" style="margin:0 0 8px"><h2>${esc(t("ch_title"))}</h2><span class="hint">${esc(t("ch_spend"))}</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="ch-svg" role="img" aria-label="${esc(t("ch_title"))}">${bars}</svg>
    <div class="ch-cols ch-months">${labels}</div>${ecoRow}</div>`;
}
