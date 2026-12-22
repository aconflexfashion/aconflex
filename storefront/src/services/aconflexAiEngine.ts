import { catalogService, getEffectivePriceCents, isProductInStock } from './catalogService';
import type { StoreProduct } from '../types/storefront';

export interface StandaloneAiProductCard {
  id: string;
  slug: string;
  name: string;
  gender: 'MEN' | 'WOMEN' | 'UNISEX';
  categoryName: string;
  subtitle?: string;
  fabricDetails?: string;
  priceCents: number;
  salePriceCents: number | null;
  imageUrl: string | null;
  inStock: boolean;
  availableSizes: string[];
  availableColors: string[];
  defaultVariantId: string | null;
  similarityScore?: number;
  matchReason?: string;
}

export interface BrowserVisionAnalysis {
  clothingCategory: string;
  garmentType: string;
  gender: 'MEN' | 'WOMEN' | 'UNISEX' | 'UNKNOWN';
  primaryColor: string;
  secondaryColors: string[];
  pattern: string;
  possibleMaterial: string;
  materialNote: string;
  style: string;
  fitAndSilhouette: string;
  necklineAndSleeves: string;
  distinctiveDetails: string;
  occasion: string;
  visibleSummary: string;
}

export interface StandaloneAiChatResult {
  reply: string;
  language: 'en' | 'ur' | 'roman-ur';
  products: StandaloneAiProductCard[];
  comparisonProducts?: StandaloneAiProductCard[];
  suggestedSize?: string;
  isOutfit?: boolean;
}

export interface StandaloneVisualSearchResult {
  reply: string;
  analysis: BrowserVisionAnalysis;
  closestMatches: StandaloneAiProductCard[];
  similarAlternatives: StandaloneAiProductCard[];
  styleAlternatives: StandaloneAiProductCard[];
}

function toCard(
  p: StoreProduct,
  extra?: { similarityScore?: number; matchReason?: string }
): StandaloneAiProductCard {
  const inStockVariants = p.variants.filter((v) => v.stockQuantity > 0);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    gender: p.gender,
    categoryName: p.categoryName,
    subtitle: p.subtitle,
    fabricDetails: p.fabricDetails,
    priceCents: p.priceCents,
    salePriceCents: p.salePriceCents,
    imageUrl: p.images[0] ?? null,
    inStock: isProductInStock(p),
    availableSizes: Array.from(new Set(inStockVariants.map((v) => v.size))),
    availableColors: Array.from(new Set(p.variants.map((v) => v.colorName))),
    defaultVariantId: inStockVariants[0]?.id ?? null,
    ...extra,
  };
}

function fmtPkr(cents: number): string {
  return `PKR ${Math.round(cents / 100).toLocaleString('en-PK')}`;
}

export function detectLanguage(text: string): 'en' | 'ur' | 'roman-ur' {
  if (/[\u0600-\u06FF]/.test(text)) return 'ur';
  if (
    /\b(kya|chahiye|dikhao|dikha|kapre|kapda|kapray|kapron|mardana|zanana|kitne|kitna|kitni|ka|ki|ke|ko|hai|hain|mein|main|mujhe|batao|bata|batayein|size|konsa|konse|acha|achi|sasta|mehnga|order|kahan|banao|karo|karna|karein|bhai|aur|rang|qeemat|shukriya|salam|aap|aapka|hum|hamara|hamare|business|brand|kaisa|kaisi|kaise|milega|milta|hoga|pehn|pehnun|dhona|garmi|sardi|shaadi|nahi|nhi|ji)\b/i.test(
      text
    )
  ) {
    return 'roman-ur';
  }
  return 'en';
}

export function recommendSizeStandalone(input: {
  heightCm?: number;
  weightKg?: number;
  chestCm?: number;
  waistCm?: number;
  preferredFit?: 'slim' | 'regular' | 'relaxed';
}): { size: string; euSize: string; explanation: string } {
  const h = input.heightCm ?? 175;
  const w = input.weightKg ?? 72;
  const bmi = w / ((h / 100) * (h / 100));

  let idx = 1;
  if (bmi < 20.5 && h < 174) idx = 0;
  else if (bmi < 24.5 && h < 182) idx = 1;
  else if (bmi < 28) idx = 2;
  else idx = 3;

  if (input.chestCm && input.chestCm >= 108 && idx < 2) idx = 2;
  if (input.waistCm && input.waistCm >= 94 && idx < 2) idx = 2;
  if (input.preferredFit === 'relaxed' && idx < 3) idx += 1;
  if (input.preferredFit === 'slim' && idx > 0) idx -= 1;

  const sizes = ['S', 'M', 'L', 'XL'] as const;
  const eu = ['46', '48', '50', '52'] as const;

  return {
    size: sizes[idx]!,
    euSize: eu[idx]!,
    explanation: `Estimated size: ${sizes[idx]} (EU ${eu[idx]}) based on ${h} cm height, ${w} kg weight, and ${input.preferredFit || 'regular'} fit. Cuts vary by garment, so exact fit cannot be guaranteed — please review the Size Guide on the product page before ordering. (Measurements are not saved.)`,
  };
}

function matchesColorFamily(p: StoreProduct, colorToken: string): boolean {
  const t = colorToken.toLowerCase();
  const familyMap: Record<string, string[]> = {
    black: ['black', 'obsidian', 'charcoal'],
    kala: ['black', 'obsidian', 'charcoal'],
    kaala: ['black', 'obsidian', 'charcoal'],
    obsidian: ['obsidian', 'black', 'charcoal'],
    charcoal: ['charcoal', 'obsidian', 'black'],
    white: ['white', 'ivory'],
    safed: ['white', 'ivory'],
    ivory: ['ivory', 'white', 'cream'],
    beige: ['beige', 'warm beige', 'stone', 'oatmeal'],
    cream: ['cream', 'ivory', 'warm beige', 'stone'],
    stone: ['stone', 'warm beige', 'beige'],
    grey: ['grey', 'gray', 'charcoal', 'stone'],
    navy: ['navy', 'midnight'],
  };
  const targets = familyMap[t] ?? [t];
  return (
    p.variants.some((v) => targets.some((tok) => v.colorName.toLowerCase().includes(tok))) ||
    targets.some((tok) => `${p.name} ${p.subtitle}`.toLowerCase().includes(tok))
  );
}

