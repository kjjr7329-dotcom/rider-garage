
/* ---------- my garage (several bikes) ---------- */
function bikeRowsHTML(){
  return state.bikes.map(b=>`<div class="bike-row" data-id="${b.id}">
    <span class="b-emoji">🏍️</span>
    <div class="b-main"><div class="b-name">${esc(bikeName(b))}${b.nick&&b.nick!==bikeName(b)?" · "+esc(b.nick):""}</div>
      <div class="b-sub">${[b.mfr,yearText(b.year),fDU(b.odo)].filter(Boolean).map(esc).join(" · ")}</div></div>
    ${b.id===state.activeBikeId?`<span class="pill good">${esc(t("in_use"))}</span>`:`<span class="pill" style="background:var(--surface-2);color:var(--muted)">${esc(t("select"))}</span>`}
    ${state.bikes.length>1?`<button class="b-del" data-del="${b.id}" aria-label="${esc(t("delete"))}">🗑</button>`:""}</div>`).join("");
}
function bindBikeRows(root,after){
  root.querySelectorAll(".bike-row").forEach(r=>r.onclick=e=>{
    const del=e.target.closest("[data-del]");
    if(del){confirmDeleteBike(del.dataset.del);return;}
    if(r.dataset.id!==state.activeBikeId){state.activeBikeId=r.dataset.id;save();fillSettings();renderAll();toast(t("t_switched",{n:bikeName(B())}));}
    if(after)after();});
}
function renderGarage(){
  const el=$("#garageCard");
  el.innerHTML=bikeRowsHTML()+`<button class="btn ghost block" id="addBikeBtn" style="margin-top:12px">＋ ${esc(t("add_bike"))}${isPro()?"":` <span class="pro-tag">PRO</span>`}</button>
    <div class="note">${esc(t(isPro()?"garage_note":"garage_note_free"))}</div>`;
  bindBikeRows(el);$("#addBikeBtn").onclick=addBike;
  $("#bikeFormTitle").textContent=t("bike_form",{n:bikeName(B())});
}
function openGarage(){
  openSheet(`<h3>${esc(t("my_garage"))}</h3><div id="garageSheet">${bikeRowsHTML()}</div>
    <div class="sheet-actions" style="margin-top:14px"><button class="btn ghost" id="gClose">${esc(t("close"))}</button><button class="btn primary" id="gAdd">＋ ${esc(t("add_bike"))}</button></div>`);
  bindBikeRows($("#garageSheet"),closeSheet);$("#gClose").onclick=closeSheet;$("#gAdd").onclick=addBike;
}
function addBike(){
  if(state.bikes.length>=1&&!isPro()){openProSheet("bikes");return;}
  const b=newBike("mid");state.bikes.push(b);state.activeBikeId=b.id;save();closeSheet();fillSettings();renderAll();switchTab("set");
  toast(t("t_new_bike"));
}
function confirmDeleteBike(id){
  const b=state.bikes.find(x=>x.id===id);if(!b||state.bikes.length<2)return;
  openSheet(`<h3>${esc(t("del_bike_q",{n:bikeName(b)}))}</h3>
    <div class="note" style="margin-bottom:14px">${esc(t("del_bike_note"))}</div>
    <div class="sheet-actions"><button class="btn ghost" id="dbCancel">${esc(t("cancel"))}</button>
      <button class="btn" id="dbOk" style="background:var(--crit);color:#fff">${esc(t("delete"))}</button></div>`);
  $("#dbCancel").onclick=closeSheet;
  $("#dbOk").onclick=()=>{b.logs.forEach(l=>(l.photos||[]).forEach(r=>{if(!isData(r)){idbDel(r);photoCache.delete(r);}}));
    state.bikes=state.bikes.filter(x=>x.id!==id);if(state.activeBikeId===id)state.activeBikeId=state.bikes[0].id;
    save();closeSheet();fillSettings();renderAll();toast(t("t_deleted"));};
}

