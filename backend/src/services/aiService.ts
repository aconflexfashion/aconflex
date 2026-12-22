import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { CATALOG_FALLBACK_ITEMS } from '../data/catalogFallback.js';
import { listKnowledgeEntries } from './knowledgeService.js';
import type { MatchableProduct } from './matchingEngine.js';
import {
  checkOllamaHealth,
  ollamaChat,
  type OllamaChatMessage,
  type OllamaHealthStatus,
} from './ollamaService.js';

export const DEFAULT_WELCOME_MESSAGE =
  "Welcome to ACONFLEX AI. I'm your personal fashion assistant. Tell me what you're looking for, upload an outfit photo, or let me help you create your perfect look.";

export interface AiProductCard extends MatchableProduct {}

export function detectLanguage(text: string): 'en' | 'ur' | 'roman-ur' {
  if (/[\u0600-\u06FF]/.test(text)) return 'ur';
  const romanUrduTokens =
    /\b(kya|chahiye|dikhao|dikha|kapre|mardana|zanana|kitne|ka|ki|ke|hai|hain|mein|mujhe|batao|size|konsa|acha|sasta|mehnga|order|kahan|banao|karo)\b/i;
  if (romanUrduTokens.test(text)) return 'roman-ur';
  return 'en';
}

export async function getSafeAiConfig() {
  try {
    const cfg = await prisma.aiConfig.upsert({
      where: { id: 'default' },
      update: {},
      create: {
        id: 'default',
        provider: 'OLLAMA',
        model: env.ollamaChatModel,
        visionModel: env.ollamaVisionModel,
        embedModel: env.ollamaEmbedModel,
        welcomeMessage: DEFAULT_WELCOME_MESSAGE,
      },
    });
    return cfg;
  } catch {
    return {
      id: 'default',
      enabled: true,
      provider: 'OLLAMA',
      model: env.ollamaChatModel,
      visionModel: env.ollamaVisionModel,
      embedModel: env.ollamaEmbedModel,
      enableVisualSearch: true,
      minMatchScore: 0.45,
      assistantName: 'ACONFLEX AI',
      personality: 'Refined, attentive luxury fashion concierge',
      welcomeMessage: DEFAULT_WELCOME_MESSAGE,
      customInstructions: null,
      supportedLanguages: 'en,ur,roman-ur',
      allowMenRecommendations: true,
      allowWomenRecommendations: true,
      faqKnowledgeText: null,
    };
  }
}

export async function getFullCatalogForMatching(): Promise<{
  items: AiProductCard[];
  catalogSource: 'database' | 'local-snapshot';
}> {
  try {
    const rows = await prisma.product.findMany({
      where: { status: 'ACTIVE', deletedAt: null },
      include: {
        category: { select: { name: true } },
        images: { orderBy: { sortOrder: 'asc' }, take: 1 },
        variants: { where: { isActive: true }, include: { inventory: true } },
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });

    const items: AiProductCard[] = rows.map((p) => {
      const hasSale = p.compareAtPriceCents != null && p.compareAtPriceCents > p.priceCents;
      const inStockVariants = p.variants.filter(
        (v) => (v.inventory?.quantityOnHand ?? 0) - (v.inventory?.quantityReserved ?? 0) > 0
      );
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        gender: p.gender,
        categoryName: p.category.name,
        subtitle: p.subtitle ?? '',
        description: p.description ?? '',
        fabricDetails: p.fabricDetails ?? '',
        priceCents: hasSale ? p.compareAtPriceCents! : p.priceCents,
        salePriceCents: hasSale ? p.priceCents : null,
        imageUrl: p.images[0]?.url ?? null,
        inStock: inStockVariants.length > 0,
        availableSizes: Array.from(new Set(inStockVariants.map((v) => v.size))),
        availableColors: Array.from(new Set(inStockVariants.map((v) => v.colorName))),
        defaultVariantId: inStockVariants[0]?.id ?? null,
      };
    });

    return { items, catalogSource: 'database' };
  } catch {
    return { items: CATALOG_FALLBACK_ITEMS, catalogSource: 'local-snapshot' };
  }
}

