
/* ---------- 2. ride journal ---------- */
function logHTML(l){
  const photos=(l.photos||[]),n=photos.length;
  let ph="";
  if(n){const show=photos.slice(0,3);
    ph=`<div class="l-photos n${show.length}">${show.map((r,i)=>`<div class="ph" data-i="${i}">${imgTag(r)}
      ${(i===2&&n>3)?`<div class="more">+${n-3}</div>`:""}${(i===0&&n>1)?`<span class="cnt">📷 ${n}</span>`:""}</div>`).join("")}</div>`;}
  return `<div class="card log" data-id="${l.id}">${ph}<div class="l-body">
    <div class="l-date num">${esc(l.date)}${l.dist?" · "+esc(t("ridden_fmt",{d:fD(l.dist),u:uL()})):(l.km?" · "+esc(t("odo_at",{v:fDU(l.km)})):"")}</div>
    <div class="l-title">${esc(l.title||t("untitled"))}</div>
    ${l.place?`<div class="l-place">📍 ${esc(l.place)}</div>`:""}
    ${l.memo?`<div class="l-memo">${esc(l.memo)}</div>`:""}
    <div class="l-actions" style="justify-content:flex-end"><button class="btn ghost tiny" data-act="share" style="flex:none">📤 ${esc(t("share"))}</button></div></div></div>`;
}
function renderLogs(){
  const b=B(),list=[...b.logs].sort((x,y)=>(x.date<y.date?1:-1)),el=$("#logList");
  const sumFor=pre=>{const x=list.filter(l=>(l.date||"").indexOf(pre)===0);return {n:x.length,d:x.reduce((s,l)=>s+(Number(l.dist)||0),0)};};
  const mo=sumFor(today().slice(0,7)),yr=sumFor(today().slice(0,4));
  const part=(lab,o)=>`<span>${esc(lab)} <b class="num">${o.n}</b>${esc(t("rides_unit"))}${o.d?` · <b class="num">${fD(o.d)}</b>${uL()}`:""}</span>`;
  const sumLine=`<div class="log-sum">${part(t("this_month"),mo)}${part(t("this_year"),yr)}</div>`;
  el.innerHTML=list.length?sumLine+list.map(logHTML).join(""):
    `<div class="card empty"><div class="e-emoji">📸</div><p>${t("no_logs_html")}</p></div>`;
  hydrate(el);
  el.querySelectorAll(".log").forEach(card=>{
    const id=card.dataset.id,l=b.logs.find(x=>x.id===id);
    card.querySelectorAll(".ph").forEach(p=>p.onclick=e=>{e.stopPropagation();openViewer(l.photos||[],+p.dataset.i);});
    card.querySelectorAll("[data-act]").forEach(btn=>btn.onclick=e=>{e.stopPropagation();shareLog(l);});
    card.onclick=()=>openLogEdit(id);
  });
}
function composeShare(l){
  const b=B(),bike=[b.mfr,b.model].filter(Boolean).join(" ")||t("my_bike");
  let s=`[${l.title||t("ride_log")}]\n📅 ${l.date}`+(l.place?`   📍 ${l.place}`:"")+`\n`;
  s+=`🏍️ ${bike}`+(l.dist?` · ${t("ridden_fmt",{d:fD(l.dist),u:uL()})}`:"")+`\n`;
  if(l.memo)s+=`\n`+l.memo+"\n";
  return s.trim()+"\n\n— "+t("app_name");
}

/* photo viewer */
let vRefs=[],vIdx=0;
function vShow(){getPhoto(vRefs[vIdx]).then(src=>{$("#vImg").src=src||"";});
  $("#vCount").textContent=(vIdx+1)+" / "+vRefs.length;
  const multi=vRefs.length>1;$("#vPrev").hidden=!multi;$("#vNext").hidden=!multi;}
function openViewer(refs,i){if(!refs||!refs.length)return;vRefs=refs;vIdx=Math.min(Math.max(0,i||0),refs.length-1);$("#viewer").hidden=false;vShow();}
function vMove(d){if(vRefs.length<2)return;vIdx=(vIdx+d+vRefs.length)%vRefs.length;vShow();}
$("#vClose").onclick=()=>{$("#viewer").hidden=true;};
$("#vPrev").onclick=e=>{e.stopPropagation();vMove(-1);};
$("#vNext").onclick=e=>{e.stopPropagation();vMove(1);};
$("#viewer").addEventListener("click",e=>{if(e.target.id==="viewer")$("#viewer").hidden=true;});
(function(){let sx=null;const v=$("#viewer");
  v.addEventListener("touchstart",e=>{sx=e.touches[0].clientX;},{passive:true});
  v.addEventListener("touchend",e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>45)vMove(dx<0?1:-1);},{passive:true});
})();

