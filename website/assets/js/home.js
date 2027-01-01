/* ================= Нүүр хуудас ================= */
window.pageRender=()=>{renderResults();renderHome()};
window.onDataChange=()=>{renderResults();renderHome()};
/* Баннер слайдууд санамсаргүй эргэлтээр: хуудас ачаалах бүрд өөр дараалал, нэг ачаалалд тогтвортой */
const VIP_SALT=(Math.random()*4294967296)>>>0;
const vipRot=a=>((Math.imul((+a.id||0)+1,2654435761)^VIP_SALT)>>>0);
const BN_MS=6000;
const bnReduced=!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
let bnIdx=0, bnTimer=null, bnHover=false, bnFocus=false, bnPaused=false;
const bnIcon=p=>p?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
function bnSlides(){const el=$("vipStrip");return el?[...el.querySelectorAll(".bnslide")]:[]}
function bnHTML(V,cur){
  const n=V.length;
  const slides=V.map((a,i)=>{
    const pv=paidVipActive(a), on=i===cur;
    return `<article class="bnslide" aria-roledescription="slide" aria-label="${i+1} / ${n}"${on?"":' aria-hidden="true"'}>
      <div class="bnbg"><img src="${esc(imgBn(a.images?.[0]))}" alt=""${on?' fetchpriority="high"':' loading="lazy"'} onerror="${IMGERR}"></div>
      <div class="bnbody">
        <span class="bntag">${vipTag(a)}</span>
        <h3 class="bnttl">${esc(a.title)}</h3>
        <div class="bnprice">${money(a.price)}</div>
        <div class="bnmeta"><span>${ic("pin")} ${esc(a.area)}</span><span>${esc(a.cat||"")}</span>${pv&&a.vipUntil?`<span>${vipLeftTxt(a.vipUntil)}</span>`:""}</div>
        <a class="btn btn-gold bncta" href="listing.html?id=${a.id}" tabindex="${on?0:-1}">Дэлгэрэнгүй үзэх →</a>
      </div>
    </article>`}).join("");
  return `<div class="bntrack" style="transform:translateX(-${cur*100}%)">${slides}</div>
    ${n>1?`<button class="bnarw bnprev" type="button" aria-label="Өмнөх зар"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="bnarw bnnext" type="button" aria-label="Дараах зар"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    <div class="bnctrl">
      <div class="bndots">${V.map((a,i)=>`<button class="bndot${i===cur?" on":""}" type="button" data-i="${i}" aria-label="${i+1}-р зар"${i===cur?' aria-current="true"':""}></button>`).join("")}</div>
      <button class="bnpause" type="button" aria-pressed="${bnPaused}" aria-label="${bnPaused?"Эргэлтийг эхлүүлэх":"Эргэлтийг зогсоох"}">${bnIcon(bnPaused)}</button>
    </div>`:""}`;
}
function bnStop(){clearInterval(bnTimer);bnTimer=null}
function bnStart(){
  bnStop();
  if(bnSlides().length<2||bnReduced||bnPaused)return;
  bnTimer=setInterval(()=>{if(bnHover||bnFocus||document.hidden)return;bnShow(bnIdx+1,false)},BN_MS);
}
function bnShow(i,restart){
  const el=$("vipStrip"), sl=bnSlides(), n=sl.length; if(!el||!n)return;
  bnIdx=((i%n)+n)%n;
  const tr=el.querySelector(".bntrack"); if(tr)tr.style.transform=`translateX(-${bnIdx*100}%)`;
  sl.forEach((s,k)=>{
    const on=k===bnIdx;
    if(on)s.removeAttribute("aria-hidden"); else s.setAttribute("aria-hidden","true");
    const c=s.querySelector(".bncta"); if(c)c.tabIndex=on?0:-1;
  });
  el.querySelectorAll(".bndot").forEach((d,k)=>{
    d.classList.toggle("on",k===bnIdx);
    if(k===bnIdx)d.setAttribute("aria-current","true"); else d.removeAttribute("aria-current");
  });
  if(restart)bnStart();
}
function bnTogglePause(){
  bnPaused=!bnPaused;
  const b=document.querySelector("#vipStrip .bnpause");
  if(b){
    b.setAttribute("aria-pressed",String(bnPaused));
    b.setAttribute("aria-label",bnPaused?"Эргэлтийг эхлүүлэх":"Эргэлтийг зогсоох");
    b.innerHTML=bnIcon(bnPaused);
  }
  if(bnPaused)bnStop(); else bnStart();
}
function bnBind(){
  const el=$("vipStrip"); if(!el)return;
  let sx=null, sy=null;
  el.addEventListener("click",e=>{
    const a=e.target.closest(".bnarw");
    if(a){bnShow(bnIdx+(a.classList.contains("bnnext")?1:-1),true);return}
    const d=e.target.closest(".bndot");
    if(d){bnShow(+d.dataset.i,true);return}
    if(e.target.closest(".bnpause"))bnTogglePause();
  });
  el.addEventListener("keydown",e=>{
    if(e.key==="ArrowLeft"){e.preventDefault();bnShow(bnIdx-1,true)}
    else if(e.key==="ArrowRight"){e.preventDefault();bnShow(bnIdx+1,true)}
  });
  el.addEventListener("mouseenter",()=>{bnHover=true});
  el.addEventListener("mouseleave",()=>{bnHover=false});
  el.addEventListener("focusin",()=>{bnFocus=true});
  el.addEventListener("focusout",e=>{if(!el.contains(e.relatedTarget))bnFocus=false});
  el.addEventListener("touchstart",e=>{if(e.touches.length===1){sx=e.touches[0].clientX;sy=e.touches[0].clientY}else sx=null},{passive:true});
  el.addEventListener("touchend",e=>{
    if(sx===null)return;
    const t=e.changedTouches[0], dx=t.clientX-sx, dy=t.clientY-sy; sx=null;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.2)bnShow(bnIdx+(dx<0?1:-1),true);
  },{passive:true});
}
function renderHome(){
  const el=$("vipStrip");
  if(el){
    const V=ads.filter(a=>adLive(a)&&isVipActive(a)).sort((a,b)=>vipRot(a)-vipRot(b));
    if(!V.length){
      bnIdx=0; el.className=""; el.tabIndex=-1; bnStop();
      el.innerHTML=`<div class="vipempty"><b>Одоогоор сурталчилгаа алга.</b><span>Таны зар энд хамгийн түрүүнд байрлана.</span>${walletOpen()?`<a class="btn btn-gold" href="wallet.html#vipBuySec">⭐ VIP зар болгох</a>`:""}</div>`;
    }else{
      if(bnIdx>=V.length)bnIdx=0;
      el.className="bn"; el.tabIndex=V.length>1?0:-1;
      el.innerHTML=bnHTML(V,bnIdx);
      bnStart();
    }
  }
  $("cats").innerHTML=[["Бүгд","✨"],...CATS].map(([n,i])=>`<button class="chip${!svcCur&&cur===n?" on":""}" onclick="pickCat('${n}')"><span class="ci">${i}</span>${n==="Бүгд"?"Бүх зар":esc(n)}</button>`).join("");
}
function goSearch(e){
  if(e)e.preventDefault();
  const p=new URLSearchParams();
  const q=$("q").value.trim(), a=$("area").value;
  if(q)p.set("q",q);
  if(a)p.set("area",a);
  location.href="search.html"+(p.toString()?"?"+p.toString():"");
}
boot("home").then(()=>{
  const ao=AREAS.map(a=>`<option>${a}</option>`).join("");
  $("area").innerHTML='<option value="">Бүх байршил</option>'+ao;
  let qT;$("q").addEventListener("input",()=>{clearTimeout(qT);qT=setTimeout(()=>{limit=PAGE;renderResults()},250)});
  $("pMin").addEventListener("input",setFilters);
  $("pMax").addEventListener("input",setFilters);
  $("onlyImg").addEventListener("change",setFilters);
  bnBind();
  renderHome();
  renderResults();
});