/* ---------- settings ---------- */
function fillCurrencySelect(){
  const sel=$("#f-cur");
  sel.innerHTML=CURRENCIES.map(c=>`<option value="${c}">${c} (${esc(curSymbol(c))})</option>`).join("");
  sel.value=CUR;
}
function fillSettings(){
  const b=B();
  $("#f-nick").value=b.nick||"";$("#f-mfr").value=b.mfr||"";$("#f-year").value=b.year||"";
  $("#f-model").value=b.model||"";$("#f-plate").value=b.plate||"";$("#f-odo").value=b.odo?dU(b.odo):"";
  $("#f-cat").value=b.category||"mid";fillModelPick();
  $("#f-odo-label").textContent=t("odo_label",{u:uL()});
  $("#f-lang").value=LANG;$("#f-unit").value=UNIT;fillCurrencySelect();
}
$("#saveSetBtn").onclick=()=>{
  const b=B(),wasNewBike=!(b.model||b.mfr);
  b.nick=$("#f-nick").value.trim();b.mfr=$("#f-mfr").value.trim();b.year=$("#f-year").value.trim();
  b.model=$("#f-model").value.trim();b.plate=$("#f-plate").value.trim();b.odo=inKm($("#f-odo").value);
  b.category=$("#f-cat").value;
  state.isExample=false;save();renderAll();toast(t("t_saved"));
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if(wasNewBike&&(b.model||b.mfr))openSetupWizard(true);else switchTab("dash");
};
function setLanguage(l){
  if(l!=="ko"&&l!=="en")return;
  const old=LANG;LANG=l;flag("rg_lang",l);
  relabelDefaults(old,l);save();
  applyI18n();$("#footText").textContent=t("foot",{v:APP_VER});
  fillSettings();renderAll();switchTab(curTab);renderPi();paintWelcomeLang();
}
$("#f-lang").onchange=e=>{setLanguage(e.target.value);toast(t("t_lang"));};
$("#f-unit").onchange=e=>{UNIT=e.target.value==="mi"?"mi":"km";flag("rg_unit",UNIT);fillSettings();renderAll();toast(t("t_unit",{u:uL()}));};
$("#f-cur").onchange=e=>{CUR=e.target.value;flag("rg_cur",CUR);renderAll();toast(t("t_cur",{c:CUR}));};

