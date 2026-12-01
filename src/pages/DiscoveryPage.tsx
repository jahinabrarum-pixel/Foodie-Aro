import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { RestaurantCard } from '../components/CatalogCards';
import { useApp } from '../context/AppContext';
import { BD_DISTRICTS } from '../utils/commerce';

export const DiscoveryPage: React.FC = () => {
  const { restaurants, categories, foods, route } = useApp();

  const initialParams = useMemo(() => {
    const queryStr = route.includes('?') ? route.split('?')[1] : '';
    const sp = new URLSearchParams(queryStr);
    return {
      q: sp.get('q') || '',
      cat: sp.get('category') || 'All',
    };
  }, [route]);

  const [search, setSearch] = useState(initialParams.q);
  const [cuisineFilter, setCuisineFilter] = useState(initialParams.cat);
  const [districtFilter, setDistrictFilter] = useState('All');
  const [priceTier, setPriceTier] = useState('All');
  const [minRating, setMinRating] = useState(0);
  const [maxDelivery, setMaxDelivery] = useState(0);
  const [openOnly, setOpenOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'fee'>('popular');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = restaurants.filter((r) => {
      if (q) {
        const matchesRest =
          r.name.toLowerCase().includes(q) ||
          r.cuisine.toLowerCase().includes(q) ||
          r.area.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q);
        const matchesFood = foods.some(
          (f) => f.restaurantId === r.id && f.name.toLowerCase().includes(q),
        );
        if (!matchesRest && !matchesFood) return false;
      }
      if (cuisineFilter !== 'All') {
        const cLow = cuisineFilter.toLowerCase();
        const restMatch = r.cuisine.toLowerCase().includes(cLow);
        const foodMatch = foods.some(
          (f) => f.restaurantId === r.id && f.categoryName.toLowerCase().includes(cLow),
        );
        if (!restMatch && !foodMatch) return false;
      }
      if (districtFilter !== 'All' && r.district !== districtFilter) return false;
      if (priceTier !== 'All' && r.priceTier !== priceTier) return false;
      if (minRating > 0 && r.rating < minRating) return false;
      if (maxDelivery > 0 && r.deliveryTimeMax > maxDelivery) return false;
      if (openOnly && !r.isOpen) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'fee') return a.deliveryFee - b.deliveryFee;
      return b.reviewCount - a.reviewCount;
    });
  }, [restaurants, foods, search, cuisineFilter, districtFilter, priceTier, minRating, maxDelivery, openOnly, sortBy]);

  const resetFilters = () => {
    setSearch('');
    setCuisineFilter('All');
    setDistrictFilter('All');
    setPriceTier('All');
    setMinRating(0);
    setMaxDelivery(0);
    setOpenOnly(false);
    setSortBy('popular');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="w-1.5 h-7 rounded-full bg-[#FF6B1A] shrink-0 mt-1" aria-hidden="true" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B18] font-display">
              Explore Restaurants
            </h1>
            <p className="text-xs sm:text-sm text-[#706B65] mt-1">
              Filter by cuisine, price tier, rating, delivery speed, and open status.
            </p>
          </div>
        </div>
        <p className="text-xs sm:text-sm font-medium text-[#5A544E] font-mono-num">
          Showing {filtered.length} of {restaurants.length} kitchens
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#EFE6DA] rounded-3xl p-4 sm:p-5 shadow-foodi-card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#706B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurant or dish..."
              aria-label="Search restaurants"
              className="w-full pl-10 pr-3 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
            />
          </div>

          <select
            value={cuisineFilter}
            onChange={(e) => setCuisineFilter(e.target.value)}
            aria-label="Filter by cuisine or category"
            className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
          >
            <option value="All">All Cuisines & Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            aria-label="Filter by district"
            className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
          >
            <option value="All">All Bangladesh Districts</option>
            {BD_DISTRICTS.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'popular' | 'rating' | 'fee')}
            aria-label="Sort restaurants"
            className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#E5DDD2] bg-[#FDF8F2] focus:outline-none focus:border-[#FF6B1A]"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="fee">Sort: Lowest Delivery Fee</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F4EDE4]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-[#706B65] mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters:
            </span>

            {(['All', '$', '$$', '$$$'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setPriceTier(tier)}
                className={`px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer min-h-[34px] ${
                  priceTier === tier
                    ? 'bg-[#1E1B18] text-white'
                    : 'bg-[#F5EFE6] text-[#5A544E] hover:text-[#1E1B18]'
                }`}
              >
                {tier === 'All' ? 'Any Price' : tier}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setMinRating(minRating === 4.7 ? 0 : 4.7)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer min-h-[34px] ${
                minRating === 4.7
                  ? 'bg-[#FF6B1A] text-white'
                  : 'bg-[#F5EFE6] text-[#5A544E] hover:text-[#1E1B18]'
              }`}
            >
              4.7+ Rated
            </button>

            <button
              type="button"
              onClick={() => setMaxDelivery(maxDelivery === 35 ? 0 : 35)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer min-h-[34px] ${
                maxDelivery === 35
                  ? 'bg-[#FF6B1A] text-white'
                  : 'bg-[#F5EFE6] text-[#5A544E] hover:text-[#1E1B18]'
              }`}
            >
              Under 35 min
            </button>

            <button
              type="button"
              onClick={() => setOpenOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer min-h-[34px] ${
                openOnly
                  ? 'bg-[#16A34A] text-white'
                  : 'bg-[#F5EFE6] text-[#5A544E] hover:text-[#1E1B18]'
              }`}
            >
              Open Now
            </button>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#706B65] hover:text-[#1E1B18] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-10 sm:p-12 text-center shadow-foodi-card">
          <h2 className="text-lg font-bold text-[#1E1B18] font-display">No matching restaurants found</h2>
          <p className="text-sm text-[#706B65] mt-1">
            Try clearing a few filters or exploring another Bangladesh district.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-6 py-2.5 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#EA5B0C] cursor-pointer"
          >
            Show All Kitchens
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filtered.map((r) => (
            <RestaurantCard key={r.id} restaurant={r} />
          ))}
        </div>
      )}
    </div>
  );
};
