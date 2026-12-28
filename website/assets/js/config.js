/* ============================================================
   БАГАНУУРЫН ЗАР — Supabase холболтын тохиргоо
   Project: baganuuriin-zar · Southeast Asia (Singapore) ap-southeast-1
   Эдгээр нь вэбсайтад нээлттэй байх аюулгүй утгууд (RLS хамгаална).
   service_role / secret key-г энд ХЭЗЭЭ Ч битгий хий.
   ============================================================ */
window.APP_CONFIG = {
  SUPABASE_URL: "https://qwcdxcgxdhpaaazfouja.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_cPJbcbR9xJmafXRWNoOb_g_skZkDeeV",

  // Cloudinary (Үе 4 — зураг upload). Эдгээр нь нээлттэй (unsigned preset) утгууд.
  CLOUDINARY_CLOUD_NAME: "vofp1gaj",
  CLOUDINARY_UPLOAD_PRESET: "baganuur_ads",
  CLOUDINARY_FOLDER: "baganuur/ads",

  // Cloudflare Turnstile CAPTCHA — site key нь нийтэд нээлттэй (формд харагдана).
  // Secret key-г энд БИТГИЙ хийхгүй — Supabase → Authentication → Attack Protection → Captcha хэсэгт өөрөө оруулна.
  TURNSTILE_SITE_KEY: "0x4AAAAAAHF_xi_EohBAHFBn",

  // Хэтэвч / VIP төлбөрийн хэсэг. QPay бэлэн болох хүртэл хаалттай (false).
  // Бэлэн болмогц true болгоод deploy хийнэ — цэс, хуудас, VIP товчнууд бүгд нээгдэнэ.
  WALLET_ENABLED: false
};