$("#f-modelpick").onchange=onModelPick;
/* bike-type default intervals */
$("#applyPresetBtn").onclick=()=>{
  const key=$("#f-cat").value,b=B();
  if(key==="custom"){toast(t("t_custom"));return;}
  openSheet(`<h3>${esc(t("preset_q",{c:catLabel(key)}))}</h3>
    <div class="note" style="margin-bottom:14px">${esc(t("preset_note"))}</div>
    <div class="sheet-actions"><button class="btn ghost" id="apCancel">${esc(t("cancel"))}</button><button class="btn primary" id="apOk">${esc(t("apply"))}</button></div>`);
  $("#apCancel").onclick=closeSheet;
  $("#apOk").onclick=()=>{
    const byName={};b.consumables.forEach(c=>byName[c.name]=c);
    b.consumables=CATEGORY_PRESETS[key].map(([k,emoji,cycle,months])=>{const name=t(k);
      const ex=byName[name];return {id:ex?ex.id:uid(),name,emoji,cycle,months:months||0,last:ex?ex.last:0,lastDate:ex?(ex.lastDate||""):""};});
    b.category=key;save();closeSheet();renderAll();toast(t("t_preset"));
  };
};
/* new / used bike first setup */
$("#setupWizardBtn").onclick=()=>openSetupWizard(false);
function openSetupWizard(afterRegister){
  const b=B(),odo=b.odo||0;
  let mode=b.purchase||"new";
  function paint(){
    const rows=b.consumables.map((c,i)=>`
      <div style="display:flex;gap:9px;align-items:center;margin-bottom:9px">
        <span style="width:30px;height:30px;border-radius:8px;background:var(--surface-2);display:grid;place-items:center;font-size:15px;flex:none">${c.emoji||"🔧"}</span>
        <div style="flex:1;min-width:0"><div style="font-weight:600;font-size:13px">${esc(c.name)}</div>
          <div style="font-size:11px;color:var(--muted)">${esc(t("every",{v:cycleText(c)}))}</div></div>
        <input data-i="${i}" class="wz-last" inputmode="numeric" aria-label="${esc(t("wz_aria",{n:c.name}))}" style="width:104px;padding:9px 10px;border-radius:9px;border:1px solid var(--border-2);background:var(--surface-3);color:var(--text);font-size:13px"
          placeholder="${mode==='new'?esc(fDU(odo)):esc(t("wz_unknown"))}" value="">
      </div>`).join("");
    openSheet(`<h3>${esc(t("wz_title"))}</h3>
      <div class="note" style="margin-bottom:10px">${esc(t("wz_note"))}</div>
      <div class="seg" id="wzMode" style="margin-bottom:14px">
        <button data-m="new" class="${mode==='new'?'on':''}">🏍️ ${esc(t("wz_new"))}</button>
        <button data-m="used" class="${mode==='used'?'on':''}">🔁 ${esc(t("wz_used"))}</button></div>
      ${rows}
      <div class="note" style="margin-top:4px">${esc(t(mode==='new'?"wz_new_note":"wz_used_note"))}</div>
      <div class="sheet-actions" style="margin-top:14px"><button class="btn ghost" id="wzCancel">${esc(t(afterRegister?"later":"cancel"))}</button><button class="btn primary" id="wzSave">${esc(t("apply"))}</button></div>`);
    $$("#wzMode button").forEach(x=>x.onclick=()=>{mode=x.dataset.m;paint();});
    $("#wzCancel").onclick=()=>{closeSheet();if(afterRegister)switchTab("dash");};
    $("#wzSave").onclick=()=>{
      $$(".wz-last").forEach(inp=>{
        const i=+inp.dataset.i,raw=inp.value.trim(),c=b.consumables[i];
        if(raw===""){c.last=(mode==="new")?odo:Math.max(0,odo-(c.cycle||0));c.lastDate=(mode==="new")?today():(c.lastDate||"");}
        else c.last=inKm(raw);
      });
      b.purchase=mode;save();closeSheet();renderAll();switchTab("dash");toast(t("t_wz_done"));
    };
  }
  paint();
}
$("#resetBtn").onclick=()=>{
  openSheet(`<h3>${esc(t("reset_q"))}</h3>
    <div class="note" style="margin-bottom:14px">${esc(t("reset_note"))}</div>
    <div class="sheet-actions"><button class="btn ghost" id="rCancel">${esc(t("cancel"))}</button>
      <button class="btn" id="rOk" style="background:var(--crit);color:#fff">${esc(t("reset"))}</button></div>`);
  $("#rCancel").onclick=closeSheet;
  $("#rOk").onclick=()=>{idbClear();photoCache.clear();state=emptyState();save();closeSheet();fillSettings();renderAll();switchTab("set");toast(t("t_reset"));};
};