/* ---------- bottom sheet ---------- */
const sheetWrap=$("#sheetWrap"),sheetEl=$("#sheet");
$("#sheetBackdrop").onclick=closeSheet;
function openSheet(html){sheetEl.innerHTML=`<div class="grip"></div>`+html;sheetWrap.classList.add("open");sheetEl.scrollTop=0;}
function closeSheet(){sheetWrap.classList.remove("open");}
const BTN_CANCEL=()=>esc(t("cancel")),BTN_SAVE=()=>esc(t("save"));

function openOdo(){
  const b=B();
  openSheet(`<h3>${esc(t("odo_update"))}</h3>
    <div class="field"><label for="odoInput">${esc(bikeName(b))} · ${esc(t("odo_now",{u:uL()}))}</label><input id="odoInput" inputmode="numeric" value="${dU(b.odo)}"></div>
    <div class="note">${esc(t("odo_note"))}</div>
    <div class="sheet-actions"><button class="btn ghost" id="odoCancel">${BTN_CANCEL()}</button><button class="btn primary" id="odoSave">${BTN_SAVE()}</button></div>`);
  $("#odoInput").focus();$("#odoCancel").onclick=closeSheet;
  $("#odoSave").onclick=()=>{b.odo=inKm($("#odoInput").value);save();closeSheet();fillSettings();renderAll();toast(t("t_odo_done"));};
}
function openConsumable(id){
  const b=B(),c=id?b.consumables.find(x=>x.id===id):null,isNew=!c;
  openSheet(`<h3>${esc(t(isNew?"part_add":"part_edit"))}</h3>
    <div class="two"><div class="field" style="flex:0 0 74px"><label for="cEmoji">${esc(t("icon"))}</label><input id="cEmoji" value="${c?esc(c.emoji):"🔧"}" maxlength="2"></div>
      <div class="field"><label for="cName">${esc(t("name"))}</label><input id="cName" value="${c?esc(c.name):""}" placeholder="${esc(t("ph_part"))}"></div></div>
    <div class="two"><div class="field"><label for="cCycle">${esc(t("cycle_dist",{u:uL()}))}</label><input id="cCycle" inputmode="numeric" value="${c?(c.cycle?dU(c.cycle):""):dU(5000)}" placeholder="${esc(t("ph_cycle"))}"></div>
      <div class="field"><label for="cMonths">${esc(t("cycle_months"))}</label><input id="cMonths" inputmode="numeric" value="${c&&c.months?c.months:""}" placeholder="12"></div></div>
    <div class="two"><div class="field"><label for="cLast">${esc(t("last_dist",{u:uL()}))}</label><input id="cLast" inputmode="numeric" value="${c?dU(c.last):dU(b.odo)}"></div>
      <div class="field"><label for="cLastDate">${esc(t("last_date"))}</label><input id="cLastDate" type="date" value="${c?esc(c.lastDate||""):today()}"></div></div>
    <div class="note" style="margin:-4px 0 12px">${t("part_note_html")}</div>
    <div class="sheet-actions">${!isNew?`<button class="btn ghost" id="cDelete" style="flex:0 0 44px;color:var(--crit)" aria-label="${esc(t("delete"))}">🗑</button>`:""}
      <button class="btn ghost" id="cCancel">${BTN_CANCEL()}</button><button class="btn primary" id="cSave">${BTN_SAVE()}</button></div>`);
  $("#cCancel").onclick=closeSheet;
  $("#cSave").onclick=()=>{
    const name=$("#cName").value.trim();if(!name){toast(t("t_need_name"));return;}
    const cycle=inKm($("#cCycle").value),months=num($("#cMonths").value),lastDate=$("#cLastDate").value||"";
    if(!cycle&&!months){toast(t("t_need_cycle"));return;}
    if(months&&!lastDate){toast(t("t_need_date"));return;}
    const obj={emoji:$("#cEmoji").value.trim()||"🔧",name,cycle,months,last:inKm($("#cLast").value),lastDate};
    if(isNew){obj.id=uid();b.consumables.push(obj);}else Object.assign(c,obj);
    save();closeSheet();renderAll();toast(t("t_saved"));
  };
  if(!isNew)$("#cDelete").onclick=()=>{b.consumables=b.consumables.filter(x=>x.id!==id);save();closeSheet();renderAll();toast(t("t_deleted"));};
}

