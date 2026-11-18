# MD Store (md-store)

> A modern, production-grade e-commerce platform built for Nigeria. Launching with **MD Perfumes**, engineered to scale to **Watches** and **Corporate Wear** with zero code rewrites.

---

## 🌟 Architecture & Highlights

- **Universal Product & Variant System**: Categories are dynamic database rows. Watches, perfumes, and apparel share one universal `Product` and `Variant` architecture with flexible JSON attributes.
- **Nigeria-First Checkout**:
  - **Paystack Payment Gateway**: Card, Bank Transfer, USSD, Apple Pay with server-side HMAC webhook and verification endpoints.
  - **Order via WhatsApp**: Automatically creates an order with status `Pending (WhatsApp)`, then opens WhatsApp with pre-filled line items and delivery address.
  - **Dynamic State Shipping**: Automatically calculates fees across all 36 Nigerian states + FCT.
- **Security & Integrity**:
  - **Strict Server Calculation**: Recalculates all product prices, variant prices, and shipping fees on the server at checkout. Client totals are never trusted.
  - **Rate Limiting**: Built-in sliding-window rate limiters protect `/api/auth/login` and `/api/checkout`.
  - **Environment-Locked Admin**: Admin credentials come strictly from `.env` and fail loudly if unconfigured in production.
  - **Cloudinary Image Optimization**: Cloudinary integration with automatic image format and quality compression.
  - **Resend Order Receipts**: Sends styled HTML receipts upon payment confirmation.

---

## 🚀 Quick Start (Local Setup)

### 1. Prerequisites
- Node.js 18+ or 20+ LTS
- PostgreSQL database (e.g. [Neon Serverless Postgres](https://neon.tech))

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your credentials:
```env
DATABASE_URL="postgresql://user:pass@ep-xyz.us-east-2.aws.neon.tech/neondb?sslmode=require"
ADMIN_EMAIL="mayorsdeck83@gmail.com"
ADMIN_PASSWORD="YourSecurePasswordHere!"
ADMIN_JWT_SECRET="generate-a-strong-32-character-secret-key"
PAYSTACK_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY="pk_test_..."
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
RESEND_API_KEY="re_..."
```

### 4. Push Database Schema & Seed Data
```bash
# Push schema to your Neon / Postgres database
npx prisma db push

# Seed initial admin user, 3 categories, 12 perfumes, and 37 state shipping fees
npx ts-node prisma/seed.ts
```

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🛠️ Administrative Dashboard (`/admin`)

Visit `/admin` and log in with the credentials defined in your `.env` file (`ADMIN_EMAIL` and `ADMIN_PASSWORD`).

### Admin Capabilities:
1. **Overview**: Total revenue, paid orders count, pending WhatsApp orders, and low-stock inventory warnings.
2. **Category Manager**: Toggle departments between `Active`, `Coming Soon`, and `Hidden`.
3. **Products**: Add new products, configure multiple images via Cloudinary, and set generic variants (e.g. 50ml, 100ml, XL, Leather).
4. **Orders Pipeline**: View buyer details and advance order statuses (`Pending`, `Paid`, `Processing`, `Shipped`, `Delivered`, `Cancelled`).
5. **State Delivery Rates**: Adjust delivery fees and transit estimates for any Nigerian state.
6. **Storefront Settings**: Update hero headline, subtext, CTA link, and announcement ticker directly from the UI.

---

## ⌚ Scaling to New Categories (e.g. "Watches" or "Corporate Wear")

The platform is designed to introduce new product types without altering the codebase:

1. Log in to the Admin Dashboard at `/admin/categories`.
2. Locate the pre-seeded **Watches** or **Corporate Wear** category and click **Active**.
3. Go to `/admin/products` and click **Add New Product**:
   - Set Category to **Watches**.
   - Under variants, input attributes like `Strap: Leather`, `Strap: Steel`, or case sizes.
   - Upload high-resolution imagery via Cloudinary.
4. The new department and its products will instantly display on the storefront and shop filters!

---

## 💳 Setting Up Paystack

1. Register or log in at [paystack.com](https://paystack.com).
2. Go to **Settings > API Keys & Webhooks**.
3. Copy your `Public Key` and `Secret Key` into `.env`.
4. In the Paystack Dashboard, set your Webhook URL to:
   `https://yourdomain.com/api/paystack/webhook`
5. All payments are verified server-side with HMAC SHA-512 signatures and transaction verification calls before stock is deducted.

---

## 🌐 Deploying to Vercel

1. Push your repository to GitHub.
2. Import the project into [Vercel](https://vercel.com).
3. Set the Environment Variables in Vercel project settings:
   - `DATABASE_URL` (Your Neon connection string)
   - `ADMIN_EMAIL` & `ADMIN_PASSWORD`
   - `ADMIN_JWT_SECRET`
   - `PAYSTACK_SECRET_KEY` & `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `RESEND_API_KEY` & `RESEND_FROM_EMAIL`
   - `NEXT_PUBLIC_APP_URL` (Your Vercel deployment URL)
4. Click **Deploy**. Vercel will run `prisma generate && next build` automatically.

---

## 🎨 Changing Brand Settings or Accent Color

- **Brand Details**: Edit `src/config/brand.ts` to change the store name, phone numbers, WhatsApp digits, or social links.
- **Accent Color**: Modify `--brand-accent` in `src/app/globals.css`. By default, it uses Option A (*Warm Amber / Ochre* `#B45309`).
