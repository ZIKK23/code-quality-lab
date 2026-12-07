# Plan Sistem: Code Quality Lab (revisi 1)

Sistem pendamping untuk tugas praktik **bad smell code + AI** (permintaan Bu Tien, kuliah umum 7 Des 2026).
Laporan mahasiswa dikumpulkan sekitar **minggu 13**.

---

## 0. Yang sebenarnya diminta Bu Tien (dari chat)

| Poin | Kata Bu Tien | Artinya |
|---|---|---|
| Kuota AI | Ditanya apakah kuota hanya perkiraan → *"Suruh bikin laporan analisis trus dicek jg"* | Kuota AI **ditulis mahasiswa di laporan analisis**. Asisten **mengecek** laporannya. Sistem tidak memantau kuota langsung |
| Laporan | *"Tulisan singkat"*, template *"aku bikinin dulu sesuai rubrik"* | Template + rubrik **dari Bu Tien** (belum ada) |
| Validasi | *"cek konfirmasi lisan"*, *"Nilai nya suruh jelasin ngerti ga nya"*, *"ini AI semua jadi butuh konfirm"* | Nilai harus dikonfirmasi lisan. Mahasiswa menjelaskan isi laporannya, asisten menilai pemahamannya |
| Analisis | *"harus analisis mana2 yg mau dieksekusi dan knapa"* + analisis technical debt dari kuota token | Isi utama laporan per mahasiswa |
| Asisten | *"Singkat aja instruksi guideline buat asisten aja gpp"*, *"Nanti kasih aku dulu"*, *"Biar seragam langkah2 asisten nya"* | Deliverable wajib: **guideline asisten singkat**, diserahkan ke Bu Tien dulu |
| Acuan smell | Buku Fowler + refactoring.guru | Dasar penamaan smell di laporan |
| Security | trivy.dev | Scan security pakai Trivy |

**Kesimpulan:** sumber data utama adalah **laporan mahasiswa**. Tugas asisten adalah **cek laporan → konfirmasi lisan → nilai pakai rubrik**.
Sistem ini fungsinya membantu langkah itu supaya seragam antarasisten dan rekapnya rapi. Sistem tidak menjadi alat pengukur kuota.

> Deliverable wajib ke Bu Tien tetap **guideline asisten singkat**. Sistem ini tambahan, jadi sebaiknya ditunjukkan ke Bu Tien juga.

---

## 1. Alur tugas mahasiswa (isi laporan)

Mahasiswa mengerjakan ini, lalu menuliskannya di laporan:

1. Catat **kuota AI awal**
2. Scan bad smell kode kelompok (SonarQube) → daftar violation
3. **Analisis per orang**: smell mana yang dieksekusi dan kenapa → catat kuota
4. Perbaiki (boleh pakai AI) → catat kuota
5. Cek dengan **test manual + otomatis**: fungsi tidak geser. Kalau rusak, perbaiki lagi sampai smell hilang dan fungsi jalan → catat kuota
6. **Analisis technical debt** dari pemakaian kuota token
7. Scan security pakai **Trivy**

## 2. Alur asisten (yang dibantu sistem)

1. **Terima laporan** mahasiswa (upload di sistem)
2. **Cek laporan** pakai checklist yang sama untuk semua asisten:
   - Kuota tercatat di tiap tahap dan angkanya masuk akal (naik berurutan, total = jumlah per tahap)
   - Smell yang dipilih ada di hasil scan awal dan **hilang** di scan sesudah
   - Alasan memilih smell ada dan nyambung dengan teori (Fowler/refactoring.guru)
   - Ada bukti test manual + otomatis, dan hasilnya lulus
   - Ada analisis technical debt vs kuota
   - Ada hasil Trivy
3. **Konfirmasi lisan**: mahasiswa menjelaskan pilihan smell, perubahan kode, hasil test, dan analisis debt. Asisten mencatat paham / kurang / tidak paham
4. **Isi nilai** pakai rubrik Bu Tien
5. Dosen melihat **rekap** semua kelompok

