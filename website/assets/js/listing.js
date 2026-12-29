/* ================= Зар үзэх хуудас ================= */
let listingId=null;
const listingAbs=p=>{try{return new URL(p,location.href).href}catch(e){return p}};
function listingMeta(sel,val){const el=document.querySelector(sel);if(el)el.setAttribute("content",val)}
const ogImage=u=>u?String(u).replace("/image/upload/","/image/upload/c_limit,w_1280,q_auto/"):"";
function listingSeo(a){
  const live=!!a&&adLive(a);
  const canon=document.getElementById("canonLink");
  if(canon)canon.setAttribute("href",listingAbs(live?"zar-"+a.id+".html":"listing.html"));
  if(!a)return;
  const title=a.title+" — "+(a.sub||a.cat||"Зар")+(a.area?" · "+a.area:"")+" | БАГАНУУРЫН ЗАР";
  document.title=title;
  const price=+a.price===0?"Тохиролцоно":Number(a.price).toLocaleString("mn-MN")+" ₮";
  const base=a.title+" — "+price+(a.area?", "+a.area:"")+(a.sub?", "+a.sub:"")+".";
  const d=(a.desc||"").replace(/\s+/g," ").trim();
  let desc=d?base+" "+d:base+" Багануур дүүргийн зарууд — БАГАНУУРЫН ЗАР.";
  if(desc.length>160){const cut=desc.slice(0,157), sp=cut.lastIndexOf(" ");desc=(sp>110?cut.slice(0,sp):cut).trim()+"…"}
  listingMeta('meta[name="description"]',desc);
  listingMeta('meta[property="og:title"]',title);
  listingMeta('meta[name="twitter:title"]',title);
  listingMeta('meta[property="og:description"]',desc);
  listingMeta('meta[name="twitter:description"]',desc);
  listingMeta('meta[property="og:url"]',listingAbs(live?"zar-"+a.id+".html":"listing.html"));
  if(live&&a.images&&a.images[0]){const im=ogImage(a.images[0]);listingMeta('meta[property="og:image"]',im);listingMeta('meta[name="twitter:image"]',im)}
}
function renderListingPage(){
  const a=ads.find(x=>x.id===listingId);
  listingSeo(a);
  if(!a||(!adLive(a)&&a.owner!==me)){
    $("dT").textContent="Зар олдсонгүй";
    $("dB").innerHTML=`<div class="empty">Зар олдсонгүй эсвэл устгагдсан байна. <a href="search.html" style="color:var(--gold)">← Бүх зар үзэх</a></div>`;
    return;
  }
  $("dT").textContent=a.title;
  $("dB").innerHTML=detailHTML(a);
}
window.onDataChange=()=>renderListingPage();
window.onAdRemoved=()=>{flash("Зар устгагдлаа");location.href="index.html"};
boot("listing").then(async()=>{
  listingId=+new URLSearchParams(location.search).get("id")||+(document.body.dataset.adId||0)||null;
  renderListingPage();
  const a=ads.find(x=>x.id===listingId);
  if(!a||!adLive(a)||!SB)return;
  const key="bgz4_seen_"+a.id;
  try{if(sessionStorage.getItem(key))return; sessionStorage.setItem(key,"1")}catch(e){return}
  try{
    const {data,error}=await SB.rpc("increment_views",{p_ad:a.id});
    if(!error&&data!=null){a.viewsCount=Number(data)||(a.viewsCount||0)+1; renderListingPage()}
  }catch(e){}
});
