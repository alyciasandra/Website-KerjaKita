-- Jalankan sekali di Supabase SQL Editor untuk mengizinkan
-- pengguna membuat profil miliknya sendiri setelah registrasi.
create policy "profiles_insert_own"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);
