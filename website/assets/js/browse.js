/* ================= Зар жагсаалт (нүүр + хайлт) ================= */
let cur="Бүгд", subCur="", sub2Cur="", sub2Open=false, svcCur=null, shopKey=null, sort="new", limit=PAGE;
function list(){
  const q=($("q")?.value||"").trim().toLowerCase(), area=$("area")?.value||"";
  const pmin=($("pMin")?.value||"").trim(), pmax=($("pMax")?.value||"").trim(), hasMin=pmin!=="", hasMax=pmax!=="", oi=!!$("onlyImg")?.checked;
  const svc=svcCur&&svcCur!=="shop"?SVC[svcCur]:null;
  const shopKeys=svcCur==="shop"?new Set(shops().map(s=>s.key)):null;
  let L=ads.filter(a=>(sort==="mine"||adLive(a))
    &&(svcCur==="shop"?(shopKey?shopKeyOf(a)===shopKey:shopKeys.has(shopKeyOf(a))):(svc?(svc.cats?svc.cats.includes(a.cat):(a.cat===svc.cat&&svc.subs.includes(a.sub))):(cur==="Бүгд"||a.cat===cur)))
    &&(!subCur||(a.sub||"")===subCur)
    &&(!sub2Cur||(a.sub2||"")===sub2Cur)
    &&(!area||a.area===area)
    &&(!oi||(a.images&&a.images.length>0))
    &&(!(hasMin||hasMax)||(a.price>0&&(!hasMin||a.price>=+pmin)&&(!hasMax||a.price<=+pmax)))
    &&(!q||(a.title+" "+a.cat+" "+(a.sub||"")+" "+(a.sub2||"")+" "+(a.area||"")+" "+(a.desc||"")+" "+(a.seller||"")+" "+Object.values(a.attrs||{}).join(" ")).toLowerCase().includes(q)));
  if(sort==="fav")L=L.filter(a=>favs.has(a.id));
  if(sort==="mine")L=L.filter(a=>a.owner===me);
  if(sort==="low")L.sort((a,b)=>(a.price||1e15)-(b.price||1e15));
  if(sort==="high")L.sort((a,b)=>b.price-a.price);
  if(sort==="new")L.sort(NEW_CMP);
  return L;
}
function refreshBrowse(){if(typeof window.pageRender==="function")window.pageRender();else renderResults()}
function searchArgs(){
  const q=($("q")?.value||"").trim(), area=$("area")?.value||"";
  const num=v=>{if(v==="")return null;const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.floor(n)):null};
  return {
    p_q:q,
    p_cat:svcCur?"":(cur==="Бүгд"?"":cur),
    p_sub:subCur||"", p_sub2:sub2Cur||"", p_area:area,
    p_min:num(($("pMin")?.value||"").trim()), p_max:num(($("pMax")?.value||"").trim()),
    p_sort:sort, p_limit:limit, p_offset:0,
    p_img:!!$("onlyImg")?.checked,
    p_svc:(svcCur&&svcCur!=="shop")?svcCur:"",
    p_shop:(svcCur==="shop"&&shopKey)?shopKey:""
  };
}
let rpcSeq=0;
async function renderResults(){
  const inShop=svcCur==="shop";
  renderSubPanel();
  const SH=inShop?shops():null;
  if(inShop&&shopKey&&!SH.some(s=>s.key===shopKey))shopKey=null;
  const curSh=inShop&&shopKey?SH.find(s=>s.key===shopKey):null;
  const ss=$("shopStrip");
  if(ss){
    if(inShop){
      const tot=SH.reduce((n,s)=>n+s.items.length,0);
      ss.hidden=false;
      ss.innerHTML=`<div class="shopstrip-h"><span class="eyebrow">Дэлгүүрүүд</span><span class="shopstrip-r"><span class="muted">${SH.length} дэлгүүр · ${tot} бараа</span><a class="lbtn shopopen" href="my-shop.html">${myShop?(myShop.status==="active"?"⚙ Миний дэлгүүр":"⏳ Дэлгүүр хяналтад"):"＋ Дэлгүүр нээх"}</a></span></div>
      ${SH.length?`<div class="shoprow">
        <button type="button" class="shopc${shopKey?"":" on"}" onclick="pickShop('')" aria-pressed="${!shopKey}"><span class="shopc-ic" aria-hidden="true">🏪</span><span class="shopt"><b>Бүх дэлгүүр</b><small>${tot} бараа</small></span></button>
        ${SH.map(sh=>shopChip(sh,shopKey===sh.key)).join("")}
      </div>`:""}`;
      if(shopKey){
        const row=ss.querySelector(".shoprow"), act=row&&row.querySelector(".shopc.on");
        if(row&&act){const rr=row.getBoundingClientRect(), ar=act.getBoundingClientRect(); row.scrollLeft+=Math.max(0,(ar.left-rr.left)-(rr.width-ar.width)/2);}
      }
    }else{ss.hidden=true;ss.innerHTML=""}
  }
  if($("bar"))$("bar").hidden=false;
  const fl=document.querySelector("#listings .filters"); if(fl)fl.hidden=false;
  const grid=$("grid");
  grid.className="grid";
  const shName=inShop?new Map(SH.map(s=>[s.key,s.name])):null;
  const ownEmpty=inShop&&curSh&&curSh.own&&curSh.items.length===0;
  let emptyHTML;
  if(inShop){
    if(!SH.length)emptyHTML=user?(myShop?(myShop.status==="pending"?"Таны дэлгүүр нээх хүсэлт админы хяналтад байна. Батлагдсаны дараа «Дэлгүүр» хэсэгт харагдана.":"Таны дэлгүүр нээх хүсэлт татгалзсан байна. Мэдээллээ засаад дахин илгээнэ үү."):`Одоогоор нээлттэй дэлгүүр алга байна. Хүсэлт илгээх бол:<br><br><a class="btn btn-gold" href="my-shop.html">＋ Дэлгүүр нээх хүсэлт</a>`):"Одоогоор нээлттэй дэлгүүр алга байна.";
    else if(ownEmpty)emptyHTML=`Таны дэлгүүрт одоогоор бараа алга.<br><br><a class="btn btn-gold" href="post-ad.html?shop=1">＋ Бараа нэмэх</a>`;
    else emptyHTML="Хайлтад тохирох бараа олдсонгүй. Өөр үгээр хайх эсвэл шүүлтүүрээ өөрчилнө үү.";
  }else emptyHTML="Ийм зар одоогоор алга байна. Өөр үгээр хайх эсвэл ангиллаа солино уу.";
  const ttl=$("ttl");
  if(ttl)ttl.textContent=inShop?(shopKey?(SH.find(s=>s.key===shopKey)?.name||"Дэлгүүр"):"Дэлгүүрийн бараа"):(svcCur?SVC[svcCur].label:(cur==="Бүгд"?"Сүүлийн зарууд":(sub2Cur||subCur||cur)));
  if($("svcClear")){
    $("svcClear").hidden=!svcCur;
    $("svcClear").textContent=inShop&&shopKey?"← Бүх дэлгүүр":"✕ Бүх зар";
  }
  document.querySelectorAll("#services .svc a").forEach(a=>a.classList.toggle("on",a.dataset.k===svcCur));
  document.querySelectorAll("#bar .chip").forEach(c=>c.classList.toggle("on",c.dataset.k===sort));
  const paint=(L,total)=>{
    grid.innerHTML=L.length?L.map(a=>card(a,inShop?(shName.get(shopKeyOf(a))||a.seller||""):"")).join(""):`<div class="empty">${emptyHTML}</div>`;
    const rest=Math.max(0,(total||0)-L.length);
    $("more").innerHTML=rest>0?`<button class="btn btn-line" onclick="more()">Илүү үзэх (${rest})</button>`:"";
    if($("shown"))$("shown").textContent=inShop?(total||0)+" бараа":(total||0)+" зар";
  };
  const seq=++rpcSeq;
  if(SB&&typeof SB.rpc==="function"&&!(inShop&&!shopKey)){
    if(!grid.innerHTML.trim())grid.innerHTML='<div class="empty">Ачаалж байна…</div>';
    grid.setAttribute("aria-busy","true");
    let res=null;
    try{
      const {data,error}=await SB.rpc("search_ads",searchArgs());
      if(seq!==rpcSeq)return;
      if(!error&&data&&Array.isArray(data.items))res={items:data.items.map(rowToAd),total:Number(data.total)||0};
    }catch(e){}
    if(seq!==rpcSeq)return;
    grid.removeAttribute("aria-busy");
    if(res){paint(res.items,res.total);return}
  }
  const L=list();
  paint(L.slice(0,limit),L.length);
}
function more(){limit=Math.min(1000,limit+PAGE);refreshBrowse()}
/* ---------- Ангиллын задлагаа: «X» категорийн бүх зарууд + дэд ангиллууд ---------- */
function renderSubPanel(){
  const el=$("subPanel"); if(!el)return;
  const on=!svcCur&&cur&&cur!=="Бүгд";
  el.hidden=!on;
  if(!on){el.innerHTML="";return}
  const ci=CATS.find(c=>c[0]===cur), ico=ci?ci[1]:"📦";
  const vis=ads.filter(a=>adLive(a)&&a.cat===cur);
  const cnt=s=>vis.filter(a=>(a.sub||"")===s).length;
  const subs=SUBS[cur]||[];
  let sub2HTML="";
  if(subCur){
    const subVis=vis.filter(a=>(a.sub||"")===subCur);
    const list2=sub2Of(cur,subCur);
    if(sub2Cur&&!list2.includes(sub2Cur))sub2Cur="";
    if(list2.length){
      const cnt2=s=>subVis.filter(a=>(a.sub2||"")===s).length;
      let shown2=sub2Open?list2:list2.slice(0,8);
      if(sub2Cur&&!shown2.includes(sub2Cur))shown2=shown2.concat(sub2Cur);
      const rest=list2.length-shown2.length;
      const chev='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
      sub2HTML=`<div class="sp-sub2">
        <div class="sp2-head">
          <div class="sp2-ttl"><span class="eyebrow">Дэд төрөл</span><h3>«${esc(subCur)}» дотор</h3></div>
          <span class="sp2-total">${subVis.length} зар</span>
        </div>
        <div class="sp-grid sp2-grid">
          <button type="button" class="sp-item${sub2Cur?"":" on"}" data-sub2="" onclick="pickSub2(this.dataset.sub2)"><span class="sp-chev" aria-hidden="true">›</span><span class="sp-name">Бүгд</span><em>${subVis.length}</em></button>
          ${shown2.map(s=>`<button type="button" class="sp-item${sub2Cur===s?" on":""}" data-sub2="${esc(s)}" onclick="pickSub2(this.dataset.sub2)"><span class="sp-chev" aria-hidden="true">›</span><span class="sp-name">${esc(s)}</span><em>${cnt2(s)}</em></button>`).join("")}
        </div>
        ${list2.length>8?`<button type="button" class="lbtn sp2-more" onclick="toggleSub2()" aria-expanded="${sub2Open}">${sub2Open?"Хураах":"Бүхдийг харах"}${sub2Open?"":" ("+rest+")"} ${chev}</button>`:""}
      </div>`;
    }
  }
  el.innerHTML=`<div class="sp-head">
    <div class="sp-ttl"><span class="sp-ico" aria-hidden="true">${ico}</span><div><span class="eyebrow">Ангилал</span><h2>«${esc(cur)}» категорийн бүх зарууд</h2></div></div>
    <span class="sp-total">${vis.length} зар</span>
  </div>
  <div class="sp-grid">
    <button type="button" class="sp-item${subCur?"":" on"}" data-sub="" onclick="pickSub(this.dataset.sub)"><span class="sp-chev" aria-hidden="true">›</span><span class="sp-name">Бүгд</span><em>${vis.length}</em></button>
    ${subs.map(s=>`<button type="button" class="sp-item${subCur===s?" on":""}" data-sub="${esc(s)}" onclick="pickSub(this.dataset.sub)"><span class="sp-chev" aria-hidden="true">›</span><span class="sp-name">${esc(s)}</span><em>${cnt(s)}</em></button>`).join("")}
  </div>${sub2HTML}`;
}
function pickSub(s){
  subCur=s||""; sub2Cur=""; sub2Open=false; limit=PAGE;
  refreshBrowse();
  const p=$("subPanel");
  const tgt=(p&&p.querySelector(".sp-sub2")&&s)?p.querySelector(".sp-sub2"):$("listings");
  if(tgt)tgt.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function pickSub2(s){
  sub2Cur=s||""; limit=PAGE;
  refreshBrowse();
  const l=$("listings"); if(l)l.scrollIntoView({behavior:"smooth"});
}
function toggleSub2(){
  sub2Open=!sub2Open;
  refreshBrowse();
}
function openShop(k){
  shopKey=k; svcCur="shop"; subCur=""; sub2Cur=""; sub2Open=false; limit=PAGE;
  refreshBrowse();
  const l=$("listings"); if(l)l.scrollIntoView({behavior:"smooth",block:"start"});
}
function pickShop(k){
  shopKey=(!k||shopKey===k)?"":k;
  limit=PAGE;
  refreshBrowse();
  const l=$("listings"); if(l)l.scrollIntoView({behavior:"smooth",block:"start"});
}
function pickCat(c){
  svcCur=null;shopKey=null;cur=c;subCur="";sub2Cur="";sub2Open=false;limit=PAGE;
  if($("catSel"))$("catSel").value=(c!=="Бүгд"&&CATS.some(x=>x[0]===c))?c:"";
  refreshBrowse();
  const el=(c!=="Бүгд"&&$("subPanel")&&!$("subPanel").hidden)?$("subPanel"):$("listings");
  if(el)el.scrollIntoView({behavior:"smooth"});
}
function pickSvc(k){
  if(!SVC[k])return;
  if(svcCur===k&&!shopKey)svcCur=null; else {svcCur=k;shopKey=null;}
  cur="Бүгд";subCur="";sub2Cur="";sub2Open=false;limit=PAGE;
  if($("catSel"))$("catSel").value="";
  refreshBrowse();
  const l=$("listings"); if(l)l.scrollIntoView({behavior:"smooth"});
}
function clearSvc(){
  if(svcCur==="shop"&&shopKey){shopKey=null;limit=PAGE;refreshBrowse();return}
  svcCur=null;shopKey=null;subCur="";sub2Cur="";sub2Open=false;limit=PAGE;refreshBrowse();
}
function setSort(k){sort=k;limit=PAGE;refreshBrowse()}
function setArea(){limit=PAGE;refreshBrowse()}
let filtT=null;
function setFilters(){
  if($("fClear"))$("fClear").hidden=!($("pMin").value.trim()||$("pMax").value.trim()||$("onlyImg").checked);
  clearTimeout(filtT); filtT=setTimeout(()=>{limit=PAGE;refreshBrowse()},200);
}
function clearFilters(silent){
  if($("pMin"))$("pMin").value="";
  if($("pMax"))$("pMax").value="";
  if($("onlyImg"))$("onlyImg").checked=false;
  if($("fClear"))$("fClear").hidden=true;
  limit=PAGE;
  if(!silent)refreshBrowse();
}
