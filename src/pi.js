
/* ============================================================
   Pi Network login + Garage Pro (Pi SDK 2.0)
   - In the Pi Browser the app signs in automatically with Pi.
   - The access token is checked on our server (/api/me → Pi /v2/me).
   - Garage Pro: one payment of PRO_PRICE Pi, approved/completed by our server,
     which also keeps the "who is Pro" record. The phone only caches it.
   ============================================================ */
let PI_SANDBOX=false;
function withTimeout(p,ms){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),ms))]);}
async function postJSON(url,body){
  try{
    const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body||{})});
    let data=null;try{data=await r.json();}catch(e){}
    return {ok:r.ok,status:r.status,data:data||{}};
  }catch(e){return {ok:false,status:0,data:{error:"network"}};}
}
function setPro(on){
  PI.pro=!!on;
  if(on)flag("rg_pro","1");else{try{localStorage.removeItem("rg_pro");}catch(e){}}
  renderPi();renderGarage();renderMaint();
}
async function piBoot(){
  try{const r=await withTimeout(fetch("/api/config",{cache:"no-store"}),5000);
    if(r.ok){const c=await r.json();PI_SANDBOX=!!c.sandbox;if(c.shareUrl)PI_SHARE_URL=c.shareUrl;}}catch(e){}
  if(!window.Pi){renderPi();return;}
  try{await Pi.init({version:"2.0",sandbox:PI_SANDBOX});PI.sdk=true;}catch(e){PI.sdk=false;}
  renderPi();
  if(PI.sdk)piLogin(true);
}
async function piLogin(silent){
  if(PI.busy)return;
  if(!PI.sdk){if(!silent)toast(t("t_pi_open"));return;}
  PI.busy=true;PI.error="";renderPi();
  try{
    const auth=await withTimeout(Pi.authenticate(["username","payments"],onIncompletePaymentFound),silent?12000:40000);
    const v=await postJSON("/api/me",{accessToken:auth.accessToken});
    if(!v.ok||!v.data.username)throw new Error("verify");
    PI.user={uid:v.data.uid,username:v.data.username};PI.token=auth.accessToken;
    markPiAndroid(); // signing in with Pi means we are inside the Pi Browser
    setPro(!!v.data.pro);
    if(!silent)toast(t("t_pi_hi",{n:PI.user.username}));
    if(PI.pending){const pid=PI.pending;PI.pending=null;finishIncomplete(pid);}
  }catch(e){
    PI.error=(e&&e.message==="timeout")?"timeout":"fail";
    if(!silent)toast(t(PI.error==="timeout"?"t_pi_open":"t_pi_fail"));
  }
  PI.busy=false;PI.tried=true;renderPi();
}
/* A payment started earlier but not finished: hand it to our server once we know who the user is */
function onIncompletePaymentFound(payment){
  if(payment&&payment.identifier){PI.pending=payment.identifier;if(PI.token){PI.pending=null;finishIncomplete(payment.identifier);}}
}
async function finishIncomplete(paymentId){
  const r=await postJSON("/api/incomplete",{paymentId,accessToken:PI.token});
  if(r.ok&&r.data.pro){setPro(true);toast(t("t_pro_restored"));}
}

