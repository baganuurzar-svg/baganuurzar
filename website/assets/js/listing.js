/* ================= Зар үзэх хуудас ================= */
let listingId=null;
function renderListingPage(){
  const a=ads.find(x=>x.id===listingId);
  if(!a||((a.hidden||adExpired(a))&&a.owner!==me)){
    $("dT").textContent="Зар олдсонгүй";
    $("dB").innerHTML=`<div class="empty">Зар олдсонгүй эсвэл устгагдсан байна. <a href="search.html" style="color:var(--gold)">← Бүх зар үзэх</a></div>`;
    return;
  }
  $("dT").textContent=a.title;
  document.title=a.title+" — БАГАНУУРЫН ЗАР";
  $("dB").innerHTML=detailHTML(a);
}
window.onDataChange=()=>renderListingPage();
window.onAdRemoved=()=>{flash("Зар устгагдлаа");location.href="index.html"};
boot("listing").then(async()=>{
  listingId=+new URLSearchParams(location.search).get("id");
  renderListingPage();
  const a=ads.find(x=>x.id===listingId);
  if(!a||a.hidden||adExpired(a)||!SB)return;
  const key="bgz4_seen_"+a.id;
  try{if(sessionStorage.getItem(key))return; sessionStorage.setItem(key,"1")}catch(e){return}
  try{
    const {data,error}=await SB.rpc("increment_views",{p_ad:a.id});
    if(!error&&data!=null){a.viewsCount=Number(data)||(a.viewsCount||0)+1; renderListingPage()}
  }catch(e){}
});
