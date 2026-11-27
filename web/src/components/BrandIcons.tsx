import React from 'react';

/**
 * Bespoke SiliconSafe architectural prism + Vault-Die mark.
 * Layered isometric titanium enclosure framing a mineral emerald silicon die aperture.
 */
export function SiliconSafeMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ss-hull" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1F2937" />
          <stop offset="100%" stopColor="#0D1117" />
        </linearGradient>
        <linearGradient id="ss-core" x1="12" y1="11" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#0D6E52" />
        </linearGradient>
      </defs>

      {/* Outer precision hexagonal vault housing */}
      <path
        d="M18 2.5L31.5 10.25V25.75L18 33.5L4.5 25.75V10.25L18 2.5Z"
        fill="url(#ss-hull)"
        stroke="#374151"
        strokeWidth="1.25"
      />

      {/* Top titanium facet highlight */}
      <path
        d="M18 4.8L29.2 11.2L18 17.6L6.8 11.2L18 4.8Z"
        fill="#FFFFFF"
        fillOpacity="0.07"
      />

      {/* Precision die pin traces (top/bottom/left/right) */}
      <path
        d="M14.5 7.5V10.2M21.5 7.5V10.2M14.5 25.8V28.5M21.5 25.8V28.5M8 14.5H10.8M8 21.5H10.8M25.2 14.5H28M25.2 21.5H28"
        stroke="#6B7280"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Inner beveled silicon containment frame */}
      <rect
        x="11"
        y="11"
        width="14"
        height="14"
        rx="3.2"
        fill="#111827"
        stroke="#4B5563"
        strokeWidth="1.15"
      />

      {/* Mineral emerald logic gate aperture */}
      <path
        d="M18 13.5L22 15.8V20.2L18 22.5L14 20.2V15.8L18 13.5Z"
        fill="url(#ss-core)"
      />
      <circle cx="18" cy="18" r="1.4" fill="#ECFDF5" />
    </svg>
  );
}

/**
 * Custom architectural icon for TAP-02 Policy Chip Studio
 */
export function PolicySiliconIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="1.2" />
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" fill="#0D6E52" />
      <rect x="11.5" y="11.5" width="5" height="5" rx="1" fill="#34D399" />
      <path
        d="M11.5 5.5V8M16.5 5.5V8M11.5 20V22.5M16.5 20V22.5M5.5 11.5H8M5.5 16.5H8M20 11.5H22.5M20 16.5H22.5"
        stroke="#0D6E52"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Custom architectural icon for TapeSend X25519 Encrypted Bus
 */
export function TapeSendWaveIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="1.2" />
      <circle cx="9.5" cy="14" r="2.2" fill="#0D6E52" />
      <circle cx="18.5" cy="14" r="2.2" fill="#0D6E52" />
      <path
        d="M11.7 14H16.3M11.2 10.5C12.8 9.2 15.2 9.2 16.8 10.5M11.2 17.5C12.8 18.8 15.2 18.8 16.8 17.5"
        stroke="#0D6E52"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="14" cy="14" r="1.25" fill="#34D399" />
    </svg>
  );
}

/**
 * Custom architectural icon for DeWEB SSTORE2 Tamper Shield
 */
export function DeWebShieldIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="1.2" />
      <path
        d="M14 6.5L20 9.1V13.8C20 17.6 17.4 20.9 14 22C10.6 20.9 8 17.6 8 13.8V9.1L14 6.5Z"
        fill="#0D6E52"
      />
      <path
        d="M11.5 14L13.2 15.7L16.7 12.2"
        stroke="#ECFDF5"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
