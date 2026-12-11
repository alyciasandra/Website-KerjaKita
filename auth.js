// KerjaKita authentication (Supabase Auth)
(() => {
  const client = window.kkSupabase;
  const root = document.getElementById('auth-root');
  if (!client || !root) return;
  let mode = 'login';
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const show = (message = '', isError = false) => {
    root.style.pointerEvents = 'auto';
    root.innerHTML = `
      <div style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#f6f5fb;font-family:'Plus Jakarta Sans',sans-serif">
        <div style="width:min(440px,100%);background:white;border:1px solid #e8e5f2;border-radius:22px;padding:30px;box-shadow:0 18px 55px #24164b18">
          <div style="font-size:25px;font-weight:800;color:#21164f;margin-bottom:8px">Kerja<span style="color:#6b4bf4">Kita</span></div>
          <h2 style="margin:18px 0 6px;color:#21164f">${mode === 'login' ? 'Masuk ke akunmu' : 'Buat akun KerjaKita'}</h2>
          <p style="margin:0 0 22px;color:#77738b;font-size:14px">${mode === 'login' ? 'Masuk untuk melihat bookmark dan lamaranmu.' : 'Daftar untuk mulai mencari pekerjaan yang sesuai.'}</p>
          <form id="kk-auth-form" style="display:grid;gap:12px">
            ${mode === 'signup' ? '<label style="font-size:13px;font-weight:700">Nama lengkap<input name="name" required placeholder="Nama kamu" autocomplete="name" style="display:block;width:100%;box-sizing:border-box;padding:13px;margin-top:6px;border:1px solid #ddd8eb;border-radius:10px;font:inherit"></label>' : ''}
            <label style="font-size:13px;font-weight:700">Email<input name="email" type="email" required placeholder="nama@email.com" autocomplete="email" style="display:block;width:100%;box-sizing:border-box;padding:13px;margin-top:6px;border:1px solid #ddd8eb;border-radius:10px;font:inherit"></label>
            <label style="font-size:13px;font-weight:700">Password<input name="password" type="password" required minlength="6" placeholder="Minimal 6 karakter" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" style="display:block;width:100%;box-sizing:border-box;padding:13px;margin-top:6px;border:1px solid #ddd8eb;border-radius:10px;font:inherit"></label>
            <div id="kk-auth-message" role="status" style="font-size:13px;color:${isError ? '#c0392b' : '#287a55'}">${esc(message)}</div>
            <button id="kk-auth-submit" type="submit" style="border:0;border-radius:11px;padding:14px;background:#5b3df5;color:white;font-weight:700;font-size:15px;cursor:pointer">${mode === 'login' ? 'Masuk' : 'Daftar'}</button>
          </form>
          <p style="text-align:center;font-size:13px;color:#77738b;margin:20px 0 0">
            ${mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}
            <button id="kk-auth-switch" type="button" style="border:0;background:none;color:#5b3df5;font-weight:700;cursor:pointer">${mode === 'login' ? 'Daftar sekarang' : 'Masuk'}</button>
          </p>
        </div>
      </div>`;
    document.getElementById('kk-auth-switch').onclick = () => { mode = mode === 'login' ? 'signup' : 'login'; show(); };
    document.getElementById('kk-auth-form').onsubmit = async event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const email = String(form.get('email') || '').trim();
      const password = String(form.get('password') || '');
      const name = String(form.get('name') || '').trim();
      const submit = document.getElementById('kk-auth-submit');
      const msg = document.getElementById('kk-auth-message');
      submit.disabled = true; submit.textContent = 'Memproses...'; msg.textContent = '';
      try {
        if (mode === 'signup') {
          const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: name } } });
          if (error) throw error;
          if (data.session && data.user) {
            const { error: profileError } = await client.from('profiles').upsert({ id: data.user.id, full_name: name }, { onConflict: 'id' });
            if (profileError) throw profileError;
          } else {
            show('Pendaftaran berhasil. Cek email untuk verifikasi, lalu masuk kembali.');
            return;
          }
        } else {
          const { error } = await client.auth.signInWithPassword({ email, password });
          if (error) throw error;
        }
      } catch (error) {
        msg.textContent = error.message || 'Terjadi kesalahan. Coba lagi.';
        msg.style.color = '#c0392b';
        submit.disabled = false; submit.textContent = mode === 'login' ? 'Masuk' : 'Daftar';
      }
    };
  };
  window.kkLogout = async () => {
    const { error } = await client.auth.signOut();
    if (error) alert(error.message);
  };
  const enterApp = async session => {
    if (session?.user) {
      root.style.display = 'none'; root.style.pointerEvents = 'none'; document.body.style.overflow = '';
      window.kkCurrentUser = session.user;
      let { data: profile } = await client.from('profiles')
        .select('full_name, phone, bio, city')
        .eq('id', session.user.id)
        .maybeSingle();
      if (!profile) {
        profile = {
          full_name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || '',
          phone: '', bio: '', city: ''
        };
        await client.from('profiles').upsert({
          id: session.user.id,
          full_name: profile.full_name
        }, { onConflict: 'id' });
      }
      if (typeof S !== 'undefined') {
        const displayName = profile.full_name || session.user.user_metadata?.full_name || session.user.email?.split('@')[0];
        if (displayName) S.pf.nama = displayName;
        S.pf.email = session.user.email || S.pf.email;
        if (profile.phone) S.pf.hp = profile.phone;
        if (profile.city) S.pf.lokasi = profile.city;
        if (profile.bio) S.pf.bio = profile.bio;
        try { localStorage.setItem('kk2', JSON.stringify(S)); } catch (e) {}
        if (typeof route === 'function') route();
      }
    } else {
      root.style.display = 'block'; root.style.pointerEvents = 'auto'; document.body.style.overflow = 'hidden';
      window.kkCurrentUser = null; mode = 'login'; show();
    }
  };
  client.auth.getSession().then(({ data }) => enterApp(data.session));
  client.auth.onAuthStateChange((_event, session) => { setTimeout(() => enterApp(session), 0); });
})();