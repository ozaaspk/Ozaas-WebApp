import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { MotionConfig } from 'motion/react';
import { CartFlyOverlay, FlyingItem } from './components/CartFlyOverlay';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LocationSelectorModal } from './components/LocationSelectorModal';
import { MobileBottomNav, MobileTab } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/PWAControls';
import { SplashScreen } from './components/SplashScreen';
import { StorefrontView } from './components/StorefrontView';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppRoute, Product } from './types/store';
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

const GOOGLE_MAPS_API_KEY =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || '';

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  store: '/',
  admin: '/admin',
  about: '/about',
  contact: '/contact',
  privacy: '/privacy-policy',
  terms: '/terms',
  disclaimer: '/disclaimer',
  shipping: '/shipping-policy',
};

function getRouteFromPathname(pathname: string): AppRoute {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/about')) return 'about';
  if (pathname.startsWith('/contact')) return 'contact';
  if (pathname.startsWith('/privacy')) return 'privacy';
  if (pathname.startsWith('/terms')) return 'terms';
  if (pathname.startsWith('/disclaimer')) return 'disclaimer';
  if (pathname.startsWith('/shipping')) return 'shipping';
  return 'store';
}

function getInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'store';
  return getRouteFromPathname(window.location.pathname);
}

function OzaasAppShell() {
  const {
    addToCart,
    customerLocation,
    openLocationModal,
    closeLocationModal,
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
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeMobileTab, setActiveMobileTab] = useState<MobileTab>('home');
  const [flyingItems, setFlyingItems] = useState<FlyingItem[]>([]);
  const [cartShakeKey, setCartShakeKey] = useState(0);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const cartButtonRef = useRef<HTMLButtonElement | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const flyIdRef = useRef(1);
  const splashPromptedRef = useRef(false);

  useEffect(() => {
    void initAnalyticsSession();
  }, []);

  useEffect(() => {
    const path = ROUTE_TO_PATH[route] || '/';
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
    if (
      !splashPromptedRef.current &&
      route === 'store' &&
      !customerLocation?.confirmed
    ) {
      splashPromptedRef.current = true;
      window.setTimeout(() => {
        openLocationModal();
      }, 140);
    }
  }, [route, customerLocation?.confirmed, openLocationModal]);

  const triggerAddToCart = useCallback(
    (product: Product, quantity = 1, sourceEl?: HTMLElement | null) => {
      if (product.stockStatus === 'Out of Stock') return;

      addToCart(product, quantity);
      trackAddToCartEvent(product, quantity);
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
        { id, image: product.image, startX, startY, endX, endY },
      ]);
    },
    [addToCart]
  );

  const handleFlyComplete = useCallback((id: number) => {
    setFlyingItems((prev) => prev.filter((item) => item.id !== id));
    setCartShakeKey((k) => k + 1);
    playCartImpactSound();
  }, []);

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

      <div className="h-[100dvh] md:h-auto md:min-h-screen flex flex-col overflow-hidden md:overflow-visible bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#F4F3EF] transition-colors duration-300">
        <Header
          currentRoute={route}
          activeNavKey={activeNavKey}
          onNavigate={navigateTo}
          onOpenCart={() => setIsCartOpen(true)}
          cartButtonRef={cartButtonRef}
          cartShakeKey={cartShakeKey}
        />

        <div className="hidden md:block md:h-[65px] shrink-0" aria-hidden="true" />

        <div
          ref={scrollAreaRef}
          data-ozaas-scroll="true"
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden md:overflow-visible overscroll-y-contain flex flex-col"
        >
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
                onSelectProduct={(product) => setSelectedProduct(product)}
                onQuickAdd={(product, sourceEl) =>
                  triggerAddToCart(product, 1, sourceEl)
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
                ) : (
                  <PolicyPagesView route={route} onNavigate={navigateTo} />
                )}
              </Suspense>
            )}
          </div>

          <Footer onNavigate={navigateTo} />
        </div>

        <MobileBottomNav
          activeTab={activeMobileTab}
          onSelectTab={handleMobileTab}
          cartShakeKey={cartShakeKey}
        />

        <Suspense fallback={null}>
          {isCartOpen && (
            <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
          )}
          {selectedProduct && (
            <ProductDetailModal
              product={selectedProduct}
              onClose={() => setSelectedProduct(null)}
              onAddToCart={(product, qty, sourceEl) =>
                triggerAddToCart(product, qty, sourceEl)
              }
            />
          )}
          {isLoginModalOpen && (
            <AccountModal onOpenAdmin={() => navigateTo('admin')} />
          )}
        </Suspense>

        <LocationSelectorModal />

        <CartFlyOverlay items={flyingItems} onComplete={handleFlyComplete} />

        <OfflineIndicator />
      </div>
    </>
  );
}

export default function App() {
  const shell = (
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

  if (!GOOGLE_MAPS_API_KEY) {
    return shell;
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      language="en"
      region="PK"
      libraries={['marker']}
    >
      {shell}
    </APIProvider>
  );
}
