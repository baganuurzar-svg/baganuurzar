/* =====================================================================
   БАГАНУУРЫН ЗАР — Админ самбар (Marketplace Admin Dashboard)
   Supabase PostgreSQL RPC/RLS дээр суурилсан бүрэн удирдлагын самбар.
   ===================================================================== */
const ADX={
  view:"dash", ready:false, busy:false,
  stats:null, settings:{moderation:"on",demo_payments:"off"},
  users:[], txs:[], wallets:[], reports:[], logs:[], cats:[], areas:[], plans:[], shops:[],
  modal:null, dashMetric:"ads", modTab:"pending", shopTab:"pending",
  adsQ:"", adsStatus:"all", adsCat:"", adsSort:"new", adsPage:1, adsPer:12, adsOwner:null,
  usersQ:"", usersFilter:"all",
  logQ:"", logAct:"", logPage:1,
  txFilter:"all", txPage:1,
  promoImg:"", editImgs:[], cd:null
};
window.ADX=ADX;

const ADX_VIEWS={
  dash:{t:"Тойм",s:"Ерөнхий статистик, график ба орлого"},
  mod:{t:"Зар хяналт",s:"Шинэ зарыг батлах, засвар шаардах, татгалзах"},
  ads:{t:"Зарууд",s:"Бүх зарын удирдлага, хайлт шүүлт"},
  users:{t:"Хэрэглэгчид",s:"Бүртгэл, эрх, блоклолт"},
  shops:{t:"Дэлгүүр",s:"Дэлгүүр нээх хүсэлтийг батлах, татгалзах"},
  reports:{t:"Гомдол",s:"Хэрэглэгчдийн мэдээлсэн зарууд"},
  cats:{t:"Ангилал",s:"Ангилал, дэд ангиллын бүтэц"},
  areas:{t:"Байршил",s:"Хороо, байршлын жагсаалт"},
  promo:{t:"Сурталчилгаа",s:"Нүүр хуудасны эргэлддэг баннер"},
  pay:{t:"VIP ба төлбөр",s:"VIP багц, орлого, хэтэвчний гүйлгээ"},
  logs:{t:"Үйлдлийн түүх",s:"Админуудын хийсэн үйлдлийн бүртгэл"},
  set:{t:"Тохиргоо",s:"Системийн тохиргоо ба аюулгүй байдал"}
};
const ADX_NAV=[
  {sec:"Удирдлага"},
  {v:"dash",t:"Тойм",i:"dash"},
  {v:"mod",t:"Зар хяналт",i:"shield",badge:"ncMod"},
  {v:"ads",t:"Зарууд",i:"list"},
  {v:"users",t:"Хэрэглэгчид",i:"users"},
  {v:"shops",t:"Дэлгүүр",i:"store",badge:"ncShops"},
  {v:"reports",t:"Гомдол",i:"flag",badge:"ncReports"},
  {sec:"Контент ба санхүү"},
  {v:"cats",t:"Ангилал",i:"tag"},
  {v:"areas",t:"Байршил",i:"pin"},
  {v:"promo",t:"Сурталчилгаа",i:"spark"},
  {v:"pay",t:"VIP ба төлбөр",i:"card",badge:"ncPay"},
  {sec:"Систем"},
  {v:"logs",t:"Үйлдлийн түүх",i:"history"},
  {v:"set",t:"Тохиргоо",i:"gear"}
];
const ADX_ACTS={
  ad_approve:["Зар батлагдсан","ok"], ad_reject:["Зар татгалзсан","bad"], ad_revision:["Засвар шаардсан","warn"],
  ad_hide:["Зар нуусан","off"], ad_show:["Зар нийтлэгдсэн","ok"], ad_update:["Зар зассан","info"], ad_delete:["Зар устгасан","bad"], ad_add:["Админ зар нэмсэн","info"],
  ad_vip:["VIP олгосон","warn"], ad_banner_add:["Баннерт нэмсэн","warn"], ad_banner_remove:["Баннераас хасан","off"], ad_promo_clear:["Промо цуцалсан","off"],
  user_block:["Хэрэглэгч блоклосон","bad"], user_unblock:["Блокоос гаргасан","ok"], user_role:["Эрх өөрчилсөн","warn"],
  shop_approve:["Дэлгүүр батлагдсан","ok"], shop_reject:["Дэлгүүр татгалзсан","bad"],
  area_add:["Байршил нэмсэн","info"], area_rename:["Байршил нэр сольсон","info"], area_enable:["Байршил идэвхжүүлсэн","ok"], area_disable:["Байршил идэвхгүй болгосон","off"], area_delete:["Байршил устгасан","bad"], area_move:["Байршил зөөсөн","info"],
  cat_add:["Ангилал нэмсэн","info"], cat_update:["Ангилал зассан","info"], cat_delete:["Ангилал устгасан","bad"], cat_move:["Ангилал зөөсөн","info"],
  vip_plan:["VIP багц хадгалсан","warn"], topup_confirm:["Цэнэглэлт баталгаажсан","ok"], topup_cancel:["Цэнэглэлт цуцлагдсан","off"],
  reports_clear:["Гомдол цэвэрлэсэн","info"], setting_update:["Тохиргоо өөрчилсөн","info"]
};

/* ---------- Icons ---------- */
const AXI={
 dash:'<rect x="3" y="3" width="7.5" height="9" rx="2"/><rect x="13.5" y="3" width="7.5" height="5.5" rx="2"/><rect x="13.5" y="11.5" width="7.5" height="9.5" rx="2"/><rect x="3" y="15" width="7.5" height="6" rx="2"/>',
 shield:'<path d="M12 3l7.5 3v5.5c0 4.6-3 8-7.5 9.5-4.5-1.5-7.5-4.9-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 9.7"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.2" fill="currentColor" stroke="none"/>',
 users:'<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.4 3.4 0 0 1 0 5.7"/><path d="M17.5 14.4a6.5 6.5 0 0 1 4 5.6"/>',
 flag:'<path d="M5 21V4"/><path d="M5 4.5c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>',
 tag:'<path d="M3 11V4h7l10.5 10.5a2 2 0 0 1 0 2.8l-3.2 3.2a2 2 0 0 1-2.8 0z"/><circle cx="7.5" cy="8" r="1.4"/>',
 pin:'<path d="M12 21s-6.2-5.4-6.2-10.2a6.2 6.2 0 1 1 12.4 0C18.2 15.6 12 21 12 21z"/><circle cx="12" cy="10.6" r="2.2"/>',
 spark:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
 crown:'<path d="M3.5 17.5L5 7l4.4 4L12 5l2.6 6L19 7l1.5 10.5z"/><path d="M5 20.5h14"/>',
 card:'<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 9.5h19"/><path d="M6 15h4"/>',
 history:'<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.2"/><path d="M3.5 3.5v4.7h4.7"/><path d="M12 7.5v5l3.2 1.9"/>',
 gear:'<circle cx="12" cy="12" r="3.1"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2.1-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2.1 1.2l-2.3-.9-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-.9a7 7 0 0 0 2.1 1.2L10 21h4l.5-2.6a7 7 0 0 0 2.1-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/>',
 refresh:'<path d="M20 11a8 8 0 0 0-14.6-3.5L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.6 3.5L20 15"/><path d="M20 20v-5h-5"/>',
 ext:'<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5H10"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 edit:'<path d="M4 20h4.5L20 8.5a2.1 2.1 0 0 0-3-3L5.5 17z"/><path d="M13.5 7.5l3 3"/>',
 trash:'<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 12.5h9l1-12.5"/><path d="M10 11v5M14 11v5"/>',
 check:'<path d="M4.5 12.5l5 5L20 6.5"/>',
 xcirc:'<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
 alert:'<path d="M12 3.2l9.4 17H2.6z"/><path d="M12 10v4.4"/><circle cx="12" cy="17.4" r=".9" fill="currentColor" stroke="none"/>',
 eye:'<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
 eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.6A10.6 10.6 0 0 1 12 5.5c6.5 0 10 6.5 10 6.5a17.6 17.6 0 0 1-3.2 4.1"/><path d="M6.3 7.2A17 17 0 0 0 2 12s3.5 6.5 10 6.5a9.8 9.8 0 0 0 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
 up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
 down:'<path d="M12 5v14M6 13l6 6 6-6"/>',
 left:'<path d="M15 5l-7 7 7 7"/>',
 right:'<path d="M9 5l7 7-7 7"/>',
 ban:'<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
 unlock:'<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.7"/>',
 shielduser:'<path d="M12 3l7.5 3v5.5c0 4.6-3 8-7.5 9.5-4.5-1.5-7.5-4.9-7.5-9.5V6z"/><circle cx="12" cy="10.5" r="2.2"/><path d="M8.2 16.4a4.4 4.4 0 0 1 7.6 0"/>',
 coins:'<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/><path d="M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 star:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
 store:'<path d="M4 9.5L5.6 4h12.8L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 12.2V20h13v-7.8"/><path d="M10 20v-4.6h4V20"/>'
};
function axIcon(n,cls){return '<svg class="axic'+(cls?" "+cls:"")+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(AXI[n]||"")+'</svg>';}
const CAT_EMOJI=["📦","🏠","🚗","👕","💻","🛋️","🧸","💊","🐕","💼","🛠️","⚽","🎁","📱","🎮","🚲","🍔","🏗️","🚚","📚","🎵","🌱","✂️","🧹","🔧","🚕","🛒","🏪","🐾","🎓"];

/* ---------- Helpers ---------- */
function adById(id){return ads.find(a=>a.id===Number(id))||null}
function userById(id){return ADX.users.find(u=>u.id===id)||null}
function userName(id){if(!id)return "Хэрэглэгч";if(id===me)return (user&&user.name)||"Та";const u=userById(id);return (u&&u.name)||"Хэрэглэгч"}
function ownerName(id){if(!id)return "Эзэнгүй";if(id===me)return "Та";const u=userById(id);return (u&&u.name)||"Хэрэглэгч"}
function dispEmail(u){
  const em=realEmail(u&&u.email);
  if(em)return em;
  const raw=String((u&&u.email)||"").trim();
  if(raw)return "Нэвтрэх нэр: "+raw.split("@")[0];
  return "Имэйлгүй";
}
function stBadges(a){
  const out=[];
  const st=adStatus(a);
  const meta=AD_ST[st]||["Идэвхтэй","ok"];
  const tone={ok:"ok",wait:"wait",warn:"warn",bad:"bad",off:"off"}[meta[1]]||"off";
  out.push('<span class="axb '+tone+'">'+esc(meta[0])+'</span>');
  if(st==="active"&&adExpired(a))out.push('<span class="axb bad">Хугацаа дууссан</span>');
  if(a.owner===me)out.push('<span class="axb info">Миний</span>');
  if(a.feat)out.push('<span class="axb gold">★ Баннер</span>');
  if(paidVipActive(a))out.push('<span class="axb vip">★ VIP'+(a.vipUntil?" · "+esc(vipLeftTxt(a.vipUntil)):"")+'</span>');
  else if(a.vip)out.push('<span class="axb off">VIP дууссан</span>');
  return out.join("");
}
function timeAgo(ts){
  if(!ts)return "";
  const ms=Date.now()-ts;
  if(ms<0)return fmtTime(ts);
  if(ms<60000)return "саяхан";
  if(ms<3600000)return Math.floor(ms/60000)+" мин өмнө";
  if(ms<86400000)return Math.floor(ms/3600000)+" цаг өмнө";
  if(ms<7*86400000)return Math.floor(ms/86400000)+" өдөр өмнө";
  return fmtTime(ts);
}
function compactMoney(v){
  v=Number(v)||0;
  if(v>=1e9)return (Math.round(v/1e8)/10)+" тэрбум";
  if(v>=1e6)return (Math.round(v/1e5)/10)+" сая";
  if(v>=1e3)return Math.round(v/1e3)+" мян";
  return String(Math.round(v));
}
function niceStep(x){
  if(!(x>0))return 1;
  const pow=Math.pow(10,Math.floor(Math.log10(x)));
  const r=x/pow;
  return (r<=1?1:r<=2?2:r<=5?5:10)*pow;
}
function last14(){
  const out=[];
  for(let i=13;i>=0;i--){
    const d=new Date(Date.now()-i*86400000), p=n=>String(n).padStart(2,"0");
    out.push({d:d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()),n:0});
  }
  return out;
}
function payBadge(st){
  const m={paid:["Амжилттай","ok"],pending:["Хүлээгдэж буй","wait"],cancelled:["Цуцлагдсан","off"]}[st]||[st||"—","off"];
  return '<span class="axb '+m[1]+'">'+esc(m[0])+'</span>';
}
function entityTxt(l){
  const e=l.entity||"";
  const map={ad:"Зар",user:"Хэрэглэгч",area:"Байршил",category:"Ангилал",cat:"Ангилал",vip_plan:"VIP багц",payment:"Төлбөр",setting:"Тохиргоо",report:"Гомдол",shop:"Дэлгүүр"};
  const base=map[e]||e||"Систем";
  return (e==="ad"||e==="shop")&&l.entity_id?(base+" #"+l.entity_id):base;
}
function pager(total,page,pages,per,fn){
  const from=total?((page-1)*per+1):0, to=Math.min(total,page*per);
  return '<div class="adx-pager"><span>Нийт '+total+' · '+from+'–'+to+' харуулж байна</span><div class="adx-pgbtns">'+
    '<button type="button" class="adx-b sm icon" aria-label="Өмнөх хуудас"'+(page<=1?" disabled":"")+' onclick="'+fn+'('+(page-1)+')">'+axIcon("left")+'</button>'+
    '<span class="adx-pgnum">'+page+' / '+pages+'</span>'+
    '<button type="button" class="adx-b sm icon" aria-label="Дараагийн хуудас"'+(page>=pages?" disabled":"")+' onclick="'+fn+'('+(page+1)+')">'+axIcon("right")+'</button>'+
    '</div></div>';
}

/* ---------- Charts (inline SVG) ---------- */
function lineChartSVG(series,opt){
  const S=(series&&series.length)?series:last14();
  const W=640,H=232,padL=58,padR=14,padT=16,padB=30;
  const vals=S.map(x=>Number(x.n)||0);
  const rawMax=Math.max(1,...vals);
  const step=opt.int?Math.max(1,Math.ceil(rawMax/4)):Math.max(1,niceStep(rawMax/4));
  const max=step*4;
  const n=S.length;
  const xAt=i=>padL+(n<=1?0:i*(W-padL-padR)/(n-1));
  const yAt=v=>H-padB-(v/max)*(H-padT-padB);
  const fmt=opt.fmtY||(v=>String(Math.round(v)));
  let out="";
  for(let k=0;k<=4;k++){
    const v=step*k, y=yAt(v);
    out+='<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+y.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="var(--line)" stroke-width="1"'+(k?' stroke-dasharray="3 4"':'')+'/>'+
      '<text x="'+(padL-8)+'" y="'+(y+3.5).toFixed(1)+'" text-anchor="end" font-size="10" fill="var(--muted)">'+esc(fmt(v))+'</text>';
  }
  const pts=S.map((p,i)=>[xAt(i),yAt(Number(p.n)||0)]);
  const line=pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ");
  const area=line+" L "+pts[n-1][0].toFixed(1)+" "+(H-padB)+" L "+pts[0][0].toFixed(1)+" "+(H-padB)+" Z";
  const every=n>8?Math.ceil(n/5):1;
  let xl="";
  S.forEach((p,i)=>{
    if(i%every===0||i===n-1){
      const d=String(p.d||"");
      const lab=d.length>=10?(d.slice(8,10)+"."+d.slice(5,7)):d;
      xl+='<text x="'+xAt(i).toFixed(1)+'" y="'+(H-9)+'" text-anchor="middle" font-size="10" fill="var(--muted)">'+esc(lab)+'</text>';
    }
  });
  const dots=pts.map((p,i)=>'<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="'+(i===n-1?4.2:3)+'" fill="var(--panel)" stroke="'+opt.color+'" stroke-width="2"><title>'+esc(String(S[i].d||""))+': '+esc(opt.fmtTip?opt.fmtTip(vals[i]):String(vals[i]))+'</title></circle>').join("");
  return '<svg class="adx-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(opt.label||"График")+'">'+
    '<defs><linearGradient id="'+opt.gid+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+opt.color+'" stop-opacity=".32"/><stop offset="1" stop-color="'+opt.color+'" stop-opacity="0"/></linearGradient></defs>'+
    out+xl+'<path d="'+area+'" fill="url(#'+opt.gid+')"/><path d="'+line+'" fill="none" stroke="'+opt.color+'" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>'+dots+'</svg>';
}
function barChartSVG(series,opt){
  const S=(series&&series.length)?series:last14();
  const W=640,H=212,padL=58,padR=12,padT=14,padB=28;
  const vals=S.map(x=>Number(x.n)||0);
  const rawMax=Math.max(1,...vals);
  const step=Math.max(1,niceStep(rawMax/4));
  const max=step*4;
  const n=S.length;
  const slot=(W-padL-padR)/n;
  const bw=Math.max(4,Math.min(30,slot*0.56));
  let out="";
  for(let k=0;k<=4;k++){
    const v=step*k, y=H-padB-(v/max)*(H-padT-padB);
    out+='<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+y.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="var(--line)" stroke-width="1"'+(k?' stroke-dasharray="3 4"':'')+'/>'+
      '<text x="'+(padL-8)+'" y="'+(y+3.5).toFixed(1)+'" text-anchor="end" font-size="10" fill="var(--muted)">'+esc((opt.fmtY||String)(v))+'</text>';
  }
  const every=n>9?Math.ceil(n/6):1;
  S.forEach((p,i)=>{
    const v=vals[i];
    const h=v>0?Math.max(2,(v/max)*(H-padT-padB)):2;
    const x=padL+slot*i+(slot-bw)/2;
    const y=H-padB-h;
    out+='<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="4" fill="'+opt.color+'" fill-opacity="'+(v>0?0.9:0.25)+'"><title>'+esc(String(p.d||""))+': '+esc((opt.fmtTip||String)(v))+'</title></rect>';
    if(i%every===0||i===n-1){
      const d=String(p.d||"");
      const lab=d.length>=10?(d.slice(8,10)+"."+d.slice(5,7)):d;
      out+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(H-9)+'" text-anchor="middle" font-size="10" fill="var(--muted)">'+esc(lab)+'</text>';
    }
  });
  return '<svg class="adx-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(opt.label||"График")+'">'+out+'</svg>';
}

