import { Layers, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SingleImageUploader } from '../components/ui/ImageUploader';
import { adminApi, type AdminCategory, type AdminCollection } from '../services/api';

export default function CollectionsPage() {
  const [collections, setCollections] = useState<AdminCollection[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);

  // Category Form State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catGender, setCatGender] = useState<'MEN' | 'WOMEN' | 'UNISEX'>('MEN');
  const [catDesc, setCatDesc] = useState('');
  const [catImg, setCatImg] = useState('');
  const [catSort, setCatSort] = useState('0');

  // Collection Form State
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'MEN' | 'WOMEN' | 'UNISEX'>('MEN');
  const [season, setSeason] = useState('');
  const [description, setDescription] = useState('');
  const [heroImageUrl, setHeroImageUrl] = useState('');

  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const [colRes, catRes] = await Promise.all([
        adminApi.getCollections(),
        adminApi.getCategories(),
      ]);
      setCollections(colRes.collections);
      setCategories(catRes.categories);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sections & collections');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const resetCategoryForm = () => {
    setEditingCatId(null);
    setCatName('');
    setCatGender('MEN');
    setCatDesc('');
    setCatImg('');
    setCatSort('0');
  };

  const startEditCategory = (cat: AdminCategory) => {
    setEditingCatId(cat.id);
    setCatName(cat.name);
    setCatGender(cat.gender);
    setCatDesc(cat.description || '');
    setCatImg(cat.imageUrl || '');
    setCatSort(String(cat.sortOrder ?? 0));
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingCatId) {
        await adminApi.updateCategory(editingCatId, {
          name: catName,
          gender: catGender,
          description: catDesc || null,
          imageUrl: catImg || null,
          sortOrder: Number(catSort) || 0,
        });
      } else {
        await adminApi.createCategory({
          name: catName,
          gender: catGender,
          description: catDesc || undefined,
          imageUrl: catImg || undefined,
        });
      }
      resetCategoryForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (cat: AdminCategory) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setError(null);
    try {
      await adminApi.deleteCategory(cat.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot delete category');
    }
  };

  const resetCollectionForm = () => {
    setEditingColId(null);
    setName('');
    setGender('MEN');
    setSeason('');
    setDescription('');
    setHeroImageUrl('');
  };

  const startEditCollection = (col: AdminCollection) => {
    setEditingColId(col.id);
    setName(col.name);
    setGender(col.gender);
    setSeason(col.season || '');
    setDescription(col.description || '');
    setHeroImageUrl(col.heroImageUrl || '');
  };

  const handleSaveCollection = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingColId) {
        await adminApi.updateCollection(editingColId, {
          name,
          gender,
          season: season || null,
          description: description || null,
          heroImageUrl: heroImageUrl || null,
        });
      } else {
        await adminApi.createCollection({
          name,
          gender,
          season,
          description,
          heroImageUrl,
          isActive: true,
          isFeatured: true,
        });
      }
      resetCollectionForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save collection');
    }
  };

  const handleDeleteCollection = async (col: AdminCollection) => {
    if (!window.confirm(`Delete collection "${col.name}"?`)) return;
    setError(null);
    try {
      await adminApi.deleteCollection(col.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot delete collection');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-pearl">Categories &amp; Collections</h1>
        <p className="mt-1 text-xs text-zinc-muted">
          Create, edit, sort, activate/deactivate, and manage Men &amp; Women categories and seasonal collections
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* 1. Categories */}
      <div className="space-y-4 rounded-lg border border-border-subtle bg-obsidian-surface p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium text-pearl">
          <Layers className="h-4 w-4 text-champagne" />
          Men &amp; Women Categories
        </h2>

        <form onSubmit={(e) => void handleSaveCategory(e)} className="grid gap-4 text-xs md:grid-cols-2">
          <input
            required
            placeholder="Category Name (e.g. Men Outerwear) *"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={catGender}
              onChange={(e) => setCatGender(e.target.value as 'MEN' | 'WOMEN' | 'UNISEX')}
              className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            >
              <option value="MEN">MEN</option>
              <option value="WOMEN">WOMEN</option>
              <option value="UNISEX">UNISEX</option>
            </select>
            <input
              type="number"
              placeholder="Sort Order"
              value={catSort}
              onChange={(e) => setCatSort(e.target.value)}
              className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <input
            placeholder="Short Description"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl md:col-span-2"
          />
          <div className="md:col-span-2">
            <SingleImageUploader
              label="Category Image"
              value={catImg}
              onChange={setCatImg}
              folder="collections"
            />
          </div>
          <div className="flex gap-2 md:col-span-2">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded bg-champagne px-4 py-2 font-semibold text-charcoal"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingCatId ? 'Update Category' : 'Add Category'}
            </button>
            {editingCatId && (
              <button
                type="button"
                onClick={resetCategoryForm}
                className="rounded border border-border-subtle px-4 py-2 text-zinc-muted"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-start gap-3 rounded border border-border-subtle bg-obsidian-elevated p-3 text-xs"
            >
              {cat.imageUrl && (
                <img src={cat.imageUrl} alt={cat.name} className="h-14 w-14 shrink-0 rounded object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[10px] text-champagne uppercase">
                  {cat.gender} · Order {cat.sortOrder ?? 0}
                </p>
                <p className="truncate font-medium text-pearl">{cat.name}</p>
                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void adminApi
                        .updateCategory(cat.id, { isActive: !(cat.isActive ?? true) })
                        .then(load)
                    }
                    className={`rounded border px-2 py-0.5 text-[10px] ${
                      cat.isActive ?? true
                        ? 'border-emerald-700/50 text-emerald-300'
                        : 'border-border-subtle text-zinc-muted'
                    }`}
                  >
                    {cat.isActive ?? true ? 'Active' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditCategory(cat)}
                    className="rounded border border-border-subtle p-1 text-zinc-muted hover:text-champagne"
                    title="Edit"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCategory(cat)}
                    className="rounded border border-red-900/50 p-1 text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Seasonal Collections */}
      <div className="space-y-4 rounded-lg border border-border-subtle bg-obsidian-surface p-5">
        <h2 className="text-sm font-medium text-pearl">Seasonal Collections</h2>
        <form onSubmit={(e) => void handleSaveCollection(e)} className="grid gap-4 text-xs md:grid-cols-3">
          <input
            required
            placeholder="Collection Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
          />
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as 'MEN' | 'WOMEN' | 'UNISEX')}
            className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
          >
            <option value="MEN">MEN</option>
            <option value="WOMEN">WOMEN</option>
            <option value="UNISEX">UNISEX</option>
          </select>
          <input
            placeholder="Season (e.g. Autumn / Winter)"
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
          />
          <input
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl md:col-span-3"
          />
          <div className="md:col-span-3">
            <SingleImageUploader
              label="Collection Cover Photo"
              value={heroImageUrl}
              onChange={setHeroImageUrl}
              folder="collections"
            />
          </div>
          <div className="flex gap-2 md:col-span-3">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded bg-champagne px-4 py-2 font-semibold text-charcoal"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingColId ? 'Update Collection' : 'Add Collection'}
            </button>
            {editingColId && (
              <button
                type="button"
                onClick={resetCollectionForm}
                className="rounded border border-border-subtle px-4 py-2 text-zinc-muted"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((col) => (
            <div
              key={col.id}
              className="flex flex-col justify-between rounded-lg border border-border-subtle bg-obsidian-elevated p-4 text-xs"
            >
              <div>
                {col.heroImageUrl && (
                  <img
                    src={col.heroImageUrl}
                    alt={col.name}
                    className="mb-3 h-28 w-full rounded object-cover"
                  />
                )}
                <p className="text-[10px] text-champagne uppercase">
                  {col.gender} · {col.season || 'Collection'}
                </p>
                <h3 className="mt-1 text-sm font-medium text-pearl">{col.name}</h3>
                <p className="mt-1 text-zinc-muted">{col.description || 'No description'}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3">
                <span className="text-zinc-muted">{col._count?.products ?? 0} products</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void adminApi.updateCollection(col.id, { isActive: !col.isActive }).then(load)
                    }
                    className="inline-flex items-center gap-1 rounded border border-border-subtle px-2 py-1 text-[10px] text-pearl"
                  >
                    <Power className="h-3 w-3" />
                    {col.isActive ? 'Active' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditCollection(col)}
                    className="rounded border border-border-subtle p-1 text-zinc-muted hover:text-champagne"
                    title="Edit"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCollection(col)}
                    className="rounded border border-red-900/50 p-1 text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
