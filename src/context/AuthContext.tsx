import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import { CODOrder, OrderStatus } from '../types/store';

export interface CustomerProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  phone?: string;
  defaultArea?: string;
  defaultAddress?: string;
}

export interface AccountOrderRecord extends CODOrder {
  userId: string;
}

export type AccountModalTab = 'account' | 'orders';

interface AuthContextValue {
  user: User | null;
  profile: CustomerProfile | null;
  userOrders: AccountOrderRecord[];
  ordersLoading: boolean;
  ordersError: string;
  refreshUserOrders: () => Promise<void>;
  authLoading: boolean;
  authActionLoading: boolean;
  authError: string;
  clearAuthError: () => void;
  isLoginModalOpen: boolean;
  accountModalTab: AccountModalTab;
  openLoginModal: (tab?: AccountModalTab) => void;
  closeLoginModal: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  saveUserCheckoutProfile: (details: {
    phone?: string;
    defaultArea?: string;
    defaultAddress?: string;
  }) => Promise<void>;
  saveOrderToFirestore: (order: CODOrder) => Promise<void>;
  isAdminUser: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const clampStr = (val: string | null | undefined, max: number): string =>
  (val || '').trim().slice(0, max);

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [userOrders, setUserOrders] = useState<AccountOrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  const [ordersError, setOrdersError] = useState<string>('');
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authActionLoading, setAuthActionLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [accountModalTab, setAccountModalTab] =
    useState<AccountModalTab>('account');

  const syncUserProfile = useCallback(async (firebaseUser: User) => {
    const userPath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);

    const safeDisplayName =
      clampStr(firebaseUser.displayName, 120) || 'OZAAS Customer';
    const safeEmail =
      clampStr(firebaseUser.email, 200) || `${firebaseUser.uid}@ozaas.local`;
    const safePhoto = clampStr(firebaseUser.photoURL, 500);

    let existingSnap;
    try {
      existingSnap = await getDoc(userRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, userPath);
    }

    if (!existingSnap.exists()) {
      const payload: Record<string, unknown> = {
        uid: firebaseUser.uid,
        displayName: safeDisplayName,
        email: safeEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safePhoto) {
        payload.photoURL = safePhoto;
      }

      try {
        await setDoc(userRef, payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, userPath);
      }

      setProfile({
        uid: firebaseUser.uid,
        displayName: safeDisplayName,
        email: safeEmail,
        photoURL: safePhoto || undefined,
      });
    } else {
      const existingData = existingSnap.data() as Record<string, unknown>;
      const updatePayload: Record<string, unknown> = {
        displayName: safeDisplayName,
        email: safeEmail,
        updatedAt: serverTimestamp(),
      };
      if (safePhoto) {
        updatePayload.photoURL = safePhoto;
      }

      try {
        await updateDoc(userRef, updatePayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }

      setProfile({
        uid: firebaseUser.uid,
        displayName: safeDisplayName,
        email: safeEmail,
        photoURL: safePhoto || (existingData.photoURL as string | undefined),
        phone: existingData.phone as string | undefined,
        defaultArea: existingData.defaultArea as string | undefined,
        defaultAddress: existingData.defaultAddress as string | undefined,
      });
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);

      if (!currentUser) {
        setProfile(null);
        setUserOrders([]);
        setOrdersLoading(false);
        setOrdersError('');
        return;
      }

      void syncUserProfile(currentUser).catch((err) => {
        console.error('Failed to sync OZAAS user profile:', err);
      });
    });