---

## 3. Fitur sistem

**Mahasiswa**
- Upload laporan (PDF sesuai template Bu Tien)
- Isi **ringkasan data laporan** dalam form singkat: kuota per tahap, smell yang dipilih, debt sebelum/sesudah, hasil test, jumlah vulnerability. Angkanya sama dengan yang ada di laporan, jadi tinggal disalin. Gunanya supaya bisa direkap
- Opsional: lampirkan file hasil scan (`sonar.json`, `trivy.json`) sebagai bukti. Sistem bisa mencocokkan klaim smell otomatis

**Asisten**
- Daftar mahasiswa binaan + status (belum kumpul / dicek / konfirmasi lisan / dinilai)
- **Checklist cek laporan** (poin 2.2 di atas), sama untuk semua asisten
- **Form konfirmasi lisan** + catatan
- **Form rubrik** (diisi sesuai rubrik Bu Tien)
- Penanda otomatis: angka kuota tidak berurutan, smell yang diklaim tidak ada di scan, dan sejenisnya

**Dosen**
- Rekap per kelompok/mahasiswa: kuota terpakai, debt dilunasi, nilai, status lisan
- Export Excel
- Atur rubrik dan checklist

**Halaman panduan** (pengganti modul): langkah scan SonarQube + Trivy untuk proyek **PHP/Laravel** dan **JS/TS**, plus link refactoring.guru.

---

## 4. Technical debt vs kuota (untuk rekap & bahan cek)

- **Debt**: `sqale_index` SonarQube (menit), sebelum vs sesudah
- **Kuota terpakai**: dari angka di laporan mahasiswa (`akhir − awal`, per tahap)
- **Efisiensi** (usulan, menunggu ketentuan Bu Tien): `debt dilunasi ÷ kuota terpakai`

Rumus resmi tetap mengikuti ketentuan Bu Tien. Sistem hanya menghitung ulang dari angka laporan supaya asisten bisa cek apakah hitungan mahasiswa benar.

---

## 5. Model data (ringkas)

```
users          id, name, nim, role(mahasiswa|asisten|dosen)
groups         id, name, class, repo_url, language, assistant_id
group_members  group_id, user_id
submissions    id, user_id, report_path, status, submitted_at
report_data    submission_id, ai_tool, quota_unit, quota(json per tahap),
               smells(json: nama smell, lokasi, alasan), debt_before, debt_after,
               tests(json: auto lulus/gagal, manual lulus/gagal), vulns(json per severity)
evidence       submission_id, type(sonar|trivy|test), file_path
checks         submission_id, assistant_id, checklist(json), flags(json), notes
oral_checks    submission_id, assistant_id, items(json: paham|kurang|tidak), notes
rubrics        id, name, criteria(json)
assessments    submission_id, assistant_id, rubric_id, scores(json), total
```

---

## 6. Stack & hosting (revisi 2: scan otomatis dari link GitHub, semua gratis)

| Bagian | Pakai | Kenapa |
|---|---|---|
| Web app | **Next.js (App Router, TypeScript)** di **Vercel Hobby** | Gratis, tidak tidur (beda dengan hosting PHP gratis yang cold start dan disknya hilang) |
| Database, login, file laporan | **Supabase Free** (Postgres 0.5 GB, storage 1 GB, Auth) | Gratis. Catatan: project dijeda kalau tidak aktif seminggu, tapi selama semester aktif aman |
| Mesin scan | **GitHub Actions** di repo **publik** milik asisten | Menit runner untuk repo publik gratis tanpa batas. Runner punya RAM cukup untuk menjalankan SonarQube sementara |
| Code smell + technical debt | **SonarQube Community** (container sementara di runner) | Mendukung PHP & JS/TS, mengeluarkan `sqale_index` (debt dalam menit) |
| Security | **Trivy 0.77.0** (image Docker dikunci digest) | Rilis resmi terbaru. Versi 0.69.4–0.69.6 dan tag `trivy-action`/`setup-trivy` sempat dibajak Maret 2026, jadi action itu **tidak dipakai** |