/* ---------- Core: RPC, run(), load ---------- */
async function rpc(name,args){
  const {data,error}=await SB.rpc(name,args||{});
  if(error)throw error;
  return data;
}
async function run(fn,okMsg,opts){
  opts=opts||{};
  if(ADX.busy){toast("Түр хүлээнэ үү…");return false}
  ADX.busy=true;
  const root=$("adx"); if(root)root.classList.add("is-busy");
  try{
    const res=await fn();
    if("modal" in opts)ADX.setModal(opts.modal);
    await ADX.load(true);
    if(okMsg)toast(typeof okMsg==="function"?okMsg(res):okMsg);
    return true;
  }catch(e){
    toast(errText(e,"Алдаа гарлаа — дахин оролдоно уу"));
    return false;
  }finally{
    ADX.busy=false;
    const r=$("adx"); if(r)r.classList.remove("is-busy");
  }
}
ADX.load=async function(silent){
  if(!SB||!user||user.role!=="admin")return false;
  const one=async fn=>{try{return {ok:true,data:await fn()}}catch(e){console.warn("admin load:",e);return {ok:false,err:e}}};
  const q=async p=>{const r=await p;if(r&&r.error)throw r.error;return r?r.data:null};
  const R=await Promise.all([
    one(()=>q(SB.from("ads").select("*").order("id",{ascending:false}).limit(3000))),
    one(()=>q(SB.rpc("admin_stats",{}))),
    one(()=>q(SB.from("profiles").select("id,name,email,phone,role,created_at,is_blocked,blocked_at,blocked_reason").order("created_at",{ascending:false}).limit(3000))),
    one(()=>q(SB.from("wallet_transactions").select("*").order("created_at",{ascending:false}).limit(500))),
    one(()=>q(SB.from("wallets").select("user_id,balance,updated_at"))),
    one(()=>q(SB.from("reports").select("id,ad_id,user_id,created_at").order("created_at",{ascending:false}).limit(1000))),
    one(()=>q(SB.from("admin_logs").select("id,admin_id,action,entity,entity_id,details,created_at").order("id",{ascending:false}).limit(400))),
    one(()=>q(SB.from("categories").select("cat,icon,subs,sort,active").order("sort",{ascending:true}).order("cat",{ascending:true}))),
    one(()=>q(SB.from("areas").select("id,name,sort,active").order("sort",{ascending:true}).order("id",{ascending:true}))),
    one(()=>q(SB.from("vip_plans").select("id,days,price,label,tag,sort").order("sort",{ascending:true}))),
    one(()=>q(SB.rpc("admin_get_settings",{}))),
    one(()=>q(SB.from("shops").select("*").order("created_at",{ascending:false}).limit(1000)))
  ]);
  const [adsR,statsR,usersR,txsR,walR,repR,logR,catR,areaR,planR,setR,shopR]=R;
  if(!statsR.ok&&/Зөвхөн админ|permission|row-level/i.test(String(statsR.err&&statsR.err.message||""))){renderGate();return false}
  if(adsR.ok&&Array.isArray(adsR.data))ads=adsR.data.map(rowToAd);
  ADX.stats=(statsR.ok&&statsR.data&&typeof statsR.data==="object")?statsR.data:null;
  ADX.users=(usersR.ok&&Array.isArray(usersR.data))?usersR.data:[];
  ADX.txs=(txsR.ok&&Array.isArray(txsR.data))?txsR.data.map(rowToTx):[];
  ADX.wallets=(walR.ok&&Array.isArray(walR.data))?walR.data:[];
  ADX.reports=(repR.ok&&Array.isArray(repR.data))?repR.data:[];
  ADX.logs=(logR.ok&&Array.isArray(logR.data))?logR.data:[];
  ADX.cats=(catR.ok&&Array.isArray(catR.data))?catR.data:[];
  ADX.areas=(areaR.ok&&Array.isArray(areaR.data))?areaR.data:[];
  ADX.plans=(planR.ok&&Array.isArray(planR.data))?planR.data:[];
  ADX.shops=(shopR.ok&&Array.isArray(shopR.data))?shopR.data:[];
  if(setR.ok&&setR.data&&typeof setR.data==="object"){
    ADX.settings.moderation=setR.data.moderation==="off"?"off":"on";
    ADX.settings.demo_payments=setR.data.demo_payments==="on"?"on":"off";
  }
  try{const act=ADX.areas.filter(x=>x.active).map(x=>x.name);if(act.length){AREAS.length=0;AREAS.push(...act)}}catch(e){}
  try{const pl=ADX.plans.filter(p=>p&&p.id&&Number(p.days)>0).map(p=>({id:String(p.id),days:Number(p.days),price:Number(p.price)||0,label:String(p.label||""),tag:String(p.tag||"")}));if(pl.length){VIP_PLANS.length=0;VIP_PLANS.push(...pl)}}catch(e){}
  try{
    if(ADX.cats.length){
      const cats=[],subs={},subs2={};
      ADX.cats.filter(c=>c.active).forEach(c=>{
        cats.push([c.cat,c.icon||"📦"]);
        const map=(c.subs&&typeof c.subs==="object"&&!Array.isArray(c.subs))?c.subs:{};
        const s1=[]; const m2={};
        Object.keys(map).forEach(sub=>{s1.push(sub);const arr=Array.isArray(map[sub])?map[sub].map(String).filter(Boolean):[];if(arr.length)m2[sub]=arr});
        subs[c.cat]=s1; if(Object.keys(m2).length)subs2[c.cat]=m2;
      });
      if(cats.length){CATS.length=0;CATS.push(...cats);Object.keys(SUBS).forEach(k=>delete SUBS[k]);Object.assign(SUBS,subs);Object.keys(SUBS2).forEach(k=>delete SUBS2[k]);Object.assign(SUBS2,subs2)}
    }
  }catch(e){}
  ADX.ready=true;
  updateChrome();
  ADX.renderView();
  if(ADX.modal&&(ADX.modal.type==="ad"||ADX.modal.type==="user"))renderModal();
  if(!silent&&!adsR.ok)toast("Зарим мэдээлэл ачаалсангүй — хуудсыг дахин ачаална уу");
  return true;
};
ADX.refresh=async function(){
  if(ADX.busy)return;
  ADX.busy=true; ADX.setModal(null);
  const r=$("adx"); if(r)r.classList.add("is-busy");
  try{await ADX.load(true);toast("Мэдээлэл шинэчлэгдлээ")}
  catch(e){toast(errText(e,"Шинэчлэхэд алдаа гарлаа"))}
  finally{ADX.busy=false;const rr=$("adx");if(rr)rr.classList.remove("is-busy")}
};

/* ---------- Shell / chrome ---------- */
function initShell(){
  const app=$("adxApp"); if(!app)return;
  const nav=ADX_NAV.map(it=>{
    if(it.sec)return '<div class="adx-navsec">'+esc(it.sec)+'</div>';
    return '<button type="button" class="adx-navb" data-v="'+it.v+'" onclick="ADX.nav(\''+it.v+'\')"><span class="ni">'+axIcon(it.i)+'</span><span class="nl">'+esc(it.t)+'</span>'+(it.badge?'<span class="nc" id="'+it.badge+'" hidden></span>':'')+'</button>';
  }).join("");
  const init=esc(String((user&&user.name)||"А").trim().charAt(0).toUpperCase()||"А");
  app.innerHTML='<div class="adx" id="adx">'+
    '<aside class="adx-side" id="adxSide" aria-label="Админ цэс">'+
      '<a class="adx-brand" href="index.html" title="Сайтын нүүр"><span class="adx-logo">'+logoSVG()+'</span><span><b>БАГАНУУРЫН ЗАР</b><small>Админ самбар</small></span></a>'+
      '<nav class="adx-nav" aria-label="Хэсгүүд">'+nav+'</nav>'+
      '<div class="adx-sidefoot">'+
        '<div class="adx-me"><span class="adx-av">'+init+'</span><span class="adx-me-t"><span class="adx-mename">'+esc((user&&user.name)||"Админ")+'</span><span class="adx-merole">Админ эрх</span></span></div>'+
        '<div class="adx-sys" id="adxSys"></div>'+
        '<a class="adx-site" href="index.html">'+axIcon("ext")+' Сайт руу</a>'+
      '</div>'+
    '</aside>'+
    '<div class="adx-ov" id="adxOv" onclick="ADX.closeNav()"></div>'+
    '<div class="adx-main">'+
      '<header class="adx-top">'+
        '<button type="button" class="adx-ibtn adx-burger" onclick="ADX.openNav()" aria-label="Цэс нээх">'+axIcon("menu")+'</button>'+
        '<div class="adx-title"><h1 id="adxTitle">Тойм</h1><p id="adxSub"></p></div>'+
        '<div class="adx-topact">'+
          '<button type="button" class="adx-ibtn" onclick="ADX.refresh()" title="Дахин ачаалах" aria-label="Дахин ачаалах">'+axIcon("refresh")+'</button>'+
          '<button type="button" class="adx-ibtn" id="themeBtn" onclick="toggleTheme()" title="Горим солих" aria-label="Горим солих"></button>'+
          '<a class="adx-ibtn" href="index.html" target="_blank" rel="noopener" title="Сайтыг нээх" aria-label="Сайтыг нээх">'+axIcon("ext")+'</a>'+
          '<span class="adx-me"><span class="adx-av">'+init+'</span><span class="adx-me-t"><span class="adx-mename">'+esc((user&&user.name)||"Админ")+'</span></span></span>'+
        '</div>'+
        '<span class="adx-prog" aria-hidden="true"></span>'+
      '</header>'+
      '<main class="adx-body" id="adxBody"><div class="adx-loading"><span class="adx-spin"></span>Ачаалж байна…</div></main>'+
    '</div>'+
  '</div>';
  try{setTheme(document.documentElement.dataset.theme||"light")}catch(e){}
  window.addEventListener("hashchange",()=>{
    if(!ADX.ready)return;
    const v=(location.hash||"").replace("#","");
    if(ADX_VIEWS[v]&&v!==ADX.view){ADX.view=v;ADX.renderView();updateChrome()}
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&ADX.modal&&!ADX.busy)ADX.closeModal();
  });
}
function updateChrome(){
  const meta=ADX_VIEWS[ADX.view]||ADX_VIEWS.dash;
  const t=$("adxTitle"), s=$("adxSub");
  if(t)t.textContent=meta.t;
  if(s)s.textContent=meta.s;
  document.title=meta.t+" — Админ · БАГАНУУРЫН ЗАР";
  document.querySelectorAll(".adx-navb[data-v]").forEach(b=>{
    const on=b.dataset.v===ADX.view;
    b.classList.toggle("on",on);
    if(on)b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current");
  });
  const setN=(id,n,hot)=>{const el=$(id);if(!el)return;el.hidden=!(n>0);el.textContent=n>99?"99+":String(n);el.classList.toggle("hot",!!hot)};
  setN("ncMod",ads.filter(a=>adStatus(a)==="pending").length,true);
  setN("ncShops",ADX.shops.filter(s=>s.status==="pending").length,true);
  setN("ncReports",ADX.reports.length,true);
  setN("ncPay",ADX.txs.filter(t=>t.type==="topup"&&t.status==="pending").length,true);
  const sys=$("adxSys");
  if(sys)sys.textContent="Модераци: "+(ADX.settings.moderation==="on"?"асаалттай":"унтраалтай")+" · Демо төлбөр: "+(ADX.settings.demo_payments==="on"?"асаалттай":"унтраалтай");
}
ADX.openNav=function(){const s=$("adxSide"),o=$("adxOv");if(s)s.classList.add("open");if(o)o.classList.add("show")};
ADX.closeNav=function(){const s=$("adxSide"),o=$("adxOv");if(s)s.classList.remove("open");if(o)o.classList.remove("show")};
ADX.nav=function(v){
  if(!ADX_VIEWS[v])v="dash";
  ADX.view=v; ADX.closeNav();
  try{history.replaceState(null,"","#"+v)}catch(e){}
  updateChrome(); ADX.renderView();
  try{window.scrollTo(0,0)}catch(e){}
};
ADX.renderView=function(){
  const b=$("adxBody"); if(!b)return;
  if(!ADX.ready){b.innerHTML='<div class="adx-loading"><span class="adx-spin"></span>Ачаалж байна…</div>';return}
  const map={dash:dashView,mod:modView,ads:adsView,users:usersView,shops:shopsView,reports:reportsView,cats:catsView,areas:areasView,promo:promoView,pay:payView,logs:logsView,set:settingsView};
  let html="";
  try{html=(map[ADX.view]||dashView)()}
  catch(e){console.error("admin view:",e);html='<div class="adx-empty">'+axIcon("alert")+'<b>Хэсгийг харуулахад алдаа гарлаа</b><p>'+esc(String((e&&e.message)||e))+'</p></div>'}
  b.innerHTML=html;
};

/* ---------- Gate ---------- */
function renderGate(){
  const app=$("adxApp"); if(!app)return;
  const logged=!!user;
  app.innerHTML='<div class="adx-gate">'+
    '<span class="adx-gate-theme"><button type="button" class="adx-ibtn" id="themeBtn" onclick="toggleTheme()" aria-label="Горим солих"></button></span>'+
    '<div class="adx-gate-card">'+
      '<div class="adx-gate-brand"><span class="adx-logo">'+logoSVG()+'</span><span><b>БАГАНУУРЫН ЗАР</b><small>Админ самбар</small></span></div>'+
      '<div class="adx-gate-ic">'+axIcon("shielduser")+'</div>'+
      '<h1>Админ эрх шаардлагатай</h1>'+
      '<p>'+(logged?"Таны бүртгэлд админ эрх байхгүй байна. Админ эрх авахыг хүсвэл сайтын эзэнд хандана уу.":"Энэ хуудсыг үзэхийн тулд админ эрхтэй бүртгэлээр нэвтэрнэ үү.")+'</p>'+
      '<div class="adx-gate-btns">'+(logged
        ?'<a class="adx-b pri" href="profile.html">Профайл</a><a class="adx-b" href="index.html">Нүүр хуудас</a>'
        :'<a class="adx-b pri" href="login.html?next='+encodeURIComponent("admin.html")+'">Нэвтрэх</a><a class="adx-b" href="register.html?next='+encodeURIComponent("admin.html")+'">Бүртгүүлэх</a><a class="adx-b ghost" href="index.html">Нүүр хуудас</a>')+
      '</div>'+
    '</div>'+
  '</div>';
  try{setTheme(document.documentElement.dataset.theme||"light")}catch(e){}
}

/* ---------- Modal ---------- */
ADX.setModal=function(m){
  ADX.modal=m||null;
  const el=$("adxModal");
  if(!m){
    if(el)el.hidden=true;
    const b=$("adxMBody"); if(b)b.innerHTML="";
    document.body.classList.remove("adx-noscroll");
    return;
  }
  if(el)el.hidden=false;
  document.body.classList.add("adx-noscroll");
  renderModal();
};
ADX.closeModal=function(){if(ADX.busy)return;ADX.setModal(null)};
function renderModal(){
  const m=ADX.modal; if(!m)return;
  const body=$("adxMBody"), title=$("adxMTitle"), box=$("adxBox");
  if(!body||!title||!box)return;
  let t="",html="",wide=false;
  if(m.type==="ad"){
    const a=adById(m.id); if(!a){ADX.setModal(null);return}
    t="Зар #"+a.id+" удирдах"; html=adModalHTML(a); wide=true;
  }else if(m.type==="adEdit"){
    const a=adById(m.id); if(!a){ADX.setModal(null);return}
    t="Зар засах · #"+a.id; html=adEditHTML(a); wide=true;
  }else if(m.type==="user"){
    const u=userById(m.id); if(!u){ADX.setModal(null);return}
    t="Хэрэглэгч"; html=userModalHTML(u);
  }else if(m.type==="userBlock"){
    const u=userById(m.id); if(!u){ADX.setModal(null);return}
    t="Хэрэглэгчийг блоклох"; html=blockModalHTML(u);
  }else if(m.type==="note"){
    const a=adById(m.id); if(!a){ADX.setModal(null);return}
    t=m.action==="reject"?"Зар татгалзах":"Засвар шаардах"; html=noteModalHTML(a,m.action);
  }else if(m.type==="shopNote"){
    const s=ADX.shops.find(x=>Number(x.id)===Number(m.id)); if(!s){ADX.setModal(null);return}
    t=s.status==="active"?"Дэлгүүр хаах":"Дэлгүүр татгалзах"; html=shopNoteModalHTML(s);
  }else if(m.type==="catNew"){
    t="Шинэ ангилал"; html=catNewHTML();
  }else if(m.type==="cat"){
    t="Ангилал засах"; html=catEditHTML(); wide=true;
  }else if(m.type==="areaRename"){
    const ar=ADX.areas.find(x=>x.id===m.id); if(!ar){ADX.setModal(null);return}
    t="Байршлын нэр солих"; html=areaRenameHTML(ar);
  }else if(m.type==="plan"){
    t=m.isNew?"Шинэ VIP багц":"VIP багц засах"; html=planHTML();
  }else{ADX.setModal(null);return}
  title.textContent=t;
  box.className="adx-mbox"+(wide?" wide":"");
  body.innerHTML=html;
  if(m.type==="adEdit")renderEditImgs();
  setTimeout(()=>{
    try{
      const f=document.querySelector("#adxMBody [data-focus]")||document.querySelector("#adxMBody input:not([type=hidden]):not([disabled]),#adxMBody textarea,#adxMBody select");
      if(f&&body.contains(f))f.focus();
    }catch(e){}
  },40);
}

/* =====================================================================
   VIEWS
   ===================================================================== */
