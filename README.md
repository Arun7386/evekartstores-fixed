# EveKart Stores — Complete E-Commerce Platform

## 🚀 Tech Stack
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS, Framer Motion, Three.js
- **Backend**: Node.js API Routes (Next.js), Redis, BullMQ
- **Database**: PostgreSQL + Prisma ORM
- **Payments**: Razorpay (Cards, UPI, NetBanking, EMI, Wallets) + COD
- **Shipping**: Shiprocket (auto AWB, tracking, returns)
- **Notifications**: WhatsApp Business API + Gmail SMTP
- **Media**: Cloudinary (images, videos, 3D models)
- **Analytics**: Google Analytics 4 + Meta Pixel
- **Auth**: Firebase OTP (phone login)
- **Infrastructure**: Vercel + Cloudflare CDN

---

## 📁 Project Structure

```
evekartstores/
├── prisma/
│   └── schema.prisma          ← Complete DB schema (all tables)
├── src/
│   ├── app/
│   │   ├── admin/             ← Admin dashboard pages
│   │   │   ├── dashboard/     ← Live metrics, revenue, alerts
│   │   │   ├── products/      ← Add/edit/delete/archive products
│   │   │   ├── categories/    ← 15 categories + unlimited collections
│   │   │   ├── orders/        ← Order management + Shiprocket push
│   │   │   ├── inventory/     ← Stock alerts, bulk update
│   │   │   ├── gst/           ← GST invoices, GSTR export
│   │   │   ├── vendors/       ← Multi-vendor management
│   │   │   ├── coupons/       ← Coupon engine
│   │   │   └── staff/         ← Staff accounts & roles
│   │   ├── api/
│   │   │   ├── products/      ← GET/POST/PATCH/DELETE products
│   │   │   ├── orders/        ← Order CRUD + ship/cancel/refund
│   │   │   ├── payment/
│   │   │   │   ├── create-order/  ← Razorpay order creation
│   │   │   │   └── verify/        ← Payment verification + Shiprocket + notifications
│   │   │   ├── categories/    ← Category/collection API
│   │   │   ├── reviews/       ← Review submission & moderation
│   │   │   ├── coupons/       ← Coupon validation
│   │   │   └── webhooks/      ← Razorpay + Shiprocket webhooks
│   │   └── store/             ← Customer-facing pages
│   └── lib/
│       ├── db/prisma.ts       ← Prisma client singleton
│       └── integrations/
│           ├── razorpay/      ← Create order, verify, refund, payment links
│           ├── shiprocket/    ← Create order, AWB, tracking, returns
│           ├── whatsapp/      ← All WhatsApp notification templates
│           └── email/         ← All email templates (HTML)
├── .env.example               ← Copy to .env.local and fill values
└── package.json
```

---

## ⚡ Quick Start

