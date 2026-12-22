import os from 'node:os';
import { env } from '../config/env.js';

export interface OllamaModelInfo {
  name: string;
  size: number;
  modified_at?: string;
}

export interface OllamaHealthStatus {
  reachable: boolean;
  installedModels: string[];
  chatModel: string;
  visionModel: string;
  embedModel: string;
  chatModelReady: boolean;
  visionModelReady: boolean;
  embedModelReady: boolean;
  hardware: {
    totalRamGb: number;
    freeRamGb: number;
    cpuModel: string;
    cpuCores: number;
  };
  error?: string;
}

function modelMatches(installed: string[], target: string): boolean {
  const normTarget = target.trim().toLowerCase();
  const baseTarget = normTarget.split(':')[0]!;
  return installed.some((m) => {
    const norm = m.toLowerCase();
    return norm === normTarget || norm === `${baseTarget}:latest` || norm.startsWith(`${baseTarget}:`);
  });
}

export async function checkOllamaHealth(
  chatModel = env.ollamaChatModel,
  visionModel = env.ollamaVisionModel,
  embedModel = env.ollamaEmbedModel
): Promise<OllamaHealthStatus> {
  const cpus = os.cpus();
  const hardware = {
    totalRamGb: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
    freeRamGb: Number((os.freemem() / 1024 ** 3).toFixed(2)),
    cpuModel: cpus[0]?.model ?? 'Unknown CPU',
    cpuCores: cpus.length,
  };

  try {
    const res = await fetch(`${env.ollamaBaseUrl}/api/tags`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      return {
        reachable: false,
        installedModels: [],
        chatModel,
        visionModel,
        embedModel,
        chatModelReady: false,
        visionModelReady: false,
        embedModelReady: false,
        hardware,
        error: `Ollama returned HTTP ${res.status}`,
      };
    }

    const json = (await res.json()) as { models?: OllamaModelInfo[] };
    const installedModels = (json.models ?? []).map((m) => m.name);

    return {
      reachable: true,
      installedModels,
      chatModel,
      visionModel,
      embedModel,
      chatModelReady: modelMatches(installedModels, chatModel),
      visionModelReady: modelMatches(installedModels, visionModel),
      embedModelReady: modelMatches(installedModels, embedModel),
      hardware,
    };
  } catch (err) {
    return {
      reachable: false,
      installedModels: [],
      chatModel,
      visionModel,
      embedModel,
      chatModelReady: false,
      visionModelReady: false,
      embedModelReady: false,
      hardware,
      error: err instanceof Error ? err.message : 'Ollama daemon unreachable',
    };
  }
}

export interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  images?: string[];
}

export async function ollamaChat(params: {
  model: string;
  messages: OllamaChatMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}): Promise<string> {
  const res = await fetch(`${env.ollamaBaseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      stream: false,
      options: {
        temperature: params.temperature ?? 0.45,
        num_predict: params.maxTokens ?? 420,
      },
    }),
    signal: AbortSignal.timeout(params.timeoutMs ?? 60000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Ollama chat error (${res.status}): ${text.slice(0, 180)}`);
  }

  const json = (await res.json()) as { message?: { content?: string } };
  return json.message?.content?.trim() ?? '';
}

export async function ollamaEmbed(params: {
  model: string;
  text: string;
  timeoutMs?: number;
}): Promise<number[] | null> {
  try {
    const res = await fetch(`${env.ollamaBaseUrl}/api/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: params.model,
        input: params.text,
      }),
      signal: AbortSignal.timeout(params.timeoutMs ?? 15000),
    });

    if (res.ok) {
      const json = (await res.json()) as { embeddings?: number[][] };
      if (json.embeddings?.[0]?.length) {
        return json.embeddings[0];
      }
    }

    // Compatibility fallback for older Ollama /api/embeddings
    const legacyRes = await fetch(`${env.ollamaBaseUrl}/api/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: params.model,
        prompt: params.text,
      }),
      signal: AbortSignal.timeout(params.timeoutMs ?? 15000),
    });

    if (!legacyRes.ok) return null;
    const legacyJson = (await legacyRes.json()) as { embedding?: number[] };
    return legacyJson.embedding?.length ? legacyJson.embedding : null;
  } catch {
    return null;
  }
}

export interface VisionClothingAnalysis {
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
  searchKeywords: string[];
  visibleSummary: string;
}

