/* ================= Дуртай зарууд ================= */
function renderFavs(){
  const box=$("favGrid"); if(!box)return;
  if(!user){
    $("favShown").textContent="";
    box.innerHTML=`<div class="empty">Дуртай зараа харахын тулд эхлээд нэвтэрнэ үү.<br><br><a class="btn btn-gold" href="login.html?next=favorites.html">Нэвтрэх</a> <a class="btn btn-line" href="register.html?next=favorites.html">Бүртгүүлэх</a></div>`;
    return;
  }
  const L=ads.filter(a=>favs.has(a.id)&&!adExpired(a));
  $("favShown").textContent=L.length+" зар";
  box.innerHTML=L.length?L.map(a=>card(a)).join(""):`<div class="empty">Хадгалсан зар алга. Зар дээрх ♡ товчийг дарж энд хадгалаарай.<br><br><a class="btn btn-gold" href="search.html">Бүх зар үзэх</a></div>`;
}
window.onDataChange=()=>renderFavs();
boot("favorites").then(renderFavs);
