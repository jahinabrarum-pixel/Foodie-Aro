import React from 'react';
import { CheckCircle2, MapPin, Phone, ShieldAlert, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { updateOrderStatusDoc } from '../lib/firestoreService';
import { formatBDT } from '../utils/commerce';

export const DeliveryDashboardPage: React.FC = () => {
  const { firebaseUser, role, orders, navigate, pushToast } = useApp();

  if (!firebaseUser || (role !== 'delivery' && role !== 'admin')) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E1B18] font-display">Delivery Staff Portal</h1>
          <p className="text-sm text-[#6B6259]">Only authorized Foodie Aro delivery riders can access assigned routes.</p>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="px-6 py-2.5 rounded-full bg-[#1E1B18] hover:bg-black text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Sign In as Rider
          </button>
        </div>
      </div>
    );
  }

  const assignedActive = orders.filter(
    (o) =>
      (role === 'admin' || o.deliveryStaffId === firebaseUser.uid) &&
      ['Ready for Pickup', 'Out for Delivery'].includes(o.status),
  );
  const completedHistory = orders.filter(
    (o) => (role === 'admin' || o.deliveryStaffId === firebaseUser.uid) && o.status === 'Delivered',
  );
  const totalEarnings = completedHistory.length * 60;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-6 shadow-foodi-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#FF6B1A]">Rider Dispatch</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E1B18] font-display mt-0.5">Delivery Staff Console</h1>
          <p className="text-xs text-[#6B6259] mt-0.5">
            Active Assignments: <strong className="font-mono-num text-[#1E1B18]">{assignedActive.length}</strong> · Completed:{' '}
            <strong className="font-mono-num text-[#1E1B18]">{completedHistory.length}</strong>
          </p>
        </div>

        <div className="bg-[#FDF8F2] border border-[#EFE6DA] rounded-2xl px-5 py-3 text-right">
          <p className="text-xs text-[#6B6259]">Estimated Delivery Earnings</p>
          <p className="text-xl font-bold font-mono-num text-[#16A34A]">{formatBDT(totalEarnings)}</p>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#1E1B18] font-display flex items-center gap-2">
          <Truck className="w-5 h-5 text-[#FF6B1A]" />
          Active Assigned Deliveries ({assignedActive.length})
        </h2>

        {assignedActive.length === 0 ? (
          <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card text-center text-sm text-[#6B6259]">
            No orders currently ready for pickup or out for delivery.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignedActive.map((o) => (
              <div key={o.id} className="bg-white border border-[#EFE6DA] rounded-3xl p-5 shadow-foodi-card space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono-num text-[#6B6259]">{o.orderNumber} · {o.status}</p>
                    <h3 className="text-base font-bold text-[#1E1B18]">{o.restaurantName}</h3>
                  </div>
                  <span className="font-mono-num font-bold text-sm text-[#1E1B18] text-right">
                    {o.paymentStatus === 'paid' ? `Paid (${formatBDT(o.total)})` : `Collect ${formatBDT(o.total)} (COD)`}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-[#6B6259] bg-[#FDF8F2] p-3.5 rounded-2xl border border-[#EFE6DA]">
                  <p className="font-semibold text-[#1E1B18]">{o.customerName}</p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#FF6B1A]" />
                    <span className="font-mono-num">{o.customerPhone}</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FF6B1A] shrink-0 mt-0.5" />
                    <span>{o.streetAddress}, {o.area}, {o.district}</span>
                  </p>
                </div>

                {o.status === 'Ready for Pickup' && (
                  <button
                    type="button"
                    onClick={() =>
                      void updateOrderStatusDoc({ order: o, newStatus: 'Out for Delivery' }).then(() =>
                        pushToast('Picked up', `${o.orderNumber} is now Out for Delivery.`),
                      )
                    }
                    className="w-full py-2.5 rounded-full bg-[#FF6B1A] text-white text-xs font-semibold hover:bg-[#EA580C] transition-colors cursor-pointer"
                  >
                    Confirm Pickup · Out for Delivery
                  </button>
                )}

                {o.status === 'Out for Delivery' && (
                  <button
                    type="button"
                    onClick={() =>
                      void updateOrderStatusDoc({
                        order: o,
                        newStatus: 'Delivered',
                        paymentStatus: 'paid',
                      }).then(() => pushToast('Delivered!', `${o.orderNumber} completed.`))
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Mark Delivered & Cash Collected
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-6 shadow-foodi-card space-y-3">
        <h2 className="text-base font-bold text-[#1E1B18] font-display">Delivery History ({completedHistory.length})</h2>
        {completedHistory.length === 0 ? (
          <p className="text-sm text-[#6B6259]">Completed deliveries will appear here.</p>
        ) : (
          <div className="divide-y divide-[#EFE6DA]">
            {completedHistory.map((o) => (
              <div key={o.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono-num font-bold text-[#1E1B18]">{o.orderNumber}</span>
                  <span className="text-[#6B6259] ml-2">{o.restaurantName} → {o.area}</span>
                </div>
                <span className="font-mono-num font-semibold text-[#16A34A]">+৳60 earned</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
