
/* ============================================================
   Pi Network login (Pi SDK 2.0)
   - In the Pi Browser the app signs in automatically with Pi.
   - The access token is checked on our server (/api/me → api.minepi.com/v2/me)
     before we trust the username. Nothing about the Pi account is saved on the phone.
   - Sandbox mode is switched on/off with the Vercel env var PI_SANDBOX=true.
   ============================================================ */
const PI={sdk:false,user:null,busy:false,tried:false,error:"",token:null};
let PI_SANDBOX=false;
function withTimeout(p,ms){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),ms))]);}
async function postJSON(url,body){
  const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body||{})});
  let data=null;try{data=await r.json();}catch(e){}
  return {ok:r.ok,status:r.status,data};
}
async function piBoot(){
  try{const r=await withTimeout(fetch("/api/config",{cache:"no-store"}),5000);
    if(r.ok){const c=await r.json();PI_SANDBOX=!!c.sandbox;}}catch(e){}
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
    if(!v.ok||!v.data||!v.data.username)throw new Error("verify");
    PI.user={uid:v.data.uid,username:v.data.username};PI.token=auth.accessToken;
    if(!silent)toast(t("t_pi_hi",{n:PI.user.username}));
  }catch(e){
    PI.error=(e&&e.message==="timeout")?"timeout":"fail";
    if(!silent)toast(t(PI.error==="timeout"?"t_pi_open":"t_pi_fail"));
  }
  PI.busy=false;PI.tried=true;renderPi();
}
/* A payment that was started earlier but not finished: let the server finish (or cancel) it */
function onIncompletePaymentFound(payment){
  try{postJSON("/api/incomplete",{paymentId:payment&&payment.identifier,txid:payment&&payment.transaction&&payment.transaction.txid}).catch(()=>{});}catch(e){}
}
function renderPi(){
  const chip=$("#piChip"),card=$("#piCard");
  if(PI.user){chip.hidden=false;chip.innerHTML=`<span class="pi-dot">π</span>${esc(PI.user.username)}`;}
  else chip.hidden=true;
  let html;
  if(PI.user){
    html=`<div class="pi-row"><span class="pi-badge">π</span><div class="pi-main">
      <div class="pi-name">@${esc(PI.user.username)}</div><div class="pi-sub">${esc(t("pi_signed"))}</div></div>
      <span class="pill good">${esc(t("pi_verified"))}</span></div>
      <div class="note" style="margin-top:10px">${esc(t("pi_note_in"))}</div>`;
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
}
$("#piChip").onclick=()=>switchTab("set");
renderPi();
piBoot();
