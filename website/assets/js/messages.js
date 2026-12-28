/* ================= Мессеж / Чат ================= */
let convs=[], curCid=null, curInfo=null, curMsgs=[], msgSending=false;
let pollTimer=null;

function msgTime(ts){
  if(!ts)return "";
  const d=new Date(ts), now=new Date(), p=n=>String(n).padStart(2,"0");
  const hm=p(d.getHours())+":"+p(d.getMinutes());
  if(d.toDateString()===now.toDateString())return hm;
  return fmtDate(ts)+" "+hm;
}
const shortTxt=(s,n)=>{s=String(s||"");return s.length>n?s.slice(0,n-1)+"…":s};

function renderApp(){
  const box=$("msgApp"); if(!box)return;
  if(!user){
    box.innerHTML=`<div class="formwrap" style="max-width:760px"><div class="box">
      <div class="empty" style="border:0;background:none;padding:26px 12px">
        Мессеж бичих, хүлээн авахын тулд эхлээд <b>нэвтэрнэ үү</b>.<br>
        Зар дээрх <b>«Мессеж бичих»</b> товчоор зар эзэнтэй шууд харилцана.
      </div>
      <div class="row" style="flex-wrap:wrap;gap:8px;justify-content:center">
        <a class="btn btn-gold" href="login.html?next=messages.html">Нэвтрэх</a>
        <a class="btn btn-line" href="register.html?next=messages.html">Бүртгүүлэх</a>
        <a class="btn btn-line" href="search.html">Зар үзэх</a>
      </div>
    </div></div>`;
    return;
  }
  if(!box.querySelector(".msgwrap")){
    box.innerHTML=`<div class="msgwrap" id="msgWrap">
      <aside class="msgside">
        <div class="msgside-h"><span class="eyebrow">Харилцаанууд</span><span class="msgcnt" id="convCount"></span></div>
        <div class="convlist" id="convList"><div class="empty">Ачаалж байна…</div></div>
      </aside>
      <section class="chatpane" id="chatPane"></section>
    </div>`;
  }
  renderConvList();
  renderChat();
}

function renderConvList(){
  const el=$("convList"); if(!el)return;
  const c=$("convCount"); if(c)c.textContent=convs.length?convs.length+" харилцаа":"";
  if(!convs.length){
    el.innerHTML=`<div class="empty">Одоогоор мессеж алга.<br>Зар үзээд <b>«Мессеж бичих»</b> товчоор харилцааг эхлүүлээрэй.<br><br><a class="btn btn-gold" href="search.html">Зар үзэх</a></div>`;
    return;
  }
  el.innerHTML=convs.map(cv=>{
    const on=cv.id===curCid, un=Number(cv.unread)||0;
    const img=cv.ad_image
      ?`<img src="${esc(imgThumb(cv.ad_image))}" alt="" onerror="${IMGERR}" loading="lazy">`
      :`<span class="convph">${esc((cv.other_name||"?").charAt(0).toUpperCase())}</span>`;
    const preview=(cv.last_mine?"Та: ":"")+(cv.last_text||"Мессеж хараахан алга");
    return `<button type="button" class="conv${on?" on":""}" onclick="openConv(${cv.id})" aria-pressed="${on}">
      <span class="convimg">${img}${un?`<span class="convun">${un>9?"9+":un}</span>`:""}</span>
      <span class="convt">
        <span class="convtop"><b>${esc(cv.other_name||"Хэрэглэгч")}</b><time>${esc(msgTime(cv.last_at||cv.updated_at))}</time></span>
        <small class="convad">${esc(shortTxt(cv.ad_title,38))}</small>
        <small class="convlast${un?" un":""}">${esc(shortTxt(preview,54))}</small>
      </span>
    </button>`;
  }).join("");
}

