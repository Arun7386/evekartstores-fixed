#!/usr/bin/env python3
"""
scripts/generate_placeholder_images.py

Generates one branded placeholder SVG per seeded product (15 total — one per
category) so the storefront and admin UI never show broken/empty image tiles
out of the box. These are deliberately simple flat-icon placeholders, not
real product photography — swap them out via the admin Product Editor once
you have real photos.

Output: public/images/products/<slug>.svg  (also written as base64 data URIs
into prisma/seed-images.ts, which prisma/seed.ts imports)

Usage:
    python3 scripts/generate_placeholder_images.py
"""
import base64
import os
import re

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'public', 'images', 'products')
SEED_IMAGES_TS = os.path.join(os.path.dirname(__file__), '..', 'prisma', 'seed-images.ts')

# One entry per seeded product — order MUST match SAMPLE_PRODUCTS in prisma/seed.ts
PRODUCTS = [
    {"slug": "premium-cotton-kurta-set",      "label": "Cotton Kurta Set",        "icon": "shirt",   "bg": "#F3EFE6", "fg": "#A98A52"},
    {"slug": "wireless-bluetooth-earbuds-pro","label": "Wireless Earbuds",        "icon": "earbuds", "bg": "#EAF6F3", "fg": "#00A88A"},
    {"slug": "laptop-sleeve-case",            "label": "Laptop Sleeve",           "icon": "laptop",  "bg": "#EEF1FB", "fg": "#5A4FCF"},
    {"slug": "smart-fitness-band",            "label": "Fitness Band",            "icon": "watch",   "bg": "#FFF6E5", "fg": "#D69A1F"},
    {"slug": "3-seater-fabric-sofa",          "label": "Fabric Sofa",             "icon": "sofa",    "bg": "#F1ECE4", "fg": "#8C6A4E"},
    {"slug": "nonstick-cookware-set",         "label": "Cookware Set",            "icon": "pot",     "bg": "#FBEFE9", "fg": "#C2603A"},
    {"slug": "vitamin-c-face-serum",          "label": "Face Serum",              "icon": "bottle",  "bg": "#FCEFF3", "fg": "#D45C84"},
    {"slug": "wooden-building-blocks",        "label": "Building Blocks",         "icon": "blocks",  "bg": "#FFF2E0", "fg": "#E08A2B"},
    {"slug": "adjustable-dumbbell-set",       "label": "Dumbbell Set",            "icon": "dumbbell","bg": "#EAF2FB", "fg": "#2E6FAE"},
    {"slug": "dog-chew-toy-bundle",           "label": "Dog Chew Toys",           "icon": "bone",    "bg": "#F2EEE6", "fg": "#A6783A"},
    {"slug": "full-face-motorcycle-helmet",   "label": "Motorcycle Helmet",       "icon": "helmet",  "bg": "#EDEEF3", "fg": "#3C4A6B"},
    {"slug": "bestselling-fiction-novel-set", "label": "Fiction Novel Set",       "icon": "books",   "bg": "#F4EFE3", "fg": "#8A5A2B"},
    {"slug": "mens-running-shoes",            "label": "Running Shoes",           "icon": "shoe",    "bg": "#EAF6EE", "fg": "#1F9D55"},
    {"slug": "personalised-photo-frame-gift", "label": "Photo Frame Gift",        "icon": "gift",    "bg": "#FBEFF6", "fg": "#C24E8E"},
    {"slug": "hard-shell-cabin-trolley-bag",  "label": "Cabin Trolley Bag",       "icon": "luggage", "bg": "#EAEFF6", "fg": "#2F5C8A"},
]

