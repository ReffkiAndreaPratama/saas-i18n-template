# SaaS i18n Template (Next.js + next-intl)

Template SaaS modern dengan dukungan **multi-bahasa (i18n)**, autentikasi, persistence, dashboard, projects, customers, dan settings. Dibangun dengan Next.js App Router, TypeScript, Tailwind CSS, next-intl, SQLite (`node:sqlite`), dan password hashing Scrypt.

## Bahasa yang didukung
- `en` – English (default)
- `id` – Bahasa Indonesia
- `es` – Español

## Fitur
- ✅ Routing berbahasa: `/en`, `/id`, `/es`
- ✅ Landing page (Hero, Features, Pricing)
- ✅ Halaman Login & Register
- ✅ Halaman Dashboard
- ✅ Bahasa dapat diganti tanpa reload paksa (per locale)
- ✅ Tailwind CSS + komponen UI reusable
- ✅ Metadata SEO per locale
- ✅ Middleware untuk deteksi & redirect bahasa

## Fungsional yang sudah bisa dipakai

- Registrasi + login + logout; password di-hash dengan **scrypt**, session di `HttpOnly` cookie.
- **Rate limiting** persisten SQLite untuk register, login, password reset, reset-password, dan change-password; key di-hash. **Same-origin checks** untuk mutasi API + `SameSite=Lax`. Multi-instance production perlu shared rate-limit store; `x-forwarded-for` hanya boleh dipercaya di belakang trusted reverse proxy.
- **CSRF:** Origin/Referer + SameSite + HttpOnly session; permintaan cross-origin ditolak.
- Password reset token satu kali + kedaluwarsa 1 jam. Di lokal, URL reset dicetak ke server log. Di production, set `PASSWORD_RESET_WEBHOOK_URL` untuk mengirim email lewat webhook (`{ to, subject, text }`); tanpa webhook, email tidak dikirim.
- Data tersimpan per user di SQLite. Default file `.data/saas.sqlite`; override `DATABASE_PATH`. File database dan backup **tidak** dikomit.
- Dashboard angka project/customer dari database + aktivitas terbaru, bukan angka palsu. Revenue/conversion/growth tidak dipalsukan karena sumbernya belum ada.
- **Projects**: create/read/update/delete, deskripsi, status `planned` / `active` / `completed` / `archived`, pencarian nama/deskripsi + filter status.
- **Customers**: create/read/update/delete nama, email, perusahaan, telepon, pencarian semua field utama.
- **Settings**: profil nama/email, ganti password, bahasa, tema, notifikasi.
- **Pricing** tetap ditampilkan; **checkout/payment, SSO, roles, SLA, dan billing belum dikoneksikan**.
- Fitur existing i18n, landing page, komponen UI, routing, pricing cards, dan dashboard layout tetap dipertahankan.

### Konfigurasi opsional

Salin `.env.example` ke `.env.local` bila perlu:

```bash
DATABASE_PATH=
PASSWORD_RESET_WEBHOOK_URL=
```

Untuk production, backup SQLite secara berkala, jalankan di host persistent (SQLite tidak cocok untuk filesystem serverless yang tidak persistent), gunakan `NEXT_PUBLIC_APP_URL`, HTTPS, dan set secret/webhook di secret manager. Jangan komit `.env`, `.env.local`, `.data/`, key, atau token.

## Struktur project
```
saas-i18n-template/
├── messages/
│   ├── en.json     # English
│   ├── id.json     # Bahasa Indonesia
│   └── es.json     # Español
├── middleware.ts   # next-intl middleware
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── layout.tsx        # Layout per locale
│   │   │   ├── page.tsx          # Home
│   │   │   ├── login/page.tsx    # Login
│   │   │   ├── register/page.tsx # Register
│   │   │   ├── dashboard/page.tsx# Dashboard
│   │   │   └── pricing/page.tsx  # Pricing
│   │   ├── globals.css
│   │   └── page.tsx              # Root redirect ke default locale
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   ├── Hero.tsx
│   │   ├── Features.tsx
│   │   ├── LocaleSwitcher.tsx
│   │   └── ui.tsx
│   ├── i18n/
│   │   ├── routing.ts            # Konfigurasi locale
│   │   └── request.ts            # Config next-intl server
│   └── lib/
│       └── utils.ts              # cn() helper
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── package.json
└── README.md
```

## Mulai cepat

```bash
# 1. Masuk ke folder project
cd saas-i18n-template

# 2. Install dependensi
npm install

# 3. Jalankan development server
npm run dev

# 4. Buka http://localhost:3000
```

## Menambah bahasa baru

1. Buat file `messages/<locale>.json` (contoh: `fr.json`) dengan kunci yang sama seperti `en.json`.
2. Tambahkan locale ke `src/i18n/routing.ts`:
   ```ts
   export const routing = defineRouting({
     locales: ['en', 'id', 'es', 'fr'],
     defaultLocale: 'en',
     localePrefix: 'always',
   })
   ```
3. Restart development server.

## Build & Produksi

```bash
npm run build
npm run start
```

## Deploy (Vercel)

1. Push ke GitHub.
2. Impor repo ke Vercel.
3. Build command otomatis terdeteksi sebagai Next.js.
4. Deploy selesai.

## Lisensi

MIT – bebas digunakan untuk projek pribadi maupun komersial.
