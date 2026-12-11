// KerjaKita authentication (Supabase Auth)
// Web bisa dibuka tanpa login (mode guest). Tombol "Login" ada di pojok kanan atas.
(() => {
  const client = window.kkSupabase;
  const root = document.getElementById('auth-root');
  if (!client || !root) return;
  let mode = 'login';
  let pendingEmail = '';
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const field = 'display:block;width:100%;box-sizing:border-box;padding:13px;margin-top:6px;border:1px solid #ddd8eb;border-radius:10px;font:inherit';

  const hide = () => {
    root.innerHTML = ''; root.style.display = 'none'; root.style.pointerEvents = 'none';
    document.body.style.overflow = '';
  };

  const showVerify = (note = '') => {
    root.style.display = 'block'; root.style.pointerEvents = 'auto'; document.body.style.overflow = 'hidden';
    root.innerHTML = `
      <div id="kk-auth-bg" style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#1b123f88;font-family:'Plus Jakarta Sans',sans-serif">
        <div style="position:relative;width:min(440px,100%);background:white;border:1px solid #e8e5f2;border-radius:22px;padding:30px;box-shadow:0 18px 55px #24164b30;text-align:center">
          <button id="kk-auth-close" type="button" aria-label="Tutup" style="position:absolute;top:14px;right:14px;width:34px;height:34px;border:0;border-radius:50%;background:#f3f1fa;color:#21164f;font-size:20px;cursor:pointer">×</button>
          <div style="width:72px;height:72px;margin:6px auto 16px;border-radius:50%;background:#efeafe;display:grid;place-items:center">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#5b3df5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
          </div>
          <h2 style="margin:0 0 8px;color:#21164f">Check your email</h2>
          <p style="margin:0 0 6px;color:#77738b;font-size:14px">Kami sudah mengirim link verifikasi ke</p>
          <p style="margin:0 0 18px;color:#21164f;font-weight:800;word-break:break-all">${esc(pendingEmail)}</p>
          <div style="text-align:left;background:#f6f5fb;border-radius:14px;padding:14px 16px;font-size:13.5px;color:#4a4560;line-height:1.7">
            1. Buka email dari <b>Supabase Auth</b><br>
            2. Klik link <b>Confirm your mail</b><br>
            3. Kembali ke sini, lalu klik <b>Login</b><br>
            <span style="color:#77738b">Tidak ada di inbox? Cek folder <b>Spam</b> atau <b>Promosi</b>.</span>
          </div>
          <div id="kk-auth-message" role="status" style="font-size:13px;margin-top:12px;color:#287a55">${esc(note)}</div>
          <button id="kk-verify-done" type="button" style="width:100%;margin-top:12px;border:0;border-radius:11px;padding:14px;background:#5b3df5;color:white;font-weight:700;font-size:15px;cursor:pointer">Sudah verifikasi, Login</button>
          <button id="kk-verify-resend" type="button" style="margin-top:14px;border:0;background:none;color:#5b3df5;font-weight:700;font-size:13px;cursor:pointer">Kirim ulang email verifikasi</button>
        </div>
      </div>`;
    document.getElementById('kk-auth-close').onclick = hide;
    document.getElementById('kk-auth-bg').onclick = e => { if (e.target.id === 'kk-auth-bg') hide(); };
    document.getElementById('kk-verify-done').onclick = () => { mode = 'login'; show(); };
    document.getElementById('kk-verify-resend').onclick = async e => {
      const btn = e.currentTarget, msg = document.getElementById('kk-auth-message');
      btn.disabled = true; btn.textContent = 'Mengirim...';
      const { error } = await client.auth.resend({ type: 'signup', email: pendingEmail, options: { emailRedirectTo: location.origin + location.pathname } });
      msg.style.color = error ? '#c0392b' : '#287a55';
      msg.textContent = error ? (/rate|seconds/i.test(error.message) ? 'Tunggu sebentar sebelum kirim ulang.' : error.message) : 'Email verifikasi sudah dikirim ulang.';
      btn.disabled = false; btn.textContent = 'Kirim ulang email verifikasi';
    };
  };

  const show = (message = '', isError = false) => {
    root.style.display = 'block'; root.style.pointerEvents = 'auto'; document.body.style.overflow = 'hidden';
    root.innerHTML = `
      <div id="kk-auth-bg" style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#1b123f88;font-family:'Plus Jakarta Sans',sans-serif">
        <div style="position:relative;width:min(440px,100%);background:white;border:1px solid #e8e5f2;border-radius:22px;padding:30px;box-shadow:0 18px 55px #24164b30">
          <button id="kk-auth-close" type="button" aria-label="Tutup" style="position:absolute;top:14px;right:14px;width:34px;height:34px;border:0;border-radius:50%;background:#f3f1fa;color:#21164f;font-size:20px;cursor:pointer">×</button>
          <div style="font-size:25px;font-weight:800;color:#21164f;margin-bottom:8px">Kerja<span style="color:#6b4bf4">Kita</span></div>
          <h2 style="margin:18px 0 6px;color:#21164f">${mode === 'login' ? 'Login ke akunmu' : 'Sign up akun KerjaKita'}</h2>
          <p style="margin:0 0 22px;color:#77738b;font-size:14px">${mode === 'login' ? 'Login untuk menyimpan lowongan dan melamar.' : 'Sign up untuk mulai mencari pekerjaan yang sesuai.'}</p>
          <form id="kk-auth-form" style="display:grid;gap:12px">
            ${mode === 'signup' ? `<label style="font-size:13px;font-weight:700">Nama lengkap<input name="name" required placeholder="Nama kamu" autocomplete="name" style="${field}"></label>` : ''}
            <label style="font-size:13px;font-weight:700">Email<input name="email" type="email" required placeholder="nama@email.com" autocomplete="email" value="${esc(pendingEmail || localStorage.getItem('kk_email'))}" style="${field}"></label>
            <label style="font-size:13px;font-weight:700">Password<input name="password" type="password" required minlength="6" placeholder="Minimal 6 karakter" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" style="${field}"></label>
            ${mode === 'signup'
              ? `<label style="font-size:13px;font-weight:700">Konfirmasi password<input name="confirm" type="password" required minlength="6" placeholder="Ketik ulang password" autocomplete="new-password" style="${field}"></label>`
              : `<label style="display:flex;align-items:center;gap:8px;margin:0;font-size:13px;color:#4a4560;cursor:pointer"><input name="remember" type="checkbox" ${localStorage.getItem('kk_remember') === '0' ? '' : 'checked'} style="width:16px;height:16px;accent-color:#5b3df5">Ingat saya</label>`}
            <div id="kk-auth-message" role="status" style="font-size:13px;color:${isError ? '#c0392b' : '#287a55'}">${esc(message)}</div>
            <button id="kk-auth-submit" type="submit" style="border:0;border-radius:11px;padding:14px;background:#5b3df5;color:white;font-weight:700;font-size:15px;cursor:pointer">${mode === 'login' ? 'Login' : 'Sign Up'}</button>
          </form>
          <p style="text-align:center;font-size:13px;color:#77738b;margin:20px 0 0">
            ${mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}
            <button id="kk-auth-switch" type="button" style="border:0;background:none;color:#5b3df5;font-weight:700;cursor:pointer">${mode === 'login' ? 'Sign up' : 'Login'}</button>
          </p>
        </div>
      </div>`;
    document.getElementById('kk-auth-close').onclick = hide;
    document.getElementById('kk-auth-bg').onclick = e => { if (e.target.id === 'kk-auth-bg') hide(); };
    document.getElementById('kk-auth-switch').onclick = () => { mode = mode === 'login' ? 'signup' : 'login'; show(); };
    document.getElementById('kk-auth-form').onsubmit = async event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const email = String(form.get('email') || '').trim();
      const password = String(form.get('password') || '');
      const name = String(form.get('name') || '').trim();
      const submit = document.getElementById('kk-auth-submit');
      const msg = document.getElementById('kk-auth-message');
      if (mode === 'signup' && password !== String(form.get('confirm') || '')) {
        msg.textContent = 'Konfirmasi password tidak sama.';
        msg.style.color = '#c0392b';
        return;
      }
      const remember = mode === 'signup' || form.get('remember') === 'on';
      localStorage.setItem('kk_remember', remember ? '1' : '0');
      if (remember) localStorage.setItem('kk_email', email);
      else localStorage.removeItem('kk_email');
      submit.disabled = true; submit.textContent = 'Memproses...'; msg.textContent = '';
      try {
        if (mode === 'signup') {
          const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: location.origin + location.pathname } });
          if (error) throw error;
          if (data.session && data.user) {
            const { error: profileError } = await client.from('profiles').upsert({ id: data.user.id, full_name: name }, { onConflict: 'id' });
            if (profileError) throw profileError;
          } else {
            pendingEmail = email;
            showVerify();
            return;
          }
        } else {
          const { error } = await client.auth.signInWithPassword({ email, password });
          if (error && /not confirmed/i.test(error.message)) {
            pendingEmail = email;
            showVerify('Email ini belum diverifikasi. Klik link di email dulu ya.');
            return;
          }
          if (error) throw error;
        }
      } catch (error) {
        msg.textContent = /invalid login/i.test(error.message || '') ? 'Email atau password salah.' : /already registered/i.test(error.message || '') ? 'Email ini sudah terdaftar. Silakan Login.' : (error.message || 'Terjadi kesalahan. Coba lagi.');
        msg.style.color = '#c0392b';
        submit.disabled = false; submit.textContent = mode === 'login' ? 'Login' : 'Sign Up';
      }
    };
  };

  window.kkOpenLogin = (m = 'login') => { mode = m; show(); };
  window.kkLogout = async () => {
    if (!window.kkCurrentUser) return window.kkOpenLogin();
    cf('Yakin mau logout?', async () => {
      const { error } = await client.auth.signOut();
      if (error) alert(error.message); else toast('Kamu sudah logout');
    });
  };

  // Pojok kanan atas: tombol "Login" untuk guest, inisial nama untuk yang sudah login
  const decorate = () => {
    const av = document.getElementById('av');
    if (!av) return;
    if (window.kkCurrentUser) {
      av.style.cssText = 'cursor:pointer';
      av.title = 'Profil saya';
      av.onclick = () => { location.hash = 'profil'; };
    } else {
      av.textContent = 'Login';
      av.style.cssText = 'width:auto;padding:0 20px;border-radius:999px;cursor:pointer;font-size:14px';
      av.title = 'Login atau sign up';
      av.onclick = () => window.kkOpenLogin();
    }
  };
  if (typeof window.route === 'function') {
    const baseRoute = window.route;
    window.route = function () { const r = baseRoute.apply(this, arguments); decorate(); return r; };
  }
  window.addEventListener('hashchange', () => setTimeout(decorate, 0));
  decorate();

  // Simpan, lamar, dan konfirmasi shift butuh akun
  [['bm', 'menyimpan lowongan'], ['apply', 'melamar'], ['book', 'mengambil shift']].forEach(([fn, what]) => {
    const original = window[fn];
    if (typeof original !== 'function') return;
    window[fn] = function () {
      if (!window.kkCurrentUser) {
        if (typeof toast === 'function') toast('Login dulu untuk ' + what);
        return window.kkOpenLogin();
      }
      return original.apply(this, arguments);
    };
  });

  let queue = Promise.resolve();
  const enterApp = session => {
    queue = queue.then(async () => {
      window.kkCurrentUser = session?.user || null;
      try {
        if (window.kkDB) {
          if (session?.user) await window.kkDB.load(session.user);
          else await window.kkDB.loadGuest();
        }
      } catch (error) {
        console.error('Gagal memuat data dari Supabase:', error);
        if (typeof toast === 'function') toast('Gagal memuat data dari database');
      }
      if (session?.user) hide();
      try { localStorage.setItem('kk2', JSON.stringify(S)); } catch (e) {}
      if (typeof window.route === 'function') window.route();
    });
  };
  hide();
  client.auth.getSession().then(({ data }) => enterApp(data.session));
  client.auth.onAuthStateChange((event, session) => {
    if (event === 'INITIAL_SESSION') return;
    setTimeout(() => enterApp(session), 0);
  });
})();