def icon_path(name: str, fg: str) -> str:
    """Return inner SVG markup for a simple flat icon, centered in a 200x200 box."""
    common = f'stroke="{fg}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"'
    icons = {
        "shirt": f'<path d="M70 60 L100 40 L130 60 L160 50 L175 85 L150 100 L150 170 L60 170 L60 100 L35 85 L50 50 Z" {common}/>',
        "earbuds": f'<circle cx="75" cy="90" r="22" {common}/><circle cx="135" cy="90" r="22" {common}/><path d="M75 112 L75 140 M135 112 L135 140" {common}/>',
        "laptop": f'<rect x="45" y="55" width="120" height="80" rx="6" {common}/><path d="M30 145 L180 145 L170 160 L40 160 Z" {common}/>',
        "watch": f'<rect x="65" y="55" width="80" height="100" rx="18" {common}/><circle cx="105" cy="105" r="22" {common}/><path d="M85 55 L85 35 M125 55 L125 35 M85 155 L85 175 M125 155 L125 175" {common}/>',
        "sofa": f'<rect x="35" y="90" width="140" height="60" rx="10" {common}/><rect x="35" y="60" width="30" height="50" rx="8" {common}/><rect x="145" y="60" width="30" height="50" rx="8" {common}/><path d="M45 150 L45 170 M165 150 L165 170" {common}/>',
        "pot": f'<path d="M55 80 L165 80 L155 150 Q150 165 130 165 L90 165 Q70 165 65 150 Z" {common}/><path d="M30 90 L55 90 M165 90 L190 90" {common}/><path d="M85 80 Q85 55 110 55 Q135 55 135 80" {common}/>',
        "bottle": f'<rect x="80" y="40" width="40" height="25" rx="4" {common}/><path d="M75 65 L125 65 L130 165 Q130 175 118 175 L82 175 Q70 175 70 165 Z" {common}/>',
        "blocks": f'<rect x="40" y="100" width="45" height="45" rx="4" {common}/><rect x="95" y="100" width="45" height="45" rx="4" {common}/><rect x="68" y="50" width="45" height="45" rx="4" {common}/>',
        "dumbbell": f'<rect x="85" y="90" width="30" height="20" rx="3" {common}/><rect x="40" y="75" width="20" height="50" rx="4" {common}/><rect x="140" y="75" width="20" height="50" rx="4" {common}/><path d="M60 100 L85 100 M115 100 L140 100" {common}/>',
        "bone": f'<path d="M55 100 Q40 100 40 85 Q40 70 55 70 Q65 70 65 85 L135 85 Q135 70 145 70 Q160 70 160 85 Q160 100 145 100 Q160 100 160 115 Q160 130 145 130 Q135 130 135 115 L65 115 Q65 130 55 130 Q40 130 40 115 Q40 100 55 100 Z" {common}/>',
        "helmet": f'<path d="M40 130 Q40 55 100 55 Q160 55 160 130 L160 140 L40 140 Z" {common}/><path d="M70 140 L70 160 Q70 170 80 170 L120 170 Q130 170 130 160 L130 140" {common}/><path d="M95 95 L135 95 L135 115 L95 115 Z" {common}/>',
        "books": f'<rect x="50" y="55" width="28" height="105" rx="3" {common}/><rect x="86" y="50" width="28" height="110" rx="3" {common}/><rect x="122" y="60" width="28" height="100" rx="3" {common}/>',
        "shoe": f'<path d="M35 140 L35 110 Q35 95 50 92 L90 80 L120 95 L160 100 Q170 102 170 115 L170 140 Z" {common}/><path d="M35 140 L170 140 L170 150 L35 150 Z" {common}/>',
        "gift": f'<rect x="50" y="90" width="100" height="80" rx="4" {common}/><path d="M50 115 L150 115" {common}/><path d="M100 90 L100 170" {common}/><path d="M75 90 Q60 60 80 55 Q100 50 100 90" {common}/><path d="M125 90 Q140 60 120 55 Q100 50 100 90" {common}/>',
        "luggage": f'<rect x="50" y="65" width="100" height="105" rx="10" {common}/><rect x="80" y="45" width="40" height="25" rx="6" {common}/><path d="M50 105 L150 105 M85 65 L85 170 M115 65 L115 170" {common}/>',
    }
    return icons.get(name, f'<circle cx="100" cy="100" r="50" {common}/>')


def make_svg(label: str, icon: str, bg: str, fg: str) -> str:
    icon_markup = icon_path(icon, fg)
    return f'''<svg width="800" height="800" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg">
<rect width="800" height="800" fill="{bg}"/>
<circle cx="400" cy="380" r="220" fill="{fg}" opacity="0.08"/>
<g transform="translate(300,280) scale(2)">
{icon_markup}
</g>
<text x="400" y="650" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="600" fill="{fg}">{label}</text>
<text x="400" y="690" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" fill="{fg}" opacity="0.6">EveKart Stores</text>
</svg>'''


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    ts_entries = []

    for p in PRODUCTS:
        svg = make_svg(p["label"], p["icon"], p["bg"], p["fg"])
        file_path = os.path.join(OUT_DIR, f'{p["slug"]}.svg')
        with open(file_path, 'w') as f:
            f.write(svg)

        b64 = base64.b64encode(svg.encode('utf-8')).decode('ascii')
        data_uri = f'data:image/svg+xml;base64,{b64}'
        ts_entries.append(f'  "{p["slug"]}": "{data_uri}",')

        print(f'✓ {p["slug"]}.svg')

    ts_content = (
        "// prisma/seed-images.ts\n"
        "// AUTO-GENERATED by scripts/generate_placeholder_images.py — do not hand-edit.\n"
        "// Maps each seeded product's slug-prefix to a placeholder image data URI.\n"
        "// Swap these for real product photos via the admin Product Editor any time —\n"
        "// this file only affects what ships with a fresh `npm run db:seed`.\n\n"
        "export const SEED_PRODUCT_IMAGES: Record<string, string> = {\n"
        + "\n".join(ts_entries) +
        "\n}\n"
    )
    with open(SEED_IMAGES_TS, 'w') as f:
        f.write(ts_content)

    print(f'\n✅ Generated {len(PRODUCTS)} placeholder images')
    print(f'   SVG files: {OUT_DIR}')
    print(f'   TS import: {SEED_IMAGES_TS}')


if __name__ == '__main__':
    main()
