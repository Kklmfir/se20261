/* ============================================================
   Let Me Cook — browser configuration
   ------------------------------------------------------------
   GENERATED FILE — do not edit by hand.

   Source of truth: `.env` (git-ignored), created from `.env.example`.
   Regenerate after changing credentials:

       npm run env:build

   Why this file can be committed: the Supabase anon key is a
   public, browser-scoped credential by design. Every read and
   write it permits is restricted by Row Level Security in
   `schema.sql`. The `service_role` key bypasses RLS and must
   never appear here — see `.env.example`.

   With blank values the application runs in demo mode using
   local sample data, so the UI is fully usable before Supabase
   has been provisioned.
   ============================================================ */
window.LMC_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  STORAGE_BUCKET: "recipe-images",
};
