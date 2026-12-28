/* ================= Нууц үг сэргээх (имэйл линкээр ирсэн) ================= */
(async function(){
  const box=$("resetBox"); if(!box)return;
  await boot("login");
  const fail=(title,sub)=>box.innerHTML=`<div class="mhead"><h2>Нууц үг сэргээх</h2></div>
    <div class="empty"><b>${esc(title)}</b>${sub?`<br><span class="muted">${esc(sub)}</span>`:""}<br><br><a class="btn btn-gold" href="login.html">Нэвтрэх хуудас руу</a> <a class="btn btn-line" href="index.html">Нүүр хуудас</a></div>`;
  if(!SB){fail("Сервертэй холбогдож чадсангүй","Интернэт холболтоо шалгаад дахин оролдоно уу.");return}
  let sess=null;
  try{const {data}=await SB.auth.getSession(); sess=(data&&data.session)||null}catch(e){}
  const hp=new URLSearchParams(location.hash.replace(/^#/,""));
  if(hp.get("error")||hp.get("error_description")){
    try{history.replaceState(null,"",location.pathname)}catch(e){}
    fail("Линк хүчингүй эсвэл хугацаа нь дууссан байна","Нэвтрэх хуудасны «Нууц үгээ мартсан уу?» холбоосоор сэргээх линкийг дахин авна уу.");
    return;
  }
  if(hp.get("access_token")&&hp.get("refresh_token")){
    try{
      const {data,error}=await SB.auth.setSession({access_token:hp.get("access_token"),refresh_token:hp.get("refresh_token")});
      if(error)throw error;
      sess=(data&&data.session)||sess;
      try{history.replaceState(null,"",location.pathname)}catch(e){}
    }catch(e){
      fail("Линк хүчингүй эсвэл хугацаа нь дууссан байна","Нэвтрэх хуудасны «Нууц үгээ мартсан уу?» холбоосоор сэргээх линкийг дахин авна уу.");
      return;
    }
  }
  if(!sess){
    fail("Нууц үг сэргээх линк шаардлагатай","Нууц үгээ мартсан бол нэвтрэх хуудасны «Нууц үгээ мартсан уу?» холбоосоор сэргээх линк авна уу.");
    return;
  }
  const email=realEmail((sess.user&&sess.user.email)||"");
  box.innerHTML=`<div class="mhead"><h2>Шинэ нууц үг</h2></div>
    ${email?`<p class="note" style="margin:0 0 12px">Нэвтрэх имэйл: <b>${esc(email)}</b></p>`:""}
    <form id="resetForm" novalidate>
      <div class="f"><label for="nPass">Шинэ нууц үг *</label><input id="nPass" type="password" required minlength="6" maxlength="72" autocomplete="new-password" placeholder="6+ тэмдэгт"></div>
      <div class="f"><label for="nPass2">Шинэ нууц үг давтах *</label><input id="nPass2" type="password" required minlength="6" maxlength="72" autocomplete="new-password"></div>
      <button class="btn btn-gold btn-block" type="submit">Нууц үг шинэчлэх</button>
      <p class="note">Шинэ нууц үг хамгийн багадаа 6 тэмдэгт байна.</p>
    </form>`;
  const f=$("resetForm");
  f.addEventListener("submit",async e=>{
    e.preventDefault();
    const p1=$("nPass"), p2=$("nPass2");
    [p1,p2].forEach(x=>x.classList.remove("bad"));
    if(!p1.value||p1.value.length<6){p1.classList.add("bad");p1.focus();toast("Нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой");return}
    if(p1.value!==p2.value){p2.classList.add("bad");p2.focus();toast("Нууц үг давталт таарахгүй байна");return}
    const btn=f.querySelector('button[type="submit"]'); if(btn&&btn.disabled)return; setBusy(btn,true);
    try{
      const {error}=await SB.auth.updateUser({password:p1.value});
      if(error)throw error;
      try{await SB.auth.signOut()}catch(err){}
      flash("Нууц үг амжилттай шинэчлэгдлээ. Шинэ нууц үгээрээ нэвтэрнэ үү");
      location.href="login.html";
    }catch(err){toast(authErr(err));setBusy(btn,false)}
  });
  ["nPass","nPass2"].forEach(id=>{$(id).addEventListener("input",clearBad)});
})();
