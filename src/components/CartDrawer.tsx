import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { CODOrder } from '../types/store';
import { ProductVisual } from './ProductVisual';
import { trackOrderCompleted } from '../utils/analytics';
import { buildWhatsAppUrl, formatPkr } from '../utils/formatters';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type DrawerStep = 'cart' | 'checkout' | 'confirmed';

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const {
    cart,
    cartSubtotal,
    customerLocation,
    deliveryQuote,
    isCalculatingDelivery,
    openLocationModal,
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
      if (
        customerLocation?.formattedAddress &&
        customerLocation.source !== 'dropdown'
      ) {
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
  const grandTotalPkr = cartSubtotal + deliveryFeePkr;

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
    if (!customerName.trim() || !mobileNumber.trim() || !streetAddress.trim()) {
      setFormError(
        'Please fill in your full name, mobile number, and street address.'
      );
      return;
    }
    setFormError('');
    const order = placeCODOrder({
      customerName,
      mobileNumber,
      karachiArea: customerLocation.areaLabel,
      deliveryFeePkr: deliveryQuote.total_delivery_fee_pkr,
      streetAddress,
      notes,
    });
    trackOrderCompleted(order);
    if (user) {
      void saveOrderToFirestore(order).catch((err) => {
        console.error('Could not sync order to Firestore:', err);
      });
      void saveUserCheckoutProfile({
        phone: mobileNumber.trim(),
        defaultArea: customerLocation.areaLabel,
        defaultAddress: streetAddress.trim(),
      }).catch((err) => {
        console.error('Could not save profile address:', err);
      });
    }
    setConfirmedOrder(order);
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
    return `Assalam-o-Alaikum OZAAS! My Order is confirmed:\nOrder ID: #${order.id}\nName: ${order.customerName}\nPhone: ${order.mobileNumber}\nDestination: ${order.karachiArea}\nAddress: ${order.streetAddress}\n\nItems:\n${itemLines}\n\nSubtotal: ${formatPkr(order.subtotalPkr)}\nDelivery Charges: ${formatPkr(order.deliveryFeePkr)}\nTotal Payable: ${formatPkr(order.totalPkr)}`;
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
            <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#112425] dark:text-[#FAF9F6] truncate">
              {hasLocation
                ? customerLocation?.areaLabel
                : 'No location selected yet'}
            </p>
            {hasLocation && customerLocation?.formattedAddress && (
              <p className="mt-0.5 text-[11px] text-gray-500 dark:text-[#FAF9F6]/65 line-clamp-1">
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
            <div className="flex shrink-0 items-center justify-between border-b border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] px-5 py-3.5 sm:py-4">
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

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {step === 'confirmed' && confirmedOrder ? (
                <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-6 text-center shadow-sm">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#16A34A]/12 text-[#15803D] dark:text-[#4ADE80]">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="font-display mt-4 text-xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                    Thank You, {confirmedOrder.customerName}
                  </h3>
                  <p className="mt-1 text-sm text-gray-600 dark:text-[#FAF9F6]/75">
                    Your order{' '}
                    <span className="font-mono-num font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                      #{confirmedOrder.id}
                    </span>{' '}
                    has been received for dispatch from our North Karachi hub.
                  </p>

                  <div className="mt-5 space-y-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#071A1B] p-4 text-left text-xs text-gray-700 dark:text-[#FAF9F6]/80 border border-gray-200/80 dark:border-white/10">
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
                        {formatPkr(confirmedOrder.deliveryFeePkr)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 dark:border-white/10 pt-2">
                      <span className="font-semibold text-[#112425] dark:text-[#FAF9F6]">
                        Cash on Delivery Total
                      </span>
                      <span className="font-mono-num text-sm font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                        {formatPkr(confirmedOrder.totalPkr)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 space-y-2.5">
                    <a
                      href={buildWhatsAppUrl(
                        buildOrderWhatsAppSummary(confirmedOrder)
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[46px] w-full flex items-center justify-center gap-2 rounded-xl bg-whatsapp-cta px-4 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-105"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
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
                    Add vacuum flasks, handcrafted wooden spoons, or stainless cutlery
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

                  {/* Cart Items */}
                  <ul className="space-y-3">
                    {cart.map(({ product, quantity }) => (
                      <li
                        key={product.id}
                        className="flex gap-3 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-3"
                      >
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white dark:bg-[#F5F2EB]">
                          <ProductVisual
                            image={product.image}
                            title={product.title}
                            fit="contain"
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="line-clamp-2 text-xs font-semibold leading-snug text-[#112425] dark:text-[#FAF9F6]">
                              {product.title}
                            </h4>
                            <button
                              type="button"
                              onClick={() => removeFromCart(product.id)}
                              aria-label={`Remove ${product.title}`}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-[#DC2626]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="font-mono-num text-sm font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                              {formatPkr(product.pricePkr * quantity)}
                            </span>
                            <div className="flex items-center rounded-lg border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B]">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQuantity(product.id, quantity - 1)
                                }
                                aria-label="Decrease item quantity"
                                className="flex h-9 w-9 items-center justify-center text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="font-mono-num min-w-[1.75rem] text-center text-xs font-bold text-[#112425] dark:text-[#FAF9F6]">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartQuantity(product.id, quantity + 1)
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
                    ))}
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

                  <div className="rounded-xl border border-[#0F3D3E]/15 dark:border-white/10 bg-white dark:bg-[#0D2728] p-3.5 text-xs text-[#0F3D3E] dark:text-[#FAF9F6]">
                    <p className="font-semibold">
                      {deliveryQuote.delivery_zone === 'international'
                        ? 'Worldwide Express Shipping'
                        : 'Cash on Delivery (All Pakistan)'}
                    </p>
                    <p className="mt-0.5 text-gray-600 dark:text-[#FAF9F6]/70">
                      {deliveryQuote.delivery_zone === 'international'
                        ? 'Tracked international air parcel dispatched from Pakistan with WhatsApp order confirmation.'
                        : 'Pay conveniently in cash when your OZAAS parcel arrives anywhere in Pakistan.'}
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
                    <input
                      id="cod-phone"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9+\s\-]*"
                      autoComplete="tel"
                      required
                      value={mobileNumber}
                      onChange={(e) =>
                        setMobileNumber(e.target.value.replace(/[^\d+\s-]/g, ''))
                      }
                      placeholder="0300-9208081"
                      className="font-mono-num mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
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
                      {formatPkr(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-[#FAF9F6]/70">
                    <span>Delivery Charges</span>
                    <span className="font-mono-num font-medium">
                      {!hasLocation
                        ? 'Select location'
                        : isCalculatingDelivery
                        ? 'Calculating...'
                        : deliveryQuote.deliverable
                        ? formatPkr(deliveryQuote.total_delivery_fee_pkr)
                        : 'Unavailable'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-gray-100 dark:border-white/10 pt-2 text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
                    <span>Total Payable</span>
                    <span className="font-mono-num text-[#0F3D3E] dark:text-[#5EEAD4]">
                      {canDeliver ? formatPkr(grandTotalPkr) : formatPkr(cartSubtotal)}
                    </span>
                  </div>
                </div>

                {!hasLocation ? (
                  <button
                    type="button"
                    onClick={openLocationModal}
                    className="min-h-[48px] w-full rounded-xl bg-emerald-luxury px-5 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95"
                  >
                    Select Delivery Location to Continue
                  </button>
                ) : step === 'cart' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="min-h-[48px] w-full rounded-xl bg-terracotta-cta px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
                  >
                    Proceed to Checkout
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="karachi-cod-form"
                    className="min-h-[48px] w-full rounded-xl bg-emerald-luxury px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
                  >
                    {deliveryQuote.delivery_zone === 'international'
                      ? `Confirm Worldwide Order · ${formatPkr(grandTotalPkr)}`
                      : `Confirm COD Order · ${formatPkr(grandTotalPkr)}`}
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