Laravel + Filament dibatalkan karena hosting PHP gratis yang layak hampir tidak ada.

### Alur scan otomatis

```
[Mahasiswa/asisten] tempel link repo GitHub (+ branch)
        │
        ▼
[Next.js di Vercel]  cek link valid & repo publik → simpan scan (status: queued)
        │  POST /repos/{owner}/{scanner}/actions/workflows/scan.yml/dispatches
        ▼
[GitHub Actions]  1. nyalakan SonarQube (service container)
                  2. clone repo mahasiswa
                  3. sonar-scanner → tunggu analisis selesai
                  4. ambil code smell + debt lewat API SonarQube
                  5. trivy fs → vulnerability, secret, misconfig
                  6. kirim hasil (JSON + tanda tangan HMAC) ke callback
        │
        ▼
[Next.js /api/scan-callback]  verifikasi HMAC → simpan temuan → status: done
        │
        ▼
[Halaman hasil]  smell dikelompokkan per katalog Fowler, debt, vulnerability,
                 bandingkan scan sebelum vs sesudah
```

Satu scan sekitar **3–6 menit** (paling lama di start SonarQube). Halaman hasil otomatis refresh sampai status selesai.

**Batasan:**
- Repo mahasiswa harus **publik** (minimal selama masa tugas). Repo privat butuh GitHub App, masuk fase lanjut.
- Log Actions di repo publik bisa dilihat orang. Karena itu skrip **tidak mencetak hasil scan ke log**, hanya mengirimnya ke callback.
- Scan harus dibatasi untuk pengguna yang login supaya kuota tidak disalahgunakan.

### Rahasia (env)

| Nama | Di mana | Isi |
|---|---|---|
| `GITHUB_DISPATCH_TOKEN` | Vercel | Fine-grained PAT, hanya repo scanner, izin *Actions: write* |
| `SCANNER_REPO` | Vercel | `owner/nama-repo` scanner |
| `CALLBACK_SECRET` | Vercel + GitHub secret | String acak untuk HMAC |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel | Dari dashboard Supabase |

---

## 7. Tahapan pengerjaan

| Fase | Isi | Estimasi |
|---|---|---|
| **0. Guideline asisten** | Dokumen 1–2 halaman → kirim ke Bu Tien (**wajib, duluan**) | ½ hari |
| **1. Scan otomatis** ✅ dikerjakan duluan | Workflow GitHub Actions, trigger dari web, callback, halaman hasil scan + pemetaan Fowler | 2–3 hari |
| **2. Fondasi** | Login 3 peran (Supabase Auth), kelompok, upload laporan + form ringkasan data | 2–3 hari |
| **3. Alat asisten** | Checklist cek laporan, penanda otomatis (cocokkan klaim smell dengan hasil scan), konfirmasi lisan | 2–3 hari |
| **4. Nilai & rekap** | Rubrik (setelah dikirim Bu Tien), dashboard dosen, export Excel | 2 hari |

---

## 8. Yang masih ditunggu / ditanyakan ke Bu Tien

1. **Rubrik + template laporan** (sedang dibuat Bu Tien). Form ringkasan data & rubrik di sistem menyesuaikan template ini
2. **Rumus technical debt vs kuota**
3. **Scan per kelompok dilakukan siapa**: mahasiswa sendiri, atau asisten? (Bu Tien awalnya bilang *"aku mo minta asisten ... ngukur bad smell code per kelompok"*)
4. **Tool AI & satuan kuota**: bebas, atau ditetapkan satu?
5. Apakah Bu Tien setuju pakai sistem, atau cukup guideline + form manual (Google Form/Sheet)?