    return () => unsubscribe();
  }, [syncUserProfile]);

  const mapOrderSnapshot = useCallback(
    (
      docs: { id: string; data: () => Record<string, unknown> }[],
      uid: string
    ): AccountOrderRecord[] => {
      const list: AccountOrderRecord[] = docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: String(data.id || docSnap.id),
          userId: String(data.userId || uid),
          customerName: String(data.customerName || ''),
          mobileNumber: String(data.mobileNumber || ''),
          karachiArea: String(data.karachiArea || ''),
          streetAddress: String(data.streetAddress || ''),
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          items: Array.isArray(data.items)
            ? (data.items as AccountOrderRecord['items'])
            : [],
          subtotalPkr: Number(data.subtotalPkr || 0),
          deliveryFeePkr: Number(data.deliveryFeePkr || 0),
          totalPkr: Number(data.totalPkr || 0),
          status: (data.status as OrderStatus) || 'Pending',
          createdAt: toIsoString(data.createdAt),
        };
      });

      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      return list;
    },
    []
  );

  // Attach bounded live orders listener strictly when auth is ready and user is signed in
  useEffect(() => {
    if (authLoading || !user) return;

    setOrdersLoading(true);
    setOrdersError('');

    const ordersQuery = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        setUserOrders(mapOrderSnapshot(snapshot.docs, user.uid));
        setOrdersLoading(false);
        setOrdersError('');
      },
      (error) => {
        setOrdersLoading(false);
        setOrdersError('Unable to load your previous orders from Firestore.');
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return () => unsubscribe();
  }, [authLoading, user, mapOrderSnapshot]);

  const refreshUserOrders = useCallback(async () => {
    if (!user) return;
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const ordersQuery = query(
        collection(db, 'orders'),
        where('userId', '==', user.uid),
        limit(50)
      );
      const snapshot = await getDocs(ordersQuery);
      setUserOrders(mapOrderSnapshot(snapshot.docs, user.uid));
      setOrdersLoading(false);
    } catch (error) {
      setOrdersLoading(false);
      setOrdersError('Unable to refresh your previous orders right now.');
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  }, [user, mapOrderSnapshot]);

  const openLoginModal = useCallback((tab: AccountModalTab = 'account') => {
    setAuthError('');
    setAccountModalTab(tab);
    setIsLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setIsLoginModalOpen(false);
    setAuthError('');
  }, []);

  const clearAuthError = useCallback(() => setAuthError(''), []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError('');
    setAuthActionLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      setIsLoginModalOpen(false);
      return result.user;
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Google sign-in popup was closed. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the sign-in popup. Please allow popups for OZAAS and try again.'
        );
      } else {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to sign in with Google right now.'
        );
      }
      return null;
    } finally {
      setAuthActionLoading(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError('');
    setAuthActionLoading(true);
    try {
      await signOut(auth);
      setIsLoginModalOpen(false);
    } finally {
      setAuthActionLoading(false);
    }
  }, []);

  const saveUserCheckoutProfile = useCallback(
    async (details: {
      phone?: string;
      defaultArea?: string;
      defaultAddress?: string;
    }) => {
      if (!user) return;
      const userPath = `users/${user.uid}`;
      const userRef = doc(db, 'users', user.uid);

      const safePhone = clampStr(details.phone, 32);
      const safeArea = clampStr(details.defaultArea, 140);
      const safeAddress = clampStr(details.defaultAddress, 350);

      const updatePayload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (safePhone) updatePayload.phone = safePhone;
      if (safeArea) updatePayload.defaultArea = safeArea;
      if (safeAddress) updatePayload.defaultAddress = safeAddress;

      try {
        await updateDoc(userRef, updatePayload);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                phone: safePhone || prev.phone,
                defaultArea: safeArea || prev.defaultArea,
                defaultAddress: safeAddress || prev.defaultAddress,
              }
            : prev
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    },
    [user]
  );

  const saveOrderToFirestore = useCallback(
    async (order: CODOrder) => {
      if (!user) return;
      const safeOrderId = order.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const orderPath = `orders/${safeOrderId}`;

      const sanitizedItems = order.items.slice(0, 30).map((item) => ({
        productId: clampStr(item.productId, 128) || 'item',
        title: clampStr(item.title, 200) || 'OZAAS Kitchenware',
        pricePkr: Math.max(1, Number(item.pricePkr) || 1),
        quantity: Math.max(1, Math.min(100, Math.round(item.quantity) || 1)),
        image: clampStr(item.image, 500),
      }));

      const subtotal = Math.max(1, Math.round(order.subtotalPkr));
      const deliveryFee = Math.max(0, Math.round(order.deliveryFeePkr));
      const total = subtotal + deliveryFee;

      const payload: Record<string, unknown> = {
        id: safeOrderId,
        userId: user.uid,
        customerName: clampStr(order.customerName, 120) || 'Customer',
        mobileNumber: clampStr(order.mobileNumber, 32) || '03000000000',
        karachiArea: clampStr(order.karachiArea, 140) || 'Karachi',
        streetAddress: clampStr(order.streetAddress, 350) || 'Karachi',
        items: sanitizedItems,
        subtotalPkr: subtotal,
        deliveryFeePkr: deliveryFee,
        totalPkr: total,
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const safeNotes = clampStr(order.notes, 300);
      if (safeNotes) {
        payload.notes = safeNotes;
      }

      try {
        await setDoc(doc(db, 'orders', safeOrderId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, orderPath);
      }
    },
    [user]
  );

  const isAdminUser = Boolean(
    user?.emailVerified &&
      user?.email?.toLowerCase() === 'ozaaspk.com@gmail.com'
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        userOrders,
        ordersLoading,
        ordersError,
        refreshUserOrders,
        authLoading,
        authActionLoading,
        authError,
        clearAuthError,
        isLoginModalOpen,
        accountModalTab,
        openLoginModal,
        closeLoginModal,
        signInWithGoogle,
        signOutUser,
        saveUserCheckoutProfile,
        saveOrderToFirestore,
        isAdminUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
