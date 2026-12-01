import React from 'react';
import { Heart, Home, ShoppingBag, ShoppingCart, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const MobileBottomNav: React.FC = () => {
  const { route, navigate, firebaseUser, cartTotals, setCartOpen } = useApp();
  const pathname = route.split('?')[0] || '/';
  const isFavTab = route.includes('tab=favorites');

  const isHome = pathname === '/' || pathname === '';
  const isOrders = pathname.startsWith('/orders');
  const isFavorites = pathname === '/account' && isFavTab;
  const isProfile = (pathname === '/account' && !isFavTab) || pathname === '/auth';

  return (
    <nav
      aria-label="Mobile navigation bar"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EFE6DA] shadow-[0_-8px_28px_-8px_rgba(30,27,24,0.12)]"
    >
      <div className="max-w-lg mx-auto grid grid-cols-5 items-center h-[60px] px-1">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Home"
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer transition-colors ${
            isHome ? 'text-[#FF6B1A]' : 'text-[#706B65] hover:text-[#1E1B18]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold tracking-tight leading-none">Home</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/orders')}
          aria-label="Orders"
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer transition-colors ${
            isOrders ? 'text-[#FF6B1A]' : 'text-[#706B65] hover:text-[#1E1B18]'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="text-[10px] font-semibold tracking-tight leading-none">Orders</span>
        </button>

        {/* Elevated Center Bag Button matching reference */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open bag (${cartTotals.itemCount} items)`}
            className="relative -mt-6 w-14 h-14 rounded-full bg-gradient-to-br from-[#FF7A2F] to-[#FF5500] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(255,107,26,0.42)] ring-4 ring-[#FDF8F2] active:scale-95 transition-transform cursor-pointer"
          >
            <ShoppingCart className="w-6 h-6" />
            {cartTotals.itemCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-[#1E1B18] text-white text-[10px] font-bold font-mono-num flex items-center justify-center border-2 border-white">
                {cartTotals.itemCount}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate(firebaseUser ? '/account?tab=favorites' : '/auth')}
          aria-label="Favorites"
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer transition-colors ${
            isFavorites ? 'text-[#FF6B1A]' : 'text-[#706B65] hover:text-[#1E1B18]'
          }`}
        >
          <Heart className={`w-5 h-5 ${isFavorites ? 'fill-[#FF6B1A]' : ''}`} />
          <span className="text-[10px] font-semibold tracking-tight leading-none">Favorites</span>
        </button>

        <button
          type="button"
          onClick={() => navigate(firebaseUser ? '/account' : '/auth')}
          aria-label="Profile"
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer transition-colors ${
            isProfile ? 'text-[#FF6B1A]' : 'text-[#706B65] hover:text-[#1E1B18]'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-semibold tracking-tight leading-none">Profile</span>
        </button>
      </div>
    </nav>
  );
};
