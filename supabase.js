// Supabase client for KerjaKita.
// A publishable key is intended for browser use; protect data with Row Level Security.
const KERJAKITA_SUPABASE_URL = "https://whiuycpnwudoyfvpkuuc.supabase.co";
const KERJAKITA_SUPABASE_KEY = "sb_publishable_aWqRPFGfZY6m5DUElDNBxQ_CHSUCise";
window.kkSupabase = window.supabase.createClient(
  KERJAKITA_SUPABASE_URL,
  KERJAKITA_SUPABASE_KEY
);