/* ---------- Garage Pro purchase ---------- */
function buyPro(){
  if(isPro()&&PI.pro){toast(t("t_pro_already"));return;}
  if(!PI.user){if(!PI.sdk){toast(t("t_pi_open"));return;}piLogin(false);return;}
  if(PI.paying)return;
  PI.paying=true;renderPi();
  const done=msg=>{PI.paying=false;renderPi();if(msg)toast(msg);};
  try{
    Pi.createPayment({amount:PRO_PRICE,memo:"Rider Garage Pro (lifetime)",metadata:{product:"garage_pro"}},{
      onReadyForServerApproval:async paymentId=>{
        const r=await postJSON("/api/pay/approve",{paymentId,accessToken:PI.token});
        if(!r.ok)done(t(r.data.error==="already_pro"?"t_pro_already":"t_pay_error"));
      },
      onReadyForServerCompletion:async paymentId=>{
        const r=await postJSON("/api/pay/complete",{paymentId,accessToken:PI.token});
        if(r.ok&&r.data.pro){done();setPro(true);openProWelcome();}
        else done(t("t_pay_pending"));
      },
      onCancel:()=>done(t("t_pay_cancel")),
      onError:()=>done(t("t_pay_error"))
    });
  }catch(e){done(t("t_pay_error"));}
}
function proFeaturesHTML(){
  return `<ul class="pro-list">
    <li><span>🏍️</span><div><b>${esc(t("pro_f1"))}</b><small>${esc(t("pro_f1d"))}</small></div></li>
    <li><span>📄</span><div><b>${esc(t("pro_f2"))}</b><small>${esc(t("pro_f2d"))}</small></div></li>
    <li><span>☁️</span><div><b>${esc(t("pro_f3"))}</b><small>${esc(t("pro_f3d"))}</small></div></li></ul>`;
}
function openProSheet(reason){
  const lead=reason?t("pro_why_"+reason):t("pro_lead");
  const signedIn=!!PI.user;
  openSheet(`<h3>Garage Pro</h3>
    <div class="note" style="margin-bottom:10px">${esc(lead)}</div>
    ${proFeaturesHTML()}
    <div class="pro-price"><b class="num">${PRO_PRICE} π</b><span>${esc(t("pro_once"))}</span></div>
    <button class="btn primary block" id="proBuy" style="padding:13px" ${PI.paying?"disabled":""}>${esc(signedIn?t("pro_buy",{n:PRO_PRICE}):t("pi_login"))}</button>
    <div class="note" style="margin-top:10px">${esc(t(signedIn?"pro_note":"pi_need_browser"))}</div>
    <button class="btn ghost block" id="proLater" style="margin-top:10px">${esc(t("later"))}</button>`);
  $("#proBuy").onclick=()=>{closeSheet();buyPro();};
  $("#proLater").onclick=closeSheet;
}
function openProWelcome(){
  openSheet(`<h3>🎉 ${esc(t("pro_welcome"))}</h3>
    <div class="note" style="margin-bottom:10px">${esc(t("pro_welcome_d"))}</div>${proFeaturesHTML()}
    <button class="btn primary block" id="pwOk" style="margin-top:6px">${esc(t("ok"))}</button>`);
  $("#pwOk").onclick=closeSheet;
}

/* ---------- Cloud backup (Pro) — records only, photos stay on the phone ---------- */
function openCloud(){
  if(!isPro()){openProSheet("cloud");return;}
  if(!PI.user){PI.sdk?piLogin(false):toast(t("t_pi_open"));return;}
  openSheet(`<h3>☁️ ${esc(t("cloud_title"))}</h3>
    <div class="note" style="margin-bottom:12px">${t("cloud_note_html")}</div>
    <button class="btn primary block" id="cdSave" style="padding:13px">☁️ ${esc(t("cloud_save"))}</button>
    <button class="btn ghost block" id="cdLoad" style="margin-top:10px">⤵️ ${esc(t("cloud_load"))}</button>
    <button class="btn ghost block" id="cdDel" style="margin-top:10px;color:var(--crit)">${esc(t("cloud_delete"))}</button>`);
  $("#cdSave").onclick=async()=>{
    const r=await postJSON("/api/backup/save",{accessToken:PI.token,data:stateWithoutPhotos()});
    if(r.ok){flag("rg_cloud_at",new Date().toISOString());closeSheet();toast(t("t_cloud_saved"));renderPi();}
    else toast(t(r.data.error==="too_big"?"t_cloud_big":"t_cloud_fail"));
  };
  $("#cdLoad").onclick=async()=>{
    const r=await postJSON("/api/backup/load",{accessToken:PI.token});
    if(!r.ok){toast(t("t_cloud_fail"));return;}
    if(!r.data.found){toast(t("t_cloud_none"));return;}
    openSheet(`<h3>${esc(t("cloud_load_q"))}</h3>
      <div class="note" style="margin-bottom:14px">${esc(t("cloud_load_note",{d:(r.data.savedAt||"").slice(0,16).replace("T"," ")}))}</div>
      <div class="sheet-actions"><button class="btn ghost" id="clNo">${esc(t("cancel"))}</button><button class="btn primary" id="clYes">${esc(t("cloud_load"))}</button></div>`);
    $("#clNo").onclick=closeSheet;
    $("#clYes").onclick=async()=>{
      try{await applyRestore({state:r.data.data});closeSheet();fillSettings();renderAll();switchTab("dash");toast(t("t_restored"));}
      catch(e){toast(t("t_bad_format"));}
    };
  };
  $("#cdDel").onclick=async()=>{
    const r=await postJSON("/api/backup/delete",{accessToken:PI.token});
    if(r.ok){try{localStorage.removeItem("rg_cloud_at");}catch(e){}closeSheet();toast(t("t_cloud_deleted"));renderPi();}
    else toast(t("t_cloud_fail"));
  };
}

