import type { SVGProps } from "react";

/** Logo Facebook (« f »). */
export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M13.6 21.5v-8.1h2.73l.41-3.17H13.6V8.21c0-.92.26-1.54 1.57-1.54h1.68V3.84a22.6 22.6 0 0 0-2.45-.13c-2.42 0-4.08 1.48-4.08 4.2v2.33H7.58v3.17h2.74v8.1h3.28Z" />
    </svg>
  );
}

/** Logo Instagram (appareil photo arrondi). */
export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      aria-hidden="true"
      {...props}
    >
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2" />
      <circle cx="12" cy="12" r="4.1" />
      <circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  );
}
