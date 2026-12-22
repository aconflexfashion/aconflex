import { MotionConfig } from 'motion/react';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LoadingState } from './components/ui/StateFeedback';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { StorefrontLayout } from './layouts/StorefrontLayout';
import {
  CustomerLoginPage,
  CustomerRegisterPage,
  ForgotPasswordPage,
} from './pages/account/AccountAuthPages';
import {
  AccountAddressesPage,
  AccountLayout,
  AccountOrderDetailPage,
  AccountOrdersPage,
  AccountOverviewPage,
} from './pages/account/AccountPortalPages';

const HomePage = lazy(() => import('./pages/HomePage'));
const GenderLandingPage = lazy(() => import('./pages/GenderLandingPage'));
const ShopPage = lazy(() => import('./pages/ShopPage'));
const CollectionsPage = lazy(() => import('./pages/CollectionsPage'));
const CollectionDetailPage = lazy(() => import('./pages/CollectionDetailPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CartRestorePage = lazy(() => import('./pages/CartRestorePage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const AtelierPage = lazy(() => import('./pages/AtelierPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const OrderConfirmationPage = lazy(() => import('./pages/OrderConfirmationPage'));
const PolicyPage = lazy(() => import('./pages/PolicyPage'));
const GiftCardsPage = lazy(() => import('./pages/GiftCardsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <WishlistProvider>
        <CartProvider>
          <BrowserRouter>
            <Suspense fallback={<LoadingState label="Entering ACONFLEX..." />}>
              <Routes>
                <Route element={<StorefrontLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/men" element={<GenderLandingPage key="MEN" gender="MEN" />} />
                  <Route path="/women" element={<GenderLandingPage key="WOMEN" gender="WOMEN" />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/collections" element={<CollectionsPage />} />
                  <Route path="/collections/:slug" element={<CollectionDetailPage />} />
                  <Route path="/product/:slug" element={<ProductDetailPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/cart/restore/:token" element={<CartRestorePage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
                  <Route path="/about" element={<AtelierPage />} />
                  <Route path="/atelier" element={<AtelierPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/gift-cards" element={<GiftCardsPage />} />
                  <Route path="/policies/:type" element={<PolicyPage />} />

                  <Route path="/account/login" element={<CustomerLoginPage />} />
                  <Route path="/account/register" element={<CustomerRegisterPage />} />
                  <Route path="/account/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/account" element={<AccountLayout />}>
                    <Route index element={<AccountOverviewPage />} />
                    <Route path="orders" element={<AccountOrdersPage />} />
                    <Route path="orders/:orderId" element={<AccountOrderDetailPage />} />
                    <Route path="addresses" element={<AccountAddressesPage />} />
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </CartProvider>
      </WishlistProvider>
    </MotionConfig>
  );
}

export default App;
