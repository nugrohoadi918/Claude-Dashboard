# 🚀 Panduan Deploy SMC Trading Dashboard (GRATIS)

## Langkah 1: Buat Akun GitHub (gratis)
1. Buka https://github.com → Sign up
2. Buat akun baru (gratis)

## Langkah 2: Upload Project ke GitHub
### Opsi A: Upload via website (PALING MUDAH)
1. Login GitHub → klik **"+"** di kanan atas → **New repository**
2. Nama repo: `trading-dashboard`
3. Pilih **Public** → klik **Create repository**
4. Di halaman repo baru, klik **"uploading an existing file"**
5. Drag & drop SEMUA file dari folder `trading-dashboard/` ke sana
   - Pastikan struktur folder tetap sama (src/, public/, dll)
6. Klik **Commit changes**

### Opsi B: Upload via terminal (jika sudah install Git)
```bash
cd trading-dashboard
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/USERNAME/trading-dashboard.git
git push -u origin main
```

## Langkah 3: Deploy ke Vercel (GRATIS selamanya)
1. Buka https://vercel.com → klik **Sign Up** → pilih **Continue with GitHub**
2. Authorize Vercel untuk akses GitHub
3. Klik **"Add New..."** → **Project**
4. Cari repo `trading-dashboard` → klik **Import**
5. Settings:
   - **Framework Preset**: Vite (biasanya auto-detect)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
6. Klik **Deploy**
7. Tunggu 1-2 menit → SELESAI! 🎉

## Langkah 4: Akses dari HP
1. Buka URL dari Vercel (contoh: `https://trading-dashboard-xyz.vercel.app`)
2. Di Chrome Android: tap menu ⋮ → **"Add to Home screen"**
3. Di Safari iPhone: tap Share → **"Add to Home Screen"**
4. Sekarang ada ikon app di home screen HP!

## Update Ke Depan
- Edit file di GitHub → Vercel otomatis re-deploy
- Atau push perubahan via Git → auto deploy

## FAQ
- **Gratis selamanya?** Ya, Vercel free tier unlimited untuk personal project
- **Data aman?** Data disimpan di localStorage browser HP kamu, tidak ke server manapun
- **Bisa offline?** Sebagian besar fitur bisa offline setelah pertama kali load
- **Batas?** Free tier Vercel: 100GB bandwidth/bulan (lebih dari cukup)
