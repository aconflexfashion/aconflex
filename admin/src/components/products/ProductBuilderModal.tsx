import { ArrowLeft, ArrowRight, Eye, Plus, Sparkles, Star, Trash2, Upload, X } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { slugify } from '@fashion-store/shared';
import {
  adminApi,
  type AdminCategory,
  type AdminCollection,
} from '../../services/api';
import { formatPKR } from '../../utils/currency';

const PREDEFINED_COLORS = [
  { name: 'Black', hex: '#171717' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Beige', hex: '#D6C6AD' },
  { name: 'Cream', hex: '#F3EEE6' },
  { name: 'Brown', hex: '#5C4033' },
  { name: 'Navy Blue', hex: '#1B2A4A' },
  { name: 'Sky Blue', hex: '#87CEEB' },
  { name: 'Grey', hex: '#858585' },
  { name: 'Olive Green', hex: '#556B2F' },
  { name: 'Maroon', hex: '#5D1A22' },
];

const ALPHA_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
const NUMERIC_SIZES = ['46', '48', '50', '52', '54'];

interface SelectedColor {
  name: string;
  hex: string;
}

interface ImageDraft {
  url: string;
  colorName: string;
  isPrimary: boolean;
}

interface VariantDraft {
  sku: string;
  barcode: string;
  size: string;
  colorName: string;
  colorHex: string;
  pricePkr: string;
  salePricePkr: string;
  stockQuantity: number;
  isActive: boolean;
}

type TabKey = 'basic' | 'images' | 'colors' | 'sizes' | 'variants' | 'pricing' | 'details' | 'seo';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'basic', label: '1. Basic Info' },
  { key: 'images', label: '2. Images' },
  { key: 'colors', label: '3. Colours' },
  { key: 'sizes', label: '4. Sizes' },
  { key: 'variants', label: '5. Variants' },
  { key: 'pricing', label: '6. Pricing' },
  { key: 'details', label: '7. Details' },
  { key: 'seo', label: '8. SEO & Google' },
];

