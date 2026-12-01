export type UserRole = 'customer' | 'owner' | 'delivery' | 'admin';

export type OrderStatus =
  | 'Order Placed'
  | 'Order Confirmed'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type LanguageCode = 'en' | 'bn';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  photoUrl?: string;
  defaultDistrict?: string;
  defaultArea?: string;
  restaurantId?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserAddress {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  district: string;
  area: string;
  streetAddress: string;
  instructions?: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Favorite {
  id: string;
  userId: string;
  targetType: 'restaurant' | 'food';
  targetId: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  createdAt?: unknown;
}

export interface OperatingHour {
  id: string;
  restaurantId: string;
  day: 'Saturday' | 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  openTime: string;
  closeTime: string;
  isClosed: boolean;
}

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  nameBn?: string;
  description: string;
  descriptionBn?: string;
  cuisine: string;
  ownerId: string;
  coverImage?: string;
  logoText?: string;
  rating: number;
  reviewCount: number;
  deliveryTimeMin: number;
  deliveryTimeMax: number;
  deliveryFee: number;
  minOrder: number;
  priceTier: '$' | '$$' | '$$$';
  district: string;
  area: string;
  address?: string;
  phone?: string;
  isOpen: boolean;
  isFeatured?: boolean;
  isRecommended?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  nameBn?: string;
  slug: string;
  iconKey?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: unknown;
}

export interface FoodSize {
  label: string;
  priceDelta: number;
}

export interface FoodTopping {
  label: string;
  price: number;
}

export interface FoodItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  categoryId: string;
  categoryName: string;
  name: string;
  nameBn?: string;
  description: string;
  descriptionBn?: string;
  price: number;
  originalPrice?: number;
  imageUrl?: string;
  sizes?: FoodSize[];
  spiceLevels?: string[];
  toppings?: FoodTopping[];
  isAvailable: boolean;
  isBestSeller?: boolean;
  isTrending?: boolean;
  isSpecialOffer?: boolean;
  rating: number;
  orderCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  id: string;
  foodId: string;
  restaurantId: string;
  restaurantName: string;
  name: string;
  imageUrl?: string;
  unitPrice: number;
  quantity: number;
  selectedSize?: string;
  selectedSpice?: string;
  extraToppings?: string[];
  notes?: string;
  createdAt?: unknown;
}

export interface OrderItem {
  id: string;
  orderId: string;
  foodId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  selectedSize?: string;
  selectedSpice?: string;
  extraToppings?: string[];
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  restaurantId: string;
  restaurantName: string;
  ownerId: string;
  deliveryStaffId?: string;
  deliveryStaffName?: string;
  district: string;
  area: string;
  streetAddress: string;
  deliveryInstructions?: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  couponCode?: string;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  itemCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  customerId: string;
  gateway: PaymentMethod;
  amount: number;
  currency: 'BDT';
  status: PaymentStatus;
  transactionRef?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description?: string;
  discountType: 'flat' | 'percent';
  discountValue: number;
  minOrder: number;
  maxDiscount?: number;
  isActive: boolean;
  createdAt?: unknown;
}

export interface Review {
  id: string;
  restaurantId: string;
  foodId?: string;
  orderId?: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface DeliveryStaffProfile {
  id: string;
  userId: string;
  name: string;
  phone: string;
  vehicleType: 'Bike' | 'Bicycle' | 'Scooter';
  district: string;
  isAvailable: boolean;
  totalDeliveries: number;
  totalEarnings: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'payment' | 'promo';
  orderId?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface WebsiteSettings {
  id: string;
  siteName: string;
  supportPhone?: string;
  supportEmail?: string;
  promoBannerText?: string;
  defaultDeliveryFee: number;
  freeDeliveryThreshold: number;
  updatedAt?: unknown;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info';
}
