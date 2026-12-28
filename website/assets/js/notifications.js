/* ================= Мэдэгдэл ================= */
function renderNotifs(){
  updateNotifCount();
  const box=$("notifBox"); if(!box)return;
  if(!user){
    box.innerHTML=`<div class="empty">Мэдэгдлээ харахын тулд эхлээд нэвтэрнэ үү.<br><br><a class="btn btn-gold" href="login.html?next=notifications.html">Нэвтрэх</a> <a class="btn btn-line" href="register.html?next=notifications.html">Бүртгүүлэх</a></div>`;
    return;
  }
  const L=notifList();
  box.innerHTML=L.length?`<div class="notifs">${L.map(n=>`<div class="notif"><span>${esc(n.t)}</span><time>${fmtTime(n.ts)}</time></div>`).join("")}</div>
    <div class="row" style="margin-top:14px"><button class="btn btn-line" type="button" onclick="clearNotifs()">Бүгдийг устгах</button></div>`
    :`<div class="empty">Мэдэгдэл одоогоор алга. Зар нийтлэх, шинэчлэх, нуух үед энд бүртгэгдэнэ.<br><br><a class="btn btn-gold" href="search.html">Зар үзэх</a></div>`;
}
async function clearNotifs(){
  if(!confirm("Бүх мэдэгдлийг устгах уу?"))return;
  try{
    const {error}=await SB.from("notifications").delete().eq("user_id",me);
    if(error)throw error;
    notifs=[]; updateNotifCount(); renderNotifs();
    toast("Мэдэгдэл устгагдлаа");
  }catch(e){toast(errText(e,"Устгахад алдаа гарлаа — дахин оролдоно уу"))}
}
boot("notifications").then(renderNotifs);