/* service record add / edit */
function openHist(id,presetItem){
  const b=B(),h=id?b.history.find(x=>x.id===id):null,isNew=!h;
  if(id&&!h)return;
  openSheet(`<h3>${esc(t(isNew?(presetItem?"hist_replaced":"add_hist"):"hist_edit"))}</h3>
    <div class="two"><div class="field"><label for="hDate">${esc(t("date"))}</label><input id="hDate" type="date" value="${h?esc(h.date):today()}"></div>
      <div class="field"><label for="hKm">${esc(t("odo_label",{u:uL()}))}</label><input id="hKm" inputmode="numeric" value="${h?(h.km?dU(h.km):""):(b.odo?dU(b.odo):"")}"></div></div>
    <div class="field"><label for="hItem">${esc(t("item"))}</label><input id="hItem" list="hItems" value="${h?esc(h.item):esc(presetItem||"")}" placeholder="${esc(t("ph_part"))}">
      <datalist id="hItems">${b.consumables.map(c=>`<option value="${esc(c.name)}">`).join("")}</datalist></div>
    <div class="field"><label for="hCost">${esc(t("cost_opt",{c:curSymbol()}))}</label><input id="hCost" inputmode="decimal" value="${h&&h.cost?h.cost:""}" placeholder="0"></div>
    <div class="field"><label for="hMemo">${esc(t("memo_opt"))}</label><input id="hMemo" value="${h?esc(h.memo||""):""}" placeholder="${esc(t("ph_hmemo"))}"></div>
    <div class="note">${esc(t("hist_sheet_note"))}</div>
    <div class="sheet-actions">${!isNew?`<button class="btn ghost" id="hDelete" style="flex:0 0 44px;color:var(--crit)" aria-label="${esc(t("delete"))}">🗑</button>`:""}
      <button class="btn ghost" id="hCancel">${BTN_CANCEL()}</button><button class="btn primary" id="hSave">${BTN_SAVE()}</button></div>`);
  $("#hCancel").onclick=closeSheet;
  $("#hSave").onclick=()=>{
    const item=$("#hItem").value.trim();if(!item){toast(t("t_need_item"));return;}
    const km=inKm($("#hKm").value),match=b.consumables.find(c=>c.name===item);
    const obj={date:$("#hDate").value||today(),km,item,emoji:match?match.emoji:(h?h.emoji:"🔧"),cost:parseMoney($("#hCost").value),memo:$("#hMemo").value.trim()};
    let bumped=false;
    if(isNew){obj.id=uid();b.history.unshift(obj);
      if(match&&km>=(match.last||0)){match.last=km;match.lastDate=obj.date;}
      bumped=bumpOdo(b,km);}
    else Object.assign(h,obj);
    save();closeSheet();fillSettings();renderAll();
    toast(isNew?(bumped?t("t_odo_synced",{v:fDU(km)}):t("t_hist_added")):t("t_updated"));
  };
  if(!isNew)$("#hDelete").onclick=()=>{b.history=b.history.filter(x=>x.id!==id);save();closeSheet();renderAll();toast(t("t_deleted"));};
}

