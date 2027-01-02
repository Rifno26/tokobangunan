# BangunMart — Sistem Katalog & Pemesanan Toko Bangunan

Aplikasi e-commerce material bangunan full-stack berbasis arsitektur **3-tier** yang menggabungkan antarmuka web modular (HTML/CSS/JS), lapisan proxy API PHP, backend **Java Spring Boot**, dan basis data relasional **MySQL** untuk transaksi serta pencatatan stok secara atomik.

---

## Fitur Utama

- **Autentikasi Pelanggan** — Registrasi dan login akun dengan enkripsi password menggunakan **BCrypt**.
- **Katalog & Detail Produk** — Halaman beranda, daftar kategori, dan katalog material bangunan (13 item) lengkap dengan halaman detail produk.
- **Keranjang Belanja Real-Time** — Data keranjang tersimpan langsung di database MySQL (terintegrasi penuh, tanpa data dummy atau `localStorage`).
- **Checkout Fleksibel** — Mendukung metode **Pickup** (ambil di toko) maupun **Delivery** (pengiriman dengan perhitungan tarif dari tabel `shipping_rates`).
- **Riwayat & Pelacakan Pesanan** — Pelanggan dapat memantau status pesanan yang sudah dibuat.
- **Panel Admin** — Pengelolaan data produk, kategori, pesanan masuk, serta stok barang.
- **Manajemen Stok Atomik** — Setiap perubahan stok tercatat otomatis pada tabel `stock_movements` untuk menjaga konsistensi data transaksi.
- **Error Handling Terpusat** — Validasi input dan respons error backend dikelola lewat *Global Exception Handler*.

---

## Arsitektur & Teknologi

| Lapisan | Teknologi |
| :--- | :--- |
| **Frontend** | HTML, CSS, JavaScript modular (11 HTML, 11 CSS, 5 JS) |
| **API Proxy** | PHP (21 endpoint proxy di folder `api/` sebagai penghubung frontend dan backend) |
| **Backend** | Java 25, Spring Boot 3.3.5 (port `8081`), Maven (`pom.xml`), JPA & `JdbcTemplate`, BCrypt |
| **Database** | MySQL (`toko_bangunan`) |
| **Environment Lokal** | Laragon (Apache, PHP, MySQL) |

Arsitektur backend menerapkan pemisahan layer per fitur: `controller`, `service`, `model`, `repository`, dan `config`.

---

## Struktur Proyek

```text
tokobangunan/
├── backend/                # REST API Java Spring Boot (Maven)
│   ├── src/main/java/com/tokobangunan/
│   │   ├── config/
│   │   ├── controller/
│   │   ├── model/
│   │   ├── repository/
│   │   └── service/
│   ├── mvnw.cmd
│   └── pom.xml
├── api/                    # 21 file PHP API proxy (jembatan ke port 8081)
├── public/                 # Frontend modular (HTML, CSS, JS)
├── database/               # Skrip SQL skema dan data awal toko_bangunan
└── README.md
```

---

## Skema Database (`toko_bangunan`)

Basis data MySQL terdiri dari **8 tabel relasional**:

| Tabel | Fungsi |
| :--- | :--- |
| `users` | Data akun pelanggan dan admin (password terenkripsi BCrypt) |
| `categories` | Kategori material bangunan |
| `products` | Data produk, harga, kategori, dan stok |
| `carts` | Item keranjang belanja pelanggan yang tersimpan di server |
| `shipping_rates` | Tarif pengiriman untuk metode checkout Delivery |
| `orders` | Data header pesanan dan status transaksi |
| `order_items` | Detail item dan kuantitas pada setiap pesanan |
| `stock_movements` | Riwayat pergerakan stok keluar/masuk secara atomik |

---

## Cara Menjalankan di Lokal

### 1. Prasyarat
- **Java JDK 25**
- **Laragon** (Apache, PHP, dan MySQL aktif) atau XAMPP
- **Git**

### 2. Clone Repository
```bash
git clone [https://github.com/Rifno26/tokobangunan.git](https://github.com/Rifno26/tokobangunan.git)
cd tokobangunan
```

### 3. Import Database MySQL
1. Buat database baru bernama `toko_bangunan` melalui phpMyAdmin atau MySQL CLI.
2. Import file `.sql` yang tersedia di dalam folder `database/` ke database `toko_bangunan`.
3. Sesuaikan konfigurasi koneksi database (username, password, dan URL JDBC) melalui konfigurasi lokal atau *environment variable* tanpa menyimpan kredensial asli ke Git.

### 4. Build & Jalankan Backend (Spring Boot)
Masuk ke folder `backend`, lakukan packaging dengan Maven Wrapper, lalu jalankan hasil build-nya:

```powershell
cd backend
.\mvnw.cmd clean package -DskipTests
java -jar target/app.jar
```

Backend berjalan pada port **`8081`** (`http://localhost:8081`).

### 5. Jalankan Frontend & PHP Proxy
Tempatkan proyek di direktori web server (misalnya `C:\laragon\www\tokobangunan`), nyalakan Apache dan MySQL di Laragon, lalu akses melalui browser:

```text
http://localhost/tokobangunan/
```

---

## Deployment & Keamanan

- Pada lingkungan server Linux, file hasil build backend (`app.jar`) dapat dijalankan sebagai layanan `systemd` dengan kredensial database dipisahkan melalui file environment khusus (tidak di-commit ke repository).
- Sebelum melakukan `git push`, pastikan tidak ada password database, file `.env`, atau alamat IP server privat yang ikut terunggah.

---

## Pengembang

- **Rifno Arka** — [GitHub @Rifno26](https://github.com/Rifno26)