function dashView(){
  const s=ADX.stats||{};
  const st={active:0,pending:0,revision:0,rejected:0,hidden:0};
  ads.forEach(a=>{const k=adStatus(a);if(st[k]!=null)st[k]++});
  const expired=ads.filter(a=>adStatus(a)==="active"&&adExpired(a)).length;
  const vipN=ads.filter(a=>paidVipActive(a)).length;
  const featN=ads.filter(a=>a.feat).length;
  const m=ADX.dashMetric;
  const series=m==="users"?(s.users_series||[]):(m==="revenue"?(s.revenue_series||[]):(s.ads_series||[]));
  const cfg=m==="users"?{color:"#8b7cf6",int:true,label:"Шинэ хэрэглэгчид",fmtTip:v=>v+" хэрэглэгч"}:m==="revenue"?{color:"#12b5a5",int:false,label:"VIP орлого",fmtTip:v=>money0(v)}:{color:"#3b8bff",int:true,label:"Шинэ зарууд",fmtTip:v=>v+" зар"};
  const sumS=(series||[]).reduce((n,x)=>n+(Number(x.n)||0),0);
  const sumTxt=m==="revenue"?money0(sumS):String(sumS);
  const metricBtn=(v,l)=>'<button type="button" class="'+(m===v?"on":"")+'" onclick="ADX.dashMetricSet(\''+v+'\')">'+l+'</button>';
  const line=lineChartSVG(series,{color:cfg.color,int:cfg.int,label:cfg.label,gid:"adxLineG",fmtY:v=>cfg.int?String(Math.round(v)):compactMoney(v)+"₮",fmtTip:cfg.fmtTip});
  const revSeries=s.revenue_series||last14();
  const revTotal=s.revenue_total!=null?Number(s.revenue_total):ADX.txs.filter(t=>t.type==="vip"&&t.status==="paid").reduce((n,t)=>n+t.amount,0);
  const revMonth=Number(s.revenue_month)||0, revToday=Number(s.revenue_today)||0;
  const walSum=s.wallet_sum!=null?Number(s.wallet_sum):ADX.wallets.reduce((n,w)=>n+(Number(w.balance)||0),0);
  const pendTx=ADX.txs.filter(t=>t.type==="topup"&&t.status==="pending");
  const pendSum=pendTx.reduce((n,t)=>n+t.amount,0);
  const pQ=ads.filter(a=>adStatus(a)==="pending").sort((a,b)=>a.created-b.created).slice(0,4);
  const logs=ADX.logs.slice(0,6);
  const tv=ads.slice().sort((a,b)=>(b.viewsCount||0)-(a.viewsCount||0)).slice(0,5);
  const totalAds=ads.length;
  const cm={}; ads.forEach(a=>{if(adStatus(a)==="active")cm[a.cat]=(cm[a.cat]||0)+1});
  const cl=Object.keys(cm).map(c=>({cat:c,n:cm[c]})).sort((a,b)=>b.n-a.n).slice(0,8);
  const cMax=cl.length?cl[0].n:1;
  const pal=["#3b8bff","#12b5a5","#8b7cf6","#f5a623","#22c55e","#f472b6","#60a5fa","#fb923c"];
  const stRows=[["active","Идэвхтэй","#3b8bff"],["pending","Хяналт хүлээж байна","#f5a623"],["revision","Засвар шаардсан","#8b7cf6"],["rejected","Татгалзсан","#ef4444"],["hidden","Нуугдсан","#64748b"]];
  const kpi=o=>'<button type="button" class="adx-kpi '+o.tone+'" onclick="'+o.go+'"><span class="adx-kpi-top"><span class="adx-kpi-l">'+o.label+'</span><span class="adx-kpi-i">'+axIcon(o.icon)+'</span></span><b class="adx-kpi-v">'+o.value+'</b><span class="adx-kpi-s">'+o.sub+'</span></button>';
  const stack=stRows.filter(r=>st[r[0]]>0).map(r=>'<i style="width:'+(st[r[0]]/Math.max(1,totalAds)*100).toFixed(1)+'%;background:'+r[2]+'"></i>').join("")||'<i style="width:100%;background:var(--line)"></i>';
  const logMini=l=>{
    const a=ADX_ACTS[l.action]||[l.action,"info"];
    const ts=Date.parse(l.created_at)||0;
    return '<div class="adx-logrow"><span class="adx-logdot '+a[1]+'"></span><div class="adx-logmain"><div class="adx-logtop"><span class="axb '+a[1]+'">'+esc(a[0])+'</span><span class="adx-logent">'+esc(entityTxt(l))+'</span><time>'+esc(timeAgo(ts))+'</time></div><div class="adx-logdet">'+esc(l.details||"—")+'</div></div></div>';
  };
  const pendMini=a=>'<div class="adx-mrow">'+
    '<img src="'+esc(a.images&&a.images[0]?imgThumb(a.images[0]):NOIMG)+'" alt="" onerror="'+IMGERR+'" loading="lazy">'+
    '<div class="adx-mmain"><button type="button" class="adx-rowttl" style="font-size:13px" onclick="ADX.openAd('+a.id+')">'+esc(a.title)+'</button><small>#'+a.id+' · '+esc(a.cat)+' · '+esc(timeAgo(a.created))+'</small></div>'+
    '<div class="adx-mact"><button type="button" class="adx-b sm ok" onclick="ADX.moderate('+a.id+',\'approve\')">Батлах</button><button type="button" class="adx-b sm" onclick="ADX.openAd('+a.id+')">Харах</button></div>'+
  '</div>';
  const catHTML=cl.length?'<div class="adx-cb">'+cl.map((c,i)=>'<div class="adx-cbrow"><span class="adx-cbname">'+esc(c.cat)+'</span><span class="adx-cbnum">'+c.n+'</span><span class="adx-cbtrack"><i style="width:'+Math.max(4,c.n/cMax*100).toFixed(1)+'%;background:'+pal[i%pal.length]+'"></i></span></div>').join("")+'</div>':'<div class="adx-empty sm"><b>Идэвхтэй зар алга</b></div>';
  return '<div class="adx-kpis">'+
    kpi({tone:"blue",icon:"list",label:"Нийт зар",value:totalAds,sub:"+"+(Number(s.ads_today)||0)+" өнөөдөр · "+expired+" дууссан",go:"ADX.goAds('all')"})+
    kpi({tone:"amber",icon:"shield",label:"Хяналт хүлээж буй",value:st.pending,sub:"Засвар "+st.revision+" · татгалзсан "+st.rejected,go:"ADX.nav('mod')"})+
    kpi({tone:"green",icon:"check",label:"Идэвхтэй зар",value:st.active,sub:"VIP "+vipN+" · баннер "+featN,go:"ADX.goAds('active')"})+
    kpi({tone:"violet",icon:"users",label:"Хэрэглэгчид",value:Math.max(ADX.users.length,Number(s.users_total)||0),sub:"+"+(Number(s.users_today)||0)+" өнөөдөр · "+ADX.users.filter(u=>u.is_blocked).length+" блоклогдсон",go:"ADX.nav('users')"})+
    kpi({tone:"teal",icon:"coins",label:"Орлого",value:money0(revTotal),sub:"энэ сар "+money0(revMonth)+" · өнөөдөр "+money0(revToday),go:"ADX.goPay('vip')"})+
    kpi({tone:"rose",icon:"card",label:"Хэтэвч",value:money0(walSum),sub:"хүлээгдэж буй "+pendTx.length+" · "+money0(pendSum),go:"ADX.goPay('pending')"})+
  '</div>'+
  '<div class="adx-grid g21">'+
    '<div class="adx-card"><div class="adx-cardhead"><div><h3>14 хоногийн динамик</h3><p>'+esc(cfg.label)+' — нийлбэр '+esc(sumTxt)+'</p></div><div class="adx-seg">'+metricBtn("ads","Зарууд")+metricBtn("users","Хэрэглэгчид")+metricBtn("revenue","Орлого")+'</div></div>'+line+'</div>'+
    '<div class="adx-card"><div class="adx-cardhead"><div><h3>Зарын төлөв</h3><p>Нийт '+totalAds+' зар</p></div><button type="button" class="adx-more" onclick="ADX.nav(\'ads\')">Бүгд →</button></div>'+
      '<div class="adx-stack">'+stack+'</div>'+
      '<div class="adx-stlist">'+stRows.map(r=>'<div class="adx-strow"><span class="adx-stdot" style="background:'+r[2]+'"></span><span class="l">'+r[1]+'</span><b>'+st[r[0]]+'</b><small>'+(totalAds?Math.round(st[r[0]]/totalAds*100):0)+'%</small></div>').join("")+'</div>'+
      '<div class="adx-footchips"><span class="axb vip">VIP '+vipN+'</span><span class="axb gold">★ Баннер '+featN+'</span><span class="axb off">Хугацаа дууссан '+expired+'</span></div>'+
    '</div>'+
  '</div>'+
  '<div class="adx-grid g2">'+
    '<div class="adx-card"><div class="adx-cardhead"><div><h3>Орлого (14 хоног)</h3><p>Нийт '+money0(revTotal)+' · энэ сар '+money0(revMonth)+' · өнөөдөр '+money0(revToday)+'</p></div><button type="button" class="adx-more" onclick="ADX.goPay(\'vip\')">Гүйлгээ →</button></div>'+
      barChartSVG(revSeries,{color:"#12b5a5",label:"VIP орлого",fmtY:v=>compactMoney(v)+"₮",fmtTip:v=>money0(v)})+'</div>'+
    '<div class="adx-card"><div class="adx-cardhead"><div><h3>Хяналт хүлээж буй</h3><p>'+(st.pending?st.pending+" зар баталгаажуулалт хүлээж байна":"Шинэ зар алга")+'</p></div><button type="button" class="adx-more" onclick="ADX.nav(\'mod\')">Бүгдийг харах →</button></div>'+
      (pQ.length?'<div class="adx-mini">'+pQ.map(pendMini).join("")+'</div>':'<div class="adx-empty sm">'+axIcon("check")+'<b>Хяналт хүлээж буй зар алга</b><p>Шинэ зар ирэхэд энд харагдана.</p></div>')+'</div>'+
  '</div>'+
  '<div class="adx-grid g3">'+
    '<div class="adx-card"><div class="adx-cardhead"><div><h3>Ангиллаар</h3><p>Идэвхтэй зарууд</p></div></div>'+catHTML+'</div>'+
    '<div class="adx-card"><div class="adx-cardhead"><div><h3>Хамгийн их үзсэн</h3><p>Нийт үзэлт '+(Number(s.views_sum)||0)+'</p></div></div>'+
      (tv.length?'<div class="adx-mini">'+tv.map((a,i)=>'<div class="adx-mrow"><span class="adx-rank">'+(i+1)+'</span><div class="adx-mmain"><button type="button" class="adx-rowttl" style="font-size:13px" onclick="ADX.openAd('+a.id+')">'+esc(a.title)+'</button><small>'+axIcon("eye")+' '+a.viewsCount+' үзэлт · '+esc(a.cat)+'</small></div></div>').join("")+'</div>':'<div class="adx-empty sm"><b>Зар алга</b></div>')+'</div>'+
    '<div class="adx-card"><div class="adx-cardhead"><div><h3>Сүүлийн үйлдлүүд</h3><p>Админы үйлдлийн түүх</p></div><button type="button" class="adx-more" onclick="ADX.nav(\'logs\')">Бүх түүх →</button></div>'+
      (logs.length?'<div class="adx-loglist">'+logs.map(logMini).join("")+'</div>':'<div class="adx-empty sm"><b>Үйлдэл бүртгэгдээгүй байна</b></div>')+'</div>'+
  '</div>';
}

function modView(){
  const c=k=>ads.filter(a=>adStatus(a)===k).length;
  const tabs=[["pending","Хүлээж буй",c("pending")],["revision","Засвар шаардсан",c("revision")],["rejected","Татгалзсан",c("rejected")]];
  const tab=ADX.modTab;
  const L=ads.filter(a=>adStatus(a)===tab).sort((a,b)=>tab==="pending"?(a.created-b.created):((b.moderatedAt||b.created)-(a.moderatedAt||a.created)));
  return '<div class="adx-tabs" role="tablist">'+tabs.map(t=>'<button type="button" class="adx-tab'+(tab===t[0]?" on":"")+'" onclick="ADX.setModTab(\''+t[0]+'\')">'+t[1]+'<span>'+t[2]+'</span></button>').join("")+'</div>'+
  (L.length?'<div class="adx-modlist">'+L.map(a=>modCard(a,tab)).join("")+'</div>':'<div class="adx-empty">'+axIcon("shield")+'<b>'+(tab==="pending"?"Хяналт хүлээж буй зар алга":(tab==="revision"?"Засвар шаардсан зар алга":"Татгалзсан зар алга"))+'</b><p>'+(tab==="pending"?"Шинэ зар ирэхэд энд харагдана.":"Энэ төлөвт зар байхгүй байна.")+'</p></div>');
}
function modCard(a,tab){
  const owner=userById(a.owner);
  const img=a.images&&a.images[0];
  return '<article class="adx-modcard">'+
    '<div class="adx-modmedia"><img src="'+esc(img?imgThumb(img):NOIMG)+'" alt="" onerror="'+IMGERR+'" loading="lazy"></div>'+
    '<div class="adx-modmain">'+
      '<div class="adx-modtop"><h3>'+esc(a.title)+'</h3><span class="adx-price">'+money(a.price)+'</span></div>'+
      '<div class="adx-chips">'+stBadges(a)+'</div>'+
      '<div class="adx-modmeta"><span>#'+a.id+'</span><span>'+esc(a.cat)+(a.sub?" · "+esc(a.sub):"")+'</span><span>'+axIcon("pin")+esc(a.area)+'</span><span>'+axIcon("user")+esc(ownerName(a.owner))+'</span><span>'+axIcon("clock")+esc(fmtTime(a.created))+'</span>'+(owner&&realEmail(owner.email)?'<span>'+esc(realEmail(owner.email))+'</span>':"")+'</div>'+
      (a.desc?'<p class="adx-moddesc">'+esc(a.desc)+'</p>':"")+
      (a.modNote?'<div class="adx-modnote"><b>'+(tab==="rejected"?"Татгалзсан шалтгаан":"Засварын шаардлага")+':</b> '+esc(a.modNote)+'</div>':"")+
      '<div class="adx-modact">'+
        '<button type="button" class="adx-b ok" onclick="ADX.moderate('+a.id+',\'approve\')">'+axIcon("check")+' Батлах</button>'+
        '<button type="button" class="adx-b warn" onclick="ADX.moderate('+a.id+',\'revision\')">'+axIcon("edit")+' Засвар шаардах</button>'+
        '<button type="button" class="adx-b bad" onclick="ADX.moderate('+a.id+',\'reject\')">'+axIcon("xcirc")+' Татгалзах</button>'+
        '<button type="button" class="adx-b" onclick="ADX.openAdEdit('+a.id+')">'+axIcon("edit")+' Засах</button>'+
        '<button type="button" class="adx-b" onclick="ADX.openAd('+a.id+')">'+axIcon("eye")+' Дэлгэрэнгүй</button>'+
        '<button type="button" class="adx-b ghost bad" onclick="ADX.deleteAd('+a.id+')">'+axIcon("trash")+' Устгах</button>'+
      '</div>'+
    '</div>'+
  '</article>';
}

function shopsView(){
  const c=k=>ADX.shops.filter(s=>s.status===k).length;
  const tabs=[["pending","Хүлээж буй",c("pending")],["active","Идэвхтэй",c("active")],["rejected","Татгалзсан",c("rejected")]];
  const tab=ADX.shopTab;
  const ts=x=>Date.parse(x||"")||0;
  const L=ADX.shops.filter(s=>s.status===tab).sort((a,b)=>tab==="pending"?(ts(a.created_at)-ts(b.created_at)):(ts(b.moderated_at||b.created_at)-ts(a.moderated_at||a.created_at)));
  return '<div class="adx-tabs" role="tablist">'+tabs.map(t=>'<button type="button" class="adx-tab'+(tab===t[0]?" on":"")+'" onclick="ADX.setShopTab(\''+t[0]+'\')">'+t[1]+'<span>'+t[2]+'</span></button>').join("")+'</div>'+
  (L.length?'<div class="adx-modlist">'+L.map(shopCard).join("")+'</div>':'<div class="adx-empty">'+axIcon("store")+'<b>'+(tab==="pending"?"Хүлээж буй дэлгүүрийн хүсэлт алга":(tab==="active"?"Идэвхтэй дэлгүүр алга":"Татгалзсан дэлгүүр алга"))+'</b><p>'+(tab==="pending"?"Хэрэглэгч дэлгүүр нээх хүсэлт илгээхэд энд харагдана.":"Энэ төлөвт дэлгүүр байхгүй байна.")+'</p></div>');
}
function shopCard(s){
  const owner=userById(s.owner);
  const ph=normPhone(s.phone);
  const items=ads.filter(a=>a.phone&&normPhone(a.phone)===ph&&a.owner===s.owner);
  const live=items.filter(a=>adLive(a)).length;
  const st=s.status==="active"?'<span class="axb ok">Идэвхтэй</span>':(s.status==="rejected"?'<span class="axb bad">Татгалзсан</span>':'<span class="axb wait">Хяналт хүлээж байна</span>');
  return '<article class="adx-modcard">'+
    '<div class="adx-modmedia adx-shopmed">'+axIcon("store")+'</div>'+
    '<div class="adx-modmain">'+
      '<div class="adx-modtop"><h3>'+esc(s.name)+'</h3>'+st+'</div>'+
      '<div class="adx-modmeta"><span>#'+s.id+'</span><span>'+esc(fmtPhoneRaw(ph)||s.phone||"")+'</span><span>'+axIcon("pin")+esc(s.area||"Багануур")+'</span><span>'+axIcon("user")+esc(ownerName(s.owner))+'</span><span>'+axIcon("list")+live+' / '+items.length+' бараа</span><span>'+axIcon("clock")+esc(fmtTime(Date.parse(s.created_at)||0))+'</span>'+(owner&&realEmail(owner.email)?'<span>'+esc(realEmail(owner.email))+'</span>':"")+'</div>'+
      (s.description?'<p class="adx-moddesc">'+esc(s.description)+'</p>':"")+
      (s.moderation_note?'<div class="adx-modnote"><b>Татгалзсан шалтгаан:</b> '+esc(s.moderation_note)+'</div>':"")+
      '<div class="adx-modact">'+
        (s.status!=="active"?'<button type="button" class="adx-b ok" onclick="ADX.shopModerate('+s.id+',\'approve\')">'+axIcon("check")+' Батлах</button>':"")+
        (s.status==="pending"?'<button type="button" class="adx-b bad" onclick="ADX.shopModerate('+s.id+',\'reject\')">'+axIcon("xcirc")+' Татгалзах</button>':"")+
        (s.status==="active"?'<button type="button" class="adx-b ghost bad" onclick="ADX.shopModerate('+s.id+',\'reject\')">'+axIcon("ban")+' Хаах</button>':"")+
        (s.status==="active"?'<a class="adx-b" href="search.html?svc=shop&shop='+encodeURIComponent("p:"+ph)+'" target="_blank" rel="noopener">'+axIcon("eye")+' Дэлгүүр харах</a>':"")+
        (owner?'<button type="button" class="adx-b" onclick="ADX.openUser(\''+esc(s.owner)+'\')">'+axIcon("user")+' Эзэн</button>':"")+
      '</div>'+
    '</div>'+
  '</article>';
}

