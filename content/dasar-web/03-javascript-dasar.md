---
title: JavaScript Dasar
slug: javascript-dasar
order: 3
summary: Variabel, tipe data, fungsi, dan percabangan sebagai bekal membuat halaman interaktif.
lang: id
source: Ditulis sendiri untuk proyek LearnCheck!
---
> **Tujuan belajar:** mendeklarasikan variabel, mengenali tipe data umum, menulis fungsi, dan memakai percabangan.

JavaScript adalah bahasa pemrograman yang membuat halaman web bisa merespons pengguna: menghitung, menampilkan data, memeriksa isian formulir, dan banyak lagi. Kode ini berjalan langsung di browser, dan kamu bisa mencobanya di konsol pengembang tanpa memasang apa pun.

## Variabel dan tipe data

Variabel menyimpan nilai agar bisa dipakai lagi. Gunakan `const` untuk nilai yang tidak akan diubah ulang, dan `let` bila nilainya memang berubah. Hindari `var` karena cakupannya membingungkan.

```javascript
const nama = "Sari";
let skor = 80;
skor = skor + 5;
```

Mencoba mengisi ulang variabel `const` akan menghasilkan galat. Perlu diingat bahwa `const` hanya mengunci penetapan ulang, bukan isinya: array atau objek yang dideklarasikan dengan `const` masih boleh diubah elemennya.

Tipe data yang sering dipakai antara lain string untuk teks, number untuk angka, boolean untuk benar atau salah, array untuk daftar nilai, dan object untuk pasangan kunci dan nilai. JavaScript bertipe dinamis, artinya tipe ditentukan dari nilai yang disimpan, bukan dari deklarasi variabelnya. Operator `typeof` memperlihatkan tipe sebuah nilai.

```javascript
const mahasiswa = { nama: "Sari", angka: [80, 90, 75] };
console.log(typeof mahasiswa.nama); // "string"
console.log(mahasiswa.angka.length); // 3
```

Dua nilai khusus perlu dikenali: `undefined` untuk variabel yang belum diberi nilai, dan `null` untuk nilai yang sengaja dikosongkan. Keduanya dianggap salah (falsy) dalam kondisi, begitu pula `0`, string kosong, dan `NaN`.

## Fungsi

Fungsi adalah blok kode yang diberi nama agar bisa dijalankan berulang kali. Fungsi menerima parameter dan dapat mengembalikan hasil lewat `return`.

```javascript
function hitungLuas(panjang, lebar) {
  return panjang * lebar;
}

const luas = hitungLuas(4, 3); // 12
```

Selain deklarasi seperti di atas, ada juga fungsi panah yang lebih ringkas, misalnya `const kali2 = (n) => n * 2;`. Fungsi yang baik melakukan satu pekerjaan dan diberi nama yang jelas. Fungsi tanpa `return` menghasilkan `undefined`, jadi pastikan kamu mengembalikan nilai bila hasilnya akan dipakai.

Variabel yang dibuat di dalam fungsi hanya hidup di dalam fungsi itu (cakupan lokal). Parameter pun begitu. Karena itu dua fungsi berbeda boleh memakai nama variabel yang sama tanpa saling mengganggu, dan fungsi sebaiknya tidak bergantung pada variabel di luarnya agar mudah diuji.

## Percabangan

Percabangan membuat program mengambil keputusan berdasarkan kondisi. Blok `if` berjalan bila kondisinya benar, sedangkan `else` berjalan bila tidak.

```javascript
if (skor >= 75) {
  console.log("Lulus");
} else {
  console.log("Belum lulus");
}
```

Perbandingan sebaiknya memakai `===` yang memeriksa nilai sekaligus tipenya. Operator `==` melakukan konversi tipe diam-diam sehingga hasilnya kadang mengejutkan, misalnya `"5" == 5` bernilai benar sedangkan `"5" === 5` bernilai salah.

Untuk beberapa kondisi berurutan, sambungkan dengan `else if`. Operator `&&` berarti dan, `||` berarti atau, dan `!` membalik nilai. Untuk keputusan sederhana dua arah, operator ternary lebih ringkas, misalnya `const status = skor >= 75 ? "Lulus" : "Belum";`.

## Perulangan dan array

Perulangan menjalankan kode berkali-kali. Untuk array, metode seperti `forEach` dan `map` lebih mudah dibaca daripada perulangan `for` biasa. Metode `map` menghasilkan array baru dari hasil tiap elemen, sedangkan `forEach` hanya menjalankan aksi tanpa menghasilkan array baru.

```javascript
const nilai = [60, 80, 90];
const lulus = nilai.filter((n) => n >= 75); // [80, 90]
const naik = nilai.map((n) => n + 5); // [65, 85, 95]
```

Metode `filter` menyaring elemen yang memenuhi syarat dan menghasilkan array baru yang lebih pendek atau sama panjang. Ketiga metode ini tidak mengubah array aslinya, sehingga aman dipakai berantai. Gunakan perulangan `for...of` bila kamu perlu menghentikan perulangan di tengah dengan `break`.
