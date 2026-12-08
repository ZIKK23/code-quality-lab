# php-smells

Analisis kandidat code smell dari **struktur kode PHP** (Feature Envy, Data Clumps, Temporary Field,
Middle Man, Message Chains, dan lain-lain) yang tidak bisa dideteksi SonarQube.

Diadaptasi dari analyzer **Code Smell Explorer** yang dibagikan Bu Tien (dipakai dengan izin).
Perubahan dari versi asli:

- Membaca semua file `.php` aplikasi di repo, bukan daftar file tetap. Vendor, test, migrasi, factory,
  seeder, template Blade, dan cache dilewati.
- Disesuaikan untuk Laravel: class dasar Eloquent/Controller, relasi model, folder konvensi framework,
  hook Filament, builder fluent (tidak dihitung sebagai Message Chains), dan constructor promotion PHP 8.
- Hanya smell yang belum dideteksi SonarQube yang dikeluarkan (`run.py`, daftar `KEEP`).
- Website dashboard, tag dokumen, dan deteksi Parallel Hierarchies khusus proyek asal tidak dipakai.

Hasilnya **kandidat** untuk dicek manual, bukan vonis, dan tidak dihitung ke technical debt.

```
python3 -I -B run.py <folder-repo>   # JSON ke stdout
```