function adsView(){
  const c=k=>ads.filter(a=>adStatus(a)===k).length;
  const expN=ads.filter(a=>adStatus(a)==="active"&&adExpired(a)).length;
  const vipN=ads.filter(a=>paidVipActive(a)).length;
  const featN=ads.filter(a=>a.feat).length;
  const tabs=[["all","Бүгд",ads.length],["pending","Хяналт",c("pending")],["active","Идэвхтэй",c("active")],["hidden","Нуугдсан",c("hidden")],["revision","Засвар",c("revision")],["rejected","Татгалзсан",c("rejected")],["expired","Хугацаа дууссан",expN],["vip","VIP",vipN],["feat","Баннер",featN]];
  const cats=[...new Set(ads.map(a=>a.cat).concat(ADX.cats.map(x=>x.cat)))].filter(Boolean).sort((a,b)=>a.localeCompare(b,"mn"));
  const own=ADX.adsOwner?userById(ADX.adsOwner):null;
  return '<div class="adx-card">'+
    '<div class="adx-tabs" role="tablist">'+tabs.map(t=>'<button type="button" class="adx-tab'+(ADX.adsStatus===t[0]?" on":"")+'" onclick="ADX.setAdsStatus(\''+t[0]+'\')">'+t[1]+'<span>'+t[2]+'</span></button>').join("")+'</div>'+
    '<div class="adx-toolbar">'+
      '<div class="adx-search">'+axIcon("search")+'<input class="adx-in" id="adsQ" value="'+esc(ADX.adsQ)+'" placeholder="Гарчиг, ID, утас, эзэн…" autocomplete="off" oninput="ADX.adsSearch(this.value)"></div>'+
      '<select class="adx-in" aria-label="Ангилал" onchange="ADX.adsCatSet(this.value)"><option value="">Бүх ангилал</option>'+cats.map(x=>'<option value="'+esc(x)+'"'+(ADX.adsCat===x?" selected":"")+'>'+esc(x)+'</option>').join("")+'</select>'+
      '<select class="adx-in" aria-label="Эрэмбэ" onchange="ADX.adsSortSet(this.value)">'+[["new","Шинэ нь эхэнд"],["old","Хуучин нь эхэнд"],["priceDesc","Үнэ өндөр"],["priceAsc","Үнэ бага"],["views","Хамгийн их үзсэн"]].map(o=>'<option value="'+o[0]+'"'+(ADX.adsSort===o[0]?" selected":"")+'>'+o[1]+'</option>').join("")+'</select>'+
      (ADX.adsOwner?'<span class="adx-ownerchip">'+axIcon("user")+' '+esc(own?(own.name||dispEmail(own)):ADX.adsOwner)+'<button type="button" onclick="ADX.adsClearOwner()" aria-label="Эзний шүүлтийг арилгах">'+axIcon("x")+'</button></span>':"")+
    '</div>'+
    '<div id="adsBox">'+adsListHTML()+'</div>'+
  '</div>';
}
function filteredAds(){
  const q=ADX.adsQ.trim().toLowerCase();
  let L=ads.slice();
  if(ADX.adsOwner)L=L.filter(a=>a.owner===ADX.adsOwner);
  if(ADX.adsCat)L=L.filter(a=>a.cat===ADX.adsCat);
  const st=ADX.adsStatus;
  if(st==="expired")L=L.filter(a=>adStatus(a)==="active"&&adExpired(a));
  else if(st==="vip")L=L.filter(a=>paidVipActive(a));
  else if(st==="feat")L=L.filter(a=>a.feat);
  else if(st!=="all")L=L.filter(a=>adStatus(a)===st);
  if(q)L=L.filter(a=>{
    const hay=("#"+a.id+" "+(a.title||"")+" "+(a.phone||"")+" "+(a.seller||"")+" "+(a.cat||"")+" "+(a.area||"")+" "+ownerName(a.owner)).toLowerCase();
    return hay.includes(q);
  });
  const s=ADX.adsSort;
  if(s==="old")L.sort((a,b)=>a.id-b.id);
  else if(s==="priceDesc")L.sort((a,b)=>b.price-a.price);
  else if(s==="priceAsc")L.sort((a,b)=>a.price-b.price);
  else if(s==="views")L.sort((a,b)=>(b.viewsCount||0)-(a.viewsCount||0));
  else L.sort((a,b)=>b.id-a.id);
  return L;
}
function adsListHTML(){
  const L=filteredAds(), per=ADX.adsPer;
  const pages=Math.max(1,Math.ceil(L.length/per));
  if(ADX.adsPage>pages)ADX.adsPage=pages;
  const page=ADX.adsPage;
  if(!L.length)return '<div class="adx-empty">'+axIcon("search")+'<b>Зар олдсонгүй</b><p>Шүүлт эсвэл хайлтын үгээ өөрчилж үзнэ үү.</p></div>';
  return '<div class="adx-rows">'+L.slice((page-1)*per,page*per).map(adRow).join("")+'</div>'+pager(L.length,page,pages,per,"ADX.adsPageSet");
}
function adRow(a){
  const st=adStatus(a), live=adLive(a);
  const img=a.images&&a.images[0];
  let quick="";
  if(st==="pending")quick+='<button type="button" class="adx-b sm ok" onclick="ADX.moderate('+a.id+',\'approve\')">Батлах</button>';
  if(st==="active")quick+='<button type="button" class="adx-b sm" onclick="ADX.toggleHide('+a.id+')">Нуух</button>';
  if(st==="hidden")quick+='<button type="button" class="adx-b sm" onclick="ADX.toggleHide('+a.id+')">Нийтлэх</button>';
  return '<article class="adx-row'+(live?"":" dim")+'">'+
    '<button type="button" class="adx-rowimg" onclick="ADX.openAd('+a.id+')" aria-label="Зарыг удирдах"><img src="'+esc(img?imgThumb(img):NOIMG)+'" alt="" onerror="'+IMGERR+'" loading="lazy"></button>'+
    '<div class="adx-rowmain">'+
      '<button type="button" class="adx-rowttl" onclick="ADX.openAd('+a.id+')">'+esc(a.title)+'</button>'+
      '<div class="adx-chips">'+stBadges(a)+'</div>'+
      '<div class="adx-rowmeta"><span>#'+a.id+'</span><span>'+esc(a.cat)+'</span><span>'+axIcon("pin")+esc(a.area)+'</span><span>'+axIcon("user")+esc(ownerName(a.owner))+'</span><span>'+axIcon("eye")+' '+a.viewsCount+'</span><span>'+axIcon("clock")+' '+esc(fmtDate(a.created))+'</span></div>'+
    '</div>'+
    '<div class="adx-rowright"><span class="adx-rowprice">'+money(a.price)+'</span>'+
      '<div class="adx-rowact">'+quick+'<a class="adx-b sm" href="listing.html?id='+a.id+'" target="_blank" rel="noopener">Үзэх</a><button type="button" class="adx-b sm pri" onclick="ADX.openAd('+a.id+')">Удирдах</button></div>'+
    '</div>'+
  '</article>';
}

function usersView(){
  const u=ADX.users;
  const cnt={all:u.length,user:u.filter(x=>x.role!=="admin"&&!x.is_blocked).length,admin:u.filter(x=>x.role==="admin").length,blocked:u.filter(x=>x.is_blocked).length};
  const tabs=[["all","Бүгд",cnt.all],["user","Хэрэглэгч",cnt.user],["admin","Админ",cnt.admin],["blocked","Блоклогдсон",cnt.blocked]];
  return '<div class="adx-card">'+
    '<div class="adx-tabs" role="tablist">'+tabs.map(t=>'<button type="button" class="adx-tab'+(ADX.usersFilter===t[0]?" on":"")+'" onclick="ADX.setUsersFilter(\''+t[0]+'\')">'+t[1]+'<span>'+t[2]+'</span></button>').join("")+'</div>'+
    '<div class="adx-toolbar"><div class="adx-search">'+axIcon("search")+'<input class="adx-in" id="usersQ" value="'+esc(ADX.usersQ)+'" placeholder="Нэр, имэйл, ID…" autocomplete="off" oninput="ADX.usersSearch(this.value)"></div></div>'+
    '<div id="usersBox">'+usersListHTML()+'</div>'+
  '</div>';
}
function usersListHTML(){
  const q=ADX.usersQ.trim().toLowerCase(), f=ADX.usersFilter;
  const ac={}; ads.forEach(a=>{if(a.owner){ac[a.owner]=ac[a.owner]||{t:0,live:0};ac[a.owner].t++;if(adLive(a))ac[a.owner].live++}});
  let L=ADX.users.slice();
  if(f==="user")L=L.filter(u=>u.role!=="admin"&&!u.is_blocked);
  else if(f==="admin")L=L.filter(u=>u.role==="admin");
  else if(f==="blocked")L=L.filter(u=>u.is_blocked);
  if(q)L=L.filter(u=>{
    const em=dispEmail(u).toLowerCase();
    return (u.name||"").toLowerCase().includes(q)||em.includes(q)||String(u.id||"").toLowerCase().includes(q);
  });
  if(!L.length)return '<div class="adx-empty">'+axIcon("users")+'<b>Хэрэглэгч олдсонгүй</b><p>Хайлтын үг эсвэл шүүлтээ өөрчилнө үү.</p></div>';
  return '<div class="adx-ulist">'+L.map(u=>{
    const adn=ac[u.id]||{t:0,live:0};
    const self=u.id===me;
    const init=esc(String(u.name||"?").trim().charAt(0).toUpperCase()||"?");
    return '<article class="adx-urow">'+
      '<span class="adx-av lg'+(u.is_blocked?" blk":"")+'">'+init+'</span>'+
      '<div class="adx-umain">'+
        '<div class="adx-utop"><b>'+esc(u.name||"Хэрэглэгч")+'</b>'+(self?'<span class="axb info">Та</span>':"")+(u.role==="admin"?'<span class="axb vip">Админ</span>':"")+(u.is_blocked?'<span class="axb bad">Блоклогдсон</span>':"")+'</div>'+
        '<div class="adx-umeta"><span>'+esc(dispEmail(u))+'</span><span>'+axIcon("clock")+' '+esc(fmtDate(Date.parse(u.created_at)||0)||"—")+'</span><span>'+axIcon("list")+' '+adn.t+' зар</span>'+(adn.live?'<span>'+axIcon("check")+' '+adn.live+' идэвхтэй</span>':"")+'</div>'+
      '</div>'+
      '<div class="adx-uact">'+
        '<button type="button" class="adx-b sm" onclick="ADX.openUser(\''+esc(u.id)+'\')">Дэлгэрэнгүй</button>'+
        (self?"":(u.is_blocked?'<button type="button" class="adx-b sm ok" onclick="ADX.unblockUser(\''+esc(u.id)+'\')">'+axIcon("unlock")+' Блокоос гаргах</button>':(u.role==="admin"?'<button type="button" class="adx-b sm" onclick="ADX.openUser(\''+esc(u.id)+'\')">Эрх удирдах</button>':'<button type="button" class="adx-b sm bad" onclick="ADX.blockUser(\''+esc(u.id)+'\')">'+axIcon("ban")+' Блоклох</button>')))+
      '</div>'+
    '</article>';
  }).join("")+'</div>';
}

function reportsView(){
  const grp={};
  ADX.reports.forEach(r=>{
    const k=Number(r.ad_id); if(!(k>0))return;
    if(!grp[k])grp[k]={count:0,users:new Set(),latest:0};
    grp[k].count++;
    if(r.user_id)grp[k].users.add(r.user_id);
    grp[k].latest=Math.max(grp[k].latest,Date.parse(r.created_at)||0);
  });
  const list=Object.keys(grp).map(k=>({adId:Number(k),count:grp[k].count,users:[...grp[k].users],latest:grp[k].latest})).sort((a,b)=>b.latest-a.latest);
  if(!list.length)return '<div class="adx-empty">'+axIcon("flag")+'<b>Гомдол одоогоор алга</b><p>Хэрэглэгчдийн мэдээлсэн зарууд энд харагдана.</p></div>';
  const totalR=list.reduce((n,g)=>n+g.count,0);
  return '<div class="adx-card">'+
    '<div class="adx-cardhead"><div><h3>Гомдолтой зарууд</h3><p>'+list.length+' зар · нийт '+totalR+' гомдол</p></div><button type="button" class="adx-b sm bad" onclick="ADX.clearAllReports()">'+axIcon("trash")+' Бүх гомдлыг цэвэрлэх</button></div>'+
    '<div class="adx-modlist">'+list.map(g=>{
      const a=adById(g.adId);
      const names=g.users.slice(0,4).map(id=>{const u=userById(id);return u&&u.name?u.name:"Хэрэглэгч"});
      const who=names.length?names.join(", ")+(g.users.length>4?" +"+(g.users.length-4):""):"Зочин";
      if(!a)return '<article class="adx-modcard"><div class="adx-modmain"><h3 style="margin:0">Зар #'+g.adId+' олдсонгүй</h3><div class="adx-modmeta"><span>Гомдол: '+g.count+'</span><span>'+esc(fmtTime(g.latest))+'</span></div><div class="adx-modact"><button type="button" class="adx-b sm ok" onclick="ADX.clearReport('+g.adId+')">Гомдол цэвэрлэх</button></div></div></article>';
      return '<article class="adx-modcard">'+
        '<div class="adx-modmedia"><img src="'+esc(a.images&&a.images[0]?imgThumb(a.images[0]):NOIMG)+'" alt="" onerror="'+IMGERR+'" loading="lazy"></div>'+
        '<div class="adx-modmain">'+
          '<div class="adx-modtop"><h3>'+esc(a.title)+'</h3><span class="axb bad">'+g.count+' гомдол</span></div>'+
          '<div class="adx-chips">'+stBadges(a)+'</div>'+
          '<div class="adx-modmeta"><span>#'+a.id+'</span><span>'+esc(a.cat)+'</span><span>'+axIcon("pin")+esc(a.area)+'</span><span>'+axIcon("user")+esc(ownerName(a.owner))+'</span><span>'+axIcon("clock")+' Сүүлд: '+esc(fmtTime(g.latest))+'</span></div>'+
          '<div class="adx-modmeta"><span>'+axIcon("flag")+' Мэдээлсэн: '+esc(who)+'</span></div>'+
          '<div class="adx-modact">'+
            '<button type="button" class="adx-b sm ok" onclick="ADX.clearReport('+a.id+')">'+axIcon("check")+' Гомдол цэвэрлэх</button>'+
            '<button type="button" class="adx-b sm pri" onclick="ADX.openAd('+a.id+')">'+axIcon("eye")+' Удирдах</button>'+
            (adStatus(a)==="active"?'<button type="button" class="adx-b sm" onclick="ADX.toggleHide('+a.id+')">'+axIcon("eyeoff")+' Нуух</button>':"")+
            '<a class="adx-b sm" href="listing.html?id='+a.id+'" target="_blank" rel="noopener">Үзэх</a>'+
            '<button type="button" class="adx-b sm ghost bad" onclick="ADX.deleteAd('+a.id+')">'+axIcon("trash")+' Устгах</button>'+
          '</div>'+
        '</div>'+
      '</article>';
    }).join("")+'</div>'+
  '</div>';
}

function catsView(){
  const cm={}; ads.forEach(a=>{cm[a.cat]=(cm[a.cat]||0)+1});
  const rows=ADX.cats.map((c,i)=>{
    const subs=c.subs&&typeof c.subs==="object"&&!Array.isArray(c.subs)?c.subs:{};
    const s1=Object.keys(subs); let s2n=0; s1.forEach(k=>{if(Array.isArray(subs[k]))s2n+=subs[k].length});
    return '<article class="adx-crow'+(c.active?"":" offcat")+'">'+
      '<span class="adx-cord">'+(i+1)+'</span>'+
      '<span class="adx-cico">'+esc(c.icon||"📦")+'</span>'+
      '<div class="adx-cmain"><b>'+esc(c.cat)+'</b><small>'+s1.length+' дэд ангилал · '+s2n+' дэд төрөл · '+(cm[c.cat]||0)+' зар</small></div>'+
      (c.active?'<span class="axb ok">Идэвхтэй</span>':'<span class="axb off">Идэвхгүй</span>')+
      '<div class="adx-ract">'+
        '<button type="button" class="adx-b sm icon" title="Дээш" aria-label="Дээш зөөх" data-cat="'+esc(c.cat)+'"'+(i===0?" disabled":"")+' onclick="ADX.catMove(this.dataset.cat,-1)">'+axIcon("up")+'</button>'+
        '<button type="button" class="adx-b sm icon" title="Доош" aria-label="Доош зөөх" data-cat="'+esc(c.cat)+'"'+(i===ADX.cats.length-1?" disabled":"")+' onclick="ADX.catMove(this.dataset.cat,1)">'+axIcon("down")+'</button>'+
        '<button type="button" class="adx-b sm icon" title="'+(c.active?"Идэвхгүй болгох":"Идэвхжүүлэх")+'" aria-label="'+(c.active?"Идэвхгүй болгох":"Идэвхжүүлэх")+'" data-cat="'+esc(c.cat)+'" onclick="ADX.catToggle(this.dataset.cat,'+(c.active?"true":"false")+')">'+axIcon(c.active?"eye":"eyeoff")+'</button>'+
        '<button type="button" class="adx-b sm" data-cat="'+esc(c.cat)+'" onclick="ADX.editCat(this.dataset.cat)">'+axIcon("edit")+' Засах</button>'+
        '<button type="button" class="adx-b sm icon bad" title="Устгах" aria-label="Устгах" data-cat="'+esc(c.cat)+'" onclick="ADX.catDelete(this.dataset.cat)">'+axIcon("trash")+'</button>'+
      '</div>'+
    '</article>';
  }).join("");
  return '<div class="adx-card">'+
    '<div class="adx-cardhead"><div><h3>Ангиллын бүтэц</h3><p>Дарааллыг ↑ ↓ товчоор өөрчилнө. Идэвхгүй ангилал хэрэглэгчдэд харагдахгүй ч хуучин зарууд хэвээр үлдэнэ.</p></div><button type="button" class="adx-b sm pri" onclick="ADX.newCat()">'+axIcon("plus")+' Ангилал нэмэх</button></div>'+
    (ADX.cats.length?'<div class="adx-crows">'+rows+'</div>':'<div class="adx-empty">'+axIcon("tag")+'<b>Ангилал алга</b><p>«Ангилал нэмэх» товчоор эхний ангиллаа үүсгэнэ үү.</p></div>')+
  '</div>';
}

function areasView(){
  const am={}; ads.forEach(a=>{if(a.area)am[a.area]=(am[a.area]||0)+1});
  const rows=ADX.areas.map((ar,i)=>'<article class="adx-arow">'+
    '<span class="adx-cord">'+(i+1)+'</span>'+
    '<span class="adx-pinic">'+axIcon("pin")+'</span>'+
    '<div class="adx-cmain"><b>'+esc(ar.name)+'</b><small>'+(am[ar.name]||0)+' зар'+(ar.active?"":" · идэвхгүй")+'</small></div>'+
    (ar.active?'<span class="axb ok">Идэвхтэй</span>':'<span class="axb off">Идэвхгүй</span>')+
    '<div class="adx-ract">'+
      '<button type="button" class="adx-b sm icon" title="Дээш" aria-label="Дээш зөөх" data-id="'+ar.id+'"'+(i===0?" disabled":"")+' onclick="ADX.areaMove(Number(this.dataset.id),-1)">'+axIcon("up")+'</button>'+
      '<button type="button" class="adx-b sm icon" title="Доош" aria-label="Доош зөөх" data-id="'+ar.id+'"'+(i===ADX.areas.length-1?" disabled":"")+' onclick="ADX.areaMove(Number(this.dataset.id),1)">'+axIcon("down")+'</button>'+
      '<button type="button" class="adx-b sm icon" title="'+(ar.active?"Идэвхгүй болгох":"Идэвхжүүлэх")+'" aria-label="'+(ar.active?"Идэвхгүй болгох":"Идэвхжүүлэх")+'" data-id="'+ar.id+'" onclick="ADX.areaToggle(Number(this.dataset.id),'+(ar.active?"true":"false")+')">'+axIcon(ar.active?"eye":"eyeoff")+'</button>'+
      '<button type="button" class="adx-b sm" data-id="'+ar.id+'" onclick="ADX.areaRename(Number(this.dataset.id))">'+axIcon("edit")+' Нэр солих</button>'+
      '<button type="button" class="adx-b sm icon bad" title="Устгах" aria-label="Устгах" data-id="'+ar.id+'" onclick="ADX.areaDelete(Number(this.dataset.id))">'+axIcon("trash")+'</button>'+
    '</div>'+
  '</article>').join("");
  return '<div class="adx-card">'+
    '<div class="adx-cardhead"><div><h3>Байршлын жагсаалт</h3><p>Зар нэмэх маягтын «Байршил» сонголт эндээс бүрдэнэ. Идэвхтэй байршил хэрэглэгчдэд харагдана.</p></div></div>'+
    '<form class="adx-addform" onsubmit="ADX.areaAdd(event)">'+
      '<input class="adx-in" id="areaNew" maxlength="40" placeholder="Шинэ байршил (жишээ: 9-р хороо, Шинэ байр)" autocomplete="off" oninput="this.classList.remove(\'bad\')">'+
      '<button type="submit" class="adx-b pri">'+axIcon("plus")+' Нэмэх</button>'+
    '</form>'+
    (ADX.areas.length?'<div class="adx-crows">'+rows+'</div>':'<div class="adx-empty">'+axIcon("pin")+'<b>Байршил алга</b><p>Дээрх маягтаар байршил нэмнэ үү.</p></div>')+
  '</div>';
}

