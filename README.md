# Maison Véron — Luxury Men's Fashion E-Commerce Platform

Production-oriented monorepo foundation for a luxury men's fashion e-commerce platform, designed to run locally with Docker MySQL and deploy on **one Ubuntu VPS under one domain**.

---

## Project Structure

```text
.
├── storefront/          # Customer-facing React + Vite + Tailwind + Motion storefront
├── admin/               # Dark Premium Super Admin dashboard (React + Vite + Recharts)
├── backend/             # Node.js + Express + TypeScript + Prisma + MySQL API
├── shared/              # Shared TypeScript types & formatting utilities
├── storage/             # Local media storage (products, banners, temp)
├── backups/             # MySQL dump archive directory
├── infrastructure/      # Production Nginx reverse proxy & systemd service templates
├── docker-compose.yml   # Local MySQL 8.4 service (bound to 127.0.0.1 only)
└── package.json         # Monorepo convenience scripts
```

---

## Prerequisites

- **Node.js** 20+ (tested on Node 24)
- **npm** 10+
- **Docker** & **Docker Compose** (for local MySQL)

---

## Quick Start (Beginner-Friendly)

### 1. Install Dependencies

From the project root:

```bash
npm install
npm run install:all
```

*(Windows PowerShell note: if script execution policy blocks `npm`, use `npm.cmd`.)*

### 2. Configure Environment Variables

Copy each `.env.example` file to `.env`:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp storefront/.env.example storefront/.env
cp admin/.env.example admin/.env
```

Edit `.env` and `backend/.env` so the MySQL username, password, and database match, and set strong random values for `JWT_SECRET` and `COOKIE_SECRET`.

### 3. Start Local MySQL

```bash
docker compose up -d
```

MySQL is bound strictly to `127.0.0.1:3306` so it is never exposed publicly.

### 4. Generate Prisma Client & Apply Schema

```bash
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:migrate
```

To create your single Super Admin account, set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `backend/.env`, then run:

```bash
npm --prefix backend run prisma:seed
```

### 5. Start All Three Applications Locally

```bash
npm run dev
```

- **Storefront**: http://localhost:5173
- **Admin Dashboard**: http://localhost:5174/admin/
- **Backend API**: http://localhost:4000/api/v1/health

---

## Verification Commands

```bash
npm run typecheck        # Type-check shared, backend, storefront, and admin
npm run build            # Build all packages for production
npm run prisma:validate  # Validate Prisma MySQL schema
```

---

## Storefront (Phase 2)

The customer-facing storefront (`storefront/`) runs on `http://localhost:5173` and includes:

- **Routes**: `/` (Homepage), `/collections` & `/collections/:slug`, `/shop` (Filters, Sorting, Load More), `/product/:slug` (Gallery, Zoom, Variant Selection, Size Guide), `/search`, `/wishlist`, `/cart`, `/checkout` (Pakistan COD & Bank Transfer), `/order-confirmation/:orderNumber`, `/account/*`, `/about`, `/contact`, and `/policies/:type`.
- **WhatsApp Support**: Configure `VITE_WHATSAPP_NUMBER` in `storefront/.env` (e.g., `923001234567`) or update it in the Admin Dashboard under **Settings**.
- **Admin Dashboard**: Runs at `http://localhost:5174/admin/` with live Dashboard, Products, Collections, Orders, Customers, Hero & Content, Discounts, and Settings modules.
- **State Persistence**: Shopping cart (`mv_cart_v1`) and wishlist (`mv_wishlist_v1`) persist in `localStorage` with service interfaces ready for backend API integration.
- **Run Standalone**:
  ```bash
  npm --prefix storefront run dev
  ```

---

## Single-VPS Production Architecture

On an Ubuntu VPS, Nginx (`infrastructure/nginx/fashion-store.conf`) serves all three applications under **one domain**:

- `https://yourdomain.com/` → `storefront/dist`
- `https://yourdomain.com/admin/` → `admin/dist`
- `https://yourdomain.com/api/` → `127.0.0.1:4000` (Express API)
- `https://yourdomain.com/storage/` → `storage/`

See [DATABASE_ARCHITECTURE.md](backend/prisma/DATABASE_ARCHITECTURE.md) for database relationships and design decisions.

---

## ACONFLEX Independent Local AI (100% Self-Hosted — No Paid APIs)

ACONFLEX AI uses **Ollama** with open-source local models and zero external paid API dependencies:

- **Chat / Stylist Model**: `qwen2.5:1.5b` (English, Urdu, Roman Urdu)
- **Vision Recognition Model**: `moondream` (garment category, colour, pattern, style, fit & material estimation)
- **Semantic Embedding Model**: `all-minilm` (vector product matching across ACONFLEX catalog)

### Hardware Notes
- Minimum recommended for CPU-only inference: **8 GB RAM** and **~3.5 GB free disk space**.
- On Windows machines with limited `C:` space, store models on `D:\ollama-models`:
  ```powershell
  $env:OLLAMA_MODELS = "D:\ollama-models"
  ```

### Installation & Startup
1. Install Ollama:
   ```powershell
   winget install --id Ollama.Ollama -e
   ```
2. Pull the local models (or run `infrastructure/ai/start-local-ai.ps1`):
   ```powershell
   ollama pull qwen2.5:1.5b
   ollama pull moondream
   ollama pull all-minilm
   ```
3. Verify AI health:
   - `GET http://localhost:4000/api/v1/ai/health`
   - Admin Control Center: `http://localhost:5174/admin/ai`

### Troubleshooting
- **Ollama unreachable**: Ensure `ollama serve` is running on `http://127.0.0.1:11434`.
- **Model missing**: Run `ollama list` and pull any missing model (`qwen2.5:1.5b`, `moondream`, `all-minilm`).
- **Slow responses on CPU**: Expected on 2-core CPUs (~5–20s per turn); keep `qwen2.5:1.5b` and `moondream` rather than 7B+ models on 8 GB RAM.
