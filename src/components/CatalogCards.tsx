import React from 'react';
import { Clock, Heart, ShoppingCart, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import type { FoodItem, Restaurant } from '../types';
import { formatBDT } from '../utils/commerce';
import { FoodImage } from './BrandAndMedia';

export const RestaurantCard: React.FC<{ restaurant: Restaurant }> = ({ restaurant }) => {
  const { navigate, lang, toggleFavorite, isFavorited } = useApp();
  const favored = isFavorited('restaurant', restaurant.id);
  const name = lang === 'bn' && restaurant.nameBn ? restaurant.nameBn : restaurant.name;

  return (
    <article
      data-gsap="card"
      className="group bg-white border border-[#EFE6DA] rounded-3xl overflow-hidden shadow-foodi-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-foodi-elevated flex flex-col"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F7EFE5]">
        <button
          type="button"
          onClick={() => navigate(`/restaurants/${restaurant.id}`)}
          aria-label={`View ${restaurant.name}`}
          className="w-full h-full block cursor-pointer text-left"
        >
          <FoodImage
            src={restaurant.coverImage}
            alt={restaurant.name}
            title={restaurant.name}
            category={restaurant.cuisine}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>
        <button
          type="button"
          aria-label={favored ? `Remove ${restaurant.name} from favorites` : `Save ${restaurant.name} to favorites`}
          onClick={() =>
            void toggleFavorite({
              targetType: 'restaurant',
              targetId: restaurant.id,
              title: restaurant.name,
              subtitle: `${restaurant.cuisine} · ${restaurant.area}`,
              imageUrl: restaurant.coverImage,
            })
          }
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm border border-white/80 flex items-center justify-center text-[#1E1B18] hover:text-[#FF6B1A] transition-colors cursor-pointer shadow-sm"
        >
          <Heart className={`w-4 h-4 ${favored ? 'fill-[#FF6B1A] text-[#FF6B1A]' : ''}`} />
        </button>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#706B65]">
            <span className="truncate">{restaurant.cuisine} · {restaurant.area}</span>
            <span
              className={`font-semibold shrink-0 ${
                restaurant.isOpen ? 'text-[#16A34A]' : 'text-[#706B65]'
              }`}
            >
              {restaurant.isOpen ? t(lang, 'openNow') : t(lang, 'closedNow')}
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/restaurants/${restaurant.id}`)}
            className="mt-1.5 text-base sm:text-lg font-bold text-[#1E1B18] hover:text-[#FF6B1A] transition-colors text-left font-display line-clamp-1 cursor-pointer w-full"
          >
            {name}
          </button>
        </div>

        <div className="pt-2.5 border-t border-[#F4EDE4] flex items-center justify-between gap-2 text-xs text-[#5A544E]">
          <span className="inline-flex items-center gap-1 font-semibold text-[#1E1B18] font-mono-num shrink-0">
            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            {restaurant.rating.toFixed(1)}
            <span className="text-[#706B65] font-normal">({restaurant.reviewCount})</span>
          </span>
          <span className="inline-flex items-center gap-1 font-mono-num truncate">
            <Clock className="w-3.5 h-3.5 text-[#706B65] shrink-0" />
            {restaurant.deliveryTimeMin}–{restaurant.deliveryTimeMax} {t(lang, 'mins')}
          </span>
          <span className="font-mono-num font-semibold text-[#1E1B18] shrink-0">
            {restaurant.deliveryFee === 0 ? t(lang, 'free') : formatBDT(restaurant.deliveryFee)}
          </span>
        </div>
      </div>
    </article>
  );
};

export const FoodCard: React.FC<{ food: FoodItem }> = ({ food }) => {
  const { navigate, addToCart, lang, toggleFavorite, isFavorited, restaurants } = useApp();
  const favored = isFavorited('food', food.id);
  const name = lang === 'bn' && food.nameBn ? food.nameBn : food.name;
  const rest = restaurants.find((r) => r.id === food.restaurantId);

  return (
    <article
      data-gsap="card"
      className="group bg-white border border-[#EFE6DA] rounded-3xl overflow-hidden shadow-foodi-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-foodi-elevated flex flex-col p-2.5 sm:p-3"
    >
      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#F7EFE5]">
        <button
          type="button"
          onClick={() => navigate(`/food/${food.id}`)}
          aria-label={`View ${food.name} details`}
          className="w-full h-full block cursor-pointer text-left"
        >
          <FoodImage
            src={food.imageUrl}
            alt={food.name}
            title={food.name}
            category={food.categoryName}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        </button>
        <button
          type="button"
          aria-label={favored ? `Remove ${food.name} from favorites` : `Save ${food.name} to favorites`}
          onClick={() =>
            void toggleFavorite({
              targetType: 'food',
              targetId: food.id,
              title: food.name,
              subtitle: `${food.restaurantName} · ${formatBDT(food.price)}`,
              imageUrl: food.imageUrl,
            })
          }
          className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-black/45 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white hover:bg-white hover:text-[#FF6B1A] transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${favored ? 'fill-[#FF6B1A] text-[#FF6B1A]' : ''}`} />
        </button>
      </div>

      <div className="pt-3 px-1 pb-1 flex-1 flex flex-col justify-between gap-2.5 min-w-0">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => navigate(`/food/${food.id}`)}
            className="text-[15px] sm:text-base font-bold text-[#1E1B18] hover:text-[#FF6B1A] transition-colors text-left font-display line-clamp-1 cursor-pointer w-full"
          >
            {name}
          </button>
          <p className="text-xs text-[#706B65] truncate mt-0.5">{food.restaurantName}</p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-bold text-[#1E1B18] font-mono-num">
                {formatBDT(food.price)}
              </span>
              {food.originalPrice && food.originalPrice > food.price && (
                <span className="text-[11px] text-[#706B65] line-through font-mono-num">
                  {formatBDT(food.originalPrice)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#706B65] mt-0.5 font-mono-num">
              <span className="inline-flex items-center gap-0.5 font-semibold text-[#1E1B18]">
                <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                {food.rating.toFixed(1)}
              </span>
              {rest && (
                <span className="inline-flex items-center gap-0.5 truncate">
                  <Clock className="w-3 h-3 shrink-0" />
                  {rest.deliveryTimeMin}–{rest.deliveryTimeMax}m
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!food.isAvailable}
            onClick={() =>
              void addToCart({
                foodId: food.id,
                restaurantId: food.restaurantId,
                restaurantName: food.restaurantName,
                name: food.name,
                imageUrl: food.imageUrl,
                unitPrice: food.price,
                quantity: 1,
                selectedSize: food.sizes?.[0]?.label,
                selectedSpice: food.spiceLevels?.[0],
              })
            }
            aria-label={`Add ${food.name} to bag`}
            className="w-10 h-10 rounded-xl bg-[#FF6B1A] text-white flex items-center justify-center hover:bg-[#EA5B0C] disabled:opacity-45 transition-all active:scale-95 cursor-pointer shrink-0 shadow-xs"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
};

export const CardSkeleton: React.FC = () => (
  <div className="bg-white border border-[#EFE6DA] rounded-3xl p-3 space-y-3 animate-pulse">
    <div className="aspect-[4/3] rounded-2xl bg-[#F4ECE1]" />
    <div className="space-y-2 px-1">
      <div className="h-4 w-3/4 rounded-md bg-[#F4ECE1]" />
      <div className="h-3 w-1/2 rounded-md bg-[#F4ECE1]" />
    </div>
    <div className="flex items-center justify-between pt-1 px-1">
      <div className="h-5 w-16 rounded-md bg-[#F4ECE1]" />
      <div className="w-10 h-10 rounded-xl bg-[#F4ECE1]" />
    </div>
  </div>
);