/* cost add / edit */
function openExpense(id){
  const b=B(),x=id?b.expenses.find(e=>e.id===id):null,isNew=!x;
  if(id&&!x)return;
  let cat=x?x.cat:"fuel";
  openSheet(`<h3>${esc(t(isNew?"add_cost":"cost_edit"))}</h3>
    <div class="field"><label>${esc(t("category"))}</label><div class="chips" id="xCats">${Object.keys(EXP_ICONS).map(k=>
      `<button type="button" data-c="${k}" class="${k===cat?"on":""}">${expIcon(k)} ${esc(expName(k))}</button>`).join("")}</div></div>
    <div class="two"><div class="field"><label for="xAmt">${esc(t("amount",{c:curSymbol()}))}</label><input id="xAmt" inputmode="decimal" value="${x?x.amount:""}" placeholder="0"></div>
      <div class="field"><label for="xDate">${esc(t("date"))}</label><input id="xDate" type="date" value="${x?esc(x.date):today()}"></div></div>
    <div id="xFuel" ${cat==="fuel"?"":"hidden"}>
      <div class="two"><div class="field"><label for="xLiters">${esc(t("fuel_vol",{v:vL()}))}</label><input id="xLiters" inputmode="decimal" value="${x&&x.liters?volShow(x.liters):""}" placeholder="${isMi()?"2.8":"10.5"}"></div>
        <div class="field"><label for="xOdo">${esc(t("fuel_odo",{u:uL()}))}</label><input id="xOdo" inputmode="numeric" value="${x&&x.odo?dU(x.odo):""}" placeholder="${esc(t("now_fmt",{v:fD(b.odo)}))}"></div></div>
      <div class="note" style="margin:-6px 0 12px">${t("fuel_note_html")}</div>
    </div>
    <div id="xIns" ${cat==="ins"?"":"hidden"}>
      <div class="two"><div class="field"><label for="xInsurer">${esc(t("insurer_opt"))}</label><input id="xInsurer" value="${x?esc(x.insurer||""):""}" placeholder="${esc(t("ph_insurer"))}"></div>
        <div class="field"><label for="xExpiry">${esc(t("expiry_opt"))}</label><input id="xExpiry" type="date" value="${x&&x.expiry?esc(x.expiry):""}"></div></div>
      <div class="note" style="margin:-6px 0 12px">${esc(t("ins_note"))}</div>
    </div>
    <div class="field"><label for="xMemo">${esc(t("memo_opt"))}</label><input id="xMemo" value="${x?esc(x.memo||""):""}" placeholder="${esc(t("ph_xmemo"))}"></div>
    <div class="sheet-actions">${!isNew?`<button class="btn ghost" id="xDelete" style="flex:0 0 44px;color:var(--crit)" aria-label="${esc(t("delete"))}">🗑</button>`:""}
      <button class="btn ghost" id="xCancel">${BTN_CANCEL()}</button><button class="btn primary" id="xSave">${BTN_SAVE()}</button></div>`);
  $$("#xCats button").forEach(c=>c.onclick=()=>{cat=c.dataset.c;$$("#xCats button").forEach(y=>y.classList.toggle("on",y===c));$("#xIns").hidden=(cat!=="ins");$("#xFuel").hidden=(cat!=="fuel");});
  $("#xCancel").onclick=closeSheet;
  $("#xSave").onclick=()=>{
    const amount=parseMoney($("#xAmt").value);if(!amount){toast(t("t_need_amount"));return;}
    const obj={date:$("#xDate").value||today(),cat,amount,memo:$("#xMemo").value.trim()};
    if(cat==="ins"){obj.insurer=$("#xInsurer").value.trim();obj.expiry=$("#xExpiry").value||"";}
    let bumped=false;
    if(cat==="fuel"){const L=inLiters($("#xLiters").value),od=inKm($("#xOdo").value);
      if(L>0)obj.liters=L;if(od>0){obj.odo=od;bumped=bumpOdo(b,od);}}
    if(isNew){obj.id=uid();b.expenses.unshift(obj);}
    else{delete x.insurer;delete x.expiry;delete x.liters;delete x.odo;Object.assign(x,obj);}
    save();closeSheet();fillSettings();renderAll();
    toast(bumped?t("t_odo_synced",{v:fDU(obj.odo)}):(isNew?t("t_cost_added"):t("t_updated")));
  };
  if(!isNew)$("#xDelete").onclick=()=>{b.expenses=b.expenses.filter(e=>e.id!==id);save();closeSheet();renderAll();toast(t("t_deleted"));};
}