export async function searchRealCatalog(params: {
  gender?: 'MEN' | 'WOMEN' | 'UNISEX';
  query?: string;
  maxPricePkr?: number;
  size?: string;
  color?: string;
  onSale?: boolean;
  isNew?: boolean;
  limit?: number;
}): Promise<{ products: AiProductCard[]; catalogSource: 'database' | 'local-snapshot' }> {
  const { items, catalogSource } = await getFullCatalogForMatching();

  let filtered = items;

  if (params.gender === 'MEN') {
    filtered = filtered.filter((p) => p.gender === 'MEN' || p.gender === 'UNISEX');
  } else if (params.gender === 'WOMEN') {
    filtered = filtered.filter((p) => p.gender === 'WOMEN' || p.gender === 'UNISEX');
  } else if (params.gender === 'UNISEX') {
    filtered = filtered.filter((p) => p.gender === 'UNISEX');
  }

  if (params.onSale) {
    filtered = filtered.filter((p) => p.salePriceCents != null);
  }
  if (params.maxPricePkr) {
    filtered = filtered.filter((p) => (p.salePriceCents ?? p.priceCents) <= params.maxPricePkr! * 100);
  }
  if (params.size) {
    const s = params.size.toUpperCase();
    filtered = filtered.filter((p) => p.availableSizes.some((av) => av.toUpperCase() === s));
  }
  if (params.color) {
    const c = params.color.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.availableColors.some((av) => av.toLowerCase().includes(c)) ||
        `${p.name} ${p.subtitle ?? ''}`.toLowerCase().includes(c)
    );
  }
  if (params.query) {
    const tokens = params.query
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 2);
    if (tokens.length > 0) {
      const scored = filtered
        .map((p) => {
          const hay = `${p.name} ${p.categoryName} ${p.subtitle ?? ''} ${p.description ?? ''} ${(p.keywords ?? []).join(' ')}`.toLowerCase();
          const hits = tokens.filter((t) => hay.includes(t)).length;
          return { p, hits };
        })
        .filter((x) => x.hits > 0)
        .sort((a, b) => b.hits - a.hits);

      if (scored.length > 0) {
        filtered = scored.map((x) => x.p);
      }
    }
  }

  return {
    products: filtered.slice(0, params.limit ?? 6),
    catalogSource,
  };
}

export async function buildOutfitFromCatalog(params: {
  gender?: 'MEN' | 'WOMEN' | 'UNISEX';
  color?: string;
  maxPricePkr?: number;
}): Promise<AiProductCard[]> {
  const { items } = await getFullCatalogForMatching();
  const pool = items.filter((p) => {
    if (!p.inStock) return false;
    if (params.gender === 'MEN' && p.gender === 'WOMEN') return false;
    if (params.gender === 'WOMEN' && p.gender === 'MEN') return false;
    return true;
  });

  // Pick up to 1 item per distinct category so the outfit is a coherent combination
  const byCategory = new Map<string, AiProductCard>();
  for (const item of pool) {
    if (!byCategory.has(item.categoryName)) {
      byCategory.set(item.categoryName, item);
    }
  }
  return Array.from(byCategory.values()).slice(0, 3);
}

export function recommendSizeDeterministic(input: {
  heightCm?: number;
  weightKg?: number;
  chestCm?: number;
  waistCm?: number;
  preferredFit?: 'slim' | 'regular' | 'relaxed';
  productName?: string;
}): { size: string; euSize: string; explanation: string } {
  const h = input.heightCm ?? 175;
  const w = input.weightKg ?? 72;
  const bmiApprox = w / ((h / 100) * (h / 100));

  let idx = 1; // 0=S, 1=M, 2=L, 3=XL
  if (bmiApprox < 20.5 && h < 174) idx = 0;
  else if (bmiApprox < 24.5 && h < 182) idx = 1;
  else if (bmiApprox < 28) idx = 2;
  else idx = 3;

  if (input.chestCm && input.chestCm >= 108 && idx < 2) idx = 2;
  if (input.waistCm && input.waistCm >= 94 && idx < 2) idx = 2;

  if (input.preferredFit === 'relaxed' && idx < 3) idx += 1;
  if (input.preferredFit === 'slim' && idx > 0) idx -= 1;

  const sizes = ['S', 'M', 'L', 'XL'] as const;
  const euSizes = ['46', '48', '50', '52'] as const;
  const itemLabel = input.productName ? ` for ${input.productName}` : '';

  return {
    size: sizes[idx]!,
    euSize: euSizes[idx]!,
    explanation: `Estimated size${itemLabel}: ${sizes[idx]} (EU ${euSizes[idx]}), based on ${h} cm height, ${w} kg weight, and a ${input.preferredFit || 'regular'} fit preference. Garment cuts vary by silhouette, so exact fit cannot be guaranteed — please check the product size guide before ordering. (Your measurements are not stored.)`,
  };
}

