import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  calculateUnitPriceWithOptions,
  canCustomerCancelOrder,
  formatBDT,
  getAllowedNextStatuses,
  sanitizeDocId,
  validateBdPhone,
} from './commerce';

test('formatBDT formats Bangladeshi Taka cleanly without decimals', () => {
  assert.equal(formatBDT(450), '৳450');
  assert.equal(formatBDT(1250), '৳1,250');
  assert.equal(formatBDT(0), '৳0');
});

test('validateBdPhone validates Bangladesh mobile numbers across formats', () => {
  assert.deepEqual(validateBdPhone('01712345678'), { valid: true, normalized: '01712345678' });
  assert.deepEqual(validateBdPhone('+8801812-345678'), { valid: true, normalized: '01812345678' });
  assert.deepEqual(validateBdPhone('8801912345678'), { valid: true, normalized: '01912345678' });
  assert.equal(validateBdPhone('01212345678').valid, false);
  assert.equal(validateBdPhone('0171234').valid, false);
});

test('calculateCartTotals computes subtotal, free delivery, flat/percent coupons, and grand total', () => {
  const items = [
    { unitPrice: 480, quantity: 2 },
    { unitPrice: 140, quantity: 1 },
  ];
  // Subtotal = 1100
  const noCoupon = calculateCartTotals(items, 60, 1000, null);
  assert.equal(noCoupon.subtotal, 1100);
  assert.equal(noCoupon.deliveryFee, 0);
  assert.equal(noCoupon.freeDeliveryQualified, true);
  assert.equal(noCoupon.total, 1100);
  assert.equal(noCoupon.itemCount, 3);

  const flatCoupon = calculateCartTotals(
    [{ unitPrice: 400, quantity: 1 }],
    60,
    1000,
    {
      id: 'c1',
      code: 'ARO50',
      title: '50 Off',
      discountType: 'flat',
      discountValue: 50,
      minOrder: 300,
      isActive: true,
    },
  );
  assert.equal(flatCoupon.subtotal, 400);
  assert.equal(flatCoupon.deliveryFee, 60);
  assert.equal(flatCoupon.discount, 50);
  assert.equal(flatCoupon.total, 410);

  const pctCoupon = calculateCartTotals(
    items,
    60,
    1500,
    {
      id: 'c2',
      code: 'WELCOME20',
      title: '20% Off',
      discountType: 'percent',
      discountValue: 20,
      minOrder: 500,
      maxDiscount: 150,
      isActive: true,
    },
  );
  assert.equal(pctCoupon.discount, 150); // 20% of 1100 = 220, capped at 150
  assert.equal(pctCoupon.total, 1100 + 60 - 150);

  const unmetMin = calculateCartTotals([{ unitPrice: 200, quantity: 1 }], 60, 1000, {
    id: 'c3',
    code: 'DHAKA100',
    title: '100 Off',
    discountType: 'flat',
    discountValue: 100,
    minOrder: 600,
    isActive: true,
  });
  assert.equal(unmetMin.discount, 0);
  assert.ok(unmetMin.couponError?.includes('৳600'));
});

test('order cancellation and role state transitions obey business rules', () => {
  assert.equal(canCustomerCancelOrder('Order Placed'), true);
  assert.equal(canCustomerCancelOrder('Order Confirmed'), true);
  assert.equal(canCustomerCancelOrder('Preparing'), false);
  assert.equal(canCustomerCancelOrder('Delivered'), false);

  assert.deepEqual(getAllowedNextStatuses('Order Placed', 'owner'), ['Order Confirmed', 'Cancelled']);
  assert.deepEqual(getAllowedNextStatuses('Ready for Pickup', 'delivery'), ['Out for Delivery']);
  assert.deepEqual(getAllowedNextStatuses('Out for Delivery', 'delivery'), ['Delivered']);
  assert.deepEqual(getAllowedNextStatuses('Delivered', 'delivery'), []);
});

test('calculateUnitPriceWithOptions and sanitizeDocId behave deterministically', () => {
  assert.equal(calculateUnitPriceWithOptions(350, 120, [40, 60]), 570);
  assert.equal(sanitizeDocId('item-01$bad*id'), 'item-01_bad_id');
});
