---
title: HTML Dasar
slug: html-dasar
order: 1
summary: Struktur halaman web dengan elemen, atribut, dan tag semantik.
lang: id
source: Ditulis sendiri untuk proyek LearnCheck!
---
> **Tujuan belajar:** memahami apa itu HTML, mengenali elemen dan atribut, serta memilih tag semantik yang tepat.

HTML (HyperText Markup Language) adalah bahasa penanda yang memberi struktur pada halaman web. HTML tidak mengatur warna atau animasi; tugasnya menjelaskan *apa* isi halaman: judul, paragraf, tautan, gambar, dan seterusnya. Browser membaca berkas HTML dari atas ke bawah, lalu membangun halaman dari struktur yang kamu tulis.

## Elemen dan tag

Sebuah elemen HTML biasanya terdiri dari tag pembuka, isi, dan tag penutup. Elemen paragraf misalnya ditulis seperti berikut.

```html
<p>Halo, dunia!</p>
```

Beberapa elemen tidak punya isi sehingga tidak perlu tag penutup, contohnya `<img>` dan `<br>`. Elemen boleh bersarang, tetapi urutan penutupnya harus rapi: elemen yang dibuka terakhir ditutup lebih dulu. Menulis `<p><b>teks</p></b>` adalah kesalahan karena `<b>` dibuka setelah `<p>` tetapi ditutup sesudahnya.

Dokumen HTML yang baik diawali deklarasi `<!DOCTYPE html>`, lalu elemen `<html>` yang membungkus bagian `<head>` dan `<body>`. Bagian `<head>` berisi informasi tentang halaman, seperti judul tab lewat `<title>`, pengodean karakter, dan tautan ke stylesheet. Bagian `<body>` berisi semua yang tampil di jendela browser.

```html
<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8">
    <title>Halaman pertamaku</title>
  </head>
  <body>
    <h1>Selamat datang</h1>
  </body>
</html>
```

Elemen juga dibedakan menjadi elemen blok dan elemen sebaris. Elemen blok seperti `<p>`, `<div>`, dan `<h1>` selalu memulai baris baru dan memenuhi lebar yang tersedia. Elemen sebaris seperti `<a>`, `<span>`, dan `<strong>` mengalir bersama teks di sekitarnya. Perbedaan ini memengaruhi cara kamu menata halaman nanti dengan CSS.

## Atribut

Atribut memberi informasi tambahan pada sebuah elemen dan selalu ditulis di tag pembuka dengan pola nama dan nilai. Tautan memakai atribut `href` untuk tujuan, sedangkan gambar memakai `src` untuk lokasi berkas dan `alt` untuk teks pengganti.

```html
<a href="https://example.com">Kunjungi contoh</a>
<img src="kucing.jpg" alt="Kucing oranye sedang tidur">
```

Atribut `alt` penting untuk aksesibilitas karena dibacakan oleh pembaca layar dan tampil saat gambar gagal dimuat. Gambar yang hanya hiasan boleh memakai `alt` kosong agar pembaca layar melewatinya. Atribut `id` memberi pengenal unik pada satu elemen, sedangkan `class` boleh dipakai bersama oleh banyak elemen. Dua elemen dalam satu halaman tidak boleh berbagi `id` yang sama.

Beberapa atribut berupa atribut boolean: cukup ditulis namanya tanpa nilai, misalnya `disabled` pada tombol atau `required` pada isian formulir. Atribut `lang` pada elemen `<html>` memberi tahu browser dan pembaca layar bahasa dokumen, sehingga pelafalan dan terjemahan otomatis lebih tepat. Untuk tautan yang dibuka di tab baru, tambahkan `target="_blank"` bersama `rel="noopener"` agar halaman tujuan tidak mendapat akses ke halaman asal.

## Tag semantik

Tag semantik menjelaskan peran sebuah bagian, bukan sekadar tampilannya. Contohnya `<header>` untuk kepala halaman, `<nav>` untuk navigasi, `<main>` untuk isi utama, `<article>` untuk konten mandiri, `<section>` untuk pengelompokan tema, `<aside>` untuk konten pendamping, dan `<footer>` untuk kaki halaman.

```html
<body>
  <header><h1>Blog Kuliner</h1></header>
  <nav><a href="/">Beranda</a></nav>
  <main>
    <article>
      <h2>Resep nasi goreng</h2>
      <p>Bahan dan langkah-langkahnya...</p>
    </article>
  </main>
  <footer>Hak cipta 2026</footer>
</body>
```

Memakai `<div>` untuk segalanya memang bisa tampil sama, tetapi mesin pencari dan pembaca layar tidak tahu peran tiap bagian. Pengguna pembaca layar, misalnya, bisa langsung melompat ke `<main>` atau `<nav>` bila halaman memakai tag semantik. Dengan tag semantik, struktur halaman lebih mudah dipahami manusia dan mesin, serta lebih mudah dirawat. Gunakan `<div>` hanya bila tidak ada tag semantik yang cocok, misalnya sebagai pembungkus murni untuk keperluan tata letak.

Satu halaman sebaiknya hanya punya satu `<main>`. Elemen `<section>` sebaiknya selalu diberi judul, karena ia mewakili bagian bertema dan bukan sekadar kotak pembungkus.

## Judul dan daftar

Judul memakai `<h1>` sampai `<h6>`. Pakai satu `<h1>` sebagai judul utama dan turunkan levelnya secara berurutan, jangan memilih level hanya karena ukuran hurufnya. Ukuran bisa diatur dengan CSS. Pembaca layar memakai urutan judul sebagai daftar isi halaman, jadi melompati level, misalnya dari `<h2>` langsung ke `<h4>`, menyulitkan pengguna.

Daftar tak berurut memakai `<ul>`, daftar berurut memakai `<ol>`, dan setiap butirnya ditulis dalam `<li>`. Pakai `<ol>` ketika urutan butir penting, seperti langkah resep, dan `<ul>` ketika urutannya tidak berpengaruh.

```html
<ul>
  <li>HTML</li>
  <li>CSS</li>
</ul>
```

Menu navigasi pun lazimnya ditulis sebagai daftar tautan di dalam `<nav>`, lalu ditata dengan CSS. Setelah paham struktur dasar ini, kamu siap mempercantik halaman dengan CSS pada materi berikutnya.
