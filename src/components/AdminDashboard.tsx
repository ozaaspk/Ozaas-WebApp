import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  Fuel,
  Globe,
  ImagePlus,
  KeyRound,
  Lock,
  LogOut,
  MousePointerClick,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShoppingCart,
  Trash2,
  TrendingUp,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { computeLocalDeliveryQuote, useStore } from '../context/StoreContext';
import { PRODUCT_CATEGORIES } from '../data/initialCatalog';
import { OrderStatus, Product, ProductCategory, StockStatus } from '../types/store';
import { ProductVisual } from './ProductVisual';
import { compressImageFile, formatPkr } from '../utils/formatters';
import { loadGoogleAnalyticsTag } from '../utils/analytics';

interface AdminDashboardProps {
  onBackToStore: () => void;
}

const CATEGORIES_ONLY: ProductCategory[] = PRODUCT_CATEGORIES.filter(
  (c): c is ProductCategory => c !== 'All'
);

interface ProductFormState {
  id?: string;
  title: string;
  category: ProductCategory;
  pricePkr: string;
  comparePricePkr: string;
  stockStatus: StockStatus;
  capacityOrSpec: string;
  description: string;
  image: string;
}

const EMPTY_FORM: ProductFormState = {
  title: '',
  category: 'Vacuum Flasks',
  pricePkr: '',
  comparePricePkr: '',
  stockStatus: 'In Stock',
  capacityOrSpec: '',
  description: '',
  image: '',
};

type AnalyticsRange = '24h' | '7d' | '30d' | 'all';

