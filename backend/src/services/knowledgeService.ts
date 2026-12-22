import fs from 'node:fs/promises';
import path from 'node:path';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';

export interface KnowledgeEntryItem {
  id: string;
  category: string;
  title: string;
  content: string;
  isActive: boolean;
}

const DEFAULT_KNOWLEDGE_ENTRIES: KnowledgeEntryItem[] = [
  {
    id: 'kb-brand',
    category: 'Brand Identity',
    title: 'ACONFLEX Brand Philosophy',
    content:
      'ACONFLEX is a Midnight Luxury Men’s and Women’s fashion house defined by Midnight Navy (#101D35), Obsidian Black (#090A0D), Champagne Gold (#C5A45D), and Warm Ivory (#F3F0E9). Men’s and Women’s collections are curated separately.',
    isActive: true,
  },
  {
    id: 'kb-shipping',
    category: 'Policies',
    title: 'Shipping & Delivery (Pakistan)',
    content:
      'Standard delivery across Pakistan is PKR 500, with complimentary shipping on orders over PKR 25,000. Cash on Delivery (COD) and Manual Bank Transfer are supported.',
    isActive: true,
  },
  {
    id: 'kb-returns',
    category: 'Policies',
    title: 'Returns & Exchanges',
    content:
      'Unworn items with original tags may be exchanged or returned within 14 days of delivery. Contact ACONFLEX Customer Concierge or WhatsApp Support with your order number.',
    isActive: true,
  },
  {
    id: 'kb-styling',
    category: 'Styling Rules',
    title: 'Colour Coordination & Outfit Pairing',
    content:
      'Pair Obsidian Black tailoring with Warm Ivory or Crisp White poplin for formal evening contrast. Pair Midnight Navy blazers with Charcoal or Stone trousers for smart-casual and office wear. Champagne Gold accessories work best as restrained accents.',
    isActive: true,
  },
];

function getLocalKbPath() {
  return path.resolve(process.cwd(), env.storageDir, 'ai-knowledge.json');
}

async function readLocalKbFile(): Promise<KnowledgeEntryItem[]> {
  try {
    const raw = await fs.readFile(getLocalKbPath(), 'utf-8');
    const parsed = JSON.parse(raw) as KnowledgeEntryItem[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Initialize with defaults below
  }
  return [...DEFAULT_KNOWLEDGE_ENTRIES];
}

async function writeLocalKbFile(entries: KnowledgeEntryItem[]): Promise<void> {
  const filePath = getLocalKbPath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(entries, null, 2), 'utf-8');
}

export async function listKnowledgeEntries(onlyActive = false): Promise<KnowledgeEntryItem[]> {
  try {
    const count = await prisma.aiKnowledgeEntry.count();
    if (count === 0) {
      for (const entry of DEFAULT_KNOWLEDGE_ENTRIES) {
        await prisma.aiKnowledgeEntry.upsert({
          where: { id: entry.id },
          update: {},
          create: entry,
        });
      }
    }
    return await prisma.aiKnowledgeEntry.findMany({
      where: onlyActive ? { isActive: true } : undefined,
      orderBy: [{ category: 'asc' }, { updatedAt: 'desc' }],
    });
  } catch {
    const items = await readLocalKbFile();
    return onlyActive ? items.filter((i) => i.isActive) : items;
  }
}

export async function createKnowledgeEntry(input: {
  category: string;
  title: string;
  content: string;
  isActive?: boolean;
}): Promise<KnowledgeEntryItem> {
  try {
    return await prisma.aiKnowledgeEntry.create({
      data: {
        category: input.category,
        title: input.title,
        content: input.content,
        isActive: input.isActive ?? true,
      },
    });
  } catch {
    const items = await readLocalKbFile();
    const created: KnowledgeEntryItem = {
      id: `kb-${Date.now()}`,
      category: input.category,
      title: input.title,
      content: input.content,
      isActive: input.isActive ?? true,
    };
    items.unshift(created);
    await writeLocalKbFile(items);
    return created;
  }
}

export async function updateKnowledgeEntry(
  id: string,
  input: Partial<{ category: string; title: string; content: string; isActive: boolean }>
): Promise<KnowledgeEntryItem | null> {
  try {
    return await prisma.aiKnowledgeEntry.update({
      where: { id },
      data: input,
    });
  } catch {
    const items = await readLocalKbFile();
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    items[idx] = { ...items[idx]!, ...input };
    await writeLocalKbFile(items);
    return items[idx]!;
  }
}

export async function deleteKnowledgeEntry(id: string): Promise<boolean> {
  try {
    await prisma.aiKnowledgeEntry.delete({ where: { id } });
    return true;
  } catch {
    const items = await readLocalKbFile();
    const next = items.filter((i) => i.id !== id);
    if (next.length === items.length) return false;
    await writeLocalKbFile(next);
    return true;
  }
}
