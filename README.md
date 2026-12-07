# Code Quality Lab

Tempel link repo GitHub, lalu sistem menjalankan **SonarQube** (code smell + technical debt) dan **Trivy** (keamanan) di GitHub Actions. Hasilnya ditampilkan per kategori smell Fowler / refactoring.guru, dan bisa dibandingkan dengan scan sebelumnya untuk repo yang sama.

Semua komponennya gratis:

| Bagian | Layanan |
|---|---|
| Web app (Next.js) | Vercel Hobby |
| Database + login GitHub | Supabase Free |
| Mesin scan | GitHub Actions (repo ini harus **publik** supaya menitnya gratis) |

```
Web app ──(dispatch)──▶ GitHub Actions: SonarQube + Trivy ──(callback HMAC)──▶ Web app ──▶ Supabase
```

---

## Setup sekali (±30 menit)

Siapkan dulu tiga akun: GitHub, [Supabase](https://supabase.com), dan [Vercel](https://vercel.com) (login Vercel pakai GitHub).

### 1. Push repo ini ke GitHub (publik)

```powershell
git init
git add .
git commit -m "init code quality lab"
git branch -M main
git remote add origin https://github.com/USERNAME/code-quality-lab.git
git push -u origin main
```

### 2. Buat project Supabase

1. Supabase → **New project**. Simpan password database-nya.
2. **SQL Editor** → New query → paste isi [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   Database yang dibuat sebelum fitur riwayat git cukup menjalankan file di [`supabase/migrations/`](supabase/migrations/).
3. **Project Settings → API Keys**: catat *Project URL*, *publishable key*, dan *secret key*.

### 3. Buat GitHub OAuth App (untuk tombol "Masuk dengan GitHub")

1. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. *Homepage URL*: `https://code-quality-lab.vercel.app` (sementara; ganti setelah tahu URL Vercel).
3. *Authorization callback URL*: `https://<PROJECT-REF>.supabase.co/auth/v1/callback`.
4. Salin *Client ID*, buat *Client secret*.
5. Supabase → **Authentication → Sign In / Providers → GitHub**: aktifkan, isi Client ID + secret.

### 4. Buat token untuk menjalankan scan

GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**

- *Repository access*: **Only select repositories** → pilih `code-quality-lab`
- *Permissions → Repository → Actions*: **Read and write**
- *Expiration*: sampai akhir semester

Token ini tetap bisa membaca repo publik mahasiswa (untuk cek repo & branch), tapi hanya bisa menjalankan workflow di repo scanner.

### 5. Deploy ke Vercel

1. Vercel → **Add New → Project** → import repo `code-quality-lab`.
2. Isi **Environment Variables** sesuai [`.env.example`](.env.example):

   | Nama | Isi |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key |
   | `SUPABASE_SECRET_KEY` | secret key (**rahasia**) |
   | `GITHUB_DISPATCH_TOKEN` | token dari langkah 4 |
   | `SCANNER_REPO` | `USERNAME/code-quality-lab` |
   | `CALLBACK_SECRET` | string acak panjang, misalnya hasil `openssl rand -hex 32` |

3. **Deploy**, lalu catat URL-nya, misalnya `https://code-quality-lab.vercel.app`.
4. Supabase → **Authentication → URL Configuration**:
   - *Site URL*: URL Vercel tadi
   - *Redirect URLs*: `https://code-quality-lab.vercel.app/auth/callback` (tambahkan juga `http://localhost:3000/auth/callback` untuk development)
5. Kembali ke OAuth App GitHub, ganti *Homepage URL* ke URL Vercel.

### 6. Hubungkan GitHub Actions ke web app

Repo `code-quality-lab` → **Settings → Secrets and variables → Actions**:

- Tab **Secrets** → `CALLBACK_SECRET` = string yang **sama persis** dengan di Vercel
- Tab **Variables** → `CALLBACK_URL` = `https://code-quality-lab.vercel.app/api/scan-callback`

### 7. Coba

Buka URL Vercel → Masuk dengan GitHub → tempel link repo publik → **Scan sekarang**. Setelah 3–6 menit hasilnya muncul. Kalau gagal, halaman hasil menampilkan link ke log GitHub Actions.

### Menjadikan seseorang asisten/dosen

Semua orang yang login otomatis berperan `mahasiswa`. Untuk mengubah peran, jalankan di Supabase SQL Editor:

```sql
update public.profiles set role = 'asisten' where github_login = 'username-github';
```

---

## Development lokal

```powershell
npm install
copy .env.example .env.local   # lalu isi nilainya
npm run dev
```

Untuk melihat tampilan tanpa Supabase/GitHub, isi `.env.development.local` dengan `DEMO_MODE=1`. Semua data yang tampil adalah data contoh.

Callback dari GitHub Actions tidak bisa mencapai `localhost`, jadi scan sungguhan hanya bisa dites di URL Vercel.

```powershell
npm test        # tes parser hasil SonarQube/Trivy
npm run lint
npm run build
```

## Batasan

- Repo yang di-scan harus **publik**.
- Satu scan aktif per orang, maksimal 20 scan per hari.
- Smell seperti Feature Envy, Shotgun Surgery, atau Data Clumps tidak terdeteksi SonarQube. Halaman hasil menampilkannya sebagai daftar "perlu dianalisis manual".
- Trivy dipakai versi **0.77.0**, dikunci dengan digest image. Versi 0.69.4–0.69.6 dan tag `trivy-action` sempat dibajak pada Maret 2026; kalau mau naik versi, ambil dari halaman rilis resmi GitHub dan perbarui digest-nya. Jangan pakai `aquasecurity/trivy-action`.
- Supabase Free menjeda project setelah seminggu tidak dipakai. Buka dashboard Supabase untuk mengaktifkannya lagi.

## Struktur

| Path | Isi |
|---|---|
| `.github/workflows/scan.yml` | Workflow scan (SonarQube service + Trivy) |
| `scanner/` | Skrip Node yang dijalankan workflow + tesnya |
| `src/app/actions.ts` | Mulai scan, login, logout |
| `src/app/api/scan-callback/route.ts` | Menerima hasil dari Actions (cek HMAC) |
| `src/lib/smells.ts` | Pemetaan rule SonarQube → smell Fowler |
| `supabase/schema.sql` | Tabel + RLS |
| `docs/plans/` | Rencana sistem |