interface AnalyticsReport {
  range: AnalyticsRange;
  gaMeasurementId: string;
  totals: {
    visits: number;
    uniqueVisitors: number;
    pageViews: number;
    impressions: number;
    clicks: number;
    ctrPercent: number;
    addToCarts: number;
    orders: number;
    orderRevenuePkr: number;
    conversionRatePercent: number;
  };
  daily: {
    date: string;
    visits: number;
    pageViews: number;
    impressions: number;
    clicks: number;
    addToCarts: number;
    orders: number;
  }[];
  topPages: { path: string; views: number }[];
  topProducts: {
    productId: string;
    title: string;
    impressions: number;
    clicks: number;
    addToCarts: number;
    ctrPercent: number;
  }[];
  devices: {
    Mobile: number;
    Desktop: number;
    Tablet: number;
  };
  sources: { source: string; visits: number }[];
  clickTargets: { target: string; count: number }[];
  recentActivity: {
    id: string;
    ts: number;
    type: string;
    detail: string;
    device: string;
    source: string;
  }[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackToStore,
}) => {
  const {
    products,
    orders,
    deliveryConfig,
    updateDeliveryConfigOnServer,
    addProduct,
    updateProduct,
    deleteProduct,
    updateOrderStatus,
    resetCatalogToDefaults,
  } = useStore();

  const { user, signInWithGoogle } = useAuth();

  // Admin auth token lives strictly in React memory (never persisted in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [usesEnvPasscode, setUsesEnvPasscode] = useState(false);
  const [usesCustomPasscode, setUsesCustomPasscode] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);
  const [isGoogleUnlocking, setIsGoogleUnlocking] = useState(false);
  const [isPasscodeModalOpen, setIsPasscodeModalOpen] = useState(false);
  const [newCustomPasscode, setNewCustomPasscode] = useState('');
  const [confirmCustomPasscode, setConfirmCustomPasscode] = useState('');
  const [passcodeUpdateError, setPasscodeUpdateError] = useState('');
  const [isUpdatingPasscode, setIsUpdatingPasscode] = useState(false);

  const [activeTab, setActiveTab] = useState<
    'products' | 'orders' | 'delivery' | 'analytics'
  >('products');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] = useState<ProductFormState>(EMPTY_FORM);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [saveToast, setSaveToast] = useState('');

  // Analytics & GA4 state
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>('30d');
  const [analyticsReport, setAnalyticsReport] = useState<AnalyticsReport | null>(
    null
  );
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');
  const [gaMeasurementInput, setGaMeasurementInput] = useState('');
  const [gaConfigSaving, setGaConfigSaving] = useState(false);
  const [gaConfigNotice, setGaConfigNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Delivery & Petrol settings form state
  const [petrolPrice, setPetrolPrice] = useState(
    String(deliveryConfig.current_petrol_price_pkr)
  );
  const [fuelAverage, setFuelAverage] = useState(
    String(deliveryConfig.bike_fuel_average_km_per_liter)
  );
  const [riderMargin, setRiderMargin] = useState(
    String(deliveryConfig.maintenance_and_rider_margin_per_km)
  );
  const [baseFare, setBaseFare] = useState(String(deliveryConfig.base_fare_pkr));
  const [baseKm, setBaseKm] = useState(
    String(deliveryConfig.free_base_distance_km)
  );
  const [nationwideFee, setNationwideFee] = useState(
    String(deliveryConfig.nationwide_courier_fee_pkr ?? 350)
  );
  const [internationalFee, setInternationalFee] = useState(
    String(deliveryConfig.international_shipping_fee_pkr ?? 4500)
  );
  const [deliverySaveError, setDeliverySaveError] = useState('');
  const [isSavingDelivery, setIsSavingDelivery] = useState(false);

  useEffect(() => {
    setPetrolPrice(String(deliveryConfig.current_petrol_price_pkr));
    setFuelAverage(String(deliveryConfig.bike_fuel_average_km_per_liter));
    setRiderMargin(String(deliveryConfig.maintenance_and_rider_margin_per_km));
    setBaseFare(String(deliveryConfig.base_fare_pkr));
    setBaseKm(String(deliveryConfig.free_base_distance_km));
    setNationwideFee(String(deliveryConfig.nationwide_courier_fee_pkr ?? 350));
    setInternationalFee(
      String(deliveryConfig.international_shipping_fee_pkr ?? 4500)
    );
  }, [deliveryConfig]);

  const fetchAnalyticsReport = useCallback(
    async (token: string, range: AnalyticsRange) => {
      setAnalyticsLoading(true);
      setAnalyticsError('');
      try {
        const resp = await fetch(
          `/api/admin/analytics?range=${encodeURIComponent(range)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        if (resp.status === 401) {
          setAdminToken(null);
          setAuthError('Session expired. Please sign in again.');
          return;
        }
        const data = (await resp.json()) as AnalyticsReport & { error?: string };
        if (!resp.ok) {
          setAnalyticsError(data.error || 'Unable to load analytics report.');
          return;
        }
        setAnalyticsReport(data);
        setGaMeasurementInput((prev) => prev || data.gaMeasurementId || '');
      } catch {
        setAnalyticsError('Network error loading analytics report.');
      } finally {
        setAnalyticsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!adminToken) return;
    if (activeTab === 'analytics' || !analyticsReport) {
      void fetchAnalyticsReport(adminToken, analyticsRange);
    }
  }, [adminToken, activeTab, analyticsRange, fetchAnalyticsReport, analyticsReport]);

  useEffect(() => {
    if (adminToken) {
      setAuthStatusLoading(false);
      return;
    }
    let cancelled = false;
    setAuthStatusLoading(true);
    fetch('/api/admin/auth-status')
      .then((res) => res.json())
      .then(
        (data: {
          requiresSetup?: boolean;
          usesEnvPasscode?: boolean;
          usesCustomPasscode?: boolean;
        }) => {
          if (!cancelled) {
            setRequiresSetup(Boolean(data.requiresSetup));
            setUsesEnvPasscode(Boolean(data.usesEnvPasscode));
            setUsesCustomPasscode(Boolean(data.usesCustomPasscode));
          }
        }
      )
      .catch(() => {
        if (!cancelled) {
          setAuthError('Unable to reach server authentication service.');
        }
      })
      .finally(() => {
        if (!cancelled) setAuthStatusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [adminToken]);

  const stats = useMemo(() => {
    const pendingCount = orders.filter((o) => o.status !== 'Delivered').length;
    const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
    const totalRevenue = orders.reduce((sum, o) => sum + o.totalPkr, 0);
    return {
      totalProducts: products.length,
      pendingCount,
      deliveredCount,
      totalRevenue,
    };
  }, [products, orders]);

  const previewConfig = useMemo(
    () => ({
      ...deliveryConfig,
      current_petrol_price_pkr:
        Number(petrolPrice) || deliveryConfig.current_petrol_price_pkr,
      bike_fuel_average_km_per_liter:
        Number(fuelAverage) || deliveryConfig.bike_fuel_average_km_per_liter,
      maintenance_and_rider_margin_per_km:
        Number(riderMargin) >= 0
          ? Number(riderMargin)
          : deliveryConfig.maintenance_and_rider_margin_per_km,
      base_fare_pkr:
        Number(baseFare) >= 0 ? Number(baseFare) : deliveryConfig.base_fare_pkr,
      free_base_distance_km:
        Number(baseKm) >= 0
          ? Number(baseKm)
          : deliveryConfig.free_base_distance_km,
      nationwide_courier_fee_pkr:
        Number(nationwideFee) >= 0
          ? Number(nationwideFee)
          : deliveryConfig.nationwide_courier_fee_pkr,
      international_shipping_fee_pkr:
        Number(internationalFee) >= 0
          ? Number(internationalFee)
          : deliveryConfig.international_shipping_fee_pkr,
    }),
    [
      deliveryConfig,
      petrolPrice,
      fuelAverage,
      riderMargin,
      baseFare,
      baseKm,
      nationwideFee,
      internationalFee,
    ]
  );

  const preview10Km = useMemo(
    () => computeLocalDeliveryQuote(10, previewConfig, false, 'local'),
    [previewConfig]
  );
  const preview20Km = useMemo(
    () => computeLocalDeliveryQuote(20, previewConfig, false, 'local'),
    [previewConfig]
  );
  const preview26Km = useMemo(
    () => computeLocalDeliveryQuote(26, previewConfig, false, 'local'),
    [previewConfig]
  );
  const previewNationwide = useMemo(
    () => computeLocalDeliveryQuote(1200, previewConfig, true, 'nationwide'),
    [previewConfig]
  );
  const previewInternational = useMemo(
    () => computeLocalDeliveryQuote(4000, previewConfig, true, 'international'),
    [previewConfig]
  );

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (requiresSetup) {
      if (passcodeInput.trim().length < 4) {
        setAuthError('Choose an admin passcode of at least 4 characters.');
        return;
      }
      if (passcodeInput !== confirmPasscodeInput) {
        setAuthError('Passcodes do not match.');
        return;
      }
    } else if (!passcodeInput.trim()) {
      setAuthError('Enter your admin passcode.');
      return;
    }

    setIsSubmittingAuth(true);
    try {
      const endpoint = requiresSetup ? '/api/admin/setup' : '/api/admin/login';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const data = (await resp.json()) as {
        token?: string;
        error?: string;
        requiresSetup?: boolean;
      };
      if (!resp.ok || !data.token) {
        if (data.requiresSetup) {
          setRequiresSetup(true);
        }
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setAdminToken(data.token);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setRequiresSetup(false);
    } catch {
      setAuthError('Network error connecting to OZAAS server.');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleLock = () => {
    setAdminToken(null);
    setPasscodeInput('');
    setConfirmPasscodeInput('');
  };

  const handleGoogleAdminUnlock = async () => {
    setAuthError('');
    setIsGoogleUnlocking(true);
    try {
      let targetUser = user;
      if (!targetUser) {
        targetUser = await signInWithGoogle();
      }
      if (!targetUser) {
        setAuthError('Google sign-in was cancelled. Please try again.');
        return;
      }
      const idToken = await targetUser.getIdToken();
      const resp = await fetch('/api/admin/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = (await resp.json()) as { token?: string; error?: string };
      if (!resp.ok || !data.token) {
        setAuthError(
          data.error ||
            'Sign in with the owner Google account (ozaaspk.com@gmail.com) to unlock Admin.'
        );
        return;
      }
      setAdminToken(data.token);
    } catch {
      setAuthError('Unable to verify Google owner login right now.');
    } finally {
      setIsGoogleUnlocking(false);
    }
  };

  const handleSaveCustomPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setPasscodeUpdateError('');

    const trimmed = newCustomPasscode.trim();
    if (trimmed.length < 4 || trimmed.length > 64) {
      setPasscodeUpdateError('Choose a passcode between 4 and 64 characters.');
      return;
    }
    if (trimmed !== confirmCustomPasscode.trim()) {
      setPasscodeUpdateError('Passcodes do not match.');
      return;
    }

    setIsUpdatingPasscode(true);
    try {
      const resp = await fetch('/api/admin/set-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        if (resp.status === 401) {
          setAdminToken(null);
          setIsPasscodeModalOpen(false);
          setAuthError('Session expired. Please sign in again.');
          return;
        }
        setPasscodeUpdateError(data.error || 'Failed to save custom passcode.');
        return;
      }

      setUsesCustomPasscode(true);
      setUsesEnvPasscode(false);
      setRequiresSetup(false);
      setNewCustomPasscode('');
      setConfirmCustomPasscode('');
      setIsPasscodeModalOpen(false);
      setSaveToast(
        'Custom admin passcode saved! You can now log in with this passcode anytime.'
      );
      window.setTimeout(() => setSaveToast(''), 4000);
    } catch {
      setPasscodeUpdateError('Network error while saving admin passcode.');
    } finally {
      setIsUpdatingPasscode(false);
    }
  };

  const handleSaveDeliverySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setDeliverySaveError('');
    setIsSavingDelivery(true);
    try {
      await updateDeliveryConfigOnServer(adminToken, {
        current_petrol_price_pkr: Number(petrolPrice),
        bike_fuel_average_km_per_liter: Number(fuelAverage),
        maintenance_and_rider_margin_per_km: Number(riderMargin),
        base_fare_pkr: Number(baseFare),
        free_base_distance_km: Number(baseKm),
        nationwide_courier_fee_pkr: Number(nationwideFee),
        international_shipping_fee_pkr: Number(internationalFee),
      });
      setSaveToast(
        'Local, All-Pakistan & Worldwide delivery rates updated live!'
      );
      window.setTimeout(() => setSaveToast(''), 3000);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to save delivery settings.';
      if (msg.toLowerCase().includes('session') || msg.toLowerCase().includes('authentication')) {
        setAdminToken(null);
        setAuthError('Session expired. Please sign in again.');
      } else {
        setDeliverySaveError(msg);
      }
    } finally {
      setIsSavingDelivery(false);
    }
  };

  const handleSaveGaConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setGaConfigNotice(null);
    setGaConfigSaving(true);
    try {
      const resp = await fetch('/api/admin/analytics-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ measurementId: gaMeasurementInput.trim() }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        measurementId?: string;
        error?: string;
      };
      if (!resp.ok) {
        if (resp.status === 401) {
          setAdminToken(null);
          setAuthError('Session expired. Please sign in again.');
          return;
        }
        setGaConfigNotice({
          type: 'error',
          text: data.error || 'Could not save Google Analytics Measurement ID.',
        });
        return;
      }

      const savedId = data.measurementId || '';
      setGaMeasurementInput(savedId);
      if (savedId) {
        loadGoogleAnalyticsTag(savedId);
      }
      setAnalyticsReport((prev) =>
        prev ? { ...prev, gaMeasurementId: savedId } : prev
      );
      setGaConfigNotice({
        type: 'success',
        text: savedId
          ? `Google Analytics 4 tag (${savedId}) activated live across storefront!`
          : 'Google Analytics tag cleared.',
      });
    } catch {
      setGaConfigNotice({
        type: 'error',
        text: 'Network error saving GA4 Measurement ID.',
      });
    } finally {
      setGaConfigSaving(false);
    }
  };

  const openAddModal = () => {
    setFormState(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setFormState({
      id: product.id,
      title: product.title,
      category: product.category,
      pricePkr: String(product.pricePkr),
      comparePricePkr: product.comparePricePkr
        ? String(product.comparePricePkr)
        : '',
      stockStatus: product.stockStatus,
      capacityOrSpec: product.capacityOrSpec || '',
      description: product.description,
      image: product.image,
    });
    setIsModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingPhoto(true);
    try {
      const compressed = await compressImageFile(file);
      setFormState((prev) => ({ ...prev, image: compressed }));
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(formState.pricePkr);
    const parsedCompare = formState.comparePricePkr
      ? Number(formState.comparePricePkr)
      : undefined;

    if (!formState.title.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      return;
    }

    const payload = {
      title: formState.title.trim(),
      category: formState.category,
      pricePkr: Math.round(parsedPrice),
      comparePricePkr:
        parsedCompare && parsedCompare > parsedPrice
          ? Math.round(parsedCompare)
          : undefined,
      stockStatus: formState.stockStatus,
      capacityOrSpec: formState.capacityOrSpec.trim() || undefined,
      description:
        formState.description.trim() ||
        'Original kitchenware crafted for everyday durability.',
      image:
        formState.image.trim() ||
        '/assets/aistudio/VF_2857_1.0_LT_MS_WHITE_REFILL_GOLDEN_FLOWER_BLACK_COLOR_0826bd49.jpeg',
    };

    if (formState.id) {
      updateProduct(formState.id, payload);
      setSaveToast('Product updated live on storefront');
    } else {
      addProduct(payload);
      setSaveToast('New product added to storefront');
    }

    setIsModalOpen(false);
    window.setTimeout(() => setSaveToast(''), 2500);
  };

  if (!adminToken) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col justify-center px-4 py-10 pb-24">
        <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-6 shadow-sm sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-luxury text-white">
            {requiresSetup ? (
              <KeyRound className="h-5 w-5" />
            ) : (
              <Lock className="h-5 w-5" />
            )}
          </div>
          <h1 className="font-display mt-4 text-center text-2xl font-bold text-[#112425] dark:text-[#FAF9F6]">
            {requiresSetup ? 'Set Up OZAAS Admin Passcode' : 'OZAAS Admin Access'}
          </h1>
          <p className="mt-1.5 text-center text-xs text-gray-500 dark:text-[#FAF9F6]/65">
            {requiresSetup
              ? 'First-time setup: claim an admin passcode to protect nationwide & worldwide delivery rates, products, analytics, and store orders.'
              : 'Sign in with your admin passcode to manage products, orders, traffic analytics, and live delivery rates.'}
          </p>

          {authStatusLoading ? (
            <div className="mt-6 h-32 animate-pulse rounded-xl bg-gray-100 dark:bg-white/5" />
          ) : (
            <div className="mt-6 space-y-4">
              <button
                type="button"
                onClick={() => void handleGoogleAdminUnlock()}
                disabled={isGoogleUnlocking || isSubmittingAuth}
                className="min-h-[48px] w-full flex items-center justify-center gap-2.5 rounded-xl bg-terracotta-cta px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105 disabled:opacity-60"
              >
                <span>
                  {isGoogleUnlocking
                    ? 'Verifying Owner Google Account...'
                    : user?.email?.toLowerCase() === 'ozaaspk.com@gmail.com'
                    ? 'Unlock Admin with ozaaspk.com@gmail.com'
                    : 'Sign In with Owner Google Account'}
                </span>
              </button>

              <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-gray-400 dark:text-[#FAF9F6]/45">
                <span className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
                <span>or passcode</span>
                <span className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-passcode"
                  className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  {requiresSetup ? 'New Admin Passcode (min 4 chars)' : 'Admin Passcode'}
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  minLength={4}
                  autoComplete={requiresSetup ? 'new-password' : 'current-password'}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-4 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              {requiresSetup && (
                <div>
                  <label
                    htmlFor="admin-passcode-confirm"
                    className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                  >
                    Confirm Admin Passcode
                  </label>
                  <input
                    id="admin-passcode-confirm"
                    type="password"
                    required
                    minLength={4}
                    autoComplete="new-password"
                    value={confirmPasscodeInput}
                    onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-4 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              )}

              {authError && (
                <p className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-center text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5]">
                  {authError}
                </p>
              )}

              {!requiresSetup && usesEnvPasscode && !usesCustomPasscode && (
                <p className="rounded-xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-center text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
                  Tip: Unlock with your Owner Google Account (ozaaspk.com@gmail.com) above to set your own custom admin passcode inside the dashboard.
                </p>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onBackToStore}
                  className="min-h-[46px] rounded-xl border border-gray-200 dark:border-white/15 bg-gray-50 dark:bg-white/5 px-4 text-xs font-semibold text-gray-600 dark:text-[#FAF9F6]/75 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  Back to Store
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="min-h-[46px] flex-1 rounded-xl bg-emerald-luxury text-sm font-semibold text-white shadow-sm disabled:opacity-60"
                >
                  {isSubmittingAuth
                    ? 'Verifying...'
                    : requiresSetup
                    ? 'Claim Admin & Unlock'
                    : 'Unlock Dashboard'}
                </button>
              </div>
            </form>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 md:py-10 lg:px-8">
      {/* Top Admin Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B]">
            OZAAS Operations · North Karachi Hub
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-3xl">
            Admin Panel Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setPasscodeUpdateError('');
              setNewCustomPasscode('');
              setConfirmCustomPasscode('');
              setIsPasscodeModalOpen(true);
            }}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:bg-gray-50 dark:hover:bg-white/10 whitespace-nowrap"
          >
            <KeyRound className="h-4 w-4" />
            <span>{usesCustomPasscode ? 'Change Passcode' : 'Set Passcode'}</span>
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F3D3E] dark:text-[#FAF9F6] hover:bg-gray-50 dark:hover:bg-white/10 whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Store</span>
          </button>
          <button
            type="button"
            onClick={handleLock}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-4 py-2 text-xs sm:text-sm font-semibold text-gray-600 dark:text-[#FAF9F6]/80 hover:bg-gray-50 dark:hover:bg-white/10 whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {!usesCustomPasscode && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-200/90 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/35 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-200">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#E05A36] dark:text-[#F59E0B]" />
            <div>
              <p className="font-semibold">Set your personal admin passcode</p>
              <p className="mt-0.5 text-amber-900/80 dark:text-amber-200/80">
                Create a passcode you know so you can unlock Admin quickly even without Google Sign-In.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPasscodeUpdateError('');
              setNewCustomPasscode('');
              setConfirmCustomPasscode('');
              setIsPasscodeModalOpen(true);
            }}
            className="min-h-[40px] shrink-0 rounded-xl bg-terracotta-cta px-4 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-105 whitespace-nowrap"
          >
            Set My Passcode
          </button>
        </div>
      )}

      {saveToast && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 px-4 py-3 text-sm font-medium text-[#15803D] dark:text-[#4ADE80]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* Analytics KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500 dark:text-[#FAF9F6]/60">
            Total Products
          </p>
          <p className="font-mono-num mt-2 text-2xl font-bold text-[#0F3D3E] dark:text-[#5EEAD4] sm:text-3xl">
            {stats.totalProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500 dark:text-[#FAF9F6]/60">
            Pending Orders
          </p>
          <p className="font-mono-num mt-2 text-2xl font-bold text-[#E05A36] dark:text-[#FDBA74] sm:text-3xl">
            {stats.pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500 dark:text-[#FAF9F6]/60">
            Petrol Rate / Per-KM
          </p>
          <p className="font-mono-num mt-2 text-xl font-bold text-[#15803D] dark:text-[#4ADE80] sm:text-2xl">
            Rs. {deliveryConfig.current_petrol_price_pkr}
            <span className="text-xs font-medium text-gray-500 dark:text-[#FAF9F6]/60">
              {' '}
              (Rs. {deliveryConfig.total_per_km_rate}/km)
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4 sm:p-5">
          <p className="text-xs font-medium text-gray-500 dark:text-[#FAF9F6]/60">
            Total Revenue (PKR)
          </p>
          <p className="font-mono-num mt-2 text-xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-2xl truncate">
            {formatPkr(stats.totalRevenue)}
          </p>
        </div>
      </div>

      {/* Segmented Section Tabs */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] p-1 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`min-h-[42px] inline-flex items-center gap-2 rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
              activeTab === 'products'
                ? 'bg-emerald-luxury text-white shadow-sm'
                : 'text-gray-600 dark:text-[#FAF9F6]/70 hover:text-[#112425] dark:hover:text-white'
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Products ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`min-h-[42px] inline-flex items-center gap-2 rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
              activeTab === 'orders'
                ? 'bg-emerald-luxury text-white shadow-sm'
                : 'text-gray-600 dark:text-[#FAF9F6]/70 hover:text-[#112425] dark:hover:text-white'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>Orders ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`min-h-[42px] inline-flex items-center gap-2 rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'bg-emerald-luxury text-white shadow-sm'
                : 'text-gray-600 dark:text-[#FAF9F6]/70 hover:text-[#112425] dark:hover:text-white'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Traffic &amp; Analytics</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('delivery')}
            className={`min-h-[42px] inline-flex items-center gap-2 rounded-lg px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
              activeTab === 'delivery'
                ? 'bg-emerald-luxury text-white shadow-sm'
                : 'text-gray-600 dark:text-[#FAF9F6]/70 hover:text-[#112425] dark:hover:text-white'
            }`}
          >
            <Fuel className="h-4 w-4" />
            <span>Delivery &amp; Petrol</span>
          </button>
        </div>

        {activeTab === 'products' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={resetCatalogToDefaults}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 py-2 text-xs font-semibold text-gray-600 dark:text-[#FAF9F6]/80 hover:bg-gray-50 dark:hover:bg-white/10 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-terracotta-cta px-4 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-105 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add New Product</span>
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'products' ? (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4"
            >
              <div className="flex gap-3.5">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-white dark:bg-[#F5F2EB]">
                  <ProductVisual
                    image={product.image}
                    title={product.title}
                    fit="contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60 truncate">
                    {product.category} ·{' '}
                    <span
                      className={
                        product.stockStatus === 'Out of Stock'
                          ? 'text-[#DC2626] dark:text-[#FCA5A5] font-semibold'
                          : 'text-[#15803D] dark:text-[#4ADE80] font-semibold'
                      }
                    >
                      {product.stockStatus}
                    </span>
                  </p>
                  <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-[#112425] dark:text-[#FAF9F6]">
                    {product.title}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono-num text-sm font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                      {formatPkr(product.pricePkr)}
                    </span>
                    {product.comparePricePkr && (
                      <span className="font-mono-num text-xs text-gray-400 dark:text-[#FAF9F6]/45 line-through">
                        {formatPkr(product.comparePricePkr)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-gray-100 dark:border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => openEditModal(product)}
                  className="min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 py-2 text-xs font-semibold text-[#0F3D3E] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit &amp; Upload Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteProduct(product.id)}
                  aria-label={`Delete ${product.title}`}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/40 text-[#DC2626] dark:text-[#FCA5A5] hover:bg-red-100 dark:hover:bg-red-950/60"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'orders' ? (
        <div className="mt-5 space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-10 text-center">
              <p className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                No orders yet
              </p>
              <p className="mt-1 text-sm text-gray-500 dark:text-[#FAF9F6]/65">
                Cash on Delivery and worldwide shipping orders placed from the
                storefront appear here automatically.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5"
              >
                <div className="flex flex-col gap-3 border-b border-gray-100 dark:border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-sm font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                        #{order.id}
                      </span>
                      <span aria-hidden="true" className="text-gray-300 dark:text-white/25">
                        ·
                      </span>
                      <span className="text-sm font-semibold text-[#112425] dark:text-[#FAF9F6]">
                        {order.customerName}
                      </span>
                      <span aria-hidden="true" className="text-gray-300 dark:text-white/25">
                        ·
                      </span>
                      <a
                        href={`tel:${order.mobileNumber}`}
                        className="font-mono-num text-xs font-medium text-[#0F3D3E] dark:text-[#F59E0B] underline"
                      >
                        {order.mobileNumber}
                      </a>
                    </div>
                    <p className="mt-1 text-xs text-gray-600 dark:text-[#FAF9F6]/70">
                      {order.karachiArea}
                      {order.distanceKm ? ` (${order.distanceKm} km)` : ''} —{' '}
                      {order.streetAddress}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <span className="font-mono-num block text-base font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                        {formatPkr(order.totalPkr)}
                      </span>
                      <span className="font-mono-num block text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                        incl. {formatPkr(order.deliveryFeePkr)} shipping
                      </span>
                    </div>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateOrderStatus(order.id, e.target.value as OrderStatus)
                      }
                      aria-label={`Order status for ${order.id}`}
                      className={`min-h-[42px] rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
                        order.status === 'Delivered'
                          ? 'border-green-300 dark:border-green-500/40 bg-green-50 dark:bg-green-950/50 text-[#15803D] dark:text-[#4ADE80]'
                          : order.status === 'Out for Delivery - Ozaas Rider'
                          ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                          : 'border-orange-300 dark:border-orange-500/40 bg-orange-50 dark:bg-orange-950/50 text-[#C2410C] dark:text-orange-300'
                      }`}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Out for Delivery - Ozaas Rider">
                        Out for Delivery - Ozaas Rider
                      </option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 dark:text-[#FAF9F6]/70">
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {order.items.map((item) => (
                      <span key={item.productId}>
                        <span className="font-mono-num font-semibold text-[#112425] dark:text-[#FAF9F6]">
                          {item.quantity}×
                        </span>{' '}
                        {item.title}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-gray-400 dark:text-[#FAF9F6]/50">
                    <Truck className="h-3.5 w-3.5" />
                    <span>
                      {new Date(order.createdAt).toLocaleDateString('en-PK', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : activeTab === 'analytics' ? (
        /* Traffic, Visits, Views, Impressions, Clicks & GA4 Connector Tab */
        <div className="mt-5 space-y-6">
          {/* Header Filter Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                Storefront Traffic &amp; Engagement Report
              </h2>
              <p className="text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                Live visits, page views, product impressions, clicks, CTR, and customer conversion tracking.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] p-1 gap-1">
                {(
                  [
                    { id: '24h', label: '24 Hours' },
                    { id: '7d', label: '7 Days' },
                    { id: '30d', label: '30 Days' },
                    { id: 'all', label: 'All Time' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAnalyticsRange(item.id)}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition ${
                      analyticsRange === item.id
                        ? 'bg-emerald-luxury text-white shadow-sm'
                        : 'text-gray-600 dark:text-[#FAF9F6]/70 hover:text-[#112425] dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  adminToken && void fetchAnalyticsReport(adminToken, analyticsRange)
                }
                disabled={analyticsLoading}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${analyticsLoading ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {analyticsError && (
            <p className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5]">
              {analyticsError}
            </p>
          )}

          {/* Google Analytics 4 (GA4) Live Connector */}
          <form
            onSubmit={handleSaveGaConfig}
            className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 space-y-3"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E05A36]/12 dark:bg-[#F59E0B]/15 text-[#E05A36] dark:text-[#F59E0B]">
                  <Globe className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#112425] dark:text-[#FAF9F6]">
                    Google Analytics 4 (GA4) Data Stream Connector
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                    Property ID <span className="font-mono-num font-semibold">567418409</span> · Stream ID{' '}
                    <span className="font-mono-num font-semibold">16477987792</span> (ozaas)
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex w-fit items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  analyticsReport?.gaMeasurementId
                    ? 'bg-green-50 dark:bg-green-950/50 text-[#15803D] dark:text-[#4ADE80] border border-green-200 dark:border-green-500/30'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    analyticsReport?.gaMeasurementId
                      ? 'bg-[#16A34A]'
                      : 'bg-[#F59E0B]'
                  }`}
                />
                {analyticsReport?.gaMeasurementId
                  ? `Connected (${analyticsReport.gaMeasurementId})`
                  : 'Enter G-Tag ID to stream to GA4'}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <input
                type="text"
                value={gaMeasurementInput}
                onChange={(e) =>
                  setGaMeasurementInput(e.target.value.toUpperCase())
                }
                placeholder="Paste GA4 Measurement ID (e.g. G-XXXXXXXXXX)"
                className="font-mono-num flex-1 min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={gaConfigSaving}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta-cta px-5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-60 whitespace-nowrap"
              >
                <Save className="h-4 w-4" />
                <span>{gaConfigSaving ? 'Saving...' : 'Save & Activate GA4'}</span>
              </button>
            </div>

            <p className="text-[11px] leading-relaxed text-gray-500 dark:text-[#FAF9F6]/60">
              In Google Analytics <strong>Installation instructions</strong>, open the{' '}
              <strong>&ldquo;Install manually&rdquo;</strong> tab (this is a custom web app, not WordPress/Shopify), copy your{' '}
              <span className="font-mono-num font-semibold">G-XXXXXXXXXX</span> Measurement ID, and save it above so live page views, product views, add-to-cart, and orders also flow into GA4.
            </p>

            {gaConfigNotice && (
              <p
                className={`rounded-xl px-3.5 py-2 text-xs font-medium ${
                  gaConfigNotice.type === 'success'
                    ? 'border border-green-200 dark:border-green-500/30 bg-green-50 dark:bg-green-950/50 text-[#15803D] dark:text-[#4ADE80]'
                    : 'border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/50 text-[#DC2626] dark:text-[#FCA5A5]'
                }`}
              >
                {gaConfigNotice.text}
              </p>
            )}
          </form>

          {/* 6 KPI Cards: Visits, Views, Impressions, Clicks, CTR, Cart & Orders */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                <span>Total Visits</span>
                <Users className="h-4 w-4 text-[#0F3D3E] dark:text-[#5EEAD4]" />
              </div>
              <p className="font-mono-num mt-2 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                {analyticsReport?.totals.visits ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                {analyticsReport?.totals.uniqueVisitors ?? 0} unique visitors
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                <span>Page Views</span>
                <Eye className="h-4 w-4 text-[#0F3D3E] dark:text-[#5EEAD4]" />
              </div>
              <p className="font-mono-num mt-2 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                {analyticsReport?.totals.pageViews ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                Store &amp; policy pages
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                <span>Impressions</span>
                <BarChart3 className="h-4 w-4 text-[#E05A36] dark:text-[#F59E0B]" />
              </div>
              <p className="font-mono-num mt-2 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                {analyticsReport?.totals.impressions ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                Product &amp; hero views
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                <span>Total Clicks</span>
                <MousePointerClick className="h-4 w-4 text-[#E05A36] dark:text-[#F59E0B]" />
              </div>
              <p className="font-mono-num mt-2 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                {analyticsReport?.totals.clicks ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                Products, CTAs &amp; tabs
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                <span>Click Rate (CTR)</span>
                <TrendingUp className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" />
              </div>
              <p className="font-mono-num mt-2 text-2xl font-bold text-[#15803D] dark:text-[#4ADE80]">
                {analyticsReport?.totals.ctrPercent ?? 0}%
              </p>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                Clicks ÷ Impressions
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                <span>Add to Cart / Orders</span>
                <ShoppingCart className="h-4 w-4 text-[#0F3D3E] dark:text-[#5EEAD4]" />
              </div>
              <p className="font-mono-num mt-2 text-xl font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                {analyticsReport?.totals.addToCarts ?? 0} /{' '}
                {analyticsReport?.totals.orders ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                {analyticsReport?.totals.conversionRatePercent ?? 0}% order conv.
              </p>
            </div>
          </div>

          {/* Daily Breakdown & Conversion Funnel */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-display text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
                  Daily Traffic Breakdown
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#0F3D3E] dark:bg-[#5EEAD4]" />
                    Visits
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" />
                    Views
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
                    Impressions
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#E05A36]" />
                    Clicks
                  </span>
                </div>
              </div>

              {!analyticsReport || analyticsReport.daily.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 dark:border-white/15 py-10 text-center text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                  No storefront visitor events recorded in this timeframe yet. Browse the store to generate live visits, views, impressions, and clicks.
                </div>
              ) : (
                <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                  {[...analyticsReport.daily].reverse().map((day) => {
                    const maxMetric = Math.max(
                      1,
                      ...analyticsReport.daily.map((d) =>
                        Math.max(d.visits, d.pageViews, d.impressions, d.clicks)
                      )
                    );
                    return (
                      <div
                        key={day.date}
                        className="rounded-xl border border-gray-100 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                          <span className="font-mono-num font-bold text-[#112425] dark:text-[#FAF9F6]">
                            {day.date}
                          </span>
                          <div className="font-mono-num flex flex-wrap gap-3 text-[11px] text-gray-600 dark:text-[#FAF9F6]/70">
                            <span>Visits: {day.visits}</span>
                            <span>Views: {day.pageViews}</span>
                            <span>Impr: {day.impressions}</span>
                            <span>Clicks: {day.clicks}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                            <div
                              className="h-full rounded-full bg-[#0F3D3E] dark:bg-[#5EEAD4]"
                              style={{
                                width: `${Math.max(
                                  day.visits > 0 ? 8 : 0,
                                  Math.round((day.visits / maxMetric) * 100)
                                )}%`,
                              }}
                            />
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                            <div
                              className="h-full rounded-full bg-[#2563EB]"
                              style={{
                                width: `${Math.max(
                                  day.pageViews > 0 ? 8 : 0,
                                  Math.round((day.pageViews / maxMetric) * 100)
                                )}%`,
                              }}
                            />
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                            <div
                              className="h-full rounded-full bg-[#F59E0B]"
                              style={{
                                width: `${Math.max(
                                  day.impressions > 0 ? 8 : 0,
                                  Math.round((day.impressions / maxMetric) * 100)
                                )}%`,
                              }}
                            />
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
                            <div
                              className="h-full rounded-full bg-[#E05A36]"
                              style={{
                                width: `${Math.max(
                                  day.clicks > 0 ? 8 : 0,
                                  Math.round((day.clicks / maxMetric) * 100)
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Funnel + Devices & Sources */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5">
                <h3 className="font-display text-base font-bold text-[#112425] dark:text-[#FAF9F6] mb-3.5">
                  Customer Funnel
                </h3>
                <div className="space-y-2.5 text-xs">
                  {(() => {
                    const t = analyticsReport?.totals;
                    const steps = [
                      {
                        label: 'Store Visits',
                        value: t?.visits ?? 0,
                        color: 'bg-[#0F3D3E] dark:bg-[#5EEAD4]',
                      },
                      {
                        label: 'Impressions',
                        value: t?.impressions ?? 0,
                        color: 'bg-[#F59E0B]',
                      },
                      {
                        label: 'Clicks',
                        value: t?.clicks ?? 0,
                        color: 'bg-[#E05A36]',
                      },
                      {
                        label: 'Add to Cart',
                        value: t?.addToCarts ?? 0,
                        color: 'bg-[#2563EB]',
                      },
                      {
                        label: 'Confirmed Orders',
                        value: t?.orders ?? 0,
                        color: 'bg-[#16A34A]',
                      },
                    ];
                    const maxVal = Math.max(1, ...steps.map((s) => s.value));
                    return steps.map((step) => (
                      <div key={step.label}>
                        <div className="flex justify-between mb-1">
                          <span className="text-gray-600 dark:text-[#FAF9F6]/75">
                            {step.label}
                          </span>
                          <span className="font-mono-num font-bold text-[#112425] dark:text-[#FAF9F6]">
                            {step.value}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                          <div
                            className={`h-full rounded-full ${step.color}`}
                            style={{
                              width: `${Math.max(
                                step.value > 0 ? 6 : 0,
                                Math.round((step.value / maxVal) * 100)
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <h4 className="font-display text-sm font-bold text-[#112425] dark:text-[#FAF9F6] mb-2.5">
                    Devices
                  </h4>
                  <div className="space-y-2">
                    {(['Mobile', 'Desktop', 'Tablet'] as const).map((dev) => (
                      <div
                        key={dev}
                        className="flex items-center justify-between rounded-lg bg-[#FAF9F6] dark:bg-[#071A1B] px-2.5 py-1.5"
                      >
                        <span className="text-gray-600 dark:text-[#FAF9F6]/75">
                          {dev}
                        </span>
                        <span className="font-mono-num font-bold text-[#112425] dark:text-[#FAF9F6]">
                          {analyticsReport?.devices[dev] ?? 0}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-display text-sm font-bold text-[#112425] dark:text-[#FAF9F6] mb-2.5">
                    Traffic Sources
                  </h4>
                  <div className="space-y-2 max-h-[124px] overflow-y-auto">
                    {!analyticsReport || analyticsReport.sources.length === 0 ? (
                      <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                        No sources yet
                      </p>
                    ) : (
                      analyticsReport.sources.slice(0, 5).map((src) => (
                        <div
                          key={src.source}
                          className="flex items-center justify-between rounded-lg bg-[#FAF9F6] dark:bg-[#071A1B] px-2.5 py-1.5"
                        >
                          <span className="truncate text-gray-600 dark:text-[#FAF9F6]/75 pr-2">
                            {src.source}
                          </span>
                          <span className="font-mono-num font-bold text-[#112425] dark:text-[#FAF9F6]">
                            {src.visits}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Top Products Table + Pages / Click Targets / Live Feed */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5">
              <h3 className="font-display text-base font-bold text-[#112425] dark:text-[#FAF9F6] mb-3">
                Top Products (Impressions, Clicks &amp; CTR)
              </h3>
              {!analyticsReport || analyticsReport.topProducts.length === 0 ? (
                <p className="py-6 text-center text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                  Product impressions and clicks will populate as visitors scroll and tap items.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60">
                        <th className="py-2 pr-3">Product</th>
                        <th className="py-2 px-2 text-right">Impr.</th>
                        <th className="py-2 px-2 text-right">Clicks</th>
                        <th className="py-2 px-2 text-right">CTR</th>
                        <th className="py-2 pl-2 text-right">Cart</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                      {analyticsReport.topProducts.map((item) => (
                        <tr key={item.productId}>
                          <td className="py-2.5 pr-3 font-medium text-[#112425] dark:text-[#FAF9F6] max-w-[220px] truncate">
                            {item.title}
                          </td>
                          <td className="font-mono-num py-2.5 px-2 text-right text-gray-600 dark:text-[#FAF9F6]/75">
                            {item.impressions}
                          </td>
                          <td className="font-mono-num py-2.5 px-2 text-right font-semibold text-[#E05A36] dark:text-[#F59E0B]">
                            {item.clicks}
                          </td>
                          <td className="font-mono-num py-2.5 px-2 text-right text-[#15803D] dark:text-[#4ADE80]">
                            {item.ctrPercent}%
                          </td>
                          <td className="font-mono-num py-2.5 pl-2 text-right font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                            {item.addToCarts}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <h4 className="font-display text-sm font-bold text-[#112425] dark:text-[#FAF9F6] mb-2.5">
                    Top Pages Viewed
                  </h4>
                  <div className="space-y-1.5">
                    {!analyticsReport || analyticsReport.topPages.length === 0 ? (
                      <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                        No page views yet
                      </p>
                    ) : (
                      analyticsReport.topPages.slice(0, 6).map((pg) => (
                        <div
                          key={pg.path}
                          className="flex justify-between rounded-lg bg-[#FAF9F6] dark:bg-[#071A1B] px-2.5 py-1.5"
                        >
                          <span className="font-mono-num truncate pr-2">
                            {pg.path}
                          </span>
                          <span className="font-mono-num font-bold">
                            {pg.views}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="font-display text-sm font-bold text-[#112425] dark:text-[#FAF9F6] mb-2.5">
                    Top Click Targets
                  </h4>
                  <div className="space-y-1.5">
                    {!analyticsReport ||
                    analyticsReport.clickTargets.length === 0 ? (
                      <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/55">
                        No clicks yet
                      </p>
                    ) : (
                      analyticsReport.clickTargets.slice(0, 6).map((ct) => (
                        <div
                          key={ct.target}
                          className="flex justify-between rounded-lg bg-[#FAF9F6] dark:bg-[#071A1B] px-2.5 py-1.5"
                        >
                          <span className="truncate pr-2">{ct.target}</span>
                          <span className="font-mono-num font-bold">
                            {ct.count}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5">
                <h3 className="font-display text-sm font-bold text-[#112425] dark:text-[#FAF9F6] mb-3">
                  Recent Storefront Activity
                </h3>
                {!analyticsReport ||
                analyticsReport.recentActivity.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                    Waiting for storefront activity...
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 text-xs">
                    {analyticsReport.recentActivity.slice(0, 12).map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="inline-block rounded bg-[#0F3D3E]/10 dark:bg-[#5EEAD4]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#0F3D3E] dark:text-[#5EEAD4] mr-2">
                            {act.type}
                          </span>
                          <span className="truncate text-[#112425] dark:text-[#FAF9F6]">
                            {act.detail}
                          </span>
                        </div>
                        <span className="shrink-0 text-[10px] text-gray-500 dark:text-[#FAF9F6]/55">
                          {act.device} ·{' '}
                          {new Date(act.ts).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Delivery & Petrol Price Admin Settings Tab */
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveDeliverySettings}
            className="lg:col-span-7 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 sm:p-6 space-y-5"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                Local Rider, All-Pakistan &amp; Worldwide Delivery Pricing
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                Update petrol rates for same-day local dispatch, All-Pakistan
                COD courier charges, and worldwide express shipping rates.
                Changes apply immediately at checkout.
              </p>
            </div>

            {deliverySaveError && (
              <p className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5]">
                {deliverySaveError}
              </p>
            )}

            <div className="rounded-xl border border-[#E05A36]/25 bg-[#E05A36]/5 dark:bg-[#F59E0B]/10 p-4">
              <label
                htmlFor="admin-petrol-price"
                className="block text-xs font-bold uppercase tracking-wider text-[#E05A36] dark:text-[#F59E0B]"
              >
                Current Petrol Price (PKR / Liter) *
              </label>
              <input
                id="admin-petrol-price"
                type="number"
                inputMode="decimal"
                step="0.5"
                min={50}
                max={2000}
                required
                value={petrolPrice}
                onChange={(e) => setPetrolPrice(e.target.value)}
                className="font-mono-num mt-2 w-full min-h-[48px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] px-4 text-lg font-bold text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="admin-fuel-avg"
                  className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  Bike Fuel Average (km / Liter)
                </label>
                <input
                  id="admin-fuel-avg"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  step="1"
                  min={10}
                  max={120}
                  required
                  value={fuelAverage}
                  onChange={(e) => setFuelAverage(e.target.value)}
                  className="font-mono-num mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-rider-margin"
                  className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  Maintenance &amp; Rider Margin (PKR / km)
                </label>
                <input
                  id="admin-rider-margin"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min={0}
                  max={200}
                  required
                  value={riderMargin}
                  onChange={(e) => setRiderMargin(e.target.value)}
                  className="font-mono-num mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-base-fare"
                  className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  Minimum Base Fare (PKR)
                </label>
                <input
                  id="admin-base-fare"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  step="10"
                  min={0}
                  max={2000}
                  required
                  value={baseFare}
                  onChange={(e) => setBaseFare(e.target.value)}
                  className="font-mono-num mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-base-km"
                  className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  Base Distance Covered (km)
                </label>
                <input
                  id="admin-base-km"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min={0}
                  max={20}
                  required
                  value={baseKm}
                  onChange={(e) => setBaseKm(e.target.value)}
                  className="font-mono-num mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-nationwide-fee"
                  className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  All-Pakistan COD Courier Fee (PKR)
                </label>
                <input
                  id="admin-nationwide-fee"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  step="10"
                  min={0}
                  max={10000}
                  required
                  value={nationwideFee}
                  onChange={(e) => setNationwideFee(e.target.value)}
                  className="font-mono-num mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-international-fee"
                  className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                >
                  Worldwide Express Parcel Fee (PKR)
                </label>
                <input
                  id="admin-international-fee"
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  step="100"
                  min={0}
                  max={100000}
                  required
                  value={internationalFee}
                  onChange={(e) => setInternationalFee(e.target.value)}
                  className="font-mono-num mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingDelivery}
              className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta-cta px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>
                {isSavingDelivery
                  ? 'Saving Live Rates...'
                  : 'Save & Apply Delivery Pricing'}
              </span>
            </button>
          </form>

          {/* Live Formula Breakdown Card */}
          <div className="lg:col-span-5 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
              Live Dynamic Rate Preview
            </h3>

            <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#071A1B] p-4 space-y-2.5 text-xs border border-gray-200/80 dark:border-white/10">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-[#FAF9F6]/70">
                  Fuel Cost / km ({previewConfig.current_petrol_price_pkr} ÷{' '}
                  {previewConfig.bike_fuel_average_km_per_liter})
                </span>
                <span className="font-mono-num font-bold text-[#112425] dark:text-[#FAF9F6]">
                  Rs. {preview10Km.fuel_cost_per_km}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-[#FAF9F6]/70">
                  Maintenance &amp; Rider Margin / km
                </span>
                <span className="font-mono-num font-bold text-[#112425] dark:text-[#FAF9F6]">
                  Rs. {previewConfig.maintenance_and_rider_margin_per_km}
                </span>
              </div>
              <div className="flex justify-between border-t border-gray-200 dark:border-white/10 pt-2 font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                <span>Total Per-KM Rate Applied</span>
                <span className="font-mono-num">
                  Rs. {preview10Km.total_per_km_rate} / km
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-semibold text-gray-500 dark:text-[#FAF9F6]/60 uppercase tracking-wider text-[11px]">
                Live Delivery &amp; Courier Tiers (PKR)
              </p>
              <div className="flex justify-between rounded-xl border border-gray-100 dark:border-white/10 px-3.5 py-2.5">
                <span>Within {previewConfig.free_base_distance_km} km (Hub Zone)</span>
                <span className="font-mono-num font-bold text-[#15803D] dark:text-[#4ADE80]">
                  {formatPkr(previewConfig.base_fare_pkr)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl border border-gray-100 dark:border-white/10 px-3.5 py-2.5">
                <span>10 km Local Rider (Nazimabad / F.B Area)</span>
                <span className="font-mono-num font-bold">
                  {formatPkr(preview10Km.total_delivery_fee_pkr)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl border border-gray-100 dark:border-white/10 px-3.5 py-2.5">
                <span>20 km Local Rider (Tariq Rd / Saddar)</span>
                <span className="font-mono-num font-bold">
                  {formatPkr(preview20Km.total_delivery_fee_pkr)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl border border-gray-100 dark:border-white/10 px-3.5 py-2.5">
                <span>26 km Local Rider (Clifton / DHA)</span>
                <span className="font-mono-num font-bold">
                  {formatPkr(preview26Km.total_delivery_fee_pkr)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl border border-green-200/70 dark:border-green-500/25 bg-green-50/70 dark:bg-green-950/30 px-3.5 py-2.5 text-[#15803D] dark:text-[#4ADE80]">
                <span>All-Pakistan COD (Lahore, Islamabad, etc.)</span>
                <span className="font-mono-num font-bold">
                  {formatPkr(previewNationwide.total_delivery_fee_pkr)}
                </span>
              </div>
              <div className="flex justify-between rounded-xl border border-emerald-200/70 dark:border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2.5 text-[#0F3D3E] dark:text-[#5EEAD4]">
                <span>Worldwide Express (UAE, UK, USA, etc.)</span>
                <span className="font-mono-num font-bold">
                  {formatPkr(previewInternational.total_delivery_fee_pkr)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            />

            <motion.div
              initial={{ y: '100%', opacity: 0.7 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              role="dialog"
              aria-modal="true"
              aria-label={formState.id ? 'Edit Product' : 'Add New Product'}
              className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl sm:rounded-3xl"
            >
              <div className="flex items-center justify-between border-b border-gray-200 dark:border-white/10 px-5 py-4">
                <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                  {formState.id ? 'Edit Product & Photo' : 'Add New Product'}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close product editor"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form
                onSubmit={handleSaveProduct}
                className="flex-1 overflow-y-auto p-5 space-y-4"
              >
                <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="h-28 w-36 shrink-0 overflow-hidden rounded-xl border border-gray-200 dark:border-white/10 bg-white">
                      <ProductVisual
                        image={formState.image}
                        title={formState.title || 'Product Preview'}
                        fit="contain"
                      />
                    </div>
                    <div className="flex-1 space-y-2.5">
                      <label className="min-h-[44px] inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-luxury px-4 py-2 text-xs font-semibold text-white hover:opacity-95">
                        <ImagePlus className="h-4 w-4" />
                        <span>
                          {isProcessingPhoto
                            ? 'Processing Photo...'
                            : 'Upload Real Product Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="sr-only"
                        />
                      </label>
                      <input
                        type="url"
                        value={
                          formState.image.startsWith('data:')
                            ? ''
                            : formState.image
                        }
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            image: e.target.value,
                          }))
                        }
                        placeholder="Or paste image URL (/assets/... or https://...)"
                        className="w-full min-h-[40px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3 text-xs text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g. Vacuum Thermal Flask – 1.0L"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                      Category
                    </label>
                    <select
                      value={formState.category}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          category: e.target.value as ProductCategory,
                        }))
                      }
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                    >
                      {CATEGORIES_ONLY.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                      Stock Status
                    </label>
                    <select
                      value={formState.stockStatus}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          stockStatus: e.target.value as StockStatus,
                        }))
                      }
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                    >
                      <option value="In Stock">In Stock</option>
                      <option value="Out of Stock">Out of Stock</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                      Selling Price (PKR) *
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      min={1}
                      required
                      value={formState.pricePkr}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          pricePkr: e.target.value,
                        }))
                      }
                      placeholder="3450"
                      className="font-mono-num mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                      Compare Price (PKR)
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      min={0}
                      value={formState.comparePricePkr}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          comparePricePkr: e.target.value,
                        }))
                      }
                      placeholder="4100"
                      className="font-mono-num mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                    Specification / Size Summary
                  </label>
                  <input
                    type="text"
                    value={formState.capacityOrSpec}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        capacityOrSpec: e.target.value,
                      }))
                    }
                    placeholder="e.g. 1.0L · Glass Refill · 24h Retention"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={formState.description}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Material quality, capacity, care notes..."
                    className="mt-1.5 w-full rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] p-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="min-h-[46px] flex-1 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] text-sm font-semibold text-gray-700 dark:text-[#FAF9F6]/80 hover:bg-gray-50 dark:hover:bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[46px] flex-1 rounded-xl bg-terracotta-cta text-sm font-semibold text-white shadow-sm hover:brightness-105"
                  >
                    {formState.id ? 'Save Changes' : 'Publish to Store'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Set / Update Custom Admin Passcode Modal */}
      <AnimatePresence>
        {isPasscodeModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsPasscodeModalOpen(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            />

            <motion.div
              initial={{ y: '100%', opacity: 0.7 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              role="dialog"
              aria-modal="true"
              aria-label="Set Custom Admin Passcode"
              className="relative z-10 w-full max-w-md overflow-hidden rounded-t-3xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl sm:rounded-3xl"
            >
              <div className="flex items-center justify-between border-b border-gray-200 dark:border-white/10 px-5 py-4">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#E05A36] dark:text-[#F59E0B]" />
                  <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                    {usesCustomPasscode
                      ? 'Change Admin Passcode'
                      : 'Set Your Admin Passcode'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPasscodeModalOpen(false)}
                  aria-label="Close passcode dialog"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveCustomPasscode} className="p-5 space-y-4">
                <p className="text-xs leading-relaxed text-gray-500 dark:text-[#FAF9F6]/65">
                  Choose a memorable passcode (4–64 characters). Once saved, you
                  can unlock /admin using this passcode anytime.
                </p>

                <div>
                  <label
                    htmlFor="custom-admin-passcode"
                    className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                  >
                    New Passcode *
                  </label>
                  <input
                    id="custom-admin-passcode"
                    type="password"
                    required
                    minLength={4}
                    maxLength={64}
                    autoComplete="new-password"
                    value={newCustomPasscode}
                    onChange={(e) => setNewCustomPasscode(e.target.value)}
                    placeholder="Enter at least 4 characters"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-admin-passcode-confirm"
                    className="block text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
                  >
                    Confirm New Passcode *
                  </label>
                  <input
                    id="custom-admin-passcode-confirm"
                    type="password"
                    required
                    minLength={4}
                    maxLength={64}
                    autoComplete="new-password"
                    value={confirmCustomPasscode}
                    onChange={(e) => setConfirmCustomPasscode(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>

                {passcodeUpdateError && (
                  <p className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5]">
                    {passcodeUpdateError}
                  </p>
                )}

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsPasscodeModalOpen(false)}
                    className="min-h-[46px] flex-1 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] text-sm font-semibold text-gray-700 dark:text-[#FAF9F6]/80 hover:bg-gray-50 dark:hover:bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingPasscode}
                    className="min-h-[46px] flex-1 rounded-xl bg-terracotta-cta text-sm font-semibold text-white shadow-sm hover:brightness-105 disabled:opacity-60"
                  >
                    {isUpdatingPasscode ? 'Saving...' : 'Save Passcode'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
};
