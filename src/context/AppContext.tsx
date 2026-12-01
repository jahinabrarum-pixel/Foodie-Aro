import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_FOODS,
  SEED_RESTAURANTS,
  SEED_REVIEWS,
  SEED_SETTINGS,
} from '../data/seedCatalog';
import { auth, googleProvider } from '../lib/firebase';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  clearCartDocs,
  ensureUserProfile,
  markNotificationReadDoc,
  seedFirestoreCatalog,
  subscribeCategories,
  subscribeCoupons,
  subscribeFoods,
  subscribeOrdersForRole,
  subscribeRestaurants,
  subscribeReviews,
  subscribeSettings,
  subscribeUserAddresses,
  subscribeUserCartItems,
  subscribeUserFavorites,
  subscribeUserNotifications,
  toggleFavoriteDoc,
  updateCartItemQuantityDoc,
  upsertCartItemDoc,
} from '../lib/firestoreService';
import type {
  CartItem,
  Category,
  Coupon,
  Favorite,
  FoodItem,
  LanguageCode,
  NotificationItem,
  Order,
  Restaurant,
  Review,
  ToastMessage,
  UserAddress,
  UserProfile,
  UserRole,
  WebsiteSettings,
} from '../types';
import { calculateCartTotals, sanitizeDocId, type CartTotals } from '../utils/commerce';

interface AppContextValue {
  // Navigation
  route: string;
  navigate: (to: string) => void;

  // Localization & Location
  lang: LanguageCode;
  setLang: (l: LanguageCode) => void;
  selectedDistrict: string;
  selectedArea: string;
  setLocation: (district: string, area: string) => void;

