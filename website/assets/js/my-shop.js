/* ================= Миний дэлгүүр ================= */
let shopEditOpen=false;
function shopItems(){
  if(!myShop)return[];
  const p=normPhone(myShop.phone);
  return ads.filter(a=>a.owner===me&&normPhone(a.phone)===p)
    .sort((a,b)=>(((b.bumpedAt||b.created)||0)-((a.bumpedAt||a.created)||0))||((b.id||0)-(a.id||0)));
}
function shopLink(){
  return new URL("search.html?svc=shop&shop="+encodeURIComponent(myShopKey()),location.href).href;
}
async function copyShopLink(){
  if(!myShop)return;
  const ok=await copyText(shopLink());
  toast(ok?"Дэлгүүрийн линк хуулагдлаа":"Хуулж чадсангүй. Линк: "+shopLink());
}
function shopFields(s){
  return `<div class="grid2">
    <div class="f"><label for="shName">Дэлгүүрийн нэр *</label><input id="shName" required maxlength="40" value="${esc(s.name||"")}" placeholder="Жишээ: Гэрийн гал тогоо"></div>
    <div class="f"><label for="shPhone">Утасны дугаар *</label><input id="shPhone" type="tel" inputmode="numeric" required pattern="[0-9]{8,12}" maxlength="20" value="${esc(s.phone||"")}"><small class="hint">Энэ дугаараар оруулсан зарууд таны дэлгүүрт харагдана.</small></div>
    <div class="f"><label for="shArea">Байршил *</label><select id="shArea" required>${AREAS.map(a=>`<option${a===(s.area||"Багануур")?" selected":""}>${a}</option>`).join("")}</select></div>
    <div class="f full"><label for="shDesc">Тайлбар <span class="muted" id="shDescCount">0 / 200</span></label><textarea id="shDesc" maxlength="200" placeholder="Юу зардаг вэ, хүргэлттэй юу гэх мэт.">${esc(s.desc||"")}</textarea></div>
  </div>`;
}
function bindShopForm(){
  const f=$("shopForm"); if(!f)return;
  f.addEventListener("submit",e=>{e.preventDefault();saveShop()});
  ["shName","shPhone","shArea","shDesc"].forEach(id=>{const el=$(id);if(el){el.addEventListener("input",clearBad);el.addEventListener("change",clearBad)}});
  const d=$("shDesc"), c=$("shDescCount");
  if(d&&c){const up=()=>{c.textContent=d.value.length+" / 200"};up();d.addEventListener("input",up)}
}
function readShopForm(){
  const n=$("shName"), p=$("shPhone"), a=$("shArea"), d=$("shDesc");
  [n,p,a,d].forEach(el=>el.classList.remove("bad"));
  n.value=n.value.trim();
  if(p.value.trim())p.value=normPhone(p.value);
  if(!n.checkValidity()||n.value.length<2){n.classList.add("bad");n.focus();toast("Дэлгүүрийн нэрээ оруулна уу");return null}
  if(!p.value.trim()||!p.checkValidity()){p.classList.add("bad");p.focus();toast("Утасны дугаар 8–12 оронтой байх ёстой");return null}
  if(ads.some(x=>x.owner!==me&&normPhone(x.phone)===p.value)){p.classList.add("bad");p.focus();toast("Энэ дугаар өөр зард ашиглагдсан байна. Өөр дугаар оруулна уу");return null}
  return {name:n.value,phone:p.value,area:a.value,desc:d.value.trim()};
}
let shopLock=false;
async function saveShop(){
  if(shopLock)return;
  const v=readShopForm(); if(!v)return;
  const old=myShop, oldPhone=old?normPhone(old.phone):"", wasActive=!!old&&old.status==="active";
  shopLock=true;
  try{
    const {data:row,error}=await SB.from("shops").upsert({owner:me,name:v.name,phone:v.phone,area:v.area,description:v.desc},{onConflict:"owner"}).select().single();
    if(error)throw error;
    myShop=rowToShop(row);
    const phones=[...new Set([oldPhone,v.phone].filter(Boolean))];
    const r=await SB.from("ads").update({phone:v.phone,seller:v.name}).eq("owner",me).in("phone",phones).select();
    if(r.error){
      toast("Дэлгүүрийн мэдээлэл хадгалагдаж, хяналтад илгээгдлээ");
    }else{
      (r.data||[]).forEach(x=>{const a=ads.find(y=>y.id===Number(x.id)); if(a)applyRow(a,x)});
      toast(!old?"Дэлгүүр нээх хүсэлт илгээгдлээ — админ баталсны дараа нээгдэнэ":(wasActive?"Мэдээлэл хадгалагдаж, дэлгүүр дахин хяналтад илгээгдлээ":"Хүсэлт хяналтад илгээгдлээ"));
    }
    notify(!old?("«"+v.name+"» дэлгүүр нээх хүсэлт илгээгдлээ"):(wasActive?("«"+v.name+"» дэлгүүрийн мэдээллийг шинэчилж, дахин хяналтад илгээлээ"):("«"+v.name+"» дэлгүүрийн хүсэлтийг дахин илгээлээ")));
    shopEditOpen=false;
    renderShop();
  }catch(e){
    if(e&&e.code==="23505"){const p=$("shPhone");if(p){p.classList.add("bad");p.focus()}toast("Энэ утасны дугаар өөр дэлгүүрт бүртгэгдсэн байна. Өөр дугаар оруулна уу")}
    else toast(errText(e,"Хадгалахад алдаа гарлаа — дахин оролдоно уу"));
  }
  finally{shopLock=false}
}
function toggleShopEdit(){shopEditOpen=!shopEditOpen;renderShop()}
async function closeShop(){
  if(!myShop)return;
  const pend=myShop.status!=="active";
  if(!confirm(pend?("«"+myShop.name+"» дэлгүүрийн хүсэлтээ цуцлах уу?"):("«"+myShop.name+"» дэлгүүрээ хаах уу? Бараанууд тань ердийн зар хэвээр үлдэнэ.")))return;
  try{
    const {error}=await SB.from("shops").delete().eq("owner",me);
    if(error)throw error;
    myShop=null;
    shopEditOpen=false;
    toast(pend?"Хүсэлт цуцлагдлаа":"Дэлгүүр хаагдлаа");
    renderShop();
  }catch(e){toast(errText(e,"Дэлгүүр хаахад алдаа гарлаа — дахин оролдоно уу"))}
}
function shopAdBadge(a){
  const st=adStatus(a);
  if(st==="pending")return '<span class="badge wait">Хяналт хүлээж байна</span>';
  if(st==="revision")return '<span class="badge warn">Засвар шаардсан</span>';
  if(st==="rejected")return '<span class="badge bad">Татгалзсан</span>';
  if(st==="hidden")return '<span class="badge off">Нуугдсан</span>';
  if(adExpired(a))return '<span class="badge off">Хугацаа дууссан</span>';
  return isVipActive(a)?`<span class="badge">${vipTag(a)}</span>`:"";
}
function myShopAdRow(a){
  const st=adStatus(a), live=adLive(a);
  const note=(st==="revision"||st==="rejected")&&a.modNote?`<small class="modline">${st==="revision"?"Админы тайлбар: ":"Татгалзсан шалтгаан: "}${esc(a.modNote)}</small>`:"";
  return `<div class="myad">
    <img src="${esc(imgThumb(a.images?.[0]))}" alt="" onerror="${IMGERR}" loading="lazy">
    <div class="mi"><b><a href="listing.html?id=${a.id}" style="text-decoration:none">${esc(a.title)}</a>${shopAdBadge(a)}</b>${note}
      <small>${money(a.price)} · ${esc(a.area)} · ${esc(a.sub2||a.sub||a.cat)} · ${fmtDate(a.bumpedAt||a.created)}</small></div>
    <div class="ma">
      <a class="btn btn-line" href="listing.html?id=${a.id}">Үзэх</a>
      ${st==="revision"||st==="rejected"?`<button class="btn btn-gold" type="button" onclick="resubmitAd(${a.id})">${ic("up")} Дахин илгээх</button>`:""}
      <a class="btn btn-line" href="edit-ad.html?id=${a.id}">Засах</a>
      ${live?`<button class="btn btn-line" type="button" onclick="bumpAd(${a.id})">${ic("up")} Шинэчлэх</button>`:""}
      ${st==="active"||st==="hidden"?`<button class="btn btn-line" type="button" onclick="toggleHide(${a.id})">${st==="hidden"?"Дахин нийтлэх":"Нуух"}</button>`:""}
      <button class="btn btn-line" type="button" onclick="removeAd(${a.id})">Устгах</button>
    </div>
  </div>`;
}
function renderShop(){
  const box=$("shopBox"); if(!box)return;
  if(!user){
    box.innerHTML=`<div class="empty">Дэлгүүр нээхийн тулд эхлээд нэвтэрнэ үү.<br><br><a class="btn btn-gold" href="login.html?next=my-shop.html">Нэвтрэх</a> <a class="btn btn-line" href="register.html?next=my-shop.html">Бүртгүүлэх</a></div>`;
    return;
  }
  if(!myShop){
    box.innerHTML=`<div class="box">
      <div class="pvlabel">Өөрийн дэлгүүр</div>
      <h2 class="shopttl">Дэлгүүрээ нээж, бараагаа нэг дор байршуулаарай</h2>
      <p class="muted shopld">Дэлгүүрийн нэр, утсаа бүртгүүлж хүсэлт илгээнэ. Админ баталсны дараа таны бараанууд «Дэлгүүр» хэсэгт тусдаа дэлгүүр болж харагдана. Дараа нь зурагтай бараагаа нэмэхэд л болно.</p>
      <div class="shopfeat">
        <span>${ic("store")} Дэлгүүрийн нэрээр танигдана</span>
        <span>${ic("pin")} Бараанууд нэг дор цугларна</span>
        <span>${ic("check")} Бараа нэмэх, засах, нуух бүрэн боломж</span>
      </div>
      <form id="shopForm" novalidate>${shopFields({name:user.name||"",phone:user.phone||"",area:"Багануур",desc:""})}
        <div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn btn-gold" type="submit">＋ Дэлгүүр нээх хүсэлт илгээх</button><a class="btn btn-line" href="profile.html">← Профайл</a></div>
        <p class="note">Дэлгүүр нээх хүсэлт админы хяналтад орж, батлагдсаны дараа л дэлгүүр тань олон нийтэд харагдана. Нэг утсаар оруулсан зарууд нэг дэлгүүр болж нэгдэнэ.</p>
      </form></div>`;
    bindShopForm();
    return;
  }
  if(myShop.status!=="active"){
    const rej=myShop.status==="rejected";
    box.innerHTML=`<div class="box shopdash">
      <div class="shopdhead">
        <div class="shopdmain">
          <span class="pvlabel" style="margin-bottom:6px">Миний дэлгүүр</span>
          <div class="shopdttl"><h2 class="shopttl">${esc(myShop.name)}</h2>${rej?'<span class="badge off">Татгалзсан</span>':'<span class="badge">Хяналт хүлээж байна</span>'}</div>
          <p class="muted shopld" style="margin:4px 0 0">${ic("pin")} ${esc(myShop.area||"Багануур")} · ${ic("phone")} ${esc(fmtPhoneRaw(normPhone(myShop.phone)))} · ${fmtDate(myShop.created)}-аас хойш</p>
          ${myShop.desc?`<p class="shopdesc">${esc(myShop.desc)}</p>`:""}
        </div>
        <div class="shopdact">
          <button class="btn btn-gold" type="button" onclick="toggleShopEdit()">${shopEditOpen?"Хаах":(rej?"Мэдээлээ засаад дахин илгээх":"Мэдээлэл засах")}</button>
          <button class="btn btn-line" type="button" onclick="closeShop()">${rej?"Хүсэлт устгах":"Хүсэлт цуцлах"}</button>
        </div>
      </div>
      <div class="modnote ${rej?"rejected":"pending"}" style="margin:14px 0 0">${rej?("Админ татгалзсан"+(myShop.modNote?": "+esc(myShop.modNote):"")+". Мэдээллээ засаад дахин илгээж болно."):"Таны дэлгүүр нээх хүсэлт админы хяналтад байна. Батлагдсаны дараа дэлгүүр тань «Дэлгүүр» хэсэгт харагдаж, бараа нэмэх боломжтой болно."}</div>
      ${shopEditOpen?`<hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
      <div class="pvlabel">${rej?"Дэлгүүрийн мэдээлэл засаж, дахин илгээх":"Дэлгүүрийн мэдээлэл засах"}</div>
      <form id="shopForm" novalidate>${shopFields(myShop)}
        <div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn btn-gold" type="submit">${rej?"Хадгалах ба дахин илгээх":"Хадгалах"}</button><button class="btn btn-line" type="button" onclick="toggleShopEdit()">Цуцлах</button></div>
        <p class="note">Хадгалсны дараа хүсэлт дахин админы хяналтад илгээгдэнэ.</p>
      </form>`:""}
    </div>`;
    if(shopEditOpen)bindShopForm();
    return;
  }
  const items=shopItems();
  const active=items.filter(a=>adLive(a)).length;
  const totalViews=items.reduce((n,a)=>n+(a.viewsCount||0),0);
  box.innerHTML=`<div class="box shopdash">
    <div class="shopdhead">
      <div class="shopdmain">
        <span class="pvlabel" style="margin-bottom:6px">Миний дэлгүүр</span>
        <div class="shopdttl"><h2 class="shopttl">${esc(myShop.name)}</h2>
        <em class="ownb">Таны дэлгүүр</em></div>
        <p class="muted shopld" style="margin:4px 0 0">${ic("pin")} ${esc(myShop.area||"Багануур")} · ${ic("phone")} ${esc(fmtPhoneRaw(normPhone(myShop.phone)))} · ${fmtDate(myShop.created)}-аас хойш</p>
        ${myShop.desc?`<p class="shopdesc">${esc(myShop.desc)}</p>`:""}
      </div>
      <div class="shopdact">
        <a class="btn btn-gold" href="post-ad.html?shop=1">＋ Бараа нэмэх</a>
        <a class="btn btn-line" href="search.html?svc=shop&shop=${encodeURIComponent(myShopKey())}">Дэлгүүр харах</a>
        <button class="btn btn-line" type="button" onclick="copyShopLink()">${ic("link")} Линк хуулах</button>
        <button class="btn btn-line" type="button" onclick="toggleShopEdit()">${shopEditOpen?"Хаах":"Засах"}</button>
      </div>
    </div>
    <div class="stats2" style="margin:16px 0 0">
      <div class="stat2"><b>${items.length}</b><small>Нийт бараа</small></div>
      <div class="stat2"><b>${active}</b><small>Идэвхтэй бараа</small></div>
      <div class="stat2"><b>${totalViews}</b><small>Нийт үзсэн</small></div>
    </div>
    ${shopEditOpen?`<hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
    <div class="pvlabel">Дэлгүүрийн мэдээлэл засах</div>
    <form id="shopForm" novalidate>${shopFields(myShop)}
      <div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn btn-gold" type="submit">Хадгалах</button><button class="btn btn-line" type="button" onclick="toggleShopEdit()">Цуцлах</button><button class="btn btn-line" type="button" style="margin-left:auto" onclick="closeShop()">Дэлгүүр хаах</button></div>
      <p class="note">Нэр, дугаараа сольвол энэ дэлгүүрийн бүх бараанд шинэ нэр, дугаар автоматаар тусна. Мэдээлэл засахад дэлгүүр дахин админы хяналтад орж, батлагдсаны дараа дахин нээгдэнэ.</p>
    </form>`:""}
  </div>
  <section style="padding-top:20px">
    <div class="head"><div><span class="eyebrow">Бараанууд</span><h2>Дэлгүүрийн бараа</h2></div><span class="muted">${items.length} бараа</span></div>
    <div class="myads" id="shopAds">${items.length?items.map(myShopAdRow).join(""):`<div class="empty">Дэлгүүрт тань бараа алга. Эхний бараагаа нэмээрэй.<br><br><a class="btn btn-gold" href="post-ad.html?shop=1">＋ Бараа нэмэх</a></div>`}</div>
  </section>`;
  if(shopEditOpen)bindShopForm();
}
window.onDataChange=()=>renderShop();
window.onAdRemoved=()=>{renderShop();toast("Зар устгагдлаа")};
boot("my-shop").then(renderShop);