export function ProductBuilderModal({
  categories,
  collections,
  onClose,
  onSaved,
}: {
  categories: AdminCategory[];
  collections: AdminCollection[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [easyMode, setEasyMode] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('basic');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // A. Basic Info
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [gender, setGender] = useState<'MEN' | 'WOMEN' | 'UNISEX'>('MEN');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const [brand, setBrand] = useState('ACONFLEX');
  const [productType, setProductType] = useState('');
  const [skuPrefix, setSkuPrefix] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);

  // B. Images
  const [images, setImages] = useState<ImageDraft[]>([]);

  // C. Colours
  const [colorSearch, setColorSearch] = useState('');
  const [selectedColors, setSelectedColors] = useState<SelectedColor[]>([
    { name: 'Black', hex: '#171717' },
  ]);
  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#D6C6AD');

  // D. Sizes
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['S', 'M', 'L']);
  const [customSize, setCustomSize] = useState('');

  // E. Variants
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [bulkStock, setBulkStock] = useState('10');
  const [bulkPricePkr, setBulkPricePkr] = useState('');

  // F. Pricing
  const [pricePkr, setPricePkr] = useState('15000');
  const [salePricePkr, setSalePricePkr] = useState('');
  const [costPricePkr, setCostPricePkr] = useState('');
  const [saleStartsAt, setSaleStartsAt] = useState('');
  const [saleEndsAt, setSaleEndsAt] = useState('');

  // G. Additional Info & SEO
  const [fabricDetails, setFabricDetails] = useState('');
  const [fitType, setFitType] = useState('');
  const [pattern, setPattern] = useState('');
  const [season, setSeason] = useState('');
  const [countryOfOrigin, setCountryOfOrigin] = useState('');
  const [weightGrams, setWeightGrams] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [careInstructions, setCareInstructions] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [searchKeywords, setSearchKeywords] = useState('');

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugEdited) setSlug(slugify(val));
  };

  const handleFilesUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const files = Array.from(fileList);
      const res = await adminApi.uploadMultipleImages(files);
      setImages((prev) => [
        ...prev,
        ...res.urls.map((url, idx) => ({
          url,
          colorName: '',
          isPrimary: prev.length === 0 && idx === 0,
        })),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    void handleFilesUpload(e.dataTransfer.files);
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(idx, 1);
    if (moved) copy.splice(target, 0, moved);
    setImages(copy);
  };

  const toggleColor = (c: SelectedColor) => {
    setSelectedColors((prev) =>
      prev.some((x) => x.name.toLowerCase() === c.name.toLowerCase())
        ? prev.filter((x) => x.name.toLowerCase() !== c.name.toLowerCase())
        : [...prev, c]
    );
  };

  const addCustomColor = () => {
    const trimmed = customColorName.trim();
    if (!trimmed) return;
    if (!selectedColors.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setSelectedColors((prev) => [...prev, { name: trimmed, hex: customColorHex }]);
    }
    setCustomColorName('');
  };

  const toggleSize = (s: string) => {
    setSelectedSizes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const addCustomSize = () => {
    const trimmed = customSize.trim().toUpperCase();
    if (!trimmed) return;
    if (!selectedSizes.includes(trimmed)) setSelectedSizes((prev) => [...prev, trimmed]);
    setCustomSize('');
  };

  const generateCombinations = () => {
    const prefix = (skuPrefix || `ACX-${gender.slice(0, 1)}-${Date.now().toString().slice(-4)}`).toUpperCase();
    const generated: VariantDraft[] = [];

    for (const c of selectedColors) {
      for (const s of selectedSizes) {
        const sku = `${prefix}-${c.name.slice(0, 3).toUpperCase()}-${s}`;
        const existing = variants.find((v) => v.colorName === c.name && v.size === s);
        generated.push(
          existing ?? {
            sku,
            barcode: '',
            size: s,
            colorName: c.name,
            colorHex: c.hex,
            pricePkr: '',
            salePricePkr: '',
            stockQuantity: Number(bulkStock) || 0,
            isActive: true,
          }
        );
      }
    }
    setVariants(generated);
  };

  const applyBulkToVariants = () => {
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        stockQuantity: bulkStock !== '' ? Math.max(0, Number(bulkStock)) : v.stockQuantity,
        pricePkr: bulkPricePkr !== '' ? bulkPricePkr : v.pricePkr,
      }))
    );
  };

  const regularPriceNum = Number(pricePkr) || 0;
  const salePriceNum = Number(salePricePkr) || 0;
  const costPriceNum = Number(costPricePkr) || 0;
  const discountPct =
    salePriceNum > 0 && salePriceNum < regularPriceNum
      ? Math.round(((regularPriceNum - salePriceNum) / regularPriceNum) * 100)
      : 0;
  const effectiveSell = salePriceNum > 0 ? salePriceNum : regularPriceNum;
  const profitMarginPct =
    costPriceNum > 0 && effectiveSell > 0
      ? Math.round(((effectiveSell - costPriceNum) / effectiveSell) * 100)
      : null;

  const totalStock = variants.reduce((sum, v) => sum + (v.isActive ? v.stockQuantity : 0), 0);

  const handleSubmit = async (publishStatus: 'DRAFT' | 'ACTIVE') => {
    setError(null);
    if (!name.trim()) {
      setError('Product name is required.');
      setActiveTab('basic');
      return;
    }
    if (!categoryId) {
      setError('Select a category.');
      setActiveTab('basic');
      return;
    }
    if (regularPriceNum <= 0) {
      setError('Enter a valid regular price in PKR.');
      setActiveTab('pricing');
      return;
    }
    let finalVariants = variants;
    if (finalVariants.length === 0 && selectedColors.length > 0 && selectedSizes.length > 0) {
      const baseSku = (skuPrefix.trim() || slugify(name || 'ACX')).toUpperCase().slice(0, 14);
      const stockNum = Math.max(0, Number(bulkStock) || 10);
      finalVariants = selectedColors.flatMap((c) =>
        selectedSizes.map((s) => ({
          sku: `${baseSku}-${c.name.replace(/\s+/g, '').slice(0, 4).toUpperCase()}-${s.toUpperCase()}`,
          barcode: '',
          size: s,
          colorName: c.name,
          colorHex: c.hex,
          pricePkr: '',
          salePricePkr: '',
          stockQuantity: stockNum,
          isActive: true,
        }))
      );
      setVariants(finalVariants);
    }

    if (finalVariants.length === 0) {
      setError('Select at least one Colour and one Size.');
      return;
    }

    const skuSet = new Set<string>();
    for (const v of finalVariants) {
      if (skuSet.has(v.sku.trim())) {
        setError(`Duplicate variant SKU detected: ${v.sku}`);
        setActiveTab('variants');
        return;
      }
      skuSet.add(v.sku.trim());
    }

    setSaving(true);
    try {
      const hasSale = salePriceNum > 0 && salePriceNum < regularPriceNum;
      await adminApi.createProduct({
        name: name.trim(),
        slug: slug.trim() || undefined,
        skuPrefix: skuPrefix.trim() || undefined,
        brand: brand.trim() || 'ACONFLEX',
        productType: productType.trim() || undefined,
        subtitle: subtitle.trim() || undefined,
        description: description.trim() || undefined,
        fabricDetails: fabricDetails.trim() || undefined,
        fitType: fitType.trim() || undefined,
        pattern: pattern.trim() || undefined,
        season: season.trim() || undefined,
        countryOfOrigin: countryOfOrigin.trim() || undefined,
        weightGrams: weightGrams ? Number(weightGrams) : null,
        dimensions: dimensions.trim() || undefined,
        careInstructions: careInstructions.trim() || undefined,
        gender,
        categoryId,
        priceCents: Math.round((hasSale ? salePriceNum : regularPriceNum) * 100),
        compareAtPriceCents: hasSale ? Math.round(regularPriceNum * 100) : null,
        costCents: costPriceNum > 0 ? Math.round(costPriceNum * 100) : null,
        saleStartsAt: saleStartsAt || null,
        saleEndsAt: saleEndsAt || null,
        status: publishStatus,
        isFeatured,
        isNewArrival,
        isBestSeller,
        metaTitle: metaTitle.trim() || undefined,
        metaDescription: metaDescription.trim() || undefined,
        searchKeywords: searchKeywords.trim() || undefined,
        collectionIds: selectedCollections,
        images: images.map((img, idx) => ({
          url: img.url,
          colorName: img.colorName || null,
          isPrimary: img.isPrimary || idx === 0,
          sortOrder: idx,
        })),
        variants: finalVariants.map((v) => ({
          sku: v.sku.trim(),
          barcode: v.barcode.trim() || null,
          size: v.size,
          colorName: v.colorName,
          colorHex: v.colorHex,
          priceCents: v.pricePkr ? Math.round(Number(v.pricePkr) * 100) : null,
          salePriceCents: v.salePricePkr ? Math.round(Number(v.salePricePkr) * 100) : null,
          stockQuantity: v.stockQuantity,
          isActive: v.isActive,
        })),
      });

      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col rounded-lg border border-border-subtle bg-obsidian-surface text-pearl shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-pearl">Add New Product</h2>
            <p className="text-[11px] text-zinc-muted">
              {easyMode
                ? 'Quick 1-page setup for beginners (auto-generates variants)'
                : `Advanced 8-tab builder · Total Stock: ${totalStock}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded border border-border-subtle bg-charcoal p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setEasyMode(true)}
                className={`rounded px-2.5 py-1 font-medium ${
                  easyMode ? 'bg-champagne text-charcoal' : 'text-zinc-muted hover:text-pearl'
                }`}
              >
                Easy Mode
              </button>
              <button
                type="button"
                onClick={() => setEasyMode(false)}
                className={`rounded px-2.5 py-1 font-medium ${
                  !easyMode ? 'bg-champagne text-charcoal' : 'text-zinc-muted hover:text-pearl'
                }`}
              >
                Advanced (8 Tabs)
              </button>
            </div>
            <button type="button" onClick={onClose} aria-label="Close builder" className="text-zinc-muted hover:text-pearl">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Tabs (Advanced Mode Only) */}
        {!easyMode && (
          <div className="flex gap-1 overflow-x-auto border-b border-border-subtle bg-charcoal px-4 py-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`shrink-0 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === t.key
                    ? 'bg-champagne text-charcoal'
                    : 'text-zinc-muted hover:text-pearl'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Live Product Summary Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-charcoal/70 px-5 py-2 text-[11px] text-zinc-muted">
          <span>
            <strong className="text-pearl">{gender}</strong> · {name || 'New Product'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span>{images.length} Images</span>
            <span>{selectedColors.length} Colours</span>
            <span>{selectedSizes.length} Sizes</span>
            <span>{variants.length} Variants</span>
            <span className="text-champagne">{totalStock} Total Stock</span>
          </div>
        </div>

        {error && (
          <div className="mx-5 mt-4 rounded border border-red-900/50 bg-red-950/30 px-4 py-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 text-xs">
          {easyMode ? (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-zinc-muted">Product Name *</label>
                  <input
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Tailored Midnight Wool Blazer"
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
                <div>
                  <label className="block text-zinc-muted">For *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'MEN' | 'WOMEN' | 'UNISEX')}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  >
                    <option value="MEN">Men</option>
                    <option value="WOMEN">Women</option>
                    <option value="UNISEX">Unisex</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-zinc-muted">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.gender})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-muted">Price (PKR) *</label>
                  <input
                    type="number"
                    min="1"
                    value={pricePkr}
                    onChange={(e) => setPricePkr(e.target.value)}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
                <div>
                  <label className="block text-zinc-muted">Sale Price (Optional)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Leave blank if no sale"
                    value={salePricePkr}
                    onChange={(e) => setSalePricePkr(e.target.value)}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
                <div>
                  <label className="block text-zinc-muted">Stock Per Size</label>
                  <input
                    type="number"
                    min="0"
                    value={bulkStock}
                    onChange={(e) => setBulkStock(e.target.value)}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-zinc-muted">Select Colours</p>
                  <div className="flex flex-wrap gap-1.5">
                    {PREDEFINED_COLORS.map((col) => {
                      const active = selectedColors.some((c) => c.name === col.name);
                      return (
                        <button
                          key={col.name}
                          type="button"
                          onClick={() =>
                            setSelectedColors((prev) =>
                              active
                                ? prev.filter((c) => c.name !== col.name)
                                : [...prev, col]
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] ${
                            active
                              ? 'border-champagne bg-champagne/15 text-pearl'
                              : 'border-border-subtle bg-charcoal text-zinc-muted'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-white/30"
                            style={{ backgroundColor: col.hex }}
                          />
                          {col.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-zinc-muted">Select Sizes</p>
                  <div className="flex flex-wrap gap-1.5">
                    {[...ALPHA_SIZES, ...NUMERIC_SIZES].map((s) => {
                      const active = selectedSizes.includes(s);
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() =>
                            setSelectedSizes((prev) =>
                              active ? prev.filter((x) => x !== s) : [...prev, s]
                            )
                          }
                          className={`rounded border px-2.5 py-1 text-[11px] ${
                            active
                              ? 'border-champagne bg-champagne text-charcoal font-medium'
                              : 'border-border-subtle bg-charcoal text-zinc-muted'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-zinc-muted">Product Photos</label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded border border-dashed border-border-subtle bg-charcoal p-4 text-zinc-muted hover:border-champagne hover:text-pearl">
                  <Upload className="h-4 w-4 text-champagne" />
                  <span>{uploading ? 'Uploading...' : 'Click to upload JPEG, PNG, or WebP images'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void handleFilesUpload(e.target.files)}
                  />
                </label>
                {images.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {images.map((img, i) => (
                      <div key={img.url + i} className="relative h-16 w-14 overflow-hidden rounded border border-border-subtle">
                        <img src={img.url} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-0.5 right-0.5 rounded bg-black/70 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-zinc-muted">Short Description (Optional)</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe fabric, fit, and styling..."
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
            </div>
          ) : (
            <>
          {activeTab === 'basic' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-zinc-muted">Product Name *</label>
                <input
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div>
                <label className="block text-zinc-muted">Slug (Auto / Editable)</label>
                <input
                  value={slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(e.target.value);
                  }}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div>
                <label className="block text-zinc-muted">Gender *</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'MEN' | 'WOMEN' | 'UNISEX')}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                >
                  <option value="MEN">Men</option>
                  <option value="WOMEN">Women</option>
                  <option value="UNISEX">Unisex</option>
                </select>
              </div>
              <div>
                <label className="block text-zinc-muted">Category *</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      [{cat.gender}] {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-zinc-muted">Brand</label>
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div>
                <label className="block text-zinc-muted">Product Type / SKU Prefix</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    placeholder="e.g. Overcoat"
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                  <input
                    placeholder="SKU Prefix (ACX-...)"
                    value={skuPrefix}
                    onChange={(e) => setSkuPrefix(e.target.value)}
                    className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-zinc-muted">Short Description</label>
                <input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-zinc-muted">Full Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div className="flex flex-wrap gap-5 sm:col-span-2">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={isNewArrival} onChange={(e) => setIsNewArrival(e.target.checked)} />
                  New Arrival
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} />
                  Bestseller
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                  Featured
                </label>
              </div>
              {collections.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="block text-zinc-muted">Collections</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {collections.map((col) => {
                      const active = selectedCollections.includes(col.id);
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() =>
                            setSelectedCollections((prev) =>
                              active ? prev.filter((id) => id !== col.id) : [...prev, col.id]
                            )
                          }
                          className={`rounded border px-3 py-1 ${
                            active
                              ? 'border-champagne bg-champagne/15 text-champagne'
                              : 'border-border-subtle text-zinc-muted'
                          }`}
                        >
                          [{col.gender}] {col.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'images' && (
            <div className="space-y-5">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border-subtle bg-charcoal p-8 text-center"
              >
                <Upload className="mb-3 h-7 w-7 text-champagne" />
                <p className="text-sm text-pearl">
                  {uploading ? 'Uploading images...' : 'Drag & drop multiple product images here'}
                </p>
                <p className="mt-1 text-[11px] text-zinc-muted">
                  JPEG, PNG, WebP · Max 8MB per image
                </p>
                <label className="mt-4 cursor-pointer rounded bg-champagne px-4 py-2 text-xs font-semibold text-charcoal">
                  Select Files from Computer
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void handleFilesUpload(e.target.files)}
                  />
                </label>
              </div>

              {images.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-4">
                  {images.map((img, idx) => (
                    <div
                      key={img.url + idx}
                      className="space-y-2 rounded border border-border-subtle bg-charcoal p-2.5"
                    >
                      <div className="relative aspect-[3/4] overflow-hidden bg-obsidian-elevated">
                        <img src={img.url} alt="" className="h-full w-full object-cover" />
                        {img.isPrimary && (
                          <span className="absolute top-2 left-2 rounded bg-champagne px-1.5 py-0.5 text-[10px] font-semibold text-charcoal">
                            MAIN
                          </span>
                        )}
                      </div>

                      <select
                        value={img.colorName}
                        onChange={(e) =>
                          setImages((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, colorName: e.target.value } : item
                            )
                          )
                        }
                        className="w-full rounded border border-border-subtle bg-obsidian-surface px-2 py-1 text-[11px] text-pearl"
                      >
                        <option value="">All Colours</option>
                        {selectedColors.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center justify-between">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            disabled={idx === 0}
                            className="rounded border border-border-subtle p-1 disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === images.length - 1}
                            className="rounded border border-border-subtle p-1 disabled:opacity-30"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) =>
                              prev.map((item, i) => ({ ...item, isPrimary: i === idx }))
                            )
                          }
                          title="Set as Main Image"
                          className="text-champagne"
                        >
                          <Star className={`h-3.5 w-3.5 ${img.isPrimary ? 'fill-champagne' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-zinc-muted hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'colors' && (
            <div className="space-y-5">
              <input
                placeholder="Search colours..."
                value={colorSearch}
                onChange={(e) => setColorSearch(e.target.value)}
                className="w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl sm:w-72"
              />

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {PREDEFINED_COLORS.filter((c) =>
                  c.name.toLowerCase().includes(colorSearch.toLowerCase())
                ).map((c) => {
                  const active = selectedColors.some(
                    (x) => x.name.toLowerCase() === c.name.toLowerCase()
                  );
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => toggleColor(c)}
                      className={`flex items-center gap-2.5 rounded border px-3 py-2 text-left ${
                        active
                          ? 'border-champagne bg-champagne/15 text-pearl'
                          : 'border-border-subtle text-zinc-muted'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="truncate">{c.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-border-subtle pt-4">
                <p className="mb-2 text-zinc-muted">Add Custom Colour</p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    placeholder="Colour Name (e.g. Sand)"
                    value={customColorName}
                    onChange={(e) => setCustomColorName(e.target.value)}
                    className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                  <input
                    type="color"
                    value={customColorHex}
                    onChange={(e) => setCustomColorHex(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-border-subtle bg-charcoal"
                  />
                  <button
                    type="button"
                    onClick={addCustomColor}
                    className="inline-flex items-center gap-1 rounded bg-champagne px-3 py-2 font-semibold text-charcoal"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Colour
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sizes' && (
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-zinc-muted">Standard Alpha Sizes</p>
                <div className="flex flex-wrap gap-2">
                  {ALPHA_SIZES.map((s) => {
                    const active = selectedSizes.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSize(s)}
                        className={`rounded border px-4 py-2 ${
                          active
                            ? 'border-champagne bg-champagne text-charcoal font-semibold'
                            : 'border-border-subtle text-zinc-muted'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-zinc-muted">Tailoring / Numeric Sizes</p>
                <div className="flex flex-wrap gap-2">
                  {NUMERIC_SIZES.map((s) => {
                    const active = selectedSizes.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSize(s)}
                        className={`rounded border px-4 py-2 ${
                          active
                            ? 'border-champagne bg-champagne text-charcoal font-semibold'
                            : 'border-border-subtle text-zinc-muted'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-border-subtle pt-4">
                <input
                  placeholder="Custom Size (e.g. 32W)"
                  value={customSize}
                  onChange={(e) => setCustomSize(e.target.value)}
                  className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
                <button
                  type="button"
                  onClick={addCustomSize}
                  className="rounded bg-champagne px-4 py-2 font-semibold text-charcoal"
                >
                  Add Size
                </button>
              </div>
            </div>
          )}

          {activeTab === 'variants' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-border-subtle bg-charcoal p-4">
                <div>
                  <p className="font-medium text-pearl">
                    {selectedColors.length} Colours × {selectedSizes.length} Sizes
                  </p>
                  <p className="text-[11px] text-zinc-muted">
                    Generate combinations automatically and customize SKU, stock, or price.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={generateCombinations}
                  className="inline-flex items-center gap-1.5 rounded bg-champagne px-4 py-2 font-semibold text-charcoal"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Combinations
                </button>
              </div>

              {variants.length > 0 && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      placeholder="Bulk Stock"
                      value={bulkStock}
                      onChange={(e) => setBulkStock(e.target.value)}
                      className="w-28 rounded border border-border-subtle bg-charcoal px-3 py-1.5 text-pearl"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Bulk Price (PKR)"
                      value={bulkPricePkr}
                      onChange={(e) => setBulkPricePkr(e.target.value)}
                      className="w-36 rounded border border-border-subtle bg-charcoal px-3 py-1.5 text-pearl"
                    />
                    <button
                      type="button"
                      onClick={applyBulkToVariants}
                      className="rounded border border-champagne px-3 py-1.5 text-champagne"
                    >
                      Apply to All
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded border border-border-subtle">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border-subtle bg-charcoal text-zinc-muted uppercase">
                        <tr>
                          <th className="px-3 py-2">Variant</th>
                          <th className="px-3 py-2">SKU</th>
                          <th className="px-3 py-2">Stock</th>
                          <th className="px-3 py-2">Price Override</th>
                          <th className="px-3 py-2">Active</th>
                          <th className="px-3 py-2 text-right">Remove</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {variants.map((v, idx) => (
                          <tr key={`${v.colorName}-${v.size}-${idx}`}>
                            <td className="px-3 py-2">
                              <span className="inline-flex items-center gap-1.5 text-pearl">
                                <span
                                  className="h-3 w-3 rounded-full border border-white/20"
                                  style={{ backgroundColor: v.colorHex }}
                                />
                                {v.colorName} / {v.size}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                value={v.sku}
                                onChange={(e) =>
                                  setVariants((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, sku: e.target.value } : item
                                    )
                                  )
                                }
                                className="w-36 rounded border border-border-subtle bg-charcoal px-2 py-1 text-pearl"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min="0"
                                value={v.stockQuantity}
                                onChange={(e) =>
                                  setVariants((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? { ...item, stockQuantity: Math.max(0, Number(e.target.value)) }
                                        : item
                                    )
                                  )
                                }
                                className="w-20 rounded border border-border-subtle bg-charcoal px-2 py-1 text-pearl"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min="0"
                                placeholder="Default"
                                value={v.pricePkr}
                                onChange={(e) =>
                                  setVariants((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, pricePkr: e.target.value } : item
                                    )
                                  )
                                }
                                className="w-24 rounded border border-border-subtle bg-charcoal px-2 py-1 text-pearl"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="checkbox"
                                checked={v.isActive}
                                onChange={(e) =>
                                  setVariants((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, isActive: e.target.checked } : item
                                    )
                                  )
                                }
                              />
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setVariants((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="text-zinc-muted hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'pricing' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-zinc-muted">Regular Price (PKR) *</label>
                <input
                  type="number"
                  min="1"
                  value={pricePkr}
                  onChange={(e) => setPricePkr(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div>
                <label className="block text-zinc-muted">
                  Sale Price (PKR) {discountPct > 0 ? `(${discountPct}% OFF)` : ''}
                </label>
                <input
                  type="number"
                  min="0"
                  value={salePricePkr}
                  onChange={(e) => setSalePricePkr(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div>
                <label className="block text-zinc-muted">
                  Cost Price (PKR · Admin Only){' '}
                  {profitMarginPct != null ? `· Margin: ${profitMarginPct}%` : ''}
                </label>
                <input
                  type="number"
                  min="0"
                  value={costPricePkr}
                  onChange={(e) => setCostPricePkr(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-zinc-muted">Sale Starts</label>
                  <input
                    type="date"
                    value={saleStartsAt}
                    onChange={(e) => setSaleStartsAt(e.target.value)}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
                <div>
                  <label className="block text-zinc-muted">Sale Ends</label>
                  <input
                    type="date"
                    value={saleEndsAt}
                    onChange={(e) => setSaleEndsAt(e.target.value)}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'details' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-zinc-muted">Fabric / Material</label>
                <input
                  value={fabricDetails}
                  onChange={(e) => setFabricDetails(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div>
                <label className="block text-zinc-muted">Fit Type</label>
                <input
                  placeholder="e.g. Tailored, Relaxed"
                  value={fitType}
                  onChange={(e) => setFitType(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
              <div>
                <label className="block text-zinc-muted">Pattern &amp; Season</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    placeholder="Pattern"
                    value={pattern}
                    onChange={(e) => setPattern(e.target.value)}
                    className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                  <input
                    placeholder="Season"
                    value={season}
                    onChange={(e) => setSeason(e.target.value)}
                    className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-zinc-muted">Origin, Weight (g) &amp; Dimensions</label>
                <div className="mt-1 grid grid-cols-3 gap-2">
                  <input
                    placeholder="Origin"
                    value={countryOfOrigin}
                    onChange={(e) => setCountryOfOrigin(e.target.value)}
                    className="rounded border border-border-subtle bg-charcoal px-2 py-2 text-pearl"
                  />
                  <input
                    type="number"
                    placeholder="Weight (g)"
                    value={weightGrams}
                    onChange={(e) => setWeightGrams(e.target.value)}
                    className="rounded border border-border-subtle bg-charcoal px-2 py-2 text-pearl"
                  />
                  <input
                    placeholder="Dimensions"
                    value={dimensions}
                    onChange={(e) => setDimensions(e.target.value)}
                    className="rounded border border-border-subtle bg-charcoal px-2 py-2 text-pearl"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-zinc-muted">Care Instructions</label>
                <input
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>
            </div>
          )}

          {activeTab === 'seo' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-zinc-muted">
                    <label>SEO Title (Recommended 50–60 chars)</label>
                    <span className={metaTitle.length > 60 ? 'text-amber-300' : 'text-champagne'}>
                      {metaTitle.length}/60
                    </span>
                  </div>
                  <input
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder={`${name || 'Product Name'} | ACONFLEX`}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
                <div>
                  <label className="block text-zinc-muted">Search &amp; SEO Keywords</label>
                  <input
                    value={searchKeywords}
                    onChange={(e) => setSearchKeywords(e.target.value)}
                    placeholder="cashmere overcoat, men winter coat, luxury blazer Pakistan"
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
                <div className="sm:col-span-2">
                  <div className="flex justify-between text-zinc-muted">
                    <label>SEO Meta Description (Recommended 120–160 chars)</label>
                    <span
                      className={metaDescription.length > 160 ? 'text-amber-300' : 'text-champagne'}
                    >
                      {metaDescription.length}/160
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="Concise luxury summary with fabric, occasion, and PKR delivery value."
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
              </div>

              {/* Live Google Search Snippet Preview */}
              <div className="rounded border border-border-subtle bg-charcoal p-4">
                <p className="text-[10px] tracking-wider text-champagne uppercase">
                  Google Search Snippet Preview
                </p>
                <p className="mt-2 text-[11px] text-emerald-400">
                  https://aconflex.com/product/{slug || 'product-slug'}
                </p>
                <p className="mt-0.5 text-sm font-medium text-sky-300">
                  {metaTitle || `${name || 'ACONFLEX Tailored Piece'} | ACONFLEX`}
                </p>
                <p className="mt-1 text-xs text-zinc-muted">
                  {metaDescription ||
                    description ||
                    'Shop luxury Men’s and Women’s tailoring at ACONFLEX with nationwide PKR delivery.'}
                </p>
              </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* Footer Actions: Step Nav, Preview, Save Draft, Publish */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-5 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={activeTab === TABS[0]!.key}
              onClick={() => {
                const idx = TABS.findIndex((t) => t.key === activeTab);
                if (idx > 0) setActiveTab(TABS[idx - 1]!.key);
              }}
              className="inline-flex items-center gap-1 rounded border border-border-subtle px-3 py-2 text-xs text-pearl hover:border-champagne disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={activeTab === TABS[TABS.length - 1]!.key}
              onClick={() => {
                const idx = TABS.findIndex((t) => t.key === activeTab);
                if (idx < TABS.length - 1) setActiveTab(TABS[idx + 1]!.key);
              }}
              className="inline-flex items-center gap-1 rounded border border-border-subtle px-3 py-2 text-xs text-pearl hover:border-champagne disabled:opacity-40"
            >
              Next <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded border border-border-subtle px-3 py-2 text-xs text-pearl hover:border-champagne"
            >
              <Eye className="h-3.5 w-3.5" />
              {previewOpen ? 'Hide' : 'Preview'}
            </button>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSubmit('DRAFT')}
              className="rounded border border-border-subtle px-4 py-2 text-xs text-pearl hover:border-champagne disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSubmit('ACTIVE')}
              className="rounded bg-champagne px-5 py-2 text-xs font-semibold text-charcoal disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Publish Product'}
            </button>
          </div>
        </div>

        {previewOpen && (
          <div className="border-t border-champagne/40 bg-charcoal p-4 text-xs">
            <p className="text-champagne uppercase">Storefront Card Preview</p>
            <p className="mt-1 font-medium text-pearl">
              [{gender}] {name || 'Untitled Product'} —{' '}
              {formatPKR(Math.round((effectiveSell || 0) * 100))}
            </p>
            <p className="text-zinc-muted">
              {selectedColors.length} colours · {selectedSizes.length} sizes · {variants.length}{' '}
              variants · {totalStock} total stock
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
