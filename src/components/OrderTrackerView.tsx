import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  MapPin,
  Package,
  PackageSearch,
  RefreshCw,
  Search,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { CODOrder } from '../types/store';
import { buildWhatsAppUrl, formatPkrNoBreak } from '../utils/formatters';
import { downloadOrderInvoicePng } from '../utils/invoiceExport';
import { AnimatedNumber, AnimatedPrice } from './AnimatedNumber';
import { OrderInvoiceModal } from './OrderInvoiceModal';
import { ProductVisual } from './ProductVisual';
import { WhatsAppIcon } from './WhatsAppIcon';

interface OrderTrackerViewProps {
  initialOrderId?: string;
  onBackToStore: () => void;
}

const TIMELINE_STEPS = [
  {
    key: 'Pending',
    label: 'Order Confirmed & Packed',
    subtitle: 'Verified & sealed at our North Karachi hub',
    icon: Package,
  },
  {
    key: 'Out for Delivery - Ozaas Rider',
    label: 'Out for Delivery',
    subtitle: 'Handed over to Ozaas Rider / courier',
    icon: Truck,
  },
  {
    key: 'Delivered',
    label: 'Delivered',
    subtitle: 'Parcel received & settled on delivery',
    icon: CheckCircle2,
  },
] as const;

function getStepIndex(status: CODOrder['status']): number {
  if (status === 'Delivered') return 2;
  if (status === 'Out for Delivery - Ozaas Rider') return 1;
  return 0;
}

