/* ================= Хэтэвч, төлбөрийн үлдэгдэл + VIP зар ================= */
let selPlan="d7", selAd="", topAmt="", topMethod="qpay", buyLock=false;
window.onDataChange=()=>renderWallet();
window.onWalletChange=()=>renderWallet();
const minePromotable=()=>ads.filter(a=>a.owner===me&&!a.hidden&&!adExpired(a)).sort(NEW_CMP);
const walletNext=()=>"wallet.html"+(selAd?"?ad="+encodeURIComponent(selAd):"");
const SAFE_NOTE=`<p class="walletnote safenote">${ic("alert")}<span>Төлбөр хийхээсээ өмнө <a href="safety.html">аюулгүй байдлын заавар</a>-ыг уншина уу. Манай ажилтан картын мэдээлэл, нууц код хэзээ ч асуухгүй.</span></p>`;
function renderWalletMain(){
  const box=$("walletMain"); if(!box)return;
  if(!user){
    box.innerHTML=`<div class="box vipgate"><span class="vgic" aria-hidden="true">👛</span><b>Хэтэвчээ харахын тулд эхлээд нэвтэрнэ үү</b><p class="muted">Нэвтэрсний дараа хэтэвчний үлдэгдэл, хүлээгдэж буй төлбөр, гүйлгээний түүхээ харах болон хэтэвчээ цэнэглэх боломжтой.</p><div class="row" style="justify-content:center;margin-top:4px"><a class="btn btn-gold" href="login.html?next=${encodeURIComponent(walletNext())}">Нэвтрэх</a><a class="btn btn-line" href="register.html?next=${encodeURIComponent(walletNext())}">Бүртгүүлэх</a></div>${SAFE_NOTE}</div>`;
    return;
  }
  const w=loadWallet();
  const pend=w.txs.filter(t=>t.type==="topup"&&t.status==="pending").sort((x,y)=>y.ts-x.ts);
  const pendSum=pend.reduce((s,t)=>s+t.amount,0);
  const spent=w.txs.filter(t=>t.type==="vip"&&t.status==="paid").reduce((s,t)=>s+t.amount,0);
  box.innerHTML=`<div class="walletsum">
      <div><small>Боломжит үлдэгдэл</small><b>${money0(w.balance)}</b></div>
      <div><small>Хүлээгдэж буй цэнэглэлт</small><b>${money0(pendSum)}</b></div>
      <div><small>Нийт зарцуулсан (VIP)</small><b>${money0(spent)}</b></div>
    </div>
    <div class="vipbuy" style="margin-top:12px">
      <div class="box walletbox" id="walletTop">
        <div class="pvlabel">Хэтэвч цэнэглэх</div>
        <form id="topForm" novalidate>
          <div class="f"><label for="tAmt">Цэнэглэх дүн (₮)</label><input id="tAmt" type="number" inputmode="numeric" min="${TOPUP_MIN}" max="${TOPUP_MAX}" step="1000" placeholder="${TOPUP_MIN}–${TOPUP_MAX}" value="${esc(topAmt)}" autocomplete="off"></div>
          <div class="amtchips">${[5000,10000,20000,50000].map(v=>`<button type="button" class="amt${String(topAmt)===String(v)?" on":""}" data-v="${v}" onclick="setAmt(${v})">${v.toLocaleString("mn-MN")} ₮</button>`).join("")}</div>
          <div class="f"><label for="tMethod">Төлбөрийн арга</label><select id="tMethod"><option value="qpay"${topMethod==="qpay"?" selected":""}>${TOPUP_METHODS.qpay}</option><option value="bank"${topMethod==="bank"?" selected":""}>${TOPUP_METHODS.bank}</option></select></div>
          <button class="btn btn-gold btn-block" type="submit">Хэтэвч цэнэглэх</button>
        </form>
        <p class="walletnote">Одоогоор демо төлбөрийн горим: төлбөрийг банк эсвэл QPay-аар биш, «Хүлээгдэж буй төлбөр» хэсгийн «Төлбөр баталгаажуулах» товчоор баталгаажуулна. Хэтэвч, гүйлгээ таны бүртгэлд серверт хадгалагдана. Бодит төлбөрийн систем дараа холбогдоно.</p>
        ${SAFE_NOTE}
      </div>
      <div class="vipside">
        <div class="box walletbox" id="vipPending">
          <div class="pvlabel">Хүлээгдэж буй төлбөр</div>
          ${pend.length?`<div class="paylist">${pend.map(t=>payRow(t)).join("")}</div>`:`<p class="muted" style="margin:2px 0 0">Хүлээгдэж буй төлбөр алга.</p>`}
        </div>
      </div>
    </div>`;
  bindTopForm();
}
function bindTopForm(){
  const tf=$("topForm");
  if(tf)tf.addEventListener("submit",submitTopup);
  const am=$("tAmt");
  if(am)am.addEventListener("input",()=>{
    topAmt=am.value; am.classList.remove("bad");
    const v=Number(am.value);
    document.querySelectorAll(".amtchips .amt").forEach(b=>b.classList.toggle("on",+b.dataset.v===v));
  });
  const ms=$("tMethod");
  if(ms)ms.addEventListener("change",()=>{topMethod=ms.value});
}
function renderVipBuy(){
  const box=$("vipBuy"); if(!box)return;
  if(!user){
    box.innerHTML=`<div class="box vipgate"><span class="vgic" aria-hidden="true">⭐</span><b>VIP зар авахын тулд эхлээд нэвтэрнэ үү</b><p class="muted">Нэвтэрсний дараа өөрийн заруудаас сонгож, хэтэвчний үлдэгдлээр VIP болгох боломжтой. Үнэ, багц доорх хүснэгтээс харна уу.</p><div class="row" style="justify-content:center;margin-top:4px"><a class="btn btn-gold" href="login.html?next=${encodeURIComponent(walletNext())}">Нэвтрэх</a><a class="btn btn-line" href="register.html?next=${encodeURIComponent(walletNext())}">Бүртгүүлэх</a></div></div>
    <div class="plans" style="margin-top:12px" aria-label="VIP багцын үнэ">
      ${VIP_PLANS.map(x=>`<div class="plan"><b>${x.label}</b><span class="plan-price">${money(x.price)}</span><small>Өдөрт ${Math.round(x.price/x.days).toLocaleString("mn-MN")} ₮${x.tag?" · "+x.tag:""}</small></div>`).join("")}
    </div>`;
    return;
  }
  const mine=minePromotable();
  if(!mine.some(a=>String(a.id)===String(selAd)))selAd=mine.length?String(mine[0].id):"";
  const p=vipPlan(selPlan)||VIP_PLANS[0]; selPlan=p.id;
  const a=mine.find(x=>String(x.id)===String(selAd))||null;
  const w=loadWallet();
  const now=Date.now(), pv=a?paidVipActive(a):false;
  const base=a?(pv&&a.vipUntil?Math.max(now,a.vipUntil):now):now, until=base+p.days*VIP_DAY;
  const short=a?Math.max(0,p.price-w.balance):0;
  box.innerHTML=`<div class="box vipmain">
      <div class="vipnote" style="margin-bottom:14px">⭐ <span><b>VIP зар</b> нь нүүр хуудасны «Онцлох зарууд» болон жагсаалт, хайлтын эхэнд байнга харагдана. Төлбөрийг хэтэвчний үлдэгдлээс хасна.</span></div>
      <div class="pvlabel">1 · Багц сонгох</div>
      <div class="plans" role="radiogroup" aria-label="VIP багц">
        ${VIP_PLANS.map(x=>`<button type="button" class="plan${selPlan===x.id?" on":""}" role="radio" aria-checked="${selPlan===x.id}" onclick="pickPlan('${x.id}')"><em${x.tag?"":" class=\"off\""}>${x.tag||"·"}</em><b>${x.label}</b><span class="plan-price">${money(x.price)}</span><small>Өдөрт ${Math.round(x.price/x.days).toLocaleString("mn-MN")} ₮</small></button>`).join("")}
      </div>
      <div class="pvlabel">2 · Зарыг сонгох</div>
      ${mine.length?`<div class="adpick" role="radiogroup" aria-label="VIP болгох зар">
        ${mine.map(x=>{const va=paidVipActive(x);return `<button type="button" class="adp${String(x.id)===String(selAd)?" on":""}" role="radio" aria-checked="${String(x.id)===String(selAd)}" onclick="pickAd('${x.id}')">
          <img src="${esc(imgThumb(x.images?.[0]))}" alt="" onerror="${IMGERR}" loading="lazy">
          <span class="adpi"><b>${esc(x.title)}</b><small>${money(x.price)} · ${esc(x.area)} · ${esc(x.sub2||x.sub||x.cat)}</small>${va?`<span class="adpb"><span class="badge">⭐ VIP</span><span class="vleft">${x.vipUntil?vipLeftTxt(x.vipUntil):"Байнгын"}</span></span>`:(x.feat?`<span class="adpb"><span class="badge">⭐ Онцлох</span></span>`:(x.vip?`<span class="adpb"><span class="badge off">VIP дууссан</span></span>`:""))}</span>
        </button>`}).join("")}
      </div>`:`<div class="empty">Танд нийтлэгдсэн зар алга. Эхлээд үнэгүй зар оруулаад, дараа нь эндээс VIP болгоно уу.<br><br><a class="btn btn-gold" href="post-ad.html">＋ Зар нэмэх</a></div>`}
      ${a?`<div class="vipsum">
        <div class="srow"><span>Сонгосон зар</span><b>${esc(a.title)}</b></div>
        <div class="srow"><span>Багц</span><b>${p.label}${p.tag?" · "+p.tag:""}</b></div>
        <div class="srow"><span>Хэтэвчний үлдэгдэл</span><b>${money0(w.balance)}</b></div>
        <div class="srow"><span>Одоогийн байдал</span><b>${pv?(a.vipUntil?vipLeftTxt(a.vipUntil):"Байнгын VIP"):(a.feat?"⭐ Онцлох (админ)":"Энгийн зар")}</b></div>
        <div class="srow"><span>${pv?"Сунгасны дараа дуусах":"VIP дуусах"}</span><b>${fmtTime(until)}</b></div>
        <div class="srow tot"><span>Төлөх дүн</span><b>${money(p.price)}</b></div>
        ${short?`<div class="warn">${ic("alert")}<span>Хэтэвчинд ${money(short)} дутуу байна. <a href="#walletSec" onclick="goTopup(event)">Хэтэвч цэнэглэх →</a></span></div>`:""}
        <button class="btn btn-gold btn-block vipbuybtn" type="button" onclick="buyVip()">⭐ ${pv?"VIP сунгах":"VIP болгох"} — ${money(p.price)}</button>
      </div>`:""}
    </div>`;
}
function goTopup(e){
  if(e)e.preventDefault();
  const s=$("walletSec"), wb=$("walletTop");
  if(s)s.scrollIntoView({behavior:"smooth",block:"start"});
  if(wb)setTimeout(()=>{wb.classList.remove("flash");void wb.offsetWidth;wb.classList.add("flash")},400);
}
function renderActive(){
  const V=ads.filter(a=>!a.hidden&&!adExpired(a)&&isVipActive(a)).sort(NEW_CMP);
  $("vipActiveCount").textContent=V.length+" зар";
  $("vipActive").innerHTML=V.length?V.map(vipCard).join(""):`<div class="vipempty"><b>Одоогоор VIP зар алга.</b><span>Нэгдүгээр VIP зар болоорой.</span><a class="btn btn-gold" href="wallet.html#vipBuySec">⭐ VIP зар болгох</a></div>`;
}
function renderHist(){
  const w=loadWallet(), L=user?[...w.txs].sort((a,b)=>b.ts-a.ts):[];
  $("vipHistCount").textContent=user?L.length+" гүйлгээ":"";
  $("vipHist").innerHTML=!user?`<div class="empty">Гүйлгээний түүхийг харахын тулд <a href="login.html?next=${encodeURIComponent(walletNext())}" style="color:var(--ember-text)">нэвтэрнэ үү</a>.</div>`
    :L.length?`<div class="paylist">${L.map(t=>payRow(t)).join("")}</div>`:`<div class="empty">Гүйлгээний түүх хоосон байна. Хэтэвчээ цэнэглэх эсвэл VIP багц авахад гүйлгээ энд харагдана.</div>`;
}
/* Хэтэвч түр хаалттай үе (config.js WALLET_ENABLED=false): бүх хэсгийг «Удахгүй» мэдээллээр сольж, форм/товчлуудыг харуулахгүй */
let walletClosedDone=false;
function renderWalletClosed(){
  if(walletClosedDone)return;
  const main=document.querySelector(".main"); if(!main)return;
  walletClosedDone=true;
  document.title="Хэтэвч удахгүй нээгдэнэ — БАГАНУУРЫН ЗАР";
  const meta=document.querySelector('meta[name="description"]');
  if(meta)meta.setAttribute("content","Хэтэвч, VIP төлбөрийн хэсэг удахгүй нээгдэнэ. БАГАНУУРЫН ЗАР.");
  main.innerHTML=`<section class="pagehead">
  <div class="crumb"><a href="index.html">Нүүр</a> / Хэтэвч</div>
  <div class="head"><div><span class="eyebrow">Хэтэвч</span><h2>Хэтэвч удахгүй нээгдэнэ</h2></div></div>
</section>
<section style="padding-top:8px">
  <div class="box vipgate">
    <span class="vgic" aria-hidden="true">👛</span>
    <b>Хэтэвч, VIP төлбөрийн хэсэг удахгүй нээгдэнэ</b>
    <p class="muted">QPay бодит төлбөрийн системийг холбож байна. Бэлэн болмогц эндээс хэтэвчээ цэнэглэж, зараа VIP болгох боломжтой болно. Одоогоор зар оруулах, зарах, мессеж бичих зэрэг бүх үндсэн үйлчилгээ үнэгүй ажиллаж байна.</p>
    <div class="row" style="justify-content:center;margin-top:4px"><a class="btn btn-gold" href="index.html">Нүүр хуудас</a><a class="btn btn-line" href="post-ad.html">＋ Зар нэмэх</a></div>
  </div>
</section>`;
}
function renderWallet(){
  if(!walletOpen()){renderWalletClosed();return}
  renderWalletMain();renderHist();renderVipBuy();renderActive();
}
function pickPlan(id){if(!vipPlan(id))return;selPlan=id;renderVipBuy()}
function pickAd(id){selAd=String(id);renderVipBuy()}
function setAmt(v){
  topAmt=String(v);
  const am=$("tAmt"); if(am){am.value=v;am.classList.remove("bad")}
  document.querySelectorAll(".amtchips .amt").forEach(b=>b.classList.toggle("on",+b.dataset.v===v));
}
let topupLock=false;
async function submitTopup(e){
  e.preventDefault();
  if(topupLock)return;
  if(!user){toast("Эхлээд нэвтэрнэ үү");return}
  const am=$("tAmt"), raw=(am.value||"").trim(), amt=Number(raw);
  if(!raw||!isFinite(amt)||amt!==Math.round(amt)||amt<TOPUP_MIN||amt>TOPUP_MAX){
    am.classList.add("bad"); am.focus();
    toast("Дүн "+TOPUP_MIN.toLocaleString("mn-MN")+"–"+TOPUP_MAX.toLocaleString("mn-MN")+" ₮ хооронд бүхэл тоо байх ёстой");
    return;
  }
  const method=$("tMethod").value in TOPUP_METHODS?$("tMethod").value:"qpay";
  topupLock=true;
  try{
    const ok=await runWalletRpc("create_topup",{p_amount:amt,p_method:method},"Төлбөр бүртгэгдлээ. «Төлбөр баталгаажуулах» товчоор демо төлбөрийг баталгаажуулна уу");
    if(ok){
      topAmt="";
      renderWallet();
      const pd=$("vipPending");
      if(pd&&pd.scrollIntoView)pd.scrollIntoView({behavior:"smooth",block:"nearest"});
    }
  }catch(err){toast(errText(err))}
  finally{topupLock=false}
}
async function buyVip(){
  if(buyLock)return;
  if(!user){toast("Эхлээд нэвтэрнэ үү");return}
  const p=vipPlan(selPlan), a=ads.find(x=>String(x.id)===String(selAd));
  if(!p||!a||a.owner!==me||a.hidden||adExpired(a)){toast("Багц болон зарах зараа сонгоно уу");return}
  const w=loadWallet();
  if(w.balance<p.price){
    toast("Хэтэвчинд "+money(p.price-w.balance)+" дутуу байна. Хэтэвчээ цэнэглэнэ үү");
    goTopup();
    return;
  }
  const wasActive=paidVipActive(a);
  buyLock=true;
  try{
    const {data,error}=await SB.rpc("buy_vip",{p_ad:a.id,p_plan:p.id});
    if(error){
      if(/дутуу байна/i.test(error.message||"")){
        await refreshWallet();
        toast("Хэтэвчинд "+money(Math.max(0,p.price-loadWallet().balance))+" дутуу байна. Хэтэвчээ цэнэглэнэ үү");
        goTopup();
      }else toast(errText(error,"Хадгалахад алдаа гарлаа — дахин оролдоно уу"));
      renderWallet();
      return;
    }
    if(data&&data.ad)applyRow(a,data.ad);
    await refreshWallet();
    toast("⭐ «"+a.title+"» зар "+p.label+" VIP боллоо"+(wasActive?" (хугацаа сунгав)":""));
    renderWallet();
  }catch(err){toast(errText(err,"Хадгалахад алдаа гарлаа — дахин оролдоно уу"));renderWallet()}
  finally{buyLock=false}
}
boot("wallet").then(()=>{
  const qa=+new URLSearchParams(location.search).get("ad");
  if(qa)selAd=String(qa);
  renderWallet();
  if(qa)setTimeout(()=>{const s=$("vipBuySec"); if(s&&s.scrollIntoView)s.scrollIntoView({block:"start"})},80);
});
