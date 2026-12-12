# LearnCheck! Backend (DC-02)

Backend untuk **LearnCheck! – Formative Assessment Powered with AI**. Layanan ini mengambil materi tutorial dari API mock LMS Dicoding, membuat soal kuis dengan AI, menyimpan progress dan riwayat per user, serta menghasilkan insight kesulitan belajar, hint, dan ringkasan materi.

## Mode mandiri (materi sendiri)

Backend kini punya dua penyedia materi, dipilih lewat `CONTENT_PROVIDER`:

| Nilai | Sumber materi |
|---|---|
| `local` (default) | File Markdown di `content/` |
| `lms` | API mock LMS Dicoding (`EXTERNAL_API_BASE` wajib), seperti sebelumnya |

### Menulis materi

```
content/
  dasar-web/
    kelas.md              # front matter: title, summary, order
    01-html-dasar.md      # front matter: title, slug (opsional), order, summary, lang, source
```

- Judul `## ` adalah **konsep** yang diuji dan dipakai untuk deteksi konsep lemah. `###` ikut bagian induknya.
- Komentar `## ...` di dalam blok kode tidak dianggap judul.
- Slug harus unik secara global (huruf kecil, angka, minus; tidak diawali `cat-`).
- Target: 600-1.500 kata dan 3-6 judul `##` per materi. AI hanya membaca sekitar 10.000 karakter.
- Tanpa HTML mentah, blok kode wajib bahasa, gambar wajib teks alternatif.

```bash
npm run content:lint                       # periksa semua materi
npm run content:preview-quiz -- html-dasar # 6 soal contoh (butuh kunci API)
```

Isi materi menentukan kualitas soal. Jangan menyalin materi Dicoding ke repo publik; itu konten milik mereka.
Versi materi (hash isi) ikut menjadi kunci bank soal, jadi mengedit materi tidak lagi memunculkan soal lama.

### Endpoint tambahan

| Endpoint | Fungsi |
|---|---|
| `GET /api/courses`, `/api/courses/:kelas`, `/api/materials/:slug` | Kelas, materi, daftar isi (`toc`), materi sebelumnya/berikutnya |
| `POST /api/materials/custom` | Catatan jadi kuis (600-12.000 karakter, disimpan 7 hari, 3 per jam per IP) |
| `POST /api/quiz/generate` dengan `level: 4` | **Latihan**: soal baru khusus konsep lemah atau jatuh tempo |
| `POST /api/quiz/ask` | Tanya AI per soal (maks. 3 per soal, kuota harian `ASK_DAILY_QUOTA`) |
| `POST /api/quiz/report` | Laporkan soal; tiga pelapor berbeda memasukkan soal ke karantina |
| `GET /api/review/due?userId=` | Konsep yang jatuh tempo diulang (Leitner: 1, 3, 7, 14, 30 hari) |
| `GET /api/admin/questions?tutorialId=&flagged=1` | Statistik dan penanda soal (header `x-admin-key`) |
| `POST /api/admin/questions/:id/retire` / `restore` | Keluarkan atau kembalikan soal dari bank |

Soal kini boleh memuat `code: { language, text }` (maks. 40 baris, teks polos) dan kode inline dengan backtick.
`QUIZ_JUDGE=on` menambah pemeriksa AI: hanya soal yang lolos yang masuk bank bersama.

Penanda statistik baru muncul setelah 30 percobaan per soal: `terlalu_mudah`, `terlalu_sulit`, dan
`kunci_mencurigakan` (jawaban terbanyak bukan kunci; soal ini otomatis dikeluarkan dari bank).
Angka dari sedikit pengguna hanyalah indikasi. Statistik dihitung dari `quizData` yang dikirim klien,
sehingga bisa dipalsukan (batasan yang sama dengan skor).

## Fitur utama

- **AI dengan cadangan:** Gemini (`@google/genai`, structured output) sebagai utama. Jika gagal atau keluaran tidak valid, otomatis berpindah ke model Gemini cadangan, lalu ke **Groq** (JSON mode). Urutan dan model diatur lewat env.
- **Validasi soal:** keluaran AI divalidasi (jumlah jawaban benar, opsi duplikat, opsi "semua benar", dsb.) dan diulang bila cacat. Hasil tidak pernah berupa objek error.
- **Materi bersih:** HTML diubah menjadi teks, dipecah per judul, lalu anggaran 10.000 karakter dibagi ke semua bagian agar seluruh materi terwakili.
- **Bank soal bersama:** soal disimpan per tutorial dan level, dan user diberi soal yang belum pernah dilihat. Ini menghemat biaya AI dan menghindari soal berulang.
- **Konsep per soal:** setiap soal punya `concept` sehingga bisa dihitung konsep yang lemah.
- **Riwayat per user:** satu list Redis per user (bukan satu key global), dengan skor dihitung ulang di server.
- **Insight:** konsep lemah/kuat, rekomendasi level berikutnya, dan self-reflection.
- **Hint dan ringkasan** (dengan fallback tanpa AI).
- **Keamanan:** rate limit berbasis Redis, `clear-all` hanya untuk admin, ID divalidasi, CORS satu pintu, dan error handler yang benar.

