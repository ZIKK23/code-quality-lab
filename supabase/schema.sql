-- Code Quality Lab: skema database
-- Jalankan sekali di Supabase Dashboard → SQL Editor → New query → paste → Run.

-- ── Profil pengguna (otomatis dibuat saat login GitHub pertama kali) ──
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  github_login text,
  name        text,
  avatar_url  text,
  role        text not null default 'mahasiswa'
              check (role in ('mahasiswa', 'asisten', 'dosen')),
  created_at  timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, github_login, name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'user_name',
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'user_name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Scan ──
create table if not exists public.scans (
  id            uuid primary key default gen_random_uuid(),
  created_by    uuid not null references public.profiles (id) on delete cascade,
  repo_owner    text not null,
  repo_name     text not null,
  ref           text not null,          -- branch yang dipilih
  commit_sha    text not null,          -- commit persis yang di-scan
  status        text not null default 'queued'
                check (status in ('queued', 'running', 'done', 'failed')),
  error         text,
  run_url       text,

  -- ringkasan SonarQube
  ncloc                     integer,
  code_smells               integer,
  debt_minutes              integer,    -- sqale_index
  sqale_rating              text,       -- A..E
  duplicated_lines_density  numeric,
  duplicated_blocks         integer,
  issues_truncated          boolean not null default false,

  -- ringkasan Trivy
  vuln_counts   jsonb,                  -- {"CRITICAL":0,"HIGH":2,...}
  trivy         jsonb,                  -- daftar ringkas temuan Trivy

  -- analisis riwayat git (file yang sering berubah bersama + hotspot)
  git_history   jsonb,
  fowler_smells integer,                 -- smell katalog Fowler (SonarQube + kandidat), untuk daftar scan

  created_at    timestamptz not null default now(),
  started_at    timestamptz,
  finished_at   timestamptz
);

create index if not exists scans_repo_idx on public.scans (repo_owner, repo_name, created_at desc);
create index if not exists scans_creator_idx on public.scans (created_by, created_at desc);

-- ── Temuan code smell per scan ──
create table if not exists public.findings (
  id             bigint generated always as identity primary key,
  scan_id        uuid not null references public.scans (id) on delete cascade,
  rule           text not null,         -- contoh: php:S138
  severity       text,
  message        text not null,
  file           text not null,
  line           integer,
  effort_minutes integer not null default 0,
  fingerprint    text not null          -- untuk membandingkan scan sebelum vs sesudah
);

create index if not exists findings_scan_idx on public.findings (scan_id);

-- ── Row Level Security ──
-- Semua pengguna yang login boleh MELIHAT. Semua penulisan dilakukan server
-- (pakai secret key yang melewati RLS), jadi tidak ada policy insert/update.
alter table public.profiles enable row level security;
alter table public.scans    enable row level security;
alter table public.findings enable row level security;

drop policy if exists "profiles readable by signed-in users" on public.profiles;
create policy "profiles readable by signed-in users"
  on public.profiles for select to authenticated using (true);

drop policy if exists "scans readable by signed-in users" on public.scans;
create policy "scans readable by signed-in users"
  on public.scans for select to authenticated using (true);

drop policy if exists "findings readable by signed-in users" on public.findings;
create policy "findings readable by signed-in users"
  on public.findings for select to authenticated using (true);

-- Menjadikan seseorang asisten/dosen (ganti username GitHub-nya):
-- update public.profiles set role = 'asisten' where github_login = 'username';