/* service history report */
function buildReport(b){
  const name=[b.mfr,b.model].filter(Boolean).join(" ")||t("my_bike");
  const hist=[...b.history].sort((x,y)=>(x.date<y.date?1:-1));
  const total=hist.reduce((s,h)=>s+(Number(h.cost)||0),0);
  const info=[yearText(b.year),b.plate||"",t("odo_short",{v:fDU(b.odo)})].filter(Boolean).join(" · ");
  const head=t("rp_records",{n:hist.length,s:money(total)});
  let text=`[${t("report")}] ${name}\n${info}\n${t("rp_date",{d:today()})}\n\n■ ${head}\n`;
  text+=hist.length?hist.map(h=>`· ${h.date} | ${fDU(h.km)} | ${h.item}${h.cost?" | "+money(h.cost):""}${h.memo?" | "+h.memo:""}`).join("\n"):"· "+t("rp_none");
  text+=`\n\n■ ${t("rp_parts")}\n`+b.consumables.map(c=>{const s=status(c);
    return `· ${c.name}: ${s.label} (${s.text} / ${t("every",{v:cycleText(c)})})`;}).join("\n");
  text+=`\n\n— ${t("rp_made")}`;
  const html=`<h1>${esc(t("report"))}</h1><div class="p-sub">${esc(name)} · ${esc(info)} · ${esc(t("rp_date",{d:today()}))}</div>
    <h2>${esc(head)}</h2>
    <table><thead><tr><th>${esc(t("date"))}</th><th class="r">${esc(t("odometer"))}</th><th>${esc(t("item"))}</th><th class="r">${esc(t("cost"))}</th><th>${esc(t("memo"))}</th></tr></thead><tbody>
    ${hist.length?hist.map(h=>`<tr><td>${esc(h.date)}</td><td class="r">${esc(fDU(h.km))}</td><td>${esc(h.item)}</td><td class="r">${h.cost?esc(money(h.cost)):"-"}</td><td>${esc(h.memo||"")}</td></tr>`).join("")
      :`<tr><td colspan="5">${esc(t("rp_none"))}</td></tr>`}</tbody></table>
    <h2>${esc(t("rp_parts"))}</h2>
    <table><thead><tr><th>${esc(t("item"))}</th><th class="r">${esc(t("interval"))}</th><th class="r">${esc(t("last_done"))}</th><th>${esc(t("status"))}</th></tr></thead><tbody>
    ${b.consumables.map(c=>{const s=status(c);return `<tr><td>${esc(c.name)}</td><td class="r">${esc(cycleText(c))}</td><td class="r">${c.cycle>0?esc(fDU(c.last)):esc(c.lastDate||"-")}</td><td>${esc(s.label)} (${esc(s.text)})</td></tr>`;}).join("")}
    </tbody></table><div class="p-foot">${esc(t("rp_foot"))}</div>`;
  return {text,html,count:hist.length};
}
function openReport(){
  const b=B(),r=buildReport(b);
  openSheet(`<h3>${esc(t("report"))}</h3>
    <div class="note" style="margin-bottom:8px">${esc(t("rp_note"))}</div>
    <div class="preview">${esc(r.text)}</div>
    <div class="sheet-actions" style="margin-top:12px"><button class="btn primary" id="rpCopy">📋 ${esc(t("copy_text"))}</button>
      <button class="btn ghost" id="rpPrint">🖨️ ${esc(t("print_pdf"))}</button></div>
    <button class="btn ghost block" id="rpShare" style="margin-top:10px">${esc(t("share"))}</button>`);
  $("#rpCopy").onclick=()=>copyText(r.text,t("t_report_copied"));
  $("#rpPrint").onclick=()=>{$("#printArea").innerHTML=r.html;
    try{window.print();}catch(e){toast(t("t_no_print"));}};
  $("#rpShare").onclick=()=>{
    if(navigator.share)navigator.share({title:t("report"),text:r.text}).catch(()=>{});else copyText(r.text,t("t_report_copied"));};
}

