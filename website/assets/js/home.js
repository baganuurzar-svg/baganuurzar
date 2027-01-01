/* ================= Нүүр хуудас ================= */
window.pageRender=()=>{renderResults();renderHome()};
window.onDataChange=()=>{renderResults();renderHome()};
function renderHome(){
  $("cats").innerHTML=[["Бүгд","✨"],...CATS].map(([n,i])=>`<button class="chip${!svcCur&&cur===n?" on":""}" onclick="pickCat('${n}')"><span class="ci">${i}</span>${n==="Бүгд"?"Бүх зар":esc(n)}</button>`).join("");
}
function goSearch(e){
  if(e)e.preventDefault();
  const p=new URLSearchParams();
  const q=$("q").value.trim(), cat=$("catSel").value, a=$("area").value;
  if(q)p.set("q",q);
  if(cat)p.set("cat",cat);
  if(a)p.set("area",a);
  location.href="search.html"+(p.toString()?"?"+p.toString():"");
}
boot("home").then(()=>{
  const ao=AREAS.map(a=>`<option>${a}</option>`).join("");
  $("area").innerHTML='<option value="">Бүх байршил</option>'+ao;
  $("catSel").innerHTML='<option value="">Бүх ангилал</option>'+CATS.map(c=>`<option>${esc(c[0])}</option>`).join("");
  let qT;$("q").addEventListener("input",()=>{clearTimeout(qT);qT=setTimeout(()=>{limit=PAGE;renderResults()},250)});
  $("pMin").addEventListener("input",setFilters);
  $("pMax").addEventListener("input",setFilters);
  $("onlyImg").addEventListener("change",setFilters);
  renderHome();
  renderResults();
});