export const OrderTrackerView: React.FC<OrderTrackerViewProps> = ({
  initialOrderId = '',
  onBackToStore,
}) => {
  const { orders } = useStore();
  const { user, userOrders } = useAuth();

  const [orderIdInput, setOrderIdInput] = useState(initialOrderId);
  const [phoneLast4Input, setPhoneLast4Input] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<CODOrder | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<CODOrder | null>(null);
  const [pngSavedToast, setPngSavedToast] = useState(false);

  // Recent quick-trackable orders known to this device or signed-in user
  const quickOrders = useMemo(() => {
    const map = new Map<string, CODOrder>();
    for (const o of userOrders) {
      map.set(o.id, o);
    }
    for (const o of orders) {
      if (!map.has(o.id)) {
        map.set(o.id, o);
      }
    }
    return Array.from(map.values()).slice(0, 6);
  }, [orders, userOrders]);

  const performTrackLookup = useCallback(
    async (rawOrderId: string, rawLast4: string) => {
      const cleanId = rawOrderId.trim().toUpperCase();
      const last4 = rawLast4.replace(/\D/g, '').slice(-4);
      if (!cleanId) {
        setErrorMsg('Please enter your Order ID (e.g. OZ-2045).');
        return;
      }
      if (last4.length !== 4) {
        setErrorMsg('Enter the last 4 digits of the mobile number used at checkout.');
        return;
      }

      setErrorMsg('');
      setLoading(true);
      try {
        const resp = await fetch('/api/orders/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: cleanId, phoneLast4: last4 }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          order?: CODOrder;
          error?: string;
        };
        if (resp.ok && data.order) {
          setTrackedOrder(data.order);
          return;
        }

        // Offline/local fallback against orders saved in browser/user account
        const localMatch = quickOrders.find(
          (o) =>
            o.id.toUpperCase() === cleanId &&
            o.mobileNumber.replace(/\D/g, '').slice(-4) === last4
        );
        if (localMatch) {
          setTrackedOrder(localMatch);
          return;
        }

        setTrackedOrder(null);
        setErrorMsg(
          data.error ||
            'No matching order found. Please check your Order ID and last 4 digits.'
        );
      } catch {
        const localMatch = quickOrders.find(
          (o) =>
            o.id.toUpperCase() === cleanId &&
            o.mobileNumber.replace(/\D/g, '').slice(-4) === last4
        );
        if (localMatch) {
          setTrackedOrder(localMatch);
        } else {
          setErrorMsg('Unable to reach OZAAS tracking server right now.');
        }
      } finally {
        setLoading(false);
      }
    },
    [quickOrders]
  );

  // Sync deep-linked orderId (?order=OZ-XXXX) or prop changes cleanly
  useEffect(() => {
    if (!initialOrderId) return;
    const clean = initialOrderId.trim().toUpperCase();
    setOrderIdInput(clean);
    const localMatch = quickOrders.find((o) => o.id.toUpperCase() === clean);
    if (localMatch) {
      const last4 = localMatch.mobileNumber.replace(/\D/g, '').slice(-4);
      if (last4.length === 4) {
        setPhoneLast4Input(last4);
        void performTrackLookup(clean, last4);
      }
    }
  }, [initialOrderId, quickOrders, performTrackLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performTrackLookup(orderIdInput, phoneLast4Input);
  };

  const handleSelectQuickOrder = (order: CODOrder) => {
    const last4 = order.mobileNumber.replace(/\D/g, '').slice(-4);
    setOrderIdInput(order.id);
    setPhoneLast4Input(last4);
    if (last4.length === 4) {
      void performTrackLookup(order.id, last4);
    } else {
      setTrackedOrder(order);
    }
  };

  const handleDirectPngDownload = (order: CODOrder) => {
    const ok = downloadOrderInvoicePng(order);
    if (ok) {
      setPngSavedToast(true);
      window.setTimeout(() => setPngSavedToast(false), 2600);
    }
  };

  const activeStepIdx = trackedOrder ? getStepIndex(trackedOrder.status) : 0;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 pb-24">
      <button
        type="button"
        onClick={onBackToStore}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 py-2 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] shadow-xs hover:bg-gray-50 dark:hover:bg-white/10"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Storefront</span>
      </button>

      {/* Hero Lookup Card */}
      <section className="mt-5 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 sm:p-7 shadow-sm">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-luxury text-white shadow-xs">
            <PackageSearch className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#112425] dark:text-[#FAF9F6]">
              Track Your OZAAS Order
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-[#FAF9F6]/70">
              Enter your Order ID and the last 4 digits of your checkout mobile
              number to view live dispatch status and download your official
              invoice.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-5">
            <label
              htmlFor="track-order-id"
              className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
            >
              Order ID *
            </label>
            <input
              id="track-order-id"
              type="text"
              required
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value.toUpperCase())}
              placeholder="e.g. OZ-2045"
              className="font-mono-num mt-1.5 w-full min-h-[46px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="track-phone-last4"
              className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
            >
              Last 4 Phone Digits *
            </label>
            <input
              id="track-phone-last4"
              type="tel"
              inputMode="numeric"
              maxLength={4}
              required
              value={phoneLast4Input}
              onChange={(e) =>
                setPhoneLast4Input(e.target.value.replace(/\D/g, '').slice(0, 4))
              }
              placeholder="e.g. 8081"
              className="font-mono-num mt-1.5 w-full min-h-[46px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm font-semibold tracking-widest text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={loading}
              className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta-cta px-4 text-sm font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              <span>{loading ? 'Checking...' : 'Track Order'}</span>
            </button>
          </div>
        </form>

        {errorMsg && (
          <p className="mt-4 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5]">
            {errorMsg}
          </p>
        )}

        {/* Quick-Track Chips for Recent Device / Account Orders */}
        {quickOrders.length > 0 && (
          <div className="mt-5 border-t border-gray-100 dark:border-white/10 pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/55">
              {user
                ? 'Your Recent Account & Device Orders'
                : 'Recent Orders on This Device'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {quickOrders.map((qo) => {
                const isSelected = trackedOrder?.id === qo.id;
                return (
                  <button
                    key={qo.id}
                    type="button"
                    onClick={() => handleSelectQuickOrder(qo)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      isSelected
                        ? 'border-[#0F3D3E] dark:border-[#5EEAD4] bg-[#0F3D3E] text-white dark:bg-[#5EEAD4] dark:text-[#071A1B]'
                        : 'border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6] hover:border-[#0F3D3E]/40'
                    }`}
                  >
                    <span className="font-mono-num">#{qo.id}</span>
                    <span className="opacity-70 font-normal">·</span>
                    <span className="text-[11px] opacity-85 truncate max-w-[120px]">
                      {qo.customerName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Live Order Result */}
      {trackedOrder && (
        <section className="mt-6 space-y-5">
          {/* Status Timeline Card */}
          <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-white/10 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/55">
                  Tracking Reference
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
                  <span className="font-mono-num text-xl font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                    #{trackedOrder.id}
                  </span>
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                      trackedOrder.status === 'Delivered'
                        ? 'bg-green-100 dark:bg-green-950/60 text-[#15803D] dark:text-[#4ADE80]'
                        : trackedOrder.status === 'Out for Delivery - Ozaas Rider'
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        : 'bg-orange-100 dark:bg-orange-950/60 text-[#C2410C] dark:text-orange-300'
                    }`}
                  >
                    {trackedOrder.status}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void performTrackLookup(
                    trackedOrder.id,
                    phoneLast4Input ||
                      trackedOrder.mobileNumber.replace(/\D/g, '').slice(-4)
                  )
                }
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                />
                <span>Refresh Status</span>
              </button>
            </div>

            {/* 3-Step Visual Stepper */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {TIMELINE_STEPS.map((stepItem, idx) => {
                const Icon = stepItem.icon;
                const isDone = idx <= activeStepIdx;
                const isCurrent = idx === activeStepIdx;
                return (
                  <div
                    key={stepItem.key}
                    className={`rounded-xl border p-3.5 transition ${
                      isCurrent
                        ? 'border-[#0F3D3E] dark:border-[#5EEAD4] bg-[#0F3D3E]/5 dark:bg-[#5EEAD4]/10'
                        : isDone
                        ? 'border-[#16A34A]/35 bg-[#16A34A]/5 dark:border-[#4ADE80]/30 dark:bg-[#071A1B]'
                        : 'border-gray-200/80 dark:border-white/10 bg-[#FAF9F6]/60 dark:bg-[#071A1B]/50 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isDone
                            ? 'bg-emerald-luxury text-white'
                            : 'bg-gray-200 dark:bg-white/10 text-gray-500 dark:text-[#FAF9F6]/50'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#112425] dark:text-[#FAF9F6]">
                          {stepItem.label}
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/65 leading-snug">
                          {stepItem.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Destination & Action Buttons */}
            <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-4 sm:grid-cols-2">
              <div className="space-y-1.5 text-xs">
                <p className="inline-flex items-center gap-1.5 font-bold text-[#112425] dark:text-[#FAF9F6]">
                  <MapPin className="h-3.5 w-3.5 text-[#E05A36] dark:text-[#F59E0B]" />
                  <span>{trackedOrder.customerName}</span>
                </p>
                <p className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4]">
                  {trackedOrder.karachiArea}
                </p>
                <p className="text-gray-600 dark:text-[#FAF9F6]/70">
                  {trackedOrder.streetAddress}
                </p>
                <p className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                  <Clock className="h-3 w-3" />
                  <span>
                    Placed{' '}
                    {new Date(trackedOrder.createdAt).toLocaleDateString(
                      'en-PK',
                      { day: 'numeric', month: 'short', year: 'numeric' }
                    )}
                  </span>
                </p>
              </div>

              <div className="flex flex-col justify-between gap-2.5 sm:items-end">
                <div className="sm:text-right">
                  <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/60">
                    Cash on Delivery Total
                  </p>
                  <p className="font-mono-num text-xl font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                    <AnimatedPrice amount={trackedOrder.totalPkr} />
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleDirectPngDownload(trackedOrder)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-luxury px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>
                      {pngSavedToast ? 'Invoice Saved!' : 'Download PNG'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(trackedOrder)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 py-2 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-50 dark:hover:bg-white/10"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>View / Print Invoice</span>
                  </button>
                  <a
                    href={buildWhatsAppUrl(
                      `Assalam-o-Alaikum OZAAS! Please share an update on my Order #${trackedOrder.id} (${trackedOrder.customerName} · ${trackedOrder.karachiArea}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-whatsapp-cta px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-105"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                    <span>WhatsApp Support</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Itemized List */}
            <div className="mt-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60">
                Items in This Parcel (
                <AnimatedNumber
                  value={trackedOrder.items.reduce((s, i) => s + i.quantity, 0)}
                />
                )
              </h2>
              <ul className="mt-2.5 divide-y divide-gray-100 dark:divide-white/10 rounded-xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6]/70 dark:bg-[#071A1B]">
                {trackedOrder.items.map((item, idx) => (
                  <li
                    key={`${item.productId}-${idx}`}
                    className="flex items-center justify-between gap-3 p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white dark:bg-[#F5F2EB]">
                        <ProductVisual
                          image={item.image}
                          title={item.title}
                          fit="contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] truncate">
                          {item.title}
                        </p>
                        <p className="font-mono-num text-[11px] text-gray-500 dark:text-[#FAF9F6]/60">
                          <AnimatedNumber value={item.quantity} suffix="×" /> ·{' '}
                          {formatPkrNoBreak(item.pricePkr)} each
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-num shrink-0 text-xs sm:text-sm font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                      {formatPkrNoBreak(item.pricePkr * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <OrderInvoiceModal
        order={invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
      />
    </main>
  );
};
