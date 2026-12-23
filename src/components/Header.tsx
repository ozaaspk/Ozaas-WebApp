import React, { useEffect, useRef } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Heart, MapPin, ShoppingBag, User as UserIcon } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { AnimatedNumber } from './AnimatedNumber';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { cleanLocationDisplayLabel } from '../data/karachiAreas';
import { AppRoute } from '../types/store';

interface HeaderProps {
  currentRoute: AppRoute;
  activeNavKey: string;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOpenCart: () => void;
  cartButtonRef?: React.RefObject<HTMLButtonElement | null>;
  cartShakeKey?: number;
}

interface NavLinkItem {
  key: string;
  route: AppRoute;
  label: string;
  sectionId?: string;
}

const DESKTOP_NAV_LINKS: NavLinkItem[] = [
  { key: 'shop', route: 'store', label: 'Shop', sectionId: 'catalog' },
  { key: 'collections', route: 'store', label: 'Collections', sectionId: 'collections' },
  { key: 'track', route: 'track', label: 'Track Order' },
  { key: 'about', route: 'about', label: 'About Us' },
  { key: 'contact', route: 'contact', label: 'Contact Us' },
];

const MOBILE_APP_LINKS: NavLinkItem[] = [
  { key: 'shop', route: 'store', label: 'Shop', sectionId: 'catalog' },
  { key: 'collections', route: 'store', label: 'Collections', sectionId: 'collections' },
  { key: 'track', route: 'track', label: 'Track' },
  { key: 'about', route: 'about', label: 'About' },
  { key: 'contact', route: 'contact', label: 'Contact' },
];

