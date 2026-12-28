/* ================= Миний зарууд ================= */
function renderMyAds(){
  const box=$("myAds"); if(!box)return;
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
  box.innerHTML=mine.map(a=>{const vip=isVipActive(a), pv=paidVipActive(a), exp=adExpired(a), soon=adRenewSoon(a);return `<div class="myad">
    <img src="${esc(imgThumb(a.images?.[0]))}" alt="" onerror="${IMGERR}" loading="lazy">
    <div class="mi"><b><a href="listing.html?id=${a.id}" style="text-decoration:none">${esc(a.title)}</a>${a.hidden?'<span class="badge off">Нуугдсан</span>':(exp?'<span class="badge off">Хугацаа дууссан</span>':(soon?'<span class="badge off">'+adDaysLeft(a)+' хоног үлдсэн</span>':(vip?`<span class="badge">${vipTag(a)}</span>`:(a.vip?'<span class="badge off">VIP дууссан</span>':""))))}</b>
      <small>${money(a.price)} · ${esc(a.area)} · ${esc(a.sub2||a.sub||a.cat)} · ${fmtDate(a.bumpedAt||a.created)}${a.expiresAt?" · "+(exp?"Хугацаа дууссан: "+fmtDate(a.expiresAt):"Дуусах: "+fmtDate(a.expiresAt)):""}${pv&&a.vipUntil?" · VIP: "+vipLeftTxt(a.vipUntil):""}</small></div>
    <div class="ma">
      <a class="btn btn-line" href="listing.html?id=${a.id}">Үзэх</a>
      ${a.hidden||exp||!walletOpen()?"":`<a class="btn btn-line vipact" href="wallet.html?ad=${a.id}">⭐ ${pv?"VIP сунгах":"VIP болгох"}</a>`}
      <a class="btn btn-line" href="edit-ad.html?id=${a.id}">Засах</a>
      ${a.hidden?"":(exp||soon?`<button class="btn btn-gold" type="button" onclick="renewAd(${a.id})">${ic("up")} Сунгах</button>`:`<button class="btn btn-line" type="button" onclick="bumpAd(${a.id})">${ic("up")} Шинэчлэх</button>`)}
      <button class="btn btn-line" type="button" onclick="toggleHide(${a.id})">${a.hidden?"Дахин нийтлэх":"Нуух"}</button>
      <button class="btn btn-line" type="button" onclick="removeAd(${a.id})">Устгах</button>
    </div>
  </div>`}).join("");
}
window.onDataChange=()=>renderMyAds();
window.onAdRemoved=()=>{renderMyAds();toast("Зар устгагдлаа")};
boot("my-ads").then(renderMyAds);