### Option A — One Command (recommended)
```bash
git clone https://github.com/yourusername/evekartstores.git
cd evekartstores
npm run setup
```
This installs dependencies, walks you through setting `DATABASE_URL` (with a free Supabase option if you don't have local Postgres), pushes the schema, offers to seed sample products, and starts the dev server — all in one script. See `scripts/dev-setup.sh`.

### Option B — Manual Steps

### 1. Clone & Install
```bash
git clone https://github.com/yourusername/evekartstores.git
cd evekartstores
npm install
```

### 2. Set Up Environment
```bash
cp .env.example .env.local
# Fill in all values in .env.local
```

### 3. Set Up Database
```bash
# Create PostgreSQL database
createdb evekartstores

# Push schema
npm run db:push

# Generate Prisma client
npm run db:generate

# Seed with sample data (optional)
npm run db:seed
```

### 4. Run Development Server
```bash
npm run dev
# Open http://localhost:3000
# Admin: http://localhost:3000/admin/dashboard
```

---

## 🚀 Deploying to Production

```bash
npm run deploy
```
This runs `scripts/deploy.sh`, which logs you into Vercel + Railway (browser-based, one-time), provisions Postgres + Redis on Railway, pushes your schema, syncs every key in `.env.local` into Vercel's environment variables, and deploys to production. It will pause at a couple of points where Railway/Vercel require manual browser confirmation — that's expected, not a bug.

After it finishes:
1. Grab your live URL from the Vercel dashboard
2. Add a custom domain under Vercel → Domains
3. Register the Razorpay webhook at `https://YOUR_DOMAIN/api/webhooks/razorpay`
4. Set your pickup location in the Shiprocket dashboard
5. Visit `/admin/dashboard` and start adding real products

---

## 🔑 Required Accounts to Set Up

| Service | What to Do | Where |
|---------|-----------|-------|
| **PostgreSQL** | Create database (Supabase free tier) | supabase.com |
| **Razorpay** | Create account, get Key ID + Secret | razorpay.com |
| **Shiprocket** | Create account, get email + password | shiprocket.in |
| **Firebase** | Create project, enable Phone Auth | console.firebase.google.com |
| **Cloudinary** | Create account, get cloud name + keys | cloudinary.com |
| **WhatsApp Business API** | Apply through Meta Business | business.facebook.com |
| **Gmail** | Enable 2FA, create App Password | myaccount.google.com |
| **Vercel** | Connect GitHub repo for deployment | vercel.com |

---

## 💳 Razorpay Setup

1. Create account at razorpay.com
2. Go to Settings → API Keys → Generate Key
3. Copy Key ID and Key Secret to `.env.local`
4. In Razorpay dashboard: Settings → Webhooks → Add webhook
   - URL: `https://evekartstores.com/api/webhooks/razorpay`
   - Events: payment.captured, payment.failed, refund.processed

---

## 🚚 Shiprocket Setup

1. Create account at shiprocket.in
2. Add your pickup address (Settings → Pickup Locations)
3. Add `.env.local` with email + password
4. Token is auto-fetched and cached by the integration

---

## 📱 WhatsApp Business API Setup

1. Apply at business.facebook.com for WhatsApp Business API
2. Create message templates (match names in `/src/lib/integrations/whatsapp/index.ts`):
   - `otp_login` — 1 variable: OTP code
   - `order_confirmation` — 5 variables: name, order#, amount, count, delivery date
   - `order_shipped` — 5 variables: name, order#, courier, AWB, tracking URL
   - `order_delivered` — 3 variables: name, order#, review URL
   - `abandoned_cart` — 4 variables: name, product, coupon, cart URL
   - `restock_alert` — 3 variables: name, product, URL
   - `refund_processed` — 4 variables: name, order#, amount, ETA

---

## 🌐 Deployment (Vercel + Railway)

### Frontend (Vercel)
```bash
npm install -g vercel
vercel --prod
# Add all .env.local values in Vercel dashboard → Settings → Environment Variables
```

### Backend/Database (Railway)
1. Deploy PostgreSQL on Railway
2. Copy DATABASE_URL to Vercel env vars
3. Deploy Redis on Railway for queue/cache

### Custom Domain
```bash
# In Vercel → Domains
# Add: evekartstores.com
# Point DNS A record to Vercel IPs
# SSL auto-provisioned
```

---

## 🏗 Build Phases

### Phase 1 (Weeks 1–4): ✅ Foundation
Core store, products, cart, Razorpay, Shiprocket, admin panel

### Phase 2 (Weeks 5–8): Commerce
Coupons, GST invoices, reviews, wishlist, WhatsApp + email automation

### Phase 3 (Weeks 9–12): Growth
SEO, GA4, Meta Pixel, AI recommendations, NLP search, PWA, blog

### Phase 4 (Weeks 13–18): Scale
Multi-vendor, affiliate system, subscriptions, multi-language, loyalty

### Phase 5 (Weeks 19–24): AI
AI pricing, demand forecasting, advanced analytics, React Native app

---

## 🧾 GST Information

- **GSTIN**: Set `STORE_GSTIN` in .env.local
- **Per-product rates**: Set `gstRate` field (0/5/12/18/28)
- **Invoice format**: Auto-generated PDF at order confirmation
- **GSTR Export**: Admin → GST & Finance → Export CSV

---

## 🖼 Placeholder Product Images

The 15 sample products created by `npm run db:seed` ship with simple flat-icon
placeholder images (not real photography) so the storefront and admin UI never
show broken image tiles out of the box.

- Generated by `scripts/generate_placeholder_images.py`
- Source SVGs live in `public/images/products/*.svg`
- Embedded into the seed data as base64 data URIs via `prisma/seed-images.ts`
  (auto-generated — don't hand-edit, regenerate instead)

To regenerate them (e.g. after changing colors or icons):
```bash
python3 scripts/generate_placeholder_images.py
npm run db:seed
```

**Replacing with real product photos:** open any product in the admin
Product Editor (`/admin/products`) and upload real images — this immediately
overrides the placeholder for that product. The placeholders only affect what
ships with a *fresh* seed; they're a starting point, not a permanent fixture.

---



Each of the 15 categories supports unlimited collections. Suggested:

| Category | Collections |
|----------|------------|
| Fashion | Men's Wear, Women's Wear, Kids Fashion, Ethnic Wear, Western, Activewear, Innerwear, Accessories |
| Electronics | Laptops, TVs, Cameras, Audio Systems, Smart Home, Printers |
| Mobile Accessories | Cases & Covers, Chargers, Power Banks, Screen Guards, Earphones |
| Kitchen | Cookware, Appliances, Storage, Cutlery, Bakeware |
| Beauty & Care | Skincare, Haircare, Makeup, Fragrances, Men's Grooming |
| Sports & Fitness | Gym Equipment, Yoga, Outdoor Sports, Cycling, Swimming |
| Pet Store | Dog Supplies, Cat Supplies, Bird Care, Fish & Aquarium, Pet Food |

---

## 🤖 AI Features

### Recommendation Engine
**Not LLM-based by design** — runs on every homepage/product/cart pageview, so it needs to be fast and free of per-request API costs. Implemented as classic, explainable algorithms over Postgres data in `src/lib/ai/recommendations.ts`:

| Strategy | Where it's used | How it works |
|---|---|---|
| Frequently bought together | Product page | Counts real co-purchases from paid orders (market-basket analysis) |
| Customers also viewed | Product page | Content-based scoring: shared category, tags, price band |
| Recommended for you | Homepage | Weights the logged-in user's top purchased categories, surfaces unbought bestsellers from them |
| Trending now | Homepage (logged-out), cold-start fallback | Global bestsellers by sales + views |
| Complete your order | Cart drawer | Cross-sell using "frequently bought together" per cart item |

Every strategy degrades gracefully — a brand-new product with no order history automatically falls back to content-based similarity; a brand-new user falls back to trending products. Nothing throws on sparse data.

API: `GET /api/recommendations?type=<strategy>&productId=...`

### AI Product Description Generator
**LLM-based by design** — this is a one-time admin action (not a hot path), so the latency/cost of a real model call is the right tradeoff for natural-language quality. Lives in `src/lib/ai/description-generator.ts`, calls the Anthropic Messages API directly (no SDK dependency, consistent with the rest of this codebase's lightweight integrations).

**Usage:** In the admin Product Editor (`/admin/products` → Add/Edit Product), fill in the Title and Category, then click **"✨ Generate with AI"** above the Description field. It generates and fills in:
- SEO-optimized title (≤70 chars)
- Short description (for product cards/search results)
- Full HTML description (3–4 paragraphs)
- 5–6 scannable bullet points
- 6–8 suggested search tags (merged with any tags you already typed)

You review and edit everything before saving — nothing is auto-published. The prompt explicitly instructs the model not to fabricate specific factual claims (measurements, certifications) that weren't provided; for products with real specs, fill in the Tags field first so they get passed as "key attributes" the model can ground its copy in.

Requires `ANTHROPIC_API_KEY` in `.env.local`. Without it, the button shows a clear error rather than failing silently.

---

## 🆘 Support

- Email: evekartstores@gmail.com
- WhatsApp: Set up support bot via WhatsApp Business API
- Admin: `/admin/dashboard`

---

*Built with ❤️ for EveKart Stores — India's next-generation e-commerce platform*
