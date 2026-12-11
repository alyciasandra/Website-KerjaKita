// Supabase client for KerjaKita.
// A publishable key is intended for browser use; protect data with Row Level Security.
const KERJAKITA_SUPABASE_URL = "https://whiuycpnwudoyfvpkuuc.supabase.co";
const KERJAKITA_SUPABASE_KEY = "sb_publishable_aWqRPFGfZY6m5DUElDNBxQ_CHSUCise";
// "Ingat saya": dicentang = sesi disimpan di localStorage (tetap login),
// tidak dicentang = di sessionStorage (hilang saat tab ditutup).
const kkAuthStorage = {
  getItem: k => sessionStorage.getItem(k) ?? localStorage.getItem(k),
  setItem: (k, v) => {
    const temp = localStorage.getItem('kk_remember') === '0';
    (temp ? sessionStorage : localStorage).setItem(k, v);
    (temp ? localStorage : sessionStorage).removeItem(k);
  },
  removeItem: k => { sessionStorage.removeItem(k); localStorage.removeItem(k); }
};
window.kkSupabase = window.supabase.createClient(
  KERJAKITA_SUPABASE_URL,
  KERJAKITA_SUPABASE_KEY,
  { auth: { storage: kkAuthStorage } }
);
