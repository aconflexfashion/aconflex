import { ArrowDown, ArrowUp, Check, FileText, Globe, Layout, Megaphone, Navigation, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SingleImageUploader } from '../components/ui/ImageUploader';
import {
  adminApi,
  type AdminBanner,
  type AdminCmsPage,
  type AdminFaqItem,
} from '../services/api';

type CmsTab = 'HOMEPAGE' | 'PAGES' | 'HEADER' | 'FOOTER' | 'SEO' | 'POPUPS';

interface HomeSectionConfig {
  id: string;
  label: string;
  heading: string;
  enabled: boolean;
}

const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  { id: 'destinations', label: 'Men & Women Destinations', heading: 'Men & Women', enabled: true },
  { id: 'men_edit', label: "Men's Curated Edit", heading: 'Menswear', enabled: true },
  { id: 'women_edit', label: "Women's Curated Edit", heading: 'Womenswear', enabled: true },
  { id: 'recommendations', label: 'Smart Recommendations', heading: 'Recommended For You', enabled: true },
  { id: 'story', label: 'Brand Philosophy', heading: 'Redefining Modern Form', enabled: true },
  { id: 'newsletter', label: 'Newsletter', heading: 'Seasonal Previews', enabled: true },
];

const BUILTIN_PAGE_SLUGS = [
  { slug: 'about', label: 'About Us' },
  { slug: 'contact', label: 'Contact Page' },
  { slug: 'policy-shipping', label: 'Shipping Policy' },
  { slug: 'policy-returns', label: 'Return & Exchange Policy' },
  { slug: 'policy-terms', label: 'Terms & Conditions' },
  { slug: 'policy-privacy', label: 'Privacy Policy' },
];

