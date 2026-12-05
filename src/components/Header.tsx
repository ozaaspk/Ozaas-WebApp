import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, MapPin, ShoppingBag, User as UserIcon } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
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
  { key: 'about', route: 'about', label: 'About Us' },
  { key: 'contact', route: 'contact', label: 'Contact Us' },
];

const MOBILE_APP_LINKS: NavLinkItem[] = [
  { key: 'shop', route: 'store', label: 'Shop', sectionId: 'catalog' },
  { key: 'collections', route: 'store', label: 'Collections', sectionId: 'collections' },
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
  const { cartCount, customerLocation, openLocationModal } = useStore();
  const { user, userOrders, openLoginModal } = useAuth();
  const mobileNavRef = useRef<HTMLElement | null>(null);
  const mobileBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const firstName = user?.displayName?.trim().split(/\s+/)[0] || 'Account';

  const locationLabel = customerLocation?.confirmed
    ? customerLocation.areaLabel
    : 'Select Location';

  // Horizontally center active mobile nav tab strictly inside its own track (never touching page vertical scroll)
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
    <header className="relative md:fixed md:top-0 md:inset-x-0 shrink-0 z-40 border-b border-gray-200/80 dark:border-white/10 bg-[#FAF9F6]/95 dark:bg-[#071A1B]/95 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex h-11 md:h-16 max-w-7xl items-center justify-between gap-2 sm:gap-6 px-3 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Logo + Delivery Location Trigger */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="flex items-center whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D3E] dark:focus-visible:ring-[#F59E0B] rounded-lg"
            aria-label="OZAAS Home"
          >
            <BrandLogo variant="header" />
          </button>

          <button
            type="button"
            onClick={openLocationModal}
            aria-label="Change delivery location"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-gray-200/90 dark:border-white/15 bg-white dark:bg-[#0D2728] px-2.5 py-1.5 text-left transition hover:border-[#0F3D3E]/40 dark:hover:border-white/30 max-w-[180px] lg:max-w-[215px]"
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
                className={`relative whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                  isActive
                    ? 'font-semibold text-[#E05A36] dark:text-[#F59E0B]'
                    : 'hover:text-[#0F3D3E] dark:hover:text-[#F59E0B]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="ozaas-desktop-nav-underline"
                    transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#E05A36] dark:bg-[#F59E0B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Google Account + Animated Cart */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeToggle />

          <button
            type="button"
            onClick={() => openLoginModal(user ? 'orders' : 'account')}
            aria-label={user ? `OZAAS account for ${firstName}` : 'Sign in with Google'}
            className={`h-8 sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-xs font-semibold text-[#112425] dark:text-[#FAF9F6] transition hover:border-[#0F3D3E]/40 dark:hover:border-white/30 whitespace-nowrap shrink-0 ${
              user ? 'px-1.5 sm:px-3' : 'px-2.5 sm:px-3'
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
              <UserIcon className="h-4 w-4 text-[#0F3D3E] dark:text-[#5EEAD4] shrink-0" />
            )}
            <span
              className={`max-w-[74px] truncate text-[11px] sm:text-xs ${
                user ? 'hidden sm:inline' : 'inline'
              }`}
            >
              {user ? firstName : 'Sign In'}
            </span>
            {user && userOrders.length > 0 && (
              <span className="font-mono-num hidden lg:inline-flex h-4 min-w-[16px] items-center justify-center rounded-md bg-[#0F3D3E]/10 dark:bg-[#5EEAD4]/20 px-1 text-[10px] font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                {userOrders.length}
              </span>
            )}
          </button>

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
            whileTap={{ scale: 0.94 }}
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
                key={cartCount}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: [1.35, 1], opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="font-mono-num inline-flex min-w-[18px] sm:min-w-[20px] items-center justify-center rounded-md bg-white/20 px-1 sm:px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-white"
              >
                {cartCount}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Mobile Stylish WebApp Top Sub-Navbar (Zero word clipping, crisp sliding pill) */}
      <div className="md:hidden border-t border-gray-200/70 dark:border-white/10 bg-[#FAF9F6]/95 dark:bg-[#0B2021]/95">
        <div className="flex h-9 items-center gap-1 px-2.5">
          <button
            type="button"
            onClick={openLocationModal}
            aria-label="Change delivery location"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-1.5 py-1 text-[10.5px] font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] shadow-xs active:scale-95 transition"
          >
            <MapPin className="h-3 w-3 shrink-0 text-[#E05A36] dark:text-[#F59E0B]" />
            <span className="max-w-[60px] truncate">{locationLabel}</span>
            <ChevronDown className="h-2.5 w-2.5 shrink-0 opacity-75" />
          </button>

          <span
            aria-hidden="true"
            className="h-4 w-px shrink-0 bg-gray-200 dark:bg-white/15 mx-0.5"
          />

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
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onNavigate(item.route, item.sectionId)}
                  className={`relative shrink-0 rounded-lg px-2 py-1 text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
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
                        stiffness: 340,
                        damping: 28,
                        mass: 0.8,
                      }}
                      className="absolute inset-0 rounded-lg bg-terracotta-cta shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </motion.button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