export const Header: React.FC<HeaderProps> = ({
  activeNavKey,
  onNavigate,
  onOpenCart,
  cartButtonRef,
  cartShakeKey = 0,
}) => {
  const {
    cartCount,
    wishlistCount,
    openWishlistDrawer,
    customerLocation,
    openLocationModal,
  } = useStore();
  const { user, userOrders, openLoginModal } = useAuth();
  const mobileNavRef = useRef<HTMLElement | null>(null);
  const mobileBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const firstName = user?.displayName?.trim().split(/\s+/)[0] || 'Account';

  const locationLabel = customerLocation?.confirmed
    ? cleanLocationDisplayLabel(customerLocation.areaLabel)
    : 'Select Location';

  useEffect(() => {
    const nav = mobileNavRef.current;
    const activeBtn = mobileBtnRefs.current[activeNavKey];
    if (nav && activeBtn && nav.scrollWidth > nav.clientWidth + 2) {
      const targetLeft =
        activeBtn.offsetLeft - nav.clientWidth / 2 + activeBtn.clientWidth / 2;
      nav.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [activeNavKey]);

  return (
    <header className="sticky top-0 inset-x-0 shrink-0 z-40 border-b border-gray-200/80 dark:border-white/10 bg-[#FAF9F6]/95 dark:bg-[#071A1B]/95 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex h-12 md:h-16 max-w-7xl items-center justify-between gap-1.5 sm:gap-5 px-2 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Logo + Desktop Delivery Location Trigger */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="flex items-center whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D3E] dark:focus-visible:ring-[#F59E0B] rounded-lg px-0.5 py-0.5"
            aria-label="OZAAS Home"
          >
            <BrandLogo variant="header" />
          </button>

          <button
            type="button"
            onClick={openLocationModal}
            aria-label="Change delivery location"
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-gray-200/90 dark:border-white/15 bg-white dark:bg-[#0D2728] px-2.5 py-1.5 text-left transition hover:border-[#0F3D3E]/40 dark:hover:border-white/30 hover:bg-gray-50 dark:hover:bg-[#133536] max-w-[185px] lg:max-w-[220px]"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E05A36] dark:text-[#F59E0B]" />
            <span className="flex flex-col leading-tight min-w-0">
              <span className="text-[9px] font-semibold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/55">
                Deliver to
              </span>
              <span className="truncate text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                {locationLabel}
              </span>
            </span>
          </button>
        </div>

        {/* Zone 2: Clean Customer Top Bar Navigation */}
        <LayoutGroup id="ozaas-desktop-nav">
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#112425]/85 dark:text-[#FAF9F6]/85"
          >
            {DESKTOP_NAV_LINKS.map((item) => {
              const isActive = item.key === activeNavKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigate(item.route, item.sectionId)}
                  className={`relative whitespace-nowrap shrink-0 px-1.5 py-1.5 rounded-lg transition-colors duration-300 ${
                    isActive
                      ? 'font-semibold text-[#E05A36] dark:text-[#F59E0B]'
                      : 'hover:text-[#0F3D3E] dark:hover:text-[#F59E0B] hover:bg-black/[0.03] dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="ozaas-desktop-nav-underline"
                      transition={{
                        type: 'spring',
                        stiffness: 175,
                        damping: 24,
                        mass: 1.05,
                      }}
                      className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-[#E05A36] dark:bg-[#F59E0B]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </LayoutGroup>

        {/* Zone 3: Theme Toggle + Wishlist + Google Account + Animated Cart */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <ThemeToggle />

          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={openWishlistDrawer}
            aria-label={`Open wishlist (${wishlistCount} saved items)`}
            title="Saved Wishlist"
            className={`relative h-8 sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border bg-white dark:bg-[#0D2728] text-xs font-semibold shadow-xs transition whitespace-nowrap shrink-0 px-2 sm:px-3 ${
              wishlistCount > 0
                ? 'border-[#E05A36]/40 dark:border-[#F59E0B]/40 text-[#112425] dark:text-[#FAF9F6] hover:border-[#E05A36]'
                : 'border-gray-200 dark:border-white/15 text-[#112425] dark:text-[#FAF9F6] hover:border-[#0F3D3E]/45 hover:bg-gray-50 dark:hover:bg-[#133536]'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${
                wishlistCount > 0
                  ? 'text-[#E05A36] dark:text-[#F59E0B] fill-current'
                  : 'text-[#0F3D3E] dark:text-[#5EEAD4]'
              }`}
            />
            <span className="hidden lg:inline">Wishlist</span>
            {wishlistCount > 0 && (
              <span className="font-mono-num inline-flex min-w-[16px] sm:min-w-[18px] items-center justify-center rounded-md bg-[#E05A36]/15 dark:bg-[#F59E0B]/20 px-1 py-0.5 text-[10px] font-bold text-[#E05A36] dark:text-[#F59E0B]">
                <AnimatedNumber value={wishlistCount} durationMs={1400} />
              </span>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={() => openLoginModal(user ? 'orders' : 'account')}
            aria-label={user ? `OZAAS account for ${firstName}` : 'Sign in with Google'}
            className={`h-8 sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-xs font-semibold text-[#112425] dark:text-[#FAF9F6] shadow-xs transition hover:border-[#0F3D3E]/45 hover:bg-gray-50 dark:hover:bg-[#133536] dark:hover:border-white/30 whitespace-nowrap shrink-0 ${
              user ? 'px-2 sm:px-3' : 'px-2.5 sm:px-3.5'
            }`}
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={firstName}
                referrerPolicy="no-referrer"
                className="h-5 w-5 rounded-full object-cover shrink-0"
              />
            ) : (
              <UserIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#0F3D3E] dark:text-[#5EEAD4] shrink-0" />
            )}
            <span
              className={`text-[11px] sm:text-xs whitespace-nowrap ${
                user ? 'hidden sm:inline' : 'inline'
              }`}
            >
              {user ? firstName : 'Sign In'}
            </span>
            {user && userOrders.length > 0 && (
              <span className="font-mono-num hidden lg:inline-flex h-4 min-w-[16px] items-center justify-center rounded-md bg-[#0F3D3E]/10 dark:bg-[#5EEAD4]/20 px-1 text-[10px] font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                <AnimatedNumber value={userOrders.length} durationMs={1500} />
              </span>
            )}
          </motion.button>

          <motion.button
            ref={cartButtonRef}
            key={`header-cart-shake-${cartShakeKey}`}
            type="button"
            initial={cartShakeKey > 0 ? { scale: 1, rotate: 0 } : false}
            animate={
              cartShakeKey > 0
                ? {
                    rotate: [0, -10, 10, -8, 6, -3, 0],
                    scale: [1, 1.15, 0.95, 1.07, 1],
                    y: [0, -3, 1, -1, 0],
                  }
                : { scale: 1, rotate: 0 }
            }
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            whileTap={{ scale: 0.93 }}
            onClick={onOpenCart}
            className="relative h-8 sm:min-h-[40px] flex items-center gap-1.5 sm:gap-2 rounded-xl bg-emerald-luxury px-2.5 sm:px-4 py-1 sm:py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:opacity-95 whitespace-nowrap shrink-0 border border-white/10"
            aria-label={`Open shopping cart with ${cartCount} items`}
          >
            <motion.span
              key={`bag-${cartShakeKey}`}
              animate={
                cartShakeKey > 0
                  ? { rotate: [0, -18, 18, -12, 8, 0] }
                  : { rotate: 0 }
              }
              transition={{ duration: 0.42 }}
              className="inline-flex"
            >
              <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            </motion.span>
            <span className="hidden sm:inline">Cart</span>
            <AnimatePresence mode="popLayout">
              <motion.span
                key="header-cart-badge"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="font-mono-num inline-flex min-w-[18px] sm:min-w-[20px] items-center justify-center rounded-md bg-white/20 px-1 sm:px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-white"
              >
                <AnimatedNumber value={cartCount} durationMs={1500} />
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Mobile Stylish WebApp Top Sub-Navbar: Location icon-only trigger + balanced full-width nav buttons */}
      <div className="md:hidden border-t border-gray-200/70 dark:border-white/10 bg-[#FAF9F6]/95 dark:bg-[#0B2021]/95">
        <div className="flex h-10 items-center gap-1.5 px-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={openLocationModal}
            aria-label={`Change delivery location (Current: ${locationLabel})`}
            title={`Deliver to: ${locationLabel}`}
            className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#E05A36] dark:text-[#F59E0B] shadow-xs hover:border-[#0F3D3E]/40"
          >
            <MapPin className="h-4 w-4 shrink-0" />
          </motion.button>

          <span
            aria-hidden="true"
            className="h-4 w-px shrink-0 bg-gray-200 dark:bg-white/15"
          />

          <LayoutGroup id="ozaas-mobile-nav">
            <nav
              ref={mobileNavRef}
              aria-label="Mobile quick navigation"
              className="no-scrollbar flex flex-1 min-w-0 items-center justify-between gap-1 overflow-x-auto"
            >
              {MOBILE_APP_LINKS.map((item) => {
                const isActive = item.key === activeNavKey;
                return (
                  <motion.button
                    key={item.key}
                    ref={(el) => {
                      mobileBtnRefs.current[item.key] = el;
                    }}
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    onClick={() => onNavigate(item.route, item.sectionId)}
                    className={`relative flex-auto shrink-0 inline-flex items-center justify-center rounded-lg px-2 py-1.5 text-[10.5px] sm:text-[11px] font-semibold whitespace-nowrap transition-colors duration-300 ${
                      isActive
                        ? 'text-white'
                        : 'border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#112425]/85 dark:text-[#FAF9F6]/85'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="ozaas-mobile-nav-pill"
                        transition={{
                          type: 'spring',
                          stiffness: 175,
                          damping: 24,
                          mass: 1.05,
                        }}
                        className="absolute inset-0 rounded-lg bg-terracotta-cta shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </motion.button>
                );
              })}
            </nav>
          </LayoutGroup>
        </div>
      </div>
    </header>
  );
};
