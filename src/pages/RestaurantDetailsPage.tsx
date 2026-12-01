import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock, Heart, MapPin, Phone, Search, Star } from 'lucide-react';
import { FoodImage } from '../components/BrandAndMedia';
import { FoodCard } from '../components/CatalogCards';
import { useApp } from '../context/AppContext';
import { DEFAULT_OPERATING_HOURS } from '../data/seedCatalog';
import { t } from '../i18n/translations';
import { createReviewDoc, fetchOperatingHours } from '../lib/firestoreService';
import type { OperatingHour } from '../types';
import { formatBDT, sanitizeDocId } from '../utils/commerce';

export const RestaurantDetailsPage: React.FC<{ restaurantId: string }> = ({ restaurantId }) => {
  const {
    restaurants,
    foods,
    reviews,
    navigate,
    lang,
    firebaseUser,
    emailVerified,
    userProfile,
    toggleFavorite,
    isFavorited,
    pushToast,
  } = useApp();

  const restaurant = useMemo(
    () => restaurants.find((r) => r.id === restaurantId || r.slug === restaurantId) ?? null,
    [restaurants, restaurantId],
  );

  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [hours, setHours] = useState<Omit<OperatingHour, 'restaurantId'>[]>(DEFAULT_OPERATING_HOURS);
  const [showHours, setShowHours] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!restaurant) return;
    fetchOperatingHours(restaurant.id)
      .then((list) => {
        if (list.length > 0) setHours(list);
      })
      .catch(() => {
        // Fallback to default hours if subcollection not seeded
      });
  }, [restaurant]);

  const restaurantFoods = useMemo(
    () => (restaurant ? foods.filter((f) => f.restaurantId === restaurant.id) : []),
    [foods, restaurant],
  );

  const menuCategories = useMemo(() => {
    const set = new Set<string>(restaurantFoods.map((f) => f.categoryName));
    return ['All', ...Array.from(set)];
  }, [restaurantFoods]);

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return restaurantFoods.filter((f) => {
      if (selectedCategory !== 'All' && f.categoryName !== selectedCategory) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [restaurantFoods, selectedCategory, menuSearch]);

  const restaurantReviews = useMemo(
    () => (restaurant ? reviews.filter((rev) => rev.restaurantId === restaurant.id) : []),
    [reviews, restaurant],
  );

  if (!restaurant) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#202124] font-display">Restaurant not found</h1>
        <button
          type="button"
          onClick={() => navigate('/restaurants')}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#FF6B35] text-white text-sm font-semibold cursor-pointer"
        >
          Back to Restaurants
        </button>
      </div>
    );
  }

  const favored = isFavorited('restaurant', restaurant.id);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !emailVerified) {
      pushToast('Sign in required', 'Verify your account to post a review.', 'info');
      navigate('/auth');
      return;
    }
    if (reviewComment.trim().length < 4) {
      pushToast('Short comment', 'Please write at least 4 characters.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await createReviewDoc({
        id: sanitizeDocId(`rev_${restaurant.id}_${firebaseUser.uid}_${Date.now()}`),
        restaurantId: restaurant.id,
        customerId: firebaseUser.uid,
        customerName: userProfile?.displayName || firebaseUser.displayName || 'Foodie Aro Diner',
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewComment('');
      pushToast('Review published', 'Thank you for sharing your dining feedback.');
    } catch {
      pushToast('Could not submit review', 'Ensure your account is verified and catalog is synced.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <button
        type="button"
        onClick={() => navigate('/restaurants')}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#5A544E] hover:text-[#1E1B18] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Restaurants
      </button>

      {/* Cover & Identity Header */}
      <section className="bg-white border border-[#EFE6DA] rounded-3xl overflow-hidden shadow-foodi-card">
        <div className="relative h-56 sm:h-72 bg-[#F5ECE1]">
          <FoodImage
            src={restaurant.coverImage}
            alt={restaurant.name}
            title={restaurant.name}
            category={restaurant.cuisine}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-4 sm:right-6 flex flex-wrap items-end justify-between gap-3 text-white">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#FF6B1A] text-white font-bold text-base sm:text-lg flex items-center justify-center shadow-md font-display shrink-0">
                {restaurant.logoText || restaurant.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-white/85 truncate">
                  {restaurant.cuisine} · {restaurant.priceTier} ·{' '}
                  {restaurant.isOpen ? t(lang, 'openNow') : t(lang, 'closedNow')}
                </p>
                <h1 className="text-xl sm:text-3xl font-bold font-display truncate">
                  {lang === 'bn' && restaurant.nameBn ? restaurant.nameBn : restaurant.name}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                void toggleFavorite({
                  targetType: 'restaurant',
                  targetId: restaurant.id,
                  title: restaurant.name,
                  subtitle: `${restaurant.cuisine} · ${restaurant.area}`,
                  imageUrl: restaurant.coverImage,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 text-[#1E1B18] text-xs font-semibold hover:bg-white cursor-pointer shrink-0 shadow-sm"
            >
              <Heart className={`w-4 h-4 ${favored ? 'fill-[#FF6B1A] text-[#FF6B1A]' : ''}`} />
              {favored ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-sm text-[#5A544E] leading-relaxed max-w-3xl">
            {lang === 'bn' && restaurant.descriptionBn ? restaurant.descriptionBn : restaurant.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[#1E1B18] pt-3 border-t border-[#F4EDE4]">
            <span className="inline-flex items-center gap-1.5 font-semibold font-mono-num">
              <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
              {restaurant.rating.toFixed(1)} ({restaurant.reviewCount} reviews)
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono-num">
              <Clock className="w-4 h-4 text-[#706B65]" />
              {restaurant.deliveryTimeMin}–{restaurant.deliveryTimeMax} min
            </span>
            <span className="font-mono-num">
              Delivery: <strong>{formatBDT(restaurant.deliveryFee)}</strong>
            </span>
            <span className="font-mono-num">
              Min Order: <strong>{formatBDT(restaurant.minOrder)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#5A544E]">
              <MapPin className="w-4 h-4 text-[#FF6B1A] shrink-0" />
              <span>{restaurant.address || `${restaurant.area}, ${restaurant.district}`}</span>
            </span>
            {restaurant.phone && (
              <span className="inline-flex items-center gap-1.5 font-mono-num text-[#5A544E]">
                <Phone className="w-4 h-4 text-[#706B65] shrink-0" />
                {restaurant.phone}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowHours((v) => !v)}
              className="text-xs font-semibold text-[#FF6B1A] hover:underline cursor-pointer"
            >
              {showHours ? 'Hide Hours' : 'Opening Hours'}
            </button>
          </div>

          {showHours && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-3 border-t border-[#F4EDE4]">
              {hours.map((h) => (
                <div key={h.day} className="bg-[#FDF8F2] border border-[#EFE6DA] rounded-2xl p-2.5 text-xs">
                  <p className="font-semibold text-[#1E1B18]">{h.day}</p>
                  <p className="text-[#706B65] font-mono-num mt-0.5">
                    {h.isClosed ? 'Closed' : `${h.openTime} – ${h.closeTime}`}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Complete Food Menu */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 bg-[#F3ECE2] p-1 rounded-2xl overflow-x-auto no-scrollbar max-w-full">
            {menuCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#5A544E]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#706B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder="Search within menu..."
              aria-label="Search within restaurant menu"
              className="w-full pl-10 pr-3 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-white focus:outline-none focus:border-[#FF6B1A]"
            />
          </div>
        </div>

        {filteredMenu.length === 0 ? (
          <div className="bg-white border border-[#EFE6DA] rounded-3xl p-10 text-center shadow-foodi-card">
            <p className="text-sm text-[#706B65]">No dishes match your search in this kitchen.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredMenu.map((food) => (
              <FoodCard key={food.id} food={food} />
            ))}
          </div>
        )}
      </section>

      {/* Reviews & Write Review */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-[#EFE6DA]">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-bold text-[#1E1B18] font-display">
            Customer Reviews ({restaurantReviews.length})
          </h2>
          {restaurantReviews.length === 0 ? (
            <p className="text-sm text-[#706B65]">Be the first verified diner to review {restaurant.name}.</p>
          ) : (
            <div className="space-y-3">
              {restaurantReviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#EFE6DA] rounded-2xl p-4 space-y-1.5 shadow-foodi-card">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1E1B18] truncate">{rev.customerName}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-mono-num font-semibold shrink-0">
                      <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                      {rev.rating}
                    </span>
                  </div>
                  <p className="text-sm text-[#5A544E]">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={(e) => void handleReviewSubmit(e)} className="lg:col-span-5 bg-white border border-[#EFE6DA] rounded-3xl p-6 space-y-4 self-start shadow-foodi-card">
          <h3 className="text-base font-bold text-[#1E1B18] font-display">Leave a Review</h3>
          <div>
            <label htmlFor="review-rating" className="block text-xs font-semibold text-[#5A544E] mb-1">
              Rating
            </label>
            <select
              id="review-rating"
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2]"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="review-comment" className="block text-xs font-semibold text-[#5A544E] mb-1">
              Your Feedback
            </label>
            <textarea
              id="review-comment"
              rows={3}
              required
              maxLength={600}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="How was the food quality, packaging, and delivery speed?"
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
            />
          </div>
          <button
            type="submit"
            disabled={submittingReview}
            className="w-full py-3 rounded-full bg-[#1E1B18] text-white text-sm font-semibold hover:bg-black disabled:opacity-50 cursor-pointer"
          >
            {submittingReview ? 'Submitting...' : 'Publish Review'}
          </button>
        </form>
      </section>
    </div>
  );
};
