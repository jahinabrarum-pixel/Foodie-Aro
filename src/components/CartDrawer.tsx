import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { formatBDT } from '../utils/commerce';
import { FoodImage } from './BrandAndMedia';

export const CartDrawer: React.FC = () => {
  const {
    isCartOpen,
    setCartOpen,
    cartItems,
    cartRestaurant,
    cartTotals,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    updateCartQuantity,
    clearCart,
    navigate,
    lang,
  } = useApp();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!isCartOpen) return null;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCouponCode(couponInput);
    setCouponMsg({ ok: res.ok, text: res.message });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative z-10 w-full max-w-md bg-[#FDF8F2] h-full shadow-2xl border-l border-[#EFE6DA] flex flex-col">
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#EFE6DA] flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#1E1B18] font-display">
              {t(lang, 'cartButton')} ({cartTotals.itemCount})
            </h2>
            {cartRestaurant && (
              <p className="text-xs text-[#706B65] mt-0.5 truncate">From {cartRestaurant.name}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={() => void clearCart()}
                aria-label="Clear shopping bag"
                className="text-xs font-medium text-[#706B65] hover:text-red-600 px-2.5 py-1.5 rounded-xl cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              aria-label="Close shopping bag"
              onClick={() => setCartOpen(false)}
              className="w-10 h-10 rounded-full hover:bg-[#F5EFE6] text-[#1E1B18] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-3.5">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-3xl bg-[#FFF0E2] text-[#FF6B1A] flex items-center justify-center mb-4 shadow-xs">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-[#1E1B18] font-display">{t(lang, 'emptyCart')}</h3>
              <p className="text-sm text-[#706B65] mt-1 max-w-xs">{t(lang, 'emptyCartSub')}</p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/restaurants');
                }}
                className="mt-6 px-6 py-3 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#EA5B0C] transition-colors cursor-pointer"
              >
                {t(lang, 'browseRestaurants')}
              </button>
            </div>
          ) : (
            cartItems.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#EFE6DA] rounded-2xl p-3.5 flex gap-3.5 items-start shadow-foodi-card"
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[#F2ECE3]">
                  <FoodImage src={item.imageUrl} alt={item.name} title={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false);
                        navigate(`/food/${item.foodId}`);
                      }}
                      className="text-sm font-bold text-[#1E1B18] text-left hover:text-[#FF6B1A] cursor-pointer line-clamp-1 font-display"
                    >
                      {item.name}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name} from bag`}
                      onClick={() => void updateCartQuantity(item.id, 0)}
                      className="text-[#706B65] hover:text-red-600 p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#706B65] mt-0.5 line-clamp-1">
                    {[item.selectedSize, item.selectedSpice, ...(item.extraToppings || [])]
                      .filter(Boolean)
                      .join(' · ') || 'Standard preparation'}
                  </p>
                  {item.notes && <p className="text-xs text-[#706B65] italic mt-0.5">Note: {item.notes}</p>}

                  <div className="flex items-center justify-between mt-3">
                    <span className="text-sm font-bold text-[#1E1B18] font-mono-num">
                      {formatBDT(item.unitPrice * item.quantity)}
                    </span>
                    <div className="inline-flex items-center gap-1 bg-[#F7F1E8] rounded-xl p-1">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => void updateCartQuantity(item.id, item.quantity - 1)}
                        className="w-8 h-8 rounded-lg bg-white text-[#1E1B18] flex items-center justify-center hover:bg-[#EFE6DA] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold font-mono-num">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => void updateCartQuantity(item.id, item.quantity + 1)}
                        className="w-8 h-8 rounded-lg bg-white text-[#1E1B18] flex items-center justify-center hover:bg-[#EFE6DA] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="bg-white border-t border-[#EFE6DA] p-5 sm:p-6 space-y-4">
            {/* Coupon Box */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Tag className="w-4 h-4 text-[#706B65] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Promo code (e.g. ARO50)"
                    aria-label="Promo code"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#1E1B18] text-white text-xs font-semibold hover:bg-black transition-colors cursor-pointer whitespace-nowrap"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-[#16A34A] bg-[#16A34A]/10 px-3 py-1.5 rounded-lg">
                  <span>
                    Code <strong>{appliedCoupon.code}</strong> active (-{formatBDT(cartTotals.discount)})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      removeCoupon();
                      setCouponMsg(null);
                    }}
                    className="underline font-medium cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
              {couponMsg && !appliedCoupon && (
                <p className={`text-xs ${couponMsg.ok ? 'text-[#16A34A]' : 'text-red-600'}`}>
                  {couponMsg.text}
                </p>
              )}
            </form>

            {/* Totals Breakdown */}
            <div className="space-y-1.5 text-sm border-t border-[#EFE6DA] pt-3">
              <div className="flex justify-between text-[#706B65]">
                <span>Subtotal</span>
                <span className="font-mono-num text-[#1E1B18]">{formatBDT(cartTotals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#706B65]">
                <span>Delivery Fee</span>
                <span className="font-mono-num text-[#1E1B18]">
                  {cartTotals.deliveryFee === 0 ? (
                    <span className="text-[#16A34A] font-semibold">{t(lang, 'free')}</span>
                  ) : (
                    formatBDT(cartTotals.deliveryFee)
                  )}
                </span>
              </div>
              {cartTotals.discount > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>Discount</span>
                  <span className="font-mono-num">-{formatBDT(cartTotals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#1E1B18] pt-2 border-t border-[#EFE6DA]">
                <span>Grand Total</span>
                <span className="font-mono-num">{formatBDT(cartTotals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                navigate('/checkout');
              }}
              className="w-full py-3.5 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#EA5B0C] transition-colors cursor-pointer shadow-sm"
            >
              {t(lang, 'checkout')} · {formatBDT(cartTotals.total)}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
