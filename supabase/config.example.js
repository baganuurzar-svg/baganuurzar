/* ============================================================
   БАГАНУУРЫН ЗАР — холболтын тохиргоо
   ------------------------------------------------------------
   1. Энэ файлыг хуулж  website/assets/js/config.js  болгож хадгална.
   2. Supabase → Project Settings → API  хэсгээс:
        Project URL      → SUPABASE_URL
        anon / public    → SUPABASE_ANON_KEY
   3. Cloudinary-г Үе 4-т (зураг) нэмэх үед бөглөнө.
   ------------------------------------------------------------
   ЭНЭ ХОЁР УТГА (URL, anon key) ХАМГААЛАЛТТАЙ БИШ — вэбсайтын
   кодонд шууд харагдана, тиймдээ ч болно. ГЭХДЭЭ:
     ❌ service_role key, database password, API secret-ийг
        ХЭЗЭЭ Ч энд битгий хий / хэнээс ч битгий асуу.
   ============================================================ */
window.APP_CONFIG = {
  SUPABASE_URL: "https://xxxxx.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....",

  // Үе 4-т л хэрэгтэй (одоо хоосон орхино):
  CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_UPLOAD_PRESET: ""
};
