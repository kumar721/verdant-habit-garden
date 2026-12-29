"use client";

export function BrandLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#2F6F4E" />
      <circle cx="20" cy="20" r="14" fill="#3B815D" opacity="0.55" />
      {/* Soil curve */}
      <path d="M11 29.5C13.5 26.8 26.5 26.8 29 29.5C26.5 31.8 13.5 31.8 11 29.5Z" fill="#1F4A33" />
      {/* Stem */}
      <path d="M20 28V16" stroke="#E8F4EC" strokeWidth="2.4" strokeLinecap="round" />
      {/* Left leaf */}
      <path
        d="M20 21C14 21 11.5 16.5 12.2 12.5C16.8 12.2 20 15.8 20 21Z"
        fill="#A8D8B5"
      />
      {/* Right leaf */}
      <path
        d="M20 19.5C25.5 19.5 28.2 15.5 27.6 11.5C23.2 11.5 20 14.8 20 19.5Z"
        fill="#F6D585"
      />
      {/* Morning dew sparkle */}
      <circle cx="20" cy="9.2" r="2" fill="#FFF7DC" />
    </svg>
  );
}
