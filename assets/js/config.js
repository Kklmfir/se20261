/* ============================================================
   Let Me Cook — browser configuration
   ------------------------------------------------------------
   GENERATED FILE — do not edit by hand.

   Source of truth: `.env` (git-ignored), created from `.env.example`.
   Regenerate after changing credentials:

       npm run env:build

   Why this file can be committed: the Supabase browser key is a
   public credential by design, whether it is a `sb_publishable_`
   key or the legacy `anon` JWT. Every read and write it permits
   is restricted by Row Level Security as defined in `schema.sql`.

   Secret credentials — `sb_secret_` keys and the legacy
   `service_role` JWT — bypass row-level security entirely and
   must never appear in this file or anywhere a browser can read.

   With blank values the application runs in demo mode using local
   sample data, so the UI is fully usable before Supabase has been
   provisioned.
   ============================================================ */
window.LMC_CONFIG = {
  SUPABASE_URL: "https://hfphpspkuwqereskltjl.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_if2koVjOX7QfVLHNUVDa_w_omEBfJQH",
  STORAGE_BUCKET: "recipe-images",
  HCAPTCHA_SITE_KEY: "",
};
