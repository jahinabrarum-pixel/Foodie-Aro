import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEFAULT_OPERATING_HOURS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_FOODS,
  SEED_RESTAURANTS,
  SEED_REVIEWS,
  SEED_SETTINGS,
} from '../data/seedCatalog';
import type {
  CartItem,
  Category,
  Coupon,
  DeliveryStaffProfile,
  Favorite,
  FoodItem,
  NotificationItem,
  OperatingHour,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  Restaurant,
  Review,
  UserAddress,
  UserProfile,
  UserRole,
  WebsiteSettings,
} from '../types';
import { sanitizeDocId } from '../utils/commerce';
import { db, handleFirestoreError, OperationType } from './firebase';

export const BOOTSTRAP_ADMIN_EMAIL = 'abrarjahin702@gmail.com';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export async function ensureUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  try {
    const ref = doc(db, 'users', params.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const isAdminUser = params.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
    const role: UserRole = isAdminUser ? 'admin' : 'customer';
    const profile: UserProfile = {
      uid: sanitizeDocId(params.uid),
      displayName: (params.displayName || params.email.split('@')[0] || 'Foodie Aro Guest').slice(0, 100),
      email: params.email.slice(0, 180),
      phone: '',
      role,
      photoUrl: (params.photoUrl || '').slice(0, 500),
      defaultDistrict: 'Dhaka',
      defaultArea: 'Banani',
      isActive: true,
    };
    await setDoc(ref, {
      ...stripUndefined(profile as unknown as Record<string, unknown>),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (isAdminUser) {
      await setDoc(doc(db, 'admins', params.uid), {
        email: params.email,
        createdAt: serverTimestamp(),
      });
    }
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileDoc(
  uid: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'defaultDistrict' | 'defaultArea' | 'photoUrl'>>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...stripUndefined(updates as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateUserRole(uid: string, role: UserRole, isActive: boolean, restaurantId?: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      isActive,
      ...(restaurantId !== undefined ? { restaurantId } : {}),
      updatedAt: serverTimestamp(),
    });
    if (role === 'admin') {
      const userSnap = await getDoc(doc(db, 'users', uid));
      const email = userSnap.exists() ? (userSnap.data().email as string) : '';
      await setDoc(doc(db, 'admins', uid), { email, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Public Catalog Subscriptions ---
export function subscribeRestaurants(onData: (rows: Restaurant[]) => void): Unsubscribe {
  const path = 'restaurants';
  return onSnapshot(
    collection(db, 'restaurants'),
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Restaurant);
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeCategories(onData: (rows: Category[]) => void): Unsubscribe {
  const path = 'categories';
  return onSnapshot(
    query(collection(db, 'categories'), orderBy('sortOrder', 'asc')),
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Category));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeFoods(onData: (rows: FoodItem[]) => void): Unsubscribe {
  const path = 'foods';
  return onSnapshot(
    collection(db, 'foods'),
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FoodItem));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeCoupons(onData: (rows: Coupon[]) => void): Unsubscribe {
  const path = 'coupons';
  return onSnapshot(
    collection(db, 'coupons'),
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Coupon));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeReviews(onData: (rows: Review[]) => void): Unsubscribe {
  const path = 'reviews';
  return onSnapshot(
    collection(db, 'reviews'),
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Review));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeSettings(onData: (settings: WebsiteSettings | null) => void): Unsubscribe {
  const path = 'settings/platform';
  return onSnapshot(
    doc(db, 'settings', 'platform'),
    (snap) => {
      onData(snap.exists() ? ({ id: snap.id, ...snap.data() } as WebsiteSettings) : null);
    },
    (error) => handleFirestoreError(error, OperationType.GET, path),
  );
}

// --- User-Scoped Real-Time Subscriptions ---
export function subscribeUserAddresses(uid: string, onData: (rows: UserAddress[]) => void): Unsubscribe {
  const path = `users/${uid}/addresses`;
  return onSnapshot(
    collection(db, 'users', uid, 'addresses'),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as UserAddress)),
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeUserFavorites(uid: string, onData: (rows: Favorite[]) => void): Unsubscribe {
  const path = `users/${uid}/favorites`;
  return onSnapshot(
    collection(db, 'users', uid, 'favorites'),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Favorite)),
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeUserCartItems(uid: string, onData: (rows: CartItem[]) => void): Unsubscribe {
  const path = `carts/${uid}/items`;
  return onSnapshot(
    collection(db, 'carts', uid, 'items'),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as CartItem)),
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeUserNotifications(uid: string, onData: (rows: NotificationItem[]) => void): Unsubscribe {
  const path = 'notifications';
  return onSnapshot(
    query(collection(db, 'notifications'), where('userId', '==', uid)),
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as NotificationItem)),
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeOrdersForRole(
  uid: string,
  role: UserRole,
  onData: (rows: Order[]) => void,
): Unsubscribe {
  const path = 'orders';
  const q =
    role === 'admin'
      ? collection(db, 'orders')
      : role === 'owner'
        ? query(collection(db, 'orders'), where('ownerId', '==', uid))
        : role === 'delivery'
          ? query(collection(db, 'orders'), where('deliveryStaffId', '==', uid))
          : query(collection(db, 'orders'), where('customerId', '==', uid));

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Order);
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeOrderById(orderId: string, onData: (order: Order | null) => void): Unsubscribe {
  const path = `orders/${orderId}`;
  return onSnapshot(
    doc(db, 'orders', orderId),
    (snap) => onData(snap.exists() ? ({ id: snap.id, ...snap.data() } as Order) : null),
    (error) => handleFirestoreError(error, OperationType.GET, path),
  );
}

export async function fetchOrderItems(orderId: string): Promise<OrderItem[]> {
  const path = `orders/${orderId}/items`;
  try {
    const snap = await getDocs(collection(db, 'orders', orderId, 'items'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as OrderItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Persistent Cart Operations ---
export async function upsertCartItemDoc(uid: string, item: CartItem): Promise<void> {
  const path = `carts/${uid}/items/${item.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'carts', uid),
      {
        userId: uid,
        restaurantId: item.restaurantId,
        restaurantName: item.restaurantName.slice(0, 120),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    batch.set(doc(db, 'carts', uid, 'items', item.id), {
      ...stripUndefined({
        id: item.id,
        foodId: item.foodId,
        restaurantId: item.restaurantId,
        restaurantName: item.restaurantName.slice(0, 120),
        name: item.name.slice(0, 120),
        imageUrl: (item.imageUrl || '').slice(0, 500),
        unitPrice: item.unitPrice,
        quantity: Math.min(50, Math.max(1, item.quantity)),
        selectedSize: item.selectedSize?.slice(0, 60),
        selectedSpice: item.selectedSpice?.slice(0, 60),
        extraToppings: item.extraToppings?.slice(0, 10),
        notes: item.notes?.slice(0, 200),
      }),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCartItemQuantityDoc(uid: string, itemId: string, quantity: number): Promise<void> {
  const path = `carts/${uid}/items/${itemId}`;
  try {
    if (quantity <= 0) {
      await deleteDoc(doc(db, 'carts', uid, 'items', itemId));
      return;
    }
    await updateDoc(doc(db, 'carts', uid, 'items', itemId), {
      quantity: Math.min(50, Math.max(1, quantity)),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function clearCartDocs(uid: string, itemIds: string[]): Promise<void> {
  const path = `carts/${uid}/items`;
  try {
    const batch = writeBatch(db);
    for (const id of itemIds) {
      batch.delete(doc(db, 'carts', uid, 'items', id));
    }
    batch.delete(doc(db, 'carts', uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Address & Favorites ---
export async function saveUserAddressDoc(uid: string, address: Omit<UserAddress, 'userId'>): Promise<void> {
  const path = `users/${uid}/addresses/${address.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'addresses', address.id), {
      ...stripUndefined({
        ...address,
        userId: uid,
        label: address.label.slice(0, 40),
        recipientName: address.recipientName.slice(0, 100),
        streetAddress: address.streetAddress.slice(0, 240),
        instructions: address.instructions?.slice(0, 240),
      }),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserAddressDoc(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleFavoriteDoc(
  uid: string,
  fav: Omit<Favorite, 'id' | 'userId'>,
  currentlyFavorited: boolean,
): Promise<void> {
  const favId = sanitizeDocId(`${fav.targetType}_${fav.targetId}`);
  const path = `users/${uid}/favorites/${favId}`;
  try {
    if (currentlyFavorited) {
      await deleteDoc(doc(db, 'users', uid, 'favorites', favId));
    } else {
      await setDoc(doc(db, 'users', uid, 'favorites', favId), {
        ...stripUndefined({
          id: favId,
          userId: uid,
          targetType: fav.targetType,
          targetId: fav.targetId,
          title: fav.title.slice(0, 140),
          subtitle: fav.subtitle?.slice(0, 180),
          imageUrl: fav.imageUrl?.slice(0, 500),
        }),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Atomic Order Placement ---
export async function createOrderAtomic(params: {
  order: Omit<Order, 'createdAt' | 'updatedAt'>;
  items: CartItem[];
  clearCartItemIds: string[];
}): Promise<void> {
  const { order, items, clearCartItemIds } = params;
  const path = `orders/${order.id}`;
  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'orders', order.id), {
      ...stripUndefined(order as unknown as Record<string, unknown>),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const item of items) {
      const orderItemId = sanitizeDocId(`oi_${item.id}_${item.foodId}`);
      batch.set(doc(db, 'orders', order.id, 'items', orderItemId), {
        ...stripUndefined({
          id: orderItemId,
          orderId: order.id,
          foodId: item.foodId,
          name: item.name.slice(0, 120),
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.unitPrice * item.quantity,
          selectedSize: item.selectedSize,
          selectedSpice: item.selectedSpice,
          extraToppings: item.extraToppings,
        }),
      });
    }

    const paymentId = sanitizeDocId(`pay_${order.id}`);
    batch.set(doc(db, 'payments', paymentId), {
      id: paymentId,
      orderId: order.id,
      customerId: order.customerId,
      gateway: order.paymentMethod,
      amount: order.total,
      currency: 'BDT',
      status: 'pending',
      transactionRef: `FA-${order.orderNumber}`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const notifId = sanitizeDocId(`notif_${order.id}_placed`);
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      userId: order.customerId,
      title: `Order ${order.orderNumber} Placed`,
      message: `Your order from ${order.restaurantName} (${order.total} BDT) has been received.`,
      type: 'order',
      orderId: order.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });

    for (const cid of clearCartItemIds) {
      batch.delete(doc(db, 'carts', order.customerId, 'items', cid));
    }
    if (clearCartItemIds.length > 0) {
      batch.delete(doc(db, 'carts', order.customerId));
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOrderStatusDoc(params: {
  order: Order;
  newStatus: OrderStatus;
  paymentStatus?: PaymentStatus;
}): Promise<void> {
  const { order, newStatus, paymentStatus } = params;
  const path = `orders/${order.id}`;
  try {
    const batch = writeBatch(db);
    const updates: Record<string, unknown> = {
      status: newStatus,
      updatedAt: serverTimestamp(),
    };
    if (paymentStatus) {
      updates.paymentStatus = paymentStatus;
    }
    batch.update(doc(db, 'orders', order.id), updates);

    const notifId = sanitizeDocId(`notif_${order.id}_${newStatus.replace(/\s+/g, '_')}_${Date.now()}`);
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      userId: order.customerId,
      title: `Order ${order.orderNumber}: ${newStatus}`,
      message: `${order.restaurantName} order status updated to "${newStatus}".`,
      type: 'order',
      orderId: order.id,
      isRead: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function assignDeliveryStaffToOrder(
  orderId: string,
  staffUid: string,
  staffName: string,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      deliveryStaffId: staffUid,
      deliveryStaffName: staffName.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Reviews, Notifications & Newsletter ---
export async function createReviewDoc(review: Omit<Review, 'createdAt'>): Promise<void> {
  const path = `reviews/${review.id}`;
  try {
    await setDoc(doc(db, 'reviews', review.id), {
      ...stripUndefined({
        ...review,
        customerName: review.customerName.slice(0, 100),
        comment: review.comment.slice(0, 600),
      }),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationReadDoc(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function subscribeNewsletterDoc(email: string): Promise<void> {
  const id = sanitizeDocId(`sub_${email.toLowerCase()}`);
  const path = `newsletterSubscribers/${id}`;
  try {
    await setDoc(doc(db, 'newsletterSubscribers', id), {
      id,
      email: email.trim().toLowerCase().slice(0, 180),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Admin & Restaurant Owner Management ---
export async function saveRestaurantDoc(restaurant: Restaurant, isNew: boolean): Promise<void> {
  const path = `restaurants/${restaurant.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'restaurants', restaurant.id), {
        ...stripUndefined(restaurant as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'restaurants', restaurant.id), {
        ...stripUndefined({
          name: restaurant.name,
          nameBn: restaurant.nameBn,
          description: restaurant.description,
          descriptionBn: restaurant.descriptionBn,
          cuisine: restaurant.cuisine,
          deliveryTimeMin: restaurant.deliveryTimeMin,
          deliveryTimeMax: restaurant.deliveryTimeMax,
          deliveryFee: restaurant.deliveryFee,
          minOrder: restaurant.minOrder,
          priceTier: restaurant.priceTier,
          district: restaurant.district,
          area: restaurant.area,
          address: restaurant.address,
          phone: restaurant.phone,
          isOpen: restaurant.isOpen,
          isFeatured: restaurant.isFeatured,
          isRecommended: restaurant.isRecommended,
          coverImage: restaurant.coverImage,
          ownerId: restaurant.ownerId,
        }),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteRestaurantDoc(restaurantId: string): Promise<void> {
  const path = `restaurants/${restaurantId}`;
  try {
    await deleteDoc(doc(db, 'restaurants', restaurantId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveFoodDoc(food: FoodItem, isNew: boolean): Promise<void> {
  const path = `foods/${food.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'foods', food.id), {
        ...stripUndefined(food as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'foods', food.id), {
        ...stripUndefined({
          name: food.name,
          nameBn: food.nameBn,
          description: food.description,
          descriptionBn: food.descriptionBn,
          categoryId: food.categoryId,
          categoryName: food.categoryName,
          price: food.price,
          originalPrice: food.originalPrice,
          imageUrl: food.imageUrl,
          sizes: food.sizes,
          spiceLevels: food.spiceLevels,
          toppings: food.toppings,
          isAvailable: food.isAvailable,
          isBestSeller: food.isBestSeller,
          isTrending: food.isTrending,
          isSpecialOffer: food.isSpecialOffer,
        }),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteFoodDoc(foodId: string): Promise<void> {
  const path = `foods/${foodId}`;
  try {
    await deleteDoc(doc(db, 'foods', foodId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCategoryDoc(category: Category, isNew: boolean): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', category.id), {
        ...stripUndefined(category as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'categories', category.id), {
        ...stripUndefined({
          name: category.name,
          nameBn: category.nameBn,
          slug: category.slug,
          iconKey: category.iconKey,
          sortOrder: category.sortOrder,
          isActive: category.isActive,
        }),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCategoryDoc(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCouponDoc(coupon: Coupon, isNew: boolean): Promise<void> {
  const path = `coupons/${coupon.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'coupons', coupon.id), {
        ...stripUndefined(coupon as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'coupons', coupon.id), {
        ...stripUndefined({
          code: coupon.code,
          title: coupon.title,
          description: coupon.description,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          minOrder: coupon.minOrder,
          maxDiscount: coupon.maxDiscount,
          isActive: coupon.isActive,
        }),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCouponDoc(couponId: string): Promise<void> {
  const path = `coupons/${couponId}`;
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveOperatingHoursDoc(restaurantId: string, hours: OperatingHour[]): Promise<void> {
  const path = `restaurants/${restaurantId}/operatingHours`;
  try {
    const batch = writeBatch(db);
    for (const h of hours) {
      batch.set(doc(db, 'restaurants', restaurantId, 'operatingHours', h.id), {
        ...h,
        restaurantId,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchOperatingHours(restaurantId: string): Promise<OperatingHour[]> {
  const path = `restaurants/${restaurantId}/operatingHours`;
  try {
    const snap = await getDocs(collection(db, 'restaurants', restaurantId, 'operatingHours'));
    return snap.docs.map((d) => d.data() as OperatingHour);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSettingsDoc(settings: WebsiteSettings): Promise<void> {
  const path = `settings/${settings.id}`;
  try {
    await setDoc(doc(db, 'settings', settings.id), {
      ...stripUndefined(settings as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveDeliveryStaffDoc(staff: DeliveryStaffProfile, isNew: boolean): Promise<void> {
  const path = `deliveryStaff/${staff.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'deliveryStaff', staff.id), {
        ...stripUndefined(staff as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'deliveryStaff', staff.id), {
        ...stripUndefined({
          name: staff.name,
          phone: staff.phone,
          vehicleType: staff.vehicleType,
          district: staff.district,
          isAvailable: staff.isAvailable,
          totalDeliveries: staff.totalDeliveries,
          totalEarnings: staff.totalEarnings,
        }),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

// --- Admin Collection Fetchers ---
export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllPaymentsAdmin(): Promise<PaymentRecord[]> {
  const path = 'payments';
  try {
    const snap = await getDocs(collection(db, 'payments'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as PaymentRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllDeliveryStaffAdmin(): Promise<DeliveryStaffProfile[]> {
  const path = 'deliveryStaff';
  try {
    const snap = await getDocs(collection(db, 'deliveryStaff'));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as DeliveryStaffProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updatePaymentStatusAdmin(
  paymentId: string,
  orderId: string,
  status: PaymentStatus,
  fallbackOrder?: Pick<Order, 'customerId' | 'total' | 'orderNumber'>,
): Promise<void> {
  const path = `payments/${paymentId}`;
  try {
    const payRef = doc(db, 'payments', paymentId);
    const paySnap = await getDoc(payRef);
    const batch = writeBatch(db);
    if (paySnap.exists()) {
      batch.update(payRef, { status, updatedAt: serverTimestamp() });
    } else if (fallbackOrder) {
      batch.set(payRef, {
        id: paymentId,
        orderId,
        customerId: fallbackOrder.customerId,
        gateway: 'cod',
        amount: fallbackOrder.total,
        currency: 'BDT',
        status,
        transactionRef: `FA-${fallbackOrder.orderNumber}`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'orders', orderId), { paymentStatus: status, updatedAt: serverTimestamp() });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Idempotent Admin Database Seed ---
export async function seedFirestoreCatalog(force = false): Promise<boolean> {
  const path = 'settings/platform';
  try {
    if (!force) {
      const existing = await getDoc(doc(db, 'settings', 'platform'));
      if (existing.exists()) return false;
    }

    const [catSnap, restSnap, foodSnap, couponSnap, revSnap] = await Promise.all([
      getDocs(collection(db, 'categories')),
      getDocs(collection(db, 'restaurants')),
      getDocs(collection(db, 'foods')),
      getDocs(collection(db, 'coupons')),
      getDocs(collection(db, 'reviews')),
    ]);

    const existingCats = new Set(catSnap.docs.map((d) => d.id));
    const existingRests = new Set(restSnap.docs.map((d) => d.id));
    const existingFoods = new Set(foodSnap.docs.map((d) => d.id));
    const existingCoupons = new Set(couponSnap.docs.map((d) => d.id));
    const existingReviews = new Set(revSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);

    for (const cat of SEED_CATEGORIES) {
      const ref = doc(db, 'categories', cat.id);
      if (existingCats.has(cat.id)) {
        batch.update(ref, { ...stripUndefined(cat as unknown as Record<string, unknown>) });
      } else {
        batch.set(ref, {
          ...cat,
          createdAt: serverTimestamp(),
        });
      }
    }

    for (const rest of SEED_RESTAURANTS) {
      const ref = doc(db, 'restaurants', rest.id);
      const payload = stripUndefined(rest as unknown as Record<string, unknown>);
      if (existingRests.has(rest.id)) {
        batch.update(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const h of DEFAULT_OPERATING_HOURS) {
        batch.set(doc(db, 'restaurants', rest.id, 'operatingHours', h.id), {
          ...h,
          restaurantId: rest.id,
        });
      }
    }

    for (const food of SEED_FOODS) {
      const ref = doc(db, 'foods', food.id);
      const payload = stripUndefined(food as unknown as Record<string, unknown>);
      if (existingFoods.has(food.id)) {
        batch.update(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const coupon of SEED_COUPONS) {
      const ref = doc(db, 'coupons', coupon.id);
      const payload = stripUndefined(coupon as unknown as Record<string, unknown>);
      if (existingCoupons.has(coupon.id)) {
        batch.update(ref, payload);
      } else {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
    }

    for (const rev of SEED_REVIEWS) {
      const ref = doc(db, 'reviews', rev.id);
      const payload = stripUndefined(rev as unknown as Record<string, unknown>);
      if (existingReviews.has(rev.id)) {
        const { createdAt: _ignored, ...updateFields } = payload;
        batch.update(ref, updateFields);
      } else {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
    }

    batch.set(doc(db, 'settings', 'platform'), {
      ...SEED_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
