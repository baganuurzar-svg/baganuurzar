/* Supabase клиент (config.js дээр суурилна) */
(function(){
  const c=window.APP_CONFIG||{};
  if(!window.supabase||!c.SUPABASE_URL||!c.SUPABASE_ANON_KEY){window.SB=null;return}
  try{
    window.SB=window.supabase.createClient(c.SUPABASE_URL,c.SUPABASE_ANON_KEY,{
      auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
    });
  }catch(e){console.error("SB init:",e);window.SB=null}
})();
