import type { CartItem, Coupon, OrderStatus, UserRole } from '../types';

export interface BdDistrict {
  name: string;
  nameBn: string;
  areas: string[];
}

export const BD_DISTRICTS: BdDistrict[] = [
  {
    name: 'Dhaka',
    nameBn: 'ঢাকা',
    areas: [
      'Banani',
      'Gulshan 1',
      'Gulshan 2',
      'Dhanmondi',
      'Uttara',
      'Mirpur 10',
      'Mohammadpur',
      'Bashundhara R/A',
      'Old Dhaka',
      'Motijheel',
      'Baily Road',
    ],
  },
  {
    name: 'Chattogram',
    nameBn: 'চট্টগ্রাম',
    areas: ['GEC Circle', 'Agrabad', 'Nasirabad', 'Panchlaish', 'Khulshi', 'Chawkbazar'],
  },
  {
    name: 'Sylhet',
    nameBn: 'সিলেট',
    areas: ['Zindabazar', 'Amberkhana', 'Shahjalal Upashahar', 'Subidbazar'],
  },
  {
    name: 'Rajshahi',
    nameBn: 'রাজশাহী',
    areas: ['Shaheb Bazar', 'Padma Residential', 'Talaimari', 'Uposhohor'],
  },
  {
    name: 'Khulna',
    nameBn: 'খুলনা',
    areas: ['Shib Bari', 'Sonadanga', 'Khalishpur', 'Boyra'],
  },
  {
    name: 'Cumilla',
    nameBn: 'কুমিল্লা',
    areas: ['Kandirpar', 'Tomchom Bridge', 'Ranir Bazar'],
  },
  {
    name: 'Gazipur',
    nameBn: 'গাজীপুর',
    areas: ['Tongi', 'Joydebpur', 'Board Bazar'],
  },
  {
    name: 'Narayanganj',
    nameBn: 'নারায়ণগঞ্জ',
    areas: ['Chashara', 'Signboard', 'Fatullah'],
  },
];

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
];

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${safe.toLocaleString('en-US')}`;
}

export function validateBdPhone(rawPhone: string): { valid: boolean; normalized: string; error?: string } {
  const cleaned = rawPhone.replace(/[\s\-()]/g, '');
  const regex = /^(\+?88)?01[3-9][0-9]{8}$/;
  if (!regex.test(cleaned)) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'Enter a valid 11-digit Bangladesh mobile number (e.g., 01712345678).',
    };
  }
  const normalized = cleaned.startsWith('+88')
    ? cleaned.slice(3)
    : cleaned.startsWith('88')
      ? cleaned.slice(2)
      : cleaned;
  return { valid: true, normalized };
}

export function sanitizeDocId(input: string): string {
  const cleaned = input.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return (cleaned || `id_${Date.now()}`).slice(0, 128);
}

export interface CartTotals {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  itemCount: number;
  freeDeliveryQualified: boolean;
  couponError?: string;
}

export function calculateCartTotals(
  items: Pick<CartItem, 'unitPrice' | 'quantity'>[],
  baseDeliveryFee: number,
  freeDeliveryThreshold: number,
  coupon?: Coupon | null,
): CartTotals {
  const subtotal = items.reduce((sum, item) => {
    const price = Math.max(0, Number(item.unitPrice) || 0);
    const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
    return sum + price * qty;
  }, 0);

  const itemCount = items.reduce((sum, item) => sum + Math.max(0, Math.floor(Number(item.quantity) || 0)), 0);

  if (subtotal <= 0 || itemCount === 0) {
    return {
      subtotal: 0,
      deliveryFee: 0,
      discount: 0,
      total: 0,
      itemCount: 0,
      freeDeliveryQualified: false,
    };
  }

  const freeDeliveryQualified = freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold;
  const deliveryFee = freeDeliveryQualified ? 0 : Math.max(0, baseDeliveryFee);

  let discount = 0;
  let couponError: string | undefined;

  if (coupon) {
    if (!coupon.isActive) {
      couponError = 'This coupon is currently inactive.';
    } else if (subtotal < coupon.minOrder) {
      couponError = `Minimum order of ${formatBDT(coupon.minOrder)} required for ${coupon.code}.`;
    } else if (coupon.discountType === 'flat') {
      discount = Math.min(subtotal, Math.max(0, coupon.discountValue));
    } else {
      const rawPct = Math.round((subtotal * Math.max(0, coupon.discountValue)) / 100);
      const capped = coupon.maxDiscount && coupon.maxDiscount > 0 ? Math.min(rawPct, coupon.maxDiscount) : rawPct;
      discount = Math.min(subtotal, capped);
    }
  }

  const total = Math.max(0, subtotal + deliveryFee - discount);
  return {
    subtotal,
    deliveryFee,
    discount,
    total,
    itemCount,
    freeDeliveryQualified,
    couponError,
  };
}

export function canCustomerCancelOrder(status: OrderStatus): boolean {
  return status === 'Order Placed' || status === 'Order Confirmed';
}

export function getAllowedNextStatuses(current: OrderStatus, role: UserRole): OrderStatus[] {
  if (current === 'Delivered' || current === 'Cancelled') {
    return role === 'admin' ? ORDER_TIMELINE_STEPS.filter((s) => s !== current) : [];
  }

  if (role === 'customer') {
    return canCustomerCancelOrder(current) ? ['Cancelled'] : [];
  }

  if (role === 'owner') {
    const map: Record<OrderStatus, OrderStatus[]> = {
      'Order Placed': ['Order Confirmed', 'Cancelled'],
      'Order Confirmed': ['Preparing', 'Cancelled'],
      Preparing: ['Ready for Pickup', 'Cancelled'],
      'Ready for Pickup': [],
      'Out for Delivery': [],
      Delivered: [],
      Cancelled: [],
    };
    return map[current] ?? [];
  }

  if (role === 'delivery') {
    if (current === 'Ready for Pickup') return ['Out for Delivery'];
    if (current === 'Out for Delivery') return ['Delivered'];
    return [];
  }

  // admin
  return ORDER_TIMELINE_STEPS.filter((s) => s !== current).concat(['Cancelled']);
}

export function calculateUnitPriceWithOptions(
  basePrice: number,
  sizePriceDelta = 0,
  toppingPrices: number[] = [],
): number {
  const toppingsSum = toppingPrices.reduce((acc, p) => acc + Math.max(0, p), 0);
  return Math.max(0, Math.round(basePrice + sizePriceDelta + toppingsSum));
}
