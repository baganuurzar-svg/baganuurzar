/* ================= Зар нэмэх / засах хуудас ================= */
let editId=null, adImgs=[], formDirty=false, formToken=0, draftT=null, shopFlow=false;
let attrCache={}, attrCat=null;
let imgBusy=0, imgTotal=0, imgDone=0, imgPct=0, lastSubmit=0;
function readAttrs(){
  const o={};
  document.querySelectorAll("#fAttrs [data-k]").forEach(el=>{const v=el.value.trim();if(v)o[el.dataset.k]=v});
  return o;
}
function fillAttrs(vals){
  const defs=ATTRS[$("fC").value]||[], box=$("fAttrs"), wrap=$("attrWrap");
  attrCat=$("fC").value;
  wrap.hidden=!defs.length;
  box.innerHTML=defs.map(([k,l,t,ph,mn,mx])=>{
    const v=vals&&vals[k]!=null?vals[k]:"";
    if(Array.isArray(ph))return `<div class="f"><label for="a_${k}">${l}</label><select id="a_${k}" data-k="${k}"><option value="">Сонгох</option>${ph.map(o=>`<option${o===v?" selected":""}>${o}</option>`).join("")}</select></div>`;
    if(t==="number")return `<div class="f"><label for="a_${k}">${l}</label><input id="a_${k}" data-k="${k}" data-l="${l}" type="number" value="${esc(v)}" placeholder="${ph}" min="${mn}" max="${mx}" step="1" inputmode="numeric"><small class="hint">${mn}–${mx}</small></div>`;
    return `<div class="f"><label for="a_${k}">${l}</label><input id="a_${k}" data-k="${k}" type="${t}" value="${esc(v)}" placeholder="${ph}"></div>`;
  }).join("");
}
function sellerFor(phone){
  if(myShop&&myShop.status==="active"&&phone&&normPhone(phone)===normPhone(myShop.phone))return myShop.name;
  if(editId!==null){const t=ads.find(x=>x.id===editId);if(t&&t.seller&&normPhone(phone)===normPhone(t.phone))return t.seller}
  return "";
}
const PHONE_KEY="bgz4_phone";
function draftData(){
  const at=readAttrs();
  const cache={...attrCache};
  if(attrCat)cache[attrCat]=at;
  return {title:$("fT").value,cat:$("fC").value,sub:$("fS").value,sub2:$("fS2").disabled?"":$("fS2").value,attrs:at,attrCache:cache,
    price:$("fP").value===""?null:Number($("fP").value),
    area:$("fA").value,phone:$("fPh").value,seller:sellerFor($("fPh").value),desc:$("fD").value,
    images:[...adImgs],ts:Date.now()};
}
function saveDraft(now){
  if(editId!==null)return;
  clearTimeout(draftT);
  const run=()=>{
    if(editId!==null)return;
    const d=draftData();
    const empty=!d.title.trim()&&!d.cat&&!d.sub&&!d.sub2&&!d.desc.trim()&&!d.phone.trim()&&!(d.seller||"").trim()&&!d.images.length&&!Object.keys(d.attrs).length&&(d.price===null);
    const onlyPrefill=shopFlow&&!d.title.trim()&&!d.cat&&!d.sub&&!d.sub2&&!d.desc.trim()&&!d.images.length&&!Object.keys(d.attrs).length&&(d.price===null);
    if(empty||onlyPrefill){dropDraft();return}
    draftMem=d;
    /* Хураангуйг LS-д шууд бичиж, IDB-г дараалалд оруулна — таб хаагдахад ч текст алдагдахгүй */
    LS.set(DRAFT_KEY,{...d,images:[],nimg:d.images.length});
    draftQ=draftQ.then(()=>persistDraftRun(d),()=>persistDraftRun(d));
  };
  if(now)run(); else draftT=setTimeout(run,500);
}
function fillForm(s){
  s=s||{};
  attrCache=s.attrCache&&typeof s.attrCache==="object"?{...s.attrCache}:{};
  $("fT").value=s.title||"";
  $("fTCount").textContent=$("fT").value.length+" / 70";
  $("fC").value=s.cat||"";
  fillSubs(s.sub||"", s.sub2||"");
  fillAttrs(s.attrs||{});
  if(s.cat)attrCache[s.cat]={...(s.attrs||{})};
  $("fP").value=(s.price!==undefined&&s.price!==null&&+s.price>0)?s.price:"";
  $("fA").value=s.area||"Багануур"; $("fPh").value=s.phone||""; $("fD").value=s.desc||"";
  $("fDCount").textContent=$("fD").value.length+" / 500";
  adImgs=s.images?[...s.images]:[];
}
const REQ=["fT","fC","fA","fPh"];
const ERR={fT:"Зарын гарчиг оруулна уу",fC:"Ангилал сонгоно уу",fA:"Байршил сонгоно уу",fPh:"Утасны дугаар 8–12 оронтой байх ёстой"};
function validate(){
  let first=null;
  $("fT").value=$("fT").value.trim();
  if($("fPh").value.trim())$("fPh").value=normPhone($("fPh").value);
  for(const id of REQ){
    const f=$(id);
    if(f.disabled)continue;
    const ok=f.checkValidity();
    f.classList.toggle("bad",!ok);
    if(!ok&&!first){first=f;toast(ERR[id]||"Мэдээлэл дутуу байна")}
  }
  document.querySelectorAll('#fAttrs input[type="number"]').forEach(el=>{
    const v=el.value.trim(); let bad=false;
    if(v!==""){
      const n=Number(v);
      bad=!isFinite(n)||n!==Math.round(n)||n<Number(el.min)||n>Number(el.max);
    }
    el.classList.toggle("bad",bad);
    if(bad&&!first){first=el;toast(`${el.dataset.l} талбар ${el.min}–${el.max} хооронд бүхэл тоо байх ёстой`)}
  });
  const pf=$("fP"), pv=pf.value.trim();
  let pbad=false;
  if(pv!==""){const n=Number(pv);pbad=!isFinite(n)||n<0||n!==Math.round(n)}
  pf.classList.toggle("bad",pbad);
  if(pbad&&!first){first=pf;toast("Үнэ 0 буюу түүнээс дээш бүхэл тоо байх ёстой")}
  if(first){first.focus();return false}
  return true;
}
function clearBad(e){e.target.classList.remove("bad")}
function shrink(file){
  return new Promise((res,rej)=>{
    let done=false;
    const finish=fn=>{if(done)return;done=true;clearTimeout(to);fn()};
    const fail=()=>finish(()=>rej(new Error("img")));
    const to=setTimeout(fail,20000);
    const r=new FileReader();
    r.onerror=fail;
    r.onload=()=>{
      const im=new Image();
      im.onerror=fail;
      im.onload=()=>{
        try{
          const w=im.naturalWidth||1, h=im.naturalHeight||1;
          const s=Math.min(1,1000/Math.max(w,h));
          const c=document.createElement("canvas");
          c.width=Math.max(1,Math.round(w*s)); c.height=Math.max(1,Math.round(h*s));
          const ctx=c.getContext("2d"); if(!ctx)throw new Error("ctx");
          ctx.drawImage(im,0,0,c.width,c.height);
          let q=0.75, out=c.toDataURL("image/jpeg",q);
          while(out.length>350000&&q>0.4){q-=0.1;out=c.toDataURL("image/jpeg",q)}
          finish(()=>res(out));
        }catch(err){fail()}
      };
      im.src=r.result;
    };
    r.readAsDataURL(file);
  });
}
function loadImgs(inp){const fs=[...inp.files];inp.value="";addFiles(fs)}
function setPublishState(){
  const b=$("publishBtn"), p=$("imgProg");
  if(b)b.disabled=imgBusy>0;
  const cld=!!(CLD_NAME&&CLD_PRESET);
  if(p)p.textContent=imgBusy>0?((cld?"Зураг илгээж байна… ":"Зураг боловсруулж байна… ")+Math.min(imgTotal,imgDone+1)+"/"+imgTotal+(cld&&imgPct?" · "+imgPct+"%":"")):"";
}
async function addFiles(files){
  const fs=[...files]; if(!fs.length)return;
  const token=formToken;
  imgBusy++; imgTotal=fs.length; imgDone=0; imgPct=0; setPublishState();
  try{
    for(const f of fs){
      if(token!==formToken)return;
      if(adImgs.length>=8){toast("Хамгийн ихдээ 8 зураг нэмнэ");break}
      if(!f.type.startsWith("image/")){imgTotal--;setPublishState();continue}
      if(f.size>15*1024*1024){toast("Зураг хэт том (15MB-с дээш)");imgTotal--;setPublishState();continue}
      try{
        let d;
        if(CLD_NAME&&CLD_PRESET){
          imgPct=0; setPublishState();
          d=await uploadToCloudinary(f,p=>{if(token===formToken){imgPct=p;setPublishState()}});
        }else{
          d=await shrink(f);
        }
        if(token!==formToken)return;
        adImgs.push(d); imgDone++; imgPct=0; formDirty=true; if(editId===null)saveDraft(); showPrev(); setPublishState();
      }catch(e){
        const m=e&&e.message==="imgcfg"?"Зураг хадгалах тохиргоо дутуу байна":e&&e.message==="net"?"Интернэт холболтоо шалгаад дахин оролдоно уу":"Зургийг байршуулж чадсангүй — дахин оролдоно уу";
        toast(m);imgTotal--;setPublishState()
      }
    }
  }finally{
    if(token===formToken){imgBusy=Math.max(0,imgBusy-1);if(imgBusy===0){imgTotal=0;imgDone=0;imgPct=0}setPublishState()}
  }
}
function showPrev(){
  $("prev").innerHTML=adImgs.map((s,i)=>`<div class="pv"><img src="${esc(imgCard(s))}" alt="Зураг ${i+1}" onerror="${IMGERR}">${i===0?'<span class="pvmain">Үндсэн</span>':""}<button type="button" class="pvx" onclick="delImg(${i})" aria-label="Зураг устгах">×</button></div>`).join("");
}
function delImg(i){adImgs.splice(i,1);formDirty=true;if(editId===null)saveDraft();showPrev()}
function initPostForm(){
  editId=null;
  $("fH").textContent="Шинэ зар оруулах";
  const sp=new URLSearchParams(location.search);
  shopFlow=sp.get("shop")==="1"&&!!myShop&&myShop.status==="active";
  const gn=$("guestNote");
  if(gn){
    if(!user){
      gn.hidden=false;
      gn.innerHTML=`<span>Та бүртгэлгүйгээр зар оруулж байна. Зар засах, устгах, VIP болон онцлох боломж зөвхөн нэвтэрсэн хэрэглэгчид байна. <a href="login.html?next=${encodeURIComponent(currentPage())}">Нэвтрэх</a> · <a href="register.html?next=${encodeURIComponent(currentPage())}">Бүртгүүлэх</a></span>`;
    }else{gn.hidden=true;gn.innerHTML=""}
  }
  const dr0=loadDraft();
  const drPre=dr0&&shopFlow&&!dr0.title.trim()&&!dr0.cat&&!dr0.sub&&!dr0.sub2&&!dr0.desc.trim()&&!(dr0.images&&dr0.images.length)&&!Object.keys(dr0.attrs||{}).length&&(dr0.price===null||dr0.price===undefined);
  if(drPre)dropDraft();
  const dr=drPre?null:dr0;
  fillForm(dr||{});
  const sn=$("shopNote");
  if(shopFlow){
    $("fPh").value=myShop.phone;
    if(myShop.area)$("fA").value=myShop.area;
    if(sn){sn.hidden=false;sn.innerHTML=`${ic("store")}<span>Та <b>«${esc(myShop.name)}»</b> дэлгүүрт бараа нэмж байна. Дэлгүүрийн нэр, утас автоматаар бөглөгдсөн.</span>`}
  }else if(sn){sn.hidden=true;sn.innerHTML=""}
  if(!shopFlow&&!$("fPh").value.trim()){const ph=LS.get(PHONE_KEY,"");if(typeof ph==="string"&&ph)$("fPh").value=ph}
  setPublishState(); showPrev();
  if(dr)toast("Хадгалсан ноорог сэргээгдлээ");
}
function initEditForm(){
  const id=+new URLSearchParams(location.search).get("id");
  const a=ads.find(x=>x.id===id);
  if(!a||a.owner!==me){
    $("formWrap").innerHTML=`<div class="empty">Зар олдсонгүй эсвэл танд засах эрх байхгүй. Зөвхөн өөрийн оруулсан зарыг засна. <a href="my-ads.html" style="color:var(--gold)">← Миний зарууд</a></div>`;
    return;
  }
  editId=a.id;
  $("fH").textContent="Зар засах";
  formDirty=false;
  fillForm(a);
  setPublishState(); showPrev();
}
$("fC").innerHTML='<option value="">Сонгох</option>'+CATS.map(c=>`<option>${c[0]}</option>`).join("");
$("fA").innerHTML=AREAS.map(a=>`<option>${a}</option>`).join("");
function refillFormOptions(){
  const c=$("fC"), a=$("fA"), cv=c.value, av=a.value;
  c.innerHTML='<option value="">Сонгох</option>'+CATS.map(x=>`<option>${esc(x[0])}</option>`).join("");
  a.innerHTML=AREAS.map(x=>`<option>${esc(x)}</option>`).join("");
  if(cv&&CATS.some(x=>x[0]===cv))c.value=cv;
  if(av&&AREAS.includes(av))a.value=av;
  else if(av&&av!==a.value){const o=document.createElement("option");o.textContent=av;o.value=av;a.appendChild(o);a.value=av}
}
function fillSub2(sub,sel){
  const s=$("fS2"), list=sub?sub2Of($("fC").value,sub):[];
  if(!list.length){s.innerHTML='<option value="">Дэд төрөл</option>';s.disabled=true;return}
  s.disabled=false;
  s.innerHTML='<option value="">Сонгох</option>'+list.map(x=>`<option>${esc(x)}</option>`).join("");
  if(sel&&list.includes(sel))s.value=sel;
}
function fillSubs(sel,sel2){
  $("fS").innerHTML='<option value="">Дэд ангилал</option>'+(SUBS[$("fC").value]||[]).map(x=>`<option>${esc(x)}</option>`).join("");
  if(sel)$("fS").value=sel;
  fillSub2($("fS").value,sel2);
}
$("fS").addEventListener("change",()=>fillSub2($("fS").value));
$("fC").addEventListener("change",()=>{
  if(attrCat&&$("fAttrs").children.length)attrCache[attrCat]=readAttrs();
  fillSubs();
  fillAttrs(attrCache[$("fC").value]||{});
});
[...REQ].forEach(id=>{$(id).addEventListener("input",clearBad);$(id).addEventListener("change",clearBad)});
$("fP").addEventListener("input",clearBad);
$("fAttrs").addEventListener("input",clearBad);
$("fAttrs").addEventListener("change",clearBad);
$("fD").addEventListener("input",()=>{$("fDCount").textContent=$("fD").value.length+" / 500"});
$("fT").addEventListener("input",()=>{$("fTCount").textContent=$("fT").value.length+" / 70"});
$("adForm").addEventListener("input",()=>{formDirty=true;if(editId===null)saveDraft()});
$("adForm").addEventListener("change",()=>{formDirty=true;if(editId===null)saveDraft()});
(function(){
  const dz=$("dropZone"), fi=$("fFile");
  dz.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fi.click()}});
  ["dragenter","dragover"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add("over")}));
  ["dragleave","drop"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove("over")}));
  dz.addEventListener("drop",e=>{if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length)addFiles(e.dataTransfer.files)});
})();
$("adForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const now=Date.now();
  if(now-lastSubmit<700)return;
  lastSubmit=now;
  if(imgBusy>0){toast("Зураг боловсруулж дуустал түр хүлээнэ үү");return}
  if(!validate())return;
  {const hp=$("fSite"); if(hp&&hp.value.trim()){lastSubmit=0;toast("Зар нийтлэхэд алдаа гарлаа — дахин оролдоно уу");return}}
  if(!user&&editId!==null){lastSubmit=0;toast("Зар засахын тулд эхлээд нэвтэрнэ үү");return}
  const data={title:$("fT").value.trim(),cat:$("fC").value,sub:$("fS").value,sub2:$("fS2").disabled?"":$("fS2").value,attrs:readAttrs(),price:$("fP").value.trim()===""?0:Number($("fP").value),area:$("fA").value,
    phone:normPhone($("fPh").value),seller:sellerFor($("fPh").value),desc:$("fD").value.trim(),images:[...adImgs]};
  const payload={title:data.title,description:data.desc,category:data.cat,subcategory:data.sub||"",sub2:data.sub2||"",area:data.area,
    phone:data.phone,seller:data.seller||"",attrs:data.attrs,price:data.price,images:data.images};
  const wasEdit=editId!==null;
  const pb=$("publishBtn"); if(pb&&pb.disabled){lastSubmit=0;return} if(pb)pb.disabled=true;
  try{
    if(wasEdit){
      const target=ads.find(x=>x.id===editId);
      if(!target){lastSubmit=0;toast("Зар олдсонгүй");return}
      const resubmit=adStatus(target)==="revision"||adStatus(target)==="rejected";
      const body=resubmit?{...payload,status:"pending"}:payload;
      const {data:row,error}=await SB.from("ads").update(body).eq("id",editId).select().single();
      if(error)throw error;
      applyRow(target,row);
      await notify(resubmit?("«"+data.title+"» зарыг засварлаж, дахин хяналтад илгээлээ"):("«"+data.title+"» зарыг засварлав"));
      formDirty=false;
      LS.set(PHONE_KEY,data.phone);
      flash(resubmit?"Зар засварлагдаж, дахин хяналтад илгээгдлээ":"Зар шинэчлэгдлээ");
      location.href="listing.html?id="+editId;
    }else if(!user){
      const {data:res,error}=await SB.rpc("create_guest_ad",{p_title:data.title,p_description:data.desc,p_category:data.cat,
        p_subcategory:data.sub||"",p_sub2:data.sub2||"",p_area:data.area,p_phone:data.phone,p_seller:data.seller||"",
        p_attrs:data.attrs,p_price:data.price,p_images:data.images});
      if(error)throw error;
      dropDraft(); clearTimeout(draftT); draftT=null;
      formDirty=false;
      LS.set(PHONE_KEY,data.phone);
      const pend=res&&res.status==="pending";
      $("fH").textContent=pend?"Зар хяналтад илгээгдлээ":"Зар нийтлэгдлээ";
      $("formWrap").innerHTML=`<div class="empty"><b>${pend?"Таны зар хяналтад илгээгдлээ. Админ баталгаажуулсны дараа нийтлэгдэнэ.":"Таны зар амжилттай нийтлэгдлээ."}</b><br><span class="muted">Зочны зарыг засах, устгахыг зөвхөн админ хийнэ. Дараагийн заруудаа өөрөө засаж, устгаж, онцлохын тулд бүртгүүлээрэй.</span><br><br><a class="btn btn-gold" href="register.html">Бүртгүүлээд засаж, устгаж болно</a> <a class="btn btn-line" href="index.html">Нүүр хуудас</a></div>`;
      window.scrollTo({top:0,behavior:"smooth"});
    }else{
      const {data:row,error}=await SB.from("ads").insert({...payload,tag:"Шинэ"}).select().single();
      if(error)throw error;
      const na=rowToAd(row); ads.unshift(na);
      dropDraft(); clearTimeout(draftT); draftT=null;
      LS.set(PHONE_KEY,data.phone);
      const pend=adStatus(na)==="pending";
      await notify(pend?("Шинэ зар хяналтад илгээгдлээ: «"+data.title+"»"):("Шинэ зар нийтлэгдлээ: «"+data.title+"»"));
      formDirty=false;
      if(shopFlow&&myShop){
        flash(pend?("Бараа «"+myShop.name+"» дэлгүүрт нэмэгдэж, хяналтад илгээгдлээ"):("Бараа «"+myShop.name+"» дэлгүүрт нэмэгдлээ"));
        location.href="search.html?svc=shop&shop="+encodeURIComponent(myShopKey());
      }else{
        flash(pend?"Таны зар хяналтад илгээгдлээ. Админ баталгаажуулсны дараа нийтлэгдэнэ":"Таны зар амжилттай нийтлэгдлээ");
        location.href="index.html";
      }
    }
  }catch(err){
    lastSubmit=0;
    toast(errText(err,"Хадгалахад алдаа гарлаа. Зар хадгалагдсангүй — дахин оролдоно уу"));
    setPublishState();
  }
});
window.addEventListener("pagehide",()=>{
  if(editId===null&&formDirty)saveDraft(true);
});
boot(document.body.dataset.form==="edit"?"edit":"post").then(()=>{
  const isEdit=document.body.dataset.form==="edit";
  const shopReq=new URLSearchParams(location.search).get("shop")==="1";
  if(!user&&(isEdit||shopReq)){
    const w=$("formWrap"); if(!w)return;
    const why=isEdit?"Зар засахын тулд эхлээд нэвтэрнэ үү.":"Дэлгүүрийн бараа нэмэхийн тулд эхлээд нэвтэрнэ үү.";
    w.innerHTML=`<div class="empty">${why}<br><br><a class="btn btn-gold" href="login.html?next=${encodeURIComponent(currentPage())}">Нэвтрэх</a> <a class="btn btn-line" href="register.html?next=${encodeURIComponent(currentPage())}">Бүртгүүлэх</a></div>`;
    return;
  }
  refillFormOptions();
  if(isEdit)initEditForm();
  else initPostForm();
});
