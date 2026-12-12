---
title: CSS Dasar
slug: css-dasar
order: 2
summary: Mengatur tampilan dengan selektor, box model, dan tata letak flexbox.
lang: id
source: Ditulis sendiri untuk proyek LearnCheck!
---
> **Tujuan belajar:** menulis aturan CSS, memahami box model, dan menyusun tata letak sederhana dengan flexbox.

CSS (Cascading Style Sheets) mengatur tampilan elemen HTML: warna, jarak, ukuran huruf, hingga tata letak. HTML menentukan isi, CSS menentukan penampilannya. Memisahkan keduanya membuat halaman lebih mudah dirawat, karena kamu bisa mengganti seluruh tampilan situs tanpa menyentuh struktur HTML.

## Selektor dan aturan

Sebuah aturan CSS terdiri dari selektor dan blok deklarasi. Selektor memilih elemen yang dituju, sedangkan deklarasi berisi pasangan properti dan nilai yang dipisahkan titik dua dan diakhiri titik koma.

```css
p {
  color: #1d3557;
  font-size: 1.125rem;
}

.kartu {
  background: white;
}

#judul-utama {
  margin-bottom: 1rem;
}
```

Selektor elemen seperti `p` mengenai semua paragraf. Selektor kelas diawali titik dan cocok untuk gaya yang dipakai ulang. Selektor id diawali tanda pagar dan hanya untuk satu elemen. Bila beberapa aturan bentrok, browser memilih berdasarkan spesifisitas: id lebih kuat daripada kelas, dan kelas lebih kuat daripada elemen. Jika setara, aturan yang ditulis paling akhir menang. Inilah arti kata *cascading* pada nama CSS.

Selektor juga bisa digabung. Selektor turunan seperti `nav a` mengenai semua tautan di dalam `nav`, sedangkan `a:hover` mengenai tautan saat kursor berada di atasnya. Karena id sangat kuat, banyak tim memilih memakai kelas untuk hampir semua gaya agar aturan mudah ditimpa dan tidak saling berebut.

Ada tiga cara menambahkan CSS ke halaman: berkas terpisah lewat `<link>`, blok `<style>` di `<head>`, dan atribut `style` pada elemen. Berkas terpisah paling dianjurkan karena bisa dipakai ulang di banyak halaman dan disimpan di cache oleh browser.

## Box model

Setiap elemen dipandang sebagai kotak yang tersusun dari empat lapis, dari dalam ke luar: konten, padding, border, dan margin. Padding adalah jarak antara konten dan border, sedangkan margin adalah jarak di luar border yang memisahkan elemen dari tetangganya.

```css
.kotak {
  width: 200px;
  padding: 16px;
  border: 2px solid #333;
  margin: 24px;
}
```

Secara bawaan, lebar yang kamu tetapkan hanya mengukur konten, sehingga padding dan border menambah ukuran total. Pada contoh di atas, lebar kotak yang tampil menjadi 200 + 32 + 4 = 236 piksel. Banyak pengembang menambahkan aturan berikut agar lebar sudah mencakup padding dan border.

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}
```

Dengan `box-sizing: border-box`, lebar 200 piksel tetap 200 piksel walaupun padding dan border bertambah, sehingga perhitungan tata letak jauh lebih mudah ditebak. Satu hal lagi yang sering mengejutkan: margin vertikal antara dua elemen blok yang bersebelahan bisa menyatu (margin collapsing), sehingga jarak yang tampil adalah margin terbesar, bukan jumlahnya.

## Flexbox

Flexbox memudahkan penataan elemen dalam satu baris atau satu kolom. Cukup tetapkan `display: flex` pada wadah, dan anak-anaknya menjadi item fleksibel.

```css
.menu {
  display: flex;
  gap: 1rem;
  justify-content: space-between;
  align-items: center;
}
```

Properti `justify-content` mengatur perataan di sepanjang sumbu utama, sedangkan `align-items` mengatur sumbu silangnya. Properti `gap` memberi jarak antar item tanpa perlu margin tambahan. Untuk mengubah arah susunan menjadi kolom, gunakan `flex-direction: column`; sumbu utama dan sumbu silang pun bertukar.

Item di dalam wadah flex dapat diatur ukurannya dengan `flex-grow`, yaitu seberapa besar item boleh melebar untuk mengisi sisa ruang. Menulis `flex: 1` pada beberapa item membuat semuanya berbagi ruang secara merata. Bila item terlalu banyak untuk satu baris, `flex-wrap: wrap` mengizinkan item turun ke baris berikutnya, sehingga tata letak tetap rapi di layar sempit tanpa kode tambahan.

## Satuan ukuran

Satuan `px` bersifat tetap. Satuan `rem` mengikuti ukuran huruf dasar halaman sehingga ikut membesar ketika pengguna memperbesar teks di browser, dan itu lebih ramah aksesibilitas. Satuan `%` mengikuti ukuran elemen induknya, sedangkan `vw` dan `vh` mengikuti lebar dan tinggi jendela.

Aturan praktis: pakai `rem` untuk ukuran huruf dan jarak, `%` atau `fr` untuk lebar yang mengikuti wadah, dan `px` hanya untuk detail kecil yang memang tidak perlu berubah, seperti ketebalan garis tepi. Bila kamu menetapkan tinggi elemen dengan `px`, teks yang membesar bisa meluap keluar dari kotaknya, jadi biarkan tinggi mengikuti isi kapan pun memungkinkan.
