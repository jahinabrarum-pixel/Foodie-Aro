import React, { useMemo, useState } from 'react';
import { ArrowLeft, Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import { FoodImage } from '../components/BrandAndMedia';
import { FoodCard } from '../components/CatalogCards';
import { useApp } from '../context/AppContext';
import { calculateUnitPriceWithOptions, formatBDT } from '../utils/commerce';

export const FoodDetailsPage: React.FC<{ foodId: string }> = ({ foodId }) => {
  const { foods, restaurants, navigate, addToCart, setCartOpen, lang } = useApp();

  const food = useMemo(() => foods.find((f) => f.id === foodId) ?? null, [foods, foodId]);
  const restaurant = useMemo(
    () => (food ? restaurants.find((r) => r.id === food.restaurantId) ?? null : null),
    [restaurants, food],
  );

  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [selectedSpice, setSelectedSpice] = useState<string>('');
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  if (!food) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card space-y-4">
          <h1 className="text-2xl font-bold text-[#1E1B18] font-display">Dish not found</h1>
          <button
            type="button"
            onClick={() => navigate('/restaurants')}
            className="px-6 py-2.5 rounded-full bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Browse Menu
          </button>
        </div>
      </div>
    );
  }

  const sizeOption = food.sizes?.[selectedSizeIdx];
  const spiceOptions = food.spiceLevels ?? [];
  const activeSpice = selectedSpice || spiceOptions[0] || '';
  const toppingOptions = food.toppings ?? [];

  const toppingPrices = toppingOptions
    .filter((tp) => selectedToppings.includes(tp.label))
    .map((tp) => tp.price);

  const unitPrice = calculateUnitPriceWithOptions(food.price, sizeOption?.priceDelta ?? 0, toppingPrices);
  const lineTotal = unitPrice * quantity;

  const relatedFoods = foods
    .filter((f) => f.id !== food.id && (f.categoryId === food.categoryId || f.restaurantId === food.restaurantId))
    .slice(0, 3);

  const toggleTopping = (label: string) => {
    setSelectedToppings((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label],
    );
  };

  const handleAdd = async () => {
    await addToCart({
      foodId: food.id,
      restaurantId: food.restaurantId,
      restaurantName: food.restaurantName,
      name: food.name,
      imageUrl: food.imageUrl,
      unitPrice,
      quantity,
      selectedSize: sizeOption?.label,
      selectedSpice: activeSpice || undefined,
      extraToppings: selectedToppings,
      notes: notes.trim() || undefined,
    });
    setCartOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10 sm:space-y-12">
      <button
        type="button"
        onClick={() => navigate(restaurant ? `/restaurants/${restaurant.id}` : '/restaurants')}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#5A544E] hover:text-[#1E1B18] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {restaurant ? `Back to ${restaurant.name}` : 'Back to Restaurants'}
      </button>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-6">
          <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-[#EFE6DA] bg-white shadow-foodi-card">
            <FoodImage
              src={food.imageUrl}
              alt={food.name}
              title={food.name}
              category={food.categoryName}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-8 space-y-6 shadow-foodi-card">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#706B65]">
              <span>
                {food.restaurantName} · {food.categoryName}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#1E1B18] font-mono-num">
                <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                {food.rating.toFixed(1)} · {food.orderCount}+ ordered
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B18] font-display mt-1.5">
              {lang === 'bn' && food.nameBn ? food.nameBn : food.name}
            </h1>
            <p className="text-sm text-[#5A544E] mt-2 leading-relaxed">
              {lang === 'bn' && food.descriptionBn ? food.descriptionBn : food.description}
            </p>
            <div className="flex items-baseline gap-2.5 mt-3">
              <span className="text-2xl font-bold text-[#1E1B18] font-mono-num">{formatBDT(unitPrice)}</span>
              {food.originalPrice && food.originalPrice > food.price && (
                <span className="text-sm text-[#706B65] line-through font-mono-num">
                  {formatBDT(food.originalPrice)}
                </span>
              )}
            </div>
          </div>

          {/* Sizes */}
          {food.sizes && food.sizes.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#F4EDE4]">
              <p className="text-xs font-semibold text-[#1E1B18]">Portion Size</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {food.sizes.map((sz, idx) => (
                  <button
                    key={sz.label}
                    type="button"
                    onClick={() => setSelectedSizeIdx(idx)}
                    className={`px-3.5 py-2.5 rounded-2xl border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer min-h-[44px] ${
                      selectedSizeIdx === idx
                        ? 'border-[#FF6B1A] bg-[#FFF5EC] text-[#1E1B18]'
                        : 'border-[#E5DDD2] bg-[#FDF8F2] text-[#5A544E]'
                    }`}
                  >
                    <span className="truncate">{sz.label}</span>
                    <span className="font-mono-num shrink-0">
                      {sz.priceDelta > 0 ? `+${formatBDT(sz.priceDelta)}` : 'Included'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Spice Levels */}
          {spiceOptions.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#F4EDE4]">
              <p className="text-xs font-semibold text-[#1E1B18]">Preparation & Spice</p>
              <div className="flex flex-wrap gap-2">
                {spiceOptions.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSelectedSpice(sp)}
                    className={`px-3.5 py-2 rounded-2xl border text-xs font-semibold transition-colors cursor-pointer min-h-[38px] ${
                      activeSpice === sp
                        ? 'border-[#1E1B18] bg-[#1E1B18] text-white'
                        : 'border-[#E5DDD2] bg-[#FDF8F2] text-[#5A544E]'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Extra Toppings */}
          {toppingOptions.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[#F4EDE4]">
              <p className="text-xs font-semibold text-[#1E1B18]">Optional Add-ons & Sides</p>
              <div className="space-y-2">
                {toppingOptions.map((tp) => {
                  const checked = selectedToppings.includes(tp.label);
                  return (
                    <label
                      key={tp.label}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] cursor-pointer hover:border-[#FF6B1A] min-h-[44px]"
                    >
                      <span className="flex items-center gap-2.5 text-xs font-medium text-[#1E1B18] min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTopping(tp.label)}
                          className="accent-[#FF6B1A] w-4 h-4 shrink-0"
                        />
                        <span className="truncate">{tp.label}</span>
                      </span>
                      <span className="text-xs font-semibold font-mono-num text-[#5A544E] shrink-0">
                        +{formatBDT(tp.price)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Kitchen Note */}
          <div>
            <label htmlFor="dish-notes" className="block text-xs font-semibold text-[#1E1B18] mb-1">
              Special Instructions (Optional)
            </label>
            <input
              id="dish-notes"
              type="text"
              maxLength={200}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Less oil, extra fried shallots, ring doorbell..."
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
            />
          </div>

          {/* Quantity + Add CTA */}
          <div className="pt-3 border-t border-[#F4EDE4] flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 bg-[#F5EFE6] rounded-2xl p-1">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-10 rounded-xl bg-white text-[#1E1B18] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-9 text-center text-sm font-bold font-mono-num">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                className="w-10 h-10 rounded-xl bg-white text-[#1E1B18] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!food.isAvailable}
              onClick={() => void handleAdd()}
              className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#EA5B0C] disabled:opacity-50 transition-colors cursor-pointer shadow-sm"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>{food.isAvailable ? `Add to bag · ${formatBDT(lineTotal)}` : 'Currently Unavailable'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Related Recommendations */}
      {relatedFoods.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-6 rounded-full bg-[#FF6B1A] shrink-0" aria-hidden="true" />
            <h2 className="text-xl font-bold text-[#1E1B18] font-display">Related Dishes You May Enjoy</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {relatedFoods.map((rf) => (
              <FoodCard key={rf.id} food={rf} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
