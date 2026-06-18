/* ===================================================================
   Zipp — configuration
   -------------------------------------------------------------------
   Paste your Supabase project credentials below to go LIVE.
   Find them in: Supabase Dashboard → Project Settings → API
     • Project URL        → SUPABASE_URL
     • Project API keys → anon / public  → SUPABASE_ANON_KEY

   Leave them blank to keep running the offline localStorage DEMO.
=================================================================== */
window.ZIPP_CONFIG = {
  SUPABASE_URL:      "https://huludeaboefbgchlouoe.supabase.co",   // e.g. "https://abcdefgh.supabase.co"  (NO path after .co)
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh1bHVkZWFib2VmYmdjaGxvdW9lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0Njk0ODEsImV4cCI6MjA5NzA0NTQ4MX0.im11wI8ow-PWoyDwMSORK1jJqFTVsZU68S0S-q_-4YE",   // e.g. "eyJhbGciOi...."  (the long public anon key)
};

// LIVE when both values are filled in. Read by store.js and supabase.js.
window.ZIPP_LIVE = !!(window.ZIPP_CONFIG.SUPABASE_URL && window.ZIPP_CONFIG.SUPABASE_ANON_KEY);
