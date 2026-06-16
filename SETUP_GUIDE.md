# 🍿 CineAI - Setup & Deployment Guide

Sistem Manajemen Bioskop (CineAI) dirancang dengan arsitektur **Full-Stack (Vite React Client + Express Backend)** yang terintegrasi penuh untuk memberikan kenyamanan pengelolaan data film, pemesanan kursi interaktif, dan rekomendasi film pintar menggunakan asisten Google Gemini AI.

Berikut adalah panduan lengkap cara melakukan setup, konfigurasi, dan menjalankan aplikasi CineAI tanpa perlu menggunakan tool internal CLI.

---

## 🏗️ 1. Persyaratan Sistem (Prerequisite)

Pastikan sistem lokal Anda telah terinstal software berikut:
* **Node.js** (Versi 18+ direkomendasikan)
* **npm** atau **Yarn** sebagai package manager
* **PostgreSQL** (Optional, jika ingin menghubungkan ke database SQL sungguhan alih-alih file JSON lokal)

---

## 📂 2. Struktur Proyek Hasil Build

Aplikasi ini menggabungkan frontend dan backend dalam satu manajemen repository demi efisiensi:
* **`/server` & `/server.ts`**: Express backend API yang menangani data, CRUD film, logika kursi database, serta request proxy Gemini AI.
* **`/src`**: React SPA frontend dengan CSS Tailwind, animasi Motion, dan design system Glassmorphism.
* **`db.json`**: File database lokal semi-persistent otomatis yang digenerate oleh backend saat pertama kali dijalankan sebagai **fallback** jika tidak terhubung ke PostgreSQL.

---

## ⚙️ 3. Konfigurasi Environment (`.env`)

Konfigurasi file `.env` sangat mudah. Di direktori root proyek, buat file bernama `.env` jika belum ada (atau sesuaikan dari file `.env.example`):

```dotenv
# PORT: Port server full-stack berjalan (wajib 3000 untuk integrasi platform sandbox)
PORT=3000

# GEMINI_API_KEY: Masukkan Google Gemini API Key Anda dari Google AI Studio
# Jika dikosongkan, fitur AI otomatis menggunakan pencarian pintar Local Fallback
GEMINI_API_KEY=your_gemini_api_key_here

# App state (development / production)
NODE_ENV=development

# --- OPTIONAL: POSTGRESQL CONNECTION ---
# Isi variabel di bawah ini jika ingin menghubungkan ke PostgreSQL lokal Anda.
# Jika dikosongkan/tidak diisi, CineAI otomatis menggunakan local db.json sebagai database cadangan.
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password_here
DB_NAME=cineai
DB_SSLMODE=disable
```

---

## 💾 4. Setup Database Schema PostgreSQL (Jika mengaktifkannya)

Bila Anda berniat menggunakan database PostgreSQL, jalankan script/query DDL berikut pada tool manajemen query database Anda (seperti **pgAdmin** atau lewat CLI `psql`) terlebih dahulu untuk membuat tabel:

```sql
-- Aktifkan ekstensi UUID generator
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabel jadwal film
CREATE TABLE IF NOT EXISTS films (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title       TEXT NOT NULL,
    genre       TEXT NOT NULL,
    rating      NUMERIC(3,1) NOT NULL CHECK (rating >= 0.0 AND rating <= 10.0),
    year        INT NOT NULL CHECK (year >= 1888 AND year <= 2100),
    synopsis    TEXT NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabel kursi penonton (relasi 1:1 dengan tabel films)
CREATE TABLE IF NOT EXISTS seats (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    film_id       UUID NOT NULL UNIQUE REFERENCES films(id) ON DELETE CASCADE,
    booked_seats  INT[] NOT NULL DEFAULT '{}'
);
```

---

## 🚀 5. Cara Menjalankan Aplikasi

Ikuti baris perintah perintah mudah ini di terminal Anda untuk mengunduh modul dependensi dan menjalankan server:

### Langkah A. Install Dependensi
Jalankan perintah berikut pada direktori root proyek untuk menginstal seluruh library frontend dan backend (termasuk driver `pg` untuk PostgreSQL):
```bash
npm install
```

### Langkah B. Jalankan Server Dev Mode
Gunakan dev script untuk menjalankan mode kustom hot-reload full-stack secara instan (menggunakan engine `tsx` untuk eksekusi file backend `.ts` dan `vite` untuk frontend):
```bash
npm run dev
```
Setelah server menyala, buka browser Anda di:
👉 **`http://localhost:3000`**

---

## 📦 6. Mode Produksi (Production Build & Start)

Untuk mendistribusikan aplikasi bioskop CineAI dengan efisiensi performa tinggi, jalankan kompilasi terpadu produksi:

### Langkah A. Kompilasi Produksi
Kompilasi ini akan memaketkan file statis frontend React ke folder `/dist` dengan Vite, sekaligus mengompilasi Express server menggunakan Esbuild menjadi file tunggal `/dist/server.cjs` yang sangat cepat:
```bash
npm run build
```

### Langkah B. Jalankan Server Produksi
Nyalakan server produksi mandiri yang hemat memory:
```bash
npm start
```

---

## 🎬 7. Fitur Unggulan CineAI yang Siap Digunakan
1. **CineAI Intelligent Assistant**: Berikan instruksi di bilah pencarian AI seperti *"rekomendasikan film drama rating tinggi"* atau *"saya sedang sedih, film apa yang cocok?"* untuk mendapatkan analisis cerdas dari Gemini.
2. **Universal Dashboard metrics**: Monitor kapasitas sisa kursi bioskop dan presentase okupansi penonton secara langsung.
3. **Interactive Booking (4x5 Seat Grid)**: Klik nomor kursi yang diinginkan (merah/maroon berarti telah terjual dibooking oleh penonton lain).
4. **Admin Panel CRUD & Reset Control**: Anda dapat menambahkan judul film baru, mengedit info rilis, menghapus film dari jadwal schedules, atau mengosongkan kembali denah seluruh kursi dengan tombol **Reset Kursi** sekali klik.

---
*CineAI Bioskop Management System — Dikembangkan dengan standar tinggi dan performa handal.*
