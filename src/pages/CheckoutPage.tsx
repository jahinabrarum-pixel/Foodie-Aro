import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, CheckCircle2, CreditCard, MapPin, ShieldCheck, Tag, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createOrderAtomic } from '../lib/firestoreService';
import { BD_DISTRICTS, formatBDT, sanitizeDocId, validateBdPhone } from '../utils/commerce';

export const CheckoutPage: React.FC = () => {
  const {
    firebaseUser,
    emailVerified,
    userProfile,
    addresses,
    cartItems,
    cartRestaurant,
    cartTotals,
    appliedCoupon,
    applyCouponCode,
    selectedDistrict,
    selectedArea,
    navigate,
    pushToast,
  } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [customerName, setCustomerName] = useState(userProfile?.displayName || firebaseUser?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(userProfile?.phone || '');
  const [district, setDistrict] = useState(selectedDistrict);
  const [area, setArea] = useState(selectedArea);
  const [streetAddress, setStreetAddress] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [couponNotice, setCouponNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (addresses.length > 0 && !streetAddress) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0];
      setCustomerName(def.recipientName);
      setCustomerPhone(def.phone);
      setDistrict(def.district);
      setArea(def.area);
      setStreetAddress(def.streetAddress);
      setDeliveryInstructions(def.instructions || '');
    }
  }, [addresses, streetAddress]);

  const districtObj = useMemo(
    () => BD_DISTRICTS.find((d) => d.name === district) ?? BD_DISTRICTS[0],
    [district],
  );

  if (cartItems.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card space-y-4">
          <h1 className="text-2xl font-bold text-[#1E1B18] font-display">Your bag is empty</h1>
          <p className="text-sm text-[#6B6259]">Add dishes from a restaurant before proceeding to checkout.</p>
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

  const validateStep1 = (): boolean => {
    setFormError(null);
    if (!customerName.trim()) {
      setFormError('Recipient name is required.');
      return false;
    }
    const phoneCheck = validateBdPhone(customerPhone);
    if (!phoneCheck.valid) {
      setFormError(phoneCheck.error || 'Valid Bangladesh phone number required.');
      return false;
    }
    if (streetAddress.trim().length < 4) {
      setFormError('Please enter your complete house, road, and flat details.');
      return false;
    }
    setCustomerPhone(phoneCheck.normalized);
    return true;
  };

  const handlePlaceOrder = async () => {
    setFormError(null);
    if (!firebaseUser || !emailVerified) {
      pushToast('Sign in required', 'Sign in with a verified account to complete your order.', 'info');
      navigate('/auth');
      return;
    }
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!cartRestaurant) {
      setFormError('Restaurant information missing from bag.');
      return;
    }
    if (cartTotals.subtotal < cartRestaurant.minOrder) {
      setFormError(`Minimum order for ${cartRestaurant.name} is ${formatBDT(cartRestaurant.minOrder)}.`);
      return;
    }

    setPlacing(true);
    try {
      const orderId = sanitizeDocId(`ord_${Date.now()}_${firebaseUser.uid.slice(0, 6)}`);
      const orderNumber = `ARO-${Math.floor(100000 + Math.random() * 900000)}`;

      await createOrderAtomic({
        order: {
          id: orderId,
          orderNumber,
          customerId: firebaseUser.uid,
          customerName: customerName.trim(),
          customerPhone,
          restaurantId: cartRestaurant.id,
          restaurantName: cartRestaurant.name,
          ownerId: cartRestaurant.ownerId,
          district,
          area,
          streetAddress: streetAddress.trim(),
          deliveryInstructions: deliveryInstructions.trim() || undefined,
          status: 'Order Placed',
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          couponCode: appliedCoupon?.code,
          subtotal: cartTotals.subtotal,
          deliveryFee: cartTotals.deliveryFee,
          discount: cartTotals.discount,
          total: cartTotals.total,
          itemCount: cartTotals.itemCount,
        },
        items: cartItems,
        clearCartItemIds: cartItems.map((c) => c.id),
      });

      pushToast('Order Confirmed!', `Order ${orderNumber} sent to ${cartRestaurant.name}.`);
      navigate(`/orders/${orderId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to place order.';
      setFormError(
        msg.includes('Missing or insufficient permissions')
          ? 'This restaurant catalog must be synced to Firestore by an admin first, or verify your account permissions.'
          : msg,
      );
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex items-start gap-2.5">
        <span className="w-1.5 h-7 rounded-full bg-[#FF6B1A] shrink-0 mt-1" aria-hidden="true" />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B18] font-display">Checkout</h1>
          <p className="text-xs sm:text-sm text-[#706B65] mt-1">
            Ordering from <strong>{cartRestaurant?.name}</strong>
          </p>
        </div>
      </div>

      {/* Multi-Step Progress */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-3 bg-white border border-[#EFE6DA] rounded-2xl p-1.5 sm:p-2 shadow-foodi-card">
        {[
          { num: 1 as const, label: '1. Address', fullLabel: '1. Delivery Address' },
          { num: 2 as const, label: '2. Payment', fullLabel: '2. Payment Method' },
          { num: 3 as const, label: '3. Confirm', fullLabel: '3. Confirm Order' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => {
              if (s.num === 1 || validateStep1()) setStep(s.num);
            }}
            className={`py-2.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-sm font-semibold transition-colors cursor-pointer truncate ${
              step === s.num ? 'bg-[#FF6B1A] text-white shadow-xs' : 'text-[#5A544E] hover:bg-[#FDF8F2]'
            }`}
          >
            <span className="sm:hidden">{s.label}</span>
            <span className="hidden sm:inline">{s.fullLabel}</span>
          </button>
        ))}
      </div>

      {!firebaseUser && (
        <div className="bg-[#FFF4EA] border border-[#FFD4B8] rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#1E1B18]">
            Please sign in with a verified account to submit your order and track delivery live.
          </p>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="px-5 py-2.5 rounded-full bg-[#FF6B1A] text-white text-xs font-semibold cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Main Step Content */}
        <div className="lg:col-span-7 bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-8 space-y-6 shadow-foodi-card">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#1E1B18] font-display flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#FF6B1A]" />
                  Delivery Details (Bangladesh)
                </h2>
              </div>

              {addresses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#706B65]">Saved Addresses</p>
                  <div className="flex flex-wrap gap-2">
                    {addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setCustomerName(addr.recipientName);
                          setCustomerPhone(addr.phone);
                          setDistrict(addr.district);
                          setArea(addr.area);
                          setStreetAddress(addr.streetAddress);
                          setDeliveryInstructions(addr.instructions || '');
                        }}
                        className="px-3.5 py-2 rounded-xl border border-[#E5DDD2] bg-[#FDF8F2] text-xs font-semibold hover:border-[#FF6B1A] cursor-pointer"
                      >
                        {addr.label} · {addr.area}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="co-name" className="block text-xs font-semibold text-[#1E1B18] mb-1">
                    Full Name
                  </label>
                  <input
                    id="co-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Tanvir Ahmed"
                    className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
                  />
                </div>
                <div>
                  <label htmlFor="co-phone" className="block text-xs font-semibold text-[#1E1B18] mb-1">
                    Bangladesh Mobile Number
                  </label>
                  <input
                    id="co-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="01712345678"
                    className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] font-mono-num focus:outline-none focus:border-[#FF6B1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="co-district" className="block text-xs font-semibold text-[#1E1B18] mb-1">
                    District
                  </label>
                  <select
                    id="co-district"
                    value={district}
                    onChange={(e) => {
                      const d = BD_DISTRICTS.find((x) => x.name === e.target.value) ?? BD_DISTRICTS[0];
                      setDistrict(d.name);
                      setArea(d.areas[0]);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2]"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="co-area" className="block text-xs font-semibold text-[#1E1B18] mb-1">
                    Area / Thana
                  </label>
                  <select
                    id="co-area"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2]"
                  >
                    {districtObj.areas.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="co-street" className="block text-xs font-semibold text-[#1E1B18] mb-1">
                  House, Road & Apartment
                </label>
                <input
                  id="co-street"
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="House 24, Road 11, Flat 4B, Banani"
                  className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
                />
              </div>

              <div>
                <label htmlFor="co-instructions" className="block text-xs font-semibold text-[#1E1B18] mb-1">
                  Delivery Instructions (Optional)
                </label>
                <input
                  id="co-instructions"
                  type="text"
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="Call upon arrival at main gate"
                  className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
                className="w-full py-3.5 rounded-full bg-[#1E1B18] text-white text-sm font-semibold hover:bg-black cursor-pointer"
              >
                Continue to Payment Method
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#1E1B18] font-display flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#FF6B1A]" />
                Payment Method
              </h2>

              <div className="flex items-start justify-between gap-4 p-4 rounded-2xl border border-[#FF6B1A] bg-[#FFF5EC]">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FF6B1A]/12 text-[#FF6B1A] flex items-center justify-center shrink-0 mt-0.5">
                    <Banknote className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#1E1B18]">Cash on Delivery</p>
                    <p className="text-xs text-[#5A544E] mt-0.5 leading-relaxed">
                      Pay in Bangladeshi Taka (৳) cash directly to our rider when your meal arrives. Initial payment status starts as Pending.
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold shrink-0 text-[#16A34A]">
                  Only Method
                </span>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-3 rounded-full border border-[#E5DDD2] text-sm font-semibold text-[#1E1B18] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 py-3 rounded-full bg-[#1E1B18] text-white text-sm font-semibold hover:bg-black cursor-pointer"
                >
                  Review & Confirm
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#1E1B18] font-display flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#16A34A]" />
                Final Order Confirmation
              </h2>

              <div className="bg-[#FDF8F2] border border-[#EFE6DA] rounded-2xl p-4 space-y-2 text-sm">
                <p className="font-semibold text-[#1E1B18]">
                  Deliver to: {customerName} ({customerPhone})
                </p>
                <p className="text-[#5A544E]">
                  {streetAddress}, {area}, {district}
                </p>
                {deliveryInstructions && (
                  <p className="text-xs text-[#706B65]">Note: {deliveryInstructions}</p>
                )}
                <p className="text-xs font-semibold text-[#FF6B1A] pt-1">
                  Payment: Cash on Delivery (৳ BDT) · Payment Status: Pending
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-3 rounded-full border border-[#E5DDD2] text-sm font-semibold text-[#1E1B18] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={placing}
                  onClick={() => void handlePlaceOrder()}
                  className="flex-1 min-w-[200px] py-3.5 px-5 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#EA5B0C] disabled:opacity-50 transition-colors cursor-pointer shadow-sm"
                >
                  {placing ? 'Placing Order...' : `Confirm & Place Order · ${formatBDT(cartTotals.total)}`}
                </button>
              </div>
            </div>
          )}

          {formError && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}
        </div>

        {/* Right Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-6 space-y-5 shadow-foodi-card">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E1B18] font-display">Order Summary</h2>
            <span className="inline-flex items-center gap-1 text-xs text-[#706B65]">
              <Truck className="w-3.5 h-3.5" />
              {cartRestaurant?.deliveryTimeMin}–{cartRestaurant?.deliveryTimeMax} min
            </span>
          </div>

          <div className="divide-y divide-[#F4EDE4] max-h-64 overflow-y-auto">
            {cartItems.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#1E1B18] truncate">
                    {item.quantity} × {item.name}
                  </p>
                  {item.selectedSize && <p className="text-xs text-[#706B65]">{item.selectedSize}</p>}
                </div>
                <span className="font-mono-num font-semibold text-[#1E1B18] shrink-0">
                  {formatBDT(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = applyCouponCode(couponInput);
              setCouponNotice({ ok: res.ok, text: res.message });
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1 min-w-0">
              <Tag className="w-4 h-4 text-[#706B65] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon code (ARO50)"
                aria-label="Checkout coupon code"
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-2xl bg-[#1E1B18] text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              Apply
            </button>
          </form>
          {couponNotice && (
            <p className={`text-xs ${couponNotice.ok ? 'text-[#16A34A]' : 'text-red-600'}`}>
              {couponNotice.text}
            </p>
          )}

          <div className="space-y-2 text-sm border-t border-[#EFE6DA] pt-4">
            <div className="flex justify-between text-[#706B65]">
              <span>Subtotal</span>
              <span className="font-mono-num text-[#1E1B18]">{formatBDT(cartTotals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#706B65]">
              <span>Delivery Fee</span>
              <span className="font-mono-num text-[#1E1B18]">
                {cartTotals.deliveryFee === 0 ? 'Free' : formatBDT(cartTotals.deliveryFee)}
              </span>
            </div>
            {cartTotals.discount > 0 && (
              <div className="flex justify-between text-[#16A34A]">
                <span>Coupon Discount</span>
                <span className="font-mono-num">-{formatBDT(cartTotals.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-[#1E1B18] pt-2 border-t border-[#EFE6DA]">
              <span>Grand Total</span>
              <span className="font-mono-num">{formatBDT(cartTotals.total)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#706B65] bg-[#FDF8F2] p-3 rounded-2xl border border-[#EFE6DA]">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>Free delivery unlocks automatically above ৳1,000.</span>
          </div>
        </aside>
      </div>
    </div>
  );
};
