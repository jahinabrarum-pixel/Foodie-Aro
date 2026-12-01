import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <rect width="44" height="44" rx="13" fill="#FFF2E6" />
    {/* Cheerful chef toque & smiling face matching reference aesthetic */}
    <path
      d="M14 21.5C11.5 21.5 9.8 19.5 10 17C10.2 14.7 12.1 13.1 14.3 13.2C15.5 10.6 18.5 9 22 9C25.5 9 28.5 10.6 29.7 13.2C31.9 13.1 33.8 14.7 34 17C34.2 19.5 32.5 21.5 30 21.5V24.5H14V21.5Z"
      fill="#FFFFFF"
      stroke="#FF6B1A"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M14 24.5H30V26.5C30 30.9183 26.4183 34.5 22 34.5C17.5817 34.5 14 30.9183 14 26.5V24.5Z"
      fill="#FF6B1A"
    />
    <circle cx="18.8" cy="27.8" r="1.1" fill="#FFFFFF" />
    <circle cx="25.2" cy="27.8" r="1.1" fill="#FFFFFF" />
    <path
      d="M19.2 30.3C20.2 31.4 23.8 31.4 24.8 30.3"
      stroke="#FFFFFF"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const HeroUnderlineSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 240 16"
    fill="none"
    className={className}
    aria-hidden="true"
    preserveAspectRatio="none"
  >
    <path
      d="M3 10.5C68 3.5 162 2.5 237 9.5"
      stroke="#FF6B1A"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M28 14C92 9.5 158 9.2 212 12.8"
      stroke="#FFB84D"
      strokeWidth="2"
      strokeLinecap="round"
      opacity="0.7"
    />
  </svg>
);

export const QuickCategoryIllustration: React.FC<{ type: string; className?: string }> = ({
  type,
  className = 'w-7 h-7',
}) => {
  switch (type) {
    case 'burger':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M7 16C7 10.8 11.9 7.5 18 7.5C24.1 7.5 29 10.8 29 16H7Z" fill="#F59E0B" stroke="#1E1B18" strokeWidth="1.6" />
          <path d="M6.5 19.2C9 17.5 12 20.5 15 18.8C18 17 21 20.5 24 18.8C26.5 17.5 28.5 19 29.5 19.2" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="6" y="21" width="24" height="4" rx="2" fill="#92400E" stroke="#1E1B18" strokeWidth="1.5" />
          <path d="M8 25.5H28V27.2C28 28.5 26.9 29.5 25.5 29.5H10.5C9.1 29.5 8 28.5 8 27.2V25.5Z" fill="#FBBF24" stroke="#1E1B18" strokeWidth="1.5" />
          <circle cx="14" cy="11.5" r="0.9" fill="#FFFBEB" />
          <circle cx="19" cy="10.5" r="0.9" fill="#FFFBEB" />
          <circle cx="23" cy="12" r="0.9" fill="#FFFBEB" />
        </svg>
      );
    case 'pizza':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M8 11C14.5 7.5 21.5 7.5 28 11L18 30L8 11Z" fill="#FBBF24" stroke="#1E1B18" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M7 11.5C13.5 7.5 22.5 7.5 29 11.5" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="16" cy="16.5" r="2.2" fill="#DC2626" />
          <circle cx="21.5" cy="15.5" r="1.8" fill="#DC2626" />
          <circle cx="18.2" cy="22.5" r="1.9" fill="#DC2626" />
        </svg>
      );
    case 'rice':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M9 17.5C9 13.5 13 11 18 11C23 11 27 13.5 27 17.5H9Z" fill="#FEF3C7" stroke="#1E1B18" strokeWidth="1.5" />
          <path d="M6.5 18H29.5C29.5 24.4 24.4 29 18 29C11.6 29 6.5 24.4 6.5 18Z" fill="#1E1B18" />
          <path d="M13 13.5C13.8 11.8 15.8 11.4 17 12.6" stroke="#FF6B1A" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M21 14L26.5 7.5" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M23.5 14.8L29.2 9.5" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'drinks':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M19 6.5L17.5 12" stroke="#1E1B18" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 6.5L22.5 5.5" stroke="#1E1B18" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M11 12H25L23.2 29.5H12.8L11 12Z" fill="#FF6B1A" stroke="#1E1B18" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="10" y="10.5" width="16" height="3" rx="1.5" fill="#FFFDF9" stroke="#1E1B18" strokeWidth="1.5" />
          <circle cx="16.5" cy="19.5" r="1.4" fill="#FED7AA" />
          <circle cx="20" cy="23.5" r="1.2" fill="#FED7AA" />
        </svg>
      );
    case 'cake':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M8 17.5L22 10L28 17.5V27.5H8V17.5Z" fill="#FDE68A" stroke="#1E1B18" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M8 22H28" stroke="#EC4899" strokeWidth="2.5" />
          <path d="M8 17.5H28" stroke="#78350F" strokeWidth="2.2" />
          <circle cx="19" cy="9.5" r="2.5" fill="#EF4444" stroke="#1E1B18" strokeWidth="1.4" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="13" cy="13" r="3.6" fill="#1E1B18" />
          <circle cx="23" cy="13" r="3.6" fill="#1E1B18" />
          <circle cx="13" cy="23" r="3.6" fill="#1E1B18" />
          <circle cx="23" cy="23" r="3.6" fill="#FF6B1A" />
        </svg>
      );
  }
};

