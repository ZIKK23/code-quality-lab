# php-smells

Analisis kandidat code smell dari **struktur kode PHP** (Feature Envy, Long Method, Long Parameter List,
Data Clumps, Middle Man, dan lain-lain). Ini sumber utama daftar smell Fowler untuk kode PHP; SonarQube
tetap dipakai untuk technical debt dan bahasa selain PHP.

Diadaptasi dari analyzer **Code Smell Explorer** yang dibagikan Bu Tien (dipakai dengan izin).
Perubahan dari versi asli:

- Membaca semua file `.php` aplikasi di repo, bukan daftar file tetap. Vendor, test, template Blade,
  serta folder Laravel `config/`, `bootstrap/`, dan `database/` dilewati.
- Disesuaikan untuk Laravel: class dasar Eloquent/Controller, relasi model, folder konvensi framework,
  hook Filament, builder fluent (tidak dihitung sebagai Message Chains), constructor promotion PHP 8,
  method deklaratif (form/table/panel Filament) tidak dihitung Long Method, dan constructor class framework
  tidak dihitung Long Parameter List.
- Deteksi duplikasi tidak lagi menganggap array data (daftar `'teks' => 'teks'`) sebagai kode kembar.
- Smell yang dikeluarkan dipilih di `run.py` (daftar `KEEP`); Comments diserahkan ke SonarQube.
- Website dashboard, tag dokumen, dan deteksi Parallel Hierarchies khusus proyek asal tidak dipakai.

Hasilnya **kandidat** untuk dicek manual, bukan vonis, dan tidak dihitung ke technical debt.

```
python3 -I -B run.py <folder-repo>   # JSON ke stdout
```
