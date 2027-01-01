/* ================= Миний зарууд ================= */
function renderMyAds(){
  const box=$("myAds"); if(!box)return;
  const sb=$("myShopBtn"); if(sb)sb.hidden=!user;
  if(!user){
    $("myShown").textContent="";
    box.innerHTML=`<div class="empty">Өөрийн заруудаа харахын тулд эхлээд нэвтэрнэ үү.<br><br><a class="btn btn-gold" href="login.html?next=my-ads.html">Нэвтрэх</a> <a class="btn btn-line" href="register.html?next=my-ads.html">Бүртгүүлэх</a></div>`;
    return;
  }
  const mine=ads.filter(a=>a.owner===me).sort((a,b)=>(((b.bumpedAt||b.created)||0)-((a.bumpedAt||a.created)||0))||((b.id||0)-(a.id||0)));
  $("myShown").textContent=mine.length+" зар";
  if(!mine.length){
    box.innerHTML=`<div class="empty">Та одоогоор зар оруулаагүй байна.<br><br><a class="btn btn-gold" href="post-ad.html">＋ Зар нэмэх</a></div>`;
    return;
  }
  box.innerHTML=mine.map(a=>{
    const st=adStatus(a), vip=isVipActive(a), pv=paidVipActive(a), exp=adExpired(a), soon=adRenewSoon(a), live=st==="active";
    const badge=st==="pending"?'<span class="badge wait">Хяналт хүлээж байна</span>':(st==="revision"?'<span class="badge warn">Засвар шаардсан</span>':(st==="rejected"?'<span class="badge bad">Татгалзсан</span>':(st==="hidden"?'<span class="badge off">Нуугдсан</span>':(exp?'<span class="badge off">Хугацаа дууссан</span>':(soon?'<span class="badge off">'+adDaysLeft(a)+' хоног үлдсэн</span>':(vip?`<span class="badge">${vipTag(a)}</span>`:(a.vip?'<span class="badge off">VIP дууссан</span>':"")))))));
    const note=(st==="revision"||st==="rejected")&&a.modNote?`<small class="modline">${st==="revision"?"Админы тайлбар: ":"Татгалзсан шалтгаан: "}${esc(a.modNote)}</small>`:"";
    return `<div class="myad">
    <img src="${esc(imgThumb(a.images?.[0]))}" alt="" onerror="${IMGERR}" loading="lazy">
    <div class="mi"><b><a href="listing.html?id=${a.id}" style="text-decoration:none">${esc(a.title)}</a>${badge}</b>${note}
      <small>${money(a.price)} · ${esc(a.area)} · ${esc(a.sub2||a.sub||a.cat)} · ${fmtDate(a.bumpedAt||a.created)}${a.expiresAt?" · "+(exp?"Хугацаа дууссан: "+fmtDate(a.expiresAt):"Дуусах: "+fmtDate(a.expiresAt)):""}${pv&&a.vipUntil?" · VIP: "+vipLeftTxt(a.vipUntil):""}</small></div>
    <div class="ma">
      <a class="btn btn-line" href="listing.html?id=${a.id}">Үзэх</a>
      ${st==="revision"||st==="rejected"?`<button class="btn btn-gold" type="button" onclick="resubmitAd(${a.id})">${ic("up")} Дахин илгээх</button>`:""}
      ${!live||exp||!walletOpen()?"":`<a class="btn btn-line vipact" href="wallet.html?ad=${a.id}">⭐ ${pv?"VIP сунгах":"VIP болгох"}</a>`}
      <a class="btn btn-line" href="edit-ad.html?id=${a.id}">Засах</a>
      ${live?(exp||soon?`<button class="btn btn-gold" type="button" onclick="renewAd(${a.id})">${ic("up")} Сунгах</button>`:`<button class="btn btn-line" type="button" onclick="bumpAd(${a.id})">${ic("up")} Шинэчлэх</button>`):""}
      ${st==="active"||st==="hidden"?`<button class="btn btn-line" type="button" onclick="toggleHide(${a.id})">${st==="hidden"?"Дахин нийтлэх":"Нуух"}</button>`:""}
      <button class="btn btn-line" type="button" onclick="removeAd(${a.id})">Устгах</button>
    </div>
  </div>`}).join("");
}
window.onDataChange=()=>renderMyAds();
window.onAdRemoved=()=>{renderMyAds();toast("Зар устгагдлаа")};
boot("my-ads").then(renderMyAds);
