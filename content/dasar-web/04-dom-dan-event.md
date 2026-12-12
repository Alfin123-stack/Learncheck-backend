---
title: DOM dan Event
slug: dom-dan-event
order: 4
summary: Menghubungkan JavaScript dengan halaman lewat DOM, serta merespons klik dan input pengguna.
lang: id
source: Ditulis sendiri untuk proyek LearnCheck!
---
> **Tujuan belajar:** memahami DOM, memilih dan mengubah elemen, serta menangani event pengguna.

Setelah memahami HTML, CSS, dan JavaScript, saatnya menyatukannya. Jembatannya adalah DOM, yaitu representasi halaman yang bisa dibaca dan diubah oleh JavaScript. Hampir semua halaman interaktif yang kamu temui memakai DOM.

## Apa itu DOM

DOM (Document Object Model) adalah struktur pohon yang dibuat browser dari HTML. Setiap elemen, atribut, dan teks menjadi simpul (node) dalam pohon itu. Objek `document` adalah pintu masuknya. Ketika JavaScript mengubah DOM, tampilan halaman ikut berubah tanpa perlu memuat ulang, tetapi berkas HTML aslinya tidak berubah.

Pohon ini punya hubungan keluarga. Elemen `<ul>` adalah induk (parent) dari elemen `<li>` di dalamnya, dan `<li>` yang bersebelahan adalah saudara (sibling). Properti seperti `parentElement` dan `children` memungkinkan kamu bergerak dari satu simpul ke simpul lain, walaupun dalam praktik memilih langsung dengan selektor biasanya lebih sederhana.

Karena DOM dibangun dari HTML, struktur HTML yang rapi dan semantik pada materi pertama sangat membantu. Elemen yang diberi `id` atau `class` yang jelas jauh lebih mudah dipilih oleh JavaScript.

## Memilih dan mengubah elemen

Cara paling umum memilih elemen adalah `querySelector` untuk satu elemen pertama yang cocok dan `querySelectorAll` untuk semua yang cocok. Argumennya adalah selektor CSS yang sama seperti di stylesheet.

```javascript
const judul = document.querySelector("#judul");
judul.textContent = "Selamat datang";
judul.classList.add("aktif");
```

Properti `textContent` mengganti teks secara aman. Hindari `innerHTML` untuk teks dari pengguna karena dapat menyisipkan HTML berbahaya (celah XSS). Untuk mengatur gaya, lebih baik menambah atau menghapus kelas dengan `classList` daripada menulis gaya langsung lewat JavaScript.

Hasil `querySelectorAll` berupa daftar simpul yang bisa dilewati dengan `forEach`. Bila selektor tidak cocok dengan apa pun, `querySelector` mengembalikan `null`, sehingga memanggil properti pada hasilnya akan menimbulkan galat. Periksa dulu bahwa elemen ada sebelum memakainya.

Untuk menambah elemen baru, buat dengan `document.createElement`, isi, lalu sisipkan ke halaman dengan `append`.

```javascript
const item = document.createElement("li");
item.textContent = "Belajar DOM";
document.querySelector("#daftar").append(item);
```

## Event dan listener

Event adalah kejadian yang terjadi pada halaman, seperti klik, ketikan, atau pengiriman formulir. Kita memasang pendengar (listener) dengan `addEventListener`, yang menerima nama event dan fungsi yang dijalankan ketika event itu terjadi.

```javascript
const tombol = document.querySelector("#kirim");

tombol.addEventListener("click", (event) => {
  event.preventDefault();
  console.log("Tombol diklik");
});
```

Fungsi pendengar menerima objek event. Metode `preventDefault()` membatalkan perilaku bawaan, misalnya formulir yang otomatis memuat ulang halaman saat dikirim. Event juga menjalar dari elemen terdalam ke induknya (bubbling), sehingga satu pendengar pada induk bisa menangani klik banyak anak sekaligus; teknik ini disebut delegasi event.

```javascript
document.querySelector("#daftar").addEventListener("click", (event) => {
  if (event.target.matches("li")) {
    event.target.classList.toggle("selesai");
  }
});
```

Delegasi event berguna terutama untuk elemen yang ditambahkan belakangan, karena pendengar di induk tetap bekerja untuk anak yang baru dibuat. Properti `event.target` menunjukkan elemen yang benar-benar diklik. Untuk melepas pendengar, gunakan `removeEventListener` dengan fungsi yang sama.

## Menjalankan skrip pada waktu yang tepat

Skrip yang mencari elemen harus berjalan setelah elemen itu ada. Cara termudah adalah menaruh tag skrip di akhir `<body>` atau memakai atribut `defer` pada tag `<script>` di `<head>`. Dengan `defer`, skrip diunduh sambil halaman dimuat tetapi baru dijalankan setelah seluruh HTML selesai dibaca.

Tanpa salah satu cara itu, skrip di `<head>` berjalan sebelum `<body>` dibuat, sehingga `querySelector` mengembalikan `null` dan kode gagal. Bila kamu perlu menunggu sampai seluruh dokumen siap, event `DOMContentLoaded` pada `document` adalah pilihan yang aman.
