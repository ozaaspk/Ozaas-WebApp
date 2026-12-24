import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Gift,
  MapPin,
  Minus,
  PackageSearch,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { CODOrder } from '../types/store';
import { AnimatedNumber, AnimatedPrice } from './AnimatedNumber';
import { OrderInvoiceModal } from './OrderInvoiceModal';
import { PhoneNumberInput } from './PhoneNumberInput';
import { ProductVisual } from './ProductVisual';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  trackInitiateCheckout,
  trackOrderCompleted,
  trackWhatsAppLead,
} from '../utils/analytics';
import { buildWhatsAppUrl, formatPkr, formatPkrNoBreak } from '../utils/formatters';
import { toFastMediaUrl } from '../utils/imagePreload';
import { sanitizeUserText } from '../utils/security';

const LAST_CHECKOUT_STORAGE_KEY = 'ozaas_last_checkout_v1';

interface SavedCheckoutDetails {
  customerName: string;
  mobileNumber: string;
  streetAddress: string;
}

function readSavedCheckoutDetails(): SavedCheckoutDetails | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_CHECKOUT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedCheckoutDetails>;
    if (
      typeof parsed.customerName === 'string' &&
      typeof parsed.mobileNumber === 'string' &&
      typeof parsed.streetAddress === 'string'
    ) {
      return {
        customerName: parsed.customerName,
        mobileNumber: parsed.mobileNumber,
        streetAddress: parsed.streetAddress,
      };
    }
  } catch {
    // Ignore storage read error
  }
  return null;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onTrackOrder?: (orderId: string) => void;
}

