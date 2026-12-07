-- Jalankan sekali di Supabase SQL Editor untuk database yang dibuat sebelum fitur riwayat git.
alter table public.scans add column if not exists git_history jsonb;