function promoImgPrev(){
  const img=ADX.promoImg;
  if(!img)return "";
  return '<div class="pv"><img src="'+esc(imgCard(img))+'" alt="Баннерын зураг" onerror="'+IMGERR+'"><button type="button" class="pvx" onclick="ADX.promoImgDel()" aria-label="Зураг устгах">×</button></div>';
}
function promoView(){
  const F=ads.filter(a=>adLive(a)&&isVipActive(a)).sort(NEW_CMP);
  const cats=ADX.cats.filter(c=>c.active);
  const areas=ADX.areas.filter(a=>a.active).map(a=>a.name);
  return '<div class="adx-card">'+
    '<div class="adx-cardhead"><div><h3>Сурталчилгааны баннерт байршиж буй зарууд</h3><p>Нүүр хуудасны дээд талын эргэлддэг баннерт харагдах зарууд. Төлбөртэй VIP зарууд автоматаар байрлана.</p></div><span class="axb gold">★ '+F.length+' зар</span></div>'+
    (F.length?'<div class="adx-rows">'+F.map(a=>{
      const pv=paidVipActive(a);
      const meta=AD_ST[adStatus(a)]||["—","off"];
      return '<article class="adx-row">'+
        '<button type="button" class="adx-rowimg" style="width:120px" onclick="ADX.openAd('+a.id+')" aria-label="Зарыг удирдах"><img src="'+esc(a.images&&a.images[0]?imgBn(a.images[0]):NOIMG)+'" alt="" onerror="'+IMGERR+'" loading="lazy"></button>'+
        '<div class="adx-rowmain">'+
          '<button type="button" class="adx-rowttl" onclick="ADX.openAd('+a.id+')">'+esc(a.title)+'</button>'+
          '<div class="adx-chips">'+(pv?'<span class="axb vip">⭐ Төлбөртэй VIP</span>':'<span class="axb gold">★ Онцлох</span>')+(a.feat?'<span class="axb gold">Баннер</span>':"")+'<span class="axb '+meta[1]+'">'+esc(meta[0])+'</span></div>'+
          '<div class="adx-rowmeta"><span>#'+a.id+'</span><span>'+esc(a.cat)+'</span><span>'+axIcon("pin")+esc(a.area)+'</span><span>'+(pv?(a.vipUntil?esc(vipLeftTxt(a.vipUntil)):"Байнгын VIP"):"Админаар байршуулсан")+'</span><span>'+axIcon("eye")+' '+a.viewsCount+'</span></div>'+
        '</div>'+
        '<div class="adx-rowright"><span class="adx-rowprice">'+money(a.price)+'</span>'+
          '<div class="adx-rowact">'+
            '<button type="button" class="adx-b sm" onclick="ADX.openAd('+a.id+')">'+axIcon("eye")+' Удирдах</button>'+
            '<a class="adx-b sm" href="listing.html?id='+a.id+'" target="_blank" rel="noopener">Үзэх</a>'+
            '<button type="button" class="adx-b sm bad" onclick="ADX.clearPromo('+a.id+')">'+axIcon("x")+' Хасах</button>'+
          '</div>'+
        '</div>'+
      '</article>';
    }).join("")+'</div>':'<div class="adx-empty sm">'+axIcon("spark")+'<b>Баннерт зар алга</b><p>Доорх маягтаар админ зар нэмэх эсвэл зарын удирдлагаас «Баннерт оруулах» товчийг дарна уу.</p></div>')+
  '</div>'+
  '<div class="adx-card">'+
    '<div class="adx-cardhead"><div><h3>Баннерт зар нэмэх</h3><p>Энд нэмсэн зар шууд нийтлэгдэж, баннерт байрлана. Бүх хэрэглэгчдэд харагдана.</p></div></div>'+
    '<form id="prForm" onsubmit="ADX.promoAdd(event)" novalidate>'+
      '<div class="grid2">'+
        '<div class="f"><label for="prT">Гарчиг *</label><input id="prT" maxlength="70" placeholder="Жишээ: Багануурт шинэ дэлгүүр нээгдлээ" autocomplete="off" oninput="this.classList.remove(\'bad\')"></div>'+
        '<div class="f"><label for="prC">Ангилал *</label><select id="prC" onchange="this.classList.remove(\'bad\')"><option value="">Сонгох</option>'+cats.map(c=>'<option value="'+esc(c.cat)+'">'+esc(c.icon||"📦")+' '+esc(c.cat)+'</option>').join("")+'</select></div>'+
        '<div class="f"><label for="prP">Үнэ (₮) *</label><input id="prP" type="number" inputmode="numeric" min="0" step="1" placeholder="0 = Тохиролцоно" autocomplete="off" oninput="this.classList.remove(\'bad\')"><label class="chk" style="margin-top:6px"><input type="checkbox" id="prNeg" onchange="ADX.promoNegChange(this.checked)"><span>Үнэ тохирно</span></label></div>'+
        '<div class="f"><label for="prA">Байршил *</label><select id="prA" onchange="this.classList.remove(\'bad\')">'+areas.map((x,i)=>'<option'+(i===0?" selected":"")+'>'+esc(x)+'</option>').join("")+'</select></div>'+
        '<div class="f"><label for="prPh">Утас *</label><input id="prPh" type="tel" inputmode="numeric" maxlength="12" placeholder="8 оронтой дугаар" autocomplete="off" oninput="this.classList.remove(\'bad\')"></div>'+
        '<div class="f"><label for="prD">Тайлбар <span class="muted">(заавал биш)</span></label><input id="prD" maxlength="300" placeholder="Товч мэдээлэл" autocomplete="off"></div>'+
        '<div class="f" style="grid-column:1/-1"><label>Баннерын зураг <span class="muted">(заавал биш — өргөн зураг илүү гоё харагдана)</span></label>'+
          '<label class="drop" style="display:flex;align-items:center;gap:10px;cursor:pointer"><strong>Зураг сонгох</strong><span class="muted">15MB хүртэл</span><input type="file" accept="image/*" hidden onchange="ADX.promoImgPick(this)"></label>'+
          '<div id="prPrev" style="margin-top:8px"'+(ADX.promoImg?"":" hidden")+'>'+promoImgPrev()+'</div>'+
        '</div>'+
      '</div>'+
      '<div class="f"><label class="chk"><input type="checkbox" id="prFeat" checked><span>Нүүр хуудасны сурталчилгааны баннерт байршуулах</span></label></div>'+
      '<button class="adx-b pri" type="submit">'+axIcon("plus")+' Админ зар нэмэх</button>'+
    '</form>'+
  '</div>';
}

function planCard(p){
  const perDay=Math.max(1,Number(p.days)||1);
  return '<div class="adx-plan">'+
    '<div class="adx-plan-top"><span class="axb vip">'+esc(String(p.id))+'</span>'+(p.tag?'<span class="axb info">'+esc(String(p.tag))+'</span>':"")+'</div>'+
    '<b class="adx-plan-l">'+esc(String(p.label||p.id))+'</b>'+
    '<div class="adx-plan-p">'+money0(p.price)+'</div>'+
    '<small>'+Number(p.days)+' хоног · өдөрт '+money0(Math.round((Number(p.price)||0)/perDay))+'</small>'+
    '<button type="button" class="adx-b sm" data-id="'+esc(String(p.id))+'" onclick="ADX.editPlan(this.dataset.id)">'+axIcon("edit")+' Засах</button>'+
  '</div>';
}
function txRow(t){
  const isVip=t.type==="vip";
  const meth=t.method?(TOPUP_METHODS[t.method]||t.method):"";
  const sub=[userName(t.userId),fmtTime(t.ts),meth,t.adId?"Зар #"+t.adId:"",t.days?t.days+" хоног":""].filter(Boolean).join(" · ");
  const acts=(!isVip&&t.status==="pending")?'<button type="button" class="adx-b sm ok" onclick="ADX.topup(\''+esc(t.id)+'\',true)">'+axIcon("check")+' Баталгаажуулах</button><button type="button" class="adx-b sm bad" onclick="ADX.topup(\''+esc(t.id)+'\',false)">Цуцлах</button>':"";
  return '<article class="adx-txrow">'+
    '<span class="adx-txic '+(isVip?"vip":"top")+'">'+axIcon(isVip?"crown":"coins")+'</span>'+
    '<div class="adx-txmain"><b>'+esc(t.title||(isVip?"VIP багц":"Хэтэвч цэнэглэх"))+'</b><small>'+esc(sub)+'</small></div>'+
    '<span class="adx-txamt '+(isVip?"minus":"plus")+'">'+(isVip?"−":"+")+money0(t.amount)+'</span>'+
    '<span class="adx-txst">'+payBadge(t.status)+'</span>'+
    (acts?'<div class="adx-txact">'+acts+'</div>':"")+
  '</article>';
}
function payView(){
  const s=ADX.stats||{};
  const txs=ADX.txs;
  const revTotal=s.revenue_total!=null?Number(s.revenue_total):txs.filter(t=>t.type==="vip"&&t.status==="paid").reduce((n,t)=>n+t.amount,0);
  const revMonth=Number(s.revenue_month)||0, revToday=Number(s.revenue_today)||0;
  const pend=txs.filter(t=>t.type==="topup"&&t.status==="pending");
  const pendSum=pend.reduce((n,t)=>n+t.amount,0);
  const walSum=s.wallet_sum!=null?Number(s.wallet_sum):ADX.wallets.reduce((n,w)=>n+(Number(w.balance)||0),0);
  const f=ADX.txFilter;
  let L=txs.slice();
  if(f==="pending")L=L.filter(t=>t.status==="pending");
  else if(f==="topup")L=L.filter(t=>t.type==="topup");
  else if(f==="vip")L=L.filter(t=>t.type==="vip");
  else if(f==="paid")L=L.filter(t=>t.status==="paid");
  else if(f==="cancelled")L=L.filter(t=>t.status==="cancelled");
  const per=12, pages=Math.max(1,Math.ceil(L.length/per));
  if(ADX.txPage>pages)ADX.txPage=pages;
  const page=ADX.txPage, rows=L.slice((page-1)*per,page*per);
  const tcnt={all:txs.length,pending:txs.filter(t=>t.status==="pending").length,topup:txs.filter(t=>t.type==="topup").length,vip:txs.filter(t=>t.type==="vip").length,paid:txs.filter(t=>t.status==="paid").length,cancelled:txs.filter(t=>t.status==="cancelled").length};
  const tabs=[["all","Бүгд",tcnt.all],["pending","Хүлээгдэж буй",tcnt.pending],["topup","Цэнэглэлт",tcnt.topup],["vip","VIP",tcnt.vip],["paid","Амжилттай",tcnt.paid],["cancelled","Цуцлагдсан",tcnt.cancelled]];
  const kpi=(tone,label,val,sub)=>'<div class="adx-kpi '+tone+'" style="cursor:default"><span class="adx-kpi-top"><span class="adx-kpi-l">'+label+'</span></span><b class="adx-kpi-v">'+val+'</b><span class="adx-kpi-s">'+sub+'</span></div>';
  const liveVip=ads.filter(a=>paidVipActive(a)).sort((a,b)=>(a.vipUntil||0)-(b.vipUntil||0));
  const grantAds=ads.filter(a=>a.owner).slice().sort((a,b)=>b.id-a.id);
  return '<div class="adx-kpis k4">'+
      kpi("teal","Нийт орлого",money0(revTotal),"VIP төлбөр")+
      kpi("green","Энэ сар",money0(revMonth),"30 хоногийн орлого")+
      kpi("violet","Өнөөдөр",money0(revToday),"өнөөдрийн орлого")+
      kpi("amber","Хүлээгдэж буй цэнэглэлт",money0(pendSum),pend.length+" гүйлгээ")+
    '</div>'+
    '<div class="adx-card">'+
      '<div class="adx-cardhead"><div><h3>VIP багцууд</h3><p>Хэрэглэгчдэд санал болгох VIP хугацаа, үнэ. Өөрчлөлт шууд хэрэгжинэ.</p></div><button type="button" class="adx-b sm pri" onclick="ADX.newPlan()">'+axIcon("plus")+' Шинэ багц</button></div>'+
      '<div class="adx-plans">'+(ADX.plans.length?ADX.plans.map(planCard).join(""):'<div class="adx-empty sm" style="grid-column:1/-1"><b>VIP багц алга</b></div>')+'</div>'+
    '</div>'+
    '<div class="adx-grid g2">'+
      '<div class="adx-card">'+
        '<div class="adx-cardhead"><div><h3>Зарт VIP олгох</h3><p>Админаар үнэгүй VIP хугацаа олгох</p></div></div>'+
        '<form class="adx-inline" onsubmit="ADX.grantVipForm(event)">'+
          '<select class="adx-in" id="gvAd" aria-label="Зар">'+grantAds.map(a=>'<option value="'+a.id+'">#'+a.id+' · '+esc(a.title)+' · '+esc(ownerName(a.owner))+'</option>').join("")+'</select>'+
          '<input class="adx-in" id="gvDays" type="number" inputmode="numeric" min="1" max="365" step="1" value="30" aria-label="Хоног">'+
          '<button type="submit" class="adx-b pri">'+axIcon("crown")+' VIP олгох</button>'+
        '</form>'+
        '<p class="adx-mnote" style="margin:10px 0 0">VIP зар нүүр хуудасны баннерт автоматаар байрлаж, жагсаалтад түрүүнд гарна.</p>'+
      '</div>'+
      '<div class="adx-card">'+
        '<div class="adx-cardhead"><div><h3>Идэвхтэй VIP</h3><p>'+liveVip.length+' зар</p></div>'+(liveVip.length>8?'<button type="button" class="adx-more" onclick="ADX.goAds(\'vip\')">Бүгдийг харах →</button>':"")+'</div>'+
        (liveVip.length?'<div class="adx-mini">'+liveVip.slice(0,8).map(a=>'<div class="adx-mrow"><img src="'+esc(a.images&&a.images[0]?imgThumb(a.images[0]):NOIMG)+'" alt="" onerror="'+IMGERR+'" loading="lazy"><div class="adx-mmain"><button type="button" class="adx-rowttl" style="font-size:13px" onclick="ADX.openAd('+a.id+')">'+esc(a.title)+'</button><small><span class="axb vip">VIP</span> '+esc(a.vipUntil?vipLeftTxt(a.vipUntil):"Байнгын")+(a.vipPlan?" · "+esc(a.vipPlan):"")+'</small></div></div>').join("")+'</div>':'<div class="adx-empty sm"><b>Идэвхтэй VIP зар алга</b></div>')+
      '</div>'+
    '</div>'+
    '<div class="adx-card">'+
      '<div class="adx-cardhead"><div><h3>Гүйлгээ</h3><p>Хэтэвчний цэнэглэлт, VIP төлбөр'+(pend.length?" · "+pend.length+" цэнэглэлт хүлээж байна":"")+'</p></div><span class="axb off">Хэтэвчний нийт: '+money0(walSum)+'</span></div>'+
      '<div class="adx-tabs" role="tablist">'+tabs.map(t=>'<button type="button" class="adx-tab'+(f===t[0]?" on":"")+'" onclick="ADX.setTxFilter(\''+t[0]+'\')">'+t[1]+'<span>'+t[2]+'</span></button>').join("")+'</div>'+
      (rows.length?'<div class="adx-txlist">'+rows.map(txRow).join("")+'</div>'+pager(L.length,page,pages,per,"ADX.setTxPage"):'<div class="adx-empty sm">'+axIcon("card")+'<b>Гүйлгээ олдсонгүй</b><p>Энэ шүүлтэд тохирох гүйлгээ алга.</p></div>')+
    '</div>';
}

function logsListHTML(){
  const q=ADX.logQ.trim().toLowerCase(), act=ADX.logAct;
  let L=ADX.logs.slice();
  if(act)L=L.filter(l=>l.action===act);
  if(q)L=L.filter(l=>{
    const m=ADX_ACTS[l.action]||[];
    const hay=((l.details||"")+" "+(m[0]||"")+" "+l.action+" "+entityTxt(l)+" "+userName(l.admin_id)).toLowerCase();
    return hay.includes(q);
  });
  const per=20, pages=Math.max(1,Math.ceil(L.length/per));
  if(ADX.logPage>pages)ADX.logPage=pages;
  const page=ADX.logPage, rows=L.slice((page-1)*per,page*per);
  if(!L.length)return '<div class="adx-empty">'+axIcon("history")+'<b>Үйлдэл олдсонгүй</b><p>Шүүлт эсвэл хайлтын үгээ өөрчилнө үү.</p></div>';
  return '<div class="adx-loglist">'+rows.map(l=>{
    const m=ADX_ACTS[l.action]||[l.action,"info"];
    const ts=Date.parse(l.created_at)||0;
    return '<div class="adx-logrow"><span class="adx-logdot '+m[1]+'"></span><div class="adx-logmain">'+
      '<div class="adx-logtop"><span class="axb '+m[1]+'">'+esc(m[0])+'</span><span class="adx-logent">'+esc(entityTxt(l))+' · '+esc(userName(l.admin_id))+'</span><time title="'+esc(fmtTime(ts))+'">'+esc(timeAgo(ts))+'</time></div>'+
      '<div class="adx-logdet">'+esc(l.details||"—")+'</div>'+
    '</div></div>';
  }).join("")+'</div>'+pager(L.length,page,pages,per,"ADX.logPageSet");
}
function logsView(){
  const opts=Object.keys(ADX_ACTS).map(k=>({k,l:ADX_ACTS[k][0]})).sort((a,b)=>a.l.localeCompare(b.l,"mn"));
  return '<div class="adx-card">'+
    '<div class="adx-toolbar">'+
      '<div class="adx-search">'+axIcon("search")+'<input class="adx-in" id="logsQ" value="'+esc(ADX.logQ)+'" placeholder="Тайлбар, зар, хэрэглэгч…" autocomplete="off" oninput="ADX.logsSearch(this.value)"></div>'+
      '<select class="adx-in" aria-label="Үйлдлийн төрөл" onchange="ADX.setLogAct(this.value)"><option value="">Бүх үйлдэл</option>'+opts.map(o=>'<option value="'+o.k+'"'+(ADX.logAct===o.k?" selected":"")+'>'+esc(o.l)+'</option>').join("")+'</select>'+
      '<span class="adx-spacer"></span><span class="adx-mnote" style="margin:0">Сүүлийн '+ADX.logs.length+' үйлдэл</span>'+
    '</div>'+
    '<div id="logsBox">'+logsListHTML()+'</div>'+
  '</div>';
}

function settingsView(){
  const st=ADX.settings, modOn=st.moderation==="on", demoOn=st.demo_payments==="on";
  const card=(key,on,icon,title,desc)=>'<div class="adx-setcard">'+
    '<div class="adx-setico">'+axIcon(icon)+'</div>'+
    '<div class="adx-setmain"><h3>'+title+'</h3><p>'+desc+'</p><span class="axb '+(on?"ok":"off")+'">'+(on?"Асаалттай":"Унтраалттай")+'</span></div>'+
    '<button type="button" class="adx-sw'+(on?" on":"")+'" role="switch" aria-checked="'+(on?"true":"false")+'" aria-label="'+esc(title)+'" onclick="ADX.toggleSetting(\''+key+'\')"><span></span></button>'+
  '</div>';
  return '<div class="adx-card">'+
    '<div class="adx-cardhead"><div><h3>Системийн тохиргоо</h3><p>Өөрчлөлт бүр серверт хадгалагдаж, үйлдлийн түүхэд бичигдэнэ.</p></div></div>'+
    '<div class="adx-setlist">'+
      card("moderation",modOn,"shield","Зар шалгах (модераци)","Асаалттай үед хэрэглэгчийн шинэ зар «Хяналт хүлээж байна» төлөвтэй орж, таны баталгаажуулалтын дараа нийтэд харагдана. Унтраалттай үед зар шууд нийтлэгдэнэ.")+
      card("demo_payments",demoOn,"card","Демо төлбөр","Асаалттай үед хэрэглэгч хэтэвчний цэнэглэлтээ өөрөө баталгаажуулж чадна (туршилтын горим). Унтраалттай үед цэнэглэлтийг зөвхөн админ баталгаажуулна.")+
    '</div>'+
  '</div>'+
  '<div class="adx-grid g2">'+
    '<div class="adx-card">'+
      '<div class="adx-cardhead"><div><h3>Системийн мэдээлэл</h3><p>Одоогийн өгөгдлийн товч</p></div></div>'+
      '<div class="adx-infogrid">'+
        '<div class="adx-inforow"><small>Өгөгдлийн сан</small><b>Supabase PostgreSQL</b></div>'+
        '<div class="adx-inforow"><small>Админ</small><b>'+esc((user&&user.name)||"Админ")+'</b></div>'+
        '<div class="adx-inforow"><small>Нийт зар</small><b>'+ads.length+'</b></div>'+
        '<div class="adx-inforow"><small>Ангилал</small><b>'+ADX.cats.filter(c=>c.active).length+' / '+ADX.cats.length+' идэвхтэй</b></div>'+
        '<div class="adx-inforow"><small>Байршил</small><b>'+ADX.areas.filter(a=>a.active).length+' / '+ADX.areas.length+' идэвхтэй</b></div>'+
        '<div class="adx-inforow"><small>VIP багц</small><b>'+ADX.plans.length+'</b></div>'+
        '<div class="adx-inforow"><small>Хэрэглэгч</small><b>'+ADX.users.length+'</b></div>'+
        '<div class="adx-inforow"><small>Үйлдлийн бүртгэл</small><b>'+ADX.logs.length+' бичлэг</b></div>'+
      '</div>'+
    '</div>'+
    '<div class="adx-card">'+
      '<div class="adx-cardhead"><div><h3>Аюулгүй байдал</h3><p>Хандалтын хяналт</p></div></div>'+
      '<div class="adx-setcard" style="box-shadow:none">'+
        '<div class="adx-setico">'+axIcon("shielduser")+'</div>'+
        '<div class="adx-setmain"><h3>RLS ба админ эрхийн хамгаалалт</h3>'+
        '<p style="margin:0">Бүх мэдээлэл Supabase Row-Level Security-ээр хамгаалагдсан. Зар батлах, хэрэглэгч блоклох, ангилал, байршил өөрчлөх зэрэг үйлдэл бүр серверт админ эрхийн шалгалттайгаар гүйцэтгэгдэж, admin_logs хүснэгтэд бүртгэгддэг. Админ эрх зөвхөн энэ самбараас олгогдоно.</p></div>'+
      '</div>'+
    '</div>'+
  '</div>';
}

