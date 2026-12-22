import { ollamaEmbed, type VisionClothingAnalysis } from './ollamaService.js';

export interface MatchableProduct {
  id: string;
  slug: string;
  name: string;
  gender: 'MEN' | 'WOMEN' | 'UNISEX';
  categoryName: string;
  subtitle?: string;
  description?: string;
  fabricDetails?: string;
  priceCents: number;
  salePriceCents: number | null;
  imageUrl: string | null;
  inStock: boolean;
  availableSizes: string[];
  availableColors: string[];
  defaultVariantId: string | null;
  keywords?: string[];
}

export interface ScoredProductMatch extends MatchableProduct {
  similarityScore: number; // 0..100 honest score
  matchReason: string;
  matchTier: 'CLOSEST' | 'SIMILAR' | 'STYLE_ALTERNATIVE';
}

export interface TieredVisualMatchResult {
  closestMatches: ScoredProductMatch[];
  similarAlternatives: ScoredProductMatch[];
  styleAlternatives: ScoredProductMatch[];
  usedEmbeddings: boolean;
}

const embeddingCache = new Map<string, { signature: string; vector: number[] }>();

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    normA += a[i]! * a[i]!;
    normB += b[i]! * b[i]!;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? Math.max(0, dot / denom) : 0;
}

function buildProductDescriptor(p: MatchableProduct): string {
  return [
    p.name,
    p.gender,
    p.categoryName,
    p.subtitle ?? '',
    p.description ?? '',
    p.fabricDetails ?? '',
    p.availableColors.join(' '),
    (p.keywords ?? []).join(' '),
  ]
    .filter(Boolean)
    .join(' · ');
}

async function getProductEmbedding(p: MatchableProduct, embedModel: string): Promise<number[] | null> {
  const descriptor = buildProductDescriptor(p);
  const cached = embeddingCache.get(p.id);
  if (cached && cached.signature === `${embedModel}:${descriptor}`) {
    return cached.vector;
  }
  const vector = await ollamaEmbed({ model: embedModel, text: descriptor });
  if (vector) {
    embeddingCache.set(p.id, { signature: `${embedModel}:${descriptor}`, vector });
  }
  return vector;
}

function colorAffinity(targetColor: string, availableColors: string[]): number {
  const t = targetColor.toLowerCase();
  if (!t || t === 'neutral') return 0.25;
  const normalized = availableColors.map((c) => c.toLowerCase());
  if (normalized.some((c) => c.includes(t) || t.includes(c))) return 1;

  // Related luxury palette families
  const darkNeutrals = ['black', 'obsidian', 'charcoal', 'navy', 'midnight'];
  const warmNeutrals = ['ivory', 'white', 'cream', 'beige', 'stone', 'oatmeal', 'camel'];
  if (darkNeutrals.some((d) => t.includes(d)) && normalized.some((c) => darkNeutrals.some((d) => c.includes(d)))) {
    return 0.65;
  }
  if (warmNeutrals.some((w) => t.includes(w)) && normalized.some((c) => warmNeutrals.some((w) => c.includes(w)))) {
    return 0.65;
  }
  return 0;
}

function categoryAffinity(analysis: VisionClothingAnalysis, p: MatchableProduct): number {
  const cat = analysis.clothingCategory.toLowerCase();
  const gtype = analysis.garmentType.toLowerCase();
  const prodText = `${p.categoryName} ${p.name} ${(p.keywords ?? []).join(' ')}`.toLowerCase();

  if (prodText.includes(cat) || prodText.includes(gtype)) return 1;
  if (
    (cat.includes('jacket') || cat.includes('coat') || cat.includes('outerwear') || gtype.includes('blazer')) &&
    (prodText.includes('jacket') || prodText.includes('coat') || prodText.includes('blazer') || prodText.includes('tailoring'))
  ) {
    return 0.85;
  }
  if (cat.includes('shirt') && prodText.includes('shirt')) return 0.9;
  if (cat.includes('trouser') && prodText.includes('trouser')) return 0.9;
  if (cat.includes('dress') && prodText.includes('dress')) return 0.9;
  if (cat.includes('knit') && prodText.includes('knit')) return 0.9;
  return 0.15;
}

export async function matchCatalogToVisionAnalysis(params: {
  analysis: VisionClothingAnalysis;
  catalog: MatchableProduct[];
  embedModel: string;
  minMatchScore: number;
}): Promise<TieredVisualMatchResult> {
  const queryText = [
    params.analysis.gender !== 'UNKNOWN' ? params.analysis.gender : '',
    params.analysis.clothingCategory,
    params.analysis.garmentType,
    params.analysis.primaryColor,
    params.analysis.secondaryColors.join(' '),
    params.analysis.pattern,
    params.analysis.style,
    params.analysis.occasion,
    params.analysis.searchKeywords.join(' '),
  ]
    .filter(Boolean)
    .join(' ');

  const queryVector = await ollamaEmbed({ model: params.embedModel, text: queryText });
  let usedEmbeddings = Boolean(queryVector);

  const scored: ScoredProductMatch[] = [];
  for (const product of params.catalog) {
    let semanticSim = 0;
    if (queryVector) {
      const prodVec = await getProductEmbedding(product, params.embedModel);
      if (prodVec) {
        semanticSim = cosineSimilarity(queryVector, prodVec);
      } else {
        usedEmbeddings = false;
      }
    }

    const catScore = categoryAffinity(params.analysis, product);
    const colScore = colorAffinity(params.analysis.primaryColor, product.availableColors);
    const genderScore =
      params.analysis.gender === 'UNKNOWN'
        ? 0.6
        : product.gender === params.analysis.gender || product.gender === 'UNISEX'
          ? 1
          : 0.1;
    const stockScore = product.inStock ? 1 : 0.2;

    // Weighted hybrid score (0..1)
    const rawScore = usedEmbeddings
      ? semanticSim * 0.42 + catScore * 0.28 + colScore * 0.15 + genderScore * 0.1 + stockScore * 0.05
      : catScore * 0.45 + colScore * 0.25 + genderScore * 0.2 + stockScore * 0.1;

    const pct = Math.min(99, Math.max(12, Math.round(rawScore * 100)));

    const reasons: string[] = [];
    if (catScore >= 0.8) reasons.push(`Category match (${product.categoryName})`);
    if (colScore >= 0.65) reasons.push(`Color affinity (${product.availableColors.join('/')})`);
    if (genderScore === 1 && params.analysis.gender !== 'UNKNOWN') reasons.push(`${product.gender} collection`);
    if (reasons.length === 0) reasons.push('Complementary Midnight Luxury aesthetic');

    const closestCutoff = Math.min(0.85, params.minMatchScore + 0.25);
    const tier: ScoredProductMatch['matchTier'] =
      rawScore >= closestCutoff && catScore >= 0.75
        ? 'CLOSEST'
        : rawScore >= params.minMatchScore
          ? 'SIMILAR'
          : 'STYLE_ALTERNATIVE';

    scored.push({
      ...product,
      similarityScore: pct,
      matchReason: reasons.join(' · '),
      matchTier: tier,
    });
  }

  scored.sort((a, b) => b.similarityScore - a.similarityScore);

  return {
    closestMatches: scored.filter((s) => s.matchTier === 'CLOSEST').slice(0, 3),
    similarAlternatives: scored.filter((s) => s.matchTier === 'SIMILAR').slice(0, 3),
    styleAlternatives: scored.filter((s) => s.matchTier === 'STYLE_ALTERNATIVE').slice(0, 3),
    usedEmbeddings,
  };
}

export function getCatalogEmbeddingCacheSize(): number {
  return embeddingCache.size;
}
