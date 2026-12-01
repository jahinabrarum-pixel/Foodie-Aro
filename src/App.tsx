import React from 'react';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { DeliveryDashboardPage } from './pages/DeliveryDashboardPage';
import { DiscoveryPage } from './pages/DiscoveryPage';
import { FoodDetailsPage } from './pages/FoodDetailsPage';
import { HomePage } from './pages/HomePage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import { RestaurantDetailsPage } from './pages/RestaurantDetailsPage';

const RouterView: React.FC = () => {
  const { route, navigate, setCartOpen } = useApp();
  const pathname = route.split('?')[0] || '/';

  const wrap = (node: React.ReactNode) => (
    <div key={pathname} className="page-enter">
      {node}
    </div>
  );

  if (pathname === '/' || pathname === '') {
    return wrap(<HomePage />);
  }
  if (pathname === '/restaurants') {
    return wrap(<DiscoveryPage />);
  }
  if (pathname.startsWith('/restaurants/')) {
    const id = decodeURIComponent(pathname.replace('/restaurants/', ''));
    return wrap(<RestaurantDetailsPage restaurantId={id} />);
  }
  if (pathname.startsWith('/food/')) {
    const id = decodeURIComponent(pathname.replace('/food/', ''));
    return wrap(<FoodDetailsPage foodId={id} />);
  }
  if (pathname === '/cart') {
    setTimeout(() => setCartOpen(true), 0);
    return wrap(<DiscoveryPage />);
  }
  if (pathname === '/checkout') {
    return wrap(<CheckoutPage />);
  }
  if (pathname === '/orders') {
    return wrap(<OrderTrackingPage />);
  }
  if (pathname.startsWith('/orders/')) {
    const id = decodeURIComponent(pathname.replace('/orders/', ''));
    return wrap(<OrderTrackingPage orderId={id} />);
  }
  if (pathname === '/account') {
    return wrap(<AccountPage />);
  }
  if (pathname === '/auth') {
    return wrap(<AuthPage />);
  }
  if (pathname === '/admin') {
    return wrap(<AdminDashboardPage />);
  }
  if (pathname === '/owner') {
    return wrap(<OwnerDashboardPage />);
  }
  if (pathname === '/delivery') {
    return wrap(<DeliveryDashboardPage />);
  }

  return wrap(
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="text-2xl font-bold text-[#1E1B18] font-display">Page not found</h1>
      <p className="text-sm text-[#706B65]">The page you requested does not exist on Foodie Aro.</p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="px-6 py-2.5 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold cursor-pointer"
      >
        Back to Home
      </button>
    </div>,
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <div className="min-h-screen flex flex-col bg-[#FDF8F2] text-[#1E1B18]">
          <Navbar />
          <main className="flex-1 min-w-0">
            <RouterView />
          </main>
          <Footer />
          <MobileBottomNav />
          <CartDrawer />
          <ToastContainer />
        </div>
      </AppProvider>
    </ErrorBoundary>
  );
}
