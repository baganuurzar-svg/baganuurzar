/* ================= Нэвтрэх / Бүртгүүлэх (Supabase Auth) ================= */
function nextUrl(){
  const n=new URLSearchParams(location.search).get("next")||"";
  return /^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(n)?n:"index.html";
}
function authErr(e){
  const m=(e&&e.message)||"";
  if(/invalid login credentials/i.test(m))return "Нэвтрэх нэр эсвэл нууц үг буруу байна";
  if(/email not confirmed/i.test(m))return "Имэйл хаяг баталгаажаагүй байна. Имэйлд ирсэн холбоосыг дарж баталгаажуулна уу (спам хавтсыг ч шалгаарай)";
  if(/email already registered/i.test(m))return "Энэ имэйл хаяг аль хэдийн бүртгэлтэй байна. Нэвтэрэх эсвэл «Нууц үгээ мартсан уу?»-г ашиглана уу";
  if(/user already registered|already been registered|already exists/i.test(m))return "Энэ имэйл эсвэл нэвтрэх нэр аль хэдийн бүртгэлтэй байна. Нэвтрэх эсвэл өөр нэр, имэйл сонгоно уу";
  if(/real email required/i.test(m))return "Бүртгүүлэхэд жинхэнэ имэйл хаяг заавал шаардана";
  if(/database error saving new user/i.test(m))return "Бүртгэл үүсгэхэд алдаа гарлаа. Нэвтрэх нэр, имэйлээ шалгаад дахин оролдоно уу";
  if(/password should be at least/i.test(m))return "Нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой";
  if(/should be different/i.test(m))return "Шинэ нууц үг одоогийнхоос ялгаатай байх ёстой";
  if(/unable to validate email|invalid email/i.test(m))return "Зөв имэйл хаяг оруулна уу";
  if(/rate limit|too many|security purposes|only request this/i.test(m))return "Хэт олон оролдлого хийлээ. Түр хүлээгээд дахин оролдоно уу";
  if(/captcha|turnstile/i.test(m)||(e&&e.code==="captcha_failed"))return "Хүн эсэхээ баталгаажуулж чадсангүй. Хуудсаа дахин ачаалаад дахин оролдоно уу";
  if(/failed to fetch|network/i.test(m))return "Серверт холбогдож чадсангүй. Интернэт холболтоо шалгана уу";
  if(/provider is not enabled|unsupported provider|validation_failed/i.test(m))return "Энэ нэвтрэх арга одоогоор идэвхгүй байна. Нэвтрэх нэр, нууц үгээр нэвтэрнэ үү";
  if(/popup|redirect|oauth/i.test(m))return "Нэвтрэх цонхыг нээж чадсангүй. Дахин оролдоно уу";
  return m||"Алдаа гарлаа — дахин оролдоно уу";
}
async function socialLogin(id){
  if(!SB){toast("Сервертэй холбогдоогүй байна");return}
  const provider=id==="google"?"google":"";
  if(!provider){toast("Энэ нэвтрэх арга дэмжигдэхгүй байна");return}
  const btns=document.querySelectorAll(".soc");
  if(btns.length&&btns[0].disabled)return;
  btns.forEach(b=>{b.disabled=true});
  try{
    try{
      const cfg=window.APP_CONFIG||{};
      const r=await fetch((cfg.SUPABASE_URL||"")+"/auth/v1/settings",{headers:{apikey:cfg.SUPABASE_ANON_KEY||""}});
      if(r.ok){
        const s=await r.json();
        if(s&&s.external&&s.external[provider]===false){
          btns.forEach(b=>{b.disabled=false});
          toast("Энэ нэвтрэх арга одоогоор идэвхгүй байна. Нэвтрэх нэр, нууц үгээр нэвтэрнэ үү");
          return;
        }
      }
    }catch(e){}
    try{sessionStorage.setItem("bgz4_oauth_next",nextUrl())}catch(e){}
    const back=new URL("login.html",location.href); back.search=""; back.hash="";
    const {error}=await SB.auth.signInWithOAuth({provider,options:{redirectTo:back.href}});
    if(error)throw error;
    setTimeout(()=>btns.forEach(b=>{b.disabled=false}),8000);
  }catch(err){
    btns.forEach(b=>{b.disabled=false});
    toast(authErr(err));
  }
}
function setBusy(btn,on){if(btn){btn.disabled=on;btn.classList.toggle("load",on)}}
/* Нэвтрэх нэрээр бүртгэлийн имэйлийг олно; олдохгүй бол хуучин shadow хаяг руу буулгана */
async function loginEmailByName(u){
  try{
    const {data,error}=await SB.rpc("email_for_username",{p_username:u});
    if(!error&&typeof data==="string"&&data)return data;
  }catch(e){}
  return userNameToEmail(u);
}
/* ================= Cloudflare Turnstile CAPTCHA ================= */
const CAP={w:{},err:{}};
function capRender(id){
  const el=$(id);
  if(!el||!window.turnstile||CAP.w[id]!=null||!el.isConnected||!el.offsetWidth)return;
  const light=document.documentElement.dataset.theme!=="dark";
  try{
    CAP.w[id]=turnstile.render(el,{
      sitekey:(window.APP_CONFIG||{}).TURNSTILE_SITE_KEY||"",
      theme:light?"light":"dark",
      language:"auto",
      callback:()=>{CAP.err[id]=false},
      "error-callback":()=>{CAP.err[id]=true},
      "expired-callback":()=>{CAP.err[id]=false}
    });
  }catch(e){}
}
function capToken(id){
  const wid=CAP.w[id];
  if(wid==null||!window.turnstile)return "";
  try{return turnstile.getResponse(wid)||""}catch(e){return ""}
}
function capReset(id){
  const wid=CAP.w[id];
  if(wid==null||!window.turnstile)return;
  try{turnstile.reset(wid)}catch(e){}
}
/* Динамикаар дахин рендэрлэгдэх форм (профайл) дээр хуучин widget-ийг цэвэрлэнэ */
function capClear(id){
  const wid=CAP.w[id];
  if(wid!=null&&window.turnstile){try{turnstile.remove(wid)}catch(e){}}
  CAP.w[id]=null; CAP.err[id]=false;
}
/* Token буцаана; widget харагдаж байгаа ч шийдэгдээгүй бол null (илгээхийг хориглоно).
   Widget огт ачаалагдаагүй/алдаатай бол "" буцааж, шийдвэрийг серверт үлдээнэ. */