type DrawerStep = 'cart' | 'checkout' | 'confirmed';

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  onTrackOrder,
}) => {
  const {
    products,
    cart,
    cartSubtotal,
    bundleSummary,
    customerLocation,
    deliveryQuote,
    isCalculatingDelivery,
    openLocationModal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    placeCODOrder,
  } = useStore();

  const {
    user,
    profile,
    authActionLoading,
    signInWithGoogle,
    saveOrderToFirestore,
    saveUserCheckoutProfile,
    openLoginModal,
  } = useAuth();

  const [step, setStep] = useState<DrawerStep>('cart');
  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<CODOrder | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<CODOrder | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [showCheckoutItems, setShowCheckoutItems] = useState(false);
  const [savedGuestDetails, setSavedGuestDetails] =
    useState<SavedCheckoutDetails | null>(() => readSavedCheckoutDetails());

  useEffect(() => {
    if (cart.length === 0 && step === 'checkout') {
      setStep('cart');
    }
  }, [cart.length, step]);

  // Auto-fill checkout fields from Google profile and/or confirmed map address
  useEffect(() => {
    if (step !== 'checkout') return;
    if (!customerName.trim() && (profile?.displayName || user?.displayName)) {
      setCustomerName((profile?.displayName || user?.displayName || '').trim());
    }
    if (!mobileNumber.trim() && profile?.phone) {
      setMobileNumber(profile.phone);
    }
    if (!streetAddress.trim()) {
      if (customerLocation?.formattedAddress) {
        setStreetAddress(customerLocation.formattedAddress);
      } else if (profile?.defaultAddress) {
        setStreetAddress(profile.defaultAddress);
      }
    }
  }, [
    step,
    user?.displayName,
    profile,
    customerLocation,
    customerName,
    mobileNumber,
    streetAddress,
  ]);

  const hasLocation = Boolean(customerLocation?.confirmed);
  const canDeliver = hasLocation && deliveryQuote.deliverable;
  const deliveryFeePkr = canDeliver ? deliveryQuote.total_delivery_fee_pkr : 0;
  const grandTotalPkr = bundleSummary.discountedSubtotalPkr + deliveryFeePkr;

  const cartIds = new Set(cart.map((entry) => entry.product.id));
  const hasGiftsetInCart = cart.some(
    (entry) => entry.product.category === 'Giftsets'
  );
  const finishHint = cart
    .map(
      (entry) =>
        `${entry.selectedColor || ''} ${entry.product.title}`.toLowerCase()
    )
    .join(' ');
  const preferredFinish = ['copper', 'steel', 'chrome', 'black', 'gold'].find(
    (kw) => finishHint.includes(kw)
  );

  const recommendedAddon =
    cart.length > 0 && bundleSummary.discountPercent < 10
      ? (() => {
          const candidates = products.filter(
            (p) =>
              !cartIds.has(p.id) &&
              p.stockStatus !== 'Out of Stock' &&
              (!hasGiftsetInCart
                ? p.category === 'Giftsets'
                : p.category === 'Insulated Hotpots' ||
                  p.category === 'Vacuum Flasks')
          );
          if (preferredFinish) {
            const matched = candidates.find((p) =>
              p.title.toLowerCase().includes(preferredFinish)
            );
            if (matched) return matched;
          }
          return candidates[0] || products.find((p) => !cartIds.has(p.id) && p.stockStatus !== 'Out of Stock');
        })()
      : undefined;

  const handleClose = () => {
    onClose();
    window.setTimeout(() => {
      if (step === 'confirmed') {
        setStep('cart');
        setConfirmedOrder(null);
      }
    }, 300);
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasLocation || !customerLocation) {
      setFormError('Please select your delivery location first.');
      return;
    }
    const cleanName = sanitizeUserText(customerName, 100);
    const cleanMobile = sanitizeUserText(mobileNumber, 28);
    const cleanAddress = sanitizeUserText(streetAddress, 320);
    const cleanNotes = sanitizeUserText(notes, 240);

    if (!cleanName || !cleanMobile || !cleanAddress) {
      setFormError(
        'Please fill in your full name, mobile number, and street address.'
      );
      return;
    }
    setFormError('');
    const order = placeCODOrder({
      customerName: cleanName,
      mobileNumber: cleanMobile,
      karachiArea: customerLocation.areaLabel,
      deliveryFeePkr: deliveryQuote.total_delivery_fee_pkr,
      streetAddress: cleanAddress,
      notes: cleanNotes,
    });
    trackOrderCompleted(order);
    if (user) {
      void saveOrderToFirestore(order).catch((err) => {
        console.error('Could not sync order to Firestore:', err);
      });
      void saveUserCheckoutProfile({
        phone: cleanMobile,
        defaultArea: customerLocation.areaLabel,
        defaultAddress: cleanAddress,
      }).catch((err) => {
        console.error('Could not save profile address:', err);
      });
    }
    setConfirmedOrder(order);
    try {
      const saved: SavedCheckoutDetails = {
        customerName: cleanName,
        mobileNumber: cleanMobile,
        streetAddress: cleanAddress,
      };
      window.localStorage.setItem(
        LAST_CHECKOUT_STORAGE_KEY,
        JSON.stringify(saved)
      );
      setSavedGuestDetails(saved);
    } catch {
      // Ignore storage error
    }
    setStep('confirmed');
    setCustomerName('');
    setMobileNumber('');
    setStreetAddress('');
    setNotes('');
  };

  const buildOrderWhatsAppSummary = (order: CODOrder) => {
    const itemLines = order.items
      .map(
        (item) =>
          `- ${item.quantity}x ${item.title} (${formatPkr(item.pricePkr * item.quantity)})`
      )
      .join('\n');
    const noteLine = order.notes ? `\nNotes: ${order.notes}` : '';
    return `Assalam-o-Alaikum OZAAS! My Order is confirmed:\nOrder ID: #${order.id}\nName: ${order.customerName}\nPhone: ${order.mobileNumber}\nDestination: ${order.karachiArea}\nAddress: ${order.streetAddress}${noteLine}\n\nItems:\n${itemLines}\n\nSubtotal: ${formatPkr(order.subtotalPkr)}\nDelivery Charges: ${formatPkr(order.deliveryFeePkr)}\nTotal Payable: ${formatPkr(order.totalPkr)}`;
  };

  const buildCartWhatsAppSummary = () => {
    const itemLines = cart
      .map((entry) => {
        const unitPrice = entry.unitPricePkr ?? entry.product.pricePkr;
        const variant = [
          entry.selectedModelCode && entry.selectedColor
            ? `${entry.selectedModelCode} ${entry.selectedColor}`
            : entry.selectedColor,
          entry.selectedSize,
        ]
          .filter(Boolean)
          .join(' · ');
        return `- ${entry.quantity}x ${entry.product.title}${
          variant ? ` (${variant})` : ''
        } (${formatPkr(unitPrice * entry.quantity)})`;
      })
      .join('\n');

    const locationText = hasLocation && customerLocation
      ? customerLocation.areaLabel
      : 'Location not selected yet (Pakistan COD inquiry)';
    const customerLines = [
      customerName.trim() ? `Name: ${customerName.trim()}` : '',
      mobileNumber.trim() ? `Phone: ${mobileNumber.trim()}` : '',
      streetAddress.trim() ? `Address: ${streetAddress.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    const bundleLine =
      bundleSummary.isUnlocked && bundleSummary.discountAmountPkr > 0
        ? `\nBundle Discount (-${bundleSummary.discountPercent}%): -${formatPkr(bundleSummary.discountAmountPkr)}`
        : '';
    const deliveryLine = canDeliver
      ? `\nDelivery Charges: ${formatPkr(deliveryFeePkr)}`
      : '';
    const totalPayable = canDeliver
      ? grandTotalPkr
      : bundleSummary.discountedSubtotalPkr;

    return `Assalam-o-Alaikum OZAAS! I would like to order via WhatsApp & need quick Pakistan assistance:\n${
      customerLines ? `${customerLines}\n` : ''
    }Destination: ${locationText}\n\nItems:\n${itemLines}\n\nSubtotal: ${formatPkr(
      cartSubtotal
    )}${bundleLine}${deliveryLine}\nTotal Payable: ${formatPkr(totalPayable)}`;
  };

  const renderLocationSummaryCard = () => (
    <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0F3D3E]/10 dark:bg-white/10 text-[#E05A36] dark:text-[#F59E0B] mt-0.5">
            <MapPin className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60">
              Delivery Location
            </p>
            <p className="mt-0.5 text-xs sm:text-sm font-bold leading-snug text-[#112425] dark:text-[#FAF9F6] break-words">
              {hasLocation
                ? customerLocation?.areaLabel
                : 'No location selected yet'}
            </p>
            {hasLocation && customerLocation?.formattedAddress && (
              <p className="mt-0.5 text-[11px] leading-snug text-gray-500 dark:text-[#FAF9F6]/65 break-words">
                {customerLocation.formattedAddress}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={openLocationModal}
          className="shrink-0 rounded-lg border border-[#0F3D3E]/25 dark:border-[#5EEAD4]/30 bg-[#FAF9F6] dark:bg-[#071A1B] px-2.5 py-1.5 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:border-[#0F3D3E] transition"
        >
          {hasLocation ? 'Change' : 'Select'}
        </button>
      </div>

      {hasLocation && !deliveryQuote.deliverable && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 dark:border-red-500/35 bg-red-50 dark:bg-red-950/50 p-2.5 text-xs font-semibold text-[#DC2626] dark:text-[#FCA5A5]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            {deliveryQuote.message ||
              'Standard delivery is only available within Karachi.'}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 310 }}
            aria-label="Shopping Cart and Checkout"
            className="relative z-10 flex h-[100dvh] max-h-full w-full max-w-md flex-col bg-[#FAF9F6] dark:bg-[#071A1B] shadow-2xl"
          >
            {/* Header */}
            <div className="shrink-0 border-b border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] px-5 py-3.5 sm:py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {step === 'checkout' && (
                    <button
                      type="button"
                      onClick={() => setStep('cart')}
                      aria-label="Back to cart"
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#0F3D3E] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                  )}
                  <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                    {step === 'cart'
                      ? 'Your Shopping Bag'
                      : step === 'checkout'
                      ? 'Delivery Checkout'
                      : 'Order Confirmed'}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close cart drawer"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {cart.length > 0 && step !== 'confirmed' && (
                <div className="mt-2.5 flex items-center gap-2 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition ${
                      step === 'cart'
                        ? 'bg-[#0F3D3E] text-white dark:bg-[#5EEAD4] dark:text-[#071A1B]'
                        : 'bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-[#FAF9F6]/75'
                    }`}
                  >
                    <span className="font-mono-num">1</span>
                    <span>Review Bag</span>
                  </button>
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-gray-200 dark:bg-white/15"
                  />
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition ${
                      step === 'checkout'
                        ? 'bg-[#0F3D3E] text-white dark:bg-[#5EEAD4] dark:text-[#071A1B]'
                        : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-[#FAF9F6]/60'
                    }`}
                  >
                    <span className="font-mono-num">2</span>
                    <span>Delivery &amp; Confirm</span>
                  </span>
                </div>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {step === 'confirmed' && confirmedOrder ? (
                <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 sm:p-6 text-center shadow-sm">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#16A34A]/12 text-[#15803D] dark:text-[#4ADE80]">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="font-display mt-3.5 text-xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                    Thank You, {confirmedOrder.customerName}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-[#FAF9F6]/75">
                    Your order is queued for dispatch from our North Karachi hub.
                  </p>

                  {/* Copyable Order Reference & Tracking PIN */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0F3D3E]/20 dark:border-[#5EEAD4]/25 bg-[#0F3D3E]/5 dark:bg-[#5EEAD4]/10 px-3.5 py-2.5 text-left">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60">
                        Order ID · PIN: {confirmedOrder.mobileNumber.replace(/\D/g, '').slice(-4) || '****'}
                      </p>
                      <p className="font-mono-num text-base font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                        #{confirmedOrder.id}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(confirmedOrder.id);
                        setCopiedOrderId(true);
                        window.setTimeout(() => setCopiedOrderId(false), 2000);
                      }}
                      className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-[#0F3D3E]/20 dark:border-[#5EEAD4]/30 bg-white dark:bg-[#071A1B] px-2.5 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:opacity-90"
                    >
                      {copiedOrderId ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy ID</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-4 space-y-2 rounded-xl bg-[#FAF9F6] dark:bg-[#071A1B] p-4 text-left text-xs text-gray-700 dark:text-[#FAF9F6]/80 border border-gray-200/80 dark:border-white/10">
                    <div className="flex justify-between gap-4">
                      <span className="text-gray-500 dark:text-[#FAF9F6]/55 shrink-0">
                        Delivery Area
                      </span>
                      <span className="font-semibold text-right">
                        {confirmedOrder.karachiArea}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-gray-500 dark:text-[#FAF9F6]/55 shrink-0">
                        Address
                      </span>
                      <span className="font-medium text-right">
                        {confirmedOrder.streetAddress}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-[#FAF9F6]/55">
                        Delivery Charges
                      </span>
                      <span className="font-mono-num font-semibold">
                        <AnimatedPrice amount={confirmedOrder.deliveryFeePkr} durationMs={1650} />
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 dark:border-white/10 pt-2">
                      <span className="font-semibold text-[#112425] dark:text-[#FAF9F6]">
                        Cash on Delivery Total
                      </span>
                      <span className="font-mono-num text-sm font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                        <AnimatedPrice amount={confirmedOrder.totalPkr} durationMs={1750} />
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(confirmedOrder)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-luxury px-3 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
                      >
                        <FileText className="h-4 w-4" />
                        <span>Download Invoice</span>
                      </button>
                      {onTrackOrder && (
                        <button
                          type="button"
                          onClick={() => {
                            const id = confirmedOrder.id;
                            setStep('cart');
                            setConfirmedOrder(null);
                            onClose();
                            onTrackOrder(id);
                          }}
                          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0F3D3E]/25 dark:border-[#5EEAD4]/35 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 py-2.5 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:opacity-90"
                        >
                          <PackageSearch className="h-4 w-4" />
                          <span>Track Order</span>
                        </button>
                      )}
                    </div>

                    <a
                      href={buildWhatsAppUrl(
                        buildOrderWhatsAppSummary(confirmedOrder)
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackWhatsAppLead({
                          valuePkr: confirmedOrder.totalPkr,
                          label: `Order #${confirmedOrder.id}`,
                        })
                      }
                      className="min-h-[46px] w-full flex items-center justify-center gap-2 rounded-xl bg-whatsapp-cta px-4 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-105"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      <span>Send Summary on WhatsApp</span>
                    </a>
                    {user && (
                      <button
                        type="button"
                        onClick={() => {
                          setStep('cart');
                          onClose();
                          openLoginModal('orders');
                        }}
                        className="min-h-[42px] w-full rounded-xl bg-[#0F3D3E]/10 dark:bg-[#5EEAD4]/15 px-4 py-2 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:opacity-90"
                      >
                        View Saved Order in My OZAAS Account
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setStep('cart');
                        onClose();
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] px-4 py-2.5 text-sm font-semibold text-[#0F3D3E] dark:text-[#FAF9F6] hover:bg-gray-50 dark:hover:bg-white/10"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              ) : cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0F3D3E]/8 dark:bg-white/10 text-[#0F3D3E] dark:text-[#5EEAD4]">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <h3 className="font-display mt-4 text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                    Your shopping bag is empty
                  </h3>
                  <p className="mt-1.5 max-w-xs text-sm text-gray-500 dark:text-[#FAF9F6]/65">
                    Add Thermex vacuum flasks, water coolers, insulated hotpots, or giftsets
                    for fast delivery across Pakistan &amp; worldwide.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 min-h-[44px] rounded-xl bg-emerald-luxury px-6 py-2.5 text-sm font-semibold text-white"
                  >
                    Browse Collection
                  </button>
                </div>
              ) : step === 'cart' ? (
                <div className="space-y-4">
                  {/* Selected Delivery Location Summary */}
                  {renderLocationSummaryCard()}

                  {/* Dynamic Bridal Giftset & Matching Kitchenware Bundle Banner */}
                  <div
                    className={`rounded-2xl border p-3.5 sm:p-4 transition-colors ${
                      bundleSummary.isUnlocked
                        ? 'border-[#16A34A]/35 bg-[#16A34A]/8 dark:border-[#4ADE80]/30 dark:bg-[#0D2728]'
                        : 'border-[#E05A36]/30 bg-[#E05A36]/6 dark:border-[#F59E0B]/30 dark:bg-[#0D2728]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            bundleSummary.isUnlocked
                              ? 'bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80]'
                              : 'bg-[#E05A36]/15 text-[#E05A36] dark:text-[#F59E0B]'
                          }`}
                        >
                          {hasGiftsetInCart ? (
                            <Gift className="h-4 w-4" />
                          ) : bundleSummary.isUnlocked ? (
                            <Sparkles className="h-4 w-4" />
                          ) : (
                            <Tag className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-[13px] font-bold text-[#112425] dark:text-[#FAF9F6]">
                            {bundleSummary.bannerTitle}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-gray-600 dark:text-[#FAF9F6]/75">
                            {bundleSummary.bannerSubtitle}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`font-mono-num shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                          bundleSummary.isUnlocked
                            ? 'bg-[#15803D] text-white'
                            : 'bg-[#E05A36]/15 dark:bg-[#F59E0B]/20 text-[#E05A36] dark:text-[#F59E0B]'
                        }`}
                      >
                        {bundleSummary.isUnlocked
                          ? `-${bundleSummary.discountPercent}% OFF`
                          : 'Up to 10% OFF'}
                      </span>
                    </div>

                    {/* Bundle Progress Bar */}
                    <div className="mt-3">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200/85 dark:bg-white/10">
                        <motion.div
                          initial={false}
                          animate={{ width: `${bundleSummary.progressPercent}%` }}
                          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                          className={`h-full rounded-full ${
                            bundleSummary.isUnlocked
                              ? 'bg-gradient-to-r from-[#15803D] to-[#22C55E]'
                              : 'bg-gradient-to-r from-[#E05A36] to-[#F59E0B]'
                          }`}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-gray-500 dark:text-[#FAF9F6]/55">
                        <span
                          className={
                            bundleSummary.discountPercent >= 5
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : ''
                          }
                        >
                          5% Pair
                        </span>
                        <span
                          className={
                            bundleSummary.discountPercent >= 8
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : ''
                          }
                        >
                          8% Multi-Category
                        </span>
                        <span
                          className={
                            bundleSummary.discountPercent >= 10
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : ''
                          }
                        >
                          10% Bridal Combo
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-black/5 dark:border-white/10 pt-2 text-[11px]">
                      {bundleSummary.isUnlocked ? (
                        <>
                          <span className="font-medium text-gray-600 dark:text-[#FAF9F6]/75">
                            Instant Bundle Discount Applied
                          </span>
                          <span className="font-mono-num font-bold text-[#15803D] dark:text-[#4ADE80]">
                            -<AnimatedPrice amount={bundleSummary.discountAmountPkr} durationMs={1600} />
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="font-medium text-gray-600 dark:text-[#FAF9F6]/75">
                            Potential Bundle Savings
                          </span>
                          <span className="font-mono-num font-bold text-[#E05A36] dark:text-[#F59E0B] whitespace-nowrap">
                            Save up to {formatPkrNoBreak(bundleSummary.potentialSavingsPkr)}
                          </span>
                        </>
                      )}
                    </div>

                    {recommendedAddon && (
                      <div className="mt-2.5 flex items-center justify-between gap-2.5 rounded-xl border border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#071A1B] p-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={toFastMediaUrl(recommendedAddon.image)}
                            alt={recommendedAddon.title}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 shrink-0 rounded-lg bg-[#FAF9F6] dark:bg-[#F5F2EB] object-contain p-0.5"
                          />
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
                              {hasGiftsetInCart
                                ? 'Complete Bridal Combo (10% OFF)'
                                : 'Unlock 10% Bridal Bundle'}
                            </p>
                            <p className="text-[11px] font-semibold leading-snug text-[#112425] dark:text-[#FAF9F6] break-words">
                              {recommendedAddon.title}
                            </p>
                            <div className="flex items-baseline gap-x-3.5 gap-y-0.5 flex-wrap">
                              <span className="font-mono-num text-[11px] font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                                <AnimatedPrice amount={recommendedAddon.pricePkr} durationMs={1500} />
                              </span>
                              {recommendedAddon.comparePricePkr &&
                                recommendedAddon.comparePricePkr >
                                  recommendedAddon.pricePkr && (
                                  <span className="font-mono-num text-[10px] text-gray-500/80 line-through whitespace-nowrap">
                                    {formatPkrNoBreak(recommendedAddon.comparePricePkr)}
                                  </span>
                                )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => addToCart(recommendedAddon, 1)}
                          className="min-h-[34px] shrink-0 rounded-lg bg-emerald-luxury px-2.5 py-1.5 text-[11px] font-semibold text-white hover:opacity-95 whitespace-nowrap"
                        >
                          + Bundle
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Cart Items */}
                  <ul className="space-y-3">
                    {cart.map((entry) => {
                      const {
                        product,
                        quantity,
                        variantKey,
                        selectedColor,
                        selectedModelCode,
                        selectedSize,
                        unitPricePkr,
                        selectedImage,
                      } = entry;
                      const itemKey = variantKey || product.id;
                      const unitPrice = unitPricePkr ?? product.pricePkr;
                      const matchedSize = selectedSize
                        ? product.sizes?.find((sz) => sz.label === selectedSize)
                        : product.sizes?.[0];
                      const unitComparePrice =
                        matchedSize?.comparePricePkr ?? product.comparePricePkr;
                      const displayImage = selectedImage || product.image;
                      const variantLabel = [
                        selectedModelCode && selectedColor
                          ? `${selectedModelCode} · ${selectedColor}`
                          : selectedColor,
                        selectedSize,
                      ]
                        .filter(Boolean)
                        .join(' · ');

                      return (
                        <li
                          key={itemKey}
                          className="flex gap-3 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-3"
                        >
                          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white dark:bg-[#F5F2EB]">
                            <ProductVisual
                              image={displayImage}
                              title={product.title}
                              fit="contain"
                            />
                          </div>
                          <div className="flex flex-1 flex-col justify-between min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="text-xs font-semibold leading-snug text-[#112425] dark:text-[#FAF9F6] break-words">
                                  {product.title}
                                </h4>
                                {variantLabel && (
                                  <p className="mt-0.5 text-[11px] font-medium leading-snug text-[#0F3D3E] dark:text-[#5EEAD4] break-words">
                                    {variantLabel}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => removeFromCart(itemKey)}
                                aria-label={`Remove ${product.title}`}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-[#DC2626]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-2">
                              <div className="flex items-baseline gap-x-3.5 gap-y-0.5 flex-wrap">
                                <span className="font-mono-num text-sm font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                                  <AnimatedPrice amount={unitPrice * quantity} durationMs={1700} />
                                </span>
                                {unitComparePrice && unitComparePrice > unitPrice && (
                                  <span className="font-mono-num text-[11px] text-gray-500/85 dark:text-[#FAF9F6]/50 line-through decoration-[#DC2626]/70 whitespace-nowrap">
                                    {formatPkrNoBreak(unitComparePrice * quantity)}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center rounded-lg border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCartQuantity(itemKey, quantity - 1)
                                  }
                                  aria-label="Decrease item quantity"
                                  className="flex h-9 w-9 items-center justify-center text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="font-mono-num min-w-[1.75rem] text-center text-xs font-bold text-[#112425] dark:text-[#FAF9F6]">
                                  <AnimatedNumber value={quantity} durationMs={1400} />
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCartQuantity(itemKey, quantity + 1)
                                  }
                                  aria-label="Increase item quantity"
                                  className="flex h-9 w-9 items-center justify-center text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#0D2728] p-3.5 text-xs text-gray-600 dark:text-[#FAF9F6]/75 space-y-1.5">
                    <p className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4]">
                      Nationwide COD &amp; Worldwide Express
                    </p>
                    <p>
                      Cash on Delivery available across Pakistan &amp; tracked
                      worldwide parcel shipping dispatched from our North Karachi
                      hub.
                    </p>
                  </div>
                </div>
              ) : (
                <form
                  id="karachi-cod-form"
                  onSubmit={handleSubmitOrder}
                  className="space-y-4"
                >
                  {renderLocationSummaryCard()}

                  {/* Compact Order Items Review Accordion */}
                  <div className="rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowCheckoutItems((prev) => !prev)}
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-50/70 dark:hover:bg-white/5"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ShoppingBag className="h-3.5 w-3.5 text-[#0F3D3E] dark:text-[#5EEAD4]" />
                        <span>
                          Order Review ({cart.reduce((s, i) => s + i.quantity, 0)}{' '}
                          {cart.reduce((s, i) => s + i.quantity, 0) === 1
                            ? 'item'
                            : 'items'}
                          )
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#0F3D3E] dark:text-[#5EEAD4] font-mono-num">
                        <span>{formatPkrNoBreak(grandTotalPkr)}</span>
                        {showCheckoutItems ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>

                    {showCheckoutItems && (
                      <ul className="border-t border-gray-100 dark:border-white/10 divide-y divide-gray-100 dark:divide-white/10 px-3.5 py-2 text-[11px]">
                        {cart.map((entry) => {
                          const unit =
                            entry.unitPricePkr ?? entry.product.pricePkr;
                          return (
                            <li
                              key={entry.variantKey || entry.product.id}
                              className="flex items-center justify-between gap-2 py-1.5"
                            >
                              <span className="truncate text-gray-700 dark:text-[#FAF9F6]/80">
                                <strong className="font-mono-num">
                                  {entry.quantity}×
                                </strong>{' '}
                                {entry.product.title}
                                {entry.selectedSize
                                  ? ` (${entry.selectedSize})`
                                  : ''}
                              </span>
                              <span className="font-mono-num shrink-0 font-semibold text-[#112425] dark:text-[#FAF9F6]">
                                {formatPkrNoBreak(unit * entry.quantity)}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {savedGuestDetails &&
                    (customerName !== savedGuestDetails.customerName ||
                      mobileNumber !== savedGuestDetails.mobileNumber ||
                      streetAddress !== savedGuestDetails.streetAddress) && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/8 px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#112425] dark:text-[#FAF9F6] truncate">
                            Saved: {savedGuestDetails.customerName}
                          </p>
                          <p className="text-[11px] text-gray-600 dark:text-[#FAF9F6]/65 truncate">
                            {savedGuestDetails.streetAddress}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomerName(savedGuestDetails.customerName);
                            setMobileNumber(savedGuestDetails.mobileNumber);
                            setStreetAddress(savedGuestDetails.streetAddress);
                          }}
                          className="shrink-0 rounded-lg bg-[#0F3D3E] dark:bg-[#5EEAD4] px-2.5 py-1.5 text-[11px] font-semibold text-white dark:text-[#071A1B] hover:opacity-90"
                        >
                          1-Tap Fill
                        </button>
                      </div>
                    )}

                  {!user && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#0F3D3E]/20 dark:border-[#5EEAD4]/25 bg-white dark:bg-[#0D2728] p-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#112425] dark:text-[#FAF9F6]">
                          Track orders with Google
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                          1-tap sign in to save your OZAAS order history
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={authActionLoading}
                        onClick={() => void signInWithGoogle()}
                        className="shrink-0 rounded-lg bg-emerald-luxury px-3 py-2 text-[11px] font-semibold text-white hover:opacity-95 disabled:opacity-60"
                      >
                        {authActionLoading ? 'Signing in...' : 'Google Sign In'}
                      </button>
                    </div>
                  )}

                  <div className="rounded-xl border border-[#0F3D3E]/15 dark:border-white/10 bg-white dark:bg-[#0D2728] p-3.5 text-xs text-[#0F3D3E] dark:text-[#FAF9F6] space-y-1.5">
                    <p className="font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
                      <span>
                        {deliveryQuote.delivery_zone === 'international'
                          ? 'Worldwide Express Shipping'
                          : 'Cash on Delivery · 7-Day Seal Inspection'}
                      </span>
                    </p>
                    <p className="text-gray-600 dark:text-[#FAF9F6]/70">
                      {deliveryQuote.delivery_zone === 'international'
                        ? 'Tracked international air parcel dispatched from Pakistan with WhatsApp order confirmation.'
                        : 'Pay cash at your doorstep. Original Thermex™ authenticity & seal check protected.'}
                    </p>
                  </div>

                  {formError && (
                    <p className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
                      {formError}
                    </p>
                  )}

                  <div>
                    <label
                      htmlFor="cod-name"
                      className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                    >
                      Customer Name *
                    </label>
                    <input
                      id="cod-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Maqsood Khan"
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cod-phone"
                      className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                    >
                      Mobile / WhatsApp Number *
                    </label>
                    <PhoneNumberInput
                      id="cod-phone"
                      value={mobileNumber}
                      onChange={setMobileNumber}
                      preferredCountryCode="PK"
                      required
                      minLength={7}
                      className="mt-1.5"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cod-address"
                      className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                    >
                      House / Flat No. &amp; Street Address *
                    </label>
                    <textarea
                      id="cod-address"
                      required
                      rows={3}
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      placeholder="House / Flat No., Street, Sector / Block, Nearest Landmark"
                      className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] p-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cod-notes"
                      className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                    >
                      Delivery Instructions (Optional)
                    </label>
                    <input
                      id="cod-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Preferred call time or gate instructions"
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                </form>
              )}
            </div>

            {/* Footer Actions */}
            {cart.length > 0 && step !== 'confirmed' && (
              <div className="border-t border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-gray-600 dark:text-[#FAF9F6]/70">
                    <span>Subtotal</span>
                    <span className="font-mono-num font-medium">
                      <AnimatedPrice amount={cartSubtotal} durationMs={1750} />
                    </span>
                  </div>
                  {bundleSummary.isUnlocked && bundleSummary.discountAmountPkr > 0 && (
                    <div className="flex justify-between text-[#15803D] dark:text-[#4ADE80]">
                      <span className="font-medium">
                        Bundle Discount (-{bundleSummary.discountPercent}%)
                      </span>
                      <span className="font-mono-num font-bold">
                        -<AnimatedPrice amount={bundleSummary.discountAmountPkr} durationMs={1750} />
                      </span>
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-3 text-gray-600 dark:text-[#FAF9F6]/70">
                    <div className="min-w-0">
                      <span>Delivery Charges</span>
                      {hasLocation && deliveryQuote.delivery_tier_label && (
                        <p className="text-[10px] leading-snug text-gray-400 dark:text-[#FAF9F6]/50 break-words">
                          {deliveryQuote.delivery_tier_label}
                          {deliveryQuote.estimated_days
                            ? ` · ${deliveryQuote.estimated_days}`
                            : ''}
                          {deliveryQuote.parcel_weight_kg ? (
                            <>
                              {' '}
                              ·{' '}
                              <AnimatedNumber
                                value={deliveryQuote.parcel_weight_kg}
                                decimals={1}
                                durationMs={1500}
                              />{' '}
                              kg
                            </>
                          ) : null}
                        </p>
                      )}
                    </div>
                    <span className="font-mono-num font-medium shrink-0">
                      {!hasLocation ? (
                        'Select location'
                      ) : isCalculatingDelivery ? (
                        'Updating...'
                      ) : deliveryQuote.deliverable ? (
                        <AnimatedPrice
                          amount={deliveryQuote.total_delivery_fee_pkr}
                          durationMs={1650}
                        />
                      ) : (
                        'Unavailable'
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-gray-100 dark:border-white/10 pt-2 text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
                    <span>Total Payable</span>
                    <span className="font-mono-num text-[#0F3D3E] dark:text-[#5EEAD4]">
                      <AnimatedPrice
                        amount={
                          canDeliver
                            ? grandTotalPkr
                            : bundleSummary.discountedSubtotalPkr
                        }
                        durationMs={1750}
                      />
                    </span>
                  </div>
                </div>

                {!hasLocation ? (
                  <button
                    type="button"
                    onClick={openLocationModal}
                    className="min-h-[48px] w-full flex items-center justify-center rounded-xl bg-emerald-luxury px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 whitespace-nowrap"
                  >
                    Select Delivery Location to Continue
                  </button>
                ) : step === 'cart' ? (
                  <button
                    type="button"
                    onClick={() => {
                      trackInitiateCheckout(
                        cart,
                        bundleSummary.discountedSubtotalPkr
                      );
                      setStep('checkout');
                    }}
                    className="min-h-[48px] w-full flex items-center justify-center rounded-xl bg-terracotta-cta px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-105 whitespace-nowrap"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="karachi-cod-form"
                    className="min-h-[48px] w-full flex items-center justify-center rounded-xl bg-emerald-luxury px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:opacity-95 whitespace-nowrap"
                  >
                    {deliveryQuote.delivery_zone === 'international' ? (
                      <span>
                        Confirm Worldwide Order ·{' '}
                        <AnimatedPrice amount={grandTotalPkr} durationMs={1750} />
                      </span>
                    ) : (
                      <span>
                        Confirm COD Order ·{' '}
                        <AnimatedPrice amount={grandTotalPkr} durationMs={1750} />
                      </span>
                    )}
                  </button>
                )}

                <a
                  href={buildWhatsAppUrl(buildCartWhatsAppSummary())}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackWhatsAppLead({
                      valuePkr: canDeliver
                        ? grandTotalPkr
                        : bundleSummary.discountedSubtotalPkr,
                      label:
                        step === 'checkout'
                          ? 'Checkout Summary WhatsApp'
                          : 'Cart Summary WhatsApp',
                    })
                  }
                  className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-xl bg-whatsapp-cta px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm ring-1 ring-[#16A34A]/25 transition hover:brightness-105 whitespace-nowrap"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>Order via WhatsApp</span>
                </a>
              </div>
            )}
          </motion.aside>

          <OrderInvoiceModal
            order={invoiceOrder}
            onClose={() => setInvoiceOrder(null)}
          />
        </div>
      )}
    </AnimatePresence>
  );
};
