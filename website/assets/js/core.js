/* ================= БАГАНУУРЫН ЗАР — цөм (бүх хуудсанд) ================= */
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>+n===0?"Тохиролцоно":Number(n).toLocaleString("mn-MN")+" ₮";
const money0=n=>(Number(n)||0).toLocaleString("mn-MN")+" ₮";
const tel=s=>String(s).replace(/[^0-9+]/g,"");
const normPhone=s=>{let d=String(s||"").replace(/\D/g,"");if(d.length===11&&d.startsWith("976"))d=d.slice(3);return d};
/* Нэвтрэх нэр: шинэ бүртгэл бодит имэйлээр; хуучин (зөвхөн нэрээр бүртгэсэн) аккаунтууд дотоод хаяг руу буулгасан хэвээр (жишээ: bat_99 → bat_99@login.baganuurzar.ub.mn) */
const USER_MAIL_DOMAIN="login.baganuurzar.ub.mn";
const USER_RE=/^[a-z][a-z0-9_]{2,19}$/;
const RESERVED_USERS=["admin","administrator","baganuurzar","support","moderator","root","system","info"];
const userNameToEmail=u=>u+"@"+USER_MAIL_DOMAIN;
const isShadowEmail=e=>String(e||"").trim().toLowerCase().endsWith("@"+USER_MAIL_DOMAIN);
const realEmail=e=>e&&!isShadowEmail(e)?e:"";
/* Зургийн орлуулагч: "Цэнхэр тэнгэр & нар" загварын дагуу — сүлжээгүй ч ажиллана */
function noimgSVG(t){
  const c=t==="light"
    ?{bg1:"#e9f2fd",bg2:"#d6e6f8",sun1:"#ffe27a",sun2:"#f5b000",stripe:"#3b6ea8",stripeO:".3",hill1:"#c3d8ee",hill2:"#b1c9e4",line:"#1f6fe5",lineO:".55",strata:"#1f6fe5",strataO:".08",txt:"#2b4a6b"}
    :{bg1:"#13294a",bg2:"#0a1830",sun1:"#ffe27a",sun2:"#f2a900",stripe:"#0a1830",stripeO:".5",hill1:"#17325a",hill2:"#0c1f3c",line:"#7ab6ff",lineO:".5",strata:"#7ab6ff",strataO:".12",txt:"#a9c2de"};
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600' viewBox='0 0 800 600'>`+
    `<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${c.bg1}'/><stop offset='1' stop-color='${c.bg2}'/></linearGradient>`+
    `<linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${c.sun1}'/><stop offset='1' stop-color='${c.sun2}'/></linearGradient>`+
    `<clipPath id='d'><circle cx='400' cy='210' r='72'/></clipPath></defs>`+
    `<rect width='800' height='600' fill='url(#g)'/>`+
    `<g stroke='${c.strata}' stroke-opacity='${c.strataO}' stroke-width='2'><path d='M0 84H800M0 168H800M0 252H800M0 336H800M0 420H800M0 504H800'/></g>`+
    `<circle cx='400' cy='210' r='72' fill='url(#s)'/>`+
    `<g clip-path='url(#d)' stroke='${c.stripe}' stroke-opacity='${c.stripeO}' stroke-width='4'><path d='M320 186H480M320 210H480M320 234H480'/></g>`+
    `<path d='M0 330H140L184 302H300L342 314H468L520 286H640L690 300H800V600H0Z' fill='${c.hill1}'/>`+
    `<path d='M184 302H300M520 286H640' stroke='${c.line}' stroke-opacity='${c.lineO}' stroke-width='2'/>`+
    `<path d='M0 366H220L262 352H512L560 360H800V600H0Z' fill='${c.hill2}'/>`+
    `<text x='400' y='416' fill='${c.txt}' font-size='34' font-weight='700' letter-spacing='3' text-anchor='middle' font-family='Bahnschrift,Segoe UI,Arial,sans-serif'>Зураггүй</text>`+
    `</svg>`);
}
window.NOIMG=noimgSVG("dark");
const IMGERR="this.onerror=null;this.src=window.NOIMG";
/* ---------- Зураг: Cloudinary (upload + харуулах хувилбар) ---------- */
const CLD_CFG=window.APP_CONFIG||{};
const CLD_NAME=CLD_CFG.CLOUDINARY_CLOUD_NAME||"";
const CLD_PRESET=CLD_CFG.CLOUDINARY_UPLOAD_PRESET||"";
const CLD_FOLDER=CLD_CFG.CLOUDINARY_FOLDER||"baganuur/ads";
const CLD_RX=/^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//;
function cldUrl(u,t){return u&&CLD_RX.test(u)?u.replace("/image/upload/","/image/upload/"+t+"/"):(u||window.NOIMG)}
const imgThumb=u=>cldUrl(u,"c_fill,w_220,h_165,q_auto,f_auto");
const imgCard=u=>cldUrl(u,"c_fill,w_480,h_360,q_auto,f_auto");
const imgBig=u=>cldUrl(u,"c_limit,w_1280,q_auto,f_auto");
const imgBn=u=>cldUrl(u,"c_fill,w_1200,h_560,g_auto,q_auto,f_auto");
function shrinkToBlob(file,maxDim,quality){
  const toJpeg=c=>new Promise((res,rej)=>{
    const maxB=700*1024;
    const tryQ=q=>c.toBlob(b=>{
      if(!b)return rej(new Error("blob"));
      if(b.size>maxB&&q>0.52)return tryQ(Math.round((q-0.1)*10)/10);
      res(b);
    },"image/jpeg",q);
    tryQ(quality||0.82);
  });
  return new Promise((res,rej)=>{
    let done=false;
    const finish=(ok,v)=>{if(done)return;done=true;clearTimeout(to);ok?res(v):rej(v)};
    const fail=()=>finish(false,new Error("img"));
    const to=setTimeout(fail,25000);
    const draw=(src,w,h)=>{
      const s=Math.min(1,maxDim/Math.max(w||1,h||1));
      const c=document.createElement("canvas");
      c.width=Math.max(1,Math.round((w||1)*s)); c.height=Math.max(1,Math.round((h||1)*s));
      const ctx=c.getContext("2d"); if(!ctx)throw new Error("ctx");
      ctx.drawImage(src,0,0,c.width,c.height);
      return c;
    };
    const viaReader=()=>{
      const r=new FileReader();
      r.onerror=fail;
      r.onload=()=>{
        const im=new Image();
        im.onerror=fail;
        im.onload=()=>{try{toJpeg(draw(im,im.naturalWidth||im.width,im.naturalHeight||im.height)).then(b=>finish(true,b),fail)}catch(e){fail()}};
        im.src=r.result;
      };
      r.readAsDataURL(file);
    };
    if(window.createImageBitmap){
      createImageBitmap(file).then(bmp=>{
        try{const c=draw(bmp,bmp.width,bmp.height);if(bmp.close)bmp.close();toJpeg(c).then(b=>finish(true,b),fail)}catch(e){fail()}
      },viaReader);
    }else viaReader();
  });
}
function uploadToCloudinary(file,onProg){
  if(!CLD_NAME||!CLD_PRESET)return Promise.reject(new Error("imgcfg"));
  return shrinkToBlob(file,1600,0.82).then(blob=>new Promise((res,rej)=>{
    const fd=new FormData();
    fd.append("file",blob,"photo.jpg");
    fd.append("upload_preset",CLD_PRESET);
    if(CLD_FOLDER)fd.append("folder",CLD_FOLDER);
    const x=new XMLHttpRequest();
    x.open("POST","https://api.cloudinary.com/v1_1/"+encodeURIComponent(CLD_NAME)+"/image/upload");
    x.timeout=60000;
    if(onProg)x.upload.onprogress=e=>{if(e.lengthComputable)onProg(Math.min(100,Math.round(e.loaded/e.total*100)))};
    x.onload=()=>{try{const j=JSON.parse(x.responseText||"{}");if(x.status>=200&&x.status<300&&j.secure_url)res(j.secure_url);else rej(new Error((j.error&&j.error.message)||("http"+x.status)))}catch(err){rej(err)}};
    x.onerror=()=>rej(new Error("net"));
    x.ontimeout=()=>rej(new Error("timeout"));
    x.send(fd);
  }));
}
var IC={
pin:'<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>',
eye:'<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
ban:'<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
store:'<path d="M4 10l1.2-6h13.6L20 10"/><path d="M5 10v10h14V10"/><path d="M9.5 20v-6h5v6"/>',
phone:'<path d="M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3z"/>',
link:'<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1 1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1-1"/>',
up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
check:'<path d="M4.5 12.5l5 5L20 6.5"/>',
alert:'<path d="M12 3.2l9.4 17H2.6z"/><path d="M12 10v4.4"/><circle cx="12" cy="17.4" r=".7" fill="currentColor" stroke="none"/>',
msg:'<path d="M4 5.5h16v13H4z"/><path d="M4 6.5l8 6.5 8-6.5"/>'
};
function clearBad(e){e.target.classList.remove("bad")}
function ic(n){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(IC[n]||"")+'</svg>';}
const CATS=[["Үл хөдлөх","🏠"],["Автомашин","🚗"],["Хувцас, гутал","👕"],["Компьютер, утас","💻"],["Гэр ахуй, тавилга","🛋️"],["Хүүхдийн бараа","🧸"],["Эрүүл мэнд, гоо сайхан","💊"],["Мал амьтан, ХАА","🐕"],["Ажлын зар","💼"],["Үйлчилгээ","🛠️"],["Амралт, спорт","⚽"],["Үнэгүй өгнө","🎁"],["Бусад","📦"]];
const SUBS={
"Үл хөдлөх":["Орон сууц зарна","Орон сууц түрээслүүлнэ","Хашаа байшин зарна","Хашаа байшин түрээслүүлнэ","Газар зарна","Газар түрээслүүлнэ","Оффис зарна","Оффис түрээслүүлнэ","Граж","Зуслангийн байшин","Бусад"],
"Автомашин":["Автомашин зарна","Автомашин худалдаж авна","Ачааны машин, автобус","Мотоцикл, мопед","Авто дугуй, обуд","Авто сэлбэг","Авто электроник, дуу","Авто түрээслүүлнэ","Тусгай техник","Бусад"],
"Хувцас, гутал":["Эмэгтэй хувцас","Эрэгтэй хувцас","Гутал, пүүз","Дээл, үндэсний хувцас","Малгай, цүнх, нүдний шил","Гоёл чимэглэл","Спорт хувцас","Бусад"],
"Компьютер, утас":["Гар утас","Гар утасны дугаар","Гар утасны сэлбэг","Ухаалаг цаг","Notebook, компьютер","Компьютерийн сэлбэг, хэрэгсэл","Принтер, сканнер","ТВ, аудио, видео","PS, Xbox, Nintendo","Цахилгаан бараа","Дагалдах хэрэгсэл","Радио станц, холбоо","Бусад"],
"Гэр ахуй, тавилга":["Тавилга","Гал тогооны хэрэгсэл","Хивс, цагаан хэрэглэл","Гэр ахуйн цахилгаан хэрэгсэл","Барилгын материал","Хаалга, цонх","Сантехник","Тоног төхөөрөмж","Гэрэл, чимэглэл","Бусад"],
"Хүүхдийн бараа":["Хүүхдийн хувцас","Хүүхдийн гутал","Тэрэг, тавилга","Тоглоом","Хүүхдийн ном, бичиг","Живх, эрүүл мэнд","Хүүхдийн унаа, дугуй","Бусад"],
"Эрүүл мэнд, гоо сайхан":["Гоо сайхан","Гоо сайхны бүтээгдэхүүн","Үс арчилгаа, үсний хэрэгсэл","Эрүүл мэнд","Эм, витамин","Эрүүл мэндийн багаж","Хүнс","Ус, ундаа","Бусад"],
"Мал амьтан, ХАА":["Мал амьтан","Тэжээвэр амьтан","Шувуу, загас","Тэжээл, өвс","Малын тоног төхөөрөмж","Ургамал, мод","Үр, суулгац","Түлээ, нүүрс","ХАА-н техник, багаж","Бусад"],
"Ажлын зар":["Борлуулалт, худалдаа","Барилга, дэд бүтэц","Үйлдвэрлэл","Уурхай, хүнд үйлдвэр","Ресторан, кафе","Боловсрол","Мэдээлэл технологи","Нягтлан бодох бүртгэл, санхүү","Тээвэр, агуулах","Эрүүл мэнд, гоо сайхан","Хамгаалалт, үйлчилгээ","Бусад ажил"],
"Үйлчилгээ":["Хоол захиалга","Тээвэр, такси","Барилга, засвар","Цахилгаан, электроник засвар","Сантехник, дулаан засвар","Авто засвар","Гэр цэвэрлэгээ","Гоо сайхан, үс засал","Оёдол, засвар","Сургалт, курс","Гэрэл зургийн үйлчилгээ","Хууль, нягтлан бодох бүртгэл","Тээвэр, нүүлгэлт","Бусад үйлчилгээ"],
"Амралт, спорт":["Спортын хэрэгсэл","Унадаг дугуй, самокат","Цана, тэшүүр","Загас, ан агнуур","Палатк, кемпинг","Ном, сонин","Хөгжмийн зэмсэг","Аяллын хэрэгсэл","Хобби, коллекц","Бусад"],
"Үнэгүй өгнө":["Хувцас, гутал","Гэр ахуй","Тавилга","Компьютер, утас","Хүүхдийн бараа","Ном, тоглоом","Хүнс","Бусад"],
"Бусад":["Бусад","Хайж байна","Солилцоно"]};
/* Гурав дахь түвшин: ангилал → дэд ангилал → дэд төрөл (брэнд, төрөл, хэмжээ г.м.) */
const SUBS2={
"Үл хөдлөх":{
  "Орон сууц зарна":["1 өрөө","2 өрөө","3 өрөө","4+ өрөө","Бусад"],
  "Орон сууц түрээслүүлнэ":["1 өрөө","2 өрөө","3 өрөө","4+ өрөө","Бусад"],
  "Хашаа байшин зарна":["2 өрөө","3 өрөө","4+ өрөө","Бусад"],
  "Хашаа байшин түрээслүүлнэ":["2 өрөө","3 өрөө","4+ өрөө","Бусад"],
  "Газар зарна":["500 м² хүртэл","500–1000 м²","1–3 га","3 га+","Бусад"],
  "Газар түрээслүүлнэ":["500 м² хүртэл","500–1000 м²","1–3 га","3 га+","Бусад"],
  "Оффис зарна":["Оффис","Дэлгүүрийн талбай","Агуулах","Бусад"],
  "Оффис түрээслүүлнэ":["Оффис","Дэлгүүрийн талбай","Агуулах","Бусад"],
  "Граж":["Гараж зарна","Гараж түрээслүүлнэ","Зогсоол зарна","Зогсоол түрээслүүлнэ"],
  "Зуслангийн байшин":["Зарна","Түрээслүүлнэ","Бусад"]},
"Автомашин":{
  "Автомашин зарна":["Toyota","Nissan","Hyundai","Kia","Mitsubishi","Lexus","Subaru","Mazda","Honda","Ford","Volkswagen","BMW","Mercedes-Benz","Audi","UAZ","Бусад марк"],
  "Автомашин худалдаж авна":["Toyota","Nissan","Hyundai","Kia","Бусад марк"],
  "Ачааны машин, автобус":["Ачааны машин","Автобус","Микроавтобус","Тусгай техник","Бусад"],
  "Мотоцикл, мопед":["Мотоцикл","Мопед, скутер","Цахилгаан дугуй","Бусад"],
  "Авто дугуй, обуд":["Дугуй","Обуд","Дугуй + обуд","Бусад"],
  "Авто сэлбэг":["Хөдөлгүүр","Хроп, трансмисс","Хударга, тоормос","Гэрэл, цахилгаан","Их бие, салон","Бусад"],
  "Авто электроник, дуу":["Магнитофон, дуу","Камер, мэдрэгч","Навигаци","Бусад"],
  "Авто түрээслүүлнэ":["Өдөр тутмын","Урт хугацааны","Жолоочтой","Бусад"],
  "Тусгай техник":["Экскаватор, ачигч","Кран","Зам засварын техник","Бусад"]},
"Хувцас, гутал":{
  "Эмэгтэй хувцас":["Цамц, цамц","Өмд, жинс","Даашинз, юбка","Хүрэм, пальто","Бусад"],
  "Эрэгтэй хувцас":["Цамц","Өмд, жинс","Хүрэм, пальто","Костюм","Бусад"],
  "Гутал, пүүз":["Эмэгтэй гутал","Эрэгтэй гутал","Хүүхдийн гутал","Спорт пүүз","Бусад"],
  "Дээл, үндэсний хувцас":["Дээл","Малгай","Гутал, оймс","Дагалдах хэрэгсэл","Бусад"],
  "Малгай, цүнх, нүдний шил":["Малгай","Цүнх, чемодан","Нүдний шил","Бүс, ороолт","Бусад"],
  "Гоёл чимэглэл":["Алт, мөнгө","Эрдэнийн чулуу","Сийлэг, бөгж","Бусад"],
  "Спорт хувцас":["Эмэгтэй","Эрэгтэй","Хүүхдийн","Бусад"]},
"Компьютер, утас":{
  "Гар утас":["iPhone","Samsung","Redmi","Huawei","Honor","Nokia","Oppo","Vivo","Realme","OnePlus","Xiaomi","Meizu","Google Pixel","Бусад смарт утас","Суурин утас, факс"],
  "Гар утасны дугаар":["Unitel","Mobicom","Skytel","G-Mobile","Бусад"],
  "Гар утасны сэлбэг":["Дэлгэц","Батрей","Цэнэглэгч, кабель","Хайрцаг, гэр","Бусад"],
  "Ухаалаг цаг":["Apple Watch","Samsung","Xiaomi, Redmi","Garmin","Бусад"],
  "Notebook, компьютер":["Notebook","MacBook","Суурин компьютер","iMac","Планшет","Lenovo","HP","Dell","Asus","Acer","Бусад"],
  "Компьютерийн сэлбэг, хэрэгсэл":["Процессор","Видео карт","Самбар","Санах ой, SSD","Гар, хулгана","Бусад"],
  "Принтер, сканнер":["Лазер принтер","Бэхэн принтер","Сканнер","Хор, цаас","Бусад"],
  "ТВ, аудио, видео":["ТВ","Дуу, чихэвч","Хөгжим, колонк","Проектор","Бусад"],
  "PS, Xbox, Nintendo":["PlayStation","Xbox","Nintendo","Тоглоом, диск","Бусад"],
  "Цахилгаан бараа":["Хөргөгч","Угаалгын машин","Агааржуулагч","Халаагуур","Бусад"],
  "Дагалдах хэрэгсэл":["Цэнэглэгч, кабель","Хайрцаг, гэр","Цүнх","Power bank","Бусад"],
  "Радио станц, холбоо":["Радио станц","Walkie-talkie","Антен, дагалдах","Бусад"]},
"Гэр ахуй, тавилга":{
  "Тавилга":["Буйдан, шүүгээ","Ор, матрас","Ширээ, сандал","Гал тогооны тавилга","Бусад"],
  "Гал тогооны хэрэгсэл":["Аяга таваг","Тогоо, хутга","Хөргөгч, бойлер","Бусад"],
  "Хивс, цагаан хэрэглэл":["Хивс","Хөнжил, дэр","Орны даавуу","Хөшиг","Бусад"],
  "Гэр ахуйн цахилгаан хэрэгсэл":["Угаалгын машин","Хөргөгч","Тоос сорогч","Индианд, зуух","Бусад"],
  "Барилгын материал":["Тоосго, блок","Цемент, элс","Мод, модон материал","Төмөр, металл","Бусад"],
  "Хаалга, цонх":["Хаалга","Цонх","Хаалганы дагалдах","Бусад"],
  "Сантехник":["Угаалтуур","Биетэй суултуур","Шүршүүр","Хоолой, холбоос","Бусад"],
  "Тоног төхөөрөмж":["Гагнуурын","Мужааны","Цахилгааны","Хөдөө аж ахуйн","Бусад"],
  "Гэрэл, чимэглэл":["Люстр, ламп","Гэрэлтүүлэг, тууз","Зураг, рам","Бусад"]},
"Хүүхдийн бараа":{
  "Хүүхдийн хувцас":["0–1 нас","2–5 нас","6–12 нас","Бусад"],
  "Хүүхдийн гутал":["0–1 нас","2–5 нас","6–12 нас","Бусад"],
  "Тэрэг, тавилга":["Тэрэг","Ор, матрас","Ширээ, сандал","Бусад"],
  "Тоглоом":["Хүүхэлдэй","Машин, техник","Конструктор","Боловсролын тоглоом","Бусад"],
  "Хүүхдийн ном, бичиг":["Ном","Сурах бичиг","Бичиг хэрэг","Бусад"],
  "Живх, эрүүл мэнд":["Живх","Сав, хэрэгсэл","Хүүхдийн хүнс","Бусад"],
  "Хүүхдийн унаа, дугуй":["Унадаг дугуй","Самокат","Цахилгаан машин","Бусад"]},
"Эрүүл мэнд, гоо сайхан":{
  "Гоо сайхан":["Нүүр будалт","Арьс арчилгаа","Үнэртэн","Бусад"],
  "Гоо сайхны бүтээгдэхүүн":["Нүүрний тос, серум","Шампунь, үсний тос","Будаг, косметик","Бусад"],
  "Үс арчилгаа, үсний хэрэгсэл":["Сахлын машин","Үс хатаагч, индүү","Хайч, хусуур","Бусад"],
  "Эрүүл мэнд":["Эрүүл мэндийн багаж","Массаж","Ортопед","Бусад"],
  "Эм, витамин":["Витамин","Эмийн ургамал","Бусад"],
  "Эрүүл мэндийн багаж":["Даралт хэмжигч","Глюкоз хэмжигч","Судасны багаж","Бусад"],
  "Хүнс":["Мах, махан бүтээгдэхүүн","Сүү, цагаан идээ","Жимс, ногоо","Гурил, будаа","Бусад"],
  "Ус, ундаа":["Савтай ус","Шүүс, ундаа","Цай, кофе","Бусад"]},
"Мал амьтан, ХАА":{
  "Мал амьтан":["Адуу","Үхэр","Хонь, ямаа","Гахай","Бусад"],
  "Тэжээвэр амьтан":["Нохой","Муур","Шувуу","Загас","Бусад"],
  "Шувуу, загас":["Тахиа","Нугас, галуу","Аквариумын загас","Бусад"],
  "Тэжээл, өвс":["Нохой, муурын тэжээл","Малын тэжээл","Өвс","Бусад"],
  "Малын тоног төхөөрөмж":["Хашаа, хаалга","Сав, хувин","Хөхүүр, дуран","Бусад"],
  "Ургамал, мод":["Өрөөний ургамал","Суулгац, мод","Цэцгийн сав","Бусад"],
  "Үр, суулгац":["Хүнсний ногооны үр","Цэцгийн үр","Төмс, булцуу","Бусад"],
  "Түлээ, нүүрс":["Түлээ","Бал чулуу","Модны үртэс, хаг","Бусад"],
  "ХАА-н техник, багаж":["Трактор","Хөдөлгүүр, насос","Гар багаж","Бусад"]},
"Ажлын зар":{
  "Борлуулалт, худалдаа":["Дэлгүүрийн борлуулалт","Бөөний худалдаа","Онлайн борлуулалт","Бусад"],
  "Барилга, дэд бүтэц":["Барилгачин","Гагнуурчин","Цахилгаанчин","Сантехникч","Бусад"],
  "Үйлдвэрлэл":["Оёдолчин","Мужаан","Машин оператор","Бусад"],
  "Уурхай, хүнд үйлдвэр":["Уурхайн ажилтан","Жолооч","Механик","Бусад"],
  "Ресторан, кафе":["Тогооч","Зөөгч","Бариста","Бусад"],
  "Боловсрол":["Багш","Сургалтын багш","Туслах багш","Бусад"],
  "Мэдээлэл технологи":["Программист","Вэб хөгжүүлэгч","IT дэмжлэг","Бусад"],
  "Нягтлан бодох бүртгэл, санхүү":["Нягтлан","Санхүүгийн шинжээч","Кассчин","Бусад"],
  "Тээвэр, агуулах":["Жолооч","Ачигч","Агуулахын ажилтан","Бусад"],
  "Эрүүл мэнд, гоо сайхан":["Сувилагч","Эмч","Үсчин, гоо сайханч","Бусад"],
  "Хамгаалалт, үйлчилгээ":["Харуул","Жижүүр","Цэвэрлэгч","Бусад"]},
"Үйлчилгээ":{
  "Хоол захиалга":["Бууз, банш","Махан хоол","Бялуу, нарийн боов","Цай, кофе","Бусад"],
  "Тээвэр, такси":["Хотын такси","Хот хоорондын","Ачаа тээш","Бусад"],
  "Барилга, засвар":["Будаг, шавардлага","Мужааны ажил","Гадна засал","Бусад"],
  "Цахилгаан, электроник засвар":["Цахилгаан засвар","Гэр ахуйн техник","Утас, компьютер","Бусад"],
  "Сантехник, дулаан засвар":["Сантехник","Халаалт","Бойлер, ус","Бусад"],
  "Авто засвар":["Хөдөлгүүр","Их бие","Дугуй засвар","Цахилгаан","Бусад"],
  "Гэр цэвэрлэгээ":["Орон сууц","Оффис","Цонх угаалга","Бусад"],
  "Гоо сайхан, үс засал":["Үсчин","Маникюр, педикюр","Нүүр будалт","Бусад"],
  "Оёдол, засвар":["Хувцас оёх","Хувцас засах","Дээл оёх","Бусад"],
  "Сургалт, курс":["Англи хэл","Математик","Мэдээлэл технологи","Жолооны курс","Солонгос хэл","Япон хэл","Хятад хэл","Хөгжим","Зураг","Бусад"],
  "Гэрэл зургийн үйлчилгээ":["Хуримын зураг","Портрет","Бүтээгдэхүүний зураг","Бусад"],
  "Хууль, нягтлан бодох бүртгэл":["Хууль зүй","Нягтлан бодох бүртгэл","Татварын зөвлөгөө","Бусад"],
  "Тээвэр, нүүлгэлт":["Орон сууц нүүлгэх","Оффис нүүлгэх","Ачаа тээвэр","Бусад"]},
"Амралт, спорт":{
  "Спортын хэрэгсэл":["Дасгалын тренажёр","Жин, гантель","Бөх, бокс","Сагсан бөмбөг, волейбол","Бусад"],
  "Унадаг дугуй, самокат":["Унадаг дугуй","Самокат","Цахилгаан дугуй","Хамгаалалт","Бусад"],
  "Цана, тэшүүр":["Цана","Цасан дархан","Тэшүүр","Хоккей","Бусад"],
  "Загас, ан агнуур":["Загасны удир","Загасны тор","Ан агнуурын хэрэгсэл","Бусад"],
  "Палатк, кемпинг":["Палатка","Унтлагын уут","Кемпингийн тавилга","Бусад"],
  "Ном, сонин":["Уран зохиол","Сурах бичиг","Хүүхдийн ном","Сэтгүүл","Бусад"],
  "Хөгжмийн зэмсэг":["Гитара","Төгөлдөр хуур, синтезатор","Хөгжмийн аппарат","Бусад"],
  "Аяллын хэрэгсэл":["Чемодан","Үүргэш, цүнх","Аяллын дагалдах","Бусад"],
  "Хобби, коллекц":["Марк, зоос","Карт, комикс","Модель","Бусад"]},
"Үнэгүй өгнө":{
  "Хувцас, гутал":["Эмэгтэй","Эрэгтэй","Хүүхдийн","Гутал","Бусад"],
  "Гэр ахуй":["Аяга таваг","Гал тогоо","Цагаан хэрэглэл","Бусад"],
  "Тавилга":["Буйдан, шүүгээ","Ор","Ширээ, сандал","Бусад"],
  "Компьютер, утас":["Компьютер","Гар утас","Дагалдах","Бусад"],
  "Хүүхдийн бараа":["Хувцас","Тоглоом","Тэрэг, тавилга","Бусад"],
  "Ном, тоглоом":["Ном","Тоглоом","Бусад"],
  "Хүнс":["Хүнсний бүтээгдэхүүн","Жимс, ногоо","Бусад"]}
};
const sub2Of=(cat,sub)=>(SUBS2[cat]&&SUBS2[cat][sub])||[];
const AREAS=["Багануур",...Array.from({length:8},(_,i)=>(i+1)+"-р хороо")];
/* Ангилалд тохирсон нэмэлт талбар: [түлхүүр, шошго, төрөл, placeholder/сонголт, min, max] */
const ATTRS={
"Үл хөдлөх":[["rooms","Өрөөний тоо","select",["1 өрөө","2 өрөө","3 өрөө","4 өрөө","5+ өрөө"]],["floor","Давхар","text","Жишээ: 3/5"],["area_m2","Талбай (м²)","number","Жишээ: 56",1,10000],["furn","Тавилга","select",["Байгаа","Хагас","Байхгүй"]]],
"Автомашин":[["brand","Марк","text","Жишээ: Toyota"],["model","Модель","text","Жишээ: Prius 30"],["year","Жил","number","Жишээ: 2015",1950,new Date().getFullYear()],["mileage","Гүйлт (км)","number","Жишээ: 120000",0,2000000],["gearbox","Хроп","select",["Автомат","Механик"]]],
"Компьютер, утас":[["brand","Брэнд","text","Жишээ: Samsung"],["storage","Санах ой","text","Жишээ: 128GB / 512GB SSD"],["cond","Төлөв","select",["Шинэ","Хэрэглэсэн"]],["warranty","Баталгаа","select",["Байгаа","Байхгүй"]]],
"Ажлын зар":[["salary","Цалин","text","Жишээ: 1 500 000 ₮"],["jobtype","Ажлын төрөл","select",["Бүтэн цаг","Хагас цаг","Ээлжийн","Гэрээт","Цагийн"]],["exp","Туршлага","select",["Шаардлагагүй","1–2 жил","3+ жил"]]]
};
/* ---------- Хадгалалт: IndexedDB (ноорог), localStorage (загвар) ---------- */
const LS={
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}},
  del(k){try{localStorage.removeItem(k)}catch(e){}}
};
let dbp=null;
function db(){
  if(dbp)return dbp;
  dbp=new Promise((res,rej)=>{
    try{
      const r=indexedDB.open("bgz4db",1);
      r.onupgradeneeded=()=>{try{r.result.createObjectStore("kv")}catch(e){}};
      r.onsuccess=()=>res(r.result);
      r.onerror=()=>rej(r.error);
    }catch(e){rej(e)}
  });
  return dbp;
}
async function idbGet(k){
  try{
    const d=await db();
    return await new Promise((res,rej)=>{
      const t=d.transaction("kv","readonly").objectStore("kv").get(k);
      t.onsuccess=()=>res(t.result); t.onerror=()=>rej(t.error);
    });
  }catch(e){return undefined}
}
async function idbSet(k,v){
  try{
    const d=await db();
    return await new Promise((res,rej)=>{
      const t=d.transaction("kv","readwrite").objectStore("kv").put(v,k);
      t.onsuccess=()=>res(true); t.onerror=()=>rej(t.error);
    });
  }catch(e){return false}
}
async function idbDel(k){
  try{
    const d=await db();
    return await new Promise((res,rej)=>{
      const t=d.transaction("kv","readwrite").objectStore("kv").delete(k);
      t.onsuccess=()=>res(true); t.onerror=()=>rej(t.error);
    });
  }catch(e){return false}
}
/* ---------- Өгөгдлийн төлөв (Supabase серверээс ачаална; supabase.js-г үз) ---------- */
let ads=[], shopRows=[], favs=new Set(), reports={}, notifs=[], myShop=null, walletState={balance:0,txs:[]}, msgUnread=0;
let user=null, me="__anon__";
const BUMP_MS=86400000;
const PAGE=24;
const myShopKey=()=>myShop?"p:"+normPhone(myShop.phone):"";
const currentPage=()=>{const f=location.pathname.split("/").pop()||"index.html";return f+location.search};
const goLogin=msg=>{if(msg)flash(msg);location.href="login.html?next="+encodeURIComponent(currentPage())};
/* Серверийн мөр ↔ сайтын обьект */
function rowToAd(r){
  return {id:Number(r.id),owner:r.owner||null,title:r.title,desc:r.description||"",price:Number(r.price)||0,
    cat:r.category,sub:r.subcategory||"",sub2:r.sub2||"",area:r.area,phone:r.phone,seller:r.seller||"",
    attrs:r.attrs&&typeof r.attrs==="object"?r.attrs:{},images:Array.isArray(r.images)?r.images:[],tag:r.tag||"Шинэ",
    hidden:r.status==="hidden",status:r.status||"active",modNote:r.moderation_note||"",moderatedAt:r.moderated_at?Date.parse(r.moderated_at):null,moderatedBy:r.moderated_by||null,vip:!!r.is_vip,vipUntil:r.vip_until?Date.parse(r.vip_until):null,vipPlan:r.vip_plan||null,vipSince:r.vip_since?Date.parse(r.vip_since):null,
    feat:!!r.is_featured,featAt:r.featured_at?Date.parse(r.featured_at):null,viewsCount:Number(r.views_count)||0,
    created:r.created_at?Date.parse(r.created_at):0,bumpedAt:r.bumped_at?Date.parse(r.bumped_at):(r.created_at?Date.parse(r.created_at):0),
    expiresAt:r.expires_at?Date.parse(r.expires_at):0};
}
function applyRow(a,r){const n=rowToAd(r);Object.keys(a).forEach(k=>{delete a[k]});Object.assign(a,n);return a}
function rowToShop(r){
  return r?{id:Number(r.id)||0,owner:r.owner||null,name:r.name||"",phone:r.phone||"",area:r.area||"Багануур",desc:r.description||"",
    status:r.status==="active"||r.status==="rejected"?r.status:"pending",modNote:r.moderation_note||"",
    moderatedAt:r.moderated_at?Date.parse(r.moderated_at):null,created:r.created_at?Date.parse(r.created_at):Date.now()}:null;
}
function rowToTx(t){return {id:t.id,userId:t.user_id||null,ts:t.created_at?Date.parse(t.created_at):Date.now(),type:t.type,status:t.status,amount:Number(t.amount)||0,
  method:t.method||"",title:t.title||"",adId:t.ad_id!=null?Number(t.ad_id):null,planId:t.plan_id||null,days:t.days!=null?Number(t.days):null,
  createdAt:t.created_at?Date.parse(t.created_at):null,closedAt:t.closed_at?Date.parse(t.closed_at):null}}