function capTok(id){
  if(CAP.w[id]==null||CAP.err[id])return "";
  const t=capToken(id);
  if(!t){toast("Эхлээд хүн эсэхээ баталгаажуулна уу — дээрх шалгалтыг гүйцэтгэнэ үү");return null}
  return t;
}
function capOpts(t){return t?{options:{captchaToken:t}}:{}}
(function(){
  if(!((window.APP_CONFIG||{}).TURNSTILE_SITE_KEY))return;
  if(!$("loginCap")&&!$("forgotCap")&&!$("regCap")&&document.body.dataset.page!=="profile")return;
  window.__bagzCapOnload=function(){
    capRender("loginCap"); capRender("regCap"); capRender("profCap");
    const ff=$("forgotForm"); if(ff&&!ff.hidden)capRender("forgotCap");
  };
  if(window.turnstile){window.__bagzCapOnload();return}
  const s=document.createElement("script");
  s.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__bagzCapOnload";
  s.async=true; s.defer=true;
  document.head.appendChild(s);
})();
if($("loginForm")){
  const f=$("loginForm");
  f.addEventListener("submit",async e=>{
    e.preventDefault();
    if(!SB){toast("Сервертэй холбогдоогүй байна");return}
    const em=$("lEmail"), pw=$("lPass");
    [em,pw].forEach(x=>x.classList.remove("bad"));
    em.value=em.value.trim();
    let email="";
    if(!em.value){em.classList.add("bad");em.focus();toast("Нэвтрэх нэр эсвэл имэйлээ оруулна уу");return}
    let uname="";
    if(em.value.includes("@")){
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value)){em.classList.add("bad");em.focus();toast("Зөв имэйл хаяг оруулна уу");return}
      email=em.value.toLowerCase();
    }else{
      uname=em.value.toLowerCase();
      if(!USER_RE.test(uname)){em.classList.add("bad");em.focus();toast("Нэвтрэх нэр латин үсэг, тоо, доогуур зураас (_)-аас бүрдэж, 3–20 тэмдэгт байх ёстой");return}
    }
    if(!pw.value||pw.value.length<6){pw.classList.add("bad");pw.focus();toast("Нууц үгээ оруулна уу (6+ тэмдэгт)");return}
    const ct=capTok("loginCap"); if(ct===null)return;
    const btn=f.querySelector('button[type="submit"]'); setBusy(btn,true);
    try{
      if(uname)email=await loginEmailByName(uname);
      const {data,error}=await SB.auth.signInWithPassword({email,password:pw.value,...capOpts(ct)});
      if(error)throw error;
      const md=(data.user&&data.user.user_metadata)||{};
      const nm=md.name||md.full_name||"";
      flash("Тавтай морил"+(nm?", "+nm:"")+"!");
      location.href=nextUrl();
    }catch(err){capReset("loginCap");toast(authErr(err));setBusy(btn,false)}
  });
  ["lEmail","lPass"].forEach(id=>{$(id).addEventListener("input",clearBad);$(id).addEventListener("change",clearBad)});
  const fl=$("forgotLink"), bl=$("backLogin"), ff=$("forgotForm"), lf=$("loginForm"), pk=$("loginPick");
  const showForgot=on=>{
    if(!ff||!lf)return;
    ff.hidden=!on; lf.hidden=on;
    if(pk)pk.hidden=on;
    const h=$("loginH"); if(h)h.textContent=on?"Нууц үг сэргээх":"Нэвтрэх";
    if(on){const fe=$("fEmail"), le=$("lEmail"); if(fe){if(!fe.value&&le&&le.value.includes("@"))fe.value=le.value.trim(); fe.focus()} capRender("forgotCap")}
  };
  if(fl)fl.addEventListener("click",e=>{e.preventDefault();showForgot(true)});
  if(bl)bl.addEventListener("click",e=>{e.preventDefault();showForgot(false)});
  if(ff){
    ff.addEventListener("submit",async e=>{
      e.preventDefault();
      if(!SB){toast("Сервертэй холбогдоогүй байна");return}
      const fe=$("fEmail");
      fe.classList.remove("bad"); fe.value=fe.value.trim();
      if(!fe.value||!fe.checkValidity()){fe.classList.add("bad");fe.focus();toast("Зөв имэйл хаяг оруулна уу");return}
      const ct=capTok("forgotCap"); if(ct===null)return;
      const btn=ff.querySelector('button[type="submit"]'); if(btn&&btn.disabled)return; setBusy(btn,true);
      try{
        const ro={redirectTo:new URL("reset-password.html",location.href).href}; if(ct)ro.captchaToken=ct;
        const {error}=await SB.auth.resetPasswordForEmail(fe.value,ro);
        if(error)throw error;
        toast("Хэрэв энэ имэйл бүртгэлтэй бол сэргээх линк илгээгдлээ. Имэйлээ шалгана уу");
      }catch(err){toast(authErr(err))}
      finally{capReset("forgotCap");setBusy(btn,false)}
    });
    $("fEmail").addEventListener("input",clearBad);
  }
}
if($("regForm")){
  const f=$("regForm");
  f.addEventListener("submit",async e=>{
    e.preventDefault();
    if(!SB){toast("Сервертэй холбогдоогүй байна");return}
    const un=$("rUser"), ml=$("rEmail"), pw=$("rPass");
    [un,ml,pw].forEach(x=>x.classList.remove("bad"));
    const u=un.value.trim().toLowerCase();
    un.value=u;
    if(!USER_RE.test(u)){un.classList.add("bad");un.focus();toast("Нэвтрэх нэр 3–20 тэмдэгт, латин үсэг, тоо, доогуур зураас (_) байх ёстой");return}
    if(RESERVED_USERS.includes(u)){un.classList.add("bad");un.focus();toast("Энэ нэрийг ашиглах боломжгүй. Өөр нэр сонгоно уу");return}
    const mail=ml.value.trim().toLowerCase();
    ml.value=mail;
    if(!mail){ml.classList.add("bad");ml.focus();toast("Имэйл хаягаа оруулна уу — имэйлгүйгээр бүртгүүлэх боломжгүй");return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)){ml.classList.add("bad");ml.focus();toast("Зөв имэйл хаяг оруулна уу");return}
    if(isShadowEmail(mail)){ml.classList.add("bad");ml.focus();toast("Энэ имэйл хаягийг ашиглах боломжгүй. Жинхэнэ имэйл хаягаа оруулна уу");return}
    if(!pw.value||pw.value.length<6){pw.classList.add("bad");pw.focus();toast("Нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой");return}
    const tm=$("rTerms");
    if(tm&&!tm.checked){tm.classList.add("bad");tm.focus();toast("Үйлчилгээний нөхцөл, зар нийтлэх журмыг хүлээн зөвшөөрөх ёстой");return}
    {const hp=$("rSite"); if(hp&&hp.value.trim()){return}}
    const ct=capTok("regCap"); if(ct===null)return;
    const btn=f.querySelector('button[type="submit"]'); setBusy(btn,true);
    try{
      let taken=false;
      try{const {data,error}=await SB.rpc("username_taken",{p_username:u}); if(!error)taken=!!data}catch(e){}
      if(taken){un.classList.add("bad");un.focus();toast("Энэ нэвтрэх нэр аль хэдийн бүртгэлтэй байна. Өөр нэр сонгох эсвэл нэвтэрнэ үү");setBusy(btn,false);return}
      const {data,error}=await SB.auth.signUp({email:mail,password:pw.value,options:{data:{name:u,username:u},emailRedirectTo:new URL("index.html",location.href).href,...(ct?{captchaToken:ct}:{})}});
      if(error)throw error;
      if(data&&data.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0)throw new Error("email already registered");
      if(data&&data.session){
        flash("Бүртгүүллээ. Тавтай морил, "+u+"!");
        location.href=nextUrl();
      }else{
        toast("Бүртгэл үүслээ. Имэйл хаяг руу тань илгээсэн холбоосыг дарж баталгаажуулна уу (ирээгүй бол спам хавтсаа шалгана уу)");
        setTimeout(()=>{location.href="login.html?next="+encodeURIComponent(nextUrl())},2200);
      }
    }catch(err){capReset("regCap");toast(authErr(err));setBusy(btn,false)}
  });
  ["rUser","rEmail","rPass"].forEach(id=>{$(id).addEventListener("input",clearBad);$(id).addEventListener("change",clearBad)});
  const tm2=$("rTerms"); if(tm2)tm2.addEventListener("change",()=>tm2.classList.remove("bad"));
  /* Имэйл хоосон үед «Бүртгүүлэх» товчийг идэвхгүй болгож, имэйлгүй бүртгэхийг хориглоно */
  const ml2=$("rEmail"), btn2=f.querySelector('button[type="submit"]');
  const syncRegBtn=()=>{if(!btn2||!ml2)return;const empty=!ml2.value.trim();btn2.disabled=empty;btn2.title=empty?"Эхлээд имэйл хаягаа оруулна уу":""};
  if(ml2){["input","change","blur"].forEach(ev=>ml2.addEventListener(ev,syncRegBtn))}
  syncRegBtn();
}