function renderChat(){
  const el=$("chatPane"); if(!el)return;
  const w=$("msgWrap");
  if(w)w.classList.toggle("chat-open",!!curCid);
  if(!curCid){
    el.innerHTML=`<div class="chatempty"><div class="chatempty-ic">${ic("msg")}</div><b>Харилцаа сонгоно уу</b><p>Зүүн жагсаалтаас харилцаагаа сонгоод мессеж бичнэ үү.</p></div>`;
    return;
  }
  if(!curInfo){
    el.innerHTML=`<div class="chathead"><button type="button" class="chatback" onclick="closeConv()" aria-label="Буцах">←</button><span class="chatwith">Ачаалж байна…</span></div><div class="chatempty"><b>Ачаалж байна…</b></div>`;
    return;
  }
  const info=curInfo;
  const img=info.ad_image
    ?`<img src="${esc(imgThumb(info.ad_image))}" alt="" onerror="${IMGERR}">`
    :`<span class="convph sm">${esc((info.other_name||"?").charAt(0).toUpperCase())}</span>`;
  el.innerHTML=`<div class="chathead">
      <button type="button" class="chatback" onclick="closeConv()" aria-label="Харилцаанууд руу буцах">←</button>
      <a class="chatad" href="listing.html?id=${Number(info.ad_id)||0}">${img}
        <span class="chatadt"><b>${esc(info.ad_title)}</b><small>${money(info.ad_price)}${info.ad_status&&info.ad_status!=="active"?" · "+(AD_ST[info.ad_status]?AD_ST[info.ad_status][0]:"Идэвхгүй"):""}</small></span></a>
      <span class="chatwith">${ic("user")} ${esc(info.other_name)}</span>
    </div>
    <div class="msgs" id="msgs" aria-live="polite"></div>
    <form class="msgin" id="msgForm" onsubmit="sendMsg(event)">
      <textarea id="msgBody" rows="1" maxlength="2000" placeholder="Мессеж бичих…" aria-label="Мессеж" autocomplete="off"></textarea>
      <button class="btn btn-gold" type="submit" id="msgSend">Илгээх</button>
    </form>`;
  renderMsgs(true);
  const ta=$("msgBody");
  if(ta){
    ta.addEventListener("input",()=>{ta.style.height="auto";ta.style.height=Math.min(ta.scrollHeight,120)+"px"});
    ta.addEventListener("keydown",e=>{
      if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){
        e.preventDefault();
        const f=$("msgForm");
        if(f&&f.requestSubmit)f.requestSubmit();
        else if(f)f.dispatchEvent(new Event("submit",{cancelable:true}));
      }
    });
  }
}

function renderMsgs(scroll){
  const box=$("msgs"); if(!box)return;
  if(!curMsgs.length){
    box.innerHTML=`<div class="msgs-empty">Мессеж хараахан алга. Эхний мессежээ бичээрэй.</div>`;
    return;
  }
  const prevTop=box.scrollTop;
  let lastDay="";
  box.innerHTML=curMsgs.map(m=>{
    const ts=Date.parse(m.created_at);
    const day=fmtDate(ts);
    const sep=day!==lastDay?`<div class="mday"><span>${esc(day)}</span></div>`:"";
    lastDay=day;
    return `${sep}<div class="m${m.mine?" me":""}"><div class="mb">${esc(m.body)}</div><time>${esc(msgTime(ts))}${m.mine?" · "+(m.read_at?"Уншсан":"Хүргэгдсэн"):""}</time></div>`;
  }).join("");
  box.scrollTop=scroll?box.scrollHeight:prevTop;
}

async function loadConvs(silent){
  if(!user||!SB)return;
  try{
    const {data,error}=await SB.rpc("my_conversations",{});
    if(error)throw error;
    convs=Array.isArray(data)?data:[];
    msgUnread=convs.reduce((n,c)=>n+(Number(c.unread)||0),0);
    updateMsgCount();
    renderConvList();
  }catch(e){
    if(!silent)console.error("loadConvs:",e);
    const el=$("convList");
    if(el&&!convs.length)el.innerHTML=`<div class="empty">Харилцаануудыг ачаалахад алдаа гарлаа. Хуудсыг дахин ачаална уу.</div>`;
  }
}

