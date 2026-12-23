import React from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Home, Search, ShoppingBag, Store, User } from 'lucide-react';
import { AnimatedNumber } from './AnimatedNumber';
import { useStore } from '../context/StoreContext';

export type MobileTab = 'home' | 'shop' | 'search' | 'cart' | 'account';

interface MobileBottomNavProps {
  activeTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  cartShakeKey?: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  cartShakeKey = 0,
}) => {
  const { cartCount } = useStore();

  const items: { id: MobileTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { id: 'shop', label: 'Shop', icon: <Store className="h-5 w-5" /> },
    { id: 'search', label: 'Search', icon: <Search className="h-5 w-5" /> },
    {
      id: 'cart',
      label: 'Cart',
      icon: (
        <motion.span
          key={`mob-bag-${cartShakeKey}`}
          animate={
            cartShakeKey > 0
              ? { rotate: [0, -16, 16, -12, 8, 0], scale: [1, 1.2, 0.95, 1] }
              : { rotate: 0, scale: 1 }
          }
          transition={{ duration: 0.42 }}
          className="inline-flex"
        >
          <ShoppingBag className="h-5 w-5" />
        </motion.span>
      ),
      badge: cartCount,
    },
    { id: 'account', label: 'Account', icon: <User className="h-5 w-5" /> },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-gray-200/90 dark:border-white/10 bg-white/95 dark:bg-[#071A1B]/95 backdrop-blur-md pb-safe transition-colors duration-300"
    >
      <LayoutGroup id="ozaas-mobile-bottom">
        <div className="grid grid-cols-5 items-center h-[52px]">
          {items.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] w-full transition-colors duration-300 ${
                  isActive
                    ? 'text-[#E05A36] dark:text-[#F59E0B]'
                    : 'text-[#0F3D3E]/70 dark:text-[#FAF9F6]/70 hover:text-[#0F3D3E] dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="ozaas-mobile-bottom-active"
                    transition={{
                      type: 'spring',
                      stiffness: 175,
                      damping: 24,
                      mass: 1.05,
                    }}
                    className="absolute inset-x-2 inset-y-1 rounded-xl bg-[#E05A36]/10 dark:bg-[#F59E0B]/15"
                  />
                )}
              <span className="relative z-10 flex items-center justify-center">
                {item.icon}
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <AnimatePresence mode="popLayout">
                    <motion.span
                      key="mobile-cart-badge"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="font-mono-num absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E05A36] px-1 text-[10px] font-bold text-white shadow-sm"
                    >
                      <AnimatedNumber value={item.badge} durationMs={1500} />
                    </motion.span>
                  </AnimatePresence>
                )}
              </span>
              <span className="relative z-10 mt-0.5 text-[10px] font-semibold tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </motion.button>
          );
        })}
        </div>
      </LayoutGroup>
    </nav>
  );
};
