import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Search,
  Star,
} from 'lucide-react';
import {
  CravingLineIcon,
  FoodImage,
  HeroUnderlineSvg,
  QuickCategoryIllustration,
  ScooterDeliveryIllustration,
} from '../components/BrandAndMedia';
import { CardSkeleton, FoodCard, RestaurantCard } from '../components/CatalogCards';
import { useApp } from '../context/AppContext';
import { HERO_IMAGE } from '../data/seedCatalog';
import { t } from '../i18n/translations';
import { subscribeNewsletterDoc } from '../lib/firestoreService';
import { formatBDT } from '../utils/commerce';
import { useGsapReveal } from '../utils/useGsapReveal';

const QUICK_CATEGORIES = [
  { key: 'burger', label: 'Burger', labelBn: 'বার্গার', cat: 'Burger' },
  { key: 'pizza', label: 'Pizza', labelBn: 'পিজ্জা', cat: 'Pizza' },
  { key: 'rice', label: 'Rice', labelBn: 'রাইস', cat: 'Biryani' },
  { key: 'drinks', label: 'Drinks', labelBn: 'পানীয়', cat: 'Drinks' },
  { key: 'cake', label: 'Cake', labelBn: 'কেক', cat: 'Desserts' },
  { key: 'more', label: 'More', labelBn: 'আরও', cat: '' },
];