async function loadChat(){
  const id=curCid; if(!id||!user||!SB)return;
  try{
    const {data,error}=await SB.rpc("conversation_messages",{p_conv:id});
    if(error)throw error;
    if(curCid!==id)return;
    const msgs=Array.isArray(data&&data.messages)?data.messages:[];
    const first=!curInfo;
    const changed=JSON.stringify(msgs)!==JSON.stringify(curMsgs);
    const grew=msgs.length>(curMsgs.length||0);
    curMsgs=msgs;
    if(first){
      curInfo={id:data.id,ad_id:data.ad_id,ad_title:data.ad_title||"Зар",ad_price:data.ad_price||0,ad_image:data.ad_image||"",ad_status:data.ad_status||"",other_id:data.other_id,other_name:data.other_name||"Хэрэглэгч"};
      renderChat();
    }else if(changed){
      renderMsgs(grew);
    }
    if(msgs.some(m=>!m.mine&&!m.read_at))await markRead(id);
  }catch(e){
    if(curCid!==id)return;
    if(!curInfo){
      const el=$("chatPane");
      if(el)el.innerHTML=`<div class="chathead"><button type="button" class="chatback" onclick="closeConv()" aria-label="Буцах">←</button><span class="chatwith">Мессеж</span></div><div class="chatempty"><b>Харилцааг нээж чадсангүй</b><p>${esc(errText(e,"Дахин оролдоно уу"))}</p><br><button class="btn btn-line" type="button" onclick="closeConv()">← Харилцаанууд руу</button></div>`;
    }
  }
}

async function markRead(id){
  try{
    const {error}=await SB.rpc("mark_conversation_read",{p_conv:id});
    if(error)return;
    if(curCid===id){
      curMsgs.forEach(m=>{if(!m.mine&&!m.read_at)m.read_at=new Date().toISOString()});
    }
    loadConvs(true);
  }catch(e){}
}

async function openConv(id){
  id=Number(id); if(!id)return;
  if(curCid===id&&curInfo){renderChat();return}
  curCid=id; curInfo=null; curMsgs=[];
  try{history.replaceState(null,"","messages.html?c="+id)}catch(e){}
  renderConvList(); renderChat();
  await loadChat();
}

function closeConv(){
  curCid=null; curInfo=null; curMsgs=[];
  try{history.replaceState(null,"","messages.html")}catch(e){}
  renderConvList(); renderChat();
  loadConvs(true);
}

async function sendMsg(ev){
  if(ev&&ev.preventDefault)ev.preventDefault();
  if(msgSending||!curCid||!user)return;
  const ta=$("msgBody"); if(!ta)return;
  const body=ta.value.trim();
  if(!body){toast("Мессеж бичнэ үү");ta.focus();return}
  if(body.length>2000){toast("Мессеж хэт урт (2000 тэмдэгт хүртэл)");return}
  msgSending=true;
  const btn=$("msgSend"); if(btn)btn.disabled=true;
  try{
    const {data,error}=await SB.rpc("send_message",{p_conv:curCid,p_body:body});
    if(error)throw error;
    ta.value=""; ta.style.height="auto";
    if(data){curMsgs.push(data);renderMsgs(true)}
    loadConvs(true);
  }catch(e){toast(errText(e,"Мессеж илгээхэд алдаа гарлаа — дахин оролдоно уу"))}
  finally{msgSending=false; if(btn)btn.disabled=false; ta.focus()}
}

function startPoll(){
  stopPoll();
  pollTimer=setInterval(()=>{
    if(document.hidden||!user)return;
    if(curCid)loadChat();
    loadConvs(true);
  },5000);
  document.addEventListener("visibilitychange",()=>{
    if(!document.hidden&&user){if(curCid)loadChat();loadConvs(true)}
  });
}
function stopPoll(){if(pollTimer){clearInterval(pollTimer);pollTimer=null}}

boot("messages").then(async()=>{
  renderApp();
  if(!user)return;
  await loadConvs();
  const cid=Number(new URLSearchParams(location.search).get("c"))||0;
  if(cid)openConv(cid);
  startPoll();
});
