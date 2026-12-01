import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Database,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { RevenueAndStatusCharts } from '../components/AnalyticsCharts';
import { useApp } from '../context/AppContext';
import { IMG_BURGER, IMG_CHICKEN, IMG_KACCHI, IMG_PIZZA, IMG_BHORTA } from '../data/seedCatalog';
import {
  adminUpdateUserRole,
  assignDeliveryStaffToOrder,
  deleteCategoryDoc,
  deleteCouponDoc,
  deleteFoodDoc,
  deleteRestaurantDoc,
  fetchAllDeliveryStaffAdmin,
  fetchAllPaymentsAdmin,
  fetchAllUsersAdmin,
  saveCategoryDoc,
  saveCouponDoc,
  saveDeliveryStaffDoc,
  saveFoodDoc,
  saveRestaurantDoc,
  saveSettingsDoc,
  seedFirestoreCatalog,
  updateOrderStatusDoc,
  updatePaymentStatusAdmin,
} from '../lib/firestoreService';
import type {
  Category,
  Coupon,
  DeliveryStaffProfile,
  FoodItem,
  OrderStatus,
  PaymentRecord,
  Restaurant,
  UserProfile,
  UserRole,
  WebsiteSettings,
} from '../types';
import { BD_DISTRICTS, formatBDT, ORDER_TIMELINE_STEPS, sanitizeDocId } from '../utils/commerce';

type AdminTab =
  | 'overview'
  | 'users'
  | 'restaurants'
  | 'foods'
  | 'categories'
  | 'orders'
  | 'payments'
  | 'coupons'
  | 'reviews'
  | 'delivery'
  | 'settings';

