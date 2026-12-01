import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../components/BrandAndMedia';
import { useApp } from '../context/AppContext';

export const AuthPage: React.FC = () => {
  const {
    firebaseUser,
    emailVerified,
    signInGoogle,
    signInEmail,
    registerEmail,
    resendVerification,
    refreshVerification,
    sendPasswordReset,
    navigate,
    pushToast,
  } = useApp();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (firebaseUser && emailVerified) {
      navigate('/account');
    }
  }, [firebaseUser, emailVerified, navigate]);

  const mapAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method). You can sign in immediately with Google below.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
      return 'Incorrect email or password.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Try signing in.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters.';
    }
    return raw;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInEmail(email, password);
      } else if (mode === 'register') {
        if (!name.trim()) {
          setErrorMsg('Please enter your full name.');
          setBusy(false);
          return;
        }
        await registerEmail(name, email, password);
      } else {
        await sendPasswordReset(email);
        setMode('login');
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await signInGoogle();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  if (firebaseUser && !emailVerified) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-6 sm:p-8 shadow-foodi-card space-y-5 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF1E5] text-[#FF6B1A] flex items-center justify-center mx-auto">
            <Mail className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1E1B18] font-display">Verify your email address</h1>
          <p className="text-sm text-[#6B6259] leading-relaxed">
            We sent a verification link to <strong className="text-[#1E1B18]">{firebaseUser.email}</strong>. Please open the link in your inbox, then refresh below to activate ordering.
          </p>
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => void refreshVerification().then((ok) => !ok && pushToast('Still pending', 'Please click the link in your email first.', 'info'))}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#EA580C] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              I’ve Verified — Refresh Status
            </button>
            <button
              type="button"
              onClick={() => void resendVerification()}
              className="w-full py-2.5 rounded-full border border-[#EFE6DA] text-sm font-semibold text-[#1E1B18] hover:bg-[#FDF8F2] transition-colors cursor-pointer"
            >
              Resend Verification Email
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden py-10 sm:py-14 px-3 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[340px] rounded-full bg-[#FFEFDF] blur-3xl opacity-80"
      />
      <div className="relative max-w-md mx-auto">
        <div className="bg-white border border-[#EFE6DA] rounded-3xl p-5 sm:p-8 shadow-foodi-card space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <BrandMark className="w-9 h-9" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B1A]">Foodie Aro Account</span>
            </div>
            <h1 className="text-2xl font-bold text-[#1E1B18] font-display tracking-tight">
              {mode === 'login'
                ? 'Welcome back to Foodi'
                : mode === 'register'
                  ? 'Create your Foodi account'
                  : 'Reset your password'}
            </h1>
            <p className="text-sm text-[#6B6259]">
              Track orders live, save Dhaka & Chattogram addresses, and manage favorites.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1 bg-[#F6EDE2] p-1 rounded-2xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-xl transition-all cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#6B6259] hover:text-[#1E1B18]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-xl transition-all cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#6B6259] hover:text-[#1E1B18]'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reset');
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-xl transition-all cursor-pointer ${
                mode === 'reset' ? 'bg-white text-[#1E1B18] shadow-xs' : 'text-[#6B6259] hover:text-[#1E1B18]'
              }`}
            >
              Reset
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogle()}
            className="w-full py-3 px-4 rounded-full border border-[#EFE6DA] bg-[#FDF8F2] hover:bg-[#F6EDE2] text-sm font-semibold text-[#1E1B18] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#FF6B1A]" />
            Continue with Google
          </button>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-[#EFE6DA]" />
            <span className="px-3 text-xs text-[#6B6259]">or with email</span>
            <div className="flex-grow border-t border-[#EFE6DA]" />
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-[#1E1B18] mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nadia Rahman"
                  className="w-full px-4 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18] focus:outline-none focus:border-[#FF6B1A]"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#1E1B18] mb-1.5">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-4 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18] focus:outline-none focus:border-[#FF6B1A]"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#1E1B18] mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-4 py-2.5 text-sm rounded-2xl border border-[#EFE6DA] bg-[#FDF8F2] text-[#1E1B18] focus:outline-none focus:border-[#FF6B1A]"
                />
              </div>
            )}

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-full bg-[#FF6B1A] text-white text-sm font-semibold hover:bg-[#EA580C] disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
            >
              {busy
                ? 'Processing...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Send Password Reset Link'}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6259] pt-3 border-t border-[#EFE6DA]">
            <span className="inline-flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" />
              Firebase Secured Auth
            </span>
            <span className="inline-flex items-center gap-1 text-[#16A34A] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Verified Sessions
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