/* =====================================================================
   MODAL CONTENT
   ===================================================================== */
function adModalHTML(a){
  const st=adStatus(a), pv=paidVipActive(a), owner=userById(a.owner);
  const modBy=a.moderatedBy?userById(a.moderatedBy):null;
  const img=a.images&&a.images[0];
  const canMod=st==="pending"||st==="revision"||st==="rejected";
  const ownerTxt=a.owner?(a.owner===me?"Та":((owner&&owner.name)||"Хэрэглэгч")):"—";
  const ownerCell=a.owner?(a.owner!==me&&owner?'<a href="#" onclick="ADX.openUser(\''+esc(a.owner)+'\');return false">'+esc(ownerTxt)+'</a>':esc(ownerTxt)):"—";
  const kv=[
    ["ID","#"+a.id],
    ["Үнэ",money(a.price)],
    ["Ангилал",esc(a.cat)+(a.sub?" · "+esc(a.sub):"")+(a.sub2?" · "+esc(a.sub2):"")],
    ["Байршил",esc(a.area)],
    ["Утас",esc(fmtPhoneRaw(a.phone))],
    ["Худалдагч",esc(a.seller||"—")],
    ["Эзэн",ownerCell],
    ["Үзэлт",String(a.viewsCount||0)],
    ["Нэмсэн",esc(fmtTime(a.created))],
    ["Шинэчилсэн",esc(fmtTime(a.bumpedAt||a.created))],
    ["Дуусах",a.expiresAt?esc(fmtDate(a.expiresAt))+(adExpired(a)?" (дууссан)":""):"—"],
    ["VIP",pv?(a.vipUntil?"Идэвхтэй · "+esc(vipLeftTxt(a.vipUntil))+(a.vipPlan?" · "+esc(a.vipPlan):""):"Идэвхтэй"):(a.vip?"Дууссан":"—")],
    ["Баннер",a.feat?("Тийм"+(a.featAt?" · "+esc(fmtDate(a.featAt)):"")):"Үгүй"],
    ["Хянасан",a.moderatedAt?((esc(modBy&&modBy.name?modBy.name:"Админ"))+" · "+esc(fmtTime(a.moderatedAt))):"—"]
  ].map(x=>'<div><span>'+esc(x[0])+':</span><b>'+x[1]+'</b></div>').join("");
  return '<div class="adx-adm-top">'+
    '<img class="adx-adm-img" src="'+esc(img?imgCard(img):NOIMG)+'" alt="" onerror="'+IMGERR+'">'+
    '<div class="adx-adm-info">'+
      '<h3>'+esc(a.title)+'</h3>'+
      '<div class="adx-chips">'+stBadges(a)+'</div>'+
      '<div class="adx-price">'+money(a.price)+'</div>'+
      '<div class="adx-kv">'+kv+'</div>'+
    '</div>'+
  '</div>'+
  (a.modNote?'<div class="adx-modnote" style="margin-top:12px"><b>Админы тэмдэглэл:</b> '+esc(a.modNote)+'</div>':"")+
  (a.desc?'<div class="adx-adm-desc">'+esc(a.desc)+'</div>':"")+
  (canMod?'<div class="adx-sec"><div class="adx-sec-h">Зар хяналт</div><div class="adx-btns">'+
    '<button type="button" class="adx-b ok" onclick="ADX.moderate('+a.id+',\'approve\')">'+axIcon("check")+' Батлах</button>'+
    '<button type="button" class="adx-b warn" onclick="ADX.moderate('+a.id+',\'revision\')">'+axIcon("edit")+' Засвар шаардах</button>'+
    '<button type="button" class="adx-b bad" onclick="ADX.moderate('+a.id+',\'reject\')">'+axIcon("xcirc")+' Татгалзах</button>'+
  '</div></div>':"")+
  '<div class="adx-sec"><div class="adx-sec-h">Нийтлэл ба баннер</div><div class="adx-btns">'+
    (st==="active"?'<button type="button" class="adx-b" onclick="ADX.toggleHide('+a.id+')">'+axIcon("eyeoff")+' Нуух</button>':"")+
    (st==="hidden"?'<button type="button" class="adx-b ok" onclick="ADX.toggleHide('+a.id+')">'+axIcon("eye")+' Нийтлэх</button>':"")+
    (a.feat?'<button type="button" class="adx-b" onclick="ADX.setFeatured('+a.id+',false)">'+axIcon("spark")+' Баннераас хасах</button>':'<button type="button" class="adx-b" onclick="ADX.setFeatured('+a.id+',true)">'+axIcon("spark")+' Баннерт оруулах</button>')+
    ((a.feat||a.vip)?'<button type="button" class="adx-b ghost bad" onclick="ADX.clearPromo('+a.id+')">'+axIcon("xcirc")+' '+(pv?"VIP + баннер цуцлах":"Промо цуцлах")+'</button>':"")+
  '</div></div>'+
  '<div class="adx-sec"><div class="adx-sec-h">VIP</div>'+
    (pv?'<p class="adx-mnote" style="margin-bottom:8px">Одоогийн VIP: '+(a.vipUntil?esc(vipLeftTxt(a.vipUntil)):"байнгын")+(a.vipPlan?" · багц: "+esc(a.vipPlan):"")+(a.vipSince?" · эхэлсэн: "+esc(fmtDate(a.vipSince)):"")+'</p>':"")+
    '<div class="adx-btns"><input class="adx-in" id="adVipDays" type="number" inputmode="numeric" min="1" max="365" step="1" value="30" aria-label="Хоног"><button type="button" class="adx-b" onclick="ADX.grantVip('+a.id+')">'+axIcon("crown")+' VIP олгох</button></div>'+
  '</div>'+
  '<div class="adx-sec"><div class="adx-btns">'+
    '<button type="button" class="adx-b pri" onclick="ADX.openAdEdit('+a.id+')">'+axIcon("edit")+' Засах</button>'+
    '<a class="adx-b" href="listing.html?id='+a.id+'" target="_blank" rel="noopener">'+axIcon("ext")+' Сайт дээр үзэх</a>'+
    '<span class="adx-spacer"></span>'+
    '<button type="button" class="adx-b ghost bad" onclick="ADX.deleteAd('+a.id+')">'+axIcon("trash")+' Устгах</button>'+
  '</div></div>';
}
function adEditHTML(a){
  const cats=ADX.cats.slice();
  if(!cats.some(c=>c.cat===a.cat))cats.push({cat:a.cat,icon:"📦",subs:{}});
  const areas=ADX.areas.filter(x=>x.active).map(x=>x.name);
  if(a.area&&!areas.includes(a.area))areas.push(a.area);
  const cc=ADX.cats.find(c=>c.cat===a.cat);
  const subsList=(cc&&cc.subs&&typeof cc.subs==="object"&&!Array.isArray(cc.subs))?Object.keys(cc.subs):[];
  const inp=(id,label,val,extra)=>'<div class="f"><label for="'+id+'">'+label+'</label><input id="'+id+'" value="'+esc(val)+'" autocomplete="off" oninput="this.classList.remove(\'bad\')" '+(extra||"")+'></div>';
  return '<form id="adxAdForm" onsubmit="ADX.saveAdEdit(event)" novalidate>'+
    '<div class="grid2">'+
      '<div class="f" style="grid-column:1/-1"><label for="eTitle">Гарчиг *</label><input id="eTitle" maxlength="120" value="'+esc(a.title)+'" data-focus autocomplete="off" oninput="this.classList.remove(\'bad\')"></div>'+
      '<div class="f"><label for="ePrice">Үнэ (₮) *</label><input id="ePrice" type="number" inputmode="numeric" min="0" step="1" value="'+Number(a.price||0)+'" autocomplete="off" oninput="this.classList.remove(\'bad\')"></div>'+
      '<div class="f"><label for="ePhone">Утас *</label><input id="ePhone" type="tel" inputmode="numeric" maxlength="12" value="'+esc(a.phone||"")+'" autocomplete="off" oninput="this.classList.remove(\'bad\')"></div>'+
      '<div class="f"><label for="eCat">Ангилал *</label><select id="eCat" onchange="ADX.editCatChanged(this.value)">'+cats.map(c=>'<option value="'+esc(c.cat)+'"'+(c.cat===a.cat?" selected":"")+'>'+esc(c.icon||"📦")+' '+esc(c.cat)+'</option>').join("")+'</select></div>'+
      '<div class="f"><label for="eArea">Байршил *</label><select id="eArea" onchange="this.classList.remove(\'bad\')">'+areas.map(x=>'<option'+(x===a.area?" selected":"")+'>'+esc(x)+'</option>').join("")+'</select></div>'+
      '<div class="f"><label for="eSub">Дэд ангилал</label><input id="eSub" list="eSubList" maxlength="60" value="'+esc(a.sub||"")+'" autocomplete="off"><datalist id="eSubList">'+subsList.map(s=>'<option value="'+esc(s)+'">').join("")+'</datalist></div>'+
      inp("eSub2","Дэд төрөл",a.sub2||"",'maxlength="60"')+
      inp("eSeller","Худалдагч",a.seller||"",'maxlength="40"')+
      inp("eTag","Шошго",a.tag||"Шинэ",'maxlength="20"')+
      '<div class="f" style="grid-column:1/-1"><label for="eDesc">Тайлбар</label><textarea id="eDesc" maxlength="2000" rows="4" oninput="this.classList.remove(\'bad\')">'+esc(a.desc||"")+'</textarea></div>'+
    '</div>'+
    '<div class="f"><label>Зураг <span class="muted">(хамгийн ихдээ 8)</span></label><div id="eImgs" class="adx-imgs"></div>'+
      '<label class="adx-b sm" style="margin-top:8px;display:inline-flex;cursor:pointer">'+axIcon("plus")+' Зураг нэмэх<input type="file" accept="image/*" hidden onchange="ADX.editImgPick(this)"></label>'+
    '</div>'+
    '<div class="adx-mact"><button type="button" class="adx-b" onclick="ADX.openAd('+a.id+')">← Буцах</button><button type="submit" class="adx-b pri">'+axIcon("check")+' Хадгалах</button></div>'+
  '</form>';
}
function renderEditImgs(){
  const box=$("eImgs"); if(!box)return;
  box.innerHTML=ADX.editImgs.length?ADX.editImgs.map((u,i)=>'<div class="adx-img"><img src="'+esc(imgCard(u))+'" alt="Зураг '+(i+1)+'" onerror="'+IMGERR+'"><button type="button" class="adx-imgx" onclick="ADX.editImgDel('+i+')" aria-label="Зураг хасах">'+axIcon("x")+'</button></div>').join(""):'<p class="adx-mnote" style="margin:0">Зураг байхгүй байна. Зар зураггүй хэвээр хадгалагдана.</p>';
}
function userModalHTML(u){
  const ua=ads.filter(a=>a.owner===u.id);
  const live=ua.filter(adLive).length, pend=ua.filter(a=>adStatus(a)==="pending").length;
  const wal=ADX.wallets.find(w=>w.user_id===u.id);
  const bal=wal?Number(wal.balance)||0:0;
  const txs=ADX.txs.filter(t=>t.userId===u.id);
  const paidSum=txs.filter(t=>t.status==="paid").reduce((n,t)=>n+t.amount,0);
  const self=u.id===me, isAdm=u.role==="admin";
  const init=esc(String(u.name||"?").trim().charAt(0).toUpperCase()||"?");
  const recent=ua.slice().sort((a,b)=>b.id-a.id).slice(0,4);
  return '<div class="adx-user-top">'+
    '<span class="adx-av lg'+(u.is_blocked?" blk":"")+'">'+init+'</span>'+
    '<div class="adx-umain">'+
      '<div class="adx-user-name">'+esc(u.name||"Хэрэглэгч")+'</div>'+
      '<div class="adx-chips" style="margin-top:4px">'+(self?'<span class="axb info">Та</span>':"")+(isAdm?'<span class="axb vip">Админ</span>':'<span class="axb off">Хэрэглэгч</span>')+(u.is_blocked?'<span class="axb bad">Блоклогдсон</span>':'<span class="axb ok">Идэвхтэй</span>')+'</div>'+
      '<div class="adx-user-email" style="margin-top:4px">'+esc(dispEmail(u))+'</div>'+
    '</div>'+
  '</div>'+
  (u.is_blocked?'<div class="adx-blockbox"><b>Блоклогдсон:</b> '+(u.blocked_at?esc(fmtTime(Date.parse(u.blocked_at)||0)):"—")+(u.blocked_reason?" · Шалтгаан: "+esc(u.blocked_reason):"")+'</div>':"")+
  '<div class="adx-kv" style="margin-bottom:4px"><div><span>ID:</span><b style="font-family:monospace;font-size:11px">'+esc(u.id)+'</b></div><div><span>Бүртгүүлсэн:</span><b>'+esc(fmtTime(Date.parse(u.created_at)||0)||"—")+'</b></div></div>'+
  '<div class="adx-ugrid">'+
    '<div class="adx-ustat"><small>Нийт зар</small><b>'+ua.length+'</b></div>'+
    '<div class="adx-ustat"><small>Идэвхтэй зар</small><b>'+live+'</b></div>'+
    '<div class="adx-ustat"><small>Хяналт хүлээж буй</small><b>'+pend+'</b></div>'+
    '<div class="adx-ustat"><small>Хэтэвч</small><b>'+money0(bal)+'</b></div>'+
    '<div class="adx-ustat"><small>Төлсөн дүн</small><b>'+money0(paidSum)+'</b></div>'+
  '</div>'+
  (recent.length?'<div class="adx-sec-h">Сүүлийн зарууд</div><div class="adx-mini" style="margin-bottom:12px">'+recent.map(a=>{const m=AD_ST[adStatus(a)]||["—","off"];return '<div class="adx-mrow"><div class="adx-mmain"><button type="button" class="adx-rowttl" style="font-size:13px" onclick="ADX.openAd('+a.id+')">'+esc(a.title)+'</button><small>'+esc(fmtDate(a.created))+' · '+money(a.price)+'</small></div><div class="adx-mact"><span class="axb '+m[1]+'">'+esc(m[0])+'</span></div></div>'}).join("")+'</div>':"")+
  '<div class="adx-btns">'+
    (!u.is_blocked&&!isAdm&&!self?'<button type="button" class="adx-b bad" onclick="ADX.blockUser(\''+esc(u.id)+'\')">'+axIcon("ban")+' Блоклох</button>':"")+
    (u.is_blocked?'<button type="button" class="adx-b ok" onclick="ADX.unblockUser(\''+esc(u.id)+'\')">'+axIcon("unlock")+' Блокоос гаргах</button>':"")+
    (self?'<span class="adx-mnote" style="margin:0">Өөрийн эрхээ өөрчлөх боломжгүй.</span>':(isAdm?'<button type="button" class="adx-b warn" onclick="ADX.setRole(\''+esc(u.id)+'\',\'user\')">'+axIcon("shield")+' Админ эрх хасах</button>':'<button type="button" class="adx-b" onclick="ADX.setRole(\''+esc(u.id)+'\',\'admin\')">'+axIcon("shield")+' Админ болгох</button>'))+
    '<button type="button" class="adx-b" onclick="ADX.userAds(\''+esc(u.id)+'\')">'+axIcon("list")+' Заруудыг харах</button>'+
    '<span class="adx-spacer"></span>'+
    '<button type="button" class="adx-b" onclick="ADX.closeModal()">Хаах</button>'+
  '</div>'+
  (isAdm&&!self?'<p class="adx-mnote" style="margin:10px 0 0">Админ эрхтэй хэрэглэгчийг шууд блоклох боломжгүй — эхлээд админ эрхийг нь хасна уу.</p>':"");
}
function blockModalHTML(u){
  const presets=["Спам, давхар зар","Хуурамч мэдээлэл","Хууль бус агуулга","Бусдыг доромжилсон","Олон удаа зөрчил гаргасан"];
  const init=esc(String(u.name||"?").trim().charAt(0).toUpperCase()||"?");
  return '<div class="adx-notead"><span class="adx-av">'+init+'</span><div style="min-width:0"><b>'+esc(u.name||"Хэрэглэгч")+'</b><small>'+esc(dispEmail(u))+'</small></div></div>'+
    '<p class="adx-mnote">Блоклогдсон хэрэглэгч зар нэмэх, засах, мессеж бичих боломжгүй болох бөгөөд идэвхтэй зарууд автоматаар нуугдана. Дараа нь «Блокоос гаргах» товчоор сэргээж болно.</p>'+
    '<div class="f"><label for="blkReason">Шалтгаан <span class="muted">(заавал биш)</span></label>'+
      '<div class="adx-presets">'+presets.map(p=>'<button type="button" class="adx-chip" data-p="'+esc(p)+'" onclick="ADX.pickPreset(this,\'blkReason\')">'+esc(p)+'</button>').join("")+'</div>'+
      '<textarea id="blkReason" maxlength="200" rows="2" placeholder="Хэрэглэгчид харагдах тайлбар" data-focus></textarea>'+
    '</div>'+
    '<div class="adx-mact"><button type="button" class="adx-b" onclick="ADX.openUser(\''+esc(u.id)+'\')">Цуцлах</button><button type="button" class="adx-b bad" onclick="ADX.saveBlock(\''+esc(u.id)+'\')">'+axIcon("ban")+' Блоклох</button></div>';
}
function noteModalHTML(a,action){
  const presets=action==="reject"
    ?["Хуурамч, төөрөгдүүлсэн зар","Хууль бус бараа, үйлчилгээ","Давхардсан зар","Буруу ангилал, байршил","Зураг, тайлбар тохирохгүй байна","Холбоо барих мэдээлэл буруу"]
    :["Зураг тод бус, чанар муу","Тайлбар хэт богино, дутуу","Үнэ, нөхцөл тодорхойгүй","Ангилал, байршил буруу","Хориглосон агуулга байна","Мэдээллийг бүрэн нөхнө үү"];
  return '<div class="adx-notead"><img src="'+esc(a.images&&a.images[0]?imgThumb(a.images[0]):NOIMG)+'" alt="" onerror="'+IMGERR+'"><div style="min-width:0"><b>'+esc(a.title)+'</b><small>#'+a.id+' · '+esc(a.cat)+' · '+esc(money(a.price))+'</small></div></div>'+
    '<p class="adx-mnote">'+(action==="reject"?"Татгалзсан шалтгаан заавал бичих ёстой бөгөөд зар эзэнд мэдэгдэл хэлбэрээр харагдана.":"Засварын шаардлага заавал бичих ёстой бөгөөд зар эзэн засаад дахин хяналтад илгээх боломжтой.")+'</p>'+
    '<div class="f"><label for="noteText">'+(action==="reject"?"Татгалзах шалтгаан *":"Засварын шаардлага *")+'</label>'+
      '<div class="adx-presets">'+presets.map(p=>'<button type="button" class="adx-chip" data-p="'+esc(p)+'" onclick="ADX.pickPreset(this,\'noteText\')">'+esc(p)+'</button>').join("")+'</div>'+
      '<textarea id="noteText" maxlength="300" rows="3" placeholder="Тодорхой бичнэ үү (300 тэмдэгт хүртэл)" data-focus oninput="this.classList.remove(\'bad\')"></textarea>'+
    '</div>'+
    '<div class="adx-mact"><button type="button" class="adx-b" onclick="ADX.noteCancel()">Цуцлах</button><button type="button" class="adx-b '+(action==="reject"?"bad":"warn")+'" onclick="ADX.submitNote()">'+(action==="reject"?axIcon("xcirc")+" Татгалзах":axIcon("edit")+" Засвар шаардах")+'</button></div>';
}
function shopNoteModalHTML(s){
  const closing=s.status==="active";
  const presets=["Дэлгүүрийн нэр, утас буруу","Хуурамч дэлгүүр байна","Хууль бус бараа зарж байна","Тайлбар, мэдээлэл хангалтгүй","Үйлчилгээний нөхцөл зөрчсөн"];
  return '<div class="adx-notead"><span class="adx-av">'+axIcon("store")+'</span><div style="min-width:0"><b>'+esc(s.name)+'</b><small>#'+s.id+' · '+esc(fmtPhoneRaw(normPhone(s.phone)))+' · '+esc(s.area||"Багануур")+'</small></div></div>'+
    '<p class="adx-mnote">'+(closing?"Дэлгүүр хаагдаж «Дэлгүүр» хэсгээс нуугдана. Шалтгаан заавал бичих бөгөөд эзэнд мэдэгдэл хэлбэрээр харагдана.":"Татгалзсан шалтгаан заавал бичих ёстой бөгөөд эзэн мэдээллээ засаад дахин хяналтад илгээх боломжтой.")+'</p>'+
    '<div class="f"><label for="shopNoteText">'+(closing?"Хаах шалтгаан *":"Татгалзах шалтгаан *")+'</label>'+
      '<div class="adx-presets">'+presets.map(p=>'<button type="button" class="adx-chip" data-p="'+esc(p)+'" onclick="ADX.pickPreset(this,\'shopNoteText\')">'+esc(p)+'</button>').join("")+'</div>'+
      '<textarea id="shopNoteText" maxlength="300" rows="3" placeholder="Тодорхой бичнэ үү (300 тэмдэгт хүртэл)" data-focus oninput="this.classList.remove(\'bad\')"></textarea>'+
    '</div>'+
    '<div class="adx-mact"><button type="button" class="adx-b" onclick="ADX.shopNoteCancel()">Цуцлах</button><button type="button" class="adx-b bad" onclick="ADX.submitShopNote()">'+(closing?axIcon("ban")+" Хаах":axIcon("xcirc")+" Татгалзах")+'</button></div>';
}
function catNewHTML(){
  return '<div class="f"><label for="catNewName">Ангиллын нэр *</label><input id="catNewName" maxlength="40" placeholder="Жишээ: Цахилгаан бараа" autocomplete="off" data-focus oninput="this.classList.remove(\'bad\')"></div>'+
    '<div class="f"><label for="catNewIcon">Дүрс (emoji)</label><input id="catNewIcon" maxlength="8" value="📦"><div class="adx-sug">'+CAT_EMOJI.map(e=>'<button type="button" onclick="ADX.newCatIcon(this.textContent)">'+e+'</button>').join("")+'</div></div>'+
    '<div class="adx-mnote">Ангилал нэмэгдсэний дараа «Засах» цонхоор дэд ангилал, дэд төрлүүдийг нэмж болно.</div>'+
    '<div class="adx-mact"><button type="button" class="adx-b" onclick="ADX.closeModal()">Цуцлах</button><button type="button" class="adx-b pri" onclick="ADX.saveNewCat()">'+axIcon("plus")+' Нэмэх</button></div>';
}
function catSubsHTML(){
  const cd=ADX.cd; if(!cd)return "";
  if(!cd.subs.length)return '<p class="adx-mnote" style="margin:0 0 6px">Дэд ангилал байхгүй байна.</p>';
  return cd.subs.map((s,i)=>'<div class="adx-catsub">'+
    '<input class="adx-in" maxlength="60" placeholder="Дэд ангилал" value="'+esc(s.sub)+'" oninput="ADX.cdSub('+i+',this.value)">'+
    '<input class="adx-in" placeholder="Дэд төрлүүд (таслалаар)" value="'+esc(s.sub2)+'" oninput="ADX.cdSub2('+i+',this.value)">'+
    '<button type="button" class="adx-b sm icon bad" title="Хасах" aria-label="Хасах" onclick="ADX.cdDelSub('+i+')">'+axIcon("x")+'</button></div>').join("");
}
function catEditHTML(){
  const cd=ADX.cd; if(!cd)return "";
  return '<div class="f"><label for="catName">Ангиллын нэр *</label><input id="catName" maxlength="40" value="'+esc(cd.name)+'" data-focus autocomplete="off" oninput="this.classList.remove(\'bad\');ADX.cdSet(\'name\',this.value)"></div>'+
    '<div class="f"><label for="catIcon">Дүрс (emoji)</label><input id="catIcon" maxlength="8" value="'+esc(cd.icon)+'" autocomplete="off" oninput="ADX.cdSet(\'icon\',this.value)"><div class="adx-sug">'+CAT_EMOJI.map(e=>'<button type="button" onclick="ADX.cdIcon(\''+e+'\')">'+e+'</button>').join("")+'</div></div>'+
    '<div class="f"><label>Дэд ангилал, дэд төрөл</label><div id="catSubs">'+catSubsHTML()+'</div>'+
      '<button type="button" class="adx-b sm" onclick="ADX.cdAddSub()">'+axIcon("plus")+' Дэд ангилал нэмэх</button>'+
      '<p class="adx-mnote" style="margin:8px 0 0">Дэд төрлүүдийг таслалаар (,) тусгаарлана. Хоосон орхивол зөвхөн дэд ангилал болно.</p></div>'+
    '<div class="f"><label class="chk"><input type="checkbox" id="catActive"'+(cd.active?" checked":"")+' onchange="ADX.cdSet(\'active\',this.checked)"><span>Идэвхтэй (хэрэглэгчдэд харагдана)</span></label></div>'+
    '<div class="adx-mnote">Ангиллын нэрийг сольвол энэ ангилалд байгаа бүх зар автоматаар шинэ нэр рүү шилжинэ.</div>'+
    '<div class="adx-mact"><button type="button" class="adx-b" onclick="ADX.closeModal()">Цуцлах</button><button type="button" class="adx-b pri" onclick="ADX.saveCat()">'+axIcon("check")+' Хадгалах</button></div>';
}
function areaRenameHTML(ar){
  return '<div class="f"><label for="areaName">Байршлын нэр *</label><input id="areaName" maxlength="40" value="'+esc(ar.name)+'" data-focus autocomplete="off" oninput="this.classList.remove(\'bad\')"></div>'+
    '<div class="adx-mnote">Нэр солиход энэ байршилд бүртгэлтэй бүх зар, дэлгүүрийн хаяг автоматаар шинэчлэгдэнэ.</div>'+
    '<div class="adx-mact"><button type="button" class="adx-b" onclick="ADX.closeModal()">Цуцлах</button><button type="button" class="adx-b pri" onclick="ADX.saveAreaRename()">'+axIcon("check")+' Хадгалах</button></div>';
}
function planHTML(){
  const m=ADX.modal;
  const p=m&&m.isNew?{id:"",days:30,price:12000,label:"30 хоног",tag:""}:(ADX.plans.find(x=>m&&x.id===m.id)||{id:"",days:30,price:0,label:"",tag:""});
  return '<div class="grid2">'+
    '<div class="f"><label for="plId">Багцын ID *</label><input id="plId" maxlength="16" value="'+esc(String(p.id||""))+'" placeholder="жишээ: d30" autocomplete="off" oninput="this.classList.remove(\'bad\')"'+(m&&m.isNew?" data-focus":"")+'><p class="adx-mnote" style="margin:4px 0 0">Зөвхөн латин жижиг үсэг, тоо, доогуур зураас (a-z, 0-9, _)</p></div>'+
    '<div class="f"><label for="plLabel">Нэр *</label><input id="plLabel" maxlength="30" value="'+esc(String(p.label||""))+'" placeholder="жишээ: 30 хоног" autocomplete="off" oninput="this.classList.remove(\'bad\')"></div>'+
    '<div class="f"><label for="plDays">Хоног *</label><input id="plDays" type="number" inputmode="numeric" min="1" max="365" step="1" value="'+(Number(p.days)||30)+'" autocomplete="off" oninput="this.classList.remove(\'bad\')"></div>'+
    '<div class="f"><label for="plPrice">Үнэ (₮) *</label><input id="plPrice" type="number" inputmode="numeric" min="0" step="1" value="'+(Number(p.price)||0)+'" autocomplete="off" oninput="this.classList.remove(\'bad\')"></div>'+
    '<div class="f" style="grid-column:1/-1"><label for="plTag">Шошго <span class="muted">(заавал биш)</span></label><input id="plTag" maxlength="30" value="'+esc(String(p.tag||""))+'" placeholder="Жишээ: Хэмнэлттэй" autocomplete="off"></div>'+
  '</div>'+
  '<div class="adx-mact"><button type="button" class="adx-b" onclick="ADX.closeModal()">Цуцлах</button><button type="button" class="adx-b pri" onclick="ADX.savePlan()">'+axIcon("check")+' Хадгалах</button></div>';
}

