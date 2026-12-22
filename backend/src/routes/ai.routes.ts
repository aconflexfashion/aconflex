import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import path from 'node:path';
import { z } from 'zod';
import { prisma } from '../config/database.js';
import {
  buildOutfitFromCatalog,
  detectLanguage,
  generateLocalOllamaReply,
  getFullCatalogForMatching,
  getSafeAiConfig,
  recommendSizeDeterministic,
  searchRealCatalog,
} from '../services/aiService.js';
import {
  getCatalogEmbeddingCacheSize,
  matchCatalogToVisionAnalysis,
} from '../services/matchingEngine.js';
import {
  checkOllamaHealth,
  ollamaAnalyzeClothingImage,
} from '../services/ollamaService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'AI_RATE_LIMITED', message: 'Too many AI requests. Please wait shortly.' },
  },
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const okMime = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    const okExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);
    if (!okMime || !okExt) {
      cb(new AppError(400, 'INVALID_IMAGE', 'Only JPEG, PNG, and WebP images are supported.'));
      return;
    }
    cb(null, true);
  },
});

router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    const cfg = await getSafeAiConfig();
    const health = await checkOllamaHealth(cfg.model, cfg.visionModel, cfg.embedModel);
    const { items, catalogSource } = await getFullCatalogForMatching();

    res.json({
      success: true,
      data: {
        engine: 'OLLAMA_LOCAL',
        ollamaReachable: health.reachable,
        chatModel: cfg.model,
        chatModelReady: health.chatModelReady,
        visionModel: cfg.visionModel,
        visionModelReady: health.visionModelReady,
        embedModel: cfg.embedModel,
        embedModelReady: health.embedModelReady,
        catalogItemsCount: items.length,
        catalogSource,
        embeddingCacheCount: getCatalogEmbeddingCacheSize(),
      },
    });
  })
);

router.get(
  '/config',
  asyncHandler(async (_req, res) => {
    const cfg = await getSafeAiConfig();
    const health = await checkOllamaHealth(cfg.model, cfg.visionModel, cfg.embedModel);
    res.json({
      success: true,
      data: {
        enabled: cfg.enabled,
        assistantName: cfg.assistantName,
        welcomeMessage: cfg.welcomeMessage,
        supportedLanguages: cfg.supportedLanguages.split(','),
        enableVisualSearch: cfg.enableVisualSearch,
        localEngineReady: health.reachable && health.chatModelReady,
        visionReady: health.reachable && health.visionModelReady,
        providerConfigured: health.reachable && health.chatModelReady,
      },
    });
  })
);

const chatSchema = z.object({
  sessionId: z.string().min(4).max(80),
  message: z.string().trim().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(800),
      })
    )
    .max(10)
    .optional(),
  preferences: z
    .object({
      gender: z.enum(['MEN', 'WOMEN', 'UNISEX']).optional(),
      budgetPkr: z.number().int().positive().optional(),
      favoriteColor: z.string().max(40).optional(),
    })
    .optional(),
  sizeQuery: z
    .object({
      heightCm: z.number().min(120).max(230).optional(),
      weightKg: z.number().min(30).max(200).optional(),
      chestCm: z.number().min(60).max(160).optional(),
      waistCm: z.number().min(50).max(150).optional(),
      preferredFit: z.enum(['slim', 'regular', 'relaxed']).optional(),
      productName: z.string().max(120).optional(),
    })
    .optional(),
});