export const CravingLineIcon: React.FC<{ slug: string; className?: string }> = ({
  slug,
  className = 'w-6 h-6',
}) => {
  const s = slug.toLowerCase();
  if (s.includes('kacchi') || s.includes('traditional')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M5 18H23" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M7 18C7 13.5 10.1 10.5 14 10.5C17.9 10.5 21 13.5 21 18" stroke="currentColor" strokeWidth="1.7" />
        <path d="M12.5 8C12.5 7.2 13.2 6.5 14 6.5C14.8 6.5 15.5 7.2 15.5 8V10.5H12.5V8Z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M4 21H24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (s.includes('pizza')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M6 9C11 6.5 17 6.5 22 9L14 23L6 9Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <circle cx="13" cy="13" r="1.3" fill="currentColor" />
        <circle cx="16.5" cy="12" r="1.1" fill="currentColor" />
        <circle cx="14.2" cy="17" r="1.2" fill="currentColor" />
      </svg>
    );
  }
  if (s.includes('burger')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M6.5 12.5C6.5 9 9.8 6.5 14 6.5C18.2 6.5 21.5 9 21.5 12.5H6.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M5.5 15.5H22.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M7 18.5H21V19.8C21 20.8 20.1 21.5 19 21.5H9C7.9 21.5 7 20.8 7 19.8V18.5Z" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }
  if (s.includes('biryani') || s.includes('chinese')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M5.5 14H22.5C22.5 18.8 18.7 22 14 22C9.3 22 5.5 18.8 5.5 14Z" stroke="currentColor" strokeWidth="1.7" />
        <path d="M8.5 14C9.5 11.2 11.5 10.5 14 10.5C16.5 10.5 18.5 11.2 19.5 14" stroke="currentColor" strokeWidth="1.5" />
        <path d="M16.5 10.5L21 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M19 11.5L23.5 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (s.includes('fast') || s.includes('drink')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path d="M9 10H19L17.6 22.5H10.4L9 10Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M8 10H20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M14 10L15.8 5.5H18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (s.includes('chicken')) {
    return (
      <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
        <path
          d="M16.5 7.5C19.5 7.5 21.5 9.8 21.5 12.6C21.5 15.8 18.5 17.5 15.2 17.5L11.5 21.2C10.7 22 9.4 22 8.6 21.2C7.8 20.4 7.8 19.1 8.6 18.3L12.3 14.6C12.3 11.2 13.7 7.5 16.5 7.5Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path d="M8.5 13C8.5 10 11 8 14 8C17 8 19.5 10 19.5 13H8.5Z" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 13L11.5 22H16.5L18 13" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="14" cy="6.2" r="1.4" fill="currentColor" />
    </svg>
  );
};

export const ScooterDeliveryIllustration: React.FC<{ className?: string }> = ({
  className = 'w-20 h-16',
}) => (
  <svg viewBox="0 0 110 82" fill="none" className={className} aria-hidden="true">
    {/* Speed lines */}
    <path d="M6 34H24" stroke="#FF6B1A" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
    <path d="M11 42H26" stroke="#FFB84D" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
    <path d="M4 50H20" stroke="#FF6B1A" strokeWidth="2" strokeLinecap="round" opacity="0.5" />

    {/* Delivery box */}
    <rect x="27" y="33" width="21" height="17" rx="4" fill="#EA580C" stroke="#FFFDF9" strokeWidth="1.5" />
    <path d="M32 39H43" stroke="#FED7AA" strokeWidth="2" strokeLinecap="round" />

    {/* Scooter body */}
    <path
      d="M32 54C32 48 38 46 46 46H64L70 30H77"
      stroke="#FF6B1A"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M66 36C72 36 80 42 82 54H33"
      fill="#FF7A2F"
    />

    {/* Rider silhouette */}
    <circle cx="60" cy="20" r="6.5" fill="#FF8C42" stroke="#FFFDF9" strokeWidth="1.5" />
    <path d="M55 20C55 16.5 57.5 14 61 14C64 14 66 16.2 66.5 19H55Z" fill="#FFFDF9" />
    <path d="M56 27L49 41H61L66 31" stroke="#FF6B1A" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M60 30L72 32" stroke="#FFB84D" strokeWidth="4" strokeLinecap="round" />

    {/* Wheels */}
    <circle cx="38" cy="59" r="9" fill="#181512" stroke="#FFFDF9" strokeWidth="2.5" />
    <circle cx="38" cy="59" r="3" fill="#FF6B1A" />
    <circle cx="79" cy="59" r="9" fill="#181512" stroke="#FFFDF9" strokeWidth="2.5" />
    <circle cx="79" cy="59" r="3" fill="#FF6B1A" />

    {/* Sparkle stars */}
    <path d="M93 18L95 23L100 25L95 27L93 32L91 27L86 25L91 23L93 18Z" fill="#FFB84D" />
    <circle cx="24" cy="20" r="2" fill="#FFB84D" opacity="0.8" />
  </svg>
);

export const FoodImage: React.FC<{
  src?: string;
  alt: string;
  title?: string;
  category?: string;
  className?: string;
}> = ({ src, alt, title, category, className = 'w-full h-full object-cover' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#FFF4E8] via-[#FDF8F2] to-[#F5E7D7] text-[#1E1B18] p-4 text-center select-none"
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-2xl bg-white border border-[#EFE6DA] flex items-center justify-center text-[#FF6B1A] mb-2 shadow-xs">
          <UtensilsCrossed className="w-5 h-5" />
        </div>
        {category && <span className="text-[11px] font-medium text-[#706B65]">{category}</span>}
        {title && <span className="text-xs font-semibold text-[#1E1B18] line-clamp-1 mt-0.5">{title}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
