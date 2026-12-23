import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { CartFlyOverlay, FlyingItem } from './components/CartFlyOverlay';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { MobileBottomNav, MobileTab } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/PWAControls';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { SplashScreen } from './components/SplashScreen';
import { StorefrontView } from './components/StorefrontView';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppRoute, Product, ProductSelection } from './types/store';
import {
  initAnalyticsSession,
  trackAddToCartEvent,
  trackPageView,
} from './utils/analytics';
import { scrollToSectionSafely, scrollToTopSafely } from './utils/scroll';
import { playAddToCartSound, playCartImpactSound } from './utils/soundEffects';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const PolicyPagesView = lazy(() =>
  import('./components/PolicyPagesView').then((m) => ({
    default: m.PolicyPagesView,
  }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const WishlistDrawer = lazy(() =>
  import('./components/WishlistDrawer').then((m) => ({
    default: m.WishlistDrawer,
  }))
);
const ProductQuickViewModal = lazy(() =>
  import('./components/ProductQuickViewModal').then((m) => ({
    default: m.ProductQuickViewModal,
  }))
);
const ProductDetailModal = lazy(() =>
  import('./components/ProductDetailModal').then((m) => ({
    default: m.ProductDetailModal,
  }))
);
const AccountModal = lazy(() =>
  import('./components/AccountModal').then((m) => ({
    default: m.AccountModal,
  }))
);
const LocationSelectorModal = lazy(() =>
  import('./components/LocationSelectorModal').then((m) => ({
    default: m.LocationSelectorModal,
  }))
);
const OrderTrackerView = lazy(() =>
  import('./components/OrderTrackerView').then((m) => ({
    default: m.OrderTrackerView,
  }))
);

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  store: '/',
  track: '/track-order',
  admin: '/admin',
  about: '/about',
  contact: '/contact',
  privacy: '/privacy-policy',
  terms: '/terms',
  disclaimer: '/disclaimer',
  shipping: '/shipping-policy',
  'data-deletion': '/data-deletion',
};

const ROUTE_TITLES: Record<AppRoute, string> = {
  store: 'OZAAS — Ideas Life | Official Thermex™ Storefront',
  track: 'Track Your Order — OZAAS (ozaaspk.com)',
  admin: 'Admin Dashboard — OZAAS',
  about: 'About OZAAS — Authorized Thermex™ Storefront',
  contact: 'Contact Us — OZAAS Customer Support',
  privacy: 'Privacy Policy — OZAAS (ozaaspk.com)',
  terms: 'Terms of Service — OZAAS (ozaaspk.com)',
  disclaimer: 'Disclaimer — OZAAS (ozaaspk.com)',
  shipping: 'Shipping & Return Policy — OZAAS (ozaaspk.com)',
  'data-deletion': 'User Data & Account Deletion — OZAAS (ozaaspk.com)',
};

function getRouteFromPathname(pathname: string): AppRoute {
  const normalized = pathname.toLowerCase();
  if (normalized.startsWith('/track')) return 'track';
  if (normalized.startsWith('/admin')) return 'admin';
  if (normalized.startsWith('/about')) return 'about';
  if (normalized.startsWith('/contact')) return 'contact';
  if (normalized.startsWith('/privacy') || normalized.startsWith('/cookie')) return 'privacy';
  if (normalized.startsWith('/terms')) return 'terms';
  if (normalized.startsWith('/disclaimer')) return 'disclaimer';
  if (
    normalized.startsWith('/shipping') ||
    normalized.startsWith('/refund') ||
    normalized.startsWith('/return')
  ) {
    return 'shipping';
  }
  if (
    normalized.startsWith('/data-deletion') ||
    normalized.startsWith('/account-deletion') ||
    normalized.startsWith('/delete-account')
  ) {
    return 'data-deletion';
  }
  return 'store';
}

function getInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'store';
  const params = new URLSearchParams(window.location.search);
  if (params.has('order')) return 'track';
  return getRouteFromPathname(window.location.pathname);
}

function OzaasAppShell() {
  const {
    products,
    addToCart,
    isLocationModalOpen,
    closeLocationModal,
    isWishlistOpen,
    closeWishlistDrawer,
  } = useStore();
  const { user, isLoginModalOpen, openLoginModal } = useAuth();
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [activeNavKey, setActiveNavKey] = useState<string>(() => {
    const initial = getInitialRoute();
    return initial === 'store' ? 'shop' : initial;
  });
  const [showSplash, setShowSplash] = useState<boolean>(
    () => getInitialRoute() !== 'admin'
  );
  const [trackingOrderId, setTrackingOrderId] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('order')?.trim() || '';
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeMobileTab, setActiveMobileTab] = useState<MobileTab>('home');
  const [flyingItems, setFlyingItems] = useState<FlyingItem[]>([]);
  const [cartShakeKey, setCartShakeKey] = useState(0);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const cartButtonRef = useRef<HTMLButtonElement | null>(null);
  const flyIdRef = useRef(1);
  const deepLinkedProductAppliedRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void initAnalyticsSession();
    }, 350);
    return () => window.clearTimeout(timer);
  }, []);

  // Open product directly when landing from Meta Ads / Catalog (?product=<id>)
  useEffect(() => {
    if (deepLinkedProductAppliedRef.current || products.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get('product')?.trim();
    if (!productParam) {
      deepLinkedProductAppliedRef.current = true;
      return;
    }
    const matched = products.find((p) => p.id === productParam);
    deepLinkedProductAppliedRef.current = true;
    if (matched) {
      setSelectedProduct(matched);
    }
  }, [products]);

  const handleOpenProductDetail = useCallback((product: Product) => {
    setSelectedProduct(product);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('product', product.id);
      window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    } catch {
      // Ignore URL update error
    }
  }, []);

  const handleCloseProductDetail = useCallback(() => {
    setSelectedProduct(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('product')) {
        url.searchParams.delete('product');
        const qs = url.searchParams.toString();
        window.history.replaceState({}, '', `${url.pathname}${qs ? `?${qs}` : ''}`);
      }
    } catch {
      // Ignore URL update error
    }
  }, []);

  useEffect(() => {
    const path = ROUTE_TO_PATH[route] || '/';
    document.title = ROUTE_TITLES[route] || ROUTE_TITLES.store;
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute('href', `https://ozaaspk.com${path}`);
    }
    trackPageView(path);
  }, [route]);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () =>
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const nextRoute = getRouteFromPathname(window.location.pathname);
      setRoute(nextRoute);
      setActiveNavKey(nextRoute === 'store' ? 'shop' : nextRoute);
      setActiveMobileTab('home');
      if (nextRoute !== 'store') {
        closeLocationModal();
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [closeLocationModal]);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  const triggerAddToCart = useCallback(
    (
      product: Product,
      quantity = 1,
      sourceEl?: HTMLElement | null,
      selection?: ProductSelection
    ) => {
      if (product.stockStatus === 'Out of Stock') return;

      addToCart(product, quantity, selection);
      trackAddToCartEvent(product, quantity, selection?.unitPricePkr);
      playAddToCartSound();

      const sourceRect = sourceEl?.getBoundingClientRect();
      const targetRect = cartButtonRef.current?.getBoundingClientRect();

      const startX =
        sourceRect && sourceRect.width > 0
          ? sourceRect.left + sourceRect.width / 2
          : window.innerWidth / 2;
      const startY =
        sourceRect && sourceRect.height > 0
          ? sourceRect.top + sourceRect.height / 2
          : window.innerHeight / 2;

      const endX =
        targetRect && targetRect.width > 0
          ? targetRect.left + targetRect.width / 2
          : window.innerWidth - 44;
      const endY =
        targetRect && targetRect.height > 0
          ? targetRect.top + targetRect.height / 2
          : 28;

      const id = flyIdRef.current++;
      setFlyingItems((prev) => [
        ...prev,
        {
          id,
          image: selection?.selectedImage || product.image,
          startX,
          startY,
          endX,
          endY,
        },
      ]);
    },
    [addToCart]
  );

  const handleFlyComplete = useCallback((id: number) => {
    setFlyingItems((prev) => prev.filter((item) => item.id !== id));
    setCartShakeKey((k) => k + 1);
    playCartImpactSound();
  }, []);

  const openOrderTracker = useCallback(
    (orderId?: string) => {
      const cleanId = (orderId || '').trim().toUpperCase();
      setTrackingOrderId(cleanId);
      const nextUrl = cleanId
        ? `/track-order?order=${encodeURIComponent(cleanId)}`
        : '/track-order';
      if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }
      closeLocationModal();
      setRoute('track');
      setActiveNavKey('track');
      setActiveMobileTab('home');
      scrollToTopSafely();
    },
    [closeLocationModal]
  );

  const navigateTo = useCallback(
    (target: AppRoute, sectionId?: string) => {
      const targetPath = ROUTE_TO_PATH[target] || '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      if (target !== 'store') {
        closeLocationModal();
      }
      setRoute(target);
      setActiveNavKey(
        target === 'store'
          ? sectionId === 'collections'
            ? 'collections'
            : 'shop'
          : target
      );
      setActiveMobileTab(
        target === 'store' && sectionId === 'catalog' ? 'shop' : 'home'
      );

      if (target === 'store' && sectionId) {
        window.setTimeout(() => {
          scrollToSectionSafely(sectionId);
        }, 60);
      } else {
        scrollToTopSafely();
      }
    },
    [closeLocationModal]
  );

  const handleMobileTab = (tab: MobileTab) => {
    setActiveMobileTab(tab);
    if (tab === 'home') {
      navigateTo('store');
    } else if (tab === 'shop') {
      navigateTo('store', 'catalog');
    } else if (tab === 'search') {
      navigateTo('store', 'catalog');
      window.setTimeout(() => {
        searchInputRef.current?.focus({ preventScroll: true });
      }, 280);
    } else if (tab === 'cart') {
      setIsCartOpen(true);
    } else if (tab === 'account') {
      openLoginModal(user ? 'orders' : 'account');
    }
  };

  return (
    <>
      <SplashScreen visible={showSplash} onFinish={handleSplashFinish} />

      <div className="min-h-screen flex flex-col overflow-x-clip bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#F4F3EF] transition-colors duration-300">
        <Header
          currentRoute={route}
          activeNavKey={activeNavKey}
          onNavigate={navigateTo}
          onOpenCart={() => setIsCartOpen(true)}
          cartButtonRef={cartButtonRef}
          cartShakeKey={cartShakeKey}
        />

        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <div className="flex-1">
          {route === 'store' ? (
            <StorefrontView
              searchInputRef={searchInputRef}
              onSelectProduct={handleOpenProductDetail}
              onQuickViewProduct={(product) => setQuickViewProduct(product)}
              onQuickAdd={(product, sourceEl, selection) =>
                triggerAddToCart(product, 1, sourceEl, selection)
              }
            />
          ) : (
            <Suspense
              fallback={
                <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-gray-500 dark:text-[#FAF9F6]/60">
                  Loading...
                </div>
              }
            >
              {route === 'admin' ? (
                <AdminDashboard onBackToStore={() => navigateTo('store')} />
              ) : route === 'track' ? (
                <OrderTrackerView
                  initialOrderId={trackingOrderId}
                  onBackToStore={() => navigateTo('store')}
                />
              ) : (
                <PolicyPagesView route={route} onNavigate={navigateTo} />
              )}
            </Suspense>
          )}
        </div>

        <div className="pb-[64px] md:pb-0">
          <Footer onNavigate={navigateTo} />
        </div>

        <MobileBottomNav
          activeTab={activeMobileTab}
          onSelectTab={handleMobileTab}
          cartShakeKey={cartShakeKey}
        />

        <Suspense fallback={null}>
          {isCartOpen && (
            <CartDrawer
              isOpen={isCartOpen}
              onClose={() => setIsCartOpen(false)}
              onTrackOrder={openOrderTracker}
            />
          )}
          {isWishlistOpen && (
            <WishlistDrawer
              isOpen={isWishlistOpen}
              onClose={closeWishlistDrawer}
              onSelectProduct={handleOpenProductDetail}
              onMoveToCart={(product, selection) =>
                triggerAddToCart(product, 1, undefined, selection)
              }
            />
          )}
          {quickViewProduct && (
            <ProductQuickViewModal
              product={quickViewProduct}
              onClose={() => setQuickViewProduct(null)}
              onOpenFullDetails={(prod) => {
                setQuickViewProduct(null);
                handleOpenProductDetail(prod);
              }}
              onAddToCart={(product, qty, sourceEl, selection) =>
                triggerAddToCart(product, qty, sourceEl, selection)
              }
            />
          )}
          {selectedProduct && (
            <ProductDetailModal
              product={selectedProduct}
              onClose={handleCloseProductDetail}
              onAddToCart={(product, qty, sourceEl, selection) =>
                triggerAddToCart(product, qty, sourceEl, selection)
              }
            />
          )}
          {isLoginModalOpen && (
            <AccountModal
              onOpenAdmin={() => navigateTo('admin')}
              onNavigate={navigateTo}
            />
          )}
          {isLocationModalOpen && <LocationSelectorModal />}
        </Suspense>

        <ScrollToTopButton
          hidden={
            showSplash ||
            isCartOpen ||
            isWishlistOpen ||
            Boolean(quickViewProduct) ||
            Boolean(selectedProduct) ||
            isLoginModalOpen ||
            isLocationModalOpen
          }
        />

        <CartFlyOverlay items={flyingItems} onComplete={handleFlyComplete} />

        <OfflineIndicator />
      </div>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <AuthProvider>
            <StoreProvider>
              <OzaasAppShell />
            </StoreProvider>
          </AuthProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

