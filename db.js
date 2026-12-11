// KerjaKita <-> Supabase
// Mengambil lowongan, bookmark, lamaran, dan profil dari database,
// lalu menyimpan setiap perubahan yang kamu buat di web kembali ke database.
(() => {
  const db = window.kkSupabase;
  if (!db) return;

  const ST = ['Terkirim', 'Diproses', 'Wawancara', 'Diterima'];
  const toLabel = s => (s < 0 ? 'Ditolak' : ST[s] || 'Terkirim');
  const toStep = label => (label === 'Ditolak' ? -1 : Math.max(0, ST.indexOf(label)));
  const tanggal = t => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const sisaHari = d => {
    if (!d) return '-';
    const n = Math.ceil((new Date(d) - new Date(new Date().toDateString())) / 864e5);
    return n < 0 ? 'sudah tutup' : n === 0 ? 'hari ini' : n + ' hari lagi';
  };

  const uuidOf = {};   // nomor lowongan di web -> id uuid di database
  let uid = null;      // id user yang sedang login
  let last = null;     // kondisi data terakhir yang sudah sama dengan database
  let pesan = '';      // pesan lamaran yang diketik user

  const snapshot = () => ({
    saved: [...S.saved],
    apps: S.apps.map(a => [a.j, a.s]),
    pf: [S.pf.nama, S.pf.hp, S.pf.lokasi, S.pf.bio, S.pf.kampus, S.pf.prodi, S.pf.smt, S.pf.web]
  });
  const check = ({ error }) => { if (error) throw error; };

  const EMPTY = () => ({ saved: [], apps: [], cls: [], work: [], sk: [], xp: 0, ex: [], iv: [], cv: '', set: {}, ctc: '', n: [] });
  const EMPTY_PF = () => ({ nama: 'Guest', email: '', hp: '', kampus: '', prodi: '', smt: '', lokasi: '', web: '', bio: '' });

  function useJobs(rows) {
    if (!rows || !rows.length) return;
    J.length = 0;
    rows.forEach(r => {
      uuidOf[r.legacy_id] = r.id;
      J.push({
        id: r.legacy_id, t: r.title, c: r.company, loc: r.location || '-',
        km: Number(r.distance_km) || 0, pay: r.pay || r.salary_min || 0, u: r.pay_unit || 'shift',
        tp: r.job_type || 'Part-time', cat: r.category || 'Lainnya', v: r.is_verified ? 1 : 0,
        d: r.work_days || [], x: sisaHari(r.deadline), col: r.color || '#5B3DF5'
      });
    });
    CATS.length = 0;
    CATS.push(...new Set(J.map(j => j.cat)));
    J.forEach(j => { if (!CI[j.cat]) CI[j.cat] = ['bm', j.col]; });
  }
  const jobsQuery = () => db.from('jobs').select('*').eq('is_active', true).not('legacy_id', 'is', null).order('legacy_id');

  // Guest (belum login): lowongan tetap tampil, data pribadi kosong
  async function loadGuest() {
    uid = null; last = null;
    if (localStorage.getItem('kk_owner') !== 'guest') {
      Object.assign(S, EMPTY());
      localStorage.setItem('kk_owner', 'guest');
    }
    S.saved = []; S.apps = []; S.pf = EMPTY_PF();
    TX.length = 0;
    const jobs = await jobsQuery();
    check(jobs);
    useJobs(jobs.data);
  }

  async function load(user) {
    uid = user.id;
    const [jobs, bms, apps, prof] = await Promise.all([
      jobsQuery(),
      db.from('bookmarks').select('jobs(legacy_id)'),
      db.from('applications').select('status, applied_at, jobs(legacy_id)').order('applied_at', { ascending: false }),
      db.from('profiles').select('*').eq('id', uid).maybeSingle()
    ]);
    [jobs, bms, apps, prof].forEach(check);

    useJobs(jobs.data);

    // Bookmark & lamaran milik user ini
    S.saved = bms.data.map(b => b.jobs?.legacy_id).filter(Boolean);
    S.apps = apps.data.filter(a => a.jobs).map(a => ({ j: a.jobs.legacy_id, at: tanggal(a.applied_at), s: toStep(a.status) }));

    // Profil
    const p = prof.data || {};
    S.pf.nama = p.full_name || user.user_metadata?.full_name || user.email.split('@')[0];
    S.pf.email = user.email;
    S.pf.hp = p.phone || '';
    S.pf.lokasi = p.city || '';
    S.pf.bio = p.bio || '';
    S.pf.kampus = p.campus || '';
    S.pf.prodi = p.major || '';
    S.pf.smt = p.semester || '';
    S.pf.web = p.portfolio || '';

    // Akun baru mulai dari nol: hapus data demo (Sarah) yang belum ada di database
    if (localStorage.getItem('kk_owner') !== uid) {
      Object.assign(S, EMPTY());
      TX.length = 0;
      localStorage.setItem('kk_owner', uid);
      localStorage.setItem('kk_tx', '[]');
    } else {
      try { const tx = JSON.parse(localStorage.getItem('kk_tx')); if (Array.isArray(tx)) { TX.length = 0; TX.push(...tx); } } catch (e) {}
    }

    last = snapshot();
  }

  async function sync() {
    if (!uid || !last) return;
    const now = snapshot();
    if (JSON.stringify(now) === JSON.stringify(last)) return;
    const prev = last;
    last = now;
    try {
      // Bookmark
      const tambah = now.saved.filter(x => !prev.saved.includes(x));
      const hapus = prev.saved.filter(x => !now.saved.includes(x));
      if (tambah.length) check(await db.from('bookmarks').upsert(
        tambah.map(x => ({ user_id: uid, job_id: uuidOf[x] })), { onConflict: 'user_id,job_id', ignoreDuplicates: true }));
      if (hapus.length) check(await db.from('bookmarks').delete().eq('user_id', uid).in('job_id', hapus.map(x => uuidOf[x])));

      // Lamaran
      const lama = new Map(prev.apps), baru = new Map(now.apps);
      for (const [j, s] of baru) {
        if (!lama.has(j)) {
          check(await db.from('applications').insert({ user_id: uid, job_id: uuidOf[j], status: toLabel(s), message: pesan || null }));
          pesan = '';
        } else if (lama.get(j) !== s) {
          check(await db.from('applications').update({ status: toLabel(s) }).eq('user_id', uid).eq('job_id', uuidOf[j]));
        }
      }
      const batal = [...lama.keys()].filter(j => !baru.has(j));
      if (batal.length) check(await db.from('applications').delete().eq('user_id', uid).in('job_id', batal.map(j => uuidOf[j])));

      // Profil
      if (JSON.stringify(now.pf) !== JSON.stringify(prev.pf)) {
        const [nama, hp, lokasi, bio, kampus, prodi, smt, web] = now.pf;
        check(await db.from('profiles').upsert({
          id: uid, full_name: nama || '', phone: hp, city: lokasi, bio,
          campus: kampus, major: prodi, semester: smt, portfolio: web, updated_at: new Date().toISOString()
        }, { onConflict: 'id' }));
      }
    } catch (e) {
      console.error('Gagal sinkron ke Supabase:', e);
      last = prev; // coba lagi di klik berikutnya
      if (typeof toast === 'function') toast('Gagal menyimpan ke database');
    }
  }

  // Setiap kali user klik sesuatu, cek apakah ada data yang berubah lalu simpan ke database
  document.addEventListener('click', e => {
    if (e.target.closest('#sn')) pesan = (document.querySelector('#ms') || {}).value || '';
    setTimeout(sync, 300);
  }, true);
  window.addEventListener('hashchange', () => setTimeout(sync, 300));

  window.kkDB = { load, loadGuest, sync };
})();
