# BangunMart — Sistem E-Commerce Toko Bangunan (Full-Stack)

Proyek web toko bahan bangunan **BangunMart** (`toko_bangunan`) yang terintegrasi penuh antara **MySQL**, **Java Spring Boot (port 8081)**, **PHP Proxy API**, dan **Frontend Modular (HTML/CSS/JS)** — **tanpa data dummy** dan **tanpa penyimpanan token/data transaksi di `localStorage`**.

## Struktur Folder

```text
tokobangunan/
├── database/
│   └── toko_bangunan.sql          # Pure DDL 8 tabel inti (tanpa INSERT dummy)
├── backend/
│   ├── pom.xml                    # Spring Boot 3.3.5 + Java 17 + JPA + MySQL + BCrypt
│   └── src/main/
│       ├── resources/
│       │   └── application.properties   # Port 8081, koneksi DB toko_bangunan
│       └── java/com/tokobangunan/backend/
│           ├── BackendApplication.java
│           ├── config/CorsConfig.java
│           ├── security/TokenService.java
│           ├── exception/ (ApiException, GlobalExceptionHandler)
│           ├── dto/ApiDtos.java
│           ├── entity/      (8 entity JPA)
│           ├── repository/  (8 repository JPA)
│           ├── service/     (5 service bisnis)
│           └── controller/  (6 REST controller)
├── public/
│   ├── *.html                     # 11 halaman frontend (publik, akun, admin)
│   ├── assets/
│   │   ├── css/                   # 11 file CSS modular (navy gelap, krem, terakota)
│   │   └── js/                    # 5 file JS inti (tanpa localStorage)
│   └── api/                       # 21 file PHP proxy API ke port 8081
├── start-backend.bat              # Helper Windows untuk menjalankan backend Spring Boot
├── .gitignore
└── README.md
```

## 8 Tabel Database (`toko_bangunan`)

1. `users` — akun pelanggan & administrator (`CUSTOMER`, `ADMIN`)
2. `categories` — kategori material bangunan
3. `products` — katalog produk, SKU, satuan, harga, berat, stok aktif
4. `carts` — keranjang belanja persisten per pengguna
5. `shipping_rates` — tarif ongkir flat & batas minimal gratis ongkir per area
6. `orders` — transaksi dengan metode `PICKUP` atau `DELIVERY` + state machine status
7. `order_items` — snapshot harga/SKU/qty per item pesanan
8. `stock_movements` — riwayat audit stok (`IN`, `OUT`, `ADJUSTMENT`)

## Cara Menjalankan di Lokal (Laragon + Windows)

### 1. Import Database
1. Nyalakan **MySQL** dan **Apache** di **Laragon**.
2. Buka **phpMyAdmin** (atau HeidiSQL), lalu import `database/toko_bangunan.sql`.
3. Skema bersih tanpa data dummy akan langsung terbentuk di database `toko_bangunan`.

### 2. Jalankan Backend Spring Boot (Port 8081)
Pastikan JDK 17+ dan Maven (`mvn`) terpasang. Sesuaikan username/password MySQL di `backend/src/main/resources/application.properties` bila berbeda dari default Laragon (`root` tanpa password).

Jalankan `start-backend.bat` atau lewat PowerShell:
```powershell
cd C:\projects\tokobangunan\backend
mvn spring-boot:run
```
Backend aktif di `http://127.0.0.1:8081`.

> Catatan keamanan produksi: set environment variable `BM_TOKEN_SECRET` minimal 32 karakter acak sebelum deploy.

### 3. Akses Frontend via Laragon / Apache
Salin atau symlink folder `public/` ke `C:\laragon\www\bangunmart` (atau arahkan DocumentRoot virtual host Laragon ke folder `public/`), lalu buka:
```text
http://localhost/bangunmart/index.html
```
Seluruh request frontend menuju `api/*.php` akan diteruskan oleh proxy cURL PHP ke `http://127.0.0.1:8081` dengan sesi cookie `HttpOnly` (tanpa token di `localStorage`).

> Pastikan ekstensi PHP `curl` aktif di Laragon (`Menu > PHP > Extensions > curl`).

### 4. Buat Akun Administrator Pertama
Karena tidak ada data dummy/seed bawaan:
1. Buka `register.html` dan daftarkan akun Anda (otomatis berperan `CUSTOMER`).
2. Jalankan SQL berikut di phpMyAdmin/HeidiSQL:
   ```sql
   USE toko_bangunan;
   UPDATE users SET role = 'ADMIN' WHERE email = 'email_anda@contoh.com';
   ```
3. Logout lalu login kembali. Menu **Panel Admin** (`admin.html`) akan langsung tersedia untuk mengisi Kategori, Produk, Tarif Ongkir, memantau Pesanan, dan mencatat Mutasi Stok.

## Alur Validasi Transaksi & Status Pesanan

- **`PICKUP`**: `shipping_fee` otomatis `Rp 0`, `shipping_rate_id` kosong (`NULL`).
- **`DELIVERY`**: wajib memilih area aktif dari `shipping_rates` dan mengisi alamat minimal 10 karakter; jika `subtotal >= min_order_free_shipping`, ongkir otomatis `Rp 0`, selain itu menggunakan `flat_fee` dari database.
- **Transisi Status Ketat**:
  - `PENDING` → `CONFIRMED` | `CANCELLED`
  - `CONFIRMED` → `PROCESSING` | `CANCELLED`
  - `PROCESSING` → `READY_FOR_PICKUP` (khusus `PICKUP`) | `SHIPPED` (khusus `DELIVERY`) | `CANCELLED`
  - `READY_FOR_PICKUP` → `COMPLETED` | `CANCELLED`
  - `SHIPPED` → `COMPLETED`
  - `CANCELLED` mengembalikan stok produk secara atomik (`@Transactional`) dan mencatat mutasi `IN` (`ORDER_CANCEL`).

## Push ke Repository GitHub (Opsional)

```powershell
cd C:\projects\tokobangunan
git init
git add .
git commit -m "Initial full-stack BangunMart"
git remote add origin https://github.com/Rifno26/tokobangunan.git
git branch -M main
git push -u origin main
```
*(Gunakan `origin` tanpa tanda strip di depannya.)*
