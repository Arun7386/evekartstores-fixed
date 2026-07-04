#!/usr/bin/env bash
# scripts/dev-setup.sh
# EveKart Stores — Local development quickstart
# Gets you running on localhost:3000 with a seeded database in under 5 minutes.
#
# USAGE:
#   chmod +x scripts/dev-setup.sh
#   ./scripts/dev-setup.sh

set -euo pipefail

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; RED='\033[0;31m'; NC='\033[0m'
step() { echo -e "\n${BLUE}▶ $1${NC}"; }
ok()   { echo -e "${GREEN}✓ $1${NC}"; }
warn() { echo -e "${YELLOW}⚠ $1${NC}"; }
fail() { echo -e "${RED}✗ $1${NC}"; exit 1; }

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "═══════════════════════════════════════════════════"
echo "   EveKart Stores — Local Dev Setup"
echo "═══════════════════════════════════════════════════"

# ── Step 1: Node check ────────────────────────────────────────────
step "Checking Node.js version"
if ! command -v node &> /dev/null; then
  fail "Node.js not found. Install Node 18+ from https://nodejs.org first."
fi
NODE_MAJOR=$(node -v | sed 's/v//' | cut -d. -f1)
if [ "$NODE_MAJOR" -lt 18 ]; then
  fail "Node 18+ required, found $(node -v). Please upgrade."
fi
ok "Node.js $(node -v)"

# ── Step 2: Install deps ──────────────────────────────────────────
step "Installing dependencies"
npm install
ok "Dependencies installed"

# ── Step 3: Env file ───────────────────────────────────────────────
step "Setting up environment file"
if [ ! -f ".env.local" ]; then
  cp .env.example .env.local
  ok "Created .env.local from template"
  warn "You still need to fill in real API keys for Razorpay, Shiprocket, etc."
  warn "For now, a local Postgres database is enough to browse the storefront and admin UI."
else
  ok ".env.local already exists"
fi

# ── Step 4: Local Postgres check ──────────────────────────────────
step "Checking for a local PostgreSQL database"
if grep -q "^DATABASE_URL=postgresql://USER:PASSWORD@HOST" .env.local 2>/dev/null; then
  warn "DATABASE_URL in .env.local is still a placeholder."
  echo ""
  echo "  Easiest option — free hosted Postgres (no local install needed):"
  echo "    1. Go to https://supabase.com → New Project"
  echo "    2. Copy the 'Connection string' (URI, not pooler) from Project Settings → Database"
  echo "    3. Paste it as DATABASE_URL in .env.local"
  echo ""
  echo "  Or for a local database via Docker:"
  echo "    docker run --name evekart-pg -e POSTGRES_PASSWORD=devpass -e POSTGRES_DB=evekartstores -p 5432:5432 -d postgres:16"
  echo "    Then set: DATABASE_URL=postgresql://postgres:devpass@localhost:5432/evekartstores"
  echo ""
  read -p "Press Enter once DATABASE_URL is set in .env.local... "
fi
ok "Database URL configured"

# ── Step 5: Push schema ───────────────────────────────────────────
step "Setting up database schema"
npx prisma generate
npx prisma db push
ok "Schema pushed"

# ── Step 6: Seed ──────────────────────────────────────────────────
read -p "Seed sample products across all 15 categories? (Y/n) " SEED_ANSWER
if [[ ! "$SEED_ANSWER" =~ ^[Nn]$ ]]; then
  step "Seeding database"
  npm run db:seed
  ok "Seeded with sample categories, products, and coupons"
fi

# ── Step 7: Start dev server ──────────────────────────────────────
echo ""
echo "═══════════════════════════════════════════════════"
ok "Setup complete!"
echo "═══════════════════════════════════════════════════"
echo ""
echo "  Storefront:  http://localhost:3000"
echo "  Admin panel: http://localhost:3000/admin/dashboard"
echo "  DB browser:  npx prisma studio"
echo ""
echo "Starting dev server now..."
echo ""
npm run dev