export function runStandaloneAiChat(params: {
  message: string;
  history?: { role: 'user' | 'assistant'; content: string }[];
  preferences?: { gender?: 'MEN' | 'WOMEN' | 'UNISEX'; budgetPkr?: number; favoriteColor?: string };
  sizeQuery?: {
    heightCm?: number;
    weightKg?: number;
    chestCm?: number;
    waistCm?: number;
    preferredFit?: 'slim' | 'regular' | 'relaxed';
  };
}): StandaloneAiChatResult {
  const lang = detectLanguage(params.message);
  const trimmed = params.message.trim();
  const lower = trimmed.toLowerCase();
  const allCatalog = catalogService.queryProducts({ gender: 'ALL' });

  // 1. Greetings & Thank you
  if (
    (/\b(hi|hello|hey|hy|hlo|helo|salam|assalam|assalamu|aslam|slm|aoa|walaikum|good morning|good afternoon|good evening|how are you|kaise ho|kaisi ho|kya haal|kya hal|theek ho|whats up|sup)\b/i.test(
      lower
    ) &&
      trimmed.split(/\s+/).length <= 8 &&
      !/\b(shirt|coat|blazer|trouser|dress|knit|price|contact|number|phone|whatsapp|email|delivery|order)\b/i.test(
        lower
      )) ||
    /^(السلام|سلام)/.test(trimmed)
  ) {
    return {
      language: lang,
      products: [],
      reply:
        lang === 'roman-ur'
          ? 'Walaikum Assalam / Hello! Main ACONFLEX® Fashion Assistant hoon. Main aapki Men & Women clothing, outfit styling, size guide, delivery/returns, aur contact details mein madad kar sakta hoon. Aap kya dekhna ya poochna chahenge?'
          : lang === 'ur'
            ? 'وعلیکم السلام! میں ACONFLEX® فیشن اسسٹنٹ ہوں۔ آپ مجھ سے مینز اور ویمنز ملبوسات، اسٹائلنگ، سائز گائیڈ، ڈیلیوری اور رابطہ کی تفصیلات کے بارے میں کچھ بھی پوچھ سکتے ہیں۔'
            : 'Hello! Welcome to ACONFLEX®. I am your personal Fashion Assistant. Ask me anything about our Men’s and Women’s collections, outfit styling, sizing, delivery & returns, or how to contact our team.',
    };
  }

  if (/^(thanks|thank you|shukriya|jazakallah|ok|okay|great|nice)\b/i.test(lower)) {
    return {
      language: lang,
      products: [],
      reply:
        lang === 'roman-ur'
          ? 'Shukriya! Agar aapko kisi aur outfit, size, ya product ke baare mein madad chahiye ho to zaroor poochein.'
          : 'You are most welcome. Let me know anytime if you need styling advice, sizing help, or product details.',
    };
  }

  // 2. Order Tracking Privacy Guard
  if (/\b(track|order status|my order|kahan hai|order #|mv-|acx-)\b/i.test(lower)) {
    return {
      language: lang,
      products: [],
      reply:
        lang === 'roman-ur'
          ? 'Order tracking ke liye customer account verification zaroori hai. Apna order number aur registered email "My Account → My Orders" mein check karein, ya WhatsApp Support button se rabta karein.'
          : lang === 'ur'
            ? 'آرڈر ٹریکنگ کے لیے اکاؤنٹ کی تصدیق ضروری ہے۔ براہ کرم اپنا آرڈر نمبر My Account میں چیک کریں یا واٹس ایپ سپورٹ سے رابطہ کریں۔'
            : 'For your privacy, order-specific details require customer verification. Please check My Account → My Orders or contact WhatsApp Support with your order number.',
    };
  }

  // 3. Size Assistant
  if (params.sizeQuery || /\b(size|sizing|fit|measurement|height|weight|chota|bara|naap)\b/i.test(lower)) {
    const rec = recommendSizeStandalone(params.sizeQuery ?? {});
    return {
      language: lang,
      products: [],
      suggestedSize: rec.size,
      reply:
        lang === 'roman-ur' && !params.sizeQuery
          ? `Aap apna height (cm), weight (kg), aur preferred fit (Slim/Regular/Relaxed) batayein ya upar "Help Me Choose My Size" button use karein. Standard estimate ke mutabiq: ${rec.explanation}`
          : rec.explanation,
    };
  }

  // 4. Business, Brand, & Store Policy Questions (Text-only answers, no random product spam)
  if (
    /\b(about|business|brand|company|aconflex|kya karte|kaam|store|who are you|owner|location|pakistan)\b/i.test(
      lower
    ) &&
    !/\b(shirt|coat|blazer|trouser|dress|knit|buy|show|dikhao)\b/i.test(lower)
  ) {
    return {
      language: lang,
      products: [],
      reply:
        lang === 'roman-ur'
          ? 'ACONFLEX ek modern luxury Men’s aur Women’s clothing brand hai jo Pakistan mein high-craft tailoring aur minimalist essentials pesh karta hai. Hamari Men aur Women collections alag-alag curated hain — jin mein Cashmere Overcoats, Virgin Wool Blazers, Sea-Island Cotton Poplin Shirts, Pleated Wool Trousers, Silk Crepe Dresses, aur Cashmere Knitwear shamil hain. Saari prices PKR mein hain aur Pakistan bhar mein COD aur Bank Transfer delivery available hai.'
          : lang === 'ur'
            ? 'ACONFLEX ایک جدید لگژری مینز اور ویمنز فیشن برانڈ ہے جو پاکستان بھر میں کیشمیئر کوٹس، ورجن وول بلیزرز، کاٹن شرٹس، ٹراؤزرز اور سلک ڈریسز فراہم کرتا ہے۔ تمام قیمتیں PKR میں ہیں اور کیش آن ڈیلیوری دستیاب ہے۔'
            : 'ACONFLEX is a contemporary luxury Men’s and Women’s fashion house serving customers across Pakistan. We curate separate Men’s and Women’s collections focused on architectural tailoring and refined materials—including Biella Cashmere Overcoats, Virgin Wool Blazers, Sea-Island Cotton Poplin Shirts, Pleated Flannel Trousers, Mulberry Silk Crepe Dresses, and Cashmere Knitwear. All pricing is in PKR with Cash on Delivery and Bank Transfer support.',
    };
  }

  // 4.2 Contact, Phone Numbers, Email & Social Media
  if (
    /\b(contact|phone|number|mobile|call|whatsapp|email|gmail|instagram|insta|social|rabta|helpline|support|num)\b/i.test(
      lower
    )
  ) {
    return {
      language: lang,
      products: [],
      reply:
        lang === 'roman-ur'
          ? 'ACONFLEX® Customer Support & Contact Details:\n• Phone / WhatsApp: +92 316 1065939  |  +92 316 3249700\n• Email: aconflexfashionapparel@gmail.com\n• Instagram: @aconflex_fashion (instagram.com/aconflex_fashion)\n• Quick Help: Bottom-right par WhatsApp icon click karein ya /contact page visit karein.'
          : lang === 'ur'
            ? 'ACONFLEX® رابطہ کی تفصیلات:\n• فون / واٹس ایپ: +92 316 1065939 | +92 316 3249700\n• ای میل: aconflexfashionapparel@gmail.com\n• انسٹاگرام: @aconflex_fashion'
            : 'ACONFLEX® Client Concierge & Contact Details:\n• Phone / WhatsApp: +92 316 1065939  |  +92 316 3249700\n• Email: aconflexfashionapparel@gmail.com\n• Instagram: @aconflex_fashion (instagram.com/aconflex_fashion)\n• Direct Chat: Click the WhatsApp button in the bottom-right corner or visit our Contact page (/contact).',
    };
  }

  if (
    /\b(shipping|delivery|charges|free shipping|return|exchange|refund|payment|cod|cash on delivery|bank|policy)\b/i.test(
      lower
    )
  ) {
    return {
      language: lang,
      products: [],
      reply:
        lang === 'roman-ur'
          ? 'ACONFLEX Delivery & Policies:\n• Delivery Charges: Pakistan bhar mein PKR 500 standard delivery (PKR 25,000 se upar orders par FREE delivery).\n• Payment Methods: Cash on Delivery (COD) aur Manual Bank Transfer dono available hain.\n• Returns & Exchanges: Unworn kapre original tags ke sath 14 din ke andar exchange ya return ho saktay hain.\n• Help: Bottom-right par WhatsApp button se direct rabta kar saktay hain.'
          : lang === 'ur'
            ? 'ڈیلیوری چارجز 500 روپے ہیں اور 25,000 روپے سے زائد آرڈر پر ڈیلیوری فری ہے۔ کیش آن ڈیلیوری (COD) اور بینک ٹرانسفر دستیاب ہیں، اور 14 دن میں ریٹرن/ایکسچینج کی سہولت موجود ہے۔'
            : 'ACONFLEX Delivery & Store Policies:\n• Shipping: PKR 500 flat nationwide across Pakistan (complimentary on orders over PKR 25,000).\n• Payments: Cash on Delivery (COD) and Manual Bank Transfer.\n• Returns & Exchanges: Unworn garments with original tags can be returned or exchanged within 14 days.\n• Support: Use the WhatsApp Support button or Contact page anytime.',
    };
  }

  // 4.5 Catalog Overview / "What do you sell?" / Price Range / Variety
  if (
    /\b(what do you sell|kya kya|kya milta|variety|catalog|categories|price range|kitne tak|rates|menu|list|all products)\b/i.test(
      lower
    )
  ) {
    const featured = allCatalog.filter((p) => p.isFeatured).slice(0, 4).map((p) => toCard(p));
    return {
      language: lang,
      products: featured,
      reply:
        lang === 'roman-ur'
          ? 'ACONFLEX mein Men aur Women dono ke liye luxury tailoring aur essentials available hain:\n• Men: Cashmere Overcoats, Virgin Wool Blazers, Sea-Island Cotton Poplin Shirts, Pleated Wool Trousers.\n• Women: Double-Faced Wool Coats, Mulberry Silk Crepe Midi Dresses, Tailored Blazers.\n• Unisex: Cashmere Scarf Coatigans.\nPrices PKR 13,900 se PKR 68,500 tak hain. Neeche kuch signature pieces dekhein:'
          : 'ACONFLEX offers curated Men’s and Women’s collections:\n• Men: Cashmere Overcoats, Virgin Wool Blazers, Cotton Poplin Dress Shirts, Pleated Flannel Trousers.\n• Women: Double-Faced Wool Coats, Mulberry Silk Crepe Midi Dresses, Tailored Blazers.\n• Unisex: Cashmere Scarf Coatigans.\nPrices range from PKR 13,900 to PKR 68,500. Here are our signature pieces:',
    };
  }

  // 4.6 Admin access question
  if (/\b(admin|dashboard|owner login|manage store)\b/i.test(lower)) {
    return {
      language: lang,
      products: [],
      reply:
        lang === 'roman-ur'
          ? 'Admin Panel kholne ke liye /admin/ par jayein ya Sign In (/account/login) par apna Super Admin email aur password enter karein.'
          : 'To access the Admin Dashboard, visit /admin/ or sign in at /account/login with your Super Admin credentials.',
    };
  }

  // 5. Fabric, Quality & Care Questions
  if (
    /\b(fabric|material|quality|kapra|kapda|cashmere|wool|silk|cotton|poplin|flannel|wash|dhona|dry clean|iron|care|preserve)\b/i.test(
      lower
    ) &&
    !/\b(show|dikhao|buy|under|price|kitne)\b/i.test(lower)
  ) {
    return {
      language: lang,
      products: [],
      reply:
        lang === 'roman-ur'
          ? 'ACONFLEX Fabrics & Care Guide:\n• Cashmere & Virgin Wool (Overcoats, Blazers, Trousers): 100% pure cashmere aur combed virgin wool — sirf specialist dry clean karwayein taake shape aur softness barqarar rahe.\n• Mulberry Silk Crepe (Women Dresses): Fluid luxury drape — sirf dry clean karein.\n• Sea-Island Cotton Poplin (Shirts): Crisp breathable cotton — thande pani mein gentle wash aur low-heat steam press karein.\n• Cashmere Knitwear: Cold hand wash ya dry clean, aur flat dry karein.'
          : 'ACONFLEX Materials & Garment Care:\n• Cashmere & Virgin Wool (Overcoats, Blazers, Flannel Trousers): Crafted in pure cashmere and combed wool — specialist dry clean only to preserve structure and hand-feel.\n• Mulberry Silk Crepe (Dresses): Lightweight fluid drape — dry clean only.\n• Sea-Island Cotton Poplin (Shirts): Breathable two-ply cotton — cold gentle wash and light steam.\n• Brushed Cashmere Knitwear: Cold hand wash or dry clean, dry flat.',
    };
  }

  // 6. Out-of-catalog category guard (honest answer instead of random products)
  if (
    /\b(shoe|shoes|sneaker|boot|joota|jootay|watch|ghari|perfume|attar|kids|baby|bachon|kurta|shalwar|kameez|lehenga|saree|jeans|denim|t-shirt|tshirt)\b/i.test(
      lower
    )
  ) {
    return {
      language: lang,
      products: [],
      reply:
        lang === 'roman-ur'
          ? 'Abhi ACONFLEX sirf tailored Men’s & Women’s clothing banata hai — jaise Dress Shirts, Tailored Blazers, Cashmere Overcoats, Pleated Trousers, Silk Midi Dresses, Wool Coats, aur Cashmere Knitwear. Footwear, watches, perfumes, denim, ya traditional shalwar kameez/kurta abhi hamare catalog mein shamil nahi hain.'
          : 'Currently, ACONFLEX specializes in tailored Men’s and Women’s apparel: Dress Shirts, Blazers, Cashmere Overcoats, Pleated Wool Trousers, Silk Dresses, Wool Coats, and Cashmere Knitwear. We do not currently carry footwear, watches, perfumes, denim, or kids’ wear.',
    };
  }

  // 7. Specific Product Inquiry (when user names or asks details/price of a specific item)
  const directProductHit = allCatalog.find((p) => {
    const words = p.name.toLowerCase().split(/[\s-]+/).filter((w) => w.length > 3);
    const matches = words.filter((w) => lower.includes(w));
    return matches.length >= 2 || lower.includes(p.name.toLowerCase());
  });

  if (directProductHit && !/\b(compare|vs|versus|fark|outfit)\b/i.test(lower)) {
    const effPrice = fmtPkr(getEffectivePriceCents(directProductHit));
    const origPrice = fmtPkr(directProductHit.priceCents);
    const saleNote = directProductHit.salePriceCents
      ? ` (Sale price — original ${origPrice})`
      : '';
    const colors = Array.from(new Set(directProductHit.variants.map((v) => v.colorName))).join(', ');
    const sizes = Array.from(
      new Set(directProductHit.variants.filter((v) => v.stockQuantity > 0).map((v) => v.size))
    ).join(', ');

    return {
      language: lang,
      products: [toCard(directProductHit)],
      reply:
        lang === 'roman-ur'
          ? `${directProductHit.name} (${directProductHit.gender} · ${directProductHit.categoryName}):\n• Qeemat: ${effPrice}${saleNote}\n• Fabric: ${directProductHit.fabricDetails}\n• Colours: ${colors}\n• Available Sizes: ${sizes || 'Out of stock'}\n• Care: ${directProductHit.careInstructions}`
          : `${directProductHit.name} (${directProductHit.gender} · ${directProductHit.categoryName}):\n• Price: ${effPrice}${saleNote}\n• Fabric: ${directProductHit.fabricDetails}\n• Colours: ${colors}\n• Available Sizes: ${sizes || 'Out of stock'}\n• Care: ${directProductHit.careInstructions}`,
    };
  }

  // 8. Product Comparison
  if (/\b(compare|difference|vs|versus|fark|behtar)\b/i.test(lower)) {
    const tokens = lower.split(/\s+/).filter((t) => t.length > 2);
    const ranked = [...allCatalog]
      .map((p) => {
        const hay = `${p.name} ${p.categoryName} ${p.subtitle} ${p.keywords.join(' ')}`.toLowerCase();
        return { p, hits: tokens.filter((t) => hay.includes(t)).length };
      })
      .sort((a, b) => b.hits - a.hits);

    const pair = ranked.slice(0, 2).map((x) => toCard(x.p));
    if (pair.length >= 2) {
      const a = pair[0]!;
      const b = pair[1]!;
      return {
        language: lang,
        products: pair,
        comparisonProducts: pair,
        reply:
          lang === 'roman-ur'
            ? `${a.name} (${fmtPkr(a.salePriceCents ?? a.priceCents)}, ${a.fabricDetails}) aur ${b.name} (${fmtPkr(b.salePriceCents ?? b.priceCents)}, ${b.fabricDetails}) ka comparison neeche dekhein:`
            : `Here is how ${a.name} (${fmtPkr(a.salePriceCents ?? a.priceCents)}) compares with ${b.name} (${fmtPkr(b.salePriceCents ?? b.priceCents)}):`,
      };
    }
  }

  // 9. Explicit Outfit Builder & Styling Advice
  const detectGender = (txt: string): 'MEN' | 'WOMEN' | undefined => {
    if (/\b(women|woman|ladies|female|zanana|larkiyon|dress|coat|midi)\b/i.test(txt)) return 'WOMEN';
    if (/\b(men|man|mens|male|mardana|larkon|overcoat|shirt|trouser)\b/i.test(txt)) return 'MEN';
    return undefined;
  };
  const recentContext = (params.history ?? []).map((h) => h.content.toLowerCase()).join(' ');
  const explicitGender = detectGender(lower);
  const gender =
    explicitGender ??
    (trimmed.split(/\s+/).length <= 3 ? detectGender(recentContext) : undefined) ??
    params.preferences?.gender;
  const colorMatch = lower.match(
    /\b(black|kala|kaala|white|safed|beige|cream|navy|grey|gray|charcoal|ivory|brown|stone|obsidian)\b/i
  );
  const targetColor = colorMatch?.[1]?.toLowerCase() ?? params.preferences?.favoriteColor?.toLowerCase();

  // Parse PKR price bounds including "15k", "15.5k", "15,000", "15 hazar", "15k ke ander", "under 15k", "over 20k"
  const parsePriceNumber = (numStr: string, unit?: string): number => {
    const clean = Number(numStr.replace(/,/g, ''));
    if (Number.isNaN(clean)) return 0;
    if (unit && /^(k|hazar)$/i.test(unit)) return Math.round(clean * 1000);
    return Math.round(clean);
  };

  let maxPricePkr: number | undefined = params.preferences?.budgetPkr;
  let minPricePkr: number | undefined;

  const maxMatchPrefix = lower.match(
    /(?:under|below|less than|within|upto|up to|max|budget|kam az|under pkr|below pkr)\s*(?:pkr|rs\.?)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|hazar)?\b/i
  );
  const maxMatchSuffix = lower.match(
    /(?:pkr|rs\.?)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|hazar)?\s*(?:se kam|ke ander|ke andar|tak|or less|or under|under|below)\b/i
  );
  const minMatchPrefix = lower.match(
    /(?:over|above|more than|min|minimum|starting from)\s*(?:pkr|rs\.?)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|hazar)?\b/i
  );
  const minMatchSuffix = lower.match(
    /(?:pkr|rs\.?)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|hazar)?\s*(?:se upar|se zyada|se ziada|plus)\b/i
  );

  if (maxMatchPrefix) {
    maxPricePkr = parsePriceNumber(maxMatchPrefix[1]!, maxMatchPrefix[2]);
  } else if (maxMatchSuffix) {
    maxPricePkr = parsePriceNumber(maxMatchSuffix[1]!, maxMatchSuffix[2]);
  }
  if (minMatchPrefix) {
    minPricePkr = parsePriceNumber(minMatchPrefix[1]!, minMatchPrefix[2]);
  } else if (minMatchSuffix) {
    minPricePkr = parsePriceNumber(minMatchSuffix[1]!, minMatchSuffix[2]);
  }

  const sizeMatch = lower.match(/\b(xs|s|m|l|xl|xxl|46|48|50|52)\b/i);

  const isExplicitOutfit = /\b(build.*outfit|create.*outfit|complete.*look|outfit banao|poora look|outfit|pair with|what to wear|kya pehn|shaadi|wedding|dinner|party|office wear|interview|garmi|sardi|summer|winter)\b/i.test(
    lower
  );

  if (isExplicitOutfit) {
    let pool = allCatalog.filter((p) => {
      if (!isProductInStock(p)) return false;
      if (gender === 'MEN' && p.gender === 'WOMEN') return false;
      if (gender === 'WOMEN' && p.gender === 'MEN') return false;
      if (maxPricePkr && getEffectivePriceCents(p) > maxPricePkr * 100) return false;
      return true;
    });

    if (targetColor) {
      const colorMatched = pool.filter((p) => matchesColorFamily(p, targetColor));
      if (colorMatched.length > 0) pool = colorMatched;
    }

    const byCategory = new Map<string, StoreProduct>();
    for (const p of pool) {
      if (!byCategory.has(p.categoryName)) byCategory.set(p.categoryName, p);
      if (byCategory.size >= 3) break;
    }

    const outfitCards = Array.from(byCategory.values()).map((p) => toCard(p));
    let styleTip =
      'Pair Obsidian Black or Charcoal tailoring with Crisp White or Warm Ivory for timeless high-contrast elegance.';
    if (/summer|garmi/.test(lower)) {
      styleTip =
        'For warm weather, breathable Sea-Island Cotton Poplin or lightweight Tropical Wool & Silk Crepe keep silhouettes sharp without heaviness.';
    } else if (/winter|sardi/.test(lower)) {
      styleTip =
        'For winter, layer fine Brushed Cashmere Knitwear under a Virgin Wool Blazer or Double-Breasted Cashmere Overcoat.';
    } else if (/shaadi|wedding|party|dinner/.test(lower)) {
      styleTip =
        'For formal evenings & weddings, structured Charcoal/Obsidian suiting or Mulberry Silk Crepe delivers effortless presence.';
    }

    return {
      language: lang,
      products: outfitCards,
      isOutfit: outfitCards.length > 1,
      reply:
        lang === 'roman-ur'
          ? `${styleTip}\n\nIs look ke liye yeh ${outfitCards.length} available ACONFLEX pieces ek saath best match karte hain (bag mein add karne ke liye "Add" par click karein):`
          : `${styleTip}\n\nHere are ${outfitCards.length} compatible in-stock ACONFLEX pieces for this look:`,
    };
  }

  // 10. Strict Catalog Search & Price Queries (only returns matching products; never dumps unrelated items)
  const isCheapest = /\b(cheapest|lowest|sasta|saste|kam qeemat|budget friendly|affordable)\b/i.test(lower);
  const isExpensive = /\b(expensive|highest|mehnga|mehngi|luxury|premium)\b/i.test(lower);
  const isBestSeller = /\b(best\s*seller|bestselling|popular|top selling|famous|mashoor)\b/i.test(lower);
  const isPriceQuery = /\b(price|prices|cost|rate|rates|qeemat|kitne|kitna|kitni|how much)\b/i.test(lower);

  const rawCategoryMatch = lower.match(
    /\b(shirts?|poplin|trousers?|pants?|slacks|blazers?|jackets?|overcoats?|coats?|dresses?|midi|knitwear|knits?|sweaters?|coatigans?|tailoring)\b/i
  )?.[1]?.toLowerCase();

  const normalizeCategoryKey = (token?: string): string | undefined => {
    if (!token) return undefined;
    if (/^(shirt|shirts|poplin)$/.test(token)) return 'shirt';
    if (/^(trouser|trousers|pant|pants|slacks)$/.test(token)) return 'trouser';
    if (/^(blazer|blazers|jacket|jackets)$/.test(token)) return 'blazer';
    if (/^(overcoat|overcoats|coat|coats)$/.test(token)) return 'coat';
    if (/^(dress|dresses|midi)$/.test(token)) return 'dress';
    if (/^(knitwear|knit|knits|sweater|sweaters|coatigan|coatigans)$/.test(token)) return 'knit';
    if (token === 'tailoring') return 'tailoring';
    return token.replace(/s$/, '');
  };
  const categoryKey = normalizeCategoryKey(rawCategoryMatch);

  const matchesCategoryKey = (p: StoreProduct, key: string): boolean => {
    const hay = `${p.name} ${p.categoryName} ${p.categorySlug} ${p.keywords.join(' ')}`.toLowerCase();
    if (key === 'shirt') return p.categorySlug === 'shirts' || /\bshirt\b/.test(hay);
    if (key === 'trouser') return p.categorySlug === 'trousers' || /\btrouser\b/.test(hay);
    if (key === 'blazer') return /\bblazer\b/.test(hay) || p.categorySlug === 'jackets' && /\bblazer\b/.test(p.name.toLowerCase());
    if (key === 'coat') return /\b(overcoat|coat)\b/.test(hay) && !/\bcoatigan\b/.test(p.name.toLowerCase());
    if (key === 'dress') return p.categorySlug === 'dresses' || /\bdress\b/.test(hay);
    if (key === 'knit') return p.categorySlug === 'knitwear' || /\b(knit|cashmere|coatigan)\b/.test(hay);
    return hay.includes(key);
  };

  const isCatalogIntent =
    Boolean(
      gender ||
        targetColor ||
        maxPricePkr ||
        minPricePkr ||
        sizeMatch ||
        isCheapest ||
        isExpensive ||
        isBestSeller ||
        isPriceQuery ||
        categoryKey
    ) ||
    /\b(sale|discount|off|new|latest|arrival|show|find|dikhao|chahiye|kapre|collection|recommend|suggest|style|product|products|items)\b/i.test(
      lower
    );

  if (isCatalogIntent) {
    let filtered = allCatalog.filter((p) => {
      if (gender === 'MEN' && p.gender === 'WOMEN') return false;
      if (gender === 'WOMEN' && p.gender === 'MEN') return false;
      const eff = getEffectivePriceCents(p);
      if (maxPricePkr && eff > maxPricePkr * 100) return false;
      if (minPricePkr && eff < minPricePkr * 100) return false;
      if (/\b(sale|discount|off)\b/i.test(lower) && p.salePriceCents == null) return false;
      if (/\b(new|latest|arrival)\b/i.test(lower) && !p.isNewArrival) return false;
      if (isBestSeller && !p.isBestSeller) return false;
      if (
        sizeMatch &&
        !p.variants.some(
          (v) => v.size.toUpperCase() === sizeMatch[1]!.toUpperCase() && v.stockQuantity > 0
        )
      ) {
        return false;
      }
      if (targetColor && !matchesColorFamily(p, targetColor)) {
        return false;
      }
      if (categoryKey && !matchesCategoryKey(p, categoryKey)) {
        return false;
      }
      return true;
    });

    if (isCheapest || maxPricePkr) {
      filtered = [...filtered].sort((a, b) => getEffectivePriceCents(a) - getEffectivePriceCents(b));
    } else if (isExpensive) {
      filtered = [...filtered].sort((a, b) => getEffectivePriceCents(b) - getEffectivePriceCents(a));
    }

    const cards = filtered.slice(0, 6).map((p) => toCard(p));
    if (cards.length === 0) {
      // If user asked for a specific category + color (e.g. "black shirt") and exact color isn't available,
      // check if that category exists in other colors so we give an accurate, helpful answer without wrong products.
      if (categoryKey) {
        const altInCategory = allCatalog.filter((p) => {
          if (gender === 'MEN' && p.gender === 'WOMEN') return false;
          if (gender === 'WOMEN' && p.gender === 'MEN') return false;
          if (maxPricePkr && getEffectivePriceCents(p) > maxPricePkr * 100) return false;
          return matchesCategoryKey(p, categoryKey);
        });
        if (altInCategory.length > 0) {
          const altCards = altInCategory.slice(0, 3).map((p) => toCard(p));
          const summary = altCards
            .map(
              (c) =>
                `• ${c.name} — ${fmtPkr(c.salePriceCents ?? c.priceCents)} (Available colours: ${c.availableColors.join(', ')})`
            )
            .join('\n');
          return {
            language: lang,
            products: altCards,
            reply:
              lang === 'roman-ur'
                ? `Abhi ${targetColor ? `${targetColor} ` : ''}${categoryKey} stock mein nahi hai, lekin is category mein yeh available hai:\n${summary}`
                : `We do not currently have a ${targetColor ? `${targetColor} ` : ''}${categoryKey} in stock, however these ${categoryKey} options are available:\n${summary}`,
          };
        }
      }

      return {
        language: lang,
        products: [],
        reply:
          lang === 'roman-ur'
            ? `Maaf kijiyega, is exact filter (${[gender, targetColor, categoryKey, maxPricePkr ? `PKR ${maxPricePkr.toLocaleString('en-PK')} se kam` : '', minPricePkr ? `PKR ${minPricePkr.toLocaleString('en-PK')} se upar` : ''].filter(Boolean).join(', ')}) mein abhi koi item stock mein nahi hai. Hamare current pieces PKR 13,900 se PKR 68,500 tak hain.`
            : `No in-stock ACONFLEX pieces matched that exact filter (${[gender, targetColor, categoryKey, maxPricePkr ? `under PKR ${maxPricePkr.toLocaleString('en-PK')}` : '', minPricePkr ? `over PKR ${minPricePkr.toLocaleString('en-PK')}` : ''].filter(Boolean).join(', ')}). Our current collection ranges from PKR 13,900 to PKR 68,500.`,
      };
    }

    const priceLines = cards
      .map((c) => {
        const eff = fmtPkr(c.salePriceCents ?? c.priceCents);
        const orig = c.salePriceCents ? ` (Original ${fmtPkr(c.priceCents)})` : '';
        return `• ${c.name} — ${eff}${orig}`;
      })
      .join('\n');

    const header = isPriceQuery
      ? lang === 'roman-ur'
        ? `Aapke sawal ke mutabiq exact PKR prices yeh hain:`
        : `Here are the exact PKR prices for the matching ACONFLEX pieces:`
      : maxPricePkr
        ? lang === 'roman-ur'
          ? `PKR ${maxPricePkr.toLocaleString('en-PK')} ke andar yeh ${cards.length} ACONFLEX product(s) available hain:`
          : `Here are ${cards.length} ACONFLEX piece(s) under PKR ${maxPricePkr.toLocaleString('en-PK')}:`
        : lang === 'roman-ur'
          ? `Aapki requirement ke mutabiq yeh ${cards.length} real ACONFLEX pieces available hain:`
          : `Here are ${cards.length} available ACONFLEX pieces matching your request:`;

    return {
      language: lang,
      products: cards,
      reply: isPriceQuery || maxPricePkr ? `${header}\n${priceLines}` : header,
    };
  }

  // 11. Honest Fallback for Unclear / Off-Topic Questions (no random product cards!)
  return {
    language: lang,
    products: [],
    reply:
      lang === 'roman-ur'
        ? `Main ACONFLEX AI hoon — main aapki sirf ACONFLEX fashion, outfits, fabrics, sizes, aur store policies mein madad kar sakta hoon. Aap aise pooch saktay hain:\n• "Mardana black blazer dikhao"\n• "Women silk dress kitne ki hai?"\n• "Shaadi ke liye formal outfit banao"\n• "Delivery aur return policy kya hai?"`
        : lang === 'ur'
          ? 'میں ACONFLEX AI ہوں۔ آپ مجھ سے مینز یا ویمنز ملبوسات، قیمتوں، فیبرک، سائز گائیڈ، یا ڈیلیوری پالیسی کے بارے میں سوال پوچھ سکتے ہیں۔'
          : `I specialize in ACONFLEX fashion, styling, sizing, and store support. Try asking:\n• "Show me men's formal blazers"\n• "Build me a complete black formal outfit"\n• "What fabrics do you use and how do I care for them?"\n• "What is your delivery and return policy?"`,
  };
}