export async function generateLocalOllamaReply(params: {
  chatModel: string;
  assistantName: string;
  personality: string;
  language: 'en' | 'ur' | 'roman-ur';
  customInstructions: string | null;
  faqKnowledgeText: string | null;
  products: AiProductCard[];
  userMessage: string;
  history?: { role: 'user' | 'assistant'; content: string }[];
  health: OllamaHealthStatus;
}): Promise<{ reply: string; usedLocalLlm: boolean; errorMessage: string | null }> {
  if (!params.health.reachable || !params.health.chatModelReady) {
    const setupMsg = !params.health.reachable
      ? `Local Ollama engine is not running at ${env.ollamaBaseUrl}. Start Ollama and run \`ollama pull ${params.chatModel}\` to enable full local conversational AI.`
      : `Local Ollama model "${params.chatModel}" is not installed yet. Run \`ollama pull ${params.chatModel}\` to activate full conversational AI.`;

    return {
      reply:
        params.products.length > 0
          ? `${setupMsg}\n\nMeanwhile, here are ${params.products.length} real ACONFLEX pieces matching your search:`
          : setupMsg,
      usedLocalLlm: false,
      errorMessage: setupMsg,
    };
  }

  const kbEntries = await listKnowledgeEntries(true);
  const kbText = kbEntries
    .map((k) => `[${k.category}] ${k.title}: ${k.content}`)
    .join('\n');

  const catalogContext =
    params.products.length > 0
      ? params.products
          .map(
            (p) =>
              `- ${p.name} (${p.gender}, ${p.categoryName}): PKR ${Math.round((p.salePriceCents ?? p.priceCents) / 100)}, Sizes: ${p.availableSizes.join('/') || 'Out of stock'}, Colours: ${p.availableColors.join('/')}, Fabric: ${p.fabricDetails || p.subtitle || 'Luxury Atelier'}`
          )
          .join('\n')
      : 'No direct catalog items matched this query.';

  const langLabel =
    params.language === 'ur' ? 'Urdu (اردو script)' : params.language === 'roman-ur' ? 'Roman Urdu' : 'English';

  const systemPrompt = `You are ${params.assistantName} (${params.personality}).
Respond naturally and concisely in ${langLabel}.
STRICT GROUNDING RULES:
1. Only cite ACONFLEX products, prices, sizes, colours, and fabrics listed in "Available Catalog Items" below.
2. Never invent prices, discounts, stock, order details, or external links.
3. Never add items to cart automatically; invite the customer to confirm on the product card.
4. If information is unknown, direct the customer to ACONFLEX Customer Concierge or WhatsApp Support.
${params.customInstructions ? `\nCustom Instructions: ${params.customInstructions}` : ''}
${params.faqKnowledgeText ? `\nAdmin FAQ Note: ${params.faqKnowledgeText}` : ''}

ACONFLEX Knowledge Base:
${kbText}

Available Catalog Items:
${catalogContext}`;

  const historyMessages: OllamaChatMessage[] = (params.history ?? []).slice(-6).map((h) => ({
    role: h.role,
    content: h.content.slice(0, 500),
  }));

  try {
    const reply = await ollamaChat({
      model: params.chatModel,
      messages: [
        { role: 'system', content: systemPrompt },
        ...historyMessages,
        { role: 'user', content: params.userMessage },
      ],
      temperature: 0.45,
      maxTokens: 380,
      timeoutMs: 65000,
    });

    return {
      reply: reply || 'Here are the matching pieces from ACONFLEX.',
      usedLocalLlm: true,
      errorMessage: null,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Local Ollama inference failed';
    return {
      reply:
        params.products.length > 0
          ? `Local AI model encountered a timeout/error (${msg}). Showing matching ACONFLEX catalog items directly:`
          : `Local AI model error: ${msg}`,
      usedLocalLlm: false,
      errorMessage: msg,
    };
  }
}
