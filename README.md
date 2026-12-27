<div align="center">

# 📸 Laporan Foto Kelompok Tani

**Generator laporan dokumentasi foto siap cetak (A4 / F4 / Letter / Legal / A5 / A3) langsung dari browser — tanpa instalasi, tanpa backend.**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

[Fitur Utama](#-fitur-utama) • [Cara Pakai](#-cara-menggunakan) • [Alur Kerja](#-alur-kerja) • [Struktur File](#-struktur-proyek) • [FAQ](#-faq)

</div>

---

## ✨ Fitur Utama

| Fitur | Deskripsi |
| :--- | :--- |
| **Header & Bagian Dinamis** | Tambah, edit, hapus, dan geser urutan header bagian lengkap dengan opsi *page break* (halaman baru). |
| **Grid Foto Fleksibel** | Atur jumlah foto per baris (**1–6 kolom**, default **2**). Ukuran kotak dan foto otomatis menyesuaikan di layar maupun hasil cetak. |
| **Laci Sementara (Staging)** | Panel geser di sisi kiri untuk menyimpan foto sementara. Seret foto dari laci lalu sisipkan di urutan **pertama maupun posisi mana saja** dengan animasi geser. |
| **Pengurutan Otomatis** | Urutkan foto per header berdasarkan **Manual**, **A–Z**, atau **Z–A**. |
| **Saran Nama Otomatis** | Nama anggota yang sudah pernah dimasukkan otomatis muncul kembali sebagai rekomendasi saat mengetik atau dipilih ulang. |
| **Zoom Kertas & Toolbar Fleksibel** | Zoom khusus area kertas (**50%–200%**) tanpa ikut memperbesar UI halaman, serta tombol **Tutup / Buka Toolbar** agar ruang kerja lebih luas. |
| **Pratinjau Foto (Lightbox)** | Klik foto di kertas atau di laci untuk melihat ukuran penuh, **zoom 50%–400%**, **scroll zoom**, dan **geser (pan) dengan mouse**. |
| **Simpan & Muat Proyek (`.json`)** | Simpan seluruh laporan beserta pengaturan dan isi **Laci Sementara** ke satu file `.json` untuk dilanjutkan kapan saja. |
| **Siap Cetak / Simpan PDF** | Tata letak `@media print` bersih — toolbar, tombol aksi, laci, dan zoom otomatis disembunyikan saat mencetak. |

---

## 🧭 Alur Kerja

```mermaid
flowchart LR
    A["Buka laporan.html"] --> B["Tambah Header & Foto"]
    B --> C{"Atur Tata Letak"}
    C --> D["Drag & Drop / Laci Sementara"]
    C --> E["Urutkan A–Z / Z–A / Manual"]
    C --> F["Atur Kertas, Kolom & Zoom"]
    D --> G["Simpan Proyek (.json)"]
    E --> G
    F --> G
    G --> H["Cetak / Simpan PDF"]
```

---

## 🚀 Cara Menggunakan

1. Unduh atau *clone* repositori ini.
2. Buka file [`laporan.html`](laporan.html) langsung di browser modern (Chrome, Edge, Firefox).
3. Selesai — aplikasi siap digunakan secara lokal.

<details>
<summary><b>📌 Panduan Lengkap Penggunaan (klik untuk membuka)</b></summary>

### 1. Menambah Header & Foto
- Klik **Tambah Header Bagian** untuk membuat judul kegiatan baru.
- Klik **Tambah Foto** atau slot kosong di dalam bagian untuk mengunggah satu atau beberapa foto sekaligus.
- Saat mengisi nama anggota, daftar nama yang sebelumnya sudah ada akan muncul otomatis sebagai saran.

### 2. Memindahkan & Menyusun Foto
- **Tukar posisi**: Seret satu kartu foto ke atas kartu foto lain di kertas.
- **Pindah ke bagian lain**: Seret foto ke slot kosong bagian tujuan, atau simpan dulu di **Laci Sementara** di sisi kiri.
- **Sisip di urutan tertentu**: Seret foto dari **Laci Sementara** ke **sisi kiri** (sebelum) atau **sisi kanan** (sesudah) foto target. Foto sebelumnya akan bergeser otomatis.
- **Urut otomatis**: Arahkan kursor ke header bagian, lalu pilih `Manual`, `A–Z`, atau `Z–A`.

### 3. Melihat Detail Foto (Lightbox)
- Klik foto mana saja (di kertas atau di laci) untuk membuka pratinjau layar penuh.
- Gunakan tombol `−` / `+` atau **scroll mouse** untuk zoom in/out (**50%–400%**).
- Saat zoom > 100%, **klik-tahan dan geser mouse** untuk melihat bagian tertentu dari foto.
- Tekan `Esc` atau klik area gelap untuk menutup.

### 4. Ruang Kerja & Pengaturan Cetak
- Gunakan **Foto/Baris** (`1–6`) untuk mengatur jumlah kolom.
- Gunakan **Kertas** (`A4`, `F4`, `Letter`, `Legal`, `A5`, `A3`) sesuai kebutuhan cetak.
- Gunakan kontrol **Zoom** untuk memperbesar/memperkecil kertas tanpa memengaruhi toolbar.
- Klik **Tutup** di pojok kanan atas toolbar untuk menyembunyikan toolbar; tombol **Buka Toolbar** dan kontrol zoom mengambang akan muncul di layar.
- Klik **Cetak / Simpan PDF** untuk mencetak atau mengekspor PDF.

### 5. Simpan & Muat Proyek
- Klik **Simpan** untuk mengunduh proyek (termasuk isi Laci Sementara) dalam format `.json`.
- Klik **Muat** untuk membuka kembali file `.json` yang pernah disimpan.

</details>

---

## 📂 Struktur Proyek

```text
laporan_nci_yurike/
├── laporan.html    # Struktur halaman, toolbar, laci sementara, dan seluruh modal
├── style.css       # Styling kertas, grid dinamis, animasi drag-drop, dan @media print
├── script.js       # State aplikasi, CRUD, drag-drop, laci, zoom, sorting, & simpan/muat JSON
└── README.md       # Dokumentasi proyek
```

---

## ❓ FAQ

<details>
<summary><b>Apakah foto dikirim ke server?</b></summary>

Tidak. Semua proses berjalan **100% lokal di browser** Anda. Foto disimpan sementara di memori halaman dan ikut dibungkus ke dalam file `.json` saat Anda menekan tombol **Simpan**.
</details>

<details>
<summary><b>Bagaimana jika saya memuat file <code>.json</code> lama yang belum punya data laci?</b></summary>

Kotak foto yang sedang ada di **Laci Sementara** tidak akan terhapus. Dan jika foto di laci kebetulan masih tercatat di `sections` pada file yang dimuat, aplikasi otomatis menyaringnya agar tidak muncul ganda di kertas.
</details>

<details>
<summary><b>Kenapa hasil cetak PDF tidak ikut ter-zoom?</b></summary>

Aturan `@media print` di `style.css` otomatis mereset zoom ke `100%` dan menyembunyikan seluruh elemen antarmuka (`no-print`) agar ukuran dan tata letak PDF selalu presisi sesuai pilihan kertas.
</details>

---

<div align="center">

Dibuat untuk mempermudah penyusunan dokumentasi foto kegiatan secara cepat, rapi, dan siap cetak.

</div>
