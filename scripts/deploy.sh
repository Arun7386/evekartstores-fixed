#!/usr/bin/env bash
# scripts/deploy.sh
# EveKart Stores — One-shot deployment to Vercel (frontend) + Railway (DB + Redis)
#
# USAGE:
#   chmod +x scripts/deploy.sh
#   ./scripts/deploy.sh
#
# WHAT THIS DOES:
#   1. Checks required CLIs are installed (installs if missing)
#   2. Logs you into Vercel + Railway (browser-based, one-time)
#   3. Provisions a Postgres + Redis instance on Railway (if not already linked)
#   4. Pushes the Prisma schema to that database
#   5. Pulls env vars needed and pushes them into Vercel
#   6. Deploys to Vercel production
#
# PREREQUISITES:
#   - You've already filled in .env.local with your Razorpay/Shiprocket/Firebase/
#     Cloudinary/WhatsApp/Gmail keys (see .env.example)
#   - Node.js 18+ installed
#   - A GitHub repo is NOT required — Vercel CLI can deploy directly from this folder

set -euo pipefail

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; BLUE='\033[0;34m'; NC='\033[0m'
step() { echo -e "\n${BLUE}▶ $1${NC}"; }
ok()   { echo -e "${GREEN}✓ $1${NC}"; }
warn() { echo -e "${YELLOW}⚠ $1${NC}"; }
fail() { echo -e "${RED}✗ $1${NC}"; exit 1; }

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "═══════════════════════════════════════════════════"
echo "   EveKart Stores — Deployment"
echo "═══════════════════════════════════════════════════"

# ── Step 1: Check .env.local exists ──────────────────────────────
step "Checking environment configuration"
if [ ! -f ".env.local" ]; then
  warn ".env.local not found."
  if [ -f ".env.example" ]; then
    cp .env.example .env.local
    fail "Created .env.local from template. Fill in your real API keys (Razorpay, Shiprocket, Firebase, Cloudinary, WhatsApp, Gmail) before re-running this script."
  else
    fail "No .env.example found either. Cannot continue."
  fi
fi
ok ".env.local found"

# Warn about obviously-unfilled placeholder values
if grep -q "rzp_live_xxxxxxxxxxxxxxxx" .env.local 2>/dev/null; then
  warn "Razorpay keys still look like placeholders — payments won't work until you set real keys."
fi
if grep -q "your-shiprocket-password" .env.local 2>/dev/null; then
  warn "Shiprocket credentials still look like placeholders — shipping won't work until you set real keys."
fi

# ── Step 2: Check / install CLIs ─────────────────────────────────
step "Checking required CLIs"

if ! command -v node &> /dev/null; then
  fail "Node.js not found. Install Node 18+ first: https://nodejs.org"
fi
ok "Node.js $(node -v)"

if ! command -v vercel &> /dev/null; then
  warn "Vercel CLI not found, installing..."
  npm install -g vercel
fi
ok "Vercel CLI ready"

if ! command -v railway &> /dev/null; then
  warn "Railway CLI not found, installing..."
  npm install -g @railway/cli
fi
ok "Railway CLI ready"

# ── Step 3: Install dependencies ─────────────────────────────────
step "Installing project dependencies"
npm install
ok "Dependencies installed"

# ── Step 4: Railway login + project link ─────────────────────────
step "Connecting to Railway (database + redis host)"
if ! railway whoami &> /dev/null; then
  echo "Opening browser for Railway login..."
  railway login
fi
ok "Logged into Railway"

if [ ! -f ".railway/config.json" ] && [ ! -f "railway.json" ]; then
  echo "Linking this project to a Railway project..."
  echo "Choose 'Create new project' if this is your first deploy."
  railway link || railway init
fi
ok "Railway project linked"

# ── Step 5: Provision Postgres + Redis (idempotent) ──────────────
step "Ensuring Postgres + Redis services exist on Railway"
echo "If prompted, select 'Add a service' → 'Database' → 'PostgreSQL', then repeat for 'Redis'."
echo "(Skip this if you already added them in the Railway dashboard.)"
read -p "Press Enter once Postgres + Redis services are visible in your Railway project (or already exist)... "

# Pull the DATABASE_URL and REDIS_URL Railway generated
step "Pulling DATABASE_URL and REDIS_URL from Railway"
RAILWAY_DB_URL=$(railway variables get DATABASE_URL 2>/dev/null || echo "")
RAILWAY_REDIS_URL=$(railway variables get REDIS_URL 2>/dev/null || echo "")

if [ -z "$RAILWAY_DB_URL" ]; then
  warn "Could not auto-fetch DATABASE_URL from Railway. You'll need to copy it manually from the Railway dashboard into .env.local"
else
  # Update .env.local with the real Railway DB URL
  if grep -q "^DATABASE_URL=" .env.local; then
    sed -i.bak "s|^DATABASE_URL=.*|DATABASE_URL=${RAILWAY_DB_URL}|" .env.local && rm -f .env.local.bak
  else
    echo "DATABASE_URL=${RAILWAY_DB_URL}" >> .env.local
  fi
  ok "DATABASE_URL synced from Railway"
fi

if [ -n "$RAILWAY_REDIS_URL" ]; then
  if grep -q "^REDIS_URL=" .env.local; then
    sed -i.bak "s|^REDIS_URL=.*|REDIS_URL=${RAILWAY_REDIS_URL}|" .env.local && rm -f .env.local.bak
  else
    echo "REDIS_URL=${RAILWAY_REDIS_URL}" >> .env.local
  fi
  ok "REDIS_URL synced from Railway"
fi

# ── Step 6: Push Prisma schema to the database ───────────────────
step "Pushing database schema (Prisma)"
npx prisma generate
npx prisma db push
ok "Schema pushed to Railway Postgres"

read -p "Seed the database with sample products across all 15 categories? (y/N) " SEED_ANSWER
if [[ "$SEED_ANSWER" =~ ^[Yy]$ ]]; then
  npm run db:seed
  ok "Database seeded"
fi

# ── Step 7: Vercel login + link ──────────────────────────────────
step "Connecting to Vercel (frontend hosting)"
if ! vercel whoami &> /dev/null; then
  echo "Opening browser for Vercel login..."
  vercel login
fi
ok "Logged into Vercel"

# ── Step 8: Push env vars into Vercel ────────────────────────────
step "Syncing environment variables to Vercel"
echo "This reads every KEY=VALUE line from .env.local and pushes it to Vercel (production)."

while IFS='=' read -r key value; do
  # Skip comments and empty lines
  [[ "$key" =~ ^#.*$ ]] && continue
  [[ -z "$key" ]] && continue
  # Strip surrounding quotes from value if present
  value="${value%\"}"; value="${value#\"}"
  if [ -n "$value" ]; then
    echo "$value" | vercel env add "$key" production --force --yes &> /dev/null || true
  fi
done < .env.local
ok "Environment variables synced to Vercel"

# ── Step 9: Deploy ────────────────────────────────────────────────
step "Deploying to Vercel production"
vercel --prod --yes

echo ""
echo "═══════════════════════════════════════════════════"
ok "Deployment complete!"
echo "═══════════════════════════════════════════════════"
echo ""
echo "Next steps:"
echo "  1. Visit your Vercel dashboard to grab the live URL"
echo "  2. Add a custom domain (evekartstores.com) under Vercel → Domains"
echo "  3. Set up Razorpay webhook:  https://YOUR_DOMAIN/api/webhooks/razorpay"
echo "  4. Set up Shiprocket pickup location in their dashboard"
echo "  5. Visit /admin/dashboard to start adding real products"
echo ""
