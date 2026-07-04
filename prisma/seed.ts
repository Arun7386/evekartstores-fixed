// prisma/seed.ts
// Run with: npm run db:seed
import { PrismaClient } from '@prisma/client'
import { SEED_PRODUCT_IMAGES } from './seed-images'

const prisma = new PrismaClient()

const CATEGORIES = [
  { icon: '👗', name: 'Fashion', collections: ['Men\'s Wear', 'Women\'s Wear', 'Kids Fashion', 'Ethnic Wear', 'Western Wear', 'Activewear'] },
  { icon: '📱', name: 'Mobile Accessories', collections: ['Cases & Covers', 'Chargers', 'Power Banks', 'Screen Guards', 'Earphones'] },
  { icon: '💻', name: 'Electronics', collections: ['Laptops', 'TVs', 'Cameras', 'Audio Systems', 'Smart Home'] },
  { icon: '⌚', name: 'Smart Gadgets', collections: ['Smartwatches', 'Fitness Bands', 'Smart Speakers', 'IoT Devices'] },
  { icon: '🛋️', name: 'Home & Furniture', collections: ['Living Room', 'Bedroom', 'Storage', 'Home Decor'] },
  { icon: '🍳', name: 'Kitchen', collections: ['Cookware', 'Appliances', 'Storage Containers', 'Cutlery'] },
  { icon: '💄', name: 'Beauty & Personal Care', collections: ['Skincare', 'Haircare', 'Makeup', 'Men\'s Grooming'] },
  { icon: '🧸', name: 'Toys & Baby Care', collections: ['Toys', 'Baby Gear', 'Feeding', 'Baby Safety'] },
  { icon: '🏋️', name: 'Sports & Fitness', collections: ['Gym Equipment', 'Yoga', 'Outdoor Sports', 'Cycling'] },
  { icon: '🐾', name: 'Pet Store', collections: ['Dog Supplies', 'Cat Supplies', 'Pet Food', 'Pet Accessories'] },
  { icon: '🏍️', name: 'Bike Accessories', collections: ['Helmets', 'Riding Gear', 'Bike Parts', 'Bike Care'] },
  { icon: '📚', name: 'Books', collections: ['Fiction', 'Non-Fiction', 'Kids Books', 'Academic'] },
  { icon: '👟', name: 'Footwear', collections: ['Casual Shoes', 'Formal Shoes', 'Sports Shoes', 'Sandals'] },
  { icon: '🎁', name: 'Gifting', collections: ['Gift Hampers', 'Personalised Gifts', 'Greeting Cards'] },
  { icon: '✈️', name: 'Travel', collections: ['Luggage', 'Travel Accessories', 'Backpacks'] },
]

const SAMPLE_PRODUCTS = [
  { title: 'Premium Cotton Kurta Set', price: 899, mrp: 1499, gstRate: 5, stock: 45, badges: ['NEW'], imgKey: 'premium-cotton-kurta-set' },
  { title: 'Wireless Bluetooth Earbuds Pro', price: 1299, mrp: 2499, gstRate: 18, stock: 120, badges: ['HOT', 'BESTSELLER'], imgKey: 'wireless-bluetooth-earbuds-pro' },
  { title: '15.6" Laptop Sleeve Case', price: 499, mrp: 799, gstRate: 12, stock: 80, badges: [], imgKey: 'laptop-sleeve-case' },
  { title: 'Smart Fitness Band with Heart Rate Monitor', price: 1799, mrp: 2999, gstRate: 18, stock: 60, badges: ['SALE'], imgKey: 'smart-fitness-band' },
  { title: '3-Seater Fabric Sofa', price: 18999, mrp: 24999, gstRate: 18, stock: 8, badges: [], imgKey: '3-seater-fabric-sofa' },
  { title: 'Non-Stick Cookware Set (5 Pieces)', price: 1499, mrp: 2299, gstRate: 12, stock: 35, badges: ['NEW'], imgKey: 'nonstick-cookware-set' },
  { title: 'Vitamin C Face Serum', price: 449, mrp: 699, gstRate: 18, stock: 150, badges: ['BESTSELLER'], imgKey: 'vitamin-c-face-serum' },
  { title: 'Wooden Building Blocks Set (Kids)', price: 599, mrp: 999, gstRate: 12, stock: 70, badges: [], imgKey: 'wooden-building-blocks' },
  { title: 'Adjustable Dumbbell Set 20kg', price: 2499, mrp: 3499, gstRate: 18, stock: 25, badges: ['HOT'], imgKey: 'adjustable-dumbbell-set' },
  { title: 'Dog Chew Toy Bundle', price: 349, mrp: 599, gstRate: 18, stock: 90, badges: [], imgKey: 'dog-chew-toy-bundle' },
  { title: 'Full Face Motorcycle Helmet', price: 2199, mrp: 3299, gstRate: 28, stock: 40, badges: ['SALE'], imgKey: 'full-face-motorcycle-helmet' },
  { title: 'Bestselling Fiction Novel Set (3 Books)', price: 699, mrp: 999, gstRate: 0, stock: 100, badges: [], imgKey: 'bestselling-fiction-novel-set' },
  { title: 'Men\'s Running Shoes', price: 1899, mrp: 2999, gstRate: 18, stock: 65, badges: ['BESTSELLER'], imgKey: 'mens-running-shoes' },
  { title: 'Personalised Photo Frame Gift Set', price: 799, mrp: 1199, gstRate: 12, stock: 30, badges: ['NEW'], imgKey: 'personalised-photo-frame-gift' },
  { title: 'Hard Shell Cabin Trolley Bag', price: 2999, mrp: 4499, gstRate: 18, stock: 20, badges: [], imgKey: 'hard-shell-cabin-trolley-bag' },
]