router.post(
  '/chat',
  aiRateLimiter,
  asyncHandler(async (req, res) => {
    const started = Date.now();
    const input = chatSchema.parse(req.body);
    const cfg = await getSafeAiConfig();

    if (!cfg.enabled) {
      throw new AppError(503, 'AI_DISABLED', 'ACONFLEX AI is currently disabled by the store owner.');
    }

    const health = await checkOllamaHealth(cfg.model, cfg.visionModel, cfg.embedModel);
    const localEngineReady = health.reachable && health.chatModelReady;
    const lang = detectLanguage(input.message);
    const lower = input.message.toLowerCase();

    // Greetings
    if (
      (/\b(hi|hello|hey|hy|hlo|helo|salam|assalam|assalamu|aslam|slm|aoa|walaikum|good morning|good afternoon|good evening|how are you|kaise ho|kaisi ho|kya haal|kya hal|theek ho)\b/i.test(
        lower
      ) &&
        input.message.trim().split(/\s+/).length <= 8 &&
        !/\b(shirt|coat|blazer|trouser|dress|knit|price|contact|number|phone|whatsapp|email|delivery|order)\b/i.test(
          lower
        )) ||
      /^(السلام|سلام)/.test(input.message.trim())
    ) {
      const reply =
        lang === 'roman-ur'
          ? 'Walaikum Assalam / Hello! Main ACONFLEX® Fashion Assistant hoon. Main aapki Men & Women clothing, outfit styling, size guide, delivery/returns, aur contact details mein madad kar sakta hoon. Aap kya poochna chahenge?'
          : lang === 'ur'
            ? 'وعلیکم السلام! میں ACONFLEX® فیشن اسسٹنٹ ہوں۔ آپ مجھ سے مینز اور ویمنز ملبوسات، اسٹائلنگ، سائز گائیڈ، ڈیلیوری اور رابطہ کی تفصیلات کے بارے میں کچھ بھی پوچھ سکتے ہیں۔'
            : 'Hello! Welcome to ACONFLEX®. I am your personal Fashion Assistant. Ask me anything about our Men’s and Women’s collections, outfit styling, sizing, delivery & returns, or how to contact our team.';

      res.json({
        success: true,
        data: {
          conversationId: null,
          reply,
          language: lang,
          products: [],
          localEngineReady,
          providerConfigured: localEngineReady,
        },
      });
      return;
    }

    // Contact & Support details
    if (
      /\b(contact|phone|number|mobile|call|whatsapp|email|gmail|instagram|insta|social|rabta|helpline|support|num)\b/i.test(
        lower
      )
    ) {
      const reply =
        lang === 'roman-ur'
          ? 'ACONFLEX® Customer Support & Contact Details:\n• Phone / WhatsApp: +92 316 1065939  |  +92 316 3249700\n• Email: aconflexfashionapparel@gmail.com\n• Instagram: @aconflex_fashion (instagram.com/aconflex_fashion)\n• Quick Help: Bottom-right par WhatsApp icon click karein ya /contact page visit karein.'
          : lang === 'ur'
            ? 'ACONFLEX® رابطہ کی تفصیلات:\n• فون / واٹس ایپ: +92 316 1065939 | +92 316 3249700\n• ای میل: aconflexfashionapparel@gmail.com\n• انسٹاگرام: @aconflex_fashion'
            : 'ACONFLEX® Client Concierge & Contact Details:\n• Phone / WhatsApp: +92 316 1065939  |  +92 316 3249700\n• Email: aconflexfashionapparel@gmail.com\n• Instagram: @aconflex_fashion (instagram.com/aconflex_fashion)\n• Direct Chat: Click the WhatsApp button in the bottom-right corner or visit our Contact page (/contact).';

      res.json({
        success: true,
        data: {
          conversationId: null,
          reply,
          language: lang,
          products: [],
          localEngineReady,
          providerConfigured: localEngineReady,
        },
      });
      return;
    }

    // Order tracking authorization guard
    if (/\b(track|order status|my order|kahan hai|order #|mv-|acx-)\b/i.test(lower)) {
      const reply =
        lang === 'roman-ur'
          ? 'Order tracking ke liye customer account verification zaroori hai. Apna order number aur registered email Account page par verify karein, ya WhatsApp support se rabta karein.'
          : lang === 'ur'
            ? 'آرڈر ٹریکنگ کے لیے اکاؤنٹ کی تصدیق ضروری ہے۔ براہ کرم اپنا آرڈر نمبر اور ای میل اکاؤنٹ صفحے پر چیک کریں۔'
            : 'For your privacy, order-specific details require customer verification. Please sign in to My Account → My Orders or contact WhatsApp Support with your order number.';

      res.json({
        success: true,
        data: {
          conversationId: null,
          reply,
          language: lang,
          products: [],
          localEngineReady,
          providerConfigured: localEngineReady,
        },
      });
      return;
    }

    // Size recommendation path
    if (input.sizeQuery || /\b(size|fit|measurement|height|weight|chota|bara)\b/i.test(lower)) {
      const rec = recommendSizeDeterministic(input.sizeQuery ?? {});
      res.json({
        success: true,
        data: {
          conversationId: null,
          reply: rec.explanation,
          language: lang,
          suggestedSize: rec.size,
          products: [],
          localEngineReady,
          providerConfigured: localEngineReady,
        },
      });
      return;
    }

    const gender: 'MEN' | 'WOMEN' | undefined =
      /\b(women|woman|ladies|zanana|dress|coats|midi)\b/i.test(lower) && cfg.allowWomenRecommendations
        ? 'WOMEN'
        : /\b(men|man|mens|mardana|trouser|overcoat)\b/i.test(lower) && cfg.allowMenRecommendations
          ? 'MEN'
          : input.preferences?.gender === 'MEN' || input.preferences?.gender === 'WOMEN'
            ? input.preferences.gender
            : undefined;

    const pricePrefix = lower.match(
      /(?:under|below|less than|within|upto|up to|max|budget)\s*(?:pkr|rs\.?)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|hazar)?\b/i
    );
    const priceSuffix = lower.match(
      /(?:pkr|rs\.?)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|hazar)?\s*(?:se kam|ke ander|ke andar|tak|under|below)\b/i
    );
    const parseBackendPrice = (m: RegExpMatchArray | null) => {
      if (!m) return undefined;
      const n = Number(m[1]!.replace(/,/g, ''));
      if (Number.isNaN(n)) return undefined;
      return m[2] && /^(k|hazar)$/i.test(m[2]) ? Math.round(n * 1000) : Math.round(n);
    };
    const maxPricePkr =
      parseBackendPrice(pricePrefix) ?? parseBackendPrice(priceSuffix) ?? input.preferences?.budgetPkr;
    const colorMatch = lower.match(/\b(black|white|beige|cream|navy|grey|charcoal|ivory|brown|stone|obsidian)\b/i);
    const sizeMatch = lower.match(/\b(xs|s|m|l|xl|xxl|46|48|50|52)\b/i);

    const isOutfitRequest = /\b(outfit|complete look|look|wear with|pair with|banao)\b/i.test(lower);
    const isCompareRequest = /\b(compare|difference|vs|versus|fark)\b/i.test(lower);

    let products = [];
    if (isOutfitRequest) {
      products = await buildOutfitFromCatalog({
        gender,
        color: colorMatch?.[1] || input.preferences?.favoriteColor,
        maxPricePkr,
      });
    } else {
      const searchRes = await searchRealCatalog({
        gender,
        query: input.message,
        maxPricePkr,
        color: colorMatch?.[1] || input.preferences?.favoriteColor,
        size: sizeMatch?.[1],
        onSale: /\b(sale|discount|off)\b/i.test(lower),
        isNew: /\b(new|latest|arrival)\b/i.test(lower),
        limit: isCompareRequest ? 2 : 4,
      });
      products = searchRes.products;
    }

    const generated = await generateLocalOllamaReply({
      chatModel: cfg.model,
      assistantName: cfg.assistantName,
      personality: cfg.personality,
      language: lang,
      customInstructions: cfg.customInstructions,
      faqKnowledgeText: cfg.faqKnowledgeText,
      products,
      userMessage: input.message,
      history: input.history,
      health,
    });

    let conversationId: string | null = null;
    try {
      const saved = await prisma.aiConversation.create({
        data: {
          sessionId: input.sessionId,
          language: lang,
          userMessage: input.message,
          assistantReply: generated.reply,
          usedImageSearch: false,
          unanswered: products.length === 0 && !generated.usedLocalLlm,
          latencyMs: Date.now() - started,
          errorMessage: generated.errorMessage,
        },
      });
      conversationId = saved.id;
    } catch {
      // Non-fatal when DB is offline
    }

    res.json({
      success: true,
      data: {
        conversationId,
        reply: generated.reply,
        language: lang,
        products,
        comparisonProducts: isCompareRequest && products.length >= 2 ? products.slice(0, 2) : undefined,
        isOutfit: isOutfitRequest && products.length > 1,
        localEngineReady: generated.usedLocalLlm || localEngineReady,
        providerConfigured: localEngineReady,
      },
    });
  })
);

