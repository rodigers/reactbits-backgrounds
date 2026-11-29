import React from 'react';

/**
 * SiliconSafe mark: a NAND gate (the only primitive TAP-02 policy circuits are built from)
 * sitting inside a die frame with a pin-1 notch. The output bubble is the "signal" colour.
 */
export function SiliconSafeMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Die frame with pin-1 notch */}
      <path
        d="M9 3.5H27.5V28.5H4.5V8L9 3.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* NAND body */}
      <path
        d="M10.5 11H16a5 5 0 0 1 0 10H10.5V11Z"
        fill="currentColor"
      />
      {/* Input legs */}
      <path d="M4.5 13.5H10.5M4.5 18.5H10.5" stroke="currentColor" strokeWidth="2" />
      {/* Inverting bubble, the signal */}
      <circle cx="23" cy="16" r="2.4" fill="var(--signal)" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** TAP-02 policy chip: die with pins and a lit core. */
export function PolicySiliconIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <rect x="7.5" y="7.5" width="13" height="13" stroke="currentColor" strokeWidth="1.6" />
      <rect x="11.5" y="11.5" width="5" height="5" fill="var(--accent)" />
      <path
        d="M11 3.5V7.5M17 3.5V7.5M11 20.5V24.5M17 20.5V24.5M3.5 11H7.5M3.5 17H7.5M20.5 11H24.5M20.5 17H24.5"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

/** TapeSend: two endpoints exchanging a sealed payload. */
export function TapeSendWaveIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="10" width="6" height="8" stroke="currentColor" strokeWidth="1.6" />
      <rect x="19" y="10" width="6" height="8" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 14H19" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2 2.4" />
      <rect x="12" y="11.5" width="4" height="5" fill="var(--accent)" />
    </svg>
  );
}

/** DeWEB: a page block pinned by a checked hash. */
export function DeWebShieldIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path d="M6 3.5H17L22 8.5V24.5H6V3.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M17 3.5V8.5H22" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path
        d="M10 16.2L12.8 19L18 13.2"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
