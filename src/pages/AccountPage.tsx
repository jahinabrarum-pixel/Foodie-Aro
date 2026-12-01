import React, { useEffect, useState } from 'react';
import { Bell, Heart, KeyRound, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  deleteUserAddressDoc,
  saveUserAddressDoc,
  updateUserProfileDoc,
} from '../lib/firestoreService';
import { BD_DISTRICTS, formatBDT, sanitizeDocId, validateBdPhone } from '../utils/commerce';

type AccountTab = 'profile' | 'addresses' | 'orders' | 'favorites' | 'notifications' | 'security';
const VALID_TABS: AccountTab[] = ['profile', 'addresses', 'orders', 'favorites', 'notifications', 'security'];

export const AccountPage: React.FC = () => {
  const {
    route,
    firebaseUser,
    emailVerified,
    userProfile,
    role,
    addresses,
    favorites,
    orders,
    notifications,
    markNotificationRead,
    toggleFavorite,
    changePassword,
    logout,
    navigate,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<AccountTab>('profile');
  const [displayName, setDisplayName] = useState(userProfile?.displayName || firebaseUser?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [defaultDistrict, setDefaultDistrict] = useState(userProfile?.defaultDistrict || 'Dhaka');
  const [defaultArea, setDefaultArea] = useState(userProfile?.defaultArea || 'Banani');

  // Sync active tab with ?tab= query parameter
  useEffect(() => {
    const queryString = route.split('?')[1] || '';
    const requestedTab = new URLSearchParams(queryString).get('tab') as AccountTab | null;
    if (requestedTab && VALID_TABS.includes(requestedTab)) {
      setTab(requestedTab);
    }
  }, [route]);

  // New Address state
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('Dhaka');
  const [addrArea, setAddrArea] = useState('Banani');
  const [addrStreet, setAddrStreet] = useState('');

  // Password state
  const [newPass, setNewPass] = useState('');

  if (!firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-8 shadow-foodi-card space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF1E5] text-[#FF6B1A] flex items-center justify-center mx-auto">
            <User className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E1B18] font-display">Customer Account</h1>
          <p className="text-sm text-[#6B6259]">Sign in to manage your profile, saved addresses, favorites, and order history.</p>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="px-6 py-2.5 rounded-full bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.trim()) {
      const check = validateBdPhone(phone);
      if (!check.valid) {
        pushToast('Invalid phone', check.error, 'error');
        return;
      }
    }
    await updateUserProfileDoc(firebaseUser.uid, {
      displayName: displayName.trim(),
      phone: phone.trim(),
      defaultDistrict,
      defaultArea,
    });
    pushToast('Profile saved', 'Your Foodie Aro profile has been updated.');
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateBdPhone(addrPhone);
    if (!check.valid) {
      pushToast('Invalid phone', check.error, 'error');
      return;
    }
    await saveUserAddressDoc(firebaseUser.uid, {
      id: sanitizeDocId(`addr_${Date.now()}`),
      label: addrLabel.trim() || 'Home',
      recipientName: displayName || firebaseUser.displayName || 'Recipient',
      phone: check.normalized,
      district: addrDistrict,
      area: addrArea,
      streetAddress: addrStreet.trim(),
      isDefault: addresses.length === 0,
    });
    setAddrStreet('');
    setAddrPhone('');
    pushToast('Address saved', 'Added to your delivery address book.');
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 6) {
      pushToast('Weak password', 'Password must be at least 6 characters.', 'error');
      return;
    }
    try {
      await changePassword(newPass);
      setNewPass('');
    } catch (err) {
      pushToast('Re-authentication needed', err instanceof Error ? err.message : 'Please sign in again before changing password.', 'error');
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-5 sm:space-y-6">
      <div className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-6 shadow-foodi-card flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#6B6259] capitalize">
            Role: <span className="text-[#1E1B18]">{role}</span> ·{' '}
            <span className={emailVerified ? 'text-[#16A34A]' : 'text-amber-700'}>
              {emailVerified ? 'Verified Account' : 'Email Unverified'}
            </span>
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E1B18] font-display truncate mt-0.5">
            {userProfile?.displayName || firebaseUser.displayName || firebaseUser.email}
          </h1>
          <p className="text-sm text-[#6B6259] truncate">{firebaseUser.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {role !== 'customer' && (
            <button
              type="button"
              onClick={() => navigate(role === 'admin' ? '/admin' : role === 'owner' ? '/owner' : '/delivery')}
              className="px-4 py-2 rounded-full bg-[#1E1B18] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Open {role.toUpperCase()} Console
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#EFE6DA] text-xs font-semibold text-[#1E1B18] hover:bg-[#FDF8F2] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs: scrollable single-strip on mobile */}
      <div className="flex items-center gap-1.5 bg-[#F6EDE2] p-1.5 rounded-2xl overflow-x-auto no-scrollbar">
        {[
          { id: 'profile' as const, label: 'Profile', icon: User },
          { id: 'addresses' as const, label: `Addresses (${addresses.length})`, icon: MapPin },
          { id: 'orders' as const, label: `Orders (${orders.length})`, icon: Package },
          { id: 'favorites' as const, label: `Favorites (${favorites.length})`, icon: Heart },
          { id: 'notifications' as const, label: `Alerts (${unreadCount})`, icon: Bell },
          { id: 'security' as const, label: 'Password', icon: KeyRound },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                tab === item.id ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#6B6259] hover:text-[#1E1B18]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-8 shadow-foodi-card">
        {tab === 'profile' && (
          <form onSubmit={(e) => void handleSaveProfile(e)} className="max-w-xl space-y-4">
            <h2 className="text-lg font-bold text-[#1E1B18] font-display">Personal Information</h2>
            <div>
              <label htmlFor="acc-name" className="block text-xs font-semibold text-[#1E1B18] mb-1.5">Display Name</label>
              <input
                id="acc-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-4 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18] focus:outline-none focus:border-[#FF6B1A]"
              />
            </div>
            <div>
              <label htmlFor="acc-phone" className="block text-xs font-semibold text-[#1E1B18] mb-1.5">Bangladesh Phone</label>
              <input
                id="acc-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01712345678"
                className="w-full px-4 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18] font-mono-num focus:outline-none focus:border-[#FF6B1A]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="acc-dist" className="block text-xs font-semibold text-[#1E1B18] mb-1.5">Default District</label>
                <select
                  id="acc-dist"
                  value={defaultDistrict}
                  onChange={(e) => {
                    const d = BD_DISTRICTS.find((x) => x.name === e.target.value) ?? BD_DISTRICTS[0];
                    setDefaultDistrict(d.name);
                    setDefaultArea(d.areas[0]);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18] focus:outline-none focus:border-[#FF6B1A]"
                >
                  {BD_DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="acc-area" className="block text-xs font-semibold text-[#1E1B18] mb-1.5">Default Area</label>
                <select
                  id="acc-area"
                  value={defaultArea}
                  onChange={(e) => setDefaultArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18] focus:outline-none focus:border-[#FF6B1A]"
                >
                  {(BD_DISTRICTS.find((d) => d.name === defaultDistrict)?.areas ?? []).map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="px-6 py-2.5 rounded-full bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors cursor-pointer">
              Save Profile
            </button>
          </form>
        )}

        {tab === 'addresses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-3">
              <h2 className="text-lg font-bold text-[#1E1B18] font-display">Saved Addresses</h2>
              {addresses.length === 0 ? (
                <p className="text-sm text-[#6B6259]">No saved addresses yet. Add your home or office address on the right.</p>
              ) : (
                addresses.map((a) => (
                  <div key={a.id} className="p-4 rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#1E1B18]">{a.label} · {a.area}, {a.district}</p>
                      <p className="text-xs text-[#6B6259] mt-0.5">{a.streetAddress}</p>
                      <p className="text-xs font-mono-num text-[#6B6259] mt-0.5">{a.phone}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete address ${a.label}`}
                      onClick={() => void deleteUserAddressDoc(firebaseUser.uid, a.id)}
                      className="text-[#6B6259] hover:text-red-600 p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={(e) => void handleAddAddress(e)} className="lg:col-span-6 space-y-3">
              <h3 className="text-base font-bold text-[#1E1B18] font-display">Add New Address</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home / Office)"
                  aria-label="Address label"
                  className="px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18]"
                />
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  placeholder="01712345678"
                  aria-label="Recipient phone"
                  className="px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18] font-mono-num"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={addrDistrict}
                  onChange={(e) => {
                    const d = BD_DISTRICTS.find((x) => x.name === e.target.value) ?? BD_DISTRICTS[0];
                    setAddrDistrict(d.name);
                    setAddrArea(d.areas[0]);
                  }}
                  aria-label="District"
                  className="px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18]"
                >
                  {BD_DISTRICTS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
                </select>
                <select
                  value={addrArea}
                  onChange={(e) => setAddrArea(e.target.value)}
                  aria-label="Area"
                  className="px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18]"
                >
                  {(BD_DISTRICTS.find((d) => d.name === addrDistrict)?.areas ?? []).map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                minLength={4}
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                placeholder="House, road, block, flat number"
                aria-label="Street address"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18]"
              />
              <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1E1B18] hover:bg-black text-white text-xs font-semibold transition-colors cursor-pointer">
                <Plus className="w-4 h-4" />
                Save Address
              </button>
            </form>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#1E1B18] font-display">Order History</h2>
            {orders.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-sm text-[#6B6259]">You haven’t placed any orders yet.</p>
                <button
                  type="button"
                  onClick={() => navigate('/restaurants')}
                  className="px-5 py-2 rounded-full bg-[#FF6B1A] text-white text-xs font-semibold cursor-pointer"
                >
                  Browse Kitchens
                </button>
              </div>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="p-4 rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono-num text-[#6B6259]">{o.orderNumber} · {o.status}</p>
                    <p className="text-sm font-bold text-[#1E1B18]">{o.restaurantName}</p>
                    <p className="text-xs text-[#6B6259]">{o.area}, {o.district}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num font-bold text-sm text-[#1E1B18]">{formatBDT(o.total)}</span>
                    <button
                      type="button"
                      onClick={() => navigate(`/orders/${o.id}`)}
                      className="px-4 py-2 rounded-full bg-[#FF6B1A] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Track
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'favorites' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#1E1B18] font-display">Favorite Restaurants & Dishes</h2>
            {favorites.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-sm text-[#6B6259]">Tap the heart icon on any restaurant or dish to save it here.</p>
                <button
                  type="button"
                  onClick={() => navigate('/restaurants')}
                  className="px-5 py-2 rounded-full bg-[#FF6B1A] text-white text-xs font-semibold cursor-pointer"
                >
                  Explore Restaurants
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {favorites.map((fav) => (
                  <div key={fav.id} className="p-4 rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => navigate(fav.targetType === 'restaurant' ? `/restaurants/${fav.targetId}` : `/food/${fav.targetId}`)}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <p className="text-sm font-bold text-[#1E1B18] hover:text-[#FF6B1A] truncate">{fav.title}</p>
                      <p className="text-xs text-[#6B6259] truncate">{fav.subtitle}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleFavorite(fav)}
                      className="text-xs text-red-600 font-semibold shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#1E1B18] font-display">Notifications</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#6B6259]">No notifications yet. Order updates appear here in real time.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${n.isRead ? 'border-[#EFE6DA] bg-[#FDF8F2]' : 'border-[#FF6B1A]/40 bg-[#FFF5EB]'}`}>
                  <div>
                    <p className="text-sm font-bold text-[#1E1B18]">{n.title}</p>
                    <p className="text-xs text-[#6B6259] mt-0.5">{n.message}</p>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(n.id)}
                      className="text-xs font-semibold text-[#FF6B1A] cursor-pointer whitespace-nowrap"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'security' && (
          <form onSubmit={(e) => void handlePasswordUpdate(e)} className="max-w-md space-y-4">
            <h2 className="text-lg font-bold text-[#1E1B18] font-display">Update Password</h2>
            <p className="text-xs text-[#6B6259]">Set a new password for email/password sign-in.</p>
            <input
              type="password"
              required
              minLength={6}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="New password (min 6 characters)"
              aria-label="New password"
              className="w-full px-4 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18]"
            />
            <button type="submit" className="px-6 py-2.5 rounded-full bg-[#1E1B18] hover:bg-black text-white text-sm font-semibold transition-colors cursor-pointer">
              Update Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