  // Auth
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  authReady: boolean;
  emailVerified: boolean;
  role: UserRole;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (name: string, email: string, password: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshVerification: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  logout: () => Promise<void>;

  // Catalog (Real-time Firestore + deterministic initial catalog)
  restaurants: Restaurant[];
  categories: Category[];
  foods: FoodItem[];
  coupons: Coupon[];
  reviews: Review[];
  settings: WebsiteSettings;
  catalogLoading: boolean;
  isCatalogSeeded: boolean;

  // User data
  addresses: UserAddress[];
  favorites: Favorite[];
  notifications: NotificationItem[];
  orders: Order[];
  markNotificationRead: (id: string) => Promise<void>;
  toggleFavorite: (fav: Omit<Favorite, 'id' | 'userId'>) => Promise<void>;
  isFavorited: (targetType: 'restaurant' | 'food', targetId: string) => boolean;

  // Persistent Cart
  cartItems: CartItem[];
  cartRestaurant: Restaurant | null;
  appliedCoupon: Coupon | null;
  cartTotals: CartTotals;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'id' | 'createdAt'>) => Promise<void>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  updateCartItemDetails: (itemId: string, patch: Partial<CartItem>) => Promise<void>;
  clearCart: () => Promise<void>;
  applyCouponCode: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search || '/');
  const [lang, setLangState] = useState<LanguageCode>(() => {
    try {
      return window.localStorage.getItem('foodie_aro_lang') === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });
  const [selectedDistrict, setSelectedDistrict] = useState<string>(() => {
    try {
      return window.localStorage.getItem('foodie_aro_district') || 'Dhaka';
    } catch {
      return 'Dhaka';
    }
  });
  const [selectedArea, setSelectedArea] = useState<string>(() => {
    try {
      return window.localStorage.getItem('foodie_aro_area') || 'Banani';
    } catch {
      return 'Banani';
    }
  });

  const setLang = useCallback((l: LanguageCode) => {
    setLangState(l);
    try {
      window.localStorage.setItem('foodie_aro_lang', l);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const [dbRestaurants, setDbRestaurants] = useState<Restaurant[]>([]);
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [dbFoods, setDbFoods] = useState<FoodItem[]>([]);
  const [dbCoupons, setDbCoupons] = useState<Coupon[]>([]);
  const [dbReviews, setDbReviews] = useState<Review[]>([]);
  const [dbSettings, setDbSettings] = useState<WebsiteSettings | null>(null);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);

  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [guestCart, setGuestCart] = useState<CartItem[]>(() => {
    try {
      const raw = window.localStorage.getItem('foodie_aro_guest_cart');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [dbCart, setDbCart] = useState<CartItem[]>([]);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('foodie_aro_coupon') || null;
    } catch {
      return null;
    }
  });
  const [isCartOpen, setCartOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem('foodie_aro_guest_cart', JSON.stringify(guestCart));
    } catch {
      // Ignore storage restrictions
    }
  }, [guestCart]);

  useEffect(() => {
    try {
      if (appliedCouponCode) {
        window.localStorage.setItem('foodie_aro_coupon', appliedCouponCode);
      } else {
        window.localStorage.removeItem('foodie_aro_coupon');
      }
    } catch {
      // Ignore storage restrictions
    }
  }, [appliedCouponCode]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    [],
  );

  // History navigation
  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname + window.location.search || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setLocation = useCallback((district: string, area: string) => {
    setSelectedDistrict(district);
    setSelectedArea(area);
    try {
      window.localStorage.setItem('foodie_aro_district', district);
      window.localStorage.setItem('foodie_aro_area', area);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  // Subscribe to public catalog
  useEffect(() => {
    let resolvedCount = 0;
    const markLoaded = () => {
      resolvedCount += 1;
      if (resolvedCount >= 3) setCatalogLoading(false);
    };

    const unsubR = subscribeRestaurants((rows) => {
      setDbRestaurants(rows);
      markLoaded();
    });
    const unsubC = subscribeCategories((rows) => {
      setDbCategories(rows);
      markLoaded();
    });
    const unsubF = subscribeFoods((rows) => {
      setDbFoods(rows);
      markLoaded();
    });
    const unsubCp = subscribeCoupons(setDbCoupons);
    const unsubRv = subscribeReviews(setDbReviews);
    const unsubSt = subscribeSettings(setDbSettings);

    const timer = setTimeout(() => setCatalogLoading(false), 1800);
    return () => {
      clearTimeout(timer);
      unsubR();
      unsubC();
      unsubF();
      unsubCp();
      unsubRv();
      unsubSt();
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.email) {
        try {
          if (user.emailVerified) {
            const profile = await ensureUserProfile({
              uid: user.uid,
              email: user.email,
              displayName: user.displayName || user.email.split('@')[0],
              photoUrl: user.photoURL || '',
            });
            setUserProfile(profile);
            if (profile.defaultDistrict && profile.defaultArea) {
              setSelectedDistrict(profile.defaultDistrict);
              setSelectedArea(profile.defaultArea);
            }
            // Auto-seed Firestore catalog on first verified admin sign-in
            if (user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
              await seedFirestoreCatalog(false);
            }
          } else {
            setUserProfile({
              uid: user.uid,
              displayName: user.displayName || user.email.split('@')[0],
              email: user.email,
              role: 'customer',
              isActive: true,
            });
          }
        } catch (err) {
          console.error('Profile sync failed:', err);
        }
      } else {
        setUserProfile(null);
        setAddresses([]);
        setFavorites([]);
        setNotifications([]);
        setOrders([]);
        setDbCart([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const emailVerified = Boolean(firebaseUser?.emailVerified);
  const role: UserRole = useMemo(() => {
    if (firebaseUser?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && firebaseUser.emailVerified) {
      return 'admin';
    }
    return userProfile?.role ?? 'customer';
  }, [firebaseUser, userProfile]);

  // User-scoped Firestore subscriptions
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    const unsubAddr = subscribeUserAddresses(uid, setAddresses);
    const unsubFav = subscribeUserFavorites(uid, setFavorites);
    const unsubCart = subscribeUserCartItems(uid, setDbCart);
    const unsubNotif = subscribeUserNotifications(uid, setNotifications);
    const unsubOrders = subscribeOrdersForRole(uid, role, setOrders);

    return () => {
      unsubAddr();
      unsubFav();
      unsubCart();
      unsubNotif();
      unsubOrders();
    };
  }, [authReady, firebaseUser, role]);

  // Merge guest cart into Firestore once signed in & verified
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || guestCart.length === 0) return;
    const toSync = [...guestCart];
    setGuestCart([]);
    void Promise.all(toSync.map((item) => upsertCartItemDoc(firebaseUser.uid, item)));
  }, [firebaseUser, guestCart]);

  // Active catalog (Firestore live data when seeded, otherwise initial Bangladesh showcase)
  const isCatalogSeeded = dbRestaurants.length > 0 && dbFoods.length > 0;
  const restaurants = dbRestaurants.length > 0 ? dbRestaurants : SEED_RESTAURANTS;
  const categories = dbCategories.length > 0 ? dbCategories : SEED_CATEGORIES;
  const foods = dbFoods.length > 0 ? dbFoods : SEED_FOODS;
  const coupons = dbCoupons.length > 0 ? dbCoupons : SEED_COUPONS;
  const reviews = dbReviews.length > 0 ? dbReviews : SEED_REVIEWS;
  const settings = dbSettings ?? SEED_SETTINGS;

  // Active cart items
  const cartItems = firebaseUser && firebaseUser.emailVerified ? dbCart : guestCart;

  const cartRestaurant = useMemo(() => {
    if (cartItems.length === 0) return null;
    const rid = cartItems[0].restaurantId;
    return restaurants.find((r) => r.id === rid) ?? null;
  }, [cartItems, restaurants]);

  const appliedCoupon = useMemo(() => {
    if (!appliedCouponCode) return null;
    return coupons.find((c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()) ?? null;
  }, [appliedCouponCode, coupons]);

  const cartTotals = useMemo(() => {
    const baseDelivery = cartRestaurant?.deliveryFee ?? settings.defaultDeliveryFee;
    return calculateCartTotals(cartItems, baseDelivery, settings.freeDeliveryThreshold, appliedCoupon);
  }, [cartItems, cartRestaurant, settings, appliedCoupon]);

  const addToCart = useCallback(
    async (incoming: Omit<CartItem, 'id' | 'createdAt'>) => {
      // Enforce single-restaurant cart cleanly
      if (cartItems.length > 0 && cartItems[0].restaurantId !== incoming.restaurantId) {
        if (firebaseUser && firebaseUser.emailVerified) {
          await clearCartDocs(
            firebaseUser.uid,
            cartItems.map((c) => c.id),
          );
        } else {
          setGuestCart([]);
        }
        pushToast(
          'Started fresh bag',
          `Replaced items from ${cartItems[0].restaurantName} with ${incoming.restaurantName}.`,
          'info',
        );
      }

      const variantKey = sanitizeDocId(
        `${incoming.foodId}_${incoming.selectedSize || 'std'}_${incoming.selectedSpice || 'def'}_${(incoming.extraToppings || []).join('_')}`,
      );

      const existing = cartItems.find(
        (c) => c.id === variantKey && c.restaurantId === incoming.restaurantId,
      );

      const itemToSave: CartItem = {
        ...incoming,
        id: variantKey,
        quantity: existing ? Math.min(50, existing.quantity + incoming.quantity) : incoming.quantity,
      };

      if (firebaseUser && firebaseUser.emailVerified) {
        await upsertCartItemDoc(firebaseUser.uid, itemToSave);
      } else {
        setGuestCart((prev) => {
          const filtered = prev.filter((p) => p.id !== variantKey || p.restaurantId !== incoming.restaurantId);
          return [...filtered, itemToSave];
        });
      }

      pushToast('Added to bag', `${incoming.name} × ${incoming.quantity}`);
    },
    [cartItems, firebaseUser, pushToast],
  );

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (firebaseUser && firebaseUser.emailVerified) {
        await updateCartItemQuantityDoc(firebaseUser.uid, itemId, quantity);
      } else {
        setGuestCart((prev) =>
          quantity <= 0
            ? prev.filter((p) => p.id !== itemId)
            : prev.map((p) => (p.id === itemId ? { ...p, quantity: Math.min(50, quantity) } : p)),
        );
      }
    },
    [firebaseUser],
  );

  const updateCartItemDetails = useCallback(
    async (itemId: string, patch: Partial<CartItem>) => {
      const target = cartItems.find((c) => c.id === itemId);
      if (!target) return;
      const updated = { ...target, ...patch };
      if (firebaseUser && firebaseUser.emailVerified) {
        await upsertCartItemDoc(firebaseUser.uid, updated);
      } else {
        setGuestCart((prev) => prev.map((p) => (p.id === itemId ? updated : p)));
      }
    },
    [cartItems, firebaseUser],
  );

  const clearCart = useCallback(async () => {
    if (firebaseUser && firebaseUser.emailVerified) {
      await clearCartDocs(
        firebaseUser.uid,
        cartItems.map((c) => c.id),
      );
    } else {
      setGuestCart([]);
    }
    setAppliedCouponCode(null);
  }, [cartItems, firebaseUser]);

  const applyCouponCode = useCallback(
    (code: string): { ok: boolean; message: string } => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) return { ok: false, message: 'Enter a promo code.' };
      const match = coupons.find((c) => c.code.toUpperCase() === normalized);
      if (!match) {
        return { ok: false, message: `Promo code "${normalized}" not found.` };
      }
      const check = calculateCartTotals(
        cartItems,
        cartRestaurant?.deliveryFee ?? settings.defaultDeliveryFee,
        settings.freeDeliveryThreshold,
        match,
      );
      if (check.couponError) {
        return { ok: false, message: check.couponError };
      }
      setAppliedCouponCode(match.code.toUpperCase());
      return { ok: true, message: `Applied ${match.code}: ${match.title}` };
    },
    [coupons, cartItems, cartRestaurant, settings],
  );

  const removeCoupon = useCallback(() => setAppliedCouponCode(null), []);

  const toggleFavorite = useCallback(
    async (fav: Omit<Favorite, 'id' | 'userId'>) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        pushToast('Sign in required', 'Please sign in with a verified account to save favorites.', 'info');
        navigate('/auth');
        return;
      }
      const exists = favorites.some((f) => f.targetType === fav.targetType && f.targetId === fav.targetId);
      await toggleFavoriteDoc(firebaseUser.uid, fav, exists);
      pushToast(exists ? 'Removed from favorites' : 'Saved to favorites', fav.title, 'info');
    },
    [firebaseUser, favorites, navigate, pushToast],
  );

  const isFavorited = useCallback(
    (targetType: 'restaurant' | 'food', targetId: string) =>
      favorites.some((f) => f.targetType === targetType && f.targetId === targetId),
    [favorites],
  );

  const markNotificationRead = useCallback(async (id: string) => {
    await markNotificationReadDoc(id);
  }, []);

  // Auth actions
  const signInGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    pushToast('Signed in', 'Welcome to Foodie Aro!');
  }, [pushToast]);

  const signInEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      pushToast('Welcome back', 'Signed in successfully.');
    },
    [pushToast],
  );

  const registerEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user);
      pushToast('Account created', 'Verification link sent to your email.', 'info');
    },
    [pushToast],
  );

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    pushToast('Verification sent', 'Please check your inbox and spam folder.', 'info');
  }, [pushToast]);

  const refreshVerification = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const verified = auth.currentUser.emailVerified;
    setFirebaseUser({ ...auth.currentUser } as User);
    if (verified && auth.currentUser.email) {
      const profile = await ensureUserProfile({
        uid: auth.currentUser.uid,
        email: auth.currentUser.email,
        displayName: auth.currentUser.displayName || auth.currentUser.email.split('@')[0],
        photoUrl: auth.currentUser.photoURL || '',
      });
      setUserProfile(profile);
      pushToast('Email verified', 'Your account is now fully verified.');
    }
    return verified;
  }, [pushToast]);

  const sendPasswordReset = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      pushToast('Reset link sent', 'Check your email to reset your password.', 'info');
    },
    [pushToast],
  );

  const changePassword = useCallback(
    async (newPassword: string) => {
      if (!auth.currentUser) throw new Error('Not signed in');
      await updatePassword(auth.currentUser, newPassword);
      pushToast('Password updated', 'Your password has been changed.');
    },
    [pushToast],
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    pushToast('Signed out', 'See you soon on Foodie Aro.', 'info');
    navigate('/');
  }, [navigate, pushToast]);

  const value: AppContextValue = {
    route,
    navigate,
    lang,
    setLang,
    selectedDistrict,
    selectedArea,
    setLocation,
    firebaseUser,
    userProfile,
    authReady,
    emailVerified,
    role,
    signInGoogle,
    signInEmail,
    registerEmail,
    resendVerification,
    refreshVerification,
    sendPasswordReset,
    changePassword,
    logout,
    restaurants,
    categories,
    foods,
    coupons,
    reviews,
    settings,
    catalogLoading,
    isCatalogSeeded,
    addresses,
    favorites,
    notifications,
    orders,
    markNotificationRead,
    toggleFavorite,
    isFavorited,
    cartItems,
    cartRestaurant,
    appliedCoupon,
    cartTotals,
    isCartOpen,
    setCartOpen,
    addToCart,
    updateCartQuantity,
    updateCartItemDetails,
    clearCart,
    applyCouponCode,
    removeCoupon,
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