/* pre-ride checklist */
function openCheck(group){
  const b=B();
  if(b.checkedDate!==today()){b.checked={};b.checkedDate=today();} // pre-ride check resets every day
  let g=group||"ride";
  function paint(){
    const items=state.checkItems.filter(i=>i.g===g),map=g==="ride"?b.checked:state.tourChecked;
    const done=items.filter(i=>map[i.id]).length;
    openSheet(`<h3>${esc(t(g==="ride"?"q_check":"tour_kit"))}</h3>
      <div class="seg" id="ckSeg" style="margin-bottom:6px">
        <button data-g="ride" class="${g==="ride"?"on":""}">🧰 ${esc(t("q_check"))}</button>
        <button data-g="tour" class="${g==="tour"?"on":""}">🎒 ${esc(t("tour_kit"))}</button></div>
      <div class="chk-progress">${esc(t("ck_progress",{d:done,n:items.length}))}${g==="ride"?" · "+esc(bikeName(b)):""}</div>
      <div id="ckList">${items.map(i=>`<div class="chk ${map[i.id]?"on":""}" data-id="${esc(i.id)}"><span class="box">✓</span><span class="ct">${esc(i.t)}</span>
        <button class="del" data-del="${esc(i.id)}" aria-label="${esc(t("delete"))}">✕</button></div>`).join("")||`<div class="note" style="padding:14px 2px">${esc(t("ck_empty"))}</div>`}</div>
      <div class="add-line"><input id="ckNew" aria-label="${esc(t("ck_add_ph"))}" placeholder="${esc(t("ck_add_ph"))}"><button class="btn ghost" id="ckAdd">${esc(t("add"))}</button></div>
      <div class="sheet-actions" style="margin-top:14px">
        ${g==="ride"?`<button class="btn ghost" id="ckClose">${esc(t("close"))}</button><button class="btn primary" id="ckDone">${esc(t("ck_done"))}</button>`
                    :`<button class="btn ghost" id="ckReset">${esc(t("ck_reset"))}</button><button class="btn primary" id="ckClose">${esc(t("close"))}</button>`}</div>`);
    $$("#ckSeg button").forEach(x=>x.onclick=()=>{g=x.dataset.g;paint();});
    $$("#ckList .chk").forEach(row=>row.onclick=e=>{
      const del=e.target.closest("[data-del]");
      if(del){state.checkItems=state.checkItems.filter(i=>i.id!==del.dataset.del);save();paint();return;}
      const id=row.dataset.id;if(map[id])delete map[id];else map[id]=true;save();paint();});
    $("#ckAdd").onclick=()=>{const v=$("#ckNew").value.trim();if(!v){toast(t("t_ck_need"));return;}
      state.checkItems.push({id:"u"+uid(),g,t:v});save();paint();};
    $("#ckClose").onclick=()=>{closeSheet();renderDash();};
    if(g==="ride")$("#ckDone").onclick=()=>{
      if(done<items.length){toast(t("t_ck_left",{n:items.length-done}));return;}
      b.lastCheck=today();save();closeSheet();renderDash();toast(t("t_ck_ok"));};
    else $("#ckReset").onclick=()=>{state.tourChecked={};save();paint();};
  }
  paint();
}

