import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Package, Truck, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchOrderItems, subscribeOrderById, updateOrderStatusDoc } from '../lib/firestoreService';
import type { Order, OrderItem } from '../types';
import { canCustomerCancelOrder, formatBDT, ORDER_TIMELINE_STEPS } from '../utils/commerce';

export const OrderTrackingPage: React.FC<{ orderId?: string }> = ({ orderId }) => {
  const { orders, firebaseUser, navigate, pushToast } = useApp();
  const [liveOrder, setLiveOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [cancelling, setCancelling] = useState(false);

  const activeOrderId = orderId || orders[0]?.id;

  useEffect(() => {
    if (!activeOrderId || !firebaseUser) {
      setLiveOrder(null);
      setItems([]);
      return;
    }
    const unsub = subscribeOrderById(activeOrderId, setLiveOrder);
    fetchOrderItems(activeOrderId)
      .then(setItems)
      .catch(() => setItems([]));
    return () => unsub();
  }, [activeOrderId, firebaseUser]);

  if (!firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF1E5] text-[#FF6B1A] flex items-center justify-center mx-auto">
            <Truck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E1B18] font-display">Track Your Orders</h1>
          <p className="text-sm text-[#6B6259]">Sign in to view live order updates and delivery progress.</p>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="px-6 py-2.5 rounded-full bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (orders.length === 0 && !liveOrder) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF1E5] text-[#FF6B1A] flex items-center justify-center mx-auto">
            <Package className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E1B18] font-display">No orders placed yet</h1>
          <p className="text-sm text-[#6B6259]">Explore restaurants across Bangladesh and place your first order.</p>
          <button
            type="button"
            onClick={() => navigate('/restaurants')}
            className="px-6 py-2.5 rounded-full bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Browse Restaurants
          </button>
        </div>
      </div>
    );
  }

  const order = liveOrder || orders[0];
  const currentIdx = order ? ORDER_TIMELINE_STEPS.indexOf(order.status) : 0;

  const handleCancel = async () => {
    if (!order || !canCustomerCancelOrder(order.status)) return;
    setCancelling(true);
    try {
      await updateOrderStatusDoc({ order, newStatus: 'Cancelled' });
      pushToast('Order cancelled', `Order ${order.orderNumber} has been cancelled.`, 'info');
    } catch {
      pushToast('Cannot cancel', 'Order may already be preparing.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
      {/* Recent Orders Sidebar */}
      <aside className="lg:col-span-4 bg-white border border-[#EFE6DA] rounded-3xl p-5 shadow-foodi-card space-y-3">
        <h2 className="text-base font-bold text-[#1E1B18] font-display">Your Orders ({orders.length})</h2>
        <div className="space-y-2.5">
          {orders.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => navigate(`/orders/${o.id}`)}
              className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                order?.id === o.id
                  ? 'border-[#FF6B1A] bg-[#FFF5EB]'
                  : 'border-[#EFE6DA] bg-[#FDF8F2] hover:border-[#D8CBB8]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono-num font-bold text-[#1E1B18]">{o.orderNumber}</span>
                <span
                  className={`font-semibold ${
                    o.status === 'Delivered'
                      ? 'text-[#16A34A]'
                      : o.status === 'Cancelled'
                        ? 'text-red-600'
                        : 'text-[#FF6B1A]'
                  }`}
                >
                  {o.status}
                </span>
              </div>
              <p className="text-sm font-semibold text-[#1E1B18] mt-1">{o.restaurantName}</p>
              <p className="text-xs text-[#6B6259] font-mono-num mt-0.5">
                {o.itemCount} items · {formatBDT(o.total)}
              </p>
            </button>
          ))}
        </div>
      </aside>

      {/* Active Order Live Tracking */}
      {order && (
        <div className="lg:col-span-8 bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-8 shadow-foodi-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#EFE6DA]">
            <div>
              <p className="text-xs font-mono-num text-[#6B6259]">Order {order.orderNumber}</p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1E1B18] font-display mt-0.5">{order.restaurantName}</h1>
              <p className="text-sm text-[#6B6259] mt-1">
                Delivering to {order.streetAddress}, {order.area}, {order.district}
              </p>
            </div>

            <div className="sm:text-right shrink-0">
              <p className="text-xs text-[#6B6259]">Total · Cash on Delivery</p>
              <p className="text-xl font-bold font-mono-num text-[#1E1B18]">{formatBDT(order.total)}</p>
              <p
                className={`text-xs font-semibold capitalize mt-0.5 ${
                  order.paymentStatus === 'paid'
                    ? 'text-[#16A34A]'
                    : order.paymentStatus === 'failed'
                      ? 'text-red-600'
                      : 'text-amber-700'
                }`}
              >
                Payment: {order.paymentStatus}
              </p>
            </div>
          </div>

          {order.status === 'Cancelled' ? (
            <div className="p-5 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-800">
              <XCircle className="w-6 h-6 shrink-0" />
              <div>
                <p className="font-semibold text-sm">This order has been cancelled</p>
                <p className="text-xs mt-0.5">You can reorder anytime from {order.restaurantName}.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-[#1E1B18]">Live Delivery Timeline</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ORDER_TIMELINE_STEPS.map((st, idx) => {
                  const done = idx <= currentIdx;
                  const active = idx === currentIdx;
                  return (
                    <div
                      key={st}
                      className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                        active
                          ? 'border-[#FF6B1A] bg-[#FFF5EB]'
                          : done
                            ? 'border-[#16A34A]/40 bg-[#F2FBF7]'
                            : 'border-[#EFE6DA] bg-[#FDF8F2] opacity-65'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className={`w-5 h-5 shrink-0 ${active ? 'text-[#FF6B1A]' : 'text-[#16A34A]'}`} />
                      ) : (
                        <Clock className="w-5 h-5 text-[#6B6259] shrink-0" />
                      )}
                      <div>
                        <p className="text-xs font-mono-num text-[#6B6259]">Step {idx + 1}</p>
                        <p className="text-xs font-bold text-[#1E1B18]">{st}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {order.deliveryStaffName && (
            <div className="p-4 rounded-2xl bg-[#FDF8F2] border border-[#EFE6DA] flex items-center gap-3">
              <Truck className="w-5 h-5 text-[#FF6B1A]" />
              <div className="text-sm">
                <span className="text-[#6B6259]">Assigned Rider: </span>
                <strong className="text-[#1E1B18]">{order.deliveryStaffName}</strong>
              </div>
            </div>
          )}

          {/* Itemized Receipt */}
          <div className="space-y-3 pt-4 border-t border-[#EFE6DA]">
            <h3 className="text-sm font-bold text-[#1E1B18]">Items Ordered</h3>
            <div className="divide-y divide-[#EFE6DA]">
              {items.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-[#1E1B18]">
                      {item.quantity} × {item.name}
                    </p>
                    {item.selectedSize && <p className="text-xs text-[#6B6259]">{item.selectedSize}</p>}
                  </div>
                  <span className="font-mono-num font-semibold text-[#1E1B18]">
                    {formatBDT(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {canCustomerCancelOrder(order.status) && (
            <div className="pt-4 border-t border-[#EFE6DA] flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#6B6259]">
                Cancellation is permitted while the order is in Placed or Confirmed status.
              </p>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleCancel()}
                className="px-5 py-2 rounded-full border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