/* =====================================================================
   ACTIONS
   ===================================================================== */
ADX.dashMetricSet=function(m){ADX.dashMetric=m;ADX.renderView()};
ADX.setModTab=function(t){ADX.modTab=t;ADX.renderView()};
ADX.setShopTab=function(t){ADX.shopTab=t;ADX.renderView()};
ADX.shopModerate=function(id,action){
  const s=ADX.shops.find(x=>Number(x.id)===Number(id)); if(!s)return;
  if(action==="approve"){
    run(()=>rpc("admin_moderate_shop",{p_shop:s.id,p_action:"approve",p_note:""}),"Дэлгүүр батлагдаж нээгдлээ — эзэнд мэдэгдэл очлоо");
  }else{
    ADX.setModal({type:"shopNote",id:s.id});
  }
};
ADX.shopNoteCancel=function(){ADX.setModal(null)};
ADX.submitShopNote=function(){
  const m=ADX.modal; if(!m||m.type!=="shopNote"||ADX.busy)return;
  const ta=$("shopNoteText"); const note=(ta?ta.value:"").trim();
  if(!note){toast("Татгалзах шалтгаанаа бичнэ үү");if(ta){ta.classList.add("bad");ta.focus()}return}
  const s=ADX.shops.find(x=>Number(x.id)===Number(m.id));
  const closing=!!s&&s.status==="active";
  run(()=>rpc("admin_moderate_shop",{p_shop:m.id,p_action:"reject",p_note:note}),closing?"Дэлгүүр хаагдлаа — эзэнд мэдэгдэл очлоо":"Дэлгүүр татгалзлаа — эзэнд мэдэгдэл очлоо",{modal:null});
};
ADX.goAds=function(st){ADX.adsStatus=st||"all";ADX.adsCat="";ADX.adsQ="";ADX.adsOwner=null;ADX.adsSort="new";ADX.adsPage=1;ADX.nav("ads")};
ADX.goPay=function(f){ADX.txFilter=f||"all";ADX.txPage=1;ADX.nav("pay")};

function paintAds(){const b=$("adsBox");if(b)b.innerHTML=adsListHTML()}
function paintUsers(){const b=$("usersBox");if(b)b.innerHTML=usersListHTML()}
function paintLogs(){const b=$("logsBox");if(b)b.innerHTML=logsListHTML()}
ADX.setAdsStatus=function(s){ADX.adsStatus=s;ADX.adsPage=1;ADX.renderView()};
ADX.adsCatSet=function(v){ADX.adsCat=v;ADX.adsPage=1;ADX.renderView()};
ADX.adsSortSet=function(v){ADX.adsSort=v;ADX.adsPage=1;ADX.renderView()};
ADX.adsClearOwner=function(){ADX.adsOwner=null;ADX.adsPage=1;ADX.renderView()};
ADX.adsSearch=function(v){ADX.adsQ=v;ADX.adsPage=1;paintAds()};
ADX.adsPageSet=function(n){ADX.adsPage=n;paintAds()};
ADX.setUsersFilter=function(f){ADX.usersFilter=f;ADX.renderView()};
ADX.usersSearch=function(v){ADX.usersQ=v;paintUsers()};
ADX.setLogAct=function(v){ADX.logAct=v;ADX.logPage=1;ADX.renderView()};
ADX.logsSearch=function(v){ADX.logQ=v;ADX.logPage=1;paintLogs()};
ADX.logPageSet=function(n){ADX.logPage=n;paintLogs()};
ADX.setTxFilter=function(f){ADX.txFilter=f;ADX.txPage=1;ADX.renderView()};
ADX.setTxPage=function(n){ADX.txPage=n;ADX.renderView()};

/* --- Ad moderation / management --- */
ADX.openAd=function(id){if(!adById(id))return;ADX.setModal({type:"ad",id:Number(id)})};
ADX.moderate=function(id,action){
  const a=adById(id); if(!a)return;
  if(action==="approve"){
    run(()=>rpc("admin_moderate_ad",{p_ad:a.id,p_action:"approve",p_note:""}),"Зар батлагдаж нийтлэгдлээ");
  }else{
    const from=(ADX.modal&&ADX.modal.type==="ad")?ADX.modal.id:null;
    ADX.setModal({type:"note",id:a.id,action:action,from:from});
  }
};
ADX.noteCancel=function(){
  const m=ADX.modal;
  ADX.setModal(m&&m.from?{type:"ad",id:m.from}:null);
};
ADX.submitNote=function(){
  const m=ADX.modal; if(!m||m.type!=="note"||ADX.busy)return;
  const ta=$("noteText"); const note=(ta?ta.value:"").trim();
  if(!note){toast(m.action==="reject"?"Татгалзах шалтгаанаа бичнэ үү":"Засварын шаардлагаа бичнэ үү");if(ta){ta.classList.add("bad");ta.focus()}return}
  const back=m.from?{type:"ad",id:m.from}:null;
  run(()=>rpc("admin_moderate_ad",{p_ad:m.id,p_action:m.action,p_note:note}), m.action==="reject"?"Зар татгалзлаа — эзэнд мэдэгдэл очлоо":"Засвар шаардлаа — эзэнд мэдэгдэл очлоо",{modal:back});
};
ADX.pickPreset=function(el,tid){
  const ta=$(tid); if(!ta)return;
  ta.value=el.dataset.p||el.textContent||"";
  ta.classList.remove("bad");
  const p=el.parentNode; if(p)p.querySelectorAll(".adx-chip").forEach(b=>b.classList.toggle("on",b===el));
  ta.focus();
};
ADX.toggleHide=function(id){
  const a=adById(id); if(!a)return;
  const st=adStatus(a);
  if(st!=="active"&&st!=="hidden"){toast("Эхлээд зарыг баталгаажуулна уу");return}
  const hide=st==="active";
  run(()=>rpc("admin_set_hidden",{p_ad:a.id,p_hidden:hide}), hide?"Зар нуугдлаа":"Зар дахин нийтлэгдлээ");
};
ADX.setFeatured=function(id,on){
  run(()=>rpc("admin_set_featured",{p_ad:Number(id),p_on:!!on}), on?"Зар сурталчилгааны баннерт нэмэгдлээ":"Зар баннераас хасагдлаа");
};
ADX.clearPromo=function(id){
  const a=adById(id); if(!a)return;
  const pv=paidVipActive(a);
  if(!confirm("«"+a.title+"» зарыг сурталчилгааны баннер болон VIP-ээс хасах уу?"+(pv?" Төлбөртэй VIP тул VIP тэмдэг, хугацаа нь цуцлагдана.":"")))return;
  run(()=>rpc("admin_clear_promo",{p_ad:a.id}),"Промо цуцлагдлаа");
};
ADX.grantVip=function(id){
  const a=adById(id); if(!a)return;
  const el=$("adVipDays"); const days=Number(el&&el.value);
  if(!isFinite(days)||days<1||days>365||days!==Math.round(days)){toast("Хоногийг 1–365 бүхэл тоогоор оруулна уу");if(el){el.classList.add("bad");el.focus()}return}
  if(!a.owner){toast("Зар эзэнгүй тул VIP олгох боломжгүй");return}
  run(()=>rpc("admin_grant_vip",{p_ad:a.id,p_days:days}),"VIP олгогдлоо — "+days+" хоног");
};
ADX.deleteAd=function(id){
  const a=adById(id); if(!a)return;
  if(!confirm("«"+a.title+"» зарыг бүрмөсөн устгах уу? Энэ үйлдлийг буцаах боломжгүй."))return;
  const inModal=ADX.modal&&(ADX.modal.type==="ad"||ADX.modal.type==="adEdit")&&ADX.modal.id===a.id;
  run(()=>rpc("admin_delete_ad",{p_ad:a.id}),"Зар устгагдлаа",inModal?{modal:null}:{});
};

