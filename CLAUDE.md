# CLAUDE.md — Renov BSI (company profile website)

Konteks proyek untuk Claude Code. Baca dulu sebelum mengubah apa pun. Bahasa kerja: **Bahasa Indonesia** (pemilik: Ferry; gaya informal, minta hasil siap pakai, bukan penjelasan konseptual).

## Ringkasan
- Situs company profile jasa renovasi, melayani **BSD, Tangerang dan sekitarnya**.
- Brand: **Renov BSI** (riwayat: RenovKita → RenovBSD → Renov BSI). Jangan menulis "RenovBSD" atau "RenovKita" di konten baru.
- Kontak resmi: WhatsApp **0811-7255-11** (`https://wa.me/62811725511`), email **renovbsi@gmail.com** (ejaan "renovbsi" disengaja).
- Klaim bisnis yang dipakai: 8+ tahun, 150+ proyek, harga terendah "mulai Rp 2 juta" (Cat & Finishing). Jangan menambah angka/testimoni/lokasi yang tidak diberikan pemilik.
- Repo: https://github.com/ferryswasonoai-eng/Reno_webapp (branch `main`).
- Produksi: https://reno-webapp.pages.dev/ (Cloudflare Pages).

## Stack dan struktur
Situs **static murni** (tanpa build, tanpa server). Root deploy = `public/`.

```
public/
  index.html layanan.html portofolio.html tentang.html estimasi.html
  css/style.css
  js/{layout,home,layanan,portofolio,tentang,estimasi}.js
  api/{company,promos,services,portfolio,testimonials}.json   # data konten (pengganti Express /api)
  images/{logo-renovbsi.png, services/*.jpg, icons/}
  videos/
```
- Konten diubah lewat file JSON di `public/api/`; halaman mengambilnya dengan `fetch("/api/*.json")`.
- Filter portofolio dan kalkulasi estimasi berjalan di sisi klien (`estimasi.js`: `RATE_TABLE`, `calcEstimate`). Cek hasil: dapur premium 10 m² = Rp 44.000.000.
- `layout.js` merender header/footer/top bar (teks area layanan dan kontak ada di sini dan di `company.json`).
- Entri portofolio: field `location`, `duration`, `budget` **opsional** (kartu menyembunyikannya jika kosong). Deep link popup: `portofolio.html?project=<id>` (mis. `pf008`).
- Kartu promo di beranda adalah `<a class="promo-card">` dengan background hero + overlay `--tint`; href dari `promos.json`.

## Usulan desain (sketsa 2D → 3D)
- Halaman per calon pelanggan: `desain.html?id=<id>` (tidak ada di menu, `noindex`; bukan proteksi, siapa pun yang punya link bisa membuka).
- Data di `public/api/designs.json` (`sketch`, `proposed`, `final`: daftar `{src, caption}`); gambar di `public/images/desain/<id>/`.
- `planner.html` (tidak ada di menu): jiplak sketsa → 3D di browser (three.js, `js/vendor/`) → ekspor PNG / skrip Blender. Geometri di `js/planner-model.js` dipakai keduanya. Render: `blender -b -P planner.py -- --out render.png` (diuji dengan modul `bpy` 5.3.1).
- Alur: foto sketsa + ukuran → model Blender → render perspektif → `proposed` → revisi/persetujuan via WhatsApp → `final`.
- Jangan tulis nama, alamat, atau kontak pelanggan; pakai `id` acak (file JSON bisa dibaca publik). Render bukan foto proyek; jangan masukkan ke portofolio.

## Deploy dan Git
- Cloudflare Pages terhubung ke repo ini: production branch `main`, automatic deployments aktif, **Build command kosong**, **Build output directory `public`**. Setiap push ke `main` otomatis ter-deploy; cek hasil di Cloudflare → Workers & Pages → reno-webapp → Deployments.
- Proyek Cloudflare ini ada di akun Cloudflare yang berbeda dari akun yang tersambung ke konektor Claude, jadi status build tidak bisa dibaca dari sesi Claude; minta Ferry mengirim screenshot Deployments jika perlu.
- Setelah deploy, minta hard refresh (Ctrl+Shift+R). URL deployment hash (`xxxx.reno-webapp.pages.dev`) adalah snapshot permanen, bukan versi terbaru.
- Commit: pesan Bahasa Indonesia, ringkas. Pengguna sering menulis "push" artinya commit + push ke `main`.
- Pratinjau lokal: `cd public && python3 -m http.server 8765`, buka `http://localhost:8765/`. Playwright tersedia untuk screenshot. Google Fonts diblokir di sandbox (font fallback saat uji lokal, normal).

## Status terakhir (25 Des 2026)
Sudah selesai dan ter-push:
- Migrasi dari Render (Node/Express) ke Cloudflare Pages static.
- Rebrand ke Renov BSI (teks, logo `logo-renovbsi.png`, email, area layanan).
- Kartu promo bisa diklik dengan background hero; judul kartu kedua "Pilihan Proyek".
- Portofolio `pf008` "Pemasangan Wall Moulding Interior" (5 foto, kategori Cat & Finishing).
- Label merek lama pada foto layanan diganti "Renov BSI" (`listrik-instalasi`, `pasang-lantai`, `pengecatan-dinding`, `renovasi-dapur-total`).
- Blok statistik (8+ / 150+ / 5) dihapus dari hero beranda (commit `7346657`).

## Belum dikerjakan / pertanyaan terbuka
- Watermark kecil "Infinix HOT" pada foto Renovasi Fasad 3 Lantai belum dihapus (sudah ditawarkan).
- `pf008`: lokasi, durasi, biaya belum diisi (tidak diketahui; jangan dikarang).
- Foto wall moulding memuat benda insidental (kotak botol air di foto 3, plat nomor unit di foto 5); blur jika klien keberatan.
- Klaim "150 proyek" sudah dihapus dari Tentang Kami (tahun berdiri 2018 tetap tampil); "150+" masih ada di subjudul `portofolio.html`.
- Di luar situs (tindakan Ferry): ganti nama/handle Instagram `@renovbsd`, Google Business Profile, hashtag `#renovbsd` di caption lama, opsional domain sendiri (mis. renovbsi.id).
- Aset marketing yang pernah dibuat di luar repo: IG Story flyer 1080×1920 ("Bocor, retak, kusam? Beresin sekarang."), 6 post Instagram (akun `renovbsd`, lewat Windsor.ai), draf Threads (belum diposting; Threads belum tersambung ke Windsor).

## Aturan kerja
- Ubah file seperlunya; tampilkan hanya bagian yang berubah. Jangan menulis ulang seluruh file jika sebagian saja yang berubah.
- Verifikasi sebelum klaim selesai: jalankan situs lokal, cek konsol tanpa error, lihat screenshot.
- Jangan menambah fakta bisnis, angka, atau testimoni tanpa sumber dari Ferry; beri label "ilustrasi" jika memang contoh.
- Jangan memasukkan rahasia (token, kunci API) ke repo.
- Foto pelanggan/proyek: pakai apa adanya; jangan menghapus atau menambah merek pihak ketiga.