export const AdminDashboardPage: React.FC = () => {
  const {
    firebaseUser,
    role,
    restaurants,
    categories,
    foods,
    orders,
    coupons,
    reviews,
    settings,
    navigate,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [paymentsList, setPaymentsList] = useState<PaymentRecord[]>([]);
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [staffList, setStaffList] = useState<DeliveryStaffProfile[]>([]);
  const [seeding, setSeeding] = useState(false);

  // Forms state
  const [restName, setRestName] = useState('');
  const [restCuisine, setRestCuisine] = useState('Kacchi & Biryani');
  const [restDistrict, setRestDistrict] = useState('Dhaka');
  const [restArea, setRestArea] = useState('Banani');
  const [restFee, setRestFee] = useState(50);

  const [foodName, setFoodName] = useState('');
  const [foodRestId, setFoodRestId] = useState(restaurants[0]?.id || '');
  const [foodCatId, setFoodCatId] = useState(categories[0]?.id || '');
  const [foodPrice, setFoodPrice] = useState(380);
  const [foodDesc, setFoodDesc] = useState('');
  const [foodImg, setFoodImg] = useState(IMG_KACCHI);

  const [catName, setCatName] = useState('');
  const [catNameBn, setCatNameBn] = useState('');

  const [coupCode, setCoupCode] = useState('');
  const [coupTitle, setCoupTitle] = useState('');
  const [coupType, setCoupType] = useState<'flat' | 'percent'>('flat');
  const [coupVal, setCoupVal] = useState(50);
  const [coupMin, setCoupMin] = useState(300);

  const [staffUid, setStaffUid] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffVehicle, setStaffVehicle] = useState<'Bike' | 'Bicycle' | 'Scooter'>('Bike');

  const [siteSettings, setSiteSettings] = useState<WebsiteSettings>(settings);

  useEffect(() => {
    setSiteSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (role !== 'admin') return;
    fetchAllUsersAdmin().then(setUsersList).catch(() => {});
    fetchAllPaymentsAdmin().then(setPaymentsList).catch(() => {});
    fetchAllDeliveryStaffAdmin().then(setStaffList).catch(() => {});
  }, [role, tab]);

  const kpis = useMemo(() => {
    const totalRevenue = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
    const pendingOrders = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    return {
      totalRevenue,
      totalOrders: orders.length,
      totalCustomers: usersList.filter((u) => u.role === 'customer').length || usersList.length,
      totalRestaurants: restaurants.length,
      pendingOrders,
      completedOrders,
    };
  }, [orders, usersList, restaurants]);

  if (!firebaseUser || role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E1B18] font-display">Admin Authorization Required</h1>
          <p className="text-sm text-[#6B6259]">
            This management console is restricted to verified platform administrators.
          </p>
          <button
            type="button"
            onClick={() => navigate(firebaseUser ? '/account' : '/auth')}
            className="px-6 py-2.5 rounded-full bg-[#1E1B18] hover:bg-black text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {firebaseUser ? 'Return to Account' : 'Sign In as Admin'}
          </button>
        </div>
      </div>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedFirestoreCatalog(true);
      pushToast('Catalog Synced', 'All Bangladesh restaurants, dishes, coupons, and settings are live in Firestore.');
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = sanitizeDocId(`rest_${restName.toLowerCase()}_${Date.now().toString().slice(-4)}`);
    const payload: Restaurant = {
      id,
      slug: id,
      name: restName.trim(),
      description: `${restName.trim()} serving ${restCuisine} in ${restArea}, ${restDistrict}.`,
      cuisine: restCuisine,
      ownerId: firebaseUser.uid,
      coverImage: IMG_KACCHI,
      logoText: restName.trim().slice(0, 2).toUpperCase(),
      rating: 4.8,
      reviewCount: 1,
      deliveryTimeMin: 25,
      deliveryTimeMax: 40,
      deliveryFee: restFee,
      minOrder: 200,
      priceTier: '$$',
      district: restDistrict,
      area: restArea,
      isOpen: true,
      isFeatured: true,
      isRecommended: true,
    };
    await saveRestaurantDoc(payload, true);
    setRestName('');
    pushToast('Restaurant created', payload.name);
  };

  const handleCreateFood = async (e: React.FormEvent) => {
    e.preventDefault();
    const rest = restaurants.find((r) => r.id === (foodRestId || restaurants[0]?.id));
    const cat = categories.find((c) => c.id === (foodCatId || categories[0]?.id));
    if (!rest || !cat) return;
    const id = sanitizeDocId(`food_${foodName.toLowerCase()}_${Date.now().toString().slice(-4)}`);
    const item: FoodItem = {
      id,
      restaurantId: rest.id,
      restaurantName: rest.name,
      categoryId: cat.id,
      categoryName: cat.name,
      name: foodName.trim(),
      description: foodDesc.trim() || `Prepared fresh at ${rest.name}.`,
      price: Number(foodPrice) || 250,
      imageUrl: foodImg,
      isAvailable: true,
      isBestSeller: false,
      isTrending: true,
      rating: 4.8,
      orderCount: 1,
    };
    await saveFoodDoc(item, true);
    setFoodName('');
    setFoodDesc('');
    pushToast('Food item added', item.name);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = sanitizeDocId(`cat_${catName.toLowerCase()}`);
    const cat: Category = {
      id,
      name: catName.trim(),
      nameBn: catNameBn.trim() || undefined,
      slug: id,
      sortOrder: categories.length + 1,
      isActive: true,
    };
    await saveCategoryDoc(cat, true);
    setCatName('');
    setCatNameBn('');
    pushToast('Category saved', cat.name);
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = coupCode.trim().toUpperCase();
    const id = sanitizeDocId(`coupon_${code}`);
    const c: Coupon = {
      id,
      code,
      title: coupTitle.trim() || `${code} Offer`,
      discountType: coupType,
      discountValue: Number(coupVal) || 50,
      minOrder: Number(coupMin) || 0,
      isActive: true,
    };
    await saveCouponDoc(c, true);
    setCoupCode('');
    setCoupTitle('');
    pushToast('Coupon created', code);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = sanitizeDocId(staffUid.trim() || `staff_${Date.now()}`);
    await saveDeliveryStaffDoc(
      {
        id,
        userId: id,
        name: staffName.trim(),
        phone: staffPhone.trim(),
        vehicleType: staffVehicle,
        district: 'Dhaka',
        isAvailable: true,
        totalDeliveries: 0,
        totalEarnings: 0,
      },
      true,
    );
    setStaffUid('');
    setStaffName('');
    setStaffPhone('');
    fetchAllDeliveryStaffAdmin().then(setStaffList).catch(() => {});
    pushToast('Delivery rider saved', staffName);
  };

  const TABS: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'restaurants', label: `Restaurants (${restaurants.length})` },
    { id: 'foods', label: `Foods (${foods.length})` },
    { id: 'categories', label: 'Categories' },
    { id: 'users', label: 'Users' },
    { id: 'payments', label: 'Payments' },
    { id: 'coupons', label: 'Coupons' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'delivery', label: 'Delivery Staff' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-5 sm:space-y-6">
      <div className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-6 shadow-foodi-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#FF6B1A] uppercase tracking-wider">
            Foodie Aro Operations
          </p>
          <h1 className="text-xl sm:text-3xl font-bold text-[#1E1B18] font-display mt-0.5">
            Admin Control Center
          </h1>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={() => void handleSeed()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1E1B18] text-white text-xs font-semibold hover:bg-black transition-colors cursor-pointer"
        >
          <Database className="w-4 h-4" />
          {seeding ? 'Syncing Firestore...' : 'Sync Seed Catalog to Firestore'}
        </button>
      </div>

      {/* Horizontal Scrollable Tab Strip */}
      <div className="flex items-center gap-1.5 bg-[#F6EDE2] p-1.5 rounded-2xl overflow-x-auto no-scrollbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              tab === t.id ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#6B6259] hover:text-[#1E1B18]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Revenue', val: formatBDT(kpis.totalRevenue) },
              { label: 'Total Orders', val: String(kpis.totalOrders) },
              { label: 'Customers', val: String(kpis.totalCustomers) },
              { label: 'Restaurants', val: String(kpis.totalRestaurants) },
              { label: 'Pending Orders', val: String(kpis.pendingOrders) },
              { label: 'Completed', val: String(kpis.completedOrders) },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-[#EFE6DA] rounded-2xl p-4">
                <p className="text-xs text-[#6B6259]">{k.label}</p>
                <p className="text-xl font-bold text-[#1E1B18] font-mono-num mt-1">{k.val}</p>
              </div>
            ))}
          </div>

          <RevenueAndStatusCharts orders={orders} />

          <div className="bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1E1B18] font-display flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#FF6B1A]" />
              Recent Orders & Transactions
            </h2>
            {orders.length === 0 ? (
              <p className="text-sm text-[#6B6259]">No orders recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EFE6DA] text-[#6B6259]">
                      <th className="py-2 pr-4">Order</th>
                      <th className="py-2 pr-4">Customer</th>
                      <th className="py-2 pr-4">Kitchen</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4EFE8]">
                    {orders.slice(0, 8).map((o) => (
                      <tr key={o.id}>
                        <td className="py-2.5 pr-4 font-mono-num font-semibold">{o.orderNumber}</td>
                        <td className="py-2.5 pr-4">{o.customerName}</td>
                        <td className="py-2.5 pr-4">{o.restaurantName}</td>
                        <td className="py-2.5 pr-4 font-semibold text-[#FF6B1A]">{o.status}</td>
                        <td className="py-2.5 text-right font-mono-num font-semibold">{formatBDT(o.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="bg-white border border-[#EFE6DA] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#1E1B18] font-display">Order Management</h2>
          {orders.length === 0 ? (
            <p className="text-sm text-[#6B6259]">No orders placed yet.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="p-4 rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono-num text-[#6B6259]">
                      {o.orderNumber} · Cash on Delivery · Order: <strong>{o.status}</strong> · Payment:{' '}
                      <strong className={o.paymentStatus === 'paid' ? 'text-[#16A34A]' : 'text-amber-700'}>
                        {o.paymentStatus === 'paid' ? 'Paid' : o.paymentStatus}
                      </strong>
                    </p>
                    <p className="text-sm font-bold text-[#1E1B18]">
                      {o.customerName} ({o.customerPhone}) → {o.restaurantName}
                    </p>
                    <p className="text-xs text-[#6B6259]">
                      {o.streetAddress}, {o.area}, {o.district}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num font-bold text-sm mr-2">{formatBDT(o.total)}</span>
                    <select
                      aria-label={`Change status for ${o.orderNumber}`}
                      value={o.status}
                      onChange={(e) =>
                        void updateOrderStatusDoc({
                          order: o,
                          newStatus: e.target.value as OrderStatus,
                        }).then(() => pushToast('Order updated', `${o.orderNumber} → ${e.target.value}`))
                      }
                      className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#EFE6DA] bg-white"
                    >
                      {[...ORDER_TIMELINE_STEPS, 'Cancelled'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={`Payment status for ${o.orderNumber}`}
                      value={o.paymentStatus}
                      onChange={(e) => {
                        const nextPay = e.target.value as PaymentRecord['status'];
                        const payId = sanitizeDocId(`pay_${o.id}`);
                        void updatePaymentStatusAdmin(payId, o.id, nextPay, o).then(() => {
                          fetchAllPaymentsAdmin().then(setPaymentsList).catch(() => {});
                          pushToast('COD Payment updated', `${o.orderNumber} → ${nextPay}`);
                        });
                      }}
                      className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#EFE6DA] bg-white"
                    >
                      <option value="pending">Payment: Pending</option>
                      <option value="paid">Payment: Paid</option>
                      <option value="failed">Payment: Failed</option>
                      <option value="refunded">Payment: Refunded</option>
                    </select>

                    <select
                      aria-label={`Assign delivery rider for ${o.orderNumber}`}
                      value={o.deliveryStaffId || ''}
                      onChange={(e) => {
                        const rider = staffList.find((st) => st.userId === e.target.value);
                        if (rider) {
                          void assignDeliveryStaffToOrder(o.id, rider.userId, rider.name).then(() =>
                            pushToast('Rider assigned', `${rider.name} assigned to ${o.orderNumber}`),
                          );
                        }
                      }}
                      className="px-3 py-1.5 text-xs rounded-xl border border-[#EFE6DA] bg-white"
                    >
                      <option value="">Assign Rider...</option>
                      {staffList.map((st) => (
                        <option key={st.id} value={st.userId}>
                          {st.name} ({st.vehicleType})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'restaurants' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void handleCreateRestaurant(e)} className="lg:col-span-4 bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Add Restaurant</h2>
            <input
              type="text"
              required
              value={restName}
              onChange={(e) => setRestName(e.target.value)}
              placeholder="Restaurant Name"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <input
              type="text"
              required
              value={restCuisine}
              onChange={(e) => setRestCuisine(e.target.value)}
              placeholder="Cuisine"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={restDistrict}
                onChange={(e) => {
                  const d = BD_DISTRICTS.find((x) => x.name === e.target.value) ?? BD_DISTRICTS[0];
                  setRestDistrict(d.name);
                  setRestArea(d.areas[0]);
                }}
                className="px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
              >
                {BD_DISTRICTS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
              <input
                type="text"
                value={restArea}
                onChange={(e) => setRestArea(e.target.value)}
                placeholder="Area"
                className="px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
              />
            </div>
            <input
              type="number"
              min={0}
              value={restFee}
              onChange={(e) => setRestFee(Number(e.target.value))}
              placeholder="Delivery Fee (BDT)"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#FF6B1A] text-white text-xs font-semibold cursor-pointer">
              <Plus className="w-4 h-4" />
              Create Restaurant
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">All Restaurants ({restaurants.length})</h2>
            <div className="divide-y divide-[#F4EFE8]">
              {restaurants.map((r) => (
                <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#1E1B18]">{r.name}</p>
                    <p className="text-xs text-[#6B6259]">{r.cuisine} · {r.area}, {r.district} · Fee {formatBDT(r.deliveryFee)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void saveRestaurantDoc({ ...r, isOpen: !r.isOpen }, false)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        r.isOpen ? 'bg-[#16A34A]/10 text-[#16A34A]' : 'bg-neutral-100 text-[#6B6259]'
                      }`}
                    >
                      {r.isOpen ? 'Open' : 'Closed'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${r.name}`}
                      onClick={() => void deleteRestaurantDoc(r.id)}
                      className="p-1.5 text-[#6B6259] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'foods' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void handleCreateFood(e)} className="lg:col-span-4 bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Add Dish</h2>
            <input
              type="text"
              required
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="Dish Name"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <select
              value={foodRestId || restaurants[0]?.id}
              onChange={(e) => setFoodRestId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            >
              {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <select
              value={foodCatId || categories[0]?.id}
              onChange={(e) => setFoodCatId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            >
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input
              type="number"
              required
              min={20}
              value={foodPrice}
              onChange={(e) => setFoodPrice(Number(e.target.value))}
              placeholder="Price (BDT)"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <select
              value={foodImg}
              onChange={(e) => setFoodImg(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            >
              <option value={IMG_KACCHI}>Photo: Kacchi Biryani</option>
              <option value={IMG_BURGER}>Photo: Gourmet Burger</option>
              <option value={IMG_PIZZA}>Photo: Woodfire Pizza</option>
              <option value={IMG_CHICKEN}>Photo: Crispy Chicken</option>
              <option value={IMG_BHORTA}>Photo: Deshi Thali</option>
            </select>
            <textarea
              rows={2}
              value={foodDesc}
              onChange={(e) => setFoodDesc(e.target.value)}
              placeholder="Short appetizing description"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#FF6B1A] text-white text-xs font-semibold cursor-pointer">
              Add Dish to Menu
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">All Menu Items ({foods.length})</h2>
            <div className="divide-y divide-[#F4EFE8]">
              {foods.map((f) => (
                <div key={f.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#1E1B18]">{f.name}</p>
                    <p className="text-xs text-[#6B6259]">
                      {f.restaurantName} · {f.categoryName} · <span className="font-mono-num">{formatBDT(f.price)}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void saveFoodDoc({ ...f, isAvailable: !f.isAvailable }, false)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        f.isAvailable ? 'bg-[#16A34A]/10 text-[#16A34A]' : 'bg-neutral-100 text-[#6B6259]'
                      }`}
                    >
                      {f.isAvailable ? 'Available' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${f.name}`}
                      onClick={() => void deleteFoodDoc(f.id)}
                      className="p-1.5 text-[#6B6259] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void handleCreateCategory(e)} className="lg:col-span-4 bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Add Category</h2>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="English Name (e.g. Kebab)"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <input
              type="text"
              value={catNameBn}
              onChange={(e) => setCatNameBn(e.target.value)}
              placeholder="Bangla Name (e.g. কাবাব)"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#FF6B1A] text-white text-xs font-semibold cursor-pointer">
              Save Category
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#EFE6DA] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categories.map((c) => (
              <div key={c.id} className="p-3.5 rounded-xl border border-[#EFE6DA] bg-[#FDF8F2] flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#1E1B18]">{c.name}</p>
                  <p className="text-xs text-[#6B6259]">{c.nameBn || c.slug}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${c.name}`}
                  onClick={() => void deleteCategoryDoc(c.id)}
                  className="text-[#6B6259] hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white border border-[#EFE6DA] rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#1E1B18] font-display">User & Role Management ({usersList.length})</h2>
          <div className="divide-y divide-[#F4EFE8]">
            {usersList.map((u) => (
              <div key={u.uid} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#1E1B18]">{u.displayName}</p>
                  <p className="text-xs text-[#6B6259]">{u.email} · {u.phone || 'No phone'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Role for ${u.email}`}
                    value={u.role}
                    onChange={(e) =>
                      void adminUpdateUserRole(u.uid, e.target.value as UserRole, u.isActive, u.restaurantId).then(() =>
                        pushToast('Role updated', `${u.displayName} → ${e.target.value}`),
                      )
                    }
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
                  >
                    <option value="customer">Customer</option>
                    <option value="owner">Restaurant Owner</option>
                    <option value="delivery">Delivery Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'payments' && (() => {
        const pendingPayments = paymentsList.filter((p) => p.status === 'pending');
        const paidPayments = paymentsList.filter((p) => p.status === 'paid');
        const pendingTotal = pendingPayments.reduce((s, p) => s + p.amount, 0);
        const paidTotal = paidPayments.reduce((s, p) => s + p.amount, 0);
        const filteredPayments =
          paymentFilter === 'all'
            ? paymentsList
            : paymentsList.filter((p) => p.status === paymentFilter);

        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-[#EFE6DA] rounded-2xl p-4">
                <p className="text-xs text-[#6B6259]">Active Payment Mode</p>
                <p className="text-base font-bold text-[#1E1B18] mt-1">Cash on Delivery (COD)</p>
              </div>
              <div className="bg-white border border-[#EFE6DA] rounded-2xl p-4">
                <p className="text-xs text-[#6B6259]">Pending COD Collection ({pendingPayments.length})</p>
                <p className="text-xl font-bold font-mono-num text-amber-700 mt-1">{formatBDT(pendingTotal)}</p>
              </div>
              <div className="bg-white border border-[#EFE6DA] rounded-2xl p-4">
                <p className="text-xs text-[#6B6259]">Completed COD Payments ({paidPayments.length})</p>
                <p className="text-xl font-bold font-mono-num text-[#16A34A] mt-1">{formatBDT(paidTotal)}</p>
              </div>
            </div>

            <div className="bg-white border border-[#EFE6DA] rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#1E1B18] font-display">
                  COD Payment Ledger ({filteredPayments.length})
                </h2>
                <div className="inline-flex rounded-xl bg-[#F6EDE2] p-1 gap-1">
                  {(['all', 'pending', 'paid'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setPaymentFilter(f)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        paymentFilter === f ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#6B6259]'
                      }`}
                    >
                      {f === 'paid' ? 'Completed' : f}
                    </button>
                  ))}
                </div>
              </div>

              {filteredPayments.length === 0 ? (
                <p className="text-sm text-[#6B6259]">No COD payment records match this filter yet.</p>
              ) : (
                <div className="divide-y divide-[#F4EFE8]">
                  {filteredPayments.map((p) => (
                    <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                      <div>
                        <p className="font-mono-num font-bold text-[#1E1B18]">{p.transactionRef || p.id}</p>
                        <p className="text-xs text-[#6B6259]">Cash on Delivery (COD) · Order {p.orderId}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num font-bold">{formatBDT(p.amount)}</span>
                        <select
                          aria-label={`Payment status for ${p.id}`}
                          value={p.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as PaymentRecord['status'];
                            void updatePaymentStatusAdmin(p.id, p.orderId, nextStatus).then(() => {
                              setPaymentsList((prev) =>
                                prev.map((row) => (row.id === p.id ? { ...row, status: nextStatus } : row)),
                              );
                              pushToast('COD Payment updated', `${p.id} → ${nextStatus}`);
                            });
                          }}
                          className="px-3 py-1.5 text-xs rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid (Completed)</option>
                          <option value="failed">Failed</option>
                          <option value="refunded">Refunded</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {tab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void handleCreateCoupon(e)} className="lg:col-span-4 bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Create Coupon</h2>
            <input
              type="text"
              required
              value={coupCode}
              onChange={(e) => setCoupCode(e.target.value)}
              placeholder="Code (e.g. EID150)"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2] uppercase"
            />
            <input
              type="text"
              required
              value={coupTitle}
              onChange={(e) => setCoupTitle(e.target.value)}
              placeholder="Title"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={coupType}
                onChange={(e) => setCoupType(e.target.value as 'flat' | 'percent')}
                className="px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
              >
                <option value="flat">Flat (BDT)</option>
                <option value="percent">Percent (%)</option>
              </select>
              <input
                type="number"
                required
                value={coupVal}
                onChange={(e) => setCoupVal(Number(e.target.value))}
                placeholder="Value"
                className="px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
              />
            </div>
            <input
              type="number"
              required
              value={coupMin}
              onChange={(e) => setCoupMin(Number(e.target.value))}
              placeholder="Minimum Order (BDT)"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#FF6B1A] text-white text-xs font-semibold cursor-pointer">
              Save Coupon
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Promotional Coupons</h2>
            {coupons.map((c) => (
              <div key={c.id} className="p-3.5 rounded-xl border border-[#EFE6DA] bg-[#FDF8F2] flex items-center justify-between gap-3">
                <div>
                  <p className="font-mono-num text-sm font-bold text-[#1E1B18]">{c.code} — {c.title}</p>
                  <p className="text-xs text-[#6B6259]">
                    {c.discountType === 'flat' ? formatBDT(c.discountValue) : `${c.discountValue}%`} off · Min {formatBDT(c.minOrder)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteCouponDoc(c.id)}
                  className="text-xs text-red-600 font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="bg-white border border-[#EFE6DA] rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-bold text-[#1E1B18] font-display">Customer Reviews ({reviews.length})</h2>
          {reviews.map((rev) => (
            <div key={rev.id} className="p-4 rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]">
              <p className="text-sm font-bold text-[#1E1B18]">
                {rev.customerName} · {rev.rating}/5
              </p>
              <p className="text-xs text-[#6B6259] mt-1">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'delivery' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void handleCreateStaff(e)} className="lg:col-span-4 bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3 self-start">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Add Delivery Staff</h2>
            <input
              type="text"
              value={staffUid}
              onChange={(e) => setStaffUid(e.target.value)}
              placeholder="Staff Firebase UID"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <input
              type="text"
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Full Name"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
            <input
              type="tel"
              required
              value={staffPhone}
              onChange={(e) => setStaffPhone(e.target.value)}
              placeholder="01712345678"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2] font-mono-num"
            />
            <select
              value={staffVehicle}
              onChange={(e) => setStaffVehicle(e.target.value as 'Bike' | 'Bicycle' | 'Scooter')}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            >
              <option value="Bike">Motorbike</option>
              <option value="Scooter">Scooter</option>
              <option value="Bicycle">Bicycle</option>
            </select>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#FF6B1A] text-white text-xs font-semibold cursor-pointer">
              Register Rider
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#EFE6DA] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Delivery Fleet ({staffList.length})</h2>
            {staffList.length === 0 ? (
              <p className="text-sm text-[#6B6259]">No delivery staff registered yet.</p>
            ) : (
              staffList.map((st) => (
                <div key={st.id} className="p-3.5 rounded-xl border border-[#EFE6DA] bg-[#FDF8F2] flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[#1E1B18]">{st.name} · {st.vehicleType}</p>
                    <p className="text-xs text-[#6B6259] font-mono-num">{st.phone} · {st.district}</p>
                  </div>
                  <span className={`text-xs font-semibold ${st.isAvailable ? 'text-[#16A34A]' : 'text-[#6B6259]'}`}>
                    {st.isAvailable ? 'Available' : 'Busy'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void saveSettingsDoc(siteSettings).then(() => pushToast('Settings saved', 'Platform configuration updated.'));
          }}
          className="bg-white border border-[#EFE6DA] rounded-2xl p-6 max-w-2xl space-y-4"
        >
          <h2 className="text-lg font-bold text-[#1E1B18] font-display">Website Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Site Name</label>
              <input
                type="text"
                value={siteSettings.siteName}
                onChange={(e) => setSiteSettings({ ...siteSettings, siteName: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Support Phone</label>
              <input
                type="text"
                value={siteSettings.supportPhone || ''}
                onChange={(e) => setSiteSettings({ ...siteSettings, supportPhone: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Default Delivery Fee (BDT)</label>
              <input
                type="number"
                value={siteSettings.defaultDeliveryFee}
                onChange={(e) => setSiteSettings({ ...siteSettings, defaultDeliveryFee: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Free Delivery Threshold (BDT)</label>
              <input
                type="number"
                value={siteSettings.freeDeliveryThreshold}
                onChange={(e) => setSiteSettings({ ...siteSettings, freeDeliveryThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Top Promo Message</label>
            <input
              type="text"
              value={siteSettings.promoBannerText || ''}
              onChange={(e) => setSiteSettings({ ...siteSettings, promoBannerText: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#EFE6DA] bg-[#FDF8F2]"
            />
          </div>
          <div className="p-3.5 rounded-xl border border-[#EFE6DA] bg-[#FDF8F2] flex items-center justify-between text-xs">
            <span className="font-semibold text-[#1E1B18]">Checkout Payment Method</span>
            <span className="font-semibold text-[#16A34A]">Cash on Delivery (COD) Only</span>
          </div>
          <button type="submit" className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF6B1A] text-white text-sm font-semibold cursor-pointer">
            <CheckCircle2 className="w-4 h-4" />
            Save Settings
          </button>
        </form>
      )}
    </div>
  );
};
