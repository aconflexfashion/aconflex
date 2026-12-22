import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. Seed Single Super Admin (idempotent upsert; never deletes existing data)
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const fullName = process.env.SEED_ADMIN_NAME || 'ACONFLEX Owner';

  if (!email || !password || password === 'change_me_before_first_seed' || password.length < 8) {
    throw new Error(
      'Set SEED_ADMIN_EMAIL and a strong SEED_ADMIN_PASSWORD (min 8 chars) in backend/.env before seeding.'
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.adminUser.upsert({
    where: { email },
    update: { fullName, passwordHash, isActive: true },
    create: {
      email,
      fullName,
      passwordHash,
      isActive: true,
    },
  });
  console.log(`Super Admin ready: ${admin.email} (${admin.id})`);

  // 2. Default Store Settings
  await prisma.storeSetting.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      storeName: 'ACONFLEX',
      contactEmail: 'concierge@aconflex.com',
      deliveryChargeCents: 50000,
      freeShippingOverCents: 2500000,
      codEnabled: true,
      bankTransferEnabled: true,
    },
  });

  // 3. Separate Men & Women Categories
  const categorySeeds = [
    {
      name: 'Men Shirts',
      slug: 'men-shirts',
      gender: 'MEN' as const,
      description: 'Poplin, brushed twill, and relaxed overshirts.',
      imageUrl: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80',
      sortOrder: 1,
    },
    {
      name: 'Men Trousers',
      slug: 'men-trousers',
      gender: 'MEN' as const,
      description: 'Pleated flannel and tailored wool trousers.',
      imageUrl: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80',
      sortOrder: 2,
    },
    {
      name: 'Men Jackets',
      slug: 'men-jackets',
      gender: 'MEN' as const,
      description: 'Cashmere overcoats and structured blazers.',
      imageUrl: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80',
      sortOrder: 3,
    },
    {
      name: 'Men Knitwear',
      slug: 'men-knitwear',
      gender: 'MEN' as const,
      description: 'Fine merino and silk knitwear.',
      imageUrl: 'https://images.unsplash.com/photo-1614975059251-992f11792b9f?auto=format&fit=crop&w=900&q=80',
      sortOrder: 4,
    },
    {
      name: 'Women Dresses',
      slug: 'women-dresses',
      gender: 'WOMEN' as const,
      description: 'Architectural silk and wool-crepe silhouettes.',
      imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
      sortOrder: 5,
    },
    {
      name: 'Women Tailoring',
      slug: 'women-tailoring',
      gender: 'WOMEN' as const,
      description: 'Double-breasted blazers and tailored suiting.',
      imageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=80',
      sortOrder: 6,
    },
    {
      name: 'Women Coats',
      slug: 'women-coats',
      gender: 'WOMEN' as const,
      description: 'Belted trench coats and double-faced wool outerwear.',
      imageUrl: 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=900&q=80',
      sortOrder: 7,
    },
    {
      name: 'Women Knitwear',
      slug: 'women-knitwear',
      gender: 'WOMEN' as const,
      description: 'Fine cashmere cardigans and ribbed turtlenecks.',
      imageUrl: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
      sortOrder: 8,
    },
  ];

  const categoriesBySlug = new Map<string, string>();
  for (const cat of categorySeeds) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categoriesBySlug.set(cat.slug, record.id);
  }

  // 4. Separate Men & Women Collections
  const collectionSeeds = [
    {
      name: 'Men Winter Tailoring',
      slug: 'men-winter',
      gender: 'MEN' as const,
      season: 'Autumn / Winter',
      description: 'Double-faced cashmere and structured menswear outerwear.',
      heroImageUrl: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1200&q=80',
      isFeatured: true,
      sortOrder: 1,
    },
    {
      name: 'Men Formal Edit',
      slug: 'men-formal',
      gender: 'MEN' as const,
      season: 'Evening & Atelier',
      description: 'Full-canvas blazers and crisp dress shirting.',
      heroImageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80',
      isFeatured: true,
      sortOrder: 2,
    },
    {
      name: 'Women Atelier Edit',
      slug: 'women-atelier',
      gender: 'WOMEN' as const,
      season: 'Autumn / Winter',
      description: 'Sculpted coats, fluid silk dresses, and sharp suiting.',
      heroImageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=80',
      isFeatured: true,
      sortOrder: 3,
    },
    {
      name: 'Women Minimalist Capsule',
      slug: 'women-minimalist',
      gender: 'WOMEN' as const,
      season: 'Current Season',
      description: 'Refined everyday silhouettes in wool, silk, and cashmere.',
      heroImageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80',
      isFeatured: true,
      sortOrder: 4,
    },
  ];

  const collectionsBySlug = new Map<string, string>();
  for (const col of collectionSeeds) {
    const record = await prisma.collection.upsert({
      where: { slug: col.slug },
      update: {},
      create: col,
    });
    collectionsBySlug.set(col.slug, record.id);
  }

  // 5. Sample Men, Women & Unisex Products
  const productSeeds = [
    {
      skuPrefix: 'MV-M-OUT-001',
      name: 'Double-Breasted Cashmere Overcoat',
      slug: 'double-breasted-cashmere-overcoat',
      gender: 'MEN' as const,
      subtitle: 'Storm System · Unlined',
      description: 'Cut with a generous peak lapel in water-repellent pure cashmere.',
      priceCents: 6850000,
      categorySlug: 'men-jackets',
      collectionSlugs: ['men-winter', 'men-formal'],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      imageUrl: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=80',
      variants: [
        { sku: 'MV-M-OUT-001-48', size: '48', colorName: 'Obsidian', colorHex: '#191919', qty: 4 },
        { sku: 'MV-M-OUT-001-50', size: '50', colorName: 'Obsidian', colorHex: '#191919', qty: 6 },
      ],
    },
    {
      skuPrefix: 'MV-M-JKT-002',
      name: 'Structured Virgin Wool Blazer',
      slug: 'structured-virgin-wool-blazer',
      gender: 'MEN' as const,
      subtitle: 'Full Canvas · Midnight Charcoal',
      description: 'Constructed over a floating canvas with horn buttons.',
      priceCents: 4850000,
      categorySlug: 'men-jackets',
      collectionSlugs: ['men-formal'],
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      imageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80',
      variants: [
        { sku: 'MV-M-JKT-002-48', size: '48', colorName: 'Charcoal', colorHex: '#191919', qty: 5 },
        { sku: 'MV-M-JKT-002-50', size: '50', colorName: 'Charcoal', colorHex: '#191919', qty: 8 },
      ],
    },
    {
      skuPrefix: 'MV-W-COT-001',
      name: 'Belted Double-Faced Wool Coat',
      slug: 'belted-double-faced-wool-coat',
      gender: 'WOMEN' as const,
      subtitle: 'Hand-Finished · Warm Beige & Charcoal',
      description: 'Draped shawl-collar coat crafted from brushed double-faced virgin wool.',
      priceCents: 6450000,
      categorySlug: 'women-coats',
      collectionSlugs: ['women-atelier'],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      imageUrl: 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=900&q=80',
      variants: [
        { sku: 'ACX-W-COT-001-S', size: 'S', colorName: 'Warm Beige', colorHex: '#D6C6AD', qty: 5 },
        { sku: 'ACX-W-COT-001-M', size: 'M', colorName: 'Charcoal', colorHex: '#292929', qty: 6 },
      ],
    },
    {
      skuPrefix: 'MV-W-DRS-002',
      name: 'Sculpted Silk Crepe Midi Dress',
      slug: 'sculpted-silk-crepe-midi-dress',
      gender: 'WOMEN' as const,
      subtitle: 'Fluid Drape · Pure Ivory',
      description: 'Bias-cut silk crepe midi dress with architectural shoulder pleats.',
      priceCents: 3850000,
      compareAtPriceCents: 4400000,
      categorySlug: 'women-dresses',
      collectionSlugs: ['women-atelier', 'women-minimalist'],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
      imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
      variants: [
        { sku: 'MV-W-DRS-002-S', size: 'S', colorName: 'Ivory', colorHex: '#F8F7F5', qty: 7 },
        { sku: 'MV-W-DRS-002-M', size: 'M', colorName: 'Obsidian', colorHex: '#191919', qty: 4 },
      ],
    },
    {
      skuPrefix: 'MV-U-KNT-001',
      name: 'Unisex Cashmere Scarf Coatigan',
      slug: 'unisex-cashmere-scarf-coatigan',
      gender: 'UNISEX' as const,
      subtitle: 'Relaxed Fit · Oatmeal & Charcoal',
      description: 'Designed with an integrated scarf collar for both Men and Women wardrobes.',
      priceCents: 3250000,
      categorySlug: 'men-knitwear',
      collectionSlugs: ['men-winter', 'women-minimalist'],
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      imageUrl: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
      variants: [
        { sku: 'MV-U-KNT-001-M', size: 'M', colorName: 'Oatmeal', colorHex: '#D5C5AE', qty: 8 },
        { sku: 'MV-U-KNT-001-L', size: 'L', colorName: 'Charcoal', colorHex: '#191919', qty: 6 },
      ],
    },
  ];

  for (const p of productSeeds) {
    const categoryId = categoriesBySlug.get(p.categorySlug);
    if (!categoryId) continue;

    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        skuPrefix: p.skuPrefix,
        name: p.name,
        slug: p.slug,
        gender: p.gender,
        subtitle: p.subtitle,
        description: p.description,
        priceCents: p.priceCents,
        compareAtPriceCents: p.compareAtPriceCents ?? null,
        currency: 'PKR',
        status: 'ACTIVE',
        isFeatured: p.isFeatured,
        isNewArrival: p.isNewArrival,
        isBestSeller: p.isBestSeller,
        categoryId,
        images: { create: [{ url: p.imageUrl, isPrimary: true, sortOrder: 0 }] },
        collections: {
          create: p.collectionSlugs
            .map((s) => collectionsBySlug.get(s))
            .filter((id): id is string => Boolean(id))
            .map((collectionId) => ({ collectionId })),
        },
        variants: {
          create: p.variants.map((v) => ({
            sku: v.sku,
            size: v.size,
            colorName: v.colorName,
            colorHex: v.colorHex,
            inventory: { create: { quantityOnHand: v.qty, quantityReserved: 0 } },
          })),
        },
      },
    });
  }

  // 6. Initial Hero Slides (only if none exist yet)
  const heroCount = await prisma.promotionalBanner.count({ where: { placement: 'HOME_HERO' } });
  if (heroCount === 0) {
    await prisma.promotionalBanner.createMany({
      data: [
        {
          targetGender: null,
          eyebrow: 'AUTUMN / WINTER',
          title: 'BEYOND THE ORDINARY',
          subtitle: 'Contemporary luxury menswear and womenswear.',
          ctaLabel: 'EXPLORE MEN',
          ctaUrl: '/men',
          imageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1800&q=85',
          mobileImageUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&h=1200&q=85',
          placement: 'HOME_HERO',
          sortOrder: 0,
          isActive: true,
        },
        {
          targetGender: 'WOMEN',
          eyebrow: 'WOMENSWEAR ATELIER',
          title: 'SCULPTED SILHOUETTES',
          subtitle: 'Fluid tailoring, silk crepe, and structured coats.',
          ctaLabel: 'EXPLORE WOMEN',
          ctaUrl: '/women',
          imageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1800&q=85',
          mobileImageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&h=1200&q=85',
          placement: 'HOME_HERO',
          sortOrder: 1,
          isActive: true,
        },
      ],
    });
  }

  console.log('Database seed complete.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
