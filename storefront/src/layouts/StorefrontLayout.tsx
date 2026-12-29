import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CartDrawer } from '../components/cart/CartDrawer';
import { AconflexAiLauncher } from '../components/ai/AconflexAiLauncher';
import { LUXURY_EASE } from '../components/motion/MotionPrimitives';
import { SearchOverlay } from '../components/search/SearchOverlay';
import { CookieConsentBanner } from '../components/ui/CookieConsentBanner';
import { EditorialImage } from '../components/ui/EditorialImage';
import { SpaceBackground } from '../components/ui/SpaceBackground';
import { WhatsAppButton } from '../components/ui/WhatsAppButton';
import { siteConfig } from '../config/site';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { catalogService } from '../services/catalogService';
import { storeApi } from '../services/storeApi';

export function StorefrontLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'MEN' | 'WOMEN' | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [offerDismissed, setOfferDismissed] = useState(false);
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);
  const [offerText, setOfferText] = useState(
    'NEW YEAR LAUNCH 2026 · COMPLIMENTARY DELIVERY OVER PKR 25,000'
  );
  const [offerUrl, setOfferUrl] = useState('/shop?sale=true');
  const [footerDesc, setFooterDesc] = useState(
    'Contemporary luxury menswear and womenswear defined by architectural restraint and enduring form.'
  );
  const [whatsappNumber, setWhatsappNumber] = useState('');

  const lastScrollY = useRef(0);
  const location = useLocation();
  const navigate = useNavigate();
  const isHeroHeaderPage = location.pathname === '/';

  const handleAccountClick = async () => {
    setMobileMenuOpen(false);
    if (localStorage.getItem('aconflex_admin_keep_logged_in') === '1') {
      try {
        const res = await fetch(`${siteConfig.apiBaseUrl}/admin/auth/me`, {
          credentials: 'include',
          signal: AbortSignal.timeout(2500),
        });
        if (res.ok) {
          window.location.href =
            window.location.port === '5173' ? 'http://localhost:5174/admin/' : '/admin/';
          return;
        }
      } catch {
        // Offline or expired
      }
      // Admin signed out or session expired -> require fresh login
      localStorage.removeItem('aconflex_admin_keep_logged_in');
      navigate('/account/login');
      return;
    }
    navigate('/account');
  };

  const { itemCount, openDrawer } = useCart();
  const { count: wishlistCount } = useWishlist();

  const menCategories = catalogService.getCategories('MEN');
  const menCollections = catalogService.getCollections('MEN');
  const womenCategories = catalogService.getCategories('WOMEN');
  const womenCollections = catalogService.getCollections('WOMEN');

  useEffect(() => {
    storeApi.getBootstrap().then((data) => {
      if (data?.settings?.whatsappNumber) {
        setWhatsappNumber(data.settings.whatsappNumber);
      }
      const announcementBanner = data?.promoBanners?.find((b) => b.placement === 'ANNOUNCEMENT_BAR');
      if (announcementBanner && announcementBanner.title.trim()) {
        setOfferText(announcementBanner.title);
        if (announcementBanner.ctaUrl) setOfferUrl(announcementBanner.ctaUrl);
      }
      const headerCms = data?.cmsPages?.find((p) => p.slug === 'header');
      if (headerCms) {
        const c = headerCms.contentJson as Record<string, unknown>;
        if (c.showAnnouncement === false) setOfferDismissed(true);
        if (typeof c.announcementText === 'string' && c.announcementText.trim()) {
          setOfferText(c.announcementText);
        }
        if (typeof c.announcementUrl === 'string' && c.announcementUrl.trim()) {
          setOfferUrl(c.announcementUrl);
        }
      }
      const footerCms = data?.cmsPages?.find((p) => p.slug === 'footer');
      if (footerCms) {
        const c = footerCms.contentJson as Record<string, unknown>;
        if (typeof c.description === 'string' && c.description.trim()) {
          setFooterDesc(c.description);
        }
      }
    });
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 36);

      if (currentY <= 80) {
        setHeaderVisible(true);
      } else if (currentY - lastScrollY.current > 12) {
        setHeaderVisible(false);
        setOpenMenu(null);
      } else if (lastScrollY.current - currentY > 12) {
        setHeaderVisible(true);
      }

      lastScrollY.current = currentY;
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setOpenMenu(null);
    setHeaderVisible(true);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname, location.search]);

  const useDarkGlass = !scrolled && !openMenu && !mobileMenuOpen;

  const renderMegaMenu = (gender: 'MEN' | 'WOMEN') => {
    const cats = gender === 'MEN' ? menCategories : womenCategories;
    const cols = gender === 'MEN' ? menCollections : womenCollections;
    const baseRoute = gender === 'MEN' ? '/men' : '/women';

    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 4 }}
        transition={{ duration: 0.18, ease: LUXURY_EASE }}
        className="absolute top-full left-1/2 z-50 w-[580px] -translate-x-1/2 pt-2"
      >
        <div className="glass-panel-light border border-gold/30 p-6 text-obsidian shadow-2xl">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-4 space-y-1.5 border-r border-stone pr-4">
            <Link
              to={baseRoute}
              className="block border-b border-stone pb-2 text-[10px] font-semibold tracking-[0.2em] text-navy uppercase"
            >
              {gender === 'MEN' ? 'Men Landing' : 'Women Landing'}
            </Link>
            <p className="pt-1 text-[10px] tracking-[0.18em] text-espresso uppercase">Categories</p>
            {cats.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?gender=${gender}&category=${cat.slug}`}
                className="block py-1 text-xs text-obsidian hover:text-gold"
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <div className="col-span-4 space-y-1.5 border-r border-stone pr-4">
            <p className="border-b border-stone pb-2 text-[10px] font-medium tracking-[0.2em] text-espresso uppercase">
              Collections
            </p>
            {cols.map((col) => (
              <Link
                key={col.id}
                to={`/collections/${col.slug}`}
                className="block py-1 text-xs text-obsidian hover:text-gold"
              >
                {col.name}
              </Link>
            ))}
            <Link
              to={`/shop?gender=${gender}`}
              className="mt-3 inline-block text-[11px] font-medium tracking-[0.14em] text-navy uppercase underline underline-offset-4"
            >
              Shop All {gender === 'MEN' ? 'Men' : 'Women'}
            </Link>
          </div>

          <div className="col-span-4">
            {cols[0] && (
              <Link to={`/collections/${cols[0].slug}`} className="group block">
                <div className="aspect-[3/4] overflow-hidden bg-alabaster">
                  <EditorialImage
                    src={cols[0].coverImageUrl}
                    alt={cols[0].name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <p className="mt-2 text-[10px] tracking-[0.16em] uppercase group-hover:text-gold">
                  {cols[0].name}
                </p>
              </Link>
            )}
          </div>
        </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#04060D] text-white">
      <SpaceBackground />
      <div
        className={`${isHeroHeaderPage ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-40 transition-transform duration-300 ${
          headerVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        {!offerDismissed && (
          <div className="relative flex min-h-8 items-center justify-center border-b border-gold/25 bg-navy-dark px-8 py-1 text-center text-[9px] font-medium tracking-[0.12em] text-white uppercase sm:text-[10px] sm:tracking-[0.2em]">
            <Link to={offerUrl} className="line-clamp-1 transition-colors hover:text-gold">
              <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-gold align-middle" />
              {offerText}
            </Link>
            <button
              type="button"
              onClick={() => setOfferDismissed(true)}
              aria-label="Dismiss offer banner"
              className="absolute right-2 p-1 text-white/70 hover:text-gold sm:right-3"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <header
          onMouseLeave={() => setOpenMenu(null)}
          onFocusCapture={() => setHeaderVisible(true)}
          className={`text-white transition-colors duration-300 ${
            useDarkGlass ? 'glass-nav-dark' : 'glass-nav-light'
          }`}
        >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-3 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="shrink-0 p-1.5 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5" aria-label={siteConfig.brandName}>
              <img
                src="/aconflex-mark.png"
                alt="ACONFLEX® Emblem"
                className="h-7 w-auto shrink-0 object-contain drop-shadow-[0_1px_6px_rgba(255,255,255,0.45)] sm:h-9"
              />
              <span className="truncate font-display text-xs font-medium tracking-[0.16em] text-white uppercase sm:text-base sm:tracking-[0.26em]">
                {siteConfig.brandName}
              </span>
            </Link>
          </div>

          {/* Primary Navigation: Home, Men, Women, Shop, About, Contact */}
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
            <NavLink
              to="/"
              end
              onMouseEnter={() => setOpenMenu(null)}
              className={({ isActive }) =>
                `nav-underline inline-flex h-9 items-center text-[11px] font-medium leading-none tracking-[0.18em] uppercase transition-colors duration-200 hover:text-gold ${
                  isActive ? 'text-gold' : ''
                }`
              }
            >
              Home
            </NavLink>

            <div
              className="relative flex items-center"
              onMouseEnter={() => setOpenMenu('MEN')}
              onMouseLeave={() => setOpenMenu((prev) => (prev === 'MEN' ? null : prev))}
            >
              <NavLink
                to="/men"
                className={({ isActive }) =>
                  `nav-underline inline-flex h-9 items-center gap-1 text-[11px] font-medium leading-none tracking-[0.18em] uppercase transition-colors duration-200 hover:text-gold ${
                    isActive ? 'text-gold' : ''
                  }`
                }
              >
                Men
                <ChevronDown className="h-3 w-3 shrink-0" />
              </NavLink>
              <AnimatePresence>{openMenu === 'MEN' && renderMegaMenu('MEN')}</AnimatePresence>
            </div>

            <div
              className="relative flex items-center"
              onMouseEnter={() => setOpenMenu('WOMEN')}
              onMouseLeave={() => setOpenMenu((prev) => (prev === 'WOMEN' ? null : prev))}
            >
              <NavLink
                to="/women"
                className={({ isActive }) =>
                  `nav-underline inline-flex h-9 items-center gap-1 text-[11px] font-medium leading-none tracking-[0.18em] uppercase transition-colors duration-200 hover:text-gold ${
                    isActive ? 'text-gold' : ''
                  }`
                }
              >
                Women
                <ChevronDown className="h-3 w-3 shrink-0" />
              </NavLink>
              <AnimatePresence>{openMenu === 'WOMEN' && renderMegaMenu('WOMEN')}</AnimatePresence>
            </div>

            <NavLink
              to="/shop"
              onMouseEnter={() => setOpenMenu(null)}
              className={({ isActive }) =>
                `nav-underline inline-flex h-9 items-center text-[11px] font-medium leading-none tracking-[0.18em] uppercase transition-colors duration-200 hover:text-gold ${
                  isActive ? 'text-gold' : ''
                }`
              }
            >
              Shop
            </NavLink>

            <NavLink
              to="/about"
              onMouseEnter={() => setOpenMenu(null)}
              className={({ isActive }) =>
                `nav-underline inline-flex h-9 items-center text-[11px] font-medium leading-none tracking-[0.18em] uppercase transition-colors duration-200 hover:text-gold ${
                  isActive ? 'text-gold' : ''
                }`
              }
            >
              About
            </NavLink>

            <NavLink
              to="/contact"
              onMouseEnter={() => setOpenMenu(null)}
              className={({ isActive }) =>
                `nav-underline inline-flex h-9 items-center text-[11px] font-medium leading-none tracking-[0.18em] uppercase transition-colors duration-200 hover:text-gold ${
                  isActive ? 'text-gold' : ''
                }`
              }
            >
              Contact
            </NavLink>
          </nav>

          {/* Right Utility Icons */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalog"
              className="transition-colors duration-150 hover:text-gold"
            >
              <Search className="h-[18px] w-[18px] stroke-[1.5]" />
            </button>

            <button
              type="button"
              onClick={() => void handleAccountClick()}
              aria-label="Client account"
              className="transition-colors duration-150 hover:text-gold"
            >
              <User className="h-[18px] w-[18px] stroke-[1.5]" />
            </button>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative transition-colors duration-150 hover:text-gold"
            >
              <Heart className="h-[18px] w-[18px] stroke-[1.5]" />
              {wishlistCount > 0 && (
                <span className="absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-navy px-1 text-[9px] font-medium text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label="Shopping bag"
              className="flex items-center gap-1.5 transition-colors duration-150 hover:text-gold"
            >
              <ShoppingBag className="h-[18px] w-[18px] stroke-[1.5]" />
              <span className="text-[11px] font-medium tracking-wider">({itemCount})</span>
            </button>
          </div>
        </div>
        </header>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-obsidian/45"
            />
            <motion.nav
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: LUXURY_EASE }}
              className="glass-panel-light relative z-10 flex h-full w-80 max-w-[85vw] flex-col justify-between overflow-y-auto p-6 text-obsidian shadow-2xl"
              aria-label="Mobile navigation"
            >
              <div>
                <div className="flex items-center justify-between border-b border-stone pb-4">
                  <img
                    src="/aconflex-logo.png"
                    alt="ACONFLEX Fashion & Apparel"
                    className="h-10 w-auto object-contain"
                  />
                  <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="p-1">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-7 flex flex-col gap-4">
                  {[
                    { label: 'Home', to: '/' },
                    { label: 'Men', to: '/men' },
                    { label: 'Women', to: '/women' },
                    { label: 'Shop All', to: '/shop' },
                    { label: 'About', to: '/about' },
                    { label: 'Contact', to: '/contact' },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-sm font-medium tracking-[0.2em] uppercase hover:text-gold"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-8 space-y-3 border-t border-stone pt-5 text-xs tracking-[0.16em] uppercase">
                <button
                  type="button"
                  onClick={() => void handleAccountClick()}
                  className="block text-left text-espresso uppercase hover:text-gold"
                >
                  Client Account
                </button>
                <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)} className="block text-espresso hover:text-gold">
                  Wishlist ({wishlistCount})
                </Link>
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>

      <main className="space-storefront relative z-10 flex-1">
        <Outlet />
      </main>

      <footer className="space-storefront relative z-10 border-t border-stone bg-[#060A16]/80 text-obsidian backdrop-blur-md">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 sm:grid-cols-2 md:grid-cols-4 lg:px-8">
          <div>
            <img
              src="/aconflex-logo.png"
              alt="ACONFLEX Fashion & Apparel"
              className="h-14 w-auto object-contain"
            />
            <p className="mt-4 text-xs leading-relaxed text-espresso">
              {footerDesc}
            </p>
          </div>

          <div>
            <h4 className="text-[11px] font-medium tracking-[0.2em] uppercase">Destinations</h4>
            <ul className="mt-4 space-y-2.5 text-xs text-espresso">
              <li><Link to="/men" className="hover:text-gold">Men</Link></li>
              <li><Link to="/women" className="hover:text-gold">Women</Link></li>
              <li><Link to="/shop" className="hover:text-gold">Shop All</Link></li>
              <li><Link to="/collections" className="hover:text-gold">Collections</Link></li>
              <li><Link to="/gift-cards" className="hover:text-gold">Gift Cards</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-medium tracking-[0.2em] uppercase">Client Support</h4>
            <ul className="mt-4 space-y-2.5 text-xs text-espresso">
              <li><Link to="/policies/shipping" className="hover:text-gold">Shipping Information</Link></li>
              <li><Link to="/policies/returns" className="hover:text-gold">Returns &amp; Exchanges</Link></li>
              <li><Link to="/contact" className="hover:text-gold">Contact Us</Link></li>
              <li>
                <a href={`mailto:${siteConfig.contactEmail}`} className="hover:text-gold">
                  {siteConfig.contactEmail}
                </a>
              </li>
              {siteConfig.phones.map((num) => (
                <li key={num}>
                  <a href={`tel:${num.replace(/\s+/g, '')}`} className="hover:text-gold">
                    {num}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={siteConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gold"
                >
                  Instagram (@aconflex_fashion)
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-medium tracking-[0.2em] uppercase">House</h4>
            <ul className="mt-4 space-y-2.5 text-xs text-espresso">
              <li><Link to="/about" className="hover:text-gold">About</Link></li>
              <li><Link to="/policies/privacy" className="hover:text-gold">Privacy Policy</Link></li>
              <li><Link to="/policies/terms" className="hover:text-gold">Terms &amp; Conditions</Link></li>
              <li>
                <button
                  type="button"
                  onClick={() => setCookieSettingsOpen(true)}
                  className="hover:text-gold"
                >
                  Cookie Settings
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-stone px-6 py-6 text-center text-[11px] tracking-[0.18em] text-espresso uppercase">
          © {new Date().getFullYear()} {siteConfig.brandName}. All rights reserved.
        </div>
      </footer>

      <CartDrawer />
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <AconflexAiLauncher />
      <WhatsAppButton configuredNumber={whatsappNumber} />
      <CookieConsentBanner
        forceOpen={cookieSettingsOpen}
        onForceClose={() => setCookieSettingsOpen(false)}
      />
    </div>
  );
}