export async function ollamaAnalyzeClothingImage(params: {
  visionModel: string;
  imageBase64: string;
}): Promise<VisionClothingAnalysis> {
  const prompt = `Analyze ONLY the clothing/garments visible in this image.
Privacy rule: Do NOT identify or comment on any person's face, identity, age, ethnicity, or sensitive traits.
Distinguish clearly between directly visible attributes and uncertain material guesses.

Reply with a valid JSON object ONLY (no markdown fences) using these exact keys:
{
  "clothingCategory": "Shirts|Trousers|Jackets|Knitwear|Dresses|Tailoring|Outerwear|Other",
  "garmentType": "short garment name e.g. double-breasted blazer, poplin shirt, trench coat",
  "gender": "MEN|WOMEN|UNISEX|UNKNOWN",
  "primaryColor": "single main colour e.g. Black, Navy, Ivory, Beige, Charcoal, Grey, Brown",
  "secondaryColors": ["optional secondary colours"],
  "pattern": "Solid|Striped|Checked|Pleated|Textured|Printed",
  "possibleMaterial": "visual guess e.g. appears cotton-like or wool-blend",
  "materialNote": "Visual appearance only; exact fabric composition cannot be confirmed from a photo.",
  "style": "Minimalist|Formal|Smart Casual|Casual|Editorial Luxury",
  "fitAndSilhouette": "Tailored|Relaxed|Slim|Structured|Draped",
  "necklineAndSleeves": "e.g. notched lapel, long sleeves, spread collar, crew neck",
  "distinctiveDetails": "visible buttons, pleats, pockets, belt, cuffs, etc.",
  "occasion": "Formal|Office|Casual|Evening|Wedding|Everyday",
  "searchKeywords": ["3 to 6 fashion keywords"],
  "visibleSummary": "2-sentence concise description of the visible garment."
}`;

  const raw = await ollamaChat({
    model: params.visionModel,
    messages: [
      {
        role: 'user',
        content: prompt,
        images: [params.imageBase64],
      },
    ],
    temperature: 0.2,
    maxTokens: 450,
    timeoutMs: 90000,
  });

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]) as Partial<VisionClothingAnalysis>;
      return {
        clothingCategory: parsed.clothingCategory || 'Clothing',
        garmentType: parsed.garmentType || 'Garment',
        gender:
          parsed.gender === 'MEN' || parsed.gender === 'WOMEN' || parsed.gender === 'UNISEX'
            ? parsed.gender
            : 'UNKNOWN',
        primaryColor: parsed.primaryColor || 'Neutral',
        secondaryColors: Array.isArray(parsed.secondaryColors) ? parsed.secondaryColors : [],
        pattern: parsed.pattern || 'Solid',
        possibleMaterial: parsed.possibleMaterial || 'Visual estimate unavailable',
        materialNote:
          parsed.materialNote ||
          'Fabric appearance is estimated visually and cannot be confirmed without inspecting the garment label.',
        style: parsed.style || 'Modern Luxury',
        fitAndSilhouette: parsed.fitAndSilhouette || 'Tailored',
        necklineAndSleeves: parsed.necklineAndSleeves || 'Not clearly specified',
        distinctiveDetails: parsed.distinctiveDetails || 'Clean minimalist construction',
        occasion: parsed.occasion || 'Versatile',
        searchKeywords: Array.isArray(parsed.searchKeywords) ? parsed.searchKeywords : [],
        visibleSummary: parsed.visibleSummary || raw.slice(0, 260),
      };
    } catch {
      // Fallback to text extraction below
    }
  }

  // Honest text fallback if vision model returned natural prose instead of strict JSON
  const lower = raw.toLowerCase();
  const colorList = ['black', 'navy', 'white', 'ivory', 'beige', 'cream', 'charcoal', 'grey', 'brown', 'camel', 'olive'];
  const detectedColor = colorList.find((c) => lower.includes(c)) || 'Neutral';
  const genderGuess: VisionClothingAnalysis['gender'] = /\b(women|woman|dress|skirt|gown|blouse)\b/i.test(lower)
    ? 'WOMEN'
    : /\b(men|man|menswear|suit|tie)\b/i.test(lower)
      ? 'MEN'
      : 'UNISEX';

  return {
    clothingCategory: 'Clothing',
    garmentType: 'Apparel',
    gender: genderGuess,
    primaryColor: detectedColor.charAt(0).toUpperCase() + detectedColor.slice(1),
    secondaryColors: [],
    pattern: lower.includes('stripe') ? 'Striped' : lower.includes('check') ? 'Checked' : 'Solid',
    possibleMaterial: 'Uncertain from photo',
    materialNote: 'Material cannot be confirmed from a photograph alone.',
    style: 'Contemporary',
    fitAndSilhouette: 'Standard',
    necklineAndSleeves: 'Visible in photo',
    distinctiveDetails: raw.slice(0, 140),
    occasion: 'Versatile',
    searchKeywords: [detectedColor, 'minimalist'],
    visibleSummary: raw.slice(0, 280) || 'Clothing item analyzed.',
  };
}