/* backup / restore (compatible with the Korean GitHub version's backup files) */
function stateWithoutPhotos(){const c=JSON.parse(JSON.stringify(state));c.bikes.forEach(b=>b.logs.forEach(l=>{l.photos=[];}));return c;}
$("#backupBtn").onclick=()=>{
  openSheet(`<h3>${esc(t("btn_backup"))}</h3>
    <div class="note" style="margin-bottom:12px">${t("bk_note_html")}</div>
    <button class="btn primary block" id="bkFile" style="padding:13px">💾 ${esc(t("bk_file"))}</button>
    <button class="btn ghost block" id="bkCopy" style="margin-top:10px">📋 ${esc(t("bk_copy"))}</button>
    <div class="note" style="margin-top:10px">${esc(t("bk_where"))}</div>`);
  $("#bkFile").onclick=async()=>{
    try{const payload={app:"rider-garage",edition:"pi",v:2,exported:new Date().toISOString(),state,photos:await idbAll()};
      const url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:"application/json"}));
      const a=document.createElement("a");a.href=url;a.download="rider-garage-backup-"+today()+".json";
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
      toast(t("t_bk_saved"));
    }catch(e){toast(t("t_bk_fail"));}
  };
  $("#bkCopy").onclick=()=>copyText(JSON.stringify({app:"rider-garage",edition:"pi",v:2,state:stateWithoutPhotos()}),t("t_bk_copied"));
};
async function applyRestore(obj){
  const s=migrate(obj&&obj.state?obj.state:obj);if(!s)throw new Error("format");
  if(obj&&obj.photos&&typeof obj.photos==="object"){for(const id of Object.keys(obj.photos)){const d=obj.photos[id];if(isData(d)){await idbPut(id,d);photoCache.set(id,d);}}}
  state=s;save();await migratePhotos();
}
$("#restoreBtn").onclick=()=>{
  openSheet(`<h3>${esc(t("btn_restore"))}</h3>
    <div class="note" style="margin-bottom:12px">${t("rs_note_html")}</div>
    <button class="btn primary block" id="rsPick" style="padding:13px">📂 ${esc(t("rs_pick"))}</button>
    <input type="file" id="rsFile" accept="application/json,.json,text/plain" hidden>
    <div class="field" style="margin-top:14px"><label for="rsText">${esc(t("rs_paste"))}</label>
      <textarea id="rsText" style="min-height:110px" placeholder="${esc(t("rs_paste_ph"))}"></textarea></div>
    <div class="sheet-actions"><button class="btn ghost" id="rsCancel">${esc(t("cancel"))}</button><button class="btn ghost" id="rsOk">${esc(t("rs_text_btn"))}</button></div>`);
  const finish=()=>{closeSheet();fillSettings();renderAll();switchTab("dash");toast(t("t_restored"));};
  $("#rsPick").onclick=()=>$("#rsFile").click();
  $("#rsFile").onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();
    rd.onload=async()=>{try{await applyRestore(JSON.parse(rd.result));finish();}catch(err){toast(t("t_bad_file"));}};rd.readAsText(f);};
  $("#rsCancel").onclick=closeSheet;
  $("#rsOk").onclick=async()=>{try{await applyRestore(JSON.parse($("#rsText").value));finish();}catch(e){toast(t("t_bad_format"));}};
};

/* ---------- share ---------- */
function shareApp(){
  const url=PI_SHARE_URL||(location.origin+"/");
  const data={title:t("app_name"),text:t("share_text"),url};
  if(navigator.share)navigator.share(data).catch(()=>{});
  else copyText(url,t("t_link_copied"));
}
$("#shareBtn").onclick=shareApp;
$("#shareBtn2").onclick=shareApp;

/* ---------- tabs & fab ---------- */
let curTab="dash";
function switchTab(tb){
  curTab=tb;["dash","log","maint","set"].forEach(k=>$("#scr-"+k).hidden=(k!==tb));
  $$(".tabbar button").forEach(x=>x.classList.toggle("on",x.dataset.tab===tb));
  $("#hdrTitle").textContent=t("hdr_"+tb);$("#hdrSub").textContent=t("hdr_"+tb+"_sub");
  $("#fab").hidden=(tb!=="log");window.scrollTo(0,0);
}
$$(".tabbar button").forEach(x=>x.onclick=()=>switchTab(x.dataset.tab));
$("#fab").onclick=()=>openLogEdit(null);
$("#clearSampleBtn").onclick=()=>{idbClear();photoCache.clear();state=emptyState();save();fillSettings();renderAll();switchTab("set");toast(t("t_sample_cleared"));};

/* ---------- privacy policy & terms (same text as /privacy.html and /terms.html) ---------- */
function openDoc(kind){
  openSheet(`<h3>${esc(t(kind))}</h3>
    <div class="preview" style="max-height:60vh">${esc(t(kind==="privacy"?"pv_body":"tm_body",{mail:$("#contactLink").textContent,ver:APP_VER}))}</div>
    <button class="btn primary block" id="docOk" style="margin-top:12px">${esc(t("ok"))}</button>`);
  $("#docOk").onclick=closeSheet;
}
$("#privacyBtn").onclick=()=>openDoc("privacy");

