-- Jalankan sekali di Supabase SQL Editor untuk database yang dibuat sebelum jumlah smell Fowler disimpan.
alter table public.scans add column if not exists fowler_smells integer;
