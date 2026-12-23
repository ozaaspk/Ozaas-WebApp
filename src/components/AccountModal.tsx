import React, { useEffect, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Heart,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { AppRoute } from '../types/store';
import { buildWhatsAppUrl } from '../utils/formatters';
import { AnimatedNumber, AnimatedPrice } from './AnimatedNumber';
import { BrandLogo } from './BrandLogo';
import { PhoneNumberInput } from './PhoneNumberInput';
import { ProductVisual } from './ProductVisual';
import { WhatsAppIcon } from './WhatsAppIcon';

const GoogleLogoSvg: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const AccountModal: React.FC<{
  onOpenAdmin?: () => void;
  onNavigate?: (route: AppRoute, sectionId?: string) => void;
}> = ({ onOpenAdmin, onNavigate }) => {
  const {
    user,
    profile,
    userOrders,
    ordersLoading,
    ordersError,
    refreshUserOrders,
    authActionLoading,
    authError,
    isLoginModalOpen,
    accountModalTab,
    openLoginModal,
    closeLoginModal,
    signInWithGoogle,
    signOutUser,
    saveUserCheckoutProfile,
    isAdminUser,
  } = useAuth();
  const { customerLocation, wishlistCount, openWishlistDrawer } = useStore();

  const [phoneInput, setPhoneInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (profile) {
      setPhoneInput(profile.phone || '');
      setAddressInput(
        profile.defaultAddress || customerLocation?.formattedAddress || ''
      );
    }
  }, [profile, customerLocation?.formattedAddress]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setSavedNotice(false);
    try {
      await saveUserCheckoutProfile({
        phone: phoneInput.trim(),
        defaultArea: customerLocation?.areaLabel || profile?.defaultArea,
        defaultAddress: addressInput.trim(),
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <AnimatePresence>
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeLoginModal}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: 28, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={user ? 'OZAAS Account & Orders' : 'Sign in to OZAAS'}
            className="relative z-10 flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl sm:rounded-3xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <BrandLogo variant="header" />
              </div>
              <button
                type="button"
                onClick={closeLoginModal}
                aria-label="Close account modal"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!user ? (
              /* Easy 1-Click Google Login for New & Returning OZAAS Users */
              <div className="overflow-y-auto p-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F3D3E]/10 dark:bg-white/10 text-[#0F3D3E] dark:text-[#5EEAD4]">
                  <UserIcon className="h-7 w-7" />
                </div>

                <h2 className="font-display mt-4 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                  Welcome to OZAAS
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-gray-600 dark:text-[#FAF9F6]/75 leading-relaxed">
                  Sign in instantly with your Google account to save your delivery
                  address and track your OZAAS orders across Pakistan &amp; worldwide.
                </p>

                {authError && (
                  <p className="mt-4 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5]">
                    {authError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  disabled={authActionLoading}
                  className="mt-6 min-h-[50px] w-full flex items-center justify-center gap-3 rounded-xl border border-gray-300 dark:border-white/20 bg-white dark:bg-[#071A1B] px-5 py-3 text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] shadow-sm transition hover:border-[#0F3D3E]/50 hover:bg-gray-50 dark:hover:bg-white/10 disabled:opacity-60"
                >
                  <GoogleLogoSvg />
                  <span>
                    {authActionLoading
                      ? 'Connecting to Google...'
                      : 'Continue with Google'}
                  </span>
                </button>

                <div className="mt-5 rounded-xl bg-[#FAF9F6] dark:bg-[#071A1B] p-3.5 text-left text-xs text-gray-600 dark:text-[#FAF9F6]/70 border border-gray-200/80 dark:border-white/10 space-y-1.5">
                  <p className="flex items-center gap-2 font-semibold text-[#112425] dark:text-[#FAF9F6]">
                    <ShieldCheck className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                    <span>Instant Account for New Users</span>
                  </p>
                  <p>
                    No separate password needed — new customers are automatically
                    registered on OZAAS — Ideas Life with one tap.
                  </p>
                </div>

                <p className="mt-4 text-[11px] leading-relaxed text-gray-500 dark:text-[#FAF9F6]/60">
                  By continuing with Google, you agree to our{' '}
                  <a
                    href="/terms"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        closeLoginModal();
                        onNavigate('terms');
                      }
                    }}
                    className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline hover:opacity-80"
                  >
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a
                    href="/privacy-policy"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        closeLoginModal();
                        onNavigate('privacy');
                      }
                    }}
                    className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline hover:opacity-80"
                  >
                    Privacy Policy
                  </a>
                  . Learn how to remove your account on our{' '}
                  <a
                    href="/data-deletion"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        closeLoginModal();
                        onNavigate('data-deletion');
                      }
                    }}
                    className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline hover:opacity-80"
                  >
                    Data Deletion
                  </a>{' '}
                  page.
                </p>
              </div>
            ) : (
              /* Signed-in Account & My Orders View */
              <div className="flex flex-1 flex-col overflow-hidden">
                {/* User Identity Strip */}
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B]/70 px-5 py-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'OZAAS User'}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded-full object-cover border border-gray-200 dark:border-white/20 shrink-0"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-luxury text-sm font-bold text-white shrink-0">
                        {(user.displayName || 'O').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#112425] dark:text-[#FAF9F6]">
                        {user.displayName || 'OZAAS Customer'}
                      </p>
                      <p className="truncate text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isAdminUser && onOpenAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          closeLoginModal();
                          onOpenAdmin();
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#0F3D3E]/25 dark:border-[#5EEAD4]/30 bg-white dark:bg-[#0D2728] px-2.5 py-1.5 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:bg-gray-100 dark:hover:bg-white/10"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Admin</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      disabled={authActionLoading}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-[#FAF9F6]/85 hover:bg-gray-100 dark:hover:bg-white/10 shrink-0"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>

                {/* Tabs */}
                <LayoutGroup id="account-modal-tabs">
                  <div className="grid grid-cols-2 gap-1.5 border-b border-gray-200 dark:border-white/10 px-5 py-2.5 bg-white dark:bg-[#0D2728]">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => openLoginModal('account')}
                      className={`relative min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors duration-300 ${
                        accountModalTab === 'account'
                          ? 'text-white'
                          : 'text-gray-600 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10'
                      }`}
                    >
                      {accountModalTab === 'account' && (
                        <motion.span
                          layoutId="account-tab-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 175,
                            damping: 24,
                            mass: 1.05,
                          }}
                          className="absolute inset-0 rounded-xl bg-emerald-luxury shadow-xs"
                        />
                      )}
                      <UserIcon className="relative z-10 h-3.5 w-3.5" />
                      <span className="relative z-10">Saved Details</span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => openLoginModal('orders')}
                      className={`relative min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors duration-300 ${
                        accountModalTab === 'orders'
                          ? 'text-white'
                          : 'text-gray-600 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10'
                      }`}
                    >
                      {accountModalTab === 'orders' && (
                        <motion.span
                          layoutId="account-tab-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 175,
                            damping: 24,
                            mass: 1.05,
                          }}
                          className="absolute inset-0 rounded-xl bg-emerald-luxury shadow-xs"
                        />
                      )}
                      <ClipboardList className="relative z-10 h-3.5 w-3.5" />
                      <span className="relative z-10">
                        My Orders (<AnimatedNumber value={userOrders.length} durationMs={1500} />)
                      </span>
                    </motion.button>
                  </div>
                </LayoutGroup>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-5">
                  {accountModalTab === 'account' ? (
                    <form onSubmit={handleSaveProfile} className="space-y-4">
                      <p className="text-xs text-gray-600 dark:text-[#FAF9F6]/70">
                        Save your mobile number and delivery address to auto-fill
                        future OZAAS checkouts.
                      </p>

                      {savedNotice && (
                        <div className="flex items-center gap-2 rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 px-3.5 py-2.5 text-xs font-semibold text-[#15803D] dark:text-[#4ADE80]">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>Delivery details saved to your OZAAS profile!</span>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="account-phone"
                          className="flex items-center gap-1.5 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                        >
                          <Phone className="h-3.5 w-3.5 text-[#0F3D3E] dark:text-[#5EEAD4]" />
                          <span>Mobile / WhatsApp Number</span>
                        </label>
                        <PhoneNumberInput
                          id="account-phone"
                          value={phoneInput}
                          onChange={setPhoneInput}
                          preferredCountryCode="PK"
                          className="mt-1.5"
                          buttonClassName="!bg-[#FAF9F6] dark:!bg-[#071A1B]"
                          inputClassName="!bg-[#FAF9F6] dark:!bg-[#071A1B]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="account-address"
                          className="flex items-center gap-1.5 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                        >
                          <MapPin className="h-3.5 w-3.5 text-[#E05A36] dark:text-[#F59E0B]" />
                          <span>Default Delivery Address</span>
                        </label>
                        <textarea
                          id="account-address"
                          rows={3}
                          maxLength={350}
                          value={addressInput}
                          onChange={(e) => setAddressInput(e.target.value)}
                          placeholder="House / Flat No., Street, Sector / Area, City, Country"
                          className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] p-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-luxury px-5 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                      >
                        <Save className="h-4 w-4" />
                        <span>
                          {savingProfile ? 'Saving...' : 'Save Delivery Details'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          closeLoginModal();
                          openWishlistDrawer();
                        }}
                        className="min-h-[44px] w-full inline-flex items-center justify-between rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-4 py-2.5 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6] hover:border-[#E05A36]/40 transition"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Heart
                            className={`h-4 w-4 ${
                              wishlistCount > 0
                                ? 'text-[#E05A36] dark:text-[#F59E0B] fill-current'
                                : 'text-[#0F3D3E] dark:text-[#5EEAD4]'
                            }`}
                          />
                          <span>View Saved Wishlist</span>
                        </span>
                        <span className="font-mono-num text-[#0F3D3E] dark:text-[#5EEAD4]">
                          <AnimatedNumber value={wishlistCount} durationMs={1300} /> saved
                        </span>
                      </button>
                    </form>
                  ) : ordersLoading && userOrders.length === 0 ? (
                    <div className="py-12 text-center space-y-2.5">
                      <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#0F3D3E] dark:text-[#5EEAD4]" />
                      <p className="text-xs font-medium text-gray-500 dark:text-[#FAF9F6]/70">
                        Loading your previous OZAAS orders...
                      </p>
                    </div>
                  ) : ordersError && userOrders.length === 0 ? (
                    <div className="rounded-2xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/40 p-5 text-center space-y-3">
                      <AlertCircle className="mx-auto h-7 w-7 text-[#DC2626] dark:text-[#FCA5A5]" />
                      <p className="text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5]">
                        {ordersError}
                      </p>
                      <button
                        type="button"
                        onClick={() => void refreshUserOrders().catch(() => {})}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-luxury px-4 py-2 text-xs font-semibold text-white"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Retry</span>
                      </button>
                    </div>
                  ) : userOrders.length === 0 ? (
                    <div className="py-10 text-center">
                      <ClipboardList className="mx-auto h-10 w-10 text-gray-300 dark:text-white/20" />
                      <p className="font-display mt-3 text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
                        No OZAAS orders yet
                      </p>
                      <p className="mt-1 text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                        Orders you place while signed in appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/65">
                          Showing <AnimatedNumber value={userOrders.length} durationMs={1500} /> previous{' '}
                          {userOrders.length === 1 ? 'order' : 'orders'}
                        </p>
                        <button
                          type="button"
                          onClick={() => void refreshUserOrders().catch(() => {})}
                          disabled={ordersLoading}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-2.5 py-1 text-[11px] font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:border-[#0F3D3E]/40 disabled:opacity-60"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${ordersLoading ? 'animate-spin' : ''}`}
                          />
                          <span>Refresh</span>
                        </button>
                      </div>

                      {userOrders.map((order) => {
                        const orderDate = new Date(order.createdAt);
                        const formattedDate = Number.isNaN(orderDate.getTime())
                          ? 'Recent order'
                          : orderDate.toLocaleDateString('en-PK', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            });
                        const formattedTime = Number.isNaN(orderDate.getTime())
                          ? ''
                          : orderDate.toLocaleTimeString('en-PK', {
                              hour: 'numeric',
                              minute: '2-digit',
                            });

                        return (
                          <div
                            key={order.id}
                            className="rounded-2xl border border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-4 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="font-mono-num text-xs font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                                  #{order.id}
                                </span>
                                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-500 dark:text-[#FAF9F6]/60">
                                  <Clock className="h-3 w-3 shrink-0" />
                                  <span>
                                    {formattedDate}
                                    {formattedTime ? ` · ${formattedTime}` : ''}
                                  </span>
                                </p>
                              </div>
                              <span
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold shrink-0 ${
                                  order.status === 'Delivered'
                                    ? 'bg-green-100 dark:bg-green-950/60 text-[#15803D] dark:text-[#4ADE80]'
                                    : order.status === 'Out for Delivery - Ozaas Rider'
                                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                    : 'bg-orange-100 dark:bg-orange-950/60 text-[#C2410C] dark:text-orange-300'
                                }`}
                              >
                                {order.status === 'Delivered' ? (
                                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                                ) : order.status === 'Out for Delivery - Ozaas Rider' ? (
                                  <Truck className="h-3 w-3 shrink-0" />
                                ) : (
                                  <Package className="h-3 w-3 shrink-0" />
                                )}
                                <span>{order.status}</span>
                              </span>
                            </div>

                            <div className="space-y-2 border-t border-gray-200/70 dark:border-white/10 pt-2.5">
                              {order.items.map((item) => (
                                <div
                                  key={`${order.id}-${item.productId}`}
                                  className="flex items-center gap-2.5 text-xs"
                                >
                                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728]">
                                    <ProductVisual
                                      image={item.image}
                                      title={item.title}
                                      fit="cover"
                                      className="h-full w-full"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium text-[#112425] dark:text-[#FAF9F6]">
                                      {item.title}
                                    </p>
                                    <p className="font-mono-num text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                                      <AnimatedNumber value={item.quantity} durationMs={1400} /> ×{' '}
                                      <AnimatedPrice amount={item.pricePkr} durationMs={1650} />
                                    </p>
                                  </div>
                                  <span className="font-mono-num text-xs font-semibold text-[#112425] dark:text-[#FAF9F6] shrink-0">
                                    <AnimatedPrice amount={item.pricePkr * item.quantity} durationMs={1700} />
                                  </span>
                                </div>
                              ))}
                            </div>

                            <div className="rounded-xl border border-gray-200/70 dark:border-white/10 bg-white/80 dark:bg-[#0D2728]/80 px-3 py-2 text-[11px] text-gray-600 dark:text-[#FAF9F6]/75 space-y-1">
                              <div className="flex items-start gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#E05A36] dark:text-[#F59E0B]" />
                                <span className="min-w-0 break-words">
                                  <strong className="text-[#112425] dark:text-[#FAF9F6]">
                                    {order.karachiArea}
                                  </strong>
                                  {order.streetAddress ? ` — ${order.streetAddress}` : ''}
                                </span>
                              </div>
                              {order.notes && (
                                <p className="pl-5 text-gray-500 dark:text-[#FAF9F6]/60 italic">
                                  Note: {order.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-200/80 dark:border-white/10 pt-2 text-xs">
                              <div className="font-mono-num text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                                Subtotal <AnimatedPrice amount={order.subtotalPkr} durationMs={1700} /> · Delivery{' '}
                                {order.deliveryFeePkr === 0 ? (
                                  'Free'
                                ) : (
                                  <AnimatedPrice amount={order.deliveryFeePkr} durationMs={1650} />
                                )}
                              </div>
                              <span className="font-mono-num font-bold text-[#112425] dark:text-[#FAF9F6]">
                                <AnimatedPrice amount={order.totalPkr} durationMs={1750} />
                              </span>
                            </div>

                            <a
                              href={buildWhatsAppUrl(
                                `Assalam-o-Alaikum OZAAS! Checking status for my order #${order.id} (${order.karachiArea}).`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline"
                            >
                              <WhatsAppIcon className="h-3.5 w-3.5" />
                              <span>Need help on WhatsApp?</span>
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