export const HomePage: React.FC = () => {
  const {
    lang,
    selectedDistrict,
    selectedArea,
    navigate,
    restaurants,
    categories,
    foods,
    reviews,
    catalogLoading,
    toggleFavorite,
    isFavorited,
    pushToast,
  } = useApp();

  const pageRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dishTab, setDishTab] = useState<'bestsellers' | 'offers' | 'trending'>('bestsellers');
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useGsapReveal(pageRef, [catalogLoading]);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { restaurants: [], foods: [] };
    return {
      restaurants: restaurants
        .filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.cuisine.toLowerCase().includes(q) ||
            r.area.toLowerCase().includes(q),
        )
        .slice(0, 3),
      foods: foods
        .filter((f) => f.name.toLowerCase().includes(q) || f.categoryName.toLowerCase().includes(q))
        .slice(0, 4),
    };
  }, [searchQuery, restaurants, foods]);

  const featuredRestaurants = useMemo(() => {
    const inDistrict = restaurants.filter((r) => r.district === selectedDistrict);
    const pool = inDistrict.length >= 3 ? inDistrict : restaurants;
    return pool.slice(0, 6);
  }, [restaurants, selectedDistrict]);

  const spotlightList = useMemo(
    () => (featuredRestaurants.length > 0 ? featuredRestaurants.slice(0, 5) : restaurants.slice(0, 5)),
    [featuredRestaurants, restaurants],
  );
  const activeSpotlight = spotlightList[spotlightIdx % Math.max(1, spotlightList.length)];

  const activeDishes = useMemo(() => {
    if (dishTab === 'offers') return foods.filter((f) => f.isSpecialOffer).slice(0, 6);
    if (dishTab === 'trending') return foods.filter((f) => f.isTrending).slice(0, 6);
    return foods.filter((f) => f.isBestSeller).slice(0, 6);
  }, [foods, dishTab]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = encodeURIComponent(searchQuery.trim());
    navigate(q ? `/restaurants?q=${q}` : '/restaurants');
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      pushToast('Invalid email', 'Please enter a valid email address.', 'error');
      return;
    }
    setSubscribing(true);
    try {
      await subscribeNewsletterDoc(trimmed);
      setNewsletterEmail('');
      pushToast('Subscribed', 'Weekly Foodie Aro offers will arrive in your inbox.');
    } catch {
      pushToast('Could not subscribe', 'Please try again in a moment.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div ref={pageRef} className="space-y-10 sm:space-y-14">
      {/* Hero Section with Warm Peach Ambient Backdrop */}
      <section className="relative bg-gradient-to-b from-[#FFEFDF] via-[#FDF6ED] to-[#FDF8F2] pt-5 sm:pt-8 pb-6 sm:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            {/* Hero Copy & Sleek Dark Search Bar */}
            <div className="lg:col-span-6 space-y-4 sm:space-y-5 min-w-0" data-gsap="hero">
              <p className="text-xs sm:text-sm font-bold tracking-wider uppercase text-[#FF6B1A]">
                {t(lang, 'goodFoodKicker')} · {selectedArea}, {selectedDistrict}
              </p>

              <h1 className="text-[clamp(1.85rem,4.4vw,3.35rem)] font-bold text-[#1E1B18] leading-[1.1] tracking-tight font-display">
                {lang === 'en' ? (
                  <>
                    Craving Dhaka’s finest kitchens,{' '}
                    <span className="relative inline-block text-[#FF6B1A]">
                      delivered hot.
                      <HeroUnderlineSvg className="absolute -bottom-1 left-0 w-full h-3 pointer-events-none" />
                    </span>
                  </>
                ) : (
                  t(lang, 'heroTitle')
                )}
              </h1>

              <p className="text-sm sm:text-base text-[#5A544E] leading-relaxed max-w-lg">
                {t(lang, 'heroSubtitle')}
              </p>

              {/* Dark Glassmorphic Search Bar matching reference */}
              <div className="relative max-w-xl pt-1 z-30">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex items-center gap-2 bg-[#1E1B18] p-1.5 sm:p-2 rounded-full sm:rounded-2xl shadow-foodi-elevated border border-white/10"
                >
                  <div className="relative flex-1 min-w-0 flex items-center">
                    <Search className="w-4 h-4 text-white/65 ml-3 sm:ml-3.5 shrink-0" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t(lang, 'searchPlaceholder')}
                      aria-label="Search restaurants and food"
                      className="w-full min-w-0 px-2.5 sm:px-3 py-2 text-xs sm:text-sm bg-transparent text-white placeholder:text-white/55 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    aria-label={t(lang, 'findFood')}
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-full sm:rounded-xl bg-gradient-to-br from-[#FF7A2F] to-[#FF5500] text-white flex items-center justify-center hover:brightness-110 transition-all cursor-pointer shrink-0 shadow-sm"
                  >
                    <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </form>

                {(suggestions.restaurants.length > 0 || suggestions.foods.length > 0) && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#EFE6DA] rounded-2xl shadow-foodi-elevated p-2.5 z-40 space-y-1.5">
                    {suggestions.restaurants.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => navigate(`/restaurants/${r.id}`)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-[#FFF5EC] text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1E1B18] truncate">{r.name}</p>
                          <p className="text-xs text-[#706B65] truncate">
                            {r.cuisine} · {r.area}, {r.district}
                          </p>
                        </div>
                        <span className="text-xs font-mono-num text-[#FF6B1A] font-semibold shrink-0">
                          {r.deliveryTimeMin}–{r.deliveryTimeMax}m
                        </span>
                      </button>
                    ))}
                    {suggestions.foods.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => navigate(`/food/${f.id}`)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-[#FFF5EC] text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#1E1B18] truncate">{f.name}</p>
                          <p className="text-xs text-[#706B65] truncate">{f.restaurantName}</p>
                        </div>
                        <span className="text-xs font-mono-num font-semibold text-[#1E1B18] shrink-0">
                          {formatBDT(f.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[#5A544E]">
                <span className="whitespace-nowrap">
                  <strong className="text-[#1E1B18] font-mono-num">25–35 min</strong> avg. delivery
                </span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="whitespace-nowrap">
                  <strong className="text-[#1E1B18] font-mono-num">৳0</strong> delivery over ৳1,000
                </span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="whitespace-nowrap">Cash on Delivery</span>
              </div>
            </div>

            {/* Hero Dish Photography */}
            <div className="lg:col-span-6 relative" data-gsap="hero">
              <div className="relative rounded-3xl overflow-hidden bg-[#F3E6D6] aspect-[4/3] lg:h-[380px] lg:w-full shadow-foodi-elevated border-2 border-white/90">
                <FoodImage
                  src={HERO_IMAGE}
                  alt="Authentic Bangladeshi Kacchi Biryani served steaming hot"
                  title="Old Dhaka Culinary Craft"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 text-white pointer-events-none">
                  <div className="bg-black/50 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/15">
                    <p className="text-[11px] text-white/80 font-medium">Signature Dish</p>
                    <p className="text-xs sm:text-sm font-bold font-display">Old Dhaka Royal Kacchi</p>
                  </div>
                  <div className="bg-white/92 backdrop-blur-md text-[#1E1B18] px-3 py-1.5 rounded-full text-xs font-bold font-mono-num shadow-sm flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    4.9
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Floating Quick Category Dock matching reference */}
          <div
            data-gsap="hero"
            className="mt-6 sm:mt-8 bg-white/95 backdrop-blur-md rounded-3xl p-2.5 sm:p-4 shadow-foodi-card border border-white"
          >
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-3">
              {QUICK_CATEGORIES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    navigate(
                      item.cat
                        ? `/restaurants?category=${encodeURIComponent(item.cat)}`
                        : '/restaurants',
                    )
                  }
                  className="group flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-2xl hover:bg-[#FFF5EC] transition-colors cursor-pointer min-h-[76px]"
                >
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#FDF6ED] group-hover:bg-white border border-[#F3E9DD] flex items-center justify-center transition-transform duration-150 group-hover:-translate-y-0.5 shadow-2xs">
                    <QuickCategoryIllustration type={item.key} className="w-7 h-7 sm:w-8 sm:h-8" />
                  </div>
                  <span className="text-[11px] sm:text-xs font-semibold text-[#1E1B18] truncate max-w-full">
                    {lang === 'bn' ? item.labelBn : item.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Explore by Craving Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6" data-gsap="section">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-1.5 h-6 rounded-full bg-[#FF6B1A] shrink-0" aria-hidden="true" />
            <h2 className="text-lg sm:text-2xl font-bold text-[#1E1B18] font-display truncate">
              {t(lang, 'categoriesTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/restaurants')}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#FF6B1A] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            {t(lang, 'browseRestaurants')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4" data-gsap="stagger-grid">
          {categories
            .filter((c) => c.isActive)
            .slice(0, 8)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                data-gsap="card"
                onClick={() => navigate(`/restaurants?category=${encodeURIComponent(cat.name)}`)}
                className="group bg-white border border-[#EFE6DA] hover:border-[#FF6B1A]/50 hover:bg-[#FFF9F2] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center justify-center text-center gap-2 shadow-foodi-card transition-all duration-150 hover:-translate-y-0.5 cursor-pointer min-h-[96px]"
              >
                <div className="text-[#1E1B18] group-hover:text-[#FF6B1A] transition-colors">
                  <CravingLineIcon slug={cat.slug || cat.name} className="w-7 h-7" />
                </div>
                <span className="text-xs sm:text-sm font-bold text-[#1E1B18] truncate max-w-full font-display">
                  {lang === 'bn' && cat.nameBn ? cat.nameBn : cat.name}
                </span>
              </button>
            ))}
        </div>
      </section>

      {/* Featured Restaurants Spotlight + Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6" data-gsap="section">
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-1.5 h-6 rounded-full bg-[#FF6B1A] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-lg sm:text-2xl font-bold text-[#1E1B18] font-display truncate">
                {t(lang, 'featuredTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-[#706B65] mt-0.5">{t(lang, 'featuredSub')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/restaurants')}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#FF6B1A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            See All
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Featured Spotlight Banner matching reference */}
        {activeSpotlight && (
          <div className="space-y-3">
            <div className="relative rounded-3xl overflow-hidden bg-[#1E1B18] h-64 sm:h-80 lg:h-[340px] shadow-foodi-elevated">
              <FoodImage
                src={activeSpotlight.coverImage}
                alt={activeSpotlight.name}
                title={activeSpotlight.name}
                category={activeSpotlight.cuisine}
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-transparent" />

              <button
                type="button"
                aria-label={
                  isFavorited('restaurant', activeSpotlight.id)
                    ? `Remove ${activeSpotlight.name} from favorites`
                    : `Save ${activeSpotlight.name} to favorites`
                }
                onClick={() =>
                  void toggleFavorite({
                    targetType: 'restaurant',
                    targetId: activeSpotlight.id,
                    title: activeSpotlight.name,
                    subtitle: `${activeSpotlight.cuisine} · ${activeSpotlight.area}`,
                    imageUrl: activeSpotlight.coverImage,
                  })
                }
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-white hover:text-[#FF6B1A] transition-colors cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${
                    isFavorited('restaurant', activeSpotlight.id) ? 'fill-[#FF6B1A] text-[#FF6B1A]' : ''
                  }`}
                />
              </button>

              <div className="absolute inset-y-0 left-0 flex flex-col justify-between p-5 sm:p-8 max-w-lg text-white">
                <div className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-xs font-semibold font-mono-num">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  <span>{activeSpotlight.rating.toFixed(1)}</span>
                  <span className="text-white/75">({activeSpotlight.reviewCount}+)</span>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-2xl sm:text-3xl font-bold font-display leading-tight">
                    {lang === 'bn' && activeSpotlight.nameBn
                      ? activeSpotlight.nameBn
                      : activeSpotlight.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/80 line-clamp-2">
                    {activeSpotlight.cuisine} · {activeSpotlight.area}, {activeSpotlight.district} ·{' '}
                    {activeSpotlight.deliveryTimeMin}–{activeSpotlight.deliveryTimeMax} min
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/restaurants/${activeSpotlight.id}`)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#1E1B18] text-xs sm:text-sm font-bold hover:bg-[#FFF5EC] transition-colors cursor-pointer shadow-sm"
                    >
                      Order Now
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {spotlightList.length > 1 && (
                <div className="hidden sm:flex items-center gap-2 absolute bottom-4 right-4">
                  <button
                    type="button"
                    aria-label="Previous featured restaurant"
                    onClick={() =>
                      setSpotlightIdx((i) => (i - 1 + spotlightList.length) % spotlightList.length)
                    }
                    className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next featured restaurant"
                    onClick={() => setSpotlightIdx((i) => (i + 1) % spotlightList.length)}
                    className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-black/70 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {spotlightList.length > 1 && (
              <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Featured restaurant slides">
                {spotlightList.map((r, idx) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-label={`Show ${r.name}`}
                    onClick={() => setSpotlightIdx(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === spotlightIdx % spotlightList.length
                        ? 'w-6 bg-[#FF6B1A]'
                        : 'w-2 bg-[#DED5C8] hover:bg-[#C7BCB0]'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Featured Restaurants Grid */}
        {catalogLoading && featuredRestaurants.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[1, 2, 3].map((n) => (
              <CardSkeleton key={n} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6" data-gsap="stagger-grid">
            {featuredRestaurants.map((rest) => (
              <RestaurantCard key={rest.id} restaurant={rest} />
            ))}
          </div>
        )}
      </section>

      {/* Popular Picks / Offers / Trending */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6" data-gsap="section">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-1.5 h-6 rounded-full bg-[#FF6B1A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-lg sm:text-2xl font-bold text-[#1E1B18] font-display">
                {dishTab === 'bestsellers'
                  ? t(lang, 'popularPicksTitle')
                  : dishTab === 'offers'
                    ? t(lang, 'specialOffersTitle')
                    : t(lang, 'trendingTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-[#706B65] mt-0.5">{t(lang, 'popularPicksSub')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
            <div className="inline-flex rounded-2xl bg-[#F3ECE2] p-1 overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setDishTab('bestsellers')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  dishTab === 'bestsellers'
                    ? 'bg-white text-[#1E1B18] shadow-xs'
                    : 'text-[#706B65] hover:text-[#1E1B18]'
                }`}
              >
                Popular
              </button>
              <button
                type="button"
                onClick={() => setDishTab('offers')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  dishTab === 'offers'
                    ? 'bg-white text-[#1E1B18] shadow-xs'
                    : 'text-[#706B65] hover:text-[#1E1B18]'
                }`}
              >
                Offers
              </button>
              <button
                type="button"
                onClick={() => setDishTab('trending')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  dishTab === 'trending'
                    ? 'bg-white text-[#1E1B18] shadow-xs'
                    : 'text-[#706B65] hover:text-[#1E1B18]'
                }`}
              >
                Trending
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('/restaurants')}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#FF6B1A] hover:underline whitespace-nowrap cursor-pointer"
            >
              See All
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6" data-gsap="stagger-grid">
          {activeDishes.map((food) => (
            <FoodCard key={food.id} food={food} />
          ))}
        </div>
      </section>

      {/* Dark Fast Delivery & Promo Banner matching reference */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12" data-gsap="section">
        <div className="relative overflow-hidden rounded-3xl bg-[#1A1816] text-white p-6 sm:p-9 shadow-foodi-elevated">
          <div
            className="absolute -left-16 -top-16 w-72 h-72 rounded-full bg-[#FF6B1A]/20 blur-3xl pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
              <div className="shrink-0">
                <ScooterDeliveryIllustration className="w-20 h-16 sm:w-24 sm:h-20" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold font-display">
                  {t(lang, 'fastDeliveryTitle')}
                </h2>
                <p className="text-xs sm:text-sm text-white/80 max-w-md leading-relaxed">
                  {t(lang, 'fastDeliverySub')} Use code <strong className="text-[#FFB84D] font-mono-num">ARO50</strong> for ৳50 off orders over ৳300, or enjoy free delivery above ৳1,000.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#1E1B18] text-xs sm:text-sm font-bold hover:bg-[#FFF5EC] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
            >
              Track Order
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Testimonials */}
        <div>
          <h2 className="text-lg sm:text-2xl font-bold text-[#1E1B18] font-display mb-5">
            {t(lang, 'testimonialsTitle')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6" data-gsap="stagger-grid">
            {reviews.slice(0, 3).map((rev) => (
              <div
                key={rev.id}
                data-gsap="card"
                className="bg-white border border-[#EFE6DA] rounded-3xl p-6 shadow-foodi-card flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-[#F59E0B]">
                    {Array.from({ length: Math.round(rev.rating) }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-[#F59E0B]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#1E1B18] leading-relaxed">“{rev.comment}”</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#706B65] pt-3 border-t border-[#F4EDE4]">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                  <span className="font-semibold text-[#1E1B18] truncate">{rev.customerName}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Newsletter */}
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-6 sm:p-10 shadow-foodi-card flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-lg">
            <h2 className="text-lg sm:text-2xl font-bold text-[#1E1B18] font-display">
              {t(lang, 'newsletterTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-[#706B65] mt-1">{t(lang, 'newsletterSub')}</p>
          </div>
          <form onSubmit={(e) => void handleNewsletter(e)} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder={t(lang, 'newsletterPlaceholder')}
              aria-label="Newsletter email"
              className="w-full sm:w-72 px-4 py-3 rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] text-sm focus:outline-none focus:border-[#FF6B1A]"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="px-6 py-3 rounded-2xl bg-[#1E1B18] text-white text-sm font-semibold hover:bg-black disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {subscribing ? 'Saving...' : t(lang, 'subscribeBtn')}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
