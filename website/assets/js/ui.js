/* ================= Зар карт, дэлгэрэнгүй, үйлдлүүд ================= */
const SVC={
  shop:{label:"Онлайн дэлгүүр"},
  food:{label:"Хоол хүргэлт",cat:"Үйлчилгээ",subs:["Хоол захиалга"]},
  taxi:{label:"Такси, унаа",cat:"Үйлчилгээ",subs:["Тээвэр, такси"]},
  call:{label:"Дуудлагын үйлчилгээ",cat:"Үйлчилгээ",subs:["Барилга, засвар","Цахилгаан, электроник засвар","Авто засвар","Бусад үйлчилгээ"]}
};
const shopKeyOf=a=>{const p=normPhone(a.phone);return p?"p:"+p:"o:"+(a.owner||"")};
function vipCard(a){
  return `<div class="vitem"><a class="cover" href="listing.html?id=${a.id}" aria-label="${esc(a.title)} — дэлгэрэнгүй"></a><div class="photo"><img src="${esc(imgCard(a.images?.[0]))}" alt="${esc(a.title)}" width="480" height="360" loading="lazy" onerror="${IMGERR}"><span class="tag">${vipTag(a)}</span></div><div class="body"><h3><a class="ct" href="listing.html?id=${a.id}">${esc(a.title)}</a></h3><div class="price">${money(a.price)}</div><small class="vmeta">${ic("pin")} ${esc(a.area)}${a.vipUntil?" · "+vipLeftTxt(a.vipUntil):""}</small></div></div>`;
}
function payRow(t,who){
  const st=PAY_ST[t.status]||["—",""], top=t.type==="topup", paid=t.status==="paid";
  const amt=`<span class="pamt${top&&paid?" in":""}">${paid?(top?"+":"−"):""}${money0(t.amount)}</span>`;
  return `<div class="pay">
    <div class="pyi"><b>${esc(t.title||(top?"Хэтэвч цэнэглэлт":"VIP зар"))}</b><small>${fmtTime(t.ts)} · ${top?"Хэтэвч":("VIP"+(t.days?" · "+t.days+" хоног":""))}${who?" · "+esc(who):""}</small></div>
    <div class="pya">${amt}<span class="payst ${st[1]}">${st[0]}</span>${t.status==="pending"&&top?`<button class="btn btn-line" type="button" onclick="confirmTopup('${t.id}')">Төлбөр баталгаажуулах</button><button class="btn btn-line" type="button" onclick="cancelTopup('${t.id}')">Цуцлах</button>`:""}</div>
  </div>`;
}
function card(a,shop){
  const on=favs.has(a.id), st=adStatus(a), hid=st==="hidden", exp=!hid&&adExpired(a), live=st==="active"&&!exp, vip=isVipActive(a);
  const tag=hid?ic("ban")+" Нуугдсан":(st==="pending"?"Хяналт хүлээж байна":(st==="revision"?"Засвар шаардсан":(st==="rejected"?"Татгалзсан":(exp?ic("clock")+" Хугацаа дууссан":(vip?vipTag(a):esc(a.tag||a.cat))))));
  return `<article class="card${vip&&live?" vip":""}${live?"":" hid"}${shop?" shopcard":""}">
    <a class="cover" href="listing.html?id=${a.id}" aria-label="${esc(a.title)} — дэлгэрэнгүй"></a>
    <div class="photo"><img src="${esc(imgCard(a.images?.[0]))}" alt="${esc(a.title)}" width="480" height="360" loading="lazy" onerror="${IMGERR}">
      <span class="tag">${tag}</span>
      <button class="fav${on?" on":""}" type="button" onclick="toggleFav(${a.id})" aria-label="Хадгалах" aria-pressed="${on}">${on?"♥":"♡"}</button></div>
    <div class="body"><h3><a class="ct" href="listing.html?id=${a.id}">${esc(a.title)}</a></h3><div class="price">${money(a.price)}</div>
      <div class="meta"><span>${ic("pin")} ${esc(a.area)}</span><span${shop?' class="shopmeta"':""}>${shop?ic("store")+" "+esc(shop):esc(a.sub2||a.sub||a.cat)}</span></div></div></article>`;
}
function openDetail(id){location.href="listing.html?id="+id}
function onDataChange(){if(typeof window.onDataChange==="function")window.onDataChange()}
let favBusy=false;
async function toggleFav(id){
  if(!user)return goLogin("Дуртай зар хадгалахын тулд эхлээд нэвтэрнэ үү");
  if(favBusy)return;
  const on=!favs.has(id); on?favs.add(id):favs.delete(id);
  updateFavCount(); onDataChange();
  favBusy=true;
  try{
    const r=on?await SB.from("favorites").insert({user_id:me,ad_id:id}):await SB.from("favorites").delete().eq("user_id",me).eq("ad_id",id);
    if(r.error&&r.error.code!=="23505")throw r.error;
    toast(on?"Дуртай зартаа хадгаллаа":"Хадгалсан зараас хаслаа");
  }catch(e){
    on?favs.delete(id):favs.add(id);
    updateFavCount(); onDataChange();
    toast(errText(e,"Хадгалахад алдаа гарлаа — дахин оролдоно уу"));
  }finally{favBusy=false}
}
function shops(){
  const map=new Map();
  ads.forEach(a=>{
    if(!adLive(a))return;
    const k=shopKeyOf(a);
    let sh=map.get(k);
    if(!sh){sh={key:k,phone:normPhone(a.phone),seller:"",own:false,items:[]};map.set(k,sh)}
    if(a.seller&&!sh.seller)sh.seller=a.seller.trim();
    if(a.owner===me)sh.own=true;
    sh.items.push(a);
  });
  const ownKey=myShopKey();
  if(myShop&&ownKey){
    let sh=map.get(ownKey);
    if(!sh){sh={key:ownKey,phone:normPhone(myShop.phone),seller:"",own:true,items:[]};map.set(ownKey,sh)}
    sh.own=true;
  }
  return [...map.values()].map(sh=>{
    const items=[...sh.items].sort(NEW_CMP);
    const isOwn=!!myShop&&sh.key===ownKey;
    const ownName=sh.own?(user&&user.name?user.name:"Миний дэлгүүр"):"";
    const name=isOwn?myShop.name:(sh.seller||ownName||"Худалдагч "+fmtPhoneRaw(sh.phone));
    const areas=[...new Set(sh.items.map(a=>a.area).filter(Boolean))];
    const cover=imgCard(((items.find(a=>a.images&&a.images.length)||items[0]||{}).images?.[0]));
    const latest=items.length?Math.max(...sh.items.map(a=>((a.bumpedAt||a.created)||0))):(isOwn?+(myShop.created||0):0);
    return {...sh,name,items,latest,area:isOwn&&myShop.area?myShop.area:(areas[0]||""),subs:[...new Set(sh.items.map(a=>a.sub||a.cat).filter(Boolean))],cover};
  }).sort((a,b)=>Number(b.own)-Number(a.own)||b.items.length-a.items.length||b.latest-a.latest);
}
function shopChip(sh,on){
  return `<button type="button" class="shopc${on?" on":""}${sh.own?" own":""}" onclick="pickShop('${esc(sh.key)}')" aria-pressed="${on}">
    <img src="${esc(sh.cover)}" alt="" onerror="${IMGERR}" loading="lazy">
    <span class="shopt"><span class="shopt-top"><b>${esc(sh.name)}</b>${sh.own?'<em class="ownb">Таны дэлгүүр</em>':""}</span><small>${sh.items.length} бараа${sh.area?" · "+esc(sh.area):""}</small></span>
  </button>`;
}
function shopCard(sh){
  const ch=sh.seller?sh.seller.charAt(0).toUpperCase():"🏪";
  return `<button class="shop" type="button" onclick="openShop('${esc(sh.key)}')">
    <span class="shopic">${esc(ch)}</span>
    <span class="shopt"><b>${esc(sh.name)}${sh.own?' <em class="ownb">Таны дэлгүүр</em>':""}</b>
      <small>${sh.items.length} зар · ${esc(sh.area||"Багануур")}${sh.phone?" · "+fmtPhoneRaw(sh.phone):""}</small>
      <small class="shopc">${esc(sh.subs.slice(0,3).join(" · "))}</small></span>
    <img src="${esc(sh.cover)}" alt="" onerror="${IMGERR}" loading="lazy">
  </button>`;
}
/* ---------- Дэлгэрэнгүй ---------- */
function attrChips(a){
  const defs=ATTRS[a.cat]||[], at=a.attrs||{};
  return defs.filter(([k])=>at[k]).map(([k,l])=>`<span>${esc(l)}: ${esc(at[k])}</span>`).join("");
}
function similar(a){
  return ads.filter(x=>adLive(x)&&x.id!==a.id&&x.cat===a.cat)
    .sort((x,y)=>(Number(y.sub===a.sub)-Number(x.sub===a.sub))||NEW_CMP(x,y))
    .slice(0,3);
}
function detailHTML(a){
  const imgs=a.images||[], mine=a.owner===me, v=a.viewsCount||0, sim=similar(a), vip=isVipActive(a), pv=paidVipActive(a);
  const exp=adExpired(a), soon=adRenewSoon(a), st=adStatus(a), live=st==="active"&&!exp, note=a.modNote||"";
  const banner=st==="pending"?"Энэ зар админы хяналтыг хүлээж байна. Батлагдсаны дараа нийтэд харагдана.":(st==="revision"?"Админ засвар шаардсан"+(note?": "+note:""):(st==="rejected"?"Админ татгалзсан"+(note?": "+note:""):(st==="hidden"?"Энэ зар нуугдсан байна.":"")));
  const act=[`<button class="btn btn-gold" type="button" data-tel="${esc(tel(a.phone))}" data-ph="${esc(a.phone)}" onclick="revealPhone(this)">${ic("phone")} Дугаар харах</button>`,
    `<button class="btn btn-line" type="button" onclick="shareAd(${a.id})">${ic("link")} Хуваалцах</button>`];
  if(mine){
    if(st==="revision"||st==="rejected")act.push(`<button class="btn btn-gold" type="button" onclick="resubmitAd(${a.id})">${ic("up")} Дахин хяналтад илгээх</button>`);
    if(st==="active"&&(exp||soon))act.push(`<button class="btn btn-gold" type="button" onclick="renewAd(${a.id})">${ic("up")} ${exp?"Сунгах":"Хугацаа сунгах"} (${AD_DAYS} хоног)</button>`);
    if(st==="active"&&!exp)act.push(`<button class="btn btn-line" type="button" onclick="bumpAd(${a.id})">${ic("up")} Шинэчлэх</button>`);
    if(st==="active"&&!exp&&walletOpen())act.push(`<a class="btn btn-line" href="wallet.html?ad=${a.id}">⭐ ${pv?"VIP сунгах":"VIP болгох"}</a>`);
    act.push(`<a class="btn btn-line" href="edit-ad.html?id=${a.id}">Засах</a>`);
    if(st==="active"||st==="hidden")act.push(`<button class="btn btn-line" type="button" onclick="toggleHide(${a.id})">${st==="hidden"?"Дахин нийтлэх":"Нуух"}</button>`);
    act.push(`<button class="btn btn-line" type="button" onclick="removeAd(${a.id})">Устгах</button>`);
  }else{
    if(a.owner)act.push(`<button class="btn btn-line" type="button" onclick="messageAd(${a.id})">${ic("msg")} Мессеж бичих</button>`);
    const rep=!!reports[a.id];
    act.push(`<button class="btn btn-line" type="button" onclick="reportAd(${a.id})"${rep?" disabled":""}>${rep?ic("check")+" Мэдээлсэн":ic("alert")+" Гомдоллох"}</button>`);
  }
  const when=a.bumpedAt&&a.bumpedAt!==a.created?"Шинэчилсэн: "+fmtDate(a.bumpedAt):"Нэмсэн: "+fmtDate(a.created);
  const stTag=st==="active"?"":`<span>${ic("ban")} ${(AD_ST[st]||["—"])[0]}</span>`;
  return `${banner?`<div class="modnote ${esc(st)}">${esc(banner)}</div>`:""}
    ${imgs.length?`<img class="dmain" id="dMain" src="${esc(imgBig(imgs[0]))}" alt="${esc(a.title)}" width="1280" height="420" onerror="${IMGERR}">`:""}
    ${imgs.length>1?`<div class="thumbs">${imgs.map((s,i)=>`<img src="${esc(imgThumb(s))}" data-s="${esc(s)}" class="${i?"":"on"}" onclick="pick(this)" alt="Зураг ${i+1}" width="68" height="52" onerror="${IMGERR}">`).join("")}</div>`:""}
    <div class="price" style="margin-top:12px">${money(a.price)}</div>
    <div class="dmeta"><span>${ic("pin")} ${esc(a.area)}</span><span>${esc(a.cat)}</span>${a.sub?`<span>${esc(a.sub)}</span>`:""}${a.sub2?`<span>${esc(a.sub2)}</span>`:""}${attrChips(a)}${vip&&live?`<span>${vipTag(a)}${a.vipUntil?" · "+vipLeftTxt(a.vipUntil):""}</span>`:""}<span>${ic("eye")} ${v} удаа үзсэн</span>${a.created?`<span>${ic("clock")} ${when}</span>`:""}${stTag}${mine&&a.expiresAt?`<span${exp?' class="expm"':""}>${ic("clock")} ${exp?"Хугацаа дууссан ("+fmtDate(a.expiresAt)+")":"Хугацаа: "+fmtDate(a.expiresAt)+" хүртэл"}</span>`:""}${a.seller?`<span>${ic("store")} <a href="search.html?svc=shop&shop=${encodeURIComponent(shopKeyOf(a))}" title="Дэлгүүрийн барааг үзэх">${esc(a.seller)}</a></span>`:""}</div>
    <p class="ddesc">${esc(a.desc||"Дэлгэрэнгүй мэдээлэл оруулаагүй байна.")}</p>
    <div class="acts">${act.join("")}</div>
    ${sim.length?`<div class="simwrap"><div class="pvlabel" style="margin-top:18px">Төстэй зарууд</div><div class="simlist">${sim.map(x=>`<button class="sim" type="button" onclick="openDetail(${x.id})"><img src="${esc(imgThumb(x.images?.[0]))}" alt="" width="86" height="64" onerror="${IMGERR}"><span class="simt"><b>${esc(x.title)}</b><span class="price">${money(x.price)}</span><small>${ic("pin")} ${esc(x.area)}</small></span></button>`).join("")}</div></div>`:""}`;
}
function pick(el){$("dMain").src=imgBig(el.dataset.s);el.parentNode.querySelectorAll("img").forEach(i=>i.classList.toggle("on",i===el))}
function revealPhone(btn){
  const t=btn.dataset.tel, p=btn.dataset.ph;
  btn.outerHTML=`<a class="btn btn-gold" href="tel:${esc(t)}">${ic("phone")} ${esc(p)}</a>`;
  const nb=document.querySelector('a[href^="tel:"]'); if(nb){try{nb.focus()}catch(e){}}
}
async function copyText(t){
  try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(t);return true}}catch(e){}
  try{
    const ta=document.createElement("textarea"); ta.value=t; ta.setAttribute("readonly",""); ta.style.position="fixed"; ta.style.opacity="0";
    document.body.appendChild(ta); ta.select(); const ok=document.execCommand("copy"); ta.remove(); return ok;
  }catch(e){return false}
}
const adLink=id=>new URL("listing.html?id="+id,location.href).href;
let msgStarting=false;
async function messageAd(id){
  const a=ads.find(x=>x.id===id);
  if(!a||!a.owner)return;
  if(!user)return goLogin("Мессеж бичихийн тулд эхлээд нэвтэрнэ үү");
  if(a.owner===me){toast("Өөрийн зарт мессеж бичихгүй");return}
  if(msgStarting)return;
  msgStarting=true;
  try{
    if(!SB)throw new Error("Серверт холбогдоогүй байна");
    const {data,error}=await SB.rpc("start_conversation",{p_ad:id});
    if(error)throw error;
    location.href="messages.html?c="+(data&&data.id||"");
  }catch(e){toast(errText(e,"Мессеж эхлүүлэхэд алдаа гарлаа — дахин оролдоно уу"))}
  finally{msgStarting=false}
}
async function shareAd(id){
  const link=adLink(id);
  const ok=await copyText(link);
  toast(ok?"Линк хуулагдлаа":"Хуулж чадсангүй. Линк: "+link);
}
async function reportAd(id){
  if(!user)return goLogin("Гомдол гаргахын тулд эхлээд нэвтэрнэ үү");
  if(reports[id]){toast("Та энэ зарыг аль хэдийн мэдээлсэн байна");return}
  try{
    const {error}=await SB.from("reports").insert({ad_id:id,user_id:me});
    if(error&&error.code!=="23505")throw error;
    reports[id]=Date.now();
    onDataChange();
    toast("Гомдол хүлээн авлаа. Баярлалаа — админ хянаж үзнэ");
  }catch(e){toast(errText(e,"Гомдол илгээхэд алдаа гарлаа — дахин оролдоно уу"))}
}
let bumping=false;
async function bumpAd(id){
  if(bumping)return;
  const a=ads.find(x=>x.id===id); if(!a||a.owner!==me){toast("Энэ зарыг шинэчлэх эрхгүй");return}
  if(!adLive(a)){toast("Зөвхөн идэвхтэй зарыг шинэчилнэ");return}
  const now=Date.now(), last=a.bumpedAt||a.created||0;
  if(now-last<BUMP_MS){
    const h=Math.ceil((BUMP_MS-(now-last))/3600000);
    toast("Зар 24 цагт нэг удаа шинэчлэгдэнэ. Дараагийн боломж "+h+" цагийн дараа");
    return;
  }
  bumping=true;
  try{
    const {data,error}=await SB.rpc("bump_ad",{p_ad:a.id});
    if(error)throw error;
    applyRow(a,data);
    notify("«"+a.title+"» зарыг шинэчиллээ");
    onDataChange();
    toast("Зар шинэчлэгдэж, жагсаалтын эхэнд гарлаа");
  }catch(e){toast(errText(e,"Шинэчлэхэд алдаа гарлаа — дахин оролдоно уу"))}
  finally{bumping=false}
}
let renewing=false;
async function renewAd(id){
  if(renewing)return;
  const a=ads.find(x=>x.id===id); if(!a||a.owner!==me){toast("Энэ зарыг сунгах эрхгүй");return}
  if(adStatus(a)!=="active"){toast("Зөвхөн идэвхтэй зарын хугацааг сунгана");return}
  renewing=true;
  try{
    const {data,error}=await SB.rpc("renew_ad",{p_ad:a.id});
    if(error)throw error;
    applyRow(a,data);
    notify("«"+a.title+"» зарын хугацааг "+AD_DAYS+" хоногоор сунгалаа");
    onDataChange();
    toast("Зар "+AD_DAYS+" хоногоор сунгагдаж, жагсаалтын эхэнд гарлаа");
  }catch(e){toast(errText(e,"Сунгахад алдаа гарлаа — дахин оролдоно уу"))}
  finally{renewing=false}
}
let hidingAd=false;
async function toggleHide(id){
  if(hidingAd)return;
  const a=ads.find(x=>x.id===id); if(!a||a.owner!==me){toast("Энэ зарыг өөрчлөх эрхгүй");return}
  const st=adStatus(a);
  if(st!=="active"&&st!=="hidden"){toast("Энэ зарын төлөвийг өөрчлөх боломжгүй");return}
  hidingAd=true;
  try{
    const {data,error}=await SB.rpc("set_ad_status",{p_ad:a.id,p_hidden:!a.hidden});
    if(error)throw error;
    applyRow(a,data);
    notify(a.hidden?"«"+a.title+"» зарыг нуулаа":"«"+a.title+"» зарыг дахин нийтлэв");
    onDataChange();
    toast(a.hidden?"Зар нуугдлаа. «Миний зарууд»-аас дахин нийтлэх боломжтой":"Зар дахин нийтлэгдлээ");
  }catch(e){toast(errText(e,"Хадгалахад алдаа гарлаа — дахин оролдоно уу"))}
  finally{hidingAd=false}
}
let resubmitting=false;
async function resubmitAd(id){
  if(resubmitting)return;
  const a=ads.find(x=>x.id===id); if(!a||a.owner!==me){toast("Энэ зарыг дахин илгээх эрхгүй");return}
  resubmitting=true;
  try{
    const {data,error}=await SB.rpc("resubmit_ad",{p_ad:a.id});
    if(error)throw error;
    applyRow(a,data);
    await notify("«"+a.title+"» зарыг дахин хяналтад илгээлээ");
    onDataChange();
    toast("Зар дахин хяналтад илгээгдлээ. Админ баталгаажуулсны дараа нийтлэгдэнэ");
  }catch(e){toast(errText(e,"Илгээхэд алдаа гарлаа — дахин оролдоно уу"))}
  finally{resubmitting=false}
}
let removing=false;
async function removeAd(id){
  if(removing)return;
  if(!confirm("Энэ зарыг устгах уу?"))return;
  const idx=ads.findIndex(a=>a.id===id); if(idx<0)return;
  const removed=ads[idx];
  removing=true;
  try{
    const {error}=await SB.from("ads").delete().eq("id",id);
    if(error)throw error;
    ads.splice(idx,1); favs.delete(id); delete reports[id];
    notify("«"+removed.title+"» зарыг устгалаа");
    updateFavCount();
    if(typeof window.onAdRemoved==="function")window.onAdRemoved(id);
    else{onDataChange();toast("Зар устгагдлаа")}
  }catch(e){toast(errText(e,"Устгахад алдаа гарлаа. Зар устгагдсангүй — дахин оролдоно уу"))}
  finally{removing=false}
}
