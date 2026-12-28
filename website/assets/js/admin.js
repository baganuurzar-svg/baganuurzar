/* ================= Админ (Supabase) ================= */
let adminPay={txs:[],walletSum:0,users:{}};
let adminReports={};
function adminGate(){
  const m=document.querySelector(".main"); if(!m)return;
  m.innerHTML=`<section class="pagehead"><div class="crumb"><a href="index.html">Нүүр</a> / Админ</div></section>
  <div class="formwrap" style="max-width:520px"><div class="modal"><div class="mhead"><h2>Админ эрх шаардлагатай</h2></div>
  ${user?`<p class="muted" style="text-align:center">Таны бүртгэлд админ эрх байхгүй байна. Админ эрх авахыг хүсвэл сайтын эзэнд хандана уу.</p>`:`<p class="muted" style="text-align:center">Энэ хуудсыг үзэхийн тулд админ эрхтэй бүртгэлээр нэвтэрнэ үү.</p>`}
  <div class="row" style="justify-content:center;margin-top:8px">${user?`<a class="btn btn-gold" href="profile.html">Профайл</a><a class="btn btn-line" href="index.html">Нүүр хуудас</a>`:`<a class="btn btn-gold" href="login.html?next=${encodeURIComponent(currentPage())}">Нэвтрэх</a><a class="btn btn-line" href="register.html?next=${encodeURIComponent(currentPage())}">Бүртгүүлэх</a>`}</div>
  </div></div>`;
}
function renderAdmin(){
  const vis=ads.filter(a=>!a.hidden), hid=ads.filter(a=>a.hidden), vip=vis.filter(a=>isVipActive(a));
  const rep=ads.filter(a=>adminReports[a.id]);
  $("aStats").innerHTML=`
    <div class="stat2"><b>${ads.length}</b><small>Нийт зар</small></div>
    <div class="stat2"><b>${vis.length}</b><small>Идэвхтэй</small></div>
    <div class="stat2"><b>${hid.length}</b><small>Нуугдсан</small></div>
    <div class="stat2"><b>${vip.length}</b><small>Онцлох зар</small></div>
    <div class="stat2"><b>${shops().length}</b><small>Дэлгүүр</small></div>
    <div class="stat2"><b>${rep.length}</b><small>Гомдол</small></div>`;
  $("aReports").innerHTML=rep.length?`<div class="myads">${rep.map(a=>`<div class="myad">
      <img src="${esc(imgThumb(a.images?.[0]))}" alt="" onerror="${IMGERR}" loading="lazy">
      <div class="mi"><b>${esc(a.title)}</b><small>ID ${a.id} · ${esc(a.cat)} · ${fmtPhoneRaw(normPhone(a.phone))} · гомдол: ${fmtTime(adminReports[a.id])}</small></div>
      <div class="ma"><a class="btn btn-line" href="listing.html?id=${a.id}">Үзэх</a><button class="btn btn-line" type="button" onclick="adminToggle(${a.id})">${a.hidden?"Нийтлэх":"Нуух"}</button><button class="btn btn-line" type="button" onclick="adminDel(${a.id})">Устгах</button></div>
    </div>`).join("")}</div><div class="row" style="margin-top:12px"><button class="btn btn-line" type="button" onclick="clearReports()">Гомдлыг цэвэрлэх</button></div>`
    :`<div class="empty">Гомдол одоогоор алга.</div>`;
  $("aTable").innerHTML=ads.map(a=>{
    const pv=paidVipActive(a), ft=!!a.feat;
    const vb=(pv||ft)?` <span class="badge">${pv?"⭐ VIP":"⭐ Онцлох"}</span>${pv&&a.vipUntil?` <span class="badge off">${vipLeftTxt(a.vipUntil)}</span>`:""}`:(a.vip?` <span class="badge off">VIP дууссан</span>`:"");
    const featBtn=ft?`<button class="btn btn-line" type="button" onclick="adminSetFeat(${a.id},false)">Баннераас хасах</button>`:(pv?"":`<button class="btn btn-line" type="button" onclick="adminSetFeat(${a.id},true)">⭐ Баннерт оруулах</button>`);
    return `<tr>
    <td data-l="ID">${a.id}</td>
    <td data-l="Гарчиг"><a href="listing.html?id=${a.id}" style="color:var(--gold);text-decoration:none">${esc(a.title)}</a>${a.hidden?' <span class="badge off">Нуугдсан</span>':""}${vb}${a.owner===me?' <span class="badge">Миний</span>':""}</td>
    <td data-l="Ангилал">${esc(a.cat)}</td>
    <td data-l="Утас">${esc(fmtPhoneRaw(normPhone(a.phone)))}</td>
    <td data-l="Үнэ">${money(a.price)}</td>
    <td data-l="Үйлдэл"><div class="ma"><button class="btn btn-line" type="button" onclick="adminToggle(${a.id})">${a.hidden?"Нийтлэх":"Нуух"}</button>${featBtn}<button class="btn btn-line" type="button" onclick="adminDel(${a.id})">Устгах</button></div></td>
  </tr>`}).join("");
  renderAdminFeat();
  renderAdminPay();
}
function renderAdminFeat(){
  const box=$("aFeat"); if(!box)return;
  const F=ads.filter(a=>!a.hidden&&isVipActive(a)).sort(NEW_CMP);
  box.innerHTML=F.length?`<div class="myads admfeat">${F.map(a=>{
    const pv=paidVipActive(a);
    return `<div class="myad">
      <img src="${esc(imgThumb(a.images?.[0]))}" alt="" onerror="${IMGERR}" loading="lazy">
      <div class="mi"><b><a href="listing.html?id=${a.id}" style="text-decoration:none">${esc(a.title)}</a>${pv?'<span class="badge">⭐ VIP</span>':""}${a.feat?'<span class="badge">⭐ Онцлох</span>':""}</b>
      <small>${money(a.price)} · ${esc(a.area)} · ${esc(a.cat)} · ${pv?(a.vipUntil?vipLeftTxt(a.vipUntil):"Байнгын VIP"):"Админаар байршуулсан"}</small></div>
      <div class="ma"><a class="btn btn-line" href="listing.html?id=${a.id}">Үзэх</a><button class="btn btn-line" type="button" onclick="adminUnfeature(${a.id})">Хасах</button></div>
    </div>`}).join("")}</div>`:`<div class="empty">Сурталчилгааны баннерт зар алга. Доорх маягтаар админ зар нэмэх эсвэл «Бүх зар» хүснэгтээс «⭐ Баннерт оруулах» товчийг дарна уу.</div>`;
}
let adBusy=false;
async function adminSetFeat(id,on){
  if(adBusy)return;
  const a=ads.find(x=>x.id===id); if(!a)return;
  adBusy=true;
  try{
    const {data,error}=await SB.rpc("admin_set_featured",{p_ad:id,p_on:on});
    if(error)throw error;
    applyRow(a,data);
    toast(on?"Зар сурталчилгааны баннерт нэмэгдлээ":"Зар баннераас хасагдлаа");
    renderAdmin();
  }catch(e){toast(errText(e,"Хадгалахад алдаа гарлаа — дахин оролдоно уу"))}
  finally{adBusy=false}
}
async function adminUnfeature(id){
  if(adBusy)return;
  const a=ads.find(x=>x.id===id); if(!a)return;
  const pv=paidVipActive(a);
  if(!confirm("«"+a.title+"» зарыг сурталчилгааны баннераас хасах уу?"+(pv?" Төлбөртэй VIP тул VIP тэмдэг, хугацаа нь цуцлагдана.":"")))return;
  adBusy=true;
  try{
    const {data,error}=await SB.rpc("admin_clear_promo",{p_ad:id});
    if(error)throw error;
    applyRow(a,data);
    toast("Зар баннераас хасагдлаа");
    renderAdmin();
  }catch(e){toast(errText(e,"Хадгалахад алдаа гарлаа — дахин оролдоно уу"))}
  finally{adBusy=false}
}
let afImgData="";
async function afPick(inp){
  const f=inp.files&&inp.files[0]; inp.value=""; if(!f)return;
  if(!f.type.startsWith("image/")){toast("Зөвхөн зураг сонгоно уу");return}
  if(f.size>15*1024*1024){toast("Зураг хэт том (15MB-с дээш)");return}
  if(!CLD_NAME||!CLD_PRESET){toast("Зураг хадгалах тохиргоо дутуу байна");return}
  toast("Зураг илгээж байна…");
  try{
    let pct=0;
    const url=await uploadToCloudinary(f,p=>{const v=Math.round(p/10)*10;if(v!==pct){pct=v;toast("Зураг илгээж байна… "+p+"%")}});
    afImgData=url; afShowPrev(); toast("Зураг бэлэн боллоо");
  }catch(e){
    const m=e&&e.message==="net"?"Интернэт холболтоо шалгаад дахин оролдоно уу":"Зургийг байршуулж чадсангүй — дахин оролдоно уу";
    toast(m);
  }
}
function afShowPrev(){
  const box=$("afPrev"); if(!box)return;
  box.hidden=!afImgData;
  box.innerHTML=afImgData?`<div class="pv"><img src="${esc(imgCard(afImgData))}" alt="Баннерын зураг" onerror="${IMGERR}"><button type="button" class="pvx" onclick="afDelImg()" aria-label="Зураг устгах">×</button></div>`:"";
}
function afDelImg(){afImgData=""; afShowPrev()}
function initAdminFeat(){
  const c=$("afC"), ar=$("afA"), f=$("aFeatForm"); if(!c||!ar||!f)return;
  c.innerHTML='<option value="">Сонгох</option>'+CATS.map(x=>`<option value="${esc(x[0])}">${x[1]} ${esc(x[0])}</option>`).join("");
  ar.innerHTML=AREAS.map((a,i)=>`<option${i===0?" selected":""}>${esc(a)}</option>`).join("");
  f.addEventListener("input",e=>e.target.classList.remove("bad"));
  f.addEventListener("change",e=>e.target.classList.remove("bad"));
  f.addEventListener("submit",adminAddAd);
}
async function adminAddAd(e){
  e.preventDefault();
  if(adBusy)return;
  const t=$("afT"), c=$("afC"), p=$("afP"), ar=$("afA"), ph=$("afPh"), d=$("afD"), neg=$("afNeg");
  const now=Date.now(), title=t.value.trim(), phone=normPhone(ph.value), desc=d.value.trim();
  const price=neg.checked?0:Number(p.value);
  let bad=null;
  if(!title){t.classList.add("bad");bad=bad||[t,"Зарын гарчиг оруулна уу"]}
  if(!c.value){c.classList.add("bad");bad=bad||[c,"Ангилал сонгоно уу"]}
  if(!neg.checked&&(p.value===""||!isFinite(price)||price<0||price!==Math.round(price))){p.classList.add("bad");bad=bad||[p,"Үнэ оруулна уу эсвэл «Үнэ тохирно»-г тэмдэглэнэ үү"]}
  if(!ar.value){ar.classList.add("bad");bad=bad||[ar,"Байршил сонгоно уу"]}
  if(!/^\d{8,12}$/.test(phone)){ph.classList.add("bad");bad=bad||[ph,"Утасны дугаар 8–12 оронтой байх ёстой"]}
  if(bad){bad[0].focus();toast(bad[1]);return}
  const feat=$("afFeat").checked;
  const row={title,category:c.value,subcategory:"",sub2:"",attrs:{},price,area:ar.value,phone,seller:"",description:desc,
    images:afImgData?[afImgData]:[],tag:"Шинэ",owner:me,is_featured:feat,featured_at:feat?new Date(now).toISOString():null};
  adBusy=true;
  try{
    const {data,error}=await SB.from("ads").insert(row).select().single();
    if(error)throw error;
    ads.unshift(rowToAd(data));
    e.target.reset(); $("afFeat").checked=true; afImgData=""; afShowPrev();
    toast(feat?"Админ зар нэмэгдэж, сурталчилгааны баннерт байршлаа":"Админ зар нэмэгдлээ");
    renderAdmin();
  }catch(err){toast(errText(err,"Хадгалахад алдаа гарлаа. Зар нэмэгдсэнгүй"))}
  finally{adBusy=false}
}
async function loadAdminPay(){
  if(!SB||!user||user.role!=="admin")return;
  try{
    const [t,w,pr,rep]=await Promise.all([
      SB.from("wallet_transactions").select("*").order("created_at",{ascending:false}).limit(200),
      SB.from("wallets").select("balance"),
      SB.from("profiles").select("id,name,email"),
      SB.from("reports").select("ad_id,created_at")
    ]);
    const users={};
    (pr.data||[]).forEach(u=>{const em=realEmail(u.email);users[u.id]=u.name?(u.name+(em?" · "+em:"")):(em||"")});
    adminReports={};
    (rep.data||[]).forEach(x=>{adminReports[Number(x.ad_id)]=Date.parse(x.created_at)||Date.now()});
    adminPay={txs:(t.data||[]).map(rowToTx),walletSum:(w.data||[]).reduce((s,x)=>s+(Number(x&&x.balance)||0),0),users};
  }catch(e){console.error("adminPay:",e)}
}
function renderAdminPay(){
  const box=$("aPay"); if(!box)return;
  const L=[...adminPay.txs].sort((a,b)=>b.ts-a.ts);
  const rev=L.filter(t=>t.type==="vip"&&t.status==="paid").reduce((s,t)=>s+t.amount,0);
  const pend=L.filter(t=>t.type==="topup"&&t.status==="pending").reduce((s,t)=>s+t.amount,0);
  box.innerHTML=`<div class="walletsum">
      <div><small>Хэтэвчний нийт үлдэгдэл</small><b>${money0(adminPay.walletSum)}</b></div>
      <div><small>VIP орлого (төлөгдсөн)</small><b>${money0(rev)}</b></div>
      <div><small>Хүлээгдэж буй цэнэглэлт</small><b>${money0(pend)}</b></div>
    </div>${L.length?`<div class="paylist" style="margin-top:12px">${L.map(t=>payRow(t,(adminPay.users&&adminPay.users[t.userId])||"")).join("")}</div>`:`<div class="empty" style="margin-top:12px">VIP төлбөр, хэтэвчний гүйлгээ одоогоор алга.</div>`}`;
}
async function adminToggle(id){
  if(adBusy)return;
  const a=ads.find(x=>x.id===id); if(!a)return;
  adBusy=true;
  try{
    const {data,error}=await SB.rpc("set_ad_status",{p_ad:id,p_hidden:!a.hidden});
    if(error)throw error;
    applyRow(a,data);
    toast(a.hidden?"Зар нуугдлаа":"Зар дахин нийтлэгдлээ");
    renderAdmin();
  }catch(e){toast(errText(e,"Хадгалахад алдаа гарлаа"))}
  finally{adBusy=false}
}
async function adminDel(id){
  if(adBusy)return;
  const a=ads.find(x=>x.id===id); if(!a)return;
  if(!confirm("«"+a.title+"» зарыг устгах уу?"))return;
  adBusy=true;
  try{
    const {error}=await SB.from("ads").delete().eq("id",id);
    if(error)throw error;
    ads=ads.filter(x=>x.id!==id); favs.delete(id); delete reports[id]; delete adminReports[id];
    updateFavCount();
    toast("Зар устгагдлаа");
    renderAdmin();
  }catch(e){toast(errText(e,"Устгахад алдаа гарлаа"))}
  finally{adBusy=false}
}
async function clearReports(){
  if(!confirm("Бүх гомдлыг цэвэрлэх үү?"))return;
  const ids=Object.keys(adminReports).map(Number).filter(n=>isFinite(n));
  if(!ids.length)return;
  try{
    const {error}=await SB.from("reports").delete().in("ad_id",ids);
    if(error)throw error;
    adminReports={};
    ids.forEach(id=>{delete reports[id]});
    renderAdmin();
    toast("Гомдол цэвэрлэгдлээ");
  }catch(e){toast(errText(e,"Устгахад алдаа гарлаа"))}
}
window.onWalletChange=()=>{loadAdminPay().then(renderAdmin)};
boot("admin").then(async()=>{
  if(!user||user.role!=="admin"){adminGate();return}
  initAdminFeat();
  await loadAdminPay();
  renderAdmin();
});