## Menjalankan

```bash
npm install
cp .env.example .env   # isi kunci API
npm run dev            # http://localhost:3000
npm test               # tes unit (node:test)
npm run lint
```

Dokumentasi Swagger: `/api-docs` (alias `/api/docs`). Health check: `/health`.

## Variabel lingkungan

Lihat `.env.example`. Yang wajib: `EXTERNAL_API_BASE`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, dan minimal satu dari `GEMINI_API_KEY` atau `GROQ_API_KEY`.

> Model Gemini 2.5 sudah dipensiunkan Google pada 1 Desember 2026. Nama model default di `.env.example` diambil dari dokumentasi saat penulisan. **Cek daftar model terbaru** di dokumentasi Gemini API dan Groq sebelum deploy, lalu sesuaikan `GEMINI_MODELS` dan `GROQ_MODELS`.

## Catatan operasional

- **Durasi fungsi Vercel:** pembuatan soal bisa memakan puluhan detik bila Gemini sibuk lalu beralih ke Groq. Total waktu AI dibatasi `LLM_TOTAL_BUDGET_MS` (default 55 detik). Pastikan batas durasi fungsi di Vercel lebih besar dari nilai itu, atau turunkan nilainya.
- **Kunci jawaban ada di klien:** soal dikirim lengkap dengan `isCorrect` agar umpan balik bisa instan. Server menghitung ulang skor dari data yang dikirim klien untuk menjaga konsistensi, tetapi itu bukan perlindungan terhadap klien yang memalsukan data. Untuk penilaian bertaruhan tinggi, kunci jawaban perlu disimpan dan dinilai di server.
- **Tanpa autentikasi:** `userId` dipercaya dari parameter request (mengikuti mock LMS). Siapa pun yang tahu `userId` bisa membaca atau menghapus riwayat user itu. Jika dipakai di luar mock, tambahkan token dari LMS dan cocokkan dengan `userId`.
- **Umur data:** cache soal dan progress sama-sama 7 hari (progress memperpanjang cache). Bank soal 7 hari, daftar soal yang sudah dilihat 30 hari.

## Endpoint

Semua di bawah `/api`.

| Method | Path | Keterangan |
|---|---|---|
| POST | `/quiz/generate` | Generate/ambil soal (`tutorialId`, `level`, `userId?`) |
| POST | `/quiz/hint` | Hint satu soal |
| POST | `/quiz/summary` | Ringkasan materi untuk konsep lemah |
| GET | `/tutorial/heading` | Judul tutorial |
| GET/POST | `/quiz/progress` | Ambil/simpan progress |
| GET/POST | `/quiz/cache` | Ambil/simpan cache soal |
| DELETE | `/quiz/clear` | Hapus cache dan/atau progress |
| GET/POST | `/quiz/history` | Riwayat per user (`userId`, `tutorialId?`) |
| DELETE | `/quiz/history/clear` | Hapus riwayat user (opsional per tutorial) |
| GET | `/quiz/insights` | Insight per user dan tutorial |
| POST | `/quiz/reflection` | Self-reflection (rating 1-5) |
| DELETE | `/quiz/cache/clear-all` | Admin, butuh header `x-admin-key` |
| GET | `/users/:id/preferences` | Preferensi tampilan dari LMS |

### Perubahan dari versi 1

- `GET /quiz/history` dan `DELETE /quiz/history/clear` kini **wajib `userId`**.
- `POST /quiz/history` mengembalikan `entry`, dan skor dihitung ulang di server.
- ID boleh angka atau teks aman, tidak hanya angka.
- Soal punya field tambahan `id`, `concept`, dan `explanation`.
- `clear-all` butuh `ADMIN_API_KEY`.
- Format error seragam: `{ success: false, status: "error", message }`.

## Struktur

```
src/
  config/env.js            konfigurasi dari env
  controllers/             handler HTTP
  middlewares/             validate, rateLimit, requireAdmin, errorHandler
  routes/ validators/
  services/
    llm/                   runner (fallback), provider Gemini dan Groq, skema
    quizGenerationService  alur generate + bank soal
    assistService          hint dan ringkasan
    historyService / insightsService / quizBankService / tutorialService
  utils/
    content/ prompts/ quiz/ llm/   logika murni yang diuji
tests/                     node --test
```

## Deploy (Vercel)

`vercel.json` memakai `api/index.js` dan menyertakan `src/apidocs.json`. Set semua env di dashboard Vercel. Setelah mengganti dependensi, jalankan `npm install` agar `package-lock.json` dibuat ulang.
# Learncheck-backend