function classifyRgbToFashionColor(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2 / 255;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)) / 255;

  if (l < 0.16) return 'Black';
  if (l < 0.3 && s < 0.2) return 'Charcoal';
  if (l > 0.86 && s < 0.15) return 'White';
  if (l > 0.72 && s < 0.25 && r >= b) return 'Ivory';
  if (s < 0.14) return l > 0.55 ? 'Stone' : 'Grey';

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  if (h >= 200 && h <= 255) return l < 0.35 ? 'Navy' : 'Blue';
  if (h >= 25 && h <= 55) return l > 0.6 ? 'Warm Beige' : 'Brown';
  if (h >= 60 && h <= 155) return 'Olive';
  if (h >= 330 || h <= 20) return 'Maroon';
  return 'Neutral';
}

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return null;
  const num = Number.parseInt(clean, 16);
  if (Number.isNaN(num)) return null;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbColorAffinity(r1: number, g1: number, b1: number, hex: string): number {
  const rgb2 = hexToRgb(hex);
  if (!rgb2) return 0;
  const dist = Math.sqrt((r1 - rgb2[0]) ** 2 + (g1 - rgb2[1]) ** 2 + (b1 - rgb2[2]) ** 2);
  return Math.max(0, 1 - dist / 260);
}

interface ImageFeatureVector {
  avgR: number;
  avgG: number;
  avgB: number;
  hist: number[]; // 12-bin luminance + warm/cool signature
  edgeDensity: number;
}