/* ride log add / edit (several photos) */
const MAX_PHOTOS=10;
let draft=[];
function openLogEdit(id){
  const b=B(),l=id?b.logs.find(x=>x.id===id):null,isNew=!l;
  draft=l?(l.photos||[]).map(r=>({ref:r})):[];
  openSheet(`<h3>${esc(t(isNew?"log_new":"log_edit"))}</h3>
    <div class="field"><div class="photo-head"><label>${esc(t("photos_label",{n:MAX_PHOTOS}))}</label><span class="pc num" id="photoCount"></span></div>
      <div class="thumbstrip" id="thumbs"></div>
      <input type="file" id="photoInput" accept="image/*" multiple hidden>
      <div class="note">${esc(t("photos_note"))}</div></div>
    <div class="two"><div class="field"><label for="lDate">${esc(t("date"))}</label><input id="lDate" type="date" value="${l?esc(l.date):today()}"></div>
      <div class="field"><label for="lDist">${esc(t("day_dist",{u:uL()}))}</label><input id="lDist" inputmode="numeric" value="${l&&l.dist?dU(l.dist):""}" placeholder="${isMi()?"110":"180"}"></div></div>
    <div class="field"><label for="lTitle">${esc(t("title"))}</label><input id="lTitle" value="${l?esc(l.title):""}" placeholder="${esc(t("ph_ltitle"))}"></div>
    <div class="field"><label for="lPlace">${esc(t("place"))}</label><input id="lPlace" value="${l?esc(l.place||""):""}" placeholder="${esc(t("ph_lplace"))}"></div>
    <div class="field"><label for="lMemo">${esc(t("memo"))}</label><textarea id="lMemo" placeholder="${esc(t("ph_lmemo"))}">${l?esc(l.memo||""):""}</textarea></div>
    <div class="sheet-actions">${!isNew?`<button class="btn ghost" id="lDelete" style="flex:0 0 44px;color:var(--crit)" aria-label="${esc(t("delete"))}">🗑</button>`:""}
      <button class="btn ghost" id="lCancel">${BTN_CANCEL()}</button><button class="btn primary" id="lSave">${BTN_SAVE()}</button></div>`);
  renderThumbs();
  $("#thumbs").addEventListener("click",e=>{
    if(e.target.closest(".add")){if(draft.length>=MAX_PHOTOS){toast(t("t_max_photos",{n:MAX_PHOTOS}));return;}$("#photoInput").click();return;}
    const rm=e.target.closest("[data-rm]");if(rm){draft.splice(+rm.dataset.rm,1);renderThumbs();}});
  $("#photoInput").onchange=handlePhotos;$("#lCancel").onclick=closeSheet;
  let saving=false;
  $("#lSave").onclick=async()=>{
    if(saving)return;
    const title=$("#lTitle").value.trim();
    if(!title&&draft.length===0){toast(t("t_need_title"));return;}
    saving=true;
    const form={date:$("#lDate").value||today(),dist:inKm($("#lDist").value),title,place:$("#lPlace").value.trim(),memo:$("#lMemo").value.trim()};
    const refs=[];
    for(const d of draft){
      if(d.ref){refs.push(d.ref);continue;}
      const pid="p_"+uid();
      if(await idbPut(pid,d.data)){photoCache.set(pid,d.data);refs.push(pid);}else refs.push(d.data);
    }
    const old=l?(l.photos||[]):[];
    old.filter(r=>refs.indexOf(r)<0&&!isData(r)).forEach(r=>{idbDel(r);photoCache.delete(r);});
    form.photos=refs;
    if(isNew){form.id=uid();b.logs.unshift(form);}else{delete l.km;Object.assign(l,form);}
    const ok=save();closeSheet();renderAll();
    if(ok)toast(t("t_log_saved"));
  };
  if(!isNew)$("#lDelete").onclick=()=>{(l.photos||[]).forEach(r=>{if(!isData(r)){idbDel(r);photoCache.delete(r);}});
    b.logs=b.logs.filter(x=>x.id!==id);save();closeSheet();renderAll();toast(t("t_deleted"));};
}
function renderThumbs(){
  const c=$("#thumbs");if(!c)return;
  c.innerHTML=draft.map((d,i)=>`<div class="th">${d.ref?imgTag(d.ref):`<img src="${d.data}" alt="">`}<button data-rm="${i}" aria-label="${esc(t("photo_remove"))}">✕</button></div>`).join("")
    +(draft.length<MAX_PHOTOS?`<div class="add" role="button" aria-label="${esc(t("photo_add"))}">＋</div>`:"");
  hydrate(c);
  const pc=$("#photoCount");if(pc)pc.textContent=draft.length+" / "+MAX_PHOTOS;
}
function handlePhotos(e){
  const room=MAX_PHOTOS-draft.length,all=[...e.target.files],files=all.slice(0,room);
  if(all.length>room)toast(t("t_photos_cut",{n:MAX_PHOTOS,k:files.length}));
  if(files.length&&files[0].lastModified&&draft.length===0&&$("#lDate"))$("#lDate").value=iso(new Date(files[0].lastModified));
  files.forEach(f=>{const reader=new FileReader();
    reader.onload=ev=>shrinkImage(ev.target.result,d=>{if(draft.length<MAX_PHOTOS){draft.push({data:d});renderThumbs();}});
    reader.readAsDataURL(f);});
  e.target.value="";
}
function shrinkImage(src,cb){
  const img=new Image();
  img.onload=()=>{const max=1280;let w=img.width,h=img.height;
    if(w>max||h>max){const r=Math.min(max/w,max/h);w=Math.round(w*r);h=Math.round(h*r);}
    const cv=document.createElement("canvas");cv.width=w;cv.height=h;cv.getContext("2d").drawImage(img,0,0,w,h);
    try{cb(cv.toDataURL("image/jpeg",0.78));}catch(e){cb(src);}};
  img.onerror=()=>cb(src);img.src=src;
}
function copyText(text,msg){
  const m=typeof msg==="string"?msg:t("t_copied");
  const done=()=>toast(m);
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(done).catch(()=>fallbackCopy(text,done));
  else fallbackCopy(text,done);
}
function fallbackCopy(text,done){
  const ta=document.createElement("textarea");ta.value=text;ta.style.position="fixed";ta.style.opacity="0";
  document.body.appendChild(ta);ta.focus();ta.select();
  try{document.execCommand("copy");done();}catch(e){toast(t("t_copy_fail"));}
  document.body.removeChild(ta);
}
function shareLog(l){
  const text=composeShare(l);
  if(navigator.share)navigator.share({title:l.title||t("ride_log"),text}).catch(()=>{});
  else copyText(text,t("t_log_copied"));
}
