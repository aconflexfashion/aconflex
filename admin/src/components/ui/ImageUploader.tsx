import { ArrowLeft, ArrowRight, FolderOpen, ImagePlus, Loader2, Star, Trash2, Upload, X } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { adminApi, type AdminMediaAsset } from '../../services/api';

interface MediaPickerModalProps {
  multiple?: boolean;
  onSelect: (urls: string[]) => void;
  onClose: () => void;
}

export function MediaPickerModal({ multiple = false, onSelect, onClose }: MediaPickerModalProps) {
  const [assets, setAssets] = useState<AdminMediaAsset[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (q = search) => {
    setLoading(true);
    try {
      const res = await adminApi.getMedia({ search: q });
      setAssets(res.assets);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Media Library');
    } finally {
      setLoading(false);
    }
  };

  useState(() => {
    void load('');
  });

  const toggle = (url: string) => {
    if (!multiple) {
      onSelect([url]);
      onClose();
      return;
    }
    setSelected((prev) => (prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-lg border border-border-subtle bg-obsidian-surface text-pearl shadow-2xl">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-pearl">Select from Media Library</h3>
            <p className="text-[11px] text-zinc-muted">
              Choose previously uploaded images without re-uploading
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-muted hover:text-pearl">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-border-subtle px-5 py-2.5">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              void load(e.target.value);
            }}
            placeholder="Search filename or alt text..."
            className="w-full rounded border border-border-subtle bg-charcoal px-3 py-1.5 text-xs text-pearl"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {error && <p className="mb-3 text-xs text-red-400">{error}</p>}
          {loading ? (
            <p className="py-10 text-center text-xs text-zinc-muted">Loading library...</p>
          ) : assets.length === 0 ? (
            <p className="py-10 text-center text-xs text-zinc-muted">
              No uploaded images in Media Library yet. Upload an image first.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {assets.map((asset) => {
                const isSel = selected.includes(asset.url);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => toggle(asset.url)}
                    className={`group relative overflow-hidden rounded border text-left transition-all ${
                      isSel
                        ? 'border-champagne ring-2 ring-champagne/50'
                        : 'border-border-subtle hover:border-champagne/60'
                    }`}
                  >
                    <div className="aspect-square bg-charcoal">
                      <img
                        src={asset.url}
                        alt={asset.altText || asset.originalName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="truncate px-2 py-1 text-[10px] text-zinc-muted">
                      {asset.originalName}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {multiple && (
          <div className="flex items-center justify-between border-t border-border-subtle px-5 py-3">
            <span className="text-xs text-zinc-muted">{selected.length} selected</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-border-subtle px-3 py-1.5 text-xs text-zinc-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={selected.length === 0}
                onClick={() => {
                  onSelect(selected);
                  onClose();
                }}
                className="rounded bg-champagne px-4 py-1.5 text-xs font-medium text-charcoal disabled:opacity-40"
              >
                Use Selected
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface SingleImageUploaderProps {
  label: string;
  value: string | null | undefined;
  onChange: (url: string) => void;
  folder?: string;
  guidance?: string;
}

export function SingleImageUploader({
  label,
  value,
  onChange,
  folder = 'general',
  guidance = 'JPG, PNG, or WebP (max 8MB)',
}: SingleImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, JPEG, PNG, and WebP files are allowed.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('File size must be under 8MB.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const res = await adminApi.uploadImage(file, folder);
      onChange(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-pearl">{label}</label>
        <span className="text-[10px] text-zinc-muted">{guidance}</span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`rounded-md border border-dashed p-3 transition-colors ${
          dragging
            ? 'border-champagne bg-champagne/10'
            : 'border-border-subtle bg-charcoal/60'
        }`}
      >
        {value ? (
          <div className="flex items-center gap-3">
            <img
              src={value}
              alt={label}
              className="h-20 w-20 shrink-0 rounded border border-border-subtle object-cover"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-2.5 py-1.5 text-xs text-pearl hover:border-champagne"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                Replace
              </button>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-2.5 py-1.5 text-xs text-champagne hover:border-champagne"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Media Library
              </button>
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 rounded border border-red-900/50 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-3 text-center">
            <ImagePlus className="mb-1.5 h-6 w-6 text-champagne/80" />
            <p className="text-xs text-zinc-muted">Drag &amp; drop image here, or</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded bg-champagne px-3 py-1.5 text-xs font-medium text-charcoal hover:opacity-90"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {uploading ? 'Uploading...' : 'Browse Computer'}
              </button>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
              >
                <FolderOpen className="h-3.5 w-3.5 text-champagne" />
                Media Library
              </button>
            </div>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = '';
        }}
      />

      {error && <p className="text-xs text-red-400">{error}</p>}

      {pickerOpen && (
        <MediaPickerModal
          onSelect={(urls) => {
            if (urls[0]) onChange(urls[0]);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}

interface MultiImageUploaderProps {
  label: string;
  values: string[];
  onChange: (urls: string[]) => void;
  folder?: string;
  guidance?: string;
}

export function MultiImageUploader({
  label,
  values,
  onChange,
  folder = 'products',
  guidance = 'Drag & drop or upload up to 10 images (JPG, PNG, WebP · max 8MB each)',
}: MultiImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList) => {
    const files = Array.from(fileList).filter((f) =>
      ['image/jpeg', 'image/png', 'image/webp'].includes(f.type)
    );
    if (files.length === 0) {
      setError('Only JPG, JPEG, PNG, and WebP images are supported.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const res = await adminApi.uploadMultipleImages(files, folder);
      onChange([...values, ...res.urls]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= values.length) return;
    const copy = [...values];
    [copy[idx], copy[target]] = [copy[target]!, copy[idx]!];
    onChange(copy);
  };

  const setPrimary = (idx: number) => {
    if (idx === 0) return;
    const copy = [...values];
    const [picked] = copy.splice(idx, 1);
    if (picked) onChange([picked, ...copy]);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-medium text-pearl">{label}</label>
        <span className="text-[10px] text-zinc-muted">{guidance}</span>
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files.length > 0) void handleFiles(e.dataTransfer.files);
        }}
        className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-border-subtle bg-charcoal/50 p-3"
      >
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded bg-champagne px-3 py-1.5 text-xs font-medium text-charcoal hover:opacity-90"
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {uploading ? 'Uploading...' : 'Upload Images'}
        </button>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="inline-flex items-center gap-1.5 rounded border border-border-subtle bg-obsidian-surface px-3 py-1.5 text-xs text-pearl hover:border-champagne"
        >
          <FolderOpen className="h-3.5 w-3.5 text-champagne" />
          Choose from Media Library
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) void handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {error && <p className="text-xs text-red-400">{error}</p>}

      {values.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {values.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="group relative overflow-hidden rounded border border-border-subtle bg-charcoal"
            >
              <img src={url} alt={`Media ${idx + 1}`} className="aspect-[3/4] w-full object-cover" />
              {idx === 0 && (
                <span className="absolute top-1.5 left-1.5 rounded bg-champagne px-1.5 py-0.5 text-[9px] font-semibold text-charcoal uppercase">
                  Primary
                </span>
              )}
              <div className="flex items-center justify-between border-t border-border-subtle bg-obsidian-surface px-1.5 py-1">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    title="Move left"
                    className="p-0.5 text-zinc-muted hover:text-pearl disabled:opacity-30"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === values.length - 1}
                    title="Move right"
                    className="p-0.5 text-zinc-muted hover:text-pearl disabled:opacity-30"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  {idx !== 0 && (
                    <button
                      type="button"
                      onClick={() => setPrimary(idx)}
                      title="Set as primary"
                      className="p-0.5 text-champagne hover:opacity-80"
                    >
                      <Star className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onChange(values.filter((_, i) => i !== idx))}
                  title="Remove image"
                  className="p-0.5 text-red-400 hover:text-red-300"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pickerOpen && (
        <MediaPickerModal
          multiple
          onSelect={(urls) => onChange([...values, ...urls])}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}