const productImageCache = new Map<string, ImageFeatureVector>();

function extractFeaturesFromCanvas(img: HTMLImageElement): ImageFeatureVector {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(12, 10, 40, 44);

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let weightSum = 0;
  let edgeDiffSum = 0;
  let prevLum = 0;
  let pixels = 0;
  const hist = new Array<number>(12).fill(0);

  for (let y = 0; y < 44; y++) {
    for (let x = 0; x < 40; x++) {
      const idx = (y * 40 + x) * 4;
      const r = data[idx]!;
      const g = data[idx + 1]!;
      const b = data[idx + 2]!;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Center pixels get 2.5x weight; studio-white outer pixels get down-weighted
      const inCore = x >= 8 && x <= 32 && y >= 8 && y <= 36;
      const isNearWhite = r > 242 && g > 242 && b > 242;
      const w = (inCore ? 2.5 : 1) * (isNearWhite && !inCore ? 0.15 : 1);

      sumR += r * w;
      sumG += g * w;
      sumB += b * w;
      weightSum += w;

      const lumBin = Math.min(7, Math.floor((lum / 256) * 8));
      hist[lumBin]! += w;
      // Warm vs cool & saturation bins
      if (r - b > 18) hist[8]! += w;
      else if (b - r > 18) hist[9]! += w;
      else hist[10]! += w;
      if (Math.max(r, g, b) - Math.min(r, g, b) > 35) hist[11]! += w;

      if (pixels > 0) edgeDiffSum += Math.abs(lum - prevLum);
      prevLum = lum;
      pixels++;
    }
  }

  const norm = Math.sqrt(hist.reduce((s, v) => s + v * v, 0)) || 1;
  return {
    avgR: weightSum > 0 ? sumR / weightSum : 128,
    avgG: weightSum > 0 ? sumG / weightSum : 128,
    avgB: weightSum > 0 ? sumB / weightSum : 128,
    hist: hist.map((v) => v / norm),
    edgeDensity: pixels > 1 ? edgeDiffSum / (pixels - 1) : 0,
  };
}