async function main() {
  console.log('🌱 Seeding EveKart Stores database...')

  for (let ci = 0; ci < CATEGORIES.length; ci++) {
    const cat = CATEGORIES[ci]
    const slug = cat.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

    const category = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: {
        name: cat.name, slug, icon: cat.icon, sortOrder: ci, isActive: true,
        seoTitle: `Buy ${cat.name} Online | EveKart Stores`,
        seoDesc: `Shop the best ${cat.name} products online at EveKart Stores. Fast delivery, GST invoices, easy returns.`,
      },
    })
    console.log(`✅ Category: ${cat.name}`)

    for (let coi = 0; coi < cat.collections.length; coi++) {
      const colName = cat.collections[coi]
      const colSlug = `${slug}-${colName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`
      await prisma.collection.upsert({
        where: { slug: colSlug },
        update: {},
        create: { categoryId: category.id, name: colName, slug: colSlug, sortOrder: coi, isActive: true },
      })
    }
    console.log(`   ↳ ${cat.collections.length} collections created`)

    // Add 1-2 sample products per category from the pool
    const product = SAMPLE_PRODUCTS[ci % SAMPLE_PRODUCTS.length]
    const productSlug = `${product.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${ci}`
    const sku = `EK-${slug.slice(0, 3).toUpperCase()}-${String(ci + 1).padStart(3, '0')}`

    await prisma.product.upsert({
      where: { slug: productSlug },
      update: {},
      create: {
        title: product.title,
        slug: productSlug,
        description: `<p>${product.title} — premium quality, fast shipping, and easy returns. Perfect addition to your ${cat.name.toLowerCase()} collection.</p><p>This product comes with a 7-day replacement guarantee and is GST invoiced for your records.</p>`,
        shortDescription: `High quality ${product.title.toLowerCase()} with fast delivery and easy returns.`,
        images: [SEED_PRODUCT_IMAGES[product.imgKey] ?? ''].filter(Boolean),
        price: product.price,
        mrp: product.mrp,
        gstRate: product.gstRate,
        sku,
        stock: product.stock,
        lowStockThreshold: 10,
        categoryId: category.id,
        badges: product.badges,
        tags: [cat.name.toLowerCase(), 'bestseller', 'trending'],
        isActive: true,
        isFeatured: ci < 8, // first 8 categories get a featured product
        seoTitle: `Buy ${product.title} Online | EveKart Stores`,
        seoDescription: `${product.title} at the best price. Free shipping above ₹499. GST invoice included.`,
      },
    })
    console.log(`   ↳ Sample product: ${product.title}`)
  }

  // Sample coupons
  await prisma.coupon.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: {
      code: 'WELCOME10', type: 'PERCENT', value: 10, maxDiscount: 200,
      minCartValue: 499, perUserLimit: 1, description: 'Get 10% off on your first order!',
      isActive: true,
    },
  })
  await prisma.coupon.upsert({
    where: { code: 'FLASH70' },
    update: {},
    create: {
      code: 'FLASH70', type: 'PERCENT', value: 70, maxDiscount: 1000,
      minCartValue: 999, perUserLimit: 1, maxUses: 1000,
      description: 'Flash Sale — up to 70% off!', isActive: true,
    },
  })
  await prisma.coupon.upsert({
    where: { code: 'FREESHIP' },
    update: {},
    create: {
      code: 'FREESHIP', type: 'FREE_SHIPPING', value: 0,
      minCartValue: 299, perUserLimit: 5,
      description: 'Free shipping on your order!', isActive: true,
    },
  })
  console.log('✅ Sample coupons created: WELCOME10, FLASH70, FREESHIP')

  // Sample FAQs
  const faqs = [
    { question: 'What is your return policy?', answer: 'We offer a 7-day easy return policy on most items. Items must be unused and in original packaging.', category: 'returns' },
    { question: 'How long does delivery take?', answer: 'Standard delivery takes 4-5 business days. Express delivery (where available) takes 1-2 business days.', category: 'shipping' },
    { question: 'Do you provide GST invoices?', answer: 'Yes! Every order comes with a GST-compliant tax invoice, automatically emailed and downloadable from your account.', category: 'general' },
    { question: 'What payment methods do you accept?', answer: 'We accept all major credit/debit cards, UPI, net banking, wallets, EMI, and Cash on Delivery (COD).', category: 'payment' },
    { question: 'How can I track my order?', answer: 'You can track your order from "My Orders" in your account, or via the tracking link sent to your WhatsApp and email.', category: 'shipping' },
  ]
  for (const faq of faqs) {
    await prisma.fAQ.create({ data: faq })
  }
  console.log(`✅ ${faqs.length} FAQs created`)

  console.log('🎉 Seeding complete!')
  console.log(`   ${CATEGORIES.length} categories, ${CATEGORIES.reduce((s, c) => s + c.collections.length, 0)} collections, ${CATEGORIES.length} sample products`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
