import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { BrandMark } from './BrandAndMedia';

export const Footer: React.FC = () => {
  const { navigate, lang, setLang, settings } = useApp();

  const go = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    navigate(to);
  };

  return (
    <footer className="bg-white border-t border-[#EFE6DA] mt-16 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
          <div className="space-y-4">
            <a href="/" onClick={(e) => go(e, '/')} className="inline-flex items-center gap-2.5 font-display text-lg font-bold text-[#1E1B18]">
              <BrandMark className="w-9 h-9" />
              <span>{t(lang, 'brand')}</span>
            </a>
            <p className="text-sm text-[#706B65] leading-relaxed">{t(lang, 'footerTagline')}</p>
            <div className="inline-flex rounded-xl bg-[#F5EFE6] p-1">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  lang === 'en' ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#706B65] hover:text-[#1E1B18]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  lang === 'bn' ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#706B65] hover:text-[#1E1B18]'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#1E1B18] font-display mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm text-[#706B65]">
              <li>
                <a href="/restaurants" onClick={(e) => go(e, '/restaurants')} className="hover:text-[#FF6B1A] transition-colors">
                  Browse Restaurants
                </a>
              </li>
              <li>
                <a href="/orders" onClick={(e) => go(e, '/orders')} className="hover:text-[#FF6B1A] transition-colors">
                  Order Tracking
                </a>
              </li>
              <li>
                <a href="/checkout" onClick={(e) => go(e, '/checkout')} className="hover:text-[#FF6B1A] transition-colors">
                  Checkout
                </a>
              </li>
              <li>
                <a
                  href="/account?tab=favorites"
                  onClick={(e) => go(e, '/account?tab=favorites')}
                  className="hover:text-[#FF6B1A] transition-colors"
                >
                  Saved Favorites
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#1E1B18] font-display mb-4">Operations</h3>
            <ul className="space-y-2.5 text-sm text-[#706B65]">
              <li>
                <a href="/owner" onClick={(e) => go(e, '/owner')} className="hover:text-[#FF6B1A] transition-colors">
                  Restaurant Owner Portal
                </a>
              </li>
              <li>
                <a href="/delivery" onClick={(e) => go(e, '/delivery')} className="hover:text-[#FF6B1A] transition-colors">
                  Delivery Staff Portal
                </a>
              </li>
              <li>
                <a href="/admin" onClick={(e) => go(e, '/admin')} className="hover:text-[#FF6B1A] transition-colors">
                  Admin Console
                </a>
              </li>
              <li>
                <a href="/auth" onClick={(e) => go(e, '/auth')} className="hover:text-[#FF6B1A] transition-colors">
                  Sign In / Register
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#1E1B18] font-display mb-4">Bangladesh Support</h3>
            <ul className="space-y-3 text-sm text-[#706B65]">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#FF6B1A] shrink-0 mt-0.5" />
                <span>Dhaka, Chattogram, Sylhet, Rajshahi, Khulna</span>
              </li>
              <li className="flex items-center gap-2 font-mono-num">
                <Phone className="w-4 h-4 text-[#FF6B1A] shrink-0" />
                <span className="truncate">{settings.supportPhone || '+880 1700-008899'}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#FF6B1A] shrink-0" />
                <span className="truncate">{settings.supportEmail || 'support@foodiearo.com.bd'}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#EFE6DA] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#706B65] text-center sm:text-left">
          <p>© {new Date().getFullYear()} Foodie Aro Bangladesh. All rights reserved.</p>
          <p>Currency: Bangladeshi Taka (৳ BDT) · Cash on Delivery</p>
        </div>
      </div>
    </footer>
  );
};
