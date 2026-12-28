/* ================= Хайлт / Бүх зар ================= */
window.pageRender=()=>{renderResults();syncUrl()};
window.onDataChange=()=>{renderResults()};
function syncUrl(){
  const p=new URLSearchParams();
  const q=$("q").value.trim(), area=$("area").value, cat=$("catSel").value;
  if(q)p.set("q",q);
  if(area)p.set("area",area);
  if(svcCur)p.set("svc",svcCur);
  else if(cat)p.set("cat",cat);
  if(subCur)p.set("sub",subCur);
  if(sub2Cur)p.set("sub2",sub2Cur);
  if(shopsModeSelected())p.set("shop",shopKey);
  if(sort!=="new")p.set("sort",sort);
  if($("pMin").value.trim())p.set("min",$("pMin").value.trim());
  if($("pMax").value.trim())p.set("max",$("pMax").value.trim());
  if($("onlyImg").checked)p.set("img","1");
  const qs=p.toString();
  try{history.replaceState(null,"","search.html"+(qs?"?"+qs:""))}catch(e){}
}
function shopsModeSelected(){return svcCur==="shop"&&!!shopKey}
function onCatChange(){
  cur=$("catSel").value||"Бүгд";
  subCur=""; sub2Cur=""; sub2Open=false; svcCur=null; shopKey=null; limit=PAGE;
  refreshBrowse();
}
boot("search").then(()=>{
  const sp=new URLSearchParams(location.search);
  const ao=AREAS.map(a=>`<option>${a}</option>`).join("");
  $("area").innerHTML='<option value="">Бүх байршил</option>'+ao;
  $("catSel").innerHTML='<option value="">Бүх ангилал</option>'+CATS.map(c=>`<option>${esc(c[0])}</option>`).join("");
  $("q").value=sp.get("q")||"";
  $("area").value=sp.get("area")||"";
  const cat=sp.get("cat")||"";
  $("catSel").value=CATS.some(c=>c[0]===cat)?cat:"";
  if($("catSel").value)cur=$("catSel").value;
  const sub=sp.get("sub")||"";
  subCur=(cur!=="Бүгд"&&(SUBS[cur]||[]).includes(sub))?sub:"";
  const sub2=sp.get("sub2")||"";
  const list2=subCur?sub2Of(cur,subCur):[];
  sub2Cur=list2.includes(sub2)?sub2:"";
  sub2Open=!!sub2Cur&&list2.indexOf(sub2Cur)>=8;
  const svc=sp.get("svc")||"";
  if(SVC[svc]){
    svcCur=svc; cur="Бүгд"; subCur=""; sub2Cur=""; sub2Open=false; $("catSel").value="";
    if(svc==="shop")shopKey=sp.get("shop")||null;
  }
  const st=sp.get("sort")||"new";
  sort=["new","low","high","fav","mine"].includes(st)?st:"new";
  $("pMin").value=sp.get("min")||"";
  $("pMax").value=sp.get("max")||"";
  $("onlyImg").checked=sp.get("img")==="1";
  if($("fClear"))$("fClear").hidden=!($("pMin").value.trim()||$("pMax").value.trim()||$("onlyImg").checked);
  let qT;
  $("q").addEventListener("input",()=>{clearTimeout(qT);qT=setTimeout(()=>{limit=PAGE;refreshBrowse()},250)});
  $("pMin").addEventListener("input",setFilters);
  $("pMax").addEventListener("input",setFilters);
  $("onlyImg").addEventListener("change",setFilters);
  window.pageRender();
});