function rowToNotif(n){return {id:n.id,t:n.text,ts:n.created_at?Date.parse(n.created_at):Date.now(),read:!!n.is_read}}
function errText(e,fallback){
  const m=e&&e.message?String(e.message):"";
  if(/permission denied|row-level security/i.test(m))return "Энэ үйлдлийг хийх эрхгүй байна";
  if(/Failed to fetch|NetworkError|Load failed/i.test(m))return "Серверт холбогдож чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу";
  return m||fallback||"Алдаа гарлаа — дахин оролдоно уу";
}
async function loadSession(){
  user=null; me="__anon__";
  if(!SB)return;
  try{
    const {data}=await SB.auth.getSession();
    const u=data&&data.session&&data.session.user;
    if(!u)return;
    let prof=null;
    try{const r=await SB.from("profiles").select("id,name,phone,email,role").eq("id",u.id).maybeSingle(); prof=r&&r.data?r.data:null}catch(e){}
    const md=u.user_metadata||{};
    user={id:u.id,name:(prof&&prof.name)||md.full_name||md.name||"Хэрэглэгч",phone:(prof&&prof.phone)||"",email:realEmail((prof&&prof.email)||u.email||""),
      username:md.username||"",provider:(u.app_metadata&&u.app_metadata.provider)||"email",role:(prof&&prof.role)||"user"};
    me=u.id;
  }catch(e){console.error("session:",e)}
}
async function loadCategories(){
  if(!SB)return;
  try{
    const {data,error}=await SB.rpc("get_categories",{});
    if(error||!Array.isArray(data)||!data.length)return;
    const cats=[],subs={},subs2={};
    data.forEach(r=>{
      if(!r||!r.cat)return;
      cats.push([r.cat,r.icon||"📦"]);
      const map=(r.subs&&typeof r.subs==="object"&&!Array.isArray(r.subs))?r.subs:{};
      const s1=[],m2={};
      Object.keys(map).forEach(sub=>{
        s1.push(sub);
        const arr=Array.isArray(map[sub])?map[sub].map(String).filter(Boolean):[];
        if(arr.length)m2[sub]=arr;
      });
      subs[r.cat]=s1;
      if(Object.keys(m2).length)subs2[r.cat]=m2;
    });
    if(!cats.length)return;
    CATS.length=0; CATS.push(...cats);
    Object.keys(SUBS).forEach(k=>delete SUBS[k]); Object.assign(SUBS,subs);
    Object.keys(SUBS2).forEach(k=>delete SUBS2[k]); Object.assign(SUBS2,subs2);
  }catch(e){}
}
async function loadAreas(){
  if(!SB)return;
  try{
    const {data,error}=await SB.rpc("get_areas",{});
    if(error||!Array.isArray(data))return;
    const arr=data.map(x=>String(x||"").trim()).filter(Boolean);
    if(arr.length){AREAS.length=0;AREAS.push(...arr)}
  }catch(e){}
}
async function loadVipPlans(){
  if(!SB)return;
  try{
    const {data,error}=await SB.from("vip_plans").select("id,days,price,label,tag,sort").order("sort",{ascending:true});
    if(error||!Array.isArray(data))return;
    const list=data.filter(p=>p&&p.id&&Number(p.days)>0).map(p=>({id:String(p.id),days:Number(p.days),price:Number(p.price)||0,label:String(p.label||""),tag:String(p.tag||"")}));
    if(list.length){VIP_PLANS.length=0;VIP_PLANS.push(...list)}
  }catch(e){}
}
async function loadAds(){
  ads=[];
  if(!SB){updateFavCount();return}
  try{
    const {data,error}=await SB.from("ads").select("*").order("id",{ascending:false}).limit(1000);
    if(error)throw error;
    const seen=new Set();
    ads=(data||[]).map(rowToAd).filter(a=>{if(!a.id||seen.has(a.id))return false;seen.add(a.id);return true});
  }catch(e){console.error("loadAds:",e);toast("Зар ачаалахад алдаа гарлаа. Хуудсыг дахин ачаална уу");}
  updateFavCount();
}
async function loadShops(){
  shopRows=[];
  if(!SB)return;
  try{
    const {data,error}=await SB.from("shops").select("*").order("created_at",{ascending:false}).limit(500);
    if(error)throw error;
    shopRows=(data||[]).map(rowToShop).filter(s=>s&&s.id&&s.owner&&s.status==="active");
  }catch(e){console.error("loadShops:",e)}
}
async function loadUserData(){
  favs=new Set(); reports={}; notifs=[]; myShop=null; walletState={balance:0,txs:[]}; msgUnread=0;
  if(!user||!SB){updateFavCount();updateNotifCount();updateMsgCount();return}
  try{
    const [f,r,s,w,t,n,mc]=await Promise.all([
      SB.from("favorites").select("ad_id"),
      SB.from("reports").select("ad_id,created_at").eq("user_id",me),
      SB.from("shops").select("*").eq("owner",me).maybeSingle(),
      SB.from("wallets").select("balance").eq("user_id",me).maybeSingle(),
      SB.from("wallet_transactions").select("*").eq("user_id",me).order("created_at",{ascending:false}).limit(100),
      SB.from("notifications").select("*").order("created_at",{ascending:false}).limit(40),
      SB.rpc("unread_messages_count",{})
    ]);
    (f.data||[]).forEach(x=>favs.add(Number(x.ad_id)));
    (r.data||[]).forEach(x=>{reports[Number(x.ad_id)]=Date.parse(x.created_at)||Date.now()});
    if(s.data)myShop=rowToShop(s.data);
    walletState={balance:Number(w.data&&w.data.balance||0),txs:(t.data||[]).map(rowToTx)};
    notifs=(n.data||[]).map(rowToNotif);
    msgUnread=Number(mc&&mc.data)||0;
  }catch(e){console.error("loadUserData:",e)}
  updateFavCount(); updateNotifCount(); updateMsgCount();
}
async function refreshWallet(){
  if(!user||!SB)return;
  try{
    const [w,t,n]=await Promise.all([
      SB.from("wallets").select("balance").eq("user_id",me).maybeSingle(),
      SB.from("wallet_transactions").select("*").eq("user_id",me).order("created_at",{ascending:false}).limit(100),
      SB.from("notifications").select("*").order("created_at",{ascending:false}).limit(40)
    ]);
    walletState={balance:Number(w.data&&w.data.balance||0),txs:(t.data||[]).map(rowToTx)};
    notifs=(n.data||[]).map(rowToNotif);
    updateNotifCount();
  }catch(e){console.error("refreshWallet:",e)}
}
const fmtDate=ts=>{if(!ts)return"";const d=new Date(ts),p=n=>String(n).padStart(2,"0");return d.getFullYear()+"."+p(d.getMonth()+1)+"."+p(d.getDate())};
const fmtTime=ts=>{if(!ts)return"";const d=new Date(ts),p=n=>String(n).padStart(2,"0");return fmtDate(ts)+" "+p(d.getHours())+":"+p(d.getMinutes())};
const fmtPhoneRaw=p=>p?String(p).replace(/(\d{4})(?=\d)/g,"$1 ").trim():"";
/* ---------- Хэтэвч, төлбөр, VIP багц (серверийн RPC) ---------- */
/* Хэтэвч түр хаалттай эсэх: config.js дахь WALLET_ENABLED. false үед хэтэвч/VIP товчнууд нуугдана */
const WALLET_ON=!!((window.APP_CONFIG||{}).WALLET_ENABLED);
const walletOpen=()=>WALLET_ON;
function applyWalletGate(){
  document.querySelectorAll(WALLET_ON?"[data-wallet-off]":"[data-wallet-only]").forEach(el=>el.remove());
}
const VIP_PLANS=[
  {id:"d7",days:7,price:5000,label:"7 хоног",tag:""},
  {id:"d14",days:14,price:8000,label:"14 хоног",tag:"Хэмнэлттэй"},
  {id:"d30",days:30,price:12000,label:"30 хоног",tag:"Хамгийн ашигтай"}
];
const VIP_DAY=86400000, TOPUP_MIN=5000, TOPUP_MAX=1000000;
const vipPlan=id=>VIP_PLANS.find(p=>p.id===id)||null;
const paidVipActive=a=>!!(a&&a.vip&&(!a.vipUntil||a.vipUntil>Date.now()));
const isVipActive=a=>!!(a&&(paidVipActive(a)||a.feat));
const vipTag=a=>paidVipActive(a)?"⭐ VIP":"⭐ Онцлох";
const NEW_CMP=(a,b)=>Number(isVipActive(b))-Number(isVipActive(a))||(((b.bumpedAt||b.created)||0)-((a.bumpedAt||a.created)||0))||((b.id||0)-(a.id||0));
/* Зар 30 хоног идэвхтэй; хугацаа дууссан зарыг сервер (RLS) зөвхөн эзэнд нь харуулна */
const AD_DAYS=30, RENEW_SOON_DAYS=3;
const adExpired=a=>!!(a&&a.expiresAt&&a.expiresAt<=Date.now());
const AD_ST={active:["Идэвхтэй","ok"],pending:["Хяналт хүлээж байна","wait"],revision:["Засвар шаардсан","warn"],rejected:["Татгалзсан","bad"],hidden:["Нуугдсан","off"]};
const adStatus=a=>(a&&a.status)||"active";
const adLive=a=>adStatus(a)==="active"&&!adExpired(a);
const adDaysLeft=a=>a&&a.expiresAt?Math.max(0,Math.ceil((a.expiresAt-Date.now())/86400000)):0;
const adRenewSoon=a=>!!(a&&!adExpired(a)&&a.expiresAt&&adDaysLeft(a)<=RENEW_SOON_DAYS);
function vipLeftTxt(until){
  const ms=(until||0)-Date.now();
  if(ms<=0)return "хугацаа дууссан";
  const d=Math.floor(ms/VIP_DAY), h=Math.floor(ms%VIP_DAY/3600000), m=Math.max(1,Math.ceil(ms%3600000/60000));
  if(d>=1)return d+" өдөр"+(h?" "+h+" цаг":"")+" үлдсэн";
  if(h>=1)return h+" цаг"+(m?" "+m+" мин":"")+" үлдсэн";
  return m+" мин үлдсэн";
}
const PAY_ST={paid:["Амжилттай","ok"],pending:["Шалгагдаж байгаа","wait"],cancelled:["Цуцлагдсан","no"]};
const TOPUP_METHODS={qpay:"QPay (демо)",bank:"Банкны шилжүүлэг (демо)"};
function loadWallet(){return walletState}
function walletChanged(){if(typeof window.onWalletChange==="function")window.onWalletChange()}
let walletRpcBusy=false;
async function runWalletRpc(fn,args,okMsg){
  if(!SB){toast("Серверт холбогдоогүй байна");return false}
  if(walletRpcBusy)return false;
  walletRpcBusy=true;
  try{
    const {data,error}=await SB.rpc(fn,args);
    if(error){toast(errText(error));walletChanged();return false}
    await refreshWallet();
    if(okMsg)toast(okMsg);
    walletChanged();
    return data;
  }catch(e){toast(errText(e));walletChanged();return false}
  finally{walletRpcBusy=false}
}
function topupTxById(id){
  const sid=String(id);
  const own=walletState.txs.find(x=>String(x.id)===sid);
  if(own)return own;
  try{if(typeof adminPay!=="undefined"&&adminPay&&Array.isArray(adminPay.txs))return adminPay.txs.find(x=>String(x.id)===sid)||null}catch(e){}
  return null;
}
function confirmTopup(id){
  const t=topupTxById(id);
  const msg=t&&t.type==="topup"&&t.amount?"Төлбөр баталгаажлаа. Хэтэвчинд "+money0(t.amount)+" нэмэгдлээ":"Төлбөр баталгаажлаа";
  return runWalletRpc("confirm_topup",{p_tx:String(id)},msg);
}
function cancelTopup(id){
  return runWalletRpc("cancel_topup",{p_tx:String(id)},"Төлбөр цуцлагдлаа");
}
/* ---------- Ноорог (зар оруулах хуудсанд) ---------- */
const DRAFT_KEY="bgz4_draft", DRAFT_TTL=7*86400000;
let draftMem=null, draftQ=Promise.resolve();
async function persistDraftRun(d){
  const ok=await idbSet("draft",d);
  if(ok)return;
  const meta={...d,images:[],nimg:d.images.length};
  if(!LS.set(DRAFT_KEY,d)&&!LS.set(DRAFT_KEY,meta))LS.del(DRAFT_KEY);
}
function dropDraft(){
  draftMem=null; LS.del(DRAFT_KEY);
  draftQ=draftQ.then(()=>idbDel("draft"),()=>idbDel("draft"));
  return draftQ;
}
async function initDraft(){
  const a=await idbGet("draft"), b=LS.get(DRAFT_KEY,null);
  const va=a&&typeof a==="object"?a:null, vb=b&&typeof b==="object"?b:null;
  let d=null;
  if(va&&vb)d=(vb.ts||0)>(va.ts||0)?vb:va;
  else d=va||vb;
  if(!d)return;
  if(!d.ts||Date.now()-d.ts>DRAFT_TTL){dropDraft();return}
  if(!Array.isArray(d.images))d.images=[];
  /* LS-ийн хураангуйд зураг байхгүй тул зурагтай хуучин хувилбараас нөхнө */
  if(!d.images.length&&d.nimg>0&&va&&Array.isArray(va.images)&&va.images.length)d.images=va.images;
  draftMem=d;
}
function loadDraft(){
  const d=draftMem;
  if(!d||typeof d!=="object")return null;
  if(!d.ts||Date.now()-d.ts>DRAFT_TTL){dropDraft();return null}
  if(!Array.isArray(d.images))d.images=[];
  return d;
}
/* ---------- Мэдэгдэл, toast, flash ---------- */
function notifList(){return notifs}
async function notify(text){
  if(!user||!SB||!text)return;
  try{
    const {data,error}=await SB.rpc("add_notification",{p_text:String(text)});
    if(error||!data)return;
    notifs.unshift(rowToNotif(data));
    if(notifs.length>40)notifs.length=40;
    updateNotifCount();
  }catch(e){}
}
let tt;
function toast(m){const t=$("toast");if(!t)return;t.textContent=m;t.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("show"),2600)}
function flash(m){try{sessionStorage.setItem("bgz4_flash",m)}catch(e){}}
/* ---------- Толгой, хөл ---------- */
/* "Цэнхэр тэнгэр" emblem: chamfered navy badge + sky-blue sun-disc + "Б" + sun-yellow diamond */
let logoSeq=0;
const logoSVG=()=>{const u=++logoSeq;return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs><radialGradient id="lgSun${u}" cx="36%" cy="28%" r="82%"><stop offset="0" stop-color="#eaf6ff"/><stop offset=".38" stop-color="#8fc9ff"/><stop offset=".72" stop-color="#3b8bff"/><stop offset="1" stop-color="#1558cc"/></radialGradient><linearGradient id="lgEdge${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fd3ff"/><stop offset=".55" stop-color="#3b8bff"/><stop offset="1" stop-color="#103f8f"/></linearGradient><clipPath id="lgDisc${u}"><circle cx="32" cy="31" r="20"/></clipPath></defs><path d="M14 2H50L62 14V50L50 62H14L2 50V14Z" fill="#0c1e39" stroke="url(#lgEdge${u})" stroke-width="2.5"/><circle cx="32" cy="31" r="20" fill="url(#lgSun${u})"/><g clip-path="url(#lgDisc${u})"><path d="M8 46L22 44L32 46.5L42 43L56 45V56H8Z" fill="#0e2a52"/><path d="M8 49.5H24L29 47.5H43L47 49.5H56V56H8Z" fill="#081b36"/><path d="M8 38H25M41 38H56" stroke="#0e2a52" stroke-width="1.5" opacity=".5"/></g><text x="32" y="39.5" text-anchor="middle" font-family="Bahnschrift,'Segoe UI',Arial,sans-serif" font-weight="800" font-size="27" fill="#ffffff">Б</text><path d="M46 9l4 4-4 4-4-4z" fill="#ffd84d"/></svg>`};
function updateAdminLink(){
  const a=$("footAdmin");if(!a)return;
  a.hidden=!(user&&user.role==="admin");
}
function updateAccount(){
  updateAdminLink();
  const b=$("accountBtn");if(!b)return;
  if(user){b.innerHTML=ic("user")+'<span class="an">'+esc(user.name)+"</span>";b.href="profile.html";b.title="Профайл";}
  else{b.textContent="Нэвтрэх";b.href="login.html";b.title="Нэвтрэх";}
}
function updateFavCount(){
  const c=$("favCount");if(!c)return;
  c.textContent=favs.size?" "+favs.size:"";
}
function updateNotifCount(){
  const b=$("notifBtn"), c=$("notifCount"); if(!b)return;
  const n=notifList().length;
  if(c){c.textContent=n?(n>9?"9+":String(n)):"";c.hidden=!n}
  const lb=n?"Мэдэгдэл ("+n+")":"Мэдэгдэл";
  b.title=lb; b.setAttribute("aria-label",lb);
  b.classList.toggle("has",n>0);
}
function updateMsgCount(){
  const b=$("msgBtn"), c=$("msgCount"); if(!b)return;
  const n=Number(msgUnread)||0;
  if(c){c.textContent=n?(n>9?"9+":String(n)):"";c.hidden=!n}
  const lb=n?"Мессеж ("+n+")":"Мессеж";
  b.title=lb; b.setAttribute("aria-label",lb);
  b.classList.toggle("has",n>0);
}
function toggleNav(){
  const n=$("navlinks"), b=document.querySelector(".menu");
  if(!n||!b)return;
  const open=n.classList.toggle("open");
  b.setAttribute("aria-expanded",open?"true":"false");
}
function closeNav(){
  const n=$("navlinks");if(n)n.classList.remove("open");
  const b=document.querySelector(".menu"); if(b)b.setAttribute("aria-expanded","false");
}
const THEME_IC={
moon:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/></svg>',
sun:'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>'
};
const MENU_IC='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const BELL_IC='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
function renderHeader(active){
  const el=$("siteHeader"); if(!el)return;
  const link=(href,label,key,cls)=>`<a href="${href}"${active===key?' aria-current="page"':""}${cls?` class="${cls}"`:""}>${label}</a>`;
  el.innerHTML=`<header><div class="wrap nav">
  <a class="brand" href="index.html"><div class="logo">${logoSVG()}</div><div><b>БАГАНУУРЫН ЗАР</b><small>НЭГ ДОР · БҮХ ТӨРЛИЙН ЗАР</small></div></a>
  <nav class="navlinks" id="navlinks" aria-label="Үндсэн цэс">
    ${link("index.html","Нүүр","home")}${WALLET_ON?link("wallet.html","Хэтэвч","wallet","navwallet"):""}${link("my-ads.html","Миний зарууд","my-ads")}${link("favorites.html","Дуртай","favorites")}${link("messages.html","Мессеж","messages")}
  </nav>
  <div class="navact">
    <button class="themeBtn" id="themeBtn" onclick="toggleTheme()" aria-label="Горим солих" title="Горим солих">${THEME_IC.moon}</button>
    <a class="pill" id="msgBtn" href="messages.html" title="Мессеж" aria-label="Мессеж"${active==="messages"?' aria-current="page"':""}>${ic("msg")}<span id="msgCount" class="nbadge" hidden></span></a>
    <a class="pill" id="notifBtn" href="notifications.html" title="Мэдэгдэл" aria-label="Мэдэгдэл"${active==="notifications"?' aria-current="page"':""}>${BELL_IC}<span id="notifCount" class="nbadge" hidden></span></a>
    <a class="pill" id="favBtn" href="favorites.html" title="Хадгалсан зарууд" aria-label="Хадгалсан зарууд">♡<span id="favCount"></span></a>
    <a class="pill" id="accountBtn" href="login.html">Нэвтрэх</a>
    <a class="btn btn-gold" href="post-ad.html">＋ Зар нэмэх</a>
    <button class="menu" onclick="toggleNav()" aria-label="Цэс" aria-expanded="false" aria-controls="navlinks">${MENU_IC}</button>
  </div>
</div>
<div class="wrap mctarow"><a class="btn btn-gold mcta" href="post-ad.html"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Зар нэмэх</a></div></header>`;
  updateAccount(); updateFavCount(); updateNotifCount(); updateMsgCount();
}
function renderFooter(){
  const el=$("siteFooter"); if(!el)return;
  el.innerHTML=`<footer><div class="footorn" aria-hidden="true"></div><div class="wrap">
    <div class="foottop">
      <div><a class="brand footbrand" href="index.html"><div class="logo">${logoSVG()}</div><div><b>БАГАНУУРЫН ЗАР</b><small>НЭГ ДОР · БҮХ ТӨРЛИЙН ЗАР</small></div></a></div>
      <p class="footabout"><strong>Багануурчуудын худалдаа, үйлчилгээний талбар.</strong><br>Зар, дуртай зар, хэрэглэгчийн мэдээлэл серверт аюулгүй хадгалагдана.</p>
    </div>
    <div class="footlinks"><a href="index.html">Нүүр</a><a href="search.html">Бүх зар</a><a href="safety.html">Аюулгүй байдал</a><a href="terms.html">Үйлчилгээний нөхцөл</a>${WALLET_ON?'<a href="wallet.html">Хэтэвч</a>':""}<a href="post-ad.html">Зар нэмэх</a><a href="my-ads.html">Миний зарууд</a><a href="favorites.html">Дуртай</a><a href="notifications.html">Мэдэгдэл</a><a href="messages.html">Мессеж</a><a href="profile.html">Профайл</a><a href="my-shop.html">Миний дэлгүүр</a><a href="admin.html" id="footAdmin" hidden>Админ</a></div>
    <div class="footbase"><span><strong>БАГАНУУРЫН ЗАР</strong><span class="fb-dia" aria-hidden="true"></span>Багануур дүүрэг<span class="fb-dia" aria-hidden="true"></span>Цэнхэр тэнгэр</span><span>Нэг дор · Бүх төрлийн зар</span></div>
  </div></footer>`;
}
/* ---------- Хурдан цэс ---------- */
function renderQuickBar(){
  const el=$("quickBar"); if(!el)return;
  const items=[["home","🏠","Нүүр","index.html"],["shop","🛒","Дэлгүүр","search.html?svc=shop"],["food","🍜","Хоол","search.html?svc=food"],["taxi","🚕","Такси","search.html?svc=taxi"],["call","🔧","Үйлчилгээ","search.html?svc=call"]];
  const page=document.body.dataset.page||"";
  let q=new URLSearchParams(location.search);
  let active="";
  if(page==="home")active="home";
  else if(q.get("svc")&&items.some(i=>i[0]===q.get("svc")))active=q.get("svc");
  else if(q.get("shop"))active="shop";
  el.innerHTML=items.map(([k,ico,label,href])=>`<a class="qb${active===k?" on":""}" href="${href}"${active===k?' aria-current="page"':""}><span class="qbi" aria-hidden="true">${ico}</span>${label}</a>`).join("");
}
/* ---------- Загвар ---------- */
function setTheme(t){
  document.documentElement.dataset.theme=t;
  const b=$("themeBtn"); if(b){b.innerHTML=t=="light"?THEME_IC.sun:THEME_IC.moon;b.title=t=="light"?"Dark горим руу":"Light горим руу"}
  const prev=window.NOIMG, next=noimgSVG(t=="light"?"light":"dark");
  if(prev!==next){
    window.NOIMG=next;
    if(prev)document.querySelectorAll("img[src]").forEach(im=>{if(im.getAttribute("src")===prev||im.src===prev)im.src=next});
  }
  const m=document.querySelector('meta[name="theme-color"]');
  if(m)m.setAttribute("content",t=="light"?"#ffffff":"#0b1d38");
  LS.set("bgz4_theme",t);
}
function toggleTheme(){setTheme(document.documentElement.dataset.theme==="light"?"dark":"light")}
/* ---------- Хайлтын санал (autocomplete) ---------- */
function initSearchSuggest(){
  const inp=$("q"); if(!inp||typeof SB==="undefined"||!SB)return;
  const form=inp.closest("form.search"); if(!form||form.dataset.sug)return;
  form.dataset.sug="1";
  const box=document.createElement("div");
  box.className="sugbox"; box.id="sugBox"; box.hidden=true; box.setAttribute("role","listbox"); box.setAttribute("aria-label","Хайлтын санал");
  document.body.appendChild(box);
  inp.setAttribute("role","combobox"); inp.setAttribute("aria-autocomplete","list"); inp.setAttribute("aria-expanded","false"); inp.setAttribute("aria-controls","sugBox"); inp.setAttribute("autocomplete","off");
  let items=[], idx=-1, seq=0, tmr=null;
  const place=()=>{const r=form.getBoundingClientRect(), left=Math.max(8,r.left); box.style.left=left+"px"; box.style.top=(r.bottom+6)+"px"; box.style.width=Math.max(0,Math.min(r.width,window.innerWidth-left-8))+"px"};
  const close=()=>{
    if(box.hidden)return;
    box.hidden=true; box.innerHTML=""; items=[]; idx=-1;
    inp.setAttribute("aria-expanded","false"); inp.removeAttribute("aria-activedescendant");
  };
  const paint=()=>{
    box.innerHTML=`<div class="sugh">Санал болгож буй зарууд</div>`+items.map((it,i)=>`<button type="button" class="sug${i===idx?" on":""}" role="option" id="sugOpt${i}" data-id="${Number(it.id)||0}" aria-selected="${i===idx}" tabindex="-1">
        <img src="${esc(imgThumb(it.img))}" alt="" onerror="${IMGERR}">
        <span class="sugt"><b>${esc(it.title)}</b><small>${esc(it.sub||it.cat||"")}${it.area?" · "+esc(it.area):""}</small></span>
        <span class="sugp">${money(it.price)}</span>
      </button>`).join("");
    const on=box.querySelector(".sug.on"); if(on&&on.scrollIntoView)on.scrollIntoView({block:"nearest"});
  };
  const fetchSug=async q=>{
    const my=++seq;
    try{
      const {data,error}=await SB.rpc("search_suggest",{p_q:q,p_limit:6});
      if(my!==seq)return;
      if(error||!Array.isArray(data)||inp.value.trim().length<2){close();return}
      items=data.filter(x=>x&&x.id); idx=-1;
      if(!items.length){close();return}
      paint(); box.hidden=false; place(); inp.setAttribute("aria-expanded","true");
    }catch(e){if(my===seq)close()}
  };
  const go=id=>{close(); if(id)location.href="listing.html?id="+encodeURIComponent(id)};
  inp.addEventListener("input",()=>{
    clearTimeout(tmr);
    const q=inp.value.trim();
    if(q.length<2){seq++;close();return}
    tmr=setTimeout(()=>fetchSug(q),180);
  });
  inp.addEventListener("keydown",e=>{
    if(box.hidden||!items.length){if(e.key==="Escape")close();return}
    if(e.key==="ArrowDown"){e.preventDefault();idx=(idx+1)%items.length;paint();inp.setAttribute("aria-activedescendant","sugOpt"+idx)}
    else if(e.key==="ArrowUp"){e.preventDefault();idx=idx<=0?items.length-1:idx-1;paint();inp.setAttribute("aria-activedescendant","sugOpt"+idx)}
    else if(e.key==="Enter"&&idx>=0){e.preventDefault();e.stopPropagation();go(items[idx].id)}
    else if(e.key==="Escape"){e.preventDefault();close()}
  });
  box.addEventListener("mousedown",e=>e.preventDefault());
  box.addEventListener("click",e=>{const b=e.target.closest(".sug"); if(!b)return; e.preventDefault(); go(b.dataset.id)});
  document.addEventListener("click",e=>{if(!form.contains(e.target)&&!box.contains(e.target))close()});
  window.addEventListener("scroll",()=>{if(!box.hidden)place()},{passive:true});
  window.addEventListener("resize",()=>{if(!box.hidden)place()});
  inp.addEventListener("blur",()=>{setTimeout(()=>{if(!box.matches(":hover"))close()},160)});
}
/* ---------- Gmail OAuth-оос буцаж ирэхэд URL hash дээрх токеныг хүлээж авах ---------- */
function oauthNext(){
  let n="";
  try{n=sessionStorage.getItem("bgz4_oauth_next")||"";sessionStorage.removeItem("bgz4_oauth_next")}catch(e){}
  n=String(n||"").trim();
  return /^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(n)?n:"index.html";
}
async function applyAuthHash(){
  if(!SB)return false;
  const h=location.hash||"";
  if(h.length<2||!/^(access_token|refresh_token|error|error_code|error_description)=/.test(h.slice(1)))return false;
  if(/\/reset-password\.html$/i.test(location.pathname))return false;
  const p=new URLSearchParams(h.slice(1));
  const clean=()=>{try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}};
  if(p.get("access_token")&&p.get("refresh_token")){
    try{
      const {data,error}=await SB.auth.setSession({access_token:p.get("access_token"),refresh_token:p.get("refresh_token")});
      if(error)throw error;
      const u=data&&data.session&&data.session.user;
      const md=(u&&u.user_metadata)||{};
      const nm=md.full_name||md.name||"";
      clean();
      flash("Тавтай морил"+(nm?", "+nm:"")+"!");
      location.replace(oauthNext());
      return true;
    }catch(e){clean();flash("Нэвтрэхэд алдаа гарлаа — дахин оролдоно уу");return false}
  }
  const err=(p.get("error")||"").toLowerCase(), desc=(p.get("error_description")||"")+"", code=(p.get("error_code")||"").toLowerCase();
  clean();
  if(/provider is not enabled|unsupported provider|validation_failed/.test(desc.toLowerCase()+" "+code))flash("Энэ нэвтрэх арга одоогоор идэвхгүй байна. Нэвтрэх нэр, нууц үгээр нэвтэрнэ үү");
  else if(/access_denied|cancel|denied/.test(err+" "+desc.toLowerCase()))flash("Нэвтрэх үйлдэл цуцлагдсан байна");
  else flash("Нэвтрэхэд алдаа гарлаа — дахин оролдоно уу");
  return false;
}
/* ---------- Өгөгдөл ачаалах, эхлүүлэх ---------- */
async function boot(active){
  renderHeader(active);
  renderFooter();
  renderQuickBar();
  applyWalletGate();
  initSearchSuggest();
  const savedTheme=LS.get("bgz4_theme",null);
  setTheme(savedTheme||"light");
  if(await applyAuthHash())return;
  await loadSession();
  await Promise.all([loadAds(), loadShops(), loadUserData(), loadCategories(), loadAreas(), loadVipPlans()]);
  await initDraft();
  updateAccount(); updateFavCount(); updateNotifCount(); updateMsgCount();
  let fl=null;
  try{fl=sessionStorage.getItem("bgz4_flash");sessionStorage.removeItem("bgz4_flash")}catch(e){}
  if(fl)setTimeout(()=>toast(fl),300);
}
async function logout(){
  if(!confirm("Гарах уу?"))return;
  try{if(SB)await SB.auth.signOut()}catch(e){}
  user=null; me="__anon__"; favs=new Set(); reports={}; notifs=[]; myShop=null; walletState={balance:0,txs:[]}; msgUnread=0;
  updateAccount(); flash("Та системээс гарлаа");
  location.href="index.html";
}