/* ---------- feedback (for testers) — sent by the user's own email app, or copied to paste anywhere ---------- */
const FB_MOODS=[["5","😍"],["4","🙂"],["3","😐"],["2","🙁"]];
function feedbackText(mood,good,hard){
  const info=[`v${APP_VER}`,LANG,UNIT,CUR,IS_ANDROID?"Android":(/iPhone|iPad/i.test(navigator.userAgent)?"iOS":"other"),
    PI.user?"Pi login":"no Pi login",isPro()?"Pro":"Free",t("fb_bikes",{n:state.bikes.length}),state.isExample?"sample":"own data"].join(" · ");
  const face=mood?FB_MOODS.find(m=>m[0]===mood)[1]:"-";
  return `[${t("fb_subject")}]\n${t("fb_mood")}: ${face}\n\n${t("fb_good")}\n${good||"-"}\n\n${t("fb_hard")}\n${hard||"-"}\n\n— ${info}`;
}
function openFeedback(){
  let mood="";
  openSheet(`<h3>💬 ${esc(t("fb_title"))}</h3>
    <div class="note" style="margin-bottom:12px">${esc(t("fb_lead"))}</div>
    <div class="field"><label>${esc(t("fb_mood"))}</label><div class="chips" id="fbMood">${FB_MOODS.map(([v,e])=>`<button type="button" data-v="${v}" style="font-size:22px;padding:6px 14px">${e}</button>`).join("")}</div></div>
    <div class="field"><label for="fbGood">${esc(t("fb_good"))}</label><textarea id="fbGood" style="min-height:70px" placeholder="${esc(t("fb_good_ph"))}"></textarea></div>
    <div class="field"><label for="fbHard">${esc(t("fb_hard"))}</label><textarea id="fbHard" style="min-height:70px" placeholder="${esc(t("fb_hard_ph"))}"></textarea></div>
    <div class="note" style="margin:-4px 0 12px">${esc(t("fb_info"))}</div>
    <div class="sheet-actions"><button class="btn ghost" id="fbCopy">📋 ${esc(t("fb_copy"))}</button><button class="btn primary" id="fbMail">📧 ${esc(t("fb_mail"))}</button></div>`);
  $$("#fbMood button").forEach(x=>x.onclick=()=>{mood=x.dataset.v;$$("#fbMood button").forEach(y=>y.classList.toggle("on",y===x));});
  const text=()=>feedbackText(mood,$("#fbGood").value.trim(),$("#fbHard").value.trim());
  const empty=()=>!mood&&!$("#fbGood").value.trim()&&!$("#fbHard").value.trim();
  $("#fbCopy").onclick=()=>{if(empty()){toast(t("t_fb_empty"));return;}copyText(text(),t("t_fb_copied"));};
  $("#fbMail").onclick=()=>{if(empty()){toast(t("t_fb_empty"));return;}
    // the address is the developer contact already shown in Settings > About
    const to=$("#contactLink").getAttribute("href");
    const href=to+"?subject="+encodeURIComponent(t("fb_subject")+" v"+APP_VER)+"&body="+encodeURIComponent(text());
    copyText(text(),t("t_fb_mail"));setTimeout(()=>{location.href=href;},300);};
}
$("#feedbackBtn").onclick=openFeedback;
$("#termsBtn").onclick=()=>openDoc("terms");

/* ---------- onboarding ---------- */
function paintWelcomeLang(){$$("#wLang button").forEach(x=>x.classList.toggle("on",x.dataset.l===LANG));}
$$("#wLang button").forEach(x=>x.onclick=()=>{setLanguage(x.dataset.l);if(!flag("rg_cur")){CUR=defaultCur();fillCurrencySelect();}});
function finishOnboarding(mode){
  state=(mode==="sample")?sampleState():emptyState();save();
  $("#welcome").hidden=true;fillSettings();renderAll();
  if(mode==="sample"){switchTab("dash");toast(t("t_sample_loaded"));}
  else{switchTab("set");toast(t("t_register"));}
}
$("#wStart").onclick=()=>finishOnboarding("start");
$("#wSample").onclick=()=>finishOnboarding("sample");

/* ---------- boot ---------- */
function renderAll(){renderDash();renderLogs();renderMaint();renderGarage();}
$("#verText").textContent="v"+APP_VER;
applyI18n();
$("#footText").textContent=t("foot",{v:APP_VER});
fillSettings();renderAll();switchTab("dash");paintWelcomeLang();
if(firstRun)$("#welcome").hidden=false;
idbOpen().then(ok=>{if(!ok)return;migratePhotos().then(()=>{renderDash();renderLogs();});});

if("serviceWorker" in navigator){
  window.addEventListener("load",()=>{navigator.serviceWorker.register("sw.js").catch(()=>{});});
}