export default function CmsPage() {
  const [tab, setTab] = useState<CmsTab>('HOMEPAGE');
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [pages, setPages] = useState<AdminCmsPage[]>([]);
  const [faqs, setFaqs] = useState<AdminFaqItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // A. Homepage Hero & Banners + Sections
  const [bannerPlacement, setBannerPlacement] = useState<'HOME_HERO' | 'HOME_EDITORIAL' | 'COLLECTION_TOP' | 'ANNOUNCEMENT_BAR'>('HOME_HERO');
  const [bannerGender, setBannerGender] = useState<'ALL' | 'MEN' | 'WOMEN'>('ALL');
  const [bannerEyebrow, setBannerEyebrow] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerCtaLabel, setBannerCtaLabel] = useState('EXPLORE COLLECTION');
  const [bannerCtaUrl, setBannerCtaUrl] = useState('/collections');
  const [bannerDesktopImg, setBannerDesktopImg] = useState('');
  const [bannerMobileImg, setBannerMobileImg] = useState('');
  const [homeSections, setHomeSections] = useState<HomeSectionConfig[]>(DEFAULT_HOME_SECTIONS);
  const [homeStatus, setHomeStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');

  // B. Pages & FAQs
  const [activePageSlug, setActivePageSlug] = useState('about');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [pageStatus, setPageStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');
  const [pageHeading, setPageHeading] = useState('');
  const [pageBody, setPageBody] = useState('');
  const [pageBannerImg, setPageBannerImg] = useState('');
  const [faqCat, setFaqCat] = useState('Orders');
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');

  // C. Header
  const [desktopLogoUrl, setDesktopLogoUrl] = useState('');
  const [mobileLogoUrl, setMobileLogoUrl] = useState('');
  const [announcementText, setAnnouncementText] = useState('COMPLIMENTARY DELIVERY OVER PKR 25,000 · EXPLORE SEASONAL OFFERS');
  const [announcementUrl, setAnnouncementUrl] = useState('/shop?sale=true');
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [navLabelsJson, setNavLabelsJson] = useState('Home, Men, Women, Shop, About, Contact');
  const [headerStatus, setHeaderStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');

  // D. Footer
  const [footerDescription, setFooterDescription] = useState('Contemporary luxury menswear and womenswear defined by architectural restraint and enduring form.');
  const [footerEmail, setFooterEmail] = useState('aconflexfashionapparel@gmail.com');
  const [footerPhones, setFooterPhones] = useState('+92 316 1065939, +92 316 3249700');
  const [footerInstagram, setFooterInstagram] = useState('https://www.instagram.com/aconflex_fashion');
  const [footerCopyright, setFooterCopyright] = useState('© 2026 ACONFLEX® Fashion & Apparel. All rights reserved.');
  const [footerStatus, setFooterStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');

  // E. SEO
  const [seoTargetSlug, setSeoTargetSlug] = useState('home');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoAltText, setSeoAltText] = useState('');
  const [seoOgImage, setSeoOgImage] = useState('');

  // F. Popups
  const [popupEnabled, setPopupEnabled] = useState(false);
  const [popupHeading, setPopupHeading] = useState('PRIVATE SEASONAL PREVIEW');
  const [popupBody, setPopupBody] = useState('Enjoy complimentary delivery on orders over PKR 25,000.');
  const [popupCtaLabel, setPopupCtaLabel] = useState('SHOP NEW ARRIVALS');
  const [popupCtaUrl, setPopupCtaUrl] = useState('/shop');
  const [popupImage, setPopupImage] = useState('');
  const [popupDelaySec, setPopupDelaySec] = useState('5');

  const notify = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const loadAll = async () => {
    try {
      const [bRes, pRes, fRes] = await Promise.all([
        adminApi.getBanners(),
        adminApi.getCmsPages(),
        adminApi.getFaqs(),
      ]);
      setBanners(bRes.banners);
      setPages(pRes.pages);
      setFaqs(fRes.faqs);

      const homePage = pRes.pages.find((p) => p.slug === 'home');
      if (homePage) {
        setHomeStatus(homePage.status);
        const sections = (homePage.contentJson as { sections?: HomeSectionConfig[] }).sections;
        if (Array.isArray(sections) && sections.length > 0) setHomeSections(sections);
      }

      const headerPage = pRes.pages.find((p) => p.slug === 'header');
      if (headerPage) {
        const c = headerPage.contentJson as Record<string, unknown>;
        setHeaderStatus(headerPage.status);
        if (typeof c.desktopLogoUrl === 'string') setDesktopLogoUrl(c.desktopLogoUrl);
        if (typeof c.mobileLogoUrl === 'string') setMobileLogoUrl(c.mobileLogoUrl);
        if (typeof c.announcementText === 'string') setAnnouncementText(c.announcementText);
        if (typeof c.announcementUrl === 'string') setAnnouncementUrl(c.announcementUrl);
        if (typeof c.showAnnouncement === 'boolean') setShowAnnouncement(c.showAnnouncement);
        if (typeof c.navLabels === 'string') setNavLabelsJson(c.navLabels);
      }

      const footerPage = pRes.pages.find((p) => p.slug === 'footer');
      if (footerPage) {
        const c = footerPage.contentJson as Record<string, unknown>;
        setFooterStatus(footerPage.status);
        if (typeof c.description === 'string') setFooterDescription(c.description);
        if (typeof c.email === 'string') setFooterEmail(c.email);
        if (typeof c.phones === 'string') setFooterPhones(c.phones);
        if (typeof c.instagram === 'string') setFooterInstagram(c.instagram);
        if (typeof c.copyright === 'string') setFooterCopyright(c.copyright);
      }

      const popupPage = pRes.pages.find((p) => p.slug === 'popup');
      if (popupPage) {
        const c = popupPage.contentJson as Record<string, unknown>;
        setPopupEnabled(popupPage.status === 'PUBLISHED' && Boolean(c.enabled));
        if (typeof c.heading === 'string') setPopupHeading(c.heading);
        if (typeof c.body === 'string') setPopupBody(c.body);
        if (typeof c.ctaLabel === 'string') setPopupCtaLabel(c.ctaLabel);
        if (typeof c.ctaUrl === 'string') setPopupCtaUrl(c.ctaUrl);
        if (typeof c.imageUrl === 'string') setPopupImage(c.imageUrl);
        if (typeof c.delaySeconds === 'number') setPopupDelaySec(String(c.delaySeconds));
      }

      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load CMS data');
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    const found = pages.find((p) => p.slug === activePageSlug);
    const meta = BUILTIN_PAGE_SLUGS.find((s) => s.slug === activePageSlug);
    const c = (found?.contentJson ?? {}) as Record<string, string>;
    setPageTitle(found?.title || meta?.label || activePageSlug);
    setPageStatus(found?.status || 'PUBLISHED');
    setPageHeading(c.heading || '');
    setPageBody(c.body || '');
    setPageBannerImg(c.bannerImageUrl || '');
  }, [activePageSlug, pages]);

  useEffect(() => {
    const found = pages.find((p) => p.slug === seoTargetSlug);
    const c = (found?.contentJson ?? {}) as Record<string, string>;
    setSeoTitle(found?.seoTitle || '');
    setSeoDescription(found?.seoDescription || '');
    setSeoAltText(c.altText || '');
    setSeoOgImage(found?.ogImageUrl || '');
  }, [seoTargetSlug, pages]);

  const handleCreateBanner = async (e: FormEvent) => {
    e.preventDefault();
    if (!bannerDesktopImg) {
      setError('Please upload or select a desktop image from the Media Library.');
      return;
    }
    setError(null);
    await adminApi.createBanner({
      targetGender: bannerGender === 'ALL' ? null : bannerGender,
      eyebrow: bannerEyebrow,
      title: bannerTitle,
      subtitle: bannerSubtitle,
      ctaLabel: bannerCtaLabel,
      ctaUrl: bannerCtaUrl,
      imageUrl: bannerDesktopImg,
      mobileImageUrl: bannerMobileImg || undefined,
      placement: bannerPlacement,
      sortOrder: banners.length,
      isActive: true,
    });
    setBannerEyebrow('');
    setBannerTitle('');
    setBannerSubtitle('');
    setBannerDesktopImg('');
    setBannerMobileImg('');
    notify('Homepage banner published.');
    await loadAll();
  };

  const moveHomeSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= homeSections.length) return;
    const copy = [...homeSections];
    [copy[idx], copy[target]] = [copy[target]!, copy[idx]!];
    setHomeSections(copy);
  };

  const saveHomeSections = async () => {
    await adminApi.saveCmsPage('home', {
      title: 'Homepage Layout',
      status: homeStatus,
      contentJson: { sections: homeSections },
    });
    notify('Homepage sections saved.');
    await loadAll();
  };

  const savePage = async (e: FormEvent) => {
    e.preventDefault();
    const slug = newPageSlug.trim() ? newPageSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-') : activePageSlug;
    await adminApi.saveCmsPage(slug, {
      title: pageTitle,
      status: pageStatus,
      contentJson: { heading: pageHeading, body: pageBody, bannerImageUrl: pageBannerImg },
    });
    if (newPageSlug.trim()) {
      setActivePageSlug(slug);
      setNewPageSlug('');
    }
    notify(`Page "${pageTitle}" saved (${pageStatus}).`);
    await loadAll();
  };

  const deleteCustomPage = async (slug: string) => {
    if (!window.confirm(`Delete page "${slug}"?`)) return;
    await adminApi.deleteCmsPage(slug);
    setActivePageSlug('about');
    notify('Page deleted.');
    await loadAll();
  };

  const saveHeader = async (e: FormEvent) => {
    e.preventDefault();
    await adminApi.saveCmsPage('header', {
      title: 'Storefront Header',
      status: headerStatus,
      contentJson: {
        desktopLogoUrl,
        mobileLogoUrl,
        announcementText,
        announcementUrl,
        showAnnouncement,
        navLabels: navLabelsJson,
      },
    });
    notify(`Header settings saved (${headerStatus}).`);
    await loadAll();
  };

  const saveFooter = async (e: FormEvent) => {
    e.preventDefault();
    await adminApi.saveCmsPage('footer', {
      title: 'Storefront Footer',
      status: footerStatus,
      contentJson: {
        description: footerDescription,
        email: footerEmail,
        phones: footerPhones,
        instagram: footerInstagram,
        copyright: footerCopyright,
      },
    });
    notify(`Footer settings saved (${footerStatus}).`);
    await loadAll();
  };

  const saveSeo = async (e: FormEvent) => {
    e.preventDefault();
    const existing = pages.find((p) => p.slug === seoTargetSlug);
    await adminApi.saveCmsPage(seoTargetSlug, {
      title: existing?.title || seoTargetSlug,
      status: existing?.status || 'PUBLISHED',
      contentJson: { ...(existing?.contentJson ?? {}), altText: seoAltText },
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      ogImageUrl: seoOgImage || null,
    });
    notify(`SEO metadata saved for /${seoTargetSlug}.`);
    await loadAll();
  };

  const savePopup = async (e: FormEvent) => {
    e.preventDefault();
    await adminApi.saveCmsPage('popup', {
      title: 'Promotional Popup',
      status: popupEnabled ? 'PUBLISHED' : 'DRAFT',
      contentJson: {
        enabled: popupEnabled,
        heading: popupHeading,
        body: popupBody,
        ctaLabel: popupCtaLabel,
        ctaUrl: popupCtaUrl,
        imageUrl: popupImage,
        delaySeconds: Number(popupDelaySec) || 5,
      },
    });
    notify('Promotional popup settings saved.');
    await loadAll();
  };

  const allPageSlugs = Array.from(
    new Set([...BUILTIN_PAGE_SLUGS.map((b) => b.slug), ...pages.filter((p) => !['home', 'header', 'footer', 'popup'].includes(p.slug)).map((p) => p.slug)])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-pearl">CMS — Content Management</h1>
          <p className="mt-1 text-xs text-zinc-muted">
            Control Homepage, Pages, Header, Footer, SEO, and Popups with direct image uploads
          </p>
        </div>

        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 rounded border border-emerald-700/50 bg-emerald-950/40 px-3 py-1.5 text-xs text-emerald-300">
            <Check className="h-3.5 w-3.5" />
            {savedNotice}
          </span>
        )}
      </div>

      {/* 6 CMS Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
        {([
          { id: 'HOMEPAGE', label: 'Homepage', icon: Layout },
          { id: 'PAGES', label: 'Pages & FAQs', icon: FileText },
          { id: 'HEADER', label: 'Header', icon: Navigation },
          { id: 'FOOTER', label: 'Footer', icon: Layout },
          { id: 'SEO', label: 'SEO', icon: Globe },
          { id: 'POPUPS', label: 'Popups', icon: Megaphone },
        ] as const).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded border px-3.5 py-2 text-xs font-medium ${
                tab === t.id
                  ? 'border-champagne bg-champagne/15 text-champagne'
                  : 'border-border-subtle text-zinc-muted hover:text-pearl'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* TAB A: HOMEPAGE */}
      {tab === 'HOMEPAGE' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-pearl">
                Homepage Sections (Order, Headings &amp; Visibility)
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={homeStatus}
                  onChange={(e) => setHomeStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
                  className="rounded border border-border-subtle bg-charcoal px-2.5 py-1.5 text-xs text-pearl"
                >
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft (Hidden)</option>
                </select>
                <button
                  type="button"
                  onClick={() => void saveHomeSections()}
                  className="inline-flex items-center gap-1.5 rounded bg-champagne px-3.5 py-1.5 text-xs font-semibold text-charcoal"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Layout
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {homeSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded border border-border-subtle bg-charcoal p-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={(e) =>
                        setHomeSections((prev) =>
                          prev.map((s) => (s.id === sec.id ? { ...s, enabled: e.target.checked } : s))
                        )
                      }
                    />
                    <span className="w-44 font-medium text-champagne">{sec.label}</span>
                  </div>
                  <input
                    value={sec.heading}
                    onChange={(e) =>
                      setHomeSections((prev) =>
                        prev.map((s) => (s.id === sec.id ? { ...s, heading: e.target.value } : s))
                      )
                    }
                    className="min-w-[200px] flex-1 rounded border border-border-subtle bg-obsidian-surface px-2.5 py-1.5 text-xs text-pearl"
                  />
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => moveHomeSection(idx, -1)}
                      disabled={idx === 0}
                      className="rounded border border-border-subtle p-1 text-zinc-muted disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveHomeSection(idx, 1)}
                      disabled={idx === homeSections.length - 1}
                      className="rounded border border-border-subtle p-1 text-zinc-muted disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => void handleCreateBanner(e)}
            className="grid gap-4 rounded-lg border border-border-subtle bg-obsidian-surface p-5 text-xs md:grid-cols-2"
          >
            <h2 className="text-sm font-semibold text-pearl md:col-span-2">
              Add Hero Slide / Promotional Banner
            </h2>
            <select
              value={bannerPlacement}
              onChange={(e) => setBannerPlacement(e.target.value as typeof bannerPlacement)}
              className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            >
              <option value="HOME_HERO">Homepage Hero Image</option>
              <option value="HOME_EDITORIAL">Homepage Promotional Banner</option>
              <option value="COLLECTION_TOP">Collection Top Banner</option>
              <option value="ANNOUNCEMENT_BAR">Top Announcement Bar</option>
            </select>
            <select
              value={bannerGender}
              onChange={(e) => setBannerGender(e.target.value as typeof bannerGender)}
              className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            >
              <option value="ALL">All Storefront</option>
              <option value="MEN">Men</option>
              <option value="WOMEN">Women</option>
            </select>
            <input
              placeholder="Eyebrow"
              value={bannerEyebrow}
              onChange={(e) => setBannerEyebrow(e.target.value)}
              className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
            <input
              required
              placeholder="Headline *"
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
            <input
              placeholder="Description"
              value={bannerSubtitle}
              onChange={(e) => setBannerSubtitle(e.target.value)}
              className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl md:col-span-2"
            />
            <input
              placeholder="CTA Label"
              value={bannerCtaLabel}
              onChange={(e) => setBannerCtaLabel(e.target.value)}
              className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
            <input
              placeholder="CTA Link (/collections)"
              value={bannerCtaUrl}
              onChange={(e) => setBannerCtaUrl(e.target.value)}
              className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
            <SingleImageUploader
              label="Desktop Image *"
              value={bannerDesktopImg}
              onChange={setBannerDesktopImg}
              folder="banners"
            />
            <SingleImageUploader
              label="Mobile Portrait Image"
              value={bannerMobileImg}
              onChange={setBannerMobileImg}
              folder="banners"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded bg-champagne px-4 py-2 font-semibold text-charcoal md:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" />
              Publish Banner / Slide
            </button>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {banners.map((b) => (
              <div
                key={b.id}
                className="flex gap-4 rounded-lg border border-border-subtle bg-obsidian-surface p-4 text-xs"
              >
                <img src={b.imageUrl} alt={b.title} className="h-20 w-28 shrink-0 rounded object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] text-champagne uppercase">{b.placement}</p>
                  <p className="truncate font-semibold text-pearl">{b.title}</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void adminApi.updateBanner(b.id, { isActive: !b.isActive }).then(loadAll)}
                      className="rounded border border-border-subtle px-2.5 py-1 text-[11px] text-pearl"
                    >
                      {b.isActive ? 'Published (Hide)' : 'Hidden (Publish)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void adminApi.deleteBanner(b.id).then(loadAll)}
                      className="rounded border border-red-900/50 p-1 text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB B: PAGES & FAQS */}
      {tab === 'PAGES' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-1.5 rounded-lg border border-border-subtle bg-obsidian-surface p-3 text-xs lg:col-span-4">
              <p className="px-2 pb-1 text-[10px] font-semibold text-champagne uppercase">
                Select Page
              </p>
              {allPageSlugs.map((slug) => {
                const meta = BUILTIN_PAGE_SLUGS.find((b) => b.slug === slug);
                const dbPage = pages.find((p) => p.slug === slug);
                return (
                  <div key={slug} className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePageSlug(slug);
                        setNewPageSlug('');
                      }}
                      className={`flex-1 rounded px-2.5 py-2 text-left ${
                        activePageSlug === slug && !newPageSlug
                          ? 'bg-champagne/15 font-medium text-champagne'
                          : 'text-zinc-muted hover:bg-charcoal hover:text-pearl'
                      }`}
                    >
                      {dbPage?.title || meta?.label || slug}
                    </button>
                    {!meta && dbPage && (
                      <button
                        type="button"
                        onClick={() => void deleteCustomPage(slug)}
                        className="p-1 text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}

              <div className="border-t border-border-subtle pt-3">
                <input
                  placeholder="+ New page slug (e.g. lookbook)"
                  value={newPageSlug}
                  onChange={(e) => setNewPageSlug(e.target.value)}
                  className="w-full rounded border border-border-subtle bg-charcoal px-2.5 py-1.5 text-xs text-pearl"
                />
              </div>
            </div>

            <form
              onSubmit={(e) => void savePage(e)}
              className="space-y-4 rounded-lg border border-border-subtle bg-obsidian-surface p-5 text-xs lg:col-span-8"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-zinc-muted uppercase">Page Title</label>
                  <input
                    required
                    value={pageTitle}
                    onChange={(e) => setPageTitle(e.target.value)}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-muted uppercase">Visibility</label>
                  <select
                    value={pageStatus}
                    onChange={(e) => setPageStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
                    className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-muted uppercase">Heading</label>
                <input
                  value={pageHeading}
                  onChange={(e) => setPageHeading(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-muted uppercase">Content</label>
                <textarea
                  rows={6}
                  value={pageBody}
                  onChange={(e) => setPageBody(e.target.value)}
                  className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
                />
              </div>

              <SingleImageUploader
                label="Page Feature Image"
                value={pageBannerImg}
                onChange={setPageBannerImg}
                folder="cms"
              />

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded bg-champagne px-5 py-2 font-semibold text-charcoal"
              >
                <Save className="h-3.5 w-3.5" />
                Save Page
              </button>
            </form>
          </div>

          {/* FAQ Section */}
          <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5 text-xs">
            <h3 className="mb-3 text-sm font-semibold text-pearl">FAQ Management</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!faqQ.trim() || !faqA.trim()) return;
                void adminApi
                  .createFaq({
                    category: faqCat,
                    question: faqQ.trim(),
                    answer: faqA.trim(),
                    sortOrder: faqs.length,
                    isPublished: true,
                  })
                  .then(() => {
                    setFaqQ('');
                    setFaqA('');
                    notify('FAQ added.');
                    return loadAll();
                  });
              }}
              className="grid gap-3 md:grid-cols-4"
            >
              <select
                value={faqCat}
                onChange={(e) => setFaqCat(e.target.value)}
                className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
              >
                {['Orders', 'Payments', 'Shipping', 'Returns', 'Sizing', 'Gift Cards'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                placeholder="Question"
                value={faqQ}
                onChange={(e) => setFaqQ(e.target.value)}
                className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl md:col-span-2"
              />
              <button type="submit" className="rounded bg-champagne px-4 py-2 font-semibold text-charcoal">
                Add FAQ
              </button>
              <textarea
                rows={2}
                placeholder="Answer"
                value={faqA}
                onChange={(e) => setFaqA(e.target.value)}
                className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl md:col-span-4"
              />
            </form>

            <div className="mt-4 space-y-2">
              {faqs.map((f) => (
                <div
                  key={f.id}
                  className="flex items-start justify-between rounded border border-border-subtle bg-charcoal p-3"
                >
                  <div>
                    <span className="text-[10px] text-champagne uppercase">{f.category}</span>
                    <p className="font-medium text-pearl">{f.question}</p>
                    <p className="text-zinc-muted">{f.answer}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void adminApi.deleteFaq(f.id).then(loadAll)}
                    className="text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB C: HEADER */}
      {tab === 'HEADER' && (
        <form
          onSubmit={(e) => void saveHeader(e)}
          className="grid gap-5 rounded-lg border border-border-subtle bg-obsidian-surface p-6 text-xs md:grid-cols-2"
        >
          <SingleImageUploader
            label="Desktop Header Logo"
            value={desktopLogoUrl}
            onChange={setDesktopLogoUrl}
            folder="logos"
          />
          <SingleImageUploader
            label="Mobile Header Logo"
            value={mobileLogoUrl}
            onChange={setMobileLogoUrl}
            folder="logos"
          />
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Announcement Bar Text</label>
            <input
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Announcement Destination</label>
            <input
              value={announcementUrl}
              onChange={(e) => setAnnouncementUrl(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] text-zinc-muted uppercase">Navigation Labels</label>
            <input
              value={navLabelsJson}
              onChange={(e) => setNavLabelsJson(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div className="flex items-center justify-between md:col-span-2">
            <label className="flex items-center gap-2 text-pearl">
              <input
                type="checkbox"
                checked={showAnnouncement}
                onChange={(e) => setShowAnnouncement(e.target.checked)}
              />
              Show Announcement Bar
            </label>
            <select
              value={headerStatus}
              onChange={(e) => setHeaderStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
              className="rounded border border-border-subtle bg-charcoal px-3 py-1.5 text-pearl"
            >
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded bg-champagne px-5 py-2.5 font-semibold text-charcoal md:col-span-2"
          >
            <Save className="h-3.5 w-3.5" />
            Save Header Configuration
          </button>
        </form>
      )}

      {/* TAB D: FOOTER */}
      {tab === 'FOOTER' && (
        <form
          onSubmit={(e) => void saveFooter(e)}
          className="grid gap-4 rounded-lg border border-border-subtle bg-obsidian-surface p-6 text-xs md:grid-cols-2"
        >
          <div className="md:col-span-2">
            <label className="block text-[11px] text-zinc-muted uppercase">Brand Description</label>
            <textarea
              rows={3}
              value={footerDescription}
              onChange={(e) => setFooterDescription(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Support Email</label>
            <input
              value={footerEmail}
              onChange={(e) => setFooterEmail(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Contact Numbers</label>
            <input
              value={footerPhones}
              onChange={(e) => setFooterPhones(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Instagram URL</label>
            <input
              value={footerInstagram}
              onChange={(e) => setFooterInstagram(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Copyright Text</label>
            <input
              value={footerCopyright}
              onChange={(e) => setFooterCopyright(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div className="flex items-center justify-between md:col-span-2">
            <select
              value={footerStatus}
              onChange={(e) => setFooterStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
              className="rounded border border-border-subtle bg-charcoal px-3 py-1.5 text-pearl"
            >
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded bg-champagne px-5 py-2 font-semibold text-charcoal"
            >
              <Save className="h-3.5 w-3.5" />
              Save Footer
            </button>
          </div>
        </form>
      )}

      {/* TAB E: SEO */}
      {tab === 'SEO' && (
        <form
          onSubmit={(e) => void saveSeo(e)}
          className="space-y-4 rounded-lg border border-border-subtle bg-obsidian-surface p-6 text-xs"
        >
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Target Page Slug</label>
            <select
              value={seoTargetSlug}
              onChange={(e) => setSeoTargetSlug(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            >
              <option value="home">Homepage (/)</option>
              {allPageSlugs.map((s) => (
                <option key={s} value={s}>/{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">SEO Title</label>
            <input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="ACONFLEX® — Luxury Men's & Women's Fashion"
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Meta Description</label>
            <textarea
              rows={3}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Default Image Alt Text</label>
            <input
              value={seoAltText}
              onChange={(e) => setSeoAltText(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <SingleImageUploader
            label="Social Sharing (Open Graph) Image"
            value={seoOgImage}
            onChange={setSeoOgImage}
            folder="cms"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded bg-champagne px-5 py-2 font-semibold text-charcoal"
          >
            <Save className="h-3.5 w-3.5" />
            Save SEO Metadata
          </button>
        </form>
      )}

      {/* TAB F: POPUPS */}
      {tab === 'POPUPS' && (
        <form
          onSubmit={(e) => void savePopup(e)}
          className="grid gap-4 rounded-lg border border-border-subtle bg-obsidian-surface p-6 text-xs md:grid-cols-2"
        >
          <div className="flex items-center justify-between md:col-span-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-pearl">
              <Sparkles className="h-4 w-4 text-champagne" />
              Promotional Storefront Popup
            </span>
            <label className="flex items-center gap-2 font-medium text-champagne">
              <input
                type="checkbox"
                checked={popupEnabled}
                onChange={(e) => setPopupEnabled(e.target.checked)}
              />
              Enable Popup
            </label>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Popup Heading</label>
            <input
              value={popupHeading}
              onChange={(e) => setPopupHeading(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Display Delay (Seconds)</label>
            <input
              type="number"
              min={0}
              max={60}
              value={popupDelaySec}
              onChange={(e) => setPopupDelaySec(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] text-zinc-muted uppercase">Description</label>
            <textarea
              rows={3}
              value={popupBody}
              onChange={(e) => setPopupBody(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">CTA Button Text</label>
            <input
              value={popupCtaLabel}
              onChange={(e) => setPopupCtaLabel(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-muted uppercase">Destination Link</label>
            <input
              value={popupCtaUrl}
              onChange={(e) => setPopupCtaUrl(e.target.value)}
              className="mt-1 w-full rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
            />
          </div>
          <div className="md:col-span-2">
            <SingleImageUploader
              label="Popup Feature Image"
              value={popupImage}
              onChange={setPopupImage}
              folder="banners"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded bg-champagne px-5 py-2.5 font-semibold text-charcoal md:col-span-2"
          >
            <Save className="h-3.5 w-3.5" />
            Save Popup Settings
          </button>
        </form>
      )}
    </div>
  );
}