/* --- Ad edit --- */
ADX.openAdEdit=function(id){
  const a=adById(id); if(!a)return;
  ADX.editImgs=[...(a.images||[])];
  ADX.setModal({type:"adEdit",id:a.id});
};
ADX.editCatChanged=function(cat){
  const cc=ADX.cats.find(c=>c.cat===cat);
  const dl=$("eSubList");
  if(dl)dl.innerHTML=(cc&&cc.subs&&typeof cc.subs==="object"&&!Array.isArray(cc.subs))?Object.keys(cc.subs).map(s=>'<option value="'+esc(s)+'">').join(""):"";
};
ADX.editImgPick=function(inp){
  const f=inp.files&&inp.files[0]; inp.value=""; if(!f)return;
  if(!f.type.startsWith("image/")){toast("Зөвхөн зураг сонгоно уу");return}
  if(f.size>15*1024*1024){toast("Зураг хэт том (15MB-с дээш)");return}
  if(ADX.editImgs.length>=8){toast("Хамгийн ихдээ 8 зураг оруулна");return}
  if(!CLD_NAME||!CLD_PRESET){toast("Зураг хадгалах тохиргоо дутуу байна");return}
  toast("Зураг илгээж байна…");
  uploadToCloudinary(f,p=>{if(p%25===0)toast("Зураг илгээж байна… "+p+"%")})
    .then(u=>{ADX.editImgs.push(u);renderEditImgs();toast("Зураг нэмэгдлээ")})
    .catch(e=>{toast(e&&e.message==="net"?"Интернэт холболтоо шалгаад дахин оролдоно уу":"Зургийг байршуулж чадсангүй — дахин оролдоно уу")});
};
ADX.editImgDel=function(i){ADX.editImgs.splice(i,1);renderEditImgs()};
ADX.saveAdEdit=function(ev){
  ev.preventDefault(); if(ADX.busy)return;
  const m=ADX.modal; const a=m&&adById(m.id); if(!a)return;
  const t=$("eTitle"),p=$("ePrice"),ph=$("ePhone"),c=$("eCat"),ar=$("eArea"),s1=$("eSub"),s2=$("eSub2"),se=$("eSeller"),tg=$("eTag"),d=$("eDesc");
  const title=t.value.trim(), desc=d.value.trim(), price=Number(p.value), phone=normPhone(ph.value);
  let bad=null;
  if(!title){t.classList.add("bad");bad=bad||[t,"Зарын гарчиг оруулна уу"]}
  if(p.value===""||!isFinite(price)||price<0||price!==Math.round(price)){p.classList.add("bad");bad=bad||[p,"Үнэ зөв тоо оруулна уу (0 = Тохиролцоно)"]}
  if(!/^\d{8,12}$/.test(phone)){ph.classList.add("bad");bad=bad||[ph,"Утасны дугаар 8–12 оронтой байх ёстой"]}
  if(!c.value){c.classList.add("bad");bad=bad||[c,"Ангилал сонгоно уу"]}
  if(!ar.value){ar.classList.add("bad");bad=bad||[ar,"Байршил сонгоно уу"]}
  if(desc.length>2000){d.classList.add("bad");bad=bad||[d,"Тайлбар 2000 тэмдэгтээс хэтрэхгүй"]}
  if(bad){bad[0].focus();toast(bad[1]);return}
  run(()=>rpc("admin_update_ad",{p_ad:a.id,p_title:title,p_description:desc,p_price:price,p_category:c.value,p_subcategory:s1.value.trim(),p_sub2:s2.value.trim(),p_area:ar.value,p_phone:phone,p_seller:se.value.trim(),p_tag:tg.value.trim()||"Шинэ",p_images:ADX.editImgs.slice(),p_attrs:null}),"Зар шинэчлэгдлээ",{modal:{type:"ad",id:a.id}});
};

/* --- Users --- */
ADX.openUser=function(id){if(!userById(id))return;ADX.setModal({type:"user",id:id})};
ADX.blockUser=function(id){if(!userById(id))return;ADX.setModal({type:"userBlock",id:id})};
ADX.saveBlock=function(id){
  if(ADX.busy)return;
  const el=$("blkReason");
  const reason=(el?el.value:"").trim().slice(0,200);
  run(()=>rpc("admin_set_user_blocked",{p_user:id,p_blocked:true,p_reason:reason}),"Хэрэглэгч блоклогдлоо",{modal:{type:"user",id:id}});
};
ADX.unblockUser=function(id){
  const u=userById(id); if(!u)return;
  if(!confirm("«"+(u.name||"Хэрэглэгч")+"»-г блокоос гаргах уу?"))return;
  run(()=>rpc("admin_set_user_blocked",{p_user:id,p_blocked:false,p_reason:""}),"Хэрэглэгч блокоос гарлаа",{modal:{type:"user",id:id}});
};
ADX.setRole=function(id,role){
  const u=userById(id); if(!u)return;
  if(id===me){toast("Өөрийн эрхээ өөрчлөх боломжгүй");return}
  const toAdmin=role==="admin";
  if(!confirm(toAdmin?"«"+(u.name||"Хэрэглэгч")+"»-д админ эрх олгох уу? Шинэ админ самбарт бүрэн хандах эрхтэй болно.":"«"+(u.name||"Хэрэглэгч")+"»-ийн админ эрхийг хасах уу?"))return;
  run(()=>rpc("admin_set_user_role",{p_user:id,p_role:role}), toAdmin?"Админ эрх олгогдлоо":"Админ эрх хасагдлаа",{modal:{type:"user",id:id}});
};
ADX.userAds=function(id){
  ADX.adsOwner=id;ADX.adsStatus="all";ADX.adsCat="";ADX.adsQ="";ADX.adsSort="new";ADX.adsPage=1;
  ADX.setModal(null); ADX.nav("ads");
};

/* --- Reports --- */
ADX.clearReport=function(adId){
  const a=adById(adId);
  if(!confirm((a?"«"+a.title+"» зарын ":"")+"бүх гомдлыг цэвэрлэх үү?"))return;
  run(()=>rpc("admin_clear_reports",{p_ad:Number(adId)}), n=>"Гомдол цэвэрлэгдлээ ("+(Number(n)||0)+")");
};
ADX.clearAllReports=function(){
  if(!ADX.reports.length){toast("Гомдол алга");return}
  if(!confirm("Бүх гомдлыг цэвэрлэх үү?"))return;
  run(()=>rpc("admin_clear_reports",{p_ad:null}), n=>"Гомдол цэвэрлэгдлээ ("+(Number(n)||0)+")");
};

/* --- Areas --- */
ADX.areaAdd=function(ev){
  ev.preventDefault(); if(ADX.busy)return;
  const el=$("areaNew"); if(!el)return;
  const name=el.value.trim();
  if(!name){el.classList.add("bad");el.focus();toast("Байршлын нэр оруулна уу");return}
  if(name.length>40){el.classList.add("bad");el.focus();toast("Нэр 40 тэмдэгтээс хэтрэхгүй");return}
  run(()=>rpc("admin_area_add",{p_name:name}),"Байршил нэмэгдлээ");
};
ADX.areaRename=function(id){const ar=ADX.areas.find(x=>x.id===id);if(!ar)return;ADX.setModal({type:"areaRename",id:id})};
ADX.saveAreaRename=function(){
  const m=ADX.modal; if(!m||m.type!=="areaRename"||ADX.busy)return;
  const el=$("areaName"); const name=(el?el.value:"").trim();
  if(!name){if(el){el.classList.add("bad");el.focus()}toast("Байршлын нэр оруулна уу");return}
  run(()=>rpc("admin_area_rename",{p_id:m.id,p_name:name}),"Байршлын нэр солигдож, зарууд шинэчлэгдлээ",{modal:null});
};
ADX.areaToggle=function(id,active){
  run(()=>rpc("admin_area_set_active",{p_id:id,p_active:!active}), active?"Байршил идэвхгүй боллоо":"Байршил идэвхтэй боллоо");
};
ADX.areaMove=function(id,dir){run(()=>rpc("admin_area_move",{p_id:id,p_dir:dir}),"Дараалал шинэчлэгдлээ")};
ADX.areaDelete=function(id){
  const ar=ADX.areas.find(x=>x.id===id); if(!ar)return;
  if(!confirm("«"+ar.name+"» байршлыг устгах уу?"))return;
  run(()=>rpc("admin_area_delete",{p_id:id}),"Байршил устгагдлаа");
};

/* --- Categories --- */
ADX.newCat=function(){ADX.setModal({type:"catNew"})};
ADX.newCatIcon=function(e){const el=$("catNewIcon");if(el)el.value=e};
ADX.saveNewCat=function(){
  if(ADX.busy)return;
  const n=$("catNewName"), ic=$("catNewIcon");
  const name=(n?n.value:"").trim(), icon=((ic?ic.value:"")||"").trim()||"📦";
  if(!name){if(n){n.classList.add("bad");n.focus()}toast("Ангиллын нэр оруулна уу");return}
  if(name.length>40){if(n){n.classList.add("bad");n.focus()}toast("Нэр 40 тэмдэгтээс хэтрэхгүй");return}
  run(()=>rpc("admin_cat_add",{p_cat:name,p_icon:icon,p_subs:{}}),"Ангилал нэмэгдлээ",{modal:null});
};
ADX.editCat=function(cat){
  const c=ADX.cats.find(x=>x.cat===cat); if(!c)return;
  const subs=(c.subs&&typeof c.subs==="object"&&!Array.isArray(c.subs))?c.subs:{};
  ADX.cd={orig:c.cat,name:c.cat,icon:c.icon||"📦",active:!!c.active,subs:Object.keys(subs).map(k=>({sub:k,sub2:Array.isArray(subs[k])?subs[k].join(", "):""}))};
  ADX.setModal({type:"cat",cat:cat});
};
ADX.cdSet=function(field,val){
  if(!ADX.cd)return;
  if(field==="active")ADX.cd.active=!!val; else ADX.cd[field]=val;
};
ADX.cdIcon=function(e){if(!ADX.cd)return;ADX.cd.icon=e;const el=$("catIcon");if(el)el.value=e};
ADX.cdAddSub=function(){if(!ADX.cd)return;ADX.cd.subs.push({sub:"",sub2:""});const b=$("catSubs");if(b)b.innerHTML=catSubsHTML()};
ADX.cdDelSub=function(i){if(!ADX.cd)return;ADX.cd.subs.splice(i,1);const b=$("catSubs");if(b)b.innerHTML=catSubsHTML()};
ADX.cdSub=function(i,v){if(ADX.cd&&ADX.cd.subs[i])ADX.cd.subs[i].sub=v};
ADX.cdSub2=function(i,v){if(ADX.cd&&ADX.cd.subs[i])ADX.cd.subs[i].sub2=v};
ADX.saveCat=function(){
  if(ADX.busy)return;
  const cd=ADX.cd; if(!cd)return;
  const nEl=$("catName");
  const name=(nEl?nEl.value:cd.name||"").trim();
  const icon=(cd.icon||"").trim()||"📦";
  if(!name){if(nEl){nEl.classList.add("bad");nEl.focus()}toast("Ангиллын нэр оруулна уу");return}
  if(name.length>40){if(nEl){nEl.classList.add("bad");nEl.focus()}toast("Нэр 40 тэмдэгтээс хэтрэхгүй");return}
  const subsObj={}, seen=new Set();
  for(const s of cd.subs){
    const sn=(s.sub||"").trim(); if(!sn)continue;
    const key=sn.toLowerCase();
    if(seen.has(key)){toast("Давхардсан дэд ангилал: "+sn);return}
    seen.add(key);
    const arr=(s.sub2||"").split(",").map(x=>x.trim()).filter(Boolean);
    subsObj[sn]=[...new Set(arr)];
  }
  run(()=>rpc("admin_cat_update",{p_cat:cd.orig,p_new_cat:name,p_icon:icon,p_subs:subsObj,p_active:!!cd.active}),
    ()=>cd.orig!==name?"Ангилал хадгалагдаж, зарууд шинэ нэр рүү шилжлээ":"Ангилал хадгалагдлаа",{modal:null});
};
ADX.catToggle=function(cat,active){
  const c=ADX.cats.find(x=>x.cat===cat); if(!c)return;
  const subs=(c.subs&&typeof c.subs==="object"&&!Array.isArray(c.subs))?c.subs:{};
  run(()=>rpc("admin_cat_update",{p_cat:c.cat,p_new_cat:c.cat,p_icon:c.icon||"📦",p_subs:subs,p_active:!active}), active?"Ангилал идэвхгүй боллоо":"Ангилал идэвхтэй боллоо");
};
ADX.catMove=function(cat,dir){run(()=>rpc("admin_cat_move",{p_cat:cat,p_dir:dir}),"Дараалал шинэчлэгдлээ")};
ADX.catDelete=function(cat){
  if(!confirm("«"+cat+"» ангиллыг устгах уу?"))return;
  run(()=>rpc("admin_cat_delete",{p_cat:cat}),"Ангилал устгагдлаа");
};

/* --- Promo / banner --- */
ADX.promoNegChange=function(chk){
  const p=$("prP"); if(!p)return;
  p.disabled=!!chk;
  if(chk){p.classList.remove("bad");p.value=""}
};
ADX.promoImgPick=function(inp){
  const f=inp.files&&inp.files[0]; inp.value=""; if(!f)return;
  if(!f.type.startsWith("image/")){toast("Зөвхөн зураг сонгоно уу");return}
  if(f.size>15*1024*1024){toast("Зураг хэт том (15MB-с дээш)");return}
  if(!CLD_NAME||!CLD_PRESET){toast("Зураг хадгалах тохиргоо дутуу байна");return}
  toast("Зураг илгээж байна…");
  uploadToCloudinary(f,p=>{if(p%25===0)toast("Зураг илгээж байна… "+p+"%")})
    .then(u=>{ADX.promoImg=u;ADX.promoImgShow();toast("Зураг бэлэн боллоо")})
    .catch(e=>{toast(e&&e.message==="net"?"Интернэт холболтоо шалгаад дахин оролдоно уу":"Зургийг байршуулж чадсангүй — дахин оролдоно уу")});
};
ADX.promoImgShow=function(){const box=$("prPrev");if(!box)return;box.hidden=!ADX.promoImg;box.innerHTML=promoImgPrev()};
ADX.promoImgDel=function(){ADX.promoImg="";ADX.promoImgShow()};
ADX.promoAdd=function(ev){
  ev.preventDefault();
  if(ADX.busy){toast("Түр хүлээнэ үү…");return}
  const t=$("prT"),c=$("prC"),p=$("prP"),ar=$("prA"),ph=$("prPh"),d=$("prD");
  if(!t||!c||!p||!ar||!ph||!d)return;
  const neg=$("prNeg")&&$("prNeg").checked;
  const title=t.value.trim(), cat=c.value, area=ar.value, phone=normPhone(ph.value), desc=d.value.trim();
  const price=neg?0:Number(p.value);
  let bad=null;
  if(!title){t.classList.add("bad");bad=bad||[t,"Зарын гарчиг оруулна уу"]}
  if(!cat){c.classList.add("bad");bad=bad||[c,"Ангилал сонгоно уу"]}
  if(!neg&&(p.value===""||!isFinite(price)||price<0||price!==Math.round(price))){p.classList.add("bad");bad=bad||[p,"Үнэ оруулна уу эсвэл «Үнэ тохирно»-г тэмдэглэнэ үү"]}
  if(!area){ar.classList.add("bad");bad=bad||[ar,"Байршил сонгоно уу"]}
  if(!/^\d{8,12}$/.test(phone)){ph.classList.add("bad");bad=bad||[ph,"Утасны дугаар 8–12 оронтой байх ёстой"]}
  if(bad){bad[0].focus();toast(bad[1]);return}
  const feat=$("prFeat")?$("prFeat").checked:true;
  const now=Date.now(), iso=new Date(now).toISOString(), exp=new Date(now+AD_DAYS*86400000).toISOString();
  const row={title:title,category:cat,subcategory:"",sub2:"",attrs:{},price:price,area:area,phone:phone,seller:"",description:desc,
    images:ADX.promoImg?[ADX.promoImg]:[],tag:"Шинэ",owner:me,status:"active",is_featured:false,featured_at:null,bumped_at:iso,expires_at:exp};
  run(async()=>{
    const {data,error}=await SB.from("ads").insert(row).select("id").single();
    if(error)throw error;
    const id=data.id;
    if(feat)await rpc("admin_set_featured",{p_ad:id,p_on:true});
    else await rpc("admin_log_action",{p_action:"ad_add",p_entity:"ad",p_entity_id:String(id),p_details:title});
    ADX.promoImg="";
    return id;
  }, feat?"Админ зар нэмэгдэж, сурталчилгааны баннерт байршлаа":"Админ зар нэмэгдлээ");
};

/* --- VIP plans / payments --- */
ADX.newPlan=function(){ADX.setModal({type:"plan",id:"",isNew:true})};
ADX.editPlan=function(id){
  const p=ADX.plans.find(x=>String(x.id)===String(id)); if(!p)return;
  ADX.setModal({type:"plan",id:String(p.id),isNew:false});
};
ADX.savePlan=function(){
  if(ADX.busy)return;
  const m=ADX.modal; if(!m)return;
  const id=((($("plId")||{}).value)||"").trim().toLowerCase();
  const label=((($("plLabel")||{}).value)||"").trim();
  const days=Number((($("plDays")||{}).value));
  const price=Number((($("plPrice")||{}).value));
  const tag=((($("plTag")||{}).value)||"").trim();
  if(!/^[a-z0-9_]{1,16}$/.test(id)){toast("Багцын ID буруу — латин жижиг үсэг, тоо, _ (1–16) ашиглана уу");const el=$("plId");if(el){el.classList.add("bad");el.focus()}return}
  if(!label){toast("Багцын нэр оруулна уу");const el=$("plLabel");if(el){el.classList.add("bad");el.focus()}return}
  if(!isFinite(days)||days<1||days>365||days!==Math.round(days)){toast("Хоног 1–365 бүхэл тоо байх ёстой");const el=$("plDays");if(el){el.classList.add("bad");el.focus()}return}
  if(!isFinite(price)||price<0||price!==Math.round(price)){toast("Үнэ 0 буюу түүнээс дээш бүхэл тоо байх ёстой");const el=$("plPrice");if(el){el.classList.add("bad");el.focus()}return}
  run(()=>rpc("admin_vip_plan_save",{p_id:id,p_days:days,p_price:price,p_label:label,p_tag:tag}),"VIP багц хадгалагдлаа",{modal:null});
};
ADX.grantVipForm=function(ev){
  ev.preventDefault();
  const sel=$("gvAd"), di=$("gvDays");
  if(!sel||!sel.value){toast("Зар сонгоно уу");return}
  const adId=Number(sel.value), days=Number(di&&di.value);
  if(!adById(adId)){toast("Зар олдсонгүй");return}
  if(!isFinite(days)||days<1||days>365||days!==Math.round(days)){toast("Хоногийг 1–365 бүхэл тоогоор оруулна уу");if(di){di.classList.add("bad");di.focus()}return}
  run(()=>rpc("admin_grant_vip",{p_ad:adId,p_days:days}),"VIP олгогдлоо — "+days+" хоног");
};
ADX.topup=function(txId,ok){
  const t=ADX.txs.find(x=>x.id===txId); if(!t)return;
  const msg=ok?money0(t.amount)+" цэнэглэлтийг баталгаажуулах уу? Хэрэглэгчийн хэтэвчинд нэмэгдэнэ.":money0(t.amount)+" цэнэглэлтийг цуцлах уу?";
  if(!confirm(msg))return;
  run(()=>rpc("admin_topup_action",{p_tx:txId,p_confirm:!!ok}), ok?"Цэнэглэлт баталгаажлаа":"Цэнэглэлт цуцлагдлаа");
};

/* --- Settings --- */
ADX.toggleSetting=function(key){
  const cur=ADX.settings[key]==="on";
  const nv=cur?"off":"on";
  if(!cur&&key==="moderation"){if(!confirm("Модерацийг унтраавал шинэ зарууд шалгалтгүй шууд нийтлэгдэнэ. Үргэлжлүүлэх үү?"))return}
  if(!cur&&key==="demo_payments"){if(!confirm("Демо төлбөрийг асаавал хэрэглэгч хэтэвчний цэнэглэлтээ өөрөө баталгаажуулж чадна. Зөвхөн туршилтын зориулалтаар асаана уу. Үргэлжлүүлэх үү?"))return}
  if(cur){if(!confirm(key==="moderation"?"Модерацийг унтраах уу?":"Демо төлбөрийг унтраах уу?"))return}
  run(()=>rpc("admin_set_setting",{p_key:key,p_value:nv}), key==="moderation"?(nv==="on"?"Модераци асаалаа":"Модераци унтраалаа"):(nv==="on"?"Демо төлбөр асаалаа":"Демо төлбөр унтраалаа"));
};

/* =====================================================================
   BOOT
   ===================================================================== */
boot("admin").then(async()=>{
  if(!user||user.role!=="admin"){renderGate();return}
  initShell();
  const h=(location.hash||"").replace("#","");
  ADX.view=ADX_VIEWS[h]?h:"dash";
  updateChrome();
  await ADX.load();
});
