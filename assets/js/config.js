/* ============================================================
   Let Me Cook — Environment configuration
   ------------------------------------------------------------
   Fill these in from your Supabase project:
       Dashboard → Project Settings → API
   (SUPABASE_URL + the "anon public" key.)

   NOTE: the anon key is safe to ship in the browser as long as
   Row Level Security is enabled on every table — it can only do
   what your RLS policies allow. Never put the service_role key here.
   ============================================================ */
window.LMC_CONFIG = {
  SUPABASE_URL: "",       // e.g. "https://abcdefghijkl.supabase.co"
  SUPABASE_ANON_KEY: "",  // e.g. "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  STORAGE_BUCKET: "recipe-images",
};
