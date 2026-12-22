import {
  Camera,
  Heart,
  History,
  Plus,
  RotateCcw,
  Ruler,
  Send,
  ShoppingBag,
  Sliders,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../../config/site';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import {
  analyzeClothingImageInBrowser,
  runStandaloneAiChat,
} from '../../services/aconflexAiEngine';
import { catalogService } from '../../services/catalogService';
import { formatPKR } from '../../utils/currency';
import { LUXURY_EASE } from '../motion/MotionPrimitives';
import { EditorialImage } from '../ui/EditorialImage';

interface AiProductCard {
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

interface VisionAnalysis {
  clothingCategory: string;
  garmentType: string;
  gender: string;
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

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  conversationId?: string | null;
  imagePreviewUrl?: string;
  analysis?: VisionAnalysis;
  closestMatches?: AiProductCard[];
  similarAlternatives?: AiProductCard[];
  styleAlternatives?: AiProductCard[];
  comparisonProducts?: AiProductCard[];
  products?: AiProductCard[];
  feedback?: 'UP' | 'DOWN';
}

interface SavedThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const DEFAULT_WELCOME =
  "Welcome to ACONFLEX Fashion Assistant. Tell me your preferred colour, occasion, budget, or upload an outfit photo — I'll curate matching Men's or Women's pieces for you.";

const QUICK_ACTIONS = [
  'Show Black Outfits',
  "Women's Dresses & Coats",
  "Explore Men's Fashion",
  'Under PKR 25,000',
  'Find Similar Products',
  'Help Me Choose My Size',
  'Compare Wool Blazer and Cashmere Overcoat',
  'Track My Order',
];

const PREFS_KEY = 'aconflex_ai_prefs_v1';
const HISTORY_KEY = 'aconflex_ai_threads_v1';

export default function AconflexAiDrawer({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [sessionId, setSessionId] = useState(
    () => `acx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  );
  const [aiEnabled, setAiEnabled] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', role: 'assistant', text: DEFAULT_WELCOME },
  ]);
  const [threads, setThreads] = useState<SavedThread[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? (JSON.parse(raw) as SavedThread[]) : [];
    } catch {
      return [];
    }
  });

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [pendingImage, setPendingImage] = useState<{ file: File; previewUrl: string } | null>(null);
  const [showPrefs, setShowPrefs] = useState(false);
  const [showSizeForm, setShowSizeForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [cartConfirm, setCartConfirm] = useState<string | null>(null);

  // Size Advisor local state (never persisted for privacy)
  const [heightCm, setHeightCm] = useState('175');
  const [weightKg, setWeightKg] = useState('72');
  const [chestCm, setChestCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [preferredFit, setPreferredFit] = useState<'slim' | 'regular' | 'relaxed'>('regular');

  const [prefs, setPrefs] = useState<{
    gender?: 'MEN' | 'WOMEN' | 'UNISEX';
    budgetPkr?: number;
    favoriteColor?: string;
  }>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, never>) : {};
    } catch {
      return {};
    }
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    fetch(`${siteConfig.apiBaseUrl}/ai/config`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json?.success) return;
        setAiEnabled(Boolean(json.data.enabled));
        if (json.data.welcomeMessage) {
          setMessages((prev) =>
            prev[0]?.id === 'welcome'
              ? [{ ...prev[0], text: json.data.welcomeMessage }, ...prev.slice(1)]
              : prev
          );
        }
      })
      .catch(() => {
        // Standalone built-in engine works with zero backend dependency (e.g. Vercel static hosting)
      });
  }, [isOpen]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending, pendingImage]);

  useEffect(() => {
    if (messages.length <= 1) return;
    const firstUser = messages.find((m) => m.role === 'user')?.text || 'Styling Session';
    const cleanMsgs = messages.map(({ imagePreviewUrl: _omit, ...rest }) => rest);
    setThreads((prev) => {
      const next = [
        {
          id: sessionId,
          title: firstUser.slice(0, 42),
          updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          messages: cleanMsgs,
        },
        ...prev.filter((t) => t.id !== sessionId),
      ].slice(0, 8);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, [messages, sessionId]);

  const startNewConversation = () => {
    setSessionId(`acx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
    setMessages([{ id: 'welcome', role: 'assistant', text: DEFAULT_WELCOME }]);
    setPendingImage(null);
    setShowHistory(false);
  };

  const sendMessage = async (
    text: string,
    sizeQuery?: {
      heightCm: number;
      weightKg: number;
      chestCm?: number;
      waistCm?: number;
      preferredFit: 'slim' | 'regular' | 'relaxed';
    }
  ) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      // Primary: Try backend if running AND has an active LLM; otherwise run 100% built-in ACONFLEX AI Engine (works on Vercel with zero API/backend)
      let usedBackend = false;
      try {
        const res = await fetch(`${siteConfig.apiBaseUrl}/ai/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            message: trimmed,
            history: historyPayload,
            preferences: Object.keys(prefs).length > 0 ? prefs : undefined,
            sizeQuery,
          }),
          signal: AbortSignal.timeout(2500),
        });
        const json = await res.json();
        if (res.ok && json.success && json.data?.localEngineReady) {
          usedBackend = true;
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'assistant',
              text: json.data.reply,
              conversationId: json.data.conversationId,
              products: json.data.products ?? [],
              comparisonProducts: json.data.comparisonProducts,
            },
          ]);
        }
      } catch {
        // Fall through seamlessly to built-in standalone engine
      }

      if (!usedBackend) {
        const standalone = runStandaloneAiChat({
          message: trimmed,
          history: historyPayload,
          preferences: Object.keys(prefs).length > 0 ? prefs : undefined,
          sizeQuery,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: standalone.reply,
            products: standalone.products,
            comparisonProducts: standalone.comparisonProducts,
          },
        ]);
      }
    } finally {
      setSending(false);
    }
  };

  const handleSelectImage = (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: 'Only JPEG, PNG, and WebP clothing images are supported.',
        },
      ]);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: 'Image exceeds 5 MB limit. Please choose a smaller clothing photograph.',
        },
      ]);
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setPendingImage({ file, previewUrl });
  };

  const submitPendingImage = async () => {
    if (!pendingImage || sending) return;
    const { file, previewUrl } = pendingImage;
    const hint = input.trim();
    setInput('');
    setPendingImage(null);
    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        text: hint ? `${hint} (Photo: ${file.name})` : `Analyze outfit photo: ${file.name}`,
        imagePreviewUrl: previewUrl,
      },
    ]);
    setSending(true);
    setUploadProgress('Analyzing garment palette, pattern & silhouette...');

    try {
      const standaloneVision = await analyzeClothingImageInBrowser(file, hint);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: standaloneVision.reply,
          analysis: standaloneVision.analysis,
          closestMatches: standaloneVision.closestMatches,
          similarAlternatives: standaloneVision.similarAlternatives,
          styleAlternatives: standaloneVision.styleAlternatives,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Unable to process image right now.',
        },
      ]);
    } finally {
      setUploadProgress(null);
      setSending(false);
    }
  };

  const handleQuickAction = (action: string) => {
    if (action === 'Help Me Choose My Size') {
      setShowSizeForm(true);
      return;
    }
    if (action === 'Find Similar Products') {
      fileInputRef.current?.click();
      return;
    }
    void sendMessage(action);
  };

  const handleAddEntireOutfit = (cards: AiProductCard[]) => {
    const valid = cards
      .map((card) => {
        const localMatch = catalogService.getProductBySlug(card.slug);
        const variant = localMatch?.variants.find((v) => v.stockQuantity > 0);
        return localMatch && variant ? { product: localMatch, variant } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (valid.length === 0) return;
    if (!window.confirm(`Add all ${valid.length} outfit pieces to your shopping bag?`)) return;
    for (const item of valid) {
      addItem(item.product, item.variant, 1);
    }
    setCartConfirm(`Added ${valid.length} outfit pieces to your bag.`);
    window.setTimeout(() => setCartConfirm(null), 3200);
  };

  const handleConfirmAddToCart = (card: AiProductCard) => {
    const localMatch = catalogService.getProductBySlug(card.slug);
    if (!localMatch) return;
    const variant = localMatch.variants.find((v) => v.stockQuantity > 0);
    if (!variant) return;
    if (!window.confirm(`Add "${card.name}" (${variant.colorName} / ${variant.size}) to your bag?`)) {
      return;
    }
    addItem(localMatch, variant, 1);
    setCartConfirm(`${card.name} added to bag.`);
    window.setTimeout(() => setCartConfirm(null), 3000);
  };

  const sendFeedback = async (msgId: string, conversationId: string, feedback: 'UP' | 'DOWN') => {
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, feedback } : m)));
    try {
      await fetch(`${siteConfig.apiBaseUrl}/ai/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, feedback }),
      });
    } catch {
      // Ignore
    }
  };

  const renderProductCard = (prod: AiProductCard) => (
    <div key={prod.id} className="flex gap-3 border border-stone bg-white p-2.5">
      <Link
        to={`/product/${prod.slug}`}
        onClick={onClose}
        className="h-22 w-16 shrink-0 overflow-hidden bg-alabaster"
      >
        <EditorialImage
          src={prod.imageUrl}
          alt={prod.name}
          className="h-full w-full object-cover"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-1">
            <p className="truncate text-[9px] tracking-[0.14em] text-espresso uppercase">
              {prod.gender} · {prod.categoryName}
            </p>
            {typeof prod.similarityScore === 'number' && (
              <span className="shrink-0 bg-alabaster px-1.5 py-0.5 text-[9px] font-medium text-navy">
                ~{prod.similarityScore}% match
              </span>
            )}
          </div>
          <Link
            to={`/product/${prod.slug}`}
            onClick={onClose}
            className="block truncate text-xs font-medium text-obsidian hover:text-navy"
          >
            {prod.name}
          </Link>
          <p className="mt-0.5 text-[11px] font-medium text-navy">
            {formatPKR(prod.salePriceCents ?? prod.priceCents)}
          </p>
          <p className="mt-0.5 truncate text-[9px] text-espresso">
            Sizes: {prod.availableSizes.join('/') || 'Out'} · {prod.availableColors.join(', ')}
          </p>
          {prod.matchReason && (
            <p className="mt-0.5 truncate text-[9px] text-gold">{prod.matchReason}</p>
          )}
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <button
            type="button"
            disabled={!prod.inStock}
            onClick={() => handleConfirmAddToCart(prod)}
            className="inline-flex items-center gap-1 bg-navy px-2 py-1 text-[10px] text-white disabled:opacity-40"
          >
            <ShoppingBag className="h-3 w-3" />
            {prod.inStock ? 'Add' : 'Out'}
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(prod.id)}
            aria-label="Save to wishlist"
            className="p-1 text-obsidian"
          >
            <Heart
              className={`h-3.5 w-3.5 ${isWishlisted(prod.id) ? 'fill-navy text-navy' : ''}`}
            />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="ACONFLEX Fashion Assistant"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-obsidian/50"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
            className="relative z-10 flex h-full w-full flex-col bg-white text-obsidian shadow-2xl sm:max-w-lg"
          >
            {/* Midnight Navy Header */}
            <div className="flex items-center justify-between border-b border-gold/30 bg-navy px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-gold" />
                <div>
                  <h2 className="font-display text-sm font-medium tracking-[0.18em] uppercase">
                    ACONFLEX® Fashion Assistant
                  </h2>
                  <p className="text-[10px] tracking-[0.14em] text-gold uppercase">
                    Built-In Personal Stylist · Always Active
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  aria-label="Conversation History"
                  title="History"
                  className="p-1.5 text-white/80 hover:text-gold"
                >
                  <History className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={startNewConversation}
                  aria-label="New Conversation"
                  title="New Chat"
                  className="p-1.5 text-white/80 hover:text-gold"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrefs((v) => !v)}
                  aria-label="AI Preferences"
                  title="Preferences"
                  className="p-1.5 text-white/80 hover:text-gold"
                >
                  <Sliders className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMessages([{ id: 'welcome', role: 'assistant', text: DEFAULT_WELCOME }])}
                  aria-label="Clear conversation"
                  title="Clear conversation"
                  className="p-1.5 text-white/80 hover:text-gold"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close ACONFLEX AI"
                  className="p-1.5 text-white/80 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* History Drawer */}
            {showHistory && (
              <div className="border-b border-stone bg-alabaster p-4 text-xs">
                <div className="flex items-center justify-between">
                  <p className="font-medium tracking-[0.14em] text-navy uppercase">
                    Recent Conversations
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(HISTORY_KEY);
                      setThreads([]);
                    }}
                    className="text-[11px] text-espresso underline"
                  >
                    Clear All
                  </button>
                </div>
                {threads.length === 0 ? (
                  <p className="mt-2 text-espresso">No previous conversations saved.</p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {threads.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSessionId(t.id);
                          setMessages(t.messages);
                          setShowHistory(false);
                        }}
                        className="flex w-full items-center justify-between border border-stone bg-white px-3 py-2 text-left hover:border-navy"
                      >
                        <span className="truncate font-medium text-obsidian">{t.title}</span>
                        <span className="ml-2 shrink-0 text-[10px] text-espresso">{t.updatedAt}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Preferences Panel */}
            {showPrefs && (
              <div className="border-b border-stone bg-alabaster p-4 text-xs">
                <p className="font-medium tracking-[0.14em] text-navy uppercase">
                  Style Preferences (Stored Locally)
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <select
                    value={prefs.gender || ''}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        gender: (e.target.value as 'MEN' | 'WOMEN' | 'UNISEX') || undefined,
                      }))
                    }
                    className="border border-stone bg-white px-2 py-1.5"
                  >
                    <option value="">All Genders</option>
                    <option value="MEN">Men</option>
                    <option value="WOMEN">Women</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Max PKR"
                    value={prefs.budgetPkr ?? ''}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        budgetPkr: e.target.value ? Number(e.target.value) : undefined,
                      }))
                    }
                    className="border border-stone bg-white px-2 py-1.5"
                  />
                  <input
                    placeholder="Fav Colour"
                    value={prefs.favoriteColor ?? ''}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, favoriteColor: e.target.value || undefined }))
                    }
                    className="border border-stone bg-white px-2 py-1.5"
                  />
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(PREFS_KEY);
                      setPrefs({});
                      setShowPrefs(false);
                    }}
                    className="text-espresso underline"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
                      setShowPrefs(false);
                    }}
                    className="bg-navy px-3 py-1 text-white"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}

            {/* Size Advisor Helper */}
            {showSizeForm && (
              <div className="border-b border-stone bg-alabaster p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-medium text-navy uppercase">
                    <Ruler className="h-3.5 w-3.5 text-gold" /> Size Advisor (Private · Not Saved)
                  </span>
                  <button type="button" onClick={() => setShowSizeForm(false)}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="Height (cm)"
                    className="border border-stone bg-white px-2 py-1.5"
                  />
                  <input
                    type="number"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="Weight (kg)"
                    className="border border-stone bg-white px-2 py-1.5"
                  />
                  <select
                    value={preferredFit}
                    onChange={(e) =>
                      setPreferredFit(e.target.value as 'slim' | 'regular' | 'relaxed')
                    }
                    className="border border-stone bg-white px-2 py-1.5"
                  >
                    <option value="slim">Slim Fit</option>
                    <option value="regular">Regular Fit</option>
                    <option value="relaxed">Relaxed Fit</option>
                  </select>
                  <input
                    type="number"
                    value={chestCm}
                    onChange={(e) => setChestCm(e.target.value)}
                    placeholder="Chest cm (opt)"
                    className="border border-stone bg-white px-2 py-1.5"
                  />
                  <input
                    type="number"
                    value={waistCm}
                    onChange={(e) => setWaistCm(e.target.value)}
                    placeholder="Waist cm (opt)"
                    className="border border-stone bg-white px-2 py-1.5"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowSizeForm(false);
                    void sendMessage(
                      `Recommend my size for ${heightCm}cm, ${weightKg}kg, ${preferredFit} fit`,
                      {
                        heightCm: Number(heightCm),
                        weightKg: Number(weightKg),
                        chestCm: chestCm ? Number(chestCm) : undefined,
                        waistCm: waistCm ? Number(waistCm) : undefined,
                        preferredFit,
                      }
                    );
                  }}
                  className="mt-3 w-full bg-navy py-2 text-[11px] font-medium tracking-wider text-white uppercase"
                >
                  Get Size Estimate
                </button>
              </div>
            )}

            {/* Chat Feed */}
            <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-alabaster/40 p-4">
              {!aiEnabled && (
                <div className="border border-stone bg-white p-3 text-xs text-espresso">
                  ACONFLEX AI is currently paused by the store owner. You can continue browsing Men,
                  Women, and Shop All normally.
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {msg.imagePreviewUrl && (
                    <img
                      src={msg.imagePreviewUrl}
                      alt="Uploaded garment"
                      className="mb-2 h-36 w-28 border border-gold/40 object-cover"
                    />
                  )}

                  <div
                    className={`max-w-[90%] px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-navy text-white'
                        : 'border border-stone bg-white text-obsidian'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* Vision Analysis Breakdown */}
                  {msg.analysis && (
                    <div className="mt-2 w-full border border-gold/40 bg-white p-3 text-[11px]">
                      <p className="font-medium tracking-[0.14em] text-navy uppercase">
                        Garment Recognition Breakdown
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-obsidian">
                        <span>
                          <strong>Category:</strong> {msg.analysis.clothingCategory}
                        </span>
                        <span>
                          <strong>Type:</strong> {msg.analysis.garmentType}
                        </span>
                        <span>
                          <strong>Colour:</strong> {msg.analysis.primaryColor}
                        </span>
                        <span>
                          <strong>Pattern:</strong> {msg.analysis.pattern}
                        </span>
                        <span>
                          <strong>Style:</strong> {msg.analysis.style}
                        </span>
                        <span>
                          <strong>Fit:</strong> {msg.analysis.fitAndSilhouette}
                        </span>
                        <span className="col-span-2">
                          <strong>Possible Material (Estimate):</strong> {msg.analysis.possibleMaterial}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[10px] text-espresso">{msg.analysis.materialNote}</p>
                    </div>
                  )}

                  {/* Product Comparison Table */}
                  {msg.comparisonProducts && msg.comparisonProducts.length >= 2 && (
                    <div className="mt-2.5 w-full overflow-x-auto border border-stone bg-white p-3 text-[11px]">
                      <p className="mb-2 font-medium tracking-[0.14em] text-navy uppercase">
                        Side-by-Side Comparison
                      </p>
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-stone text-espresso">
                            <th className="py-1 pr-2">Feature</th>
                            {msg.comparisonProducts.map((cp) => (
                              <th key={cp.id} className="py-1 pr-2 text-obsidian">
                                {cp.name}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone/60">
                          <tr>
                            <td className="py-1 pr-2 text-espresso">Price</td>
                            {msg.comparisonProducts.map((cp) => (
                              <td key={cp.id} className="py-1 pr-2 font-medium text-navy">
                                {formatPKR(cp.salePriceCents ?? cp.priceCents)}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-1 pr-2 text-espresso">Fabric</td>
                            {msg.comparisonProducts.map((cp) => (
                              <td key={cp.id} className="py-1 pr-2">
                                {cp.fabricDetails || cp.subtitle || 'Luxury Atelier'}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-1 pr-2 text-espresso">Sizes</td>
                            {msg.comparisonProducts.map((cp) => (
                              <td key={cp.id} className="py-1 pr-2">
                                {cp.availableSizes.join(', ') || 'Out'}
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* 3-Tier Visual Match Results */}
                  {msg.closestMatches && msg.closestMatches.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2">
                      <p className="text-[10px] font-semibold tracking-[0.14em] text-navy uppercase">
                        Closest Matches
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {msg.closestMatches.map(renderProductCard)}
                      </div>
                    </div>
                  )}

                  {msg.similarAlternatives && msg.similarAlternatives.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2">
                      <p className="text-[10px] font-semibold tracking-[0.14em] text-espresso uppercase">
                        Similar Alternatives
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {msg.similarAlternatives.map(renderProductCard)}
                      </div>
                    </div>
                  )}

                  {msg.styleAlternatives && msg.styleAlternatives.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2">
                      <p className="text-[10px] font-semibold tracking-[0.14em] text-espresso uppercase">
                        Style Alternatives
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {msg.styleAlternatives.map(renderProductCard)}
                      </div>
                    </div>
                  )}

                  {/* Standard Product Recommendations */}
                  {msg.products && msg.products.length > 0 && (
                    <div className="mt-2.5 w-full space-y-2">
                      <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {msg.products.map(renderProductCard)}
                      </div>
                      {msg.products.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => handleAddEntireOutfit(msg.products!)}
                          className="w-full border border-navy bg-alabaster py-2 text-[10px] font-semibold tracking-[0.16em] text-navy uppercase transition-colors hover:bg-navy hover:text-white"
                        >
                          Add All {msg.products.length} Pieces to Bag
                        </button>
                      )}
                    </div>
                  )}

                  {msg.role === 'assistant' && msg.conversationId && (
                    <div className="mt-1 flex gap-2 text-espresso">
                      <button
                        type="button"
                        onClick={() => void sendFeedback(msg.id, msg.conversationId!, 'UP')}
                        className={msg.feedback === 'UP' ? 'text-navy' : 'hover:text-obsidian'}
                        aria-label="Helpful"
                      >
                        <ThumbsUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void sendFeedback(msg.id, msg.conversationId!, 'DOWN')}
                        className={msg.feedback === 'DOWN' ? 'text-navy' : 'hover:text-obsidian'}
                        aria-label="Not helpful"
                      >
                        <ThumbsDown className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="inline-block border border-stone bg-white px-4 py-2 text-xs text-espresso">
                  {uploadProgress || 'ACONFLEX AI is thinking locally...'}
                </div>
              )}
            </div>

            {cartConfirm && (
              <div className="border-t border-gold/40 bg-navy px-4 py-2 text-xs text-white">
                {cartConfirm}
              </div>
            )}

            {/* Pending Image Preview Bar */}
            {pendingImage && (
              <div className="flex items-center justify-between border-t border-gold/40 bg-alabaster px-4 py-2.5 text-xs">
                <div className="flex items-center gap-3">
                  <img
                    src={pendingImage.previewUrl}
                    alt="Preview"
                    className="h-12 w-10 border border-stone object-cover"
                  />
                  <div>
                    <p className="font-medium text-obsidian">{pendingImage.file.name}</p>
                    <p className="text-[10px] text-espresso">Ready for local garment recognition</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingImage(null)}
                    className="p-1.5 text-espresso hover:text-obsidian"
                    title="Remove image"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void submitPendingImage()}
                    disabled={sending}
                    className="bg-navy px-3 py-1.5 text-[11px] font-medium text-white uppercase"
                  >
                    Analyze Look
                  </button>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-stone bg-white px-4 py-2.5">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => handleQuickAction(action)}
                  className="shrink-0 border border-stone bg-alabaster px-3 py-1 text-[10px] tracking-wide text-obsidian transition-colors hover:border-navy hover:bg-navy hover:text-white"
                >
                  {action}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (pendingImage) {
                  void submitPendingImage();
                } else {
                  void sendMessage(input);
                }
              }}
              className="flex items-center gap-2 border-t border-stone bg-white px-4 py-3"
            >
              <label
                className="cursor-pointer p-2 text-obsidian hover:text-gold"
                title="Upload outfit image for Visual Search"
              >
                <Camera className="h-4 w-4" />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    handleSelectImage(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask in English, Urdu, or Roman Urdu..."
                disabled={!aiEnabled}
                className="min-w-0 flex-1 border border-stone bg-alabaster px-3 py-2 text-xs text-obsidian placeholder:text-espresso focus:border-navy focus:outline-none"
              />

              <button
                type="submit"
                disabled={!aiEnabled || sending || (!input.trim() && !pendingImage)}
                aria-label="Send message"
                className="bg-navy p-2.5 text-white transition-colors hover:bg-obsidian disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