router.post(
  '/visual-search',
  aiRateLimiter,
  imageUpload.single('image'),
  asyncHandler(async (req, res) => {
    const started = Date.now();
    if (!req.file) {
      throw new AppError(400, 'NO_IMAGE', 'Please upload a clothing or outfit image (JPEG, PNG, or WebP).');
    }

    const cfg = await getSafeAiConfig();
    if (!cfg.enabled || !cfg.enableVisualSearch) {
      throw new AppError(503, 'VISUAL_SEARCH_DISABLED', 'Visual clothing search is currently disabled.');
    }

    const health = await checkOllamaHealth(cfg.model, cfg.visionModel, cfg.embedModel);
    if (!health.reachable || !health.visionModelReady) {
      const setupHint = !health.reachable
        ? `Local Ollama service is not running. Start Ollama and run \`ollama pull ${cfg.visionModel}\` to enable local visual clothing recognition.`
        : `Local vision model "${cfg.visionModel}" is not installed yet. Run \`ollama pull ${cfg.visionModel}\` to enable image recognition.`;

      res.status(503).json({
        success: false,
        error: {
          code: 'LOCAL_VISION_UNAVAILABLE',
          message: setupHint,
        },
      });
      return;
    }

    const base64 = req.file.buffer.toString('base64');
    const analysis = await ollamaAnalyzeClothingImage({
      visionModel: cfg.visionModel,
      imageBase64: base64,
    });

    const { items } = await getFullCatalogForMatching();
    const filteredCatalog = items.filter((item) => {
      if (item.gender === 'MEN' && !cfg.allowMenRecommendations) return false;
      if (item.gender === 'WOMEN' && !cfg.allowWomenRecommendations) return false;
      return true;
    });

    const matchResult = await matchCatalogToVisionAnalysis({
      analysis,
      catalog: filteredCatalog,
      embedModel: cfg.embedModel,
      minMatchScore: cfg.minMatchScore,
    });

    const allMatches = [
      ...matchResult.closestMatches,
      ...matchResult.similarAlternatives,
      ...matchResult.styleAlternatives,
    ];

    const summaryReply =
      matchResult.closestMatches.length > 0
        ? `Analyzed your uploaded garment (${analysis.primaryColor} ${analysis.garmentType} · ${analysis.style}). Found ${matchResult.closestMatches.length} closest match(es) and ${matchResult.similarAlternatives.length + matchResult.styleAlternatives.length} alternative(s) in our ACONFLEX catalog.`
        : `Analyzed your uploaded garment (${analysis.primaryColor} ${analysis.garmentType}). No exact match is currently in stock, so here are the closest stylistic alternatives from the ACONFLEX catalog.`;

    try {
      await prisma.aiConversation.create({
        data: {
          sessionId: String(req.body?.sessionId || 'visual-search'),
          language: 'en',
          userMessage: `[Image Upload] ${req.file.originalname}`,
          assistantReply: summaryReply,
          usedImageSearch: true,
          unanswered: allMatches.length === 0,
          latencyMs: Date.now() - started,
        },
      });
    } catch {
      // Non-fatal when DB is offline
    }

    res.json({
      success: true,
      data: {
        reply: summaryReply,
        analysis,
        closestMatches: matchResult.closestMatches,
        similarAlternatives: matchResult.similarAlternatives,
        styleAlternatives: matchResult.styleAlternatives,
        usedEmbeddings: matchResult.usedEmbeddings,
        products: allMatches.slice(0, 4),
        providerConfigured: true,
      },
    });
  })
);

router.post(
  '/feedback',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        conversationId: z.string().min(1),
        feedback: z.enum(['UP', 'DOWN']),
      })
      .parse(req.body);

    try {
      await prisma.aiConversation.update({
        where: { id: body.conversationId },
        data: { feedback: body.feedback },
      });
    } catch {
      // Non-fatal when DB is offline
    }

    res.json({ success: true, data: { recorded: true } });
  })
);

export { router as aiRouter };