async function getProductVisualVector(imageUrl: string): Promise<ImageFeatureVector | null> {
  if (productImageCache.has(imageUrl)) return productImageCache.get(imageUrl)!;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      const timer = window.setTimeout(() => reject(new Error('timeout')), 2500);
      el.onload = () => {
        window.clearTimeout(timer);
        resolve(el);
      };
      el.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('cors-or-load'));
      };
      el.src = imageUrl;
    });
    const feat = extractFeaturesFromCanvas(img);
    productImageCache.set(imageUrl, feat);
    return feat;
  } catch {
    return null;
  }
}

export async function analyzeClothingImageInBrowser(
  file: File,
  userHint = ''
): Promise<StandaloneVisualSearchResult> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode uploaded image.'));
      el.src = url;
    });

    const uploadFeat = extractFeaturesFromCanvas(img);
    const primaryColor = classifyRgbToFashionColor(
      uploadFeat.avgR,
      uploadFeat.avgG,
      uploadFeat.avgB
    );
    const secondaryColors: string[] = [];
    const pattern = uploadFeat.edgeDensity > 21 ? 'Textured / Patterned' : 'Solid / Minimalist';

    const hintText = `${file.name} ${userHint}`.toLowerCase();
    const isPortrait = img.height > img.width * 1.12;
    let clothingCategory = 'Tailoring & Outerwear';
    let garmentType = isPortrait ? 'Full-Length Coat or Dress' : 'Structured Top / Blazer';
    let gender: BrowserVisionAnalysis['gender'] = 'UNKNOWN';

    if (/\b(shirt|poplin|collar|polo|button)\b/.test(hintText)) {
      clothingCategory = 'Shirts';
      garmentType = 'Tailored Shirt';
    } else if (/\b(trouser|pant|chino|slack|bottom)\b/.test(hintText)) {
      clothingCategory = 'Trousers';
      garmentType = 'Tailored Trouser';
    } else if (/\b(dress|gown|midi|silk|frock)\b/.test(hintText)) {
      clothingCategory = 'Dresses';
      garmentType = 'Midi Dress';
      gender = 'WOMEN';
    } else if (/\b(blazer|suit|jacket|coat|overcoat)\b/.test(hintText)) {
      clothingCategory = 'Jackets';
      garmentType = 'Tailored Blazer / Overcoat';
    } else if (/\b(knit|sweater|cardigan|cashmere|coatigan)\b/.test(hintText)) {
      clothingCategory = 'Knitwear';
      garmentType = 'Fine Knitwear';
    }

    if (/\b(women|woman|ladies|female)\b/.test(hintText)) gender = 'WOMEN';
    else if (/\b(men|man|mens|male)\b/.test(hintText)) gender = 'MEN';

    const analysis: BrowserVisionAnalysis = {
      clothingCategory,
      garmentType,
      gender,
      primaryColor,
      secondaryColors,
      pattern,
      possibleMaterial: 'Visual pixel & tone estimate (exact fabric cannot be confirmed from photo)',
      materialNote:
        'Foreground colour RGB, tonal histogram, and texture density were analyzed directly from your uploaded image and compared against ACONFLEX catalog imagery.',
      style: pattern.includes('Solid') ? 'Minimalist Luxury' : 'Textured Contemporary',
      fitAndSilhouette: isPortrait ? 'Elongated Silhouette' : 'Structured Standard',
      necklineAndSleeves: 'Inferred from garment frame',
      distinctiveDetails: `Foreground ${primaryColor} palette (${pattern.toLowerCase()})`,
      occasion:
        primaryColor === 'Black' || primaryColor === 'Charcoal' || primaryColor === 'Navy'
          ? 'Formal & Evening'
          : 'Smart Casual & Editorial',
      visibleSummary: `Identified a ${pattern.toLowerCase()} ${primaryColor.toLowerCase()} ${garmentType.toLowerCase()}.`,
    };

    const allCatalog = catalogService.queryProducts({ gender: 'ALL' });
    const scored = await Promise.all(
      allCatalog.map(async (p) => {
        // 1. Variant RGB color distance (0..1)
        const bestColorSim = Math.max(
          ...p.variants.map((v) =>
            rgbColorAffinity(uploadFeat.avgR, uploadFeat.avgG, uploadFeat.avgB, v.colorHex)
          ),
          0
        );

        // 2. Real product image histogram similarity (0..1) when available
        let visualSim = bestColorSim;
        if (p.images[0]) {
          const prodFeat = await getProductVisualVector(p.images[0]);
          if (prodFeat) {
            const dot = uploadFeat.hist.reduce((s, val, i) => s + val * prodFeat.hist[i]!, 0);
            visualSim = dot * 0.6 + bestColorSim * 0.4;
          }
        }

        // 3. Category / hint / gender affinity
        const pText = `${p.name} ${p.categoryName} ${p.subtitle} ${p.keywords.join(' ')}`.toLowerCase();
        const catBonus =
          pText.includes(clothingCategory.toLowerCase()) ||
          hintText
            .split(/\s+/)
            .some((w) => w.length > 3 && pText.includes(w))
            ? 0.22
            : 0;
        const genderBonus =
          gender === 'UNKNOWN' ? 0.05 : p.gender === gender || p.gender === 'UNISEX' ? 0.1 : -0.15;

        const combined = Math.max(0.18, Math.min(0.96, visualSim * 0.72 + catBonus + genderBonus));
        const pct = Math.round(combined * 100);

        const reason =
          pct >= 72
            ? `High ${primaryColor} tonal & silhouette match`
            : pct >= 52
              ? `Similar ${primaryColor} / visual palette`
              : 'Complementary Midnight Luxury alternative';

        return {
          card: toCard(p, { similarityScore: pct, matchReason: reason }),
          score: pct,
        };
      })
    );

    scored.sort((a, b) => b.score - a.score);

    const closestMatches = scored.filter((s) => s.score >= 72).slice(0, 3).map((s) => s.card);
    const similarAlternatives = scored
      .filter((s) => s.score >= 52 && s.score < 72)
      .slice(0, 3)
      .map((s) => s.card);
    const styleAlternatives =
      closestMatches.length === 0 && similarAlternatives.length === 0
        ? scored.slice(0, 2).map((s) => s.card)
        : [];

    return {
      reply:
        closestMatches.length > 0
          ? `Analyzed your uploaded photo (${primaryColor} · ${pattern}). Found ${closestMatches.length} closest match(es) and ${similarAlternatives.length} similar alternative(s) in our catalog:`
          : similarAlternatives.length > 0
            ? `Analyzed your uploaded photo (${primaryColor} · ${pattern}). No exact match is in stock, so here are ${similarAlternatives.length} similar tonal alternatives:`
            : `Analyzed your uploaded photo (${primaryColor} · ${pattern}). No close visual match is currently in stock; here are 2 curated Midnight Luxury style alternatives:`,
      analysis,
      closestMatches,
      similarAlternatives,
      styleAlternatives,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
