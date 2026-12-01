import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Plus, ShieldAlert, Store, Trash2 } from 'lucide-react';
import { RevenueAndStatusCharts } from '../components/AnalyticsCharts';
import { useApp } from '../context/AppContext';
import { DEFAULT_OPERATING_HOURS, IMG_KACCHI } from '../data/seedCatalog';
import {
  deleteFoodDoc,
  fetchOperatingHours,
  saveFoodDoc,
  saveOperatingHoursDoc,
  saveRestaurantDoc,
  updateOrderStatusDoc,
} from '../lib/firestoreService';
import type { FoodItem, OperatingHour, OrderStatus } from '../types';
import { formatBDT, getAllowedNextStatuses, sanitizeDocId } from '../utils/commerce';

export const OwnerDashboardPage: React.FC = () => {
  const { firebaseUser, role, restaurants, categories, foods, orders, reviews, navigate, pushToast } = useApp();

  const myRestaurant = useMemo(() => {
    if (!firebaseUser) return null;
    return (
      restaurants.find((r) => r.ownerId === firebaseUser.uid) ||
      (role === 'admin' ? restaurants[0] : null)
    );
  }, [restaurants, firebaseUser, role]);

  const [tab, setTab] = useState<'orders' | 'menu' | 'profile' | 'hours' | 'reviews'>('orders');
  const [hours, setHours] = useState<OperatingHour[]>(
    DEFAULT_OPERATING_HOURS.map((h) => ({ ...h, restaurantId: myRestaurant?.id || '' })),
  );

  // Add dish form
  const [dishName, setDishName] = useState('');
  const [dishCat, setDishCat] = useState(categories[0]?.id || '');
  const [dishPrice, setDishPrice] = useState(320);
  const [dishDesc, setDishDesc] = useState('');

  useEffect(() => {
    if (!myRestaurant) return;
    fetchOperatingHours(myRestaurant.id)
      .then((list) => {
        if (list.length > 0) setHours(list);
      })
      .catch(() => {});
  }, [myRestaurant]);

  if (!firebaseUser || (role !== 'owner' && role !== 'admin')) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E1B18] font-display">Restaurant Owner Portal</h1>
          <p className="text-sm text-[#6B6259]">Sign in with an authorized Restaurant Owner account to manage your kitchen.</p>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="px-6 py-2.5 rounded-full bg-[#1E1B18] hover:bg-black text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!myRestaurant) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card space-y-4">
          <Store className="w-10 h-10 text-[#FF6B1A] mx-auto" />
          <h1 className="text-2xl font-bold text-[#1E1B18] font-display">No Restaurant Linked</h1>
          <p className="text-sm text-[#6B6259]">Ask a Foodie Aro admin to assign your account as the owner of a restaurant.</p>
        </div>
      </div>
    );
  }

  const myOrders = orders.filter((o) => o.restaurantId === myRestaurant.id);
  const myFoods = foods.filter((f) => f.restaurantId === myRestaurant.id);
  const myReviews = reviews.filter((r) => r.restaurantId === myRestaurant.id);
  const totalSales = myOrders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);

  const handleAddDish = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === (dishCat || categories[0]?.id));
    if (!cat) return;
    const item: FoodItem = {
      id: sanitizeDocId(`food_${myRestaurant.id}_${Date.now()}`),
      restaurantId: myRestaurant.id,
      restaurantName: myRestaurant.name,
      categoryId: cat.id,
      categoryName: cat.name,
      name: dishName.trim(),
      description: dishDesc.trim() || `Prepared fresh by ${myRestaurant.name}`,
      price: Number(dishPrice) || 250,
      imageUrl: myRestaurant.coverImage || IMG_KACCHI,
      isAvailable: true,
      rating: 4.8,
      orderCount: 0,
    };
    await saveFoodDoc(item, true);
    setDishName('');
    setDishDesc('');
    pushToast('Dish added', item.name);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-5 sm:space-y-6">
      <div className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-6 shadow-foodi-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B1A]">Restaurant Owner Console</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E1B18] font-display mt-0.5">{myRestaurant.name}</h1>
          <p className="text-xs text-[#6B6259] mt-0.5">
            {myRestaurant.cuisine} · {myRestaurant.area}, {myRestaurant.district} · Sales:{' '}
            <strong className="font-mono-num text-[#1E1B18]">{formatBDT(totalSales)}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void saveRestaurantDoc({ ...myRestaurant, isOpen: !myRestaurant.isOpen }, false)}
          className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
            myRestaurant.isOpen ? 'bg-[#16A34A] text-white' : 'bg-[#F6EDE2] text-[#1E1B18]'
          }`}
        >
          {myRestaurant.isOpen ? 'Kitchen Open (Click to Pause)' : 'Kitchen Closed (Click to Open)'}
        </button>
      </div>

      <div className="flex items-center gap-1.5 bg-[#F6EDE2] p-1.5 rounded-2xl overflow-x-auto no-scrollbar">
        {[
          { id: 'orders' as const, label: `Incoming Orders (${myOrders.length})` },
          { id: 'menu' as const, label: `Menu (${myFoods.length})` },
          { id: 'hours' as const, label: 'Operating Hours' },
          { id: 'reviews' as const, label: `Reviews (${myReviews.length})` },
          { id: 'profile' as const, label: 'Sales & Analytics' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              tab === t.id ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#6B6259] hover:text-[#1E1B18]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-6 shadow-foodi-card space-y-4">
          <h2 className="text-lg font-bold text-[#1E1B18] font-display">Incoming Kitchen Orders</h2>
          {myOrders.length === 0 ? (
            <p className="text-sm text-[#6B6259]">No incoming orders for {myRestaurant.name} yet.</p>
          ) : (
            <div className="space-y-3">
              {myOrders.map((o) => {
                const nextOptions = getAllowedNextStatuses(o.status, 'owner');
                return (
                  <div key={o.id} className="p-4 rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-mono-num text-[#6B6259]">{o.orderNumber} · {o.status}</p>
                      <p className="text-sm font-bold text-[#1E1B18]">{o.customerName} ({o.customerPhone})</p>
                      <p className="text-xs text-[#6B6259]">{o.streetAddress}, {o.area}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num font-bold text-sm text-[#1E1B18] mr-2">{formatBDT(o.total)}</span>
                      {nextOptions.map((nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          onClick={() =>
                            void updateOrderStatusDoc({ order: o, newStatus: nextStatus as OrderStatus }).then(() =>
                              pushToast('Status updated', `${o.orderNumber} → ${nextStatus}`),
                            )
                          }
                          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                            nextStatus === 'Cancelled'
                              ? 'border border-red-200 text-red-700 hover:bg-red-50'
                              : 'bg-[#FF6B1A] text-white hover:bg-[#EA580C]'
                          }`}
                        >
                          {nextStatus === 'Order Confirmed' ? 'Accept Order' : nextStatus}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={(e) => void handleAddDish(e)} className="lg:col-span-4 bg-white border border-[#EFE6DA] rounded-3xl p-5 shadow-foodi-card space-y-3 self-start">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Add New Menu Item</h2>
            <input
              type="text"
              required
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              placeholder="Dish Name"
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18]"
            />
            <select
              value={dishCat}
              onChange={(e) => setDishCat(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18]"
            >
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input
              type="number"
              required
              min={20}
              value={dishPrice}
              onChange={(e) => setDishPrice(Number(e.target.value))}
              placeholder="Price (BDT)"
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18]"
            />
            <textarea
              rows={2}
              value={dishDesc}
              onChange={(e) => setDishDesc(e.target.value)}
              placeholder="Ingredients & description"
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18]"
            />
            <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors cursor-pointer">
              <Plus className="w-4 h-4" />
              Add to Menu
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#EFE6DA] rounded-3xl p-5 shadow-foodi-card space-y-3">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Menu Items ({myFoods.length})</h2>
            {myFoods.map((f) => (
              <div key={f.id} className="p-3.5 rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#1E1B18]">{f.name}</p>
                  <p className="text-xs text-[#6B6259] font-mono-num">{f.categoryName} · {formatBDT(f.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void saveFoodDoc({ ...f, isAvailable: !f.isAvailable }, false)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      f.isAvailable ? 'bg-[#16A34A]/10 text-[#16A34A]' : 'bg-[#F6EDE2] text-[#6B6259]'
                    }`}
                  >
                    {f.isAvailable ? 'In Stock' : 'Sold Out'}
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
      )}

      {tab === 'hours' && (
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-6 shadow-foodi-card space-y-4">
          <h2 className="text-lg font-bold text-[#1E1B18] font-display flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#FF6B1A]" />
            Operating Hours
          </h2>
          <div className="space-y-2.5">
            {hours.map((h, idx) => (
              <div key={h.day} className="flex flex-wrap items-center gap-3 p-3 rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2]">
                <span className="w-28 text-sm font-semibold text-[#1E1B18]">{h.day}</span>
                <input
                  type="text"
                  value={h.openTime}
                  onChange={(e) => {
                    const copy = [...hours];
                    copy[idx] = { ...copy[idx], openTime: e.target.value };
                    setHours(copy);
                  }}
                  className="px-3 py-1.5 text-xs rounded-xl border border-[#EFE6DA] bg-white font-mono-num"
                />
                <span className="text-xs text-[#6B6259]">to</span>
                <input
                  type="text"
                  value={h.closeTime}
                  onChange={(e) => {
                    const copy = [...hours];
                    copy[idx] = { ...copy[idx], closeTime: e.target.value };
                    setHours(copy);
                  }}
                  className="px-3 py-1.5 text-xs rounded-xl border border-[#EFE6DA] bg-white font-mono-num"
                />
                <label className="inline-flex items-center gap-1.5 text-xs ml-auto cursor-pointer text-[#1E1B18]">
                  <input
                    type="checkbox"
                    checked={h.isClosed}
                    onChange={(e) => {
                      const copy = [...hours];
                      copy[idx] = { ...copy[idx], isClosed: e.target.checked };
                      setHours(copy);
                    }}
                  />
                  Closed
                </label>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              void saveOperatingHoursDoc(myRestaurant.id, hours).then(() =>
                pushToast('Hours saved', 'Operating schedule updated.'),
              )
            }
            className="px-6 py-2.5 rounded-full bg-[#1E1B18] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Save Operating Hours
          </button>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-6 shadow-foodi-card space-y-3">
          <h2 className="text-lg font-bold text-[#1E1B18] font-display">Customer Reviews</h2>
          {myReviews.length === 0 ? (
            <p className="text-sm text-[#6B6259]">No reviews yet.</p>
          ) : (
            myReviews.map((r) => (
              <div key={r.id} className="p-4 rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2]">
                <p className="text-sm font-bold text-[#1E1B18]">{r.customerName} · {r.rating}/5</p>
                <p className="text-xs text-[#6B6259] mt-1">{r.comment}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'profile' && <RevenueAndStatusCharts orders={myOrders} />}
    </div>
  );
};