/* ---------- Settings cards ---------- */
function renderPi(){
  const chip=$("#piChip"),card=$("#piCard");
  if(PI.user){chip.hidden=false;chip.innerHTML=`<span class="pi-dot">π</span><span class="pi-name-t">${esc(PI.user.username)}</span>${isPro()?` <span class="pro-tag">PRO</span>`:""}`;}
  else chip.hidden=true;
  let html;
  if(PI.user){
    html=`<div class="pi-row"><span class="pi-badge">π</span><div class="pi-main">
      <div class="pi-name">@${esc(PI.user.username)}</div><div class="pi-sub">${esc(t("pi_signed"))}</div></div>
      <span class="pill good">${esc(t("pi_verified"))}</span></div>`;
  }else if(PI.busy){
    html=`<div class="pi-row"><span class="pi-badge">π</span><div class="pi-main">
      <div class="pi-name">${esc(t("pi_connecting"))}</div><div class="pi-sub">${esc(t("pi_wait"))}</div></div></div>`;
  }else{
    const sub=(!PI.sdk||PI.error==="timeout")?t("pi_need_browser"):(PI.error?t("pi_failed"):t("pi_not_signed"));
    html=`<div class="pi-row"><span class="pi-badge">π</span><div class="pi-main">
      <div class="pi-name">${esc(t("pi_guest"))}</div><div class="pi-sub">${esc(sub)}</div></div></div>
      <button class="btn primary block" id="piLoginBtn" style="margin-top:12px">${esc(t("pi_login"))}</button>
      <div class="note" style="margin-top:10px">${esc(t("pi_note_out"))}</div>`;
  }
  card.innerHTML=html;
  const lb=$("#piLoginBtn");if(lb)lb.onclick=()=>piLogin(false);

  const pc=$("#proCard");
  if(isPro()){
    pc.innerHTML=`<div class="pi-row"><span class="pi-badge">★</span><div class="pi-main">
      <div class="pi-name">Garage Pro</div><div class="pi-sub">${esc(t("pro_active"))}</div></div>
      <span class="pill good">PRO</span></div>`;
  }else{
    pc.innerHTML=`<div class="pi-row"><span class="pi-badge">★</span><div class="pi-main">
      <div class="pi-name">Garage Pro</div><div class="pi-sub">${esc(t("pro_short"))}</div></div></div>
      <button class="btn primary block" id="proOpen" style="margin-top:12px" ${PI.paying?"disabled":""}>${esc(PI.paying?t("pro_paying"):t("pro_buy",{n:PRO_PRICE}))}</button>`;
    $("#proOpen").onclick=()=>openProSheet(null);
  }
  const cb=$("#cloudBtn");
  if(cb){
    const at=flag("rg_cloud_at");
    cb.innerHTML=`☁️ ${esc(t("cloud_title"))}${isPro()?(at?` <small style="color:var(--muted);font-weight:500">· ${esc(at.slice(0,10))}</small>`:""):` <span class="pro-tag">PRO</span>`}`;
    cb.onclick=openCloud;
  }
}
$("#piChip").onclick=()=>switchTab("set");
renderPi();
piBoot();
