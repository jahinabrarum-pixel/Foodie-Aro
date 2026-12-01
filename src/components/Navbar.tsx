import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, MapPin, Menu, ShoppingBag, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { BD_DISTRICTS } from '../utils/commerce';
import { BrandMark } from './BrandAndMedia';

export const Navbar: React.FC = () => {
  const {
    route,
    navigate,
    lang,
    setLang,
    selectedDistrict,
    selectedArea,
    setLocation,
    firebaseUser,
    role,
    notifications,
    markNotificationRead,
    cartTotals,
    setCartOpen,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const locRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (locRef.current && !locRef.current.contains(target)) setLocOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const dashboardHref =
    role === 'admin' ? '/admin' : role === 'owner' ? '/owner' : role === 'delivery' ? '/delivery' : '/account';

  const navItems = [
    { label: t(lang, 'navExplore'), href: '/restaurants' },
    { label: t(lang, 'navTrack'), href: '/orders' },
    { label: 'Favorites', href: '/account?tab=favorites' },
    { label: t(lang, 'navAccount'), href: firebaseUser ? '/account' : '/auth' },
    ...(role !== 'customer' ? [{ label: t(lang, 'navDashboard'), href: dashboardHref }] : []),
  ];

  const handleNav = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setLocOpen(false);
    setNotifOpen(false);
    navigate(href);
  };

  const currentDistrictObj = BD_DISTRICTS.find((d) => d.name === selectedDistrict) ?? BD_DISTRICTS[0];

  return (
    <header className="sticky top-0 z-40 bg-[#FDF8F2]/92 backdrop-blur-md border-b border-[#EFE6DA]/80">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleNav(e, '/')}
          className="inline-flex items-center gap-2 text-base sm:text-xl font-bold tracking-tight text-[#1E1B18] whitespace-nowrap shrink-0 font-display min-w-0"
        >
          <BrandMark className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
          <span className="truncate">{t(lang, 'brand')}</span>
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links (Desktop) */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#5A544E]" aria-label="Primary navigation">
          {navItems.map((item) => {
            const pathOnly = item.href.split('?')[0];
            const active =
              item.href.includes('?')
                ? route === item.href
                : route === pathOnly || (pathOnly !== '/' && route.startsWith(pathOnly) && !route.includes('tab=favorites'));
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleNav(e, item.href)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
                  active
                    ? 'text-[#FF6B1A] border-[#FF6B1A] font-semibold'
                    : 'border-transparent hover:text-[#1E1B18] hover:border-[#E2DCD2]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Location Pill + Notification Bell + Desktop Bag */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Interactive Location Selector Pill matching reference */}
          <div className="relative" ref={locRef}>
            <button
              type="button"
              onClick={() => {
                setLocOpen((v) => !v);
                setNotifOpen(false);
              }}
              aria-expanded={locOpen}
              aria-label={`Change delivery location: ${selectedArea}, ${selectedDistrict}`}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full bg-[#1E1B18]/90 text-white text-xs font-medium hover:bg-[#1E1B18] transition-colors cursor-pointer max-w-[132px] sm:max-w-[200px] min-h-[38px] shadow-xs"
            >
              <MapPin className="w-3.5 h-3.5 text-[#FF6B1A] shrink-0" />
              <span className="truncate">{selectedArea}</span>
              <ChevronDown className="w-3.5 h-3.5 text-white/75 shrink-0" />
            </button>

            {locOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 sm:w-72 bg-white border border-[#EFE6DA] rounded-2xl shadow-foodi-elevated p-4 z-50 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#1E1B18] font-display">{t(lang, 'deliveringTo')}</p>
                  <button
                    type="button"
                    onClick={() => setLocOpen(false)}
                    aria-label="Close location selector"
                    className="p-1 rounded-lg text-[#706B65] hover:bg-[#FDF8F2] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2.5">
                  <div>
                    <label htmlFor="nav-district" className="block text-[11px] font-semibold text-[#706B65] mb-1">
                      District
                    </label>
                    <select
                      id="nav-district"
                      value={selectedDistrict}
                      onChange={(e) => {
                        const d = BD_DISTRICTS.find((x) => x.name === e.target.value) ?? BD_DISTRICTS[0];
                        setLocation(d.name, d.areas[0]);
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#E5DDD2] bg-[#FDF8F2] text-[#1E1B18] focus:outline-none focus:border-[#FF6B1A]"
                    >
                      {BD_DISTRICTS.map((d) => (
                        <option key={d.name} value={d.name}>
                          {lang === 'bn' ? d.nameBn : d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="nav-area" className="block text-[11px] font-semibold text-[#706B65] mb-1">
                      Area / Thana
                    </label>
                    <select
                      id="nav-area"
                      value={selectedArea}
                      onChange={(e) => {
                        setLocation(selectedDistrict, e.target.value);
                        setLocOpen(false);
                      }}
                      className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-[#E5DDD2] bg-[#FDF8F2] text-[#1E1B18] focus:outline-none focus:border-[#FF6B1A]"
                    >
                      {currentDistrictObj.areas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#F4EDE4] flex items-center justify-between">
                  <span className="text-[11px] text-[#706B65]">Language</span>
                  <div className="inline-flex rounded-lg bg-[#F5EFE6] p-0.5">
                    <button
                      type="button"
                      onClick={() => setLang('en')}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                        lang === 'en' ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#706B65]'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang('bn')}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                        lang === 'bn' ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#706B65]'
                      }`}
                    >
                      বাংলা
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Notification Bell matching reference */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setLocOpen(false);
              }}
              aria-expanded={notifOpen}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1E1B18]/90 text-white hover:bg-[#1E1B18] flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-xs"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B1A] text-white text-[10px] font-bold flex items-center justify-center font-mono-num">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white border border-[#EFE6DA] rounded-2xl shadow-foodi-elevated p-4 z-50 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#1E1B18] font-display">Order Updates</p>
                  {firebaseUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/account?tab=notifications');
                      }}
                      className="text-[11px] font-semibold text-[#FF6B1A] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/auth');
                      }}
                      className="text-[11px] font-semibold text-[#FF6B1A] hover:underline cursor-pointer"
                    >
                      Sign in
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#706B65] py-2">
                    {firebaseUser
                      ? 'No alerts yet. Live order updates will appear here.'
                      : 'Sign in to receive live order updates and offers.'}
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {notifications.slice(0, 4).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          void markNotificationRead(n.id);
                          setNotifOpen(false);
                          navigate('/orders');
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                          n.isRead ? 'border-[#EFE6DA] bg-[#FDF8F2]' : 'border-[#FF6B1A]/35 bg-[#FFF6EE]'
                        }`}
                      >
                        <p className="font-semibold text-[#1E1B18] line-clamp-1">{n.title}</p>
                        <p className="text-[#706B65] line-clamp-2 mt-0.5">{n.message}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Primary Bag Button (Desktop & Tablet) */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping bag with ${cartTotals.itemCount} items`}
            className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#EA5B0C] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-xs min-h-[40px]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t(lang, 'cartButton')}</span>
            <span className="font-mono-num text-xs bg-white/20 px-1.5 py-0.5 rounded-full">
              {cartTotals.itemCount}
            </span>
          </button>

          {/* Tablet Menu Toggle (between md and lg where desktop links hide) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="hidden md:inline-flex lg:hidden p-2 rounded-full border border-[#E5DDD2] bg-white text-[#1E1B18] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Tablet Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-[#EFE6DA] px-4 py-3 space-y-2 shadow-lg">
          <nav className="flex flex-wrap gap-2" aria-label="Tablet navigation">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleNav(e, item.href)}
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-[#1E1B18] hover:bg-[#FFF5EC] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};
