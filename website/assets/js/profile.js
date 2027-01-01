/* ================= Профайл ================= */
function renderProfile(){
  const box=$("profBox"); if(!box)return;
  if(!user){
    box.innerHTML=`<div class="empty">Та одоогоор нэвтрээгүй байна.<br><br><a class="btn btn-gold" href="login.html?next=profile.html">Нэвтрэх</a> <a class="btn btn-line" href="register.html?next=profile.html">Бүртгүүлэх</a></div>`;
    return;
  }
  const mine=ads.filter(a=>a.owner===me);
  const shopItems=myShop?ads.filter(a=>a.owner===me&&normPhone(a.phone)===normPhone(myShop.phone)):[];
  const shopAct=!!myShop&&myShop.status==="active";
  const via=user.provider==="google"?"Google":user.provider==="facebook"?"Facebook":user.username?"Нэвтрэх нэр, имэйл ба нууц үг":"Имэйл ба нууц үг";
  if(typeof capClear==="function")capClear("profCap");
  box.innerHTML=`<div class="box">
    <div class="stats2">
      <div class="stat2"><b>${mine.length}</b><small>Нийт зар</small></div>
      <div class="stat2"><b>${mine.filter(a=>adLive(a)).length}</b><small>Идэвхтэй зар</small></div>
      <div class="stat2"><b>${favs.size}</b><small>Хадгалсан зар</small></div>
      <div class="stat2"><b>${notifList().length}</b><small>Мэдэгдэл</small></div>
    </div>
    <h2 class="profname">${esc(user.name)}</h2>
    <p class="muted" style="margin:0 0 14px">Нэвтрэх төрөл: ${via}${user.email?" · "+esc(user.email):(user.username?" · "+esc(user.username):"")}</p>
    <div class="row" style="flex-wrap:wrap;gap:8px">
      <a class="btn btn-line" href="my-ads.html">Миний зарууд</a>
      <a class="btn btn-line" href="my-shop.html">🏪 ${myShop?(shopAct?"Миний дэлгүүр":"Дэлгүүр · хяналтад"):"Дэлгүүр нээх"}</a>
      <a class="btn btn-line" href="favorites.html">Дуртай зарууд</a>
      <a class="btn btn-line" href="notifications.html">Мэдэгдэл</a>
      <a class="btn btn-line" href="post-ad.html">＋ Зар нэмэх</a>
    </div>
    ${myShop?`<div class="shopmini">
      <div class="smi"><span class="pvlabel" style="margin:0 0 4px">Миний дэлгүүр</span><b>${esc(myShop.name)}</b><small>${esc(myShop.area||"Багануур")} · ${esc(fmtPhoneRaw(normPhone(myShop.phone)))} · ${shopAct?(shopItems.length+" бараа"):(myShop.status==="rejected"?"Татгалзсан — мэдээллээ засаад дахин илгээнэ үү":"Хяналт хүлээж байна")}</small></div>
      <div class="row" style="flex-wrap:wrap;gap:8px">${shopAct?`<a class="btn btn-gold" href="post-ad.html?shop=1">＋ Бараа нэмэх</a>`:""}<a class="btn ${shopAct?"btn-line":"btn-gold"}" href="my-shop.html">${shopAct?"Удирдах":"Хүсэлт харах"}</a></div>
    </div>`:""}
    <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
    <div class="pvlabel">Мэдээллээ засах</div>
    <form id="profForm" novalidate>
      <div class="grid2">
        <div class="f"><label for="pName">Нэр *</label><input id="pName" required maxlength="40" value="${esc(user.name)}" autocomplete="name"></div>
        <div class="f"><label for="pPhone">Утас</label><input id="pPhone" type="tel" inputmode="numeric" pattern="[0-9]{8,12}" maxlength="20" value="${esc(user.phone||"")}" autocomplete="tel"></div>
        <div class="f full"><label for="pEmail">Холбоо барих имэйл</label><input id="pEmail" type="email" maxlength="80" value="${esc(user.email||"")}" autocomplete="email"></div>
      </div>
      <div class="row" style="flex-wrap:wrap;gap:8px">
        <button class="btn btn-gold" type="submit">Хадгалах</button>
        <button class="btn btn-line" type="button" onclick="logout()">Гарах</button>
      </div>
      <p class="note">Мэдээлэл таны бүртгэлд хадгалагдана.</p>
    </form>
    <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
    <div class="pvlabel">Нууц үг солих</div>
    <form id="pwForm" novalidate>
      <div class="grid2">
        <div class="f full"><label for="pwCur">Одоогийн нууц үг *</label><input id="pwCur" type="password" required maxlength="72" autocomplete="current-password"></div>
        <div class="f"><label for="pwNew">Шинэ нууц үг *</label><input id="pwNew" type="password" required minlength="6" maxlength="72" autocomplete="new-password" placeholder="6+ тэмдэгт"></div>
        <div class="f"><label for="pwNew2">Шинэ нууц үг давтах *</label><input id="pwNew2" type="password" required minlength="6" maxlength="72" autocomplete="new-password"></div>
      </div>
      <div class="cap" id="profCap"></div>
      <button class="btn btn-gold" type="submit">Нууц үг солих</button>
      <p class="note">Шинэ нууц үг хамгийн багадаа 6 тэмдэгт байна.</p>
    </form>
  </div>`;
  $("profForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const n=$("pName"), p=$("pPhone"), em=$("pEmail");
    [n,p,em].forEach(x=>x.classList.remove("bad"));
    n.value=n.value.trim();
    if(!n.checkValidity()){n.classList.add("bad");n.focus();toast("Нэрээ оруулна уу");return}
    if(p.value.trim())p.value=normPhone(p.value);
    if(p.value.trim()&&!p.checkValidity()){p.classList.add("bad");p.focus();toast("Утасны дугаар 8–12 оронтой байх ёстой");return}
    em.value=em.value.trim();
    if(em.value&&!em.checkValidity()){em.classList.add("bad");em.focus();toast("Зөв имэйл хаяг оруулна уу");return}
    const btn=e.target.querySelector('button[type="submit"]'); if(btn&&btn.disabled)return; if(btn)btn.disabled=true;
    try{
      const {data,error}=await SB.from("profiles").update({name:n.value,phone:p.value.trim()||null,email:em.value||null}).eq("id",me).select("id,name,phone,email,role").single();
      if(error)throw error;
      user={...user,name:data.name,phone:data.phone||"",email:data.email||""};
      updateAccount();
      toast("Мэдээлэл хадгалагдлаа");
      renderProfile();
    }catch(err){toast(errText(err,"Хадгалахад алдаа гарлаа — дахин оролдоно уу"));if(btn)btn.disabled=false}
  });
  ["pName","pPhone","pEmail"].forEach(id=>{$(id).addEventListener("input",clearBad);$(id).addEventListener("change",clearBad)});
  const pf=$("pwForm");
  if(pf){
    pf.addEventListener("submit",async e=>{
      e.preventDefault();
      const cur=$("pwCur"), n1=$("pwNew"), n2=$("pwNew2");
      [cur,n1,n2].forEach(x=>x.classList.remove("bad"));
      if(!cur.value){cur.classList.add("bad");cur.focus();toast("Одоогийн нууц үгээ оруулна уу");return}
      if(!n1.value||n1.value.length<6){n1.classList.add("bad");n1.focus();toast("Шинэ нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой");return}
      if(n1.value!==n2.value){n2.classList.add("bad");n2.focus();toast("Шинэ нууц үг давталт таарахгүй байна");return}
      if(n1.value===cur.value){n1.classList.add("bad");n1.focus();toast("Шинэ нууц үг одоогийнхоос ялгаатай байх ёстой");return}
      const ct=(typeof capTok==="function")?capTok("profCap"):""; if(ct===null)return;
      const btn=pf.querySelector('button[type="submit"]'); if(btn&&btn.disabled)return; if(btn)btn.disabled=true;
      try{
        if(!SB)throw new Error("Сервертэй холбогдоогүй байна");
        const {data:sd}=await SB.auth.getSession();
        const au=sd&&sd.session&&sd.session.user;
        const authEmail=(au&&au.email)||user.email||"";
        if(!authEmail)throw new Error("Нэвтрэх имэйл олдсонгүй. Дахин нэвтэрнэ үү");
        const {error:se}=await SB.auth.signInWithPassword({email:authEmail,password:cur.value,...(typeof capOpts==="function"?capOpts(ct):{})});
        if(se)throw se;
        const {error:ue}=await SB.auth.updateUser({password:n1.value});
        if(ue)throw ue;
        pf.reset();
        if(typeof capReset==="function")capReset("profCap");
        toast("Нууц үг амжилттай солигдлоо");
      }catch(err){
        if(typeof capReset==="function")capReset("profCap");
        const m=(err&&err.message)||"";
        if(/invalid login credentials/i.test(m)){cur.classList.add("bad");cur.focus();toast("Одоогийн нууц үг буруу байна")}
        else toast(authErr(err));
      }finally{if(btn)btn.disabled=false}
    });
    ["pwCur","pwNew","pwNew2"].forEach(id=>{$(id).addEventListener("input",clearBad)});
    if(typeof capRender==="function")capRender("profCap");
  }
}
boot("profile").then(renderProfile);
