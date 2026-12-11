-- Jalankan sekali di Supabase SQL Editor untuk mengizinkan
-- pengguna membuat profil miliknya sendiri setelah registrasi.
create policy "profiles_insert_own"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

-- ============================================================
-- Update Desember 2026 (SUDAH dijalankan di project Supabase,
-- disimpan di sini hanya sebagai catatan)
-- ============================================================
-- jobs: legacy_id (nomor lowongan di web, otomatis dari 100), category,
--       distance_km, pay, pay_unit, work_days, deadline, color + 8 lowongan awal
-- profiles: campus, major, semester, portfolio
-- applications: message, status = Terkirim/Diproses/Wawancara/Diterima/Ditolak,
--       policy update & delete milik sendiri
-- bookmarks & applications: unique (user_id, job_id)
