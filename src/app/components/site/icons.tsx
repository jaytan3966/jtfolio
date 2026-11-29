import type { SocialKey } from "@/config/site";
import type { Theme } from "@/app/context/themecontext";

type IconProps = { className?: string };

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function SearchIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

export function MoonIcon({ className = "h-[17px] w-[17px]" }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  );
}

export function SunIcon({ className = "h-[17px] w-[17px]" }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

export function ChevronIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function ArrowUpRightIcon({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>
      <path d="M7 17L17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

export function ResumeIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6" />
      <path d="M9 17h4" />
    </svg>
  );
}

/**
 * Theme icons: one matching set of rounded tiles. The company ones are original
 * marks that evoke each brand (stripes, a payment card, a feedback bubble);
 * they are not the companies' logos.
 */
export function ThemeIcon({ theme, size = 30 }: { theme: Theme; size?: number }) {
  const common = { "aria-hidden": true, width: size, height: size, viewBox: "0 0 32 32" };
  switch (theme) {
    case "dark":
      return (
        <svg {...common}>
          <rect width="32" height="32" rx="9" fill="#232523" />
          <circle cx="16" cy="16" r="7.5" fill="#EDEEE8" />
          <circle cx="20.2" cy="12.2" r="6.4" fill="#232523" />
        </svg>
      );
    case "light":
      return (
        <svg {...common}>
          <rect width="32" height="32" rx="9" fill="#F8F6F0" />
          <circle cx="16" cy="16" r="4.6" fill="#151512" />
          <path
            d="M16 6.5v2.4M16 23.1v2.4M6.5 16h2.4M23.1 16h2.4M9.3 9.3l1.7 1.7M21 21l1.7 1.7M9.3 22.7l1.7-1.7M21 11l1.7-1.7"
            fill="none"
            stroke="#151512"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </svg>
      );
    case "stripe":
      return (
        <svg {...common}>
          <rect width="32" height="32" rx="9" fill="#533AFD" />
          <path d="M10 22.5L13.6 9.5" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={3.2} strokeLinecap="round" />
          <path d="M14.7 22.5L18.3 9.5" stroke="#FFFFFF" strokeWidth={3.2} strokeLinecap="round" />
          <path d="M19.4 22.5L23 9.5" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={3.2} strokeLinecap="round" />
        </svg>
      );
    case "visa":
      return (
        <svg {...common}>
          <rect width="32" height="32" rx="9" fill="#1434CB" />
          <rect x="6.5" y="9.5" width="19" height="13" rx="2.6" fill="none" stroke="#FFFFFF" strokeWidth={1.8} />
          <rect x="9.4" y="13.2" width="5.2" height="4" rx="1.1" fill="#F7B600" />
          <path
            d="M18.8 13.7a3 3 0 0 1 0 4.6M21.4 12.1a5.6 5.6 0 0 1 0 7.8"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </svg>
      );
    case "unwrap":
      return (
        <svg {...common}>
          <rect width="32" height="32" rx="9" fill="#F6524A" />
          <path
            d="M10 8.5h12a3 3 0 0 1 3 3V18a3 3 0 0 1-3 3h-5.4l-4.1 3.2V21H10a3 3 0 0 1-3-3v-6.5a3 3 0 0 1 3-3z"
            fill="#FFF4EE"
          />
          <rect x="11.4" y="15" width="2.3" height="3" rx="1" fill="#F6524A" />
          <rect x="14.85" y="13" width="2.3" height="5" rx="1" fill="#F6524A" />
          <rect x="18.3" y="11.2" width="2.3" height="6.8" rx="1" fill="#F6524A" />
        </svg>
      );
  }
}

const SOCIAL_PATHS: Record<SocialKey, string> = {
  github:
    "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  linkedin:
    "M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z",
  spotify:
    "M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.36-.66.48-1.02.24-2.82-1.74-6.36-2.1-10.56-1.14-.42.12-.78-.18-.9-.54-.12-.42.18-.78.54-.9 4.56-1.02 8.52-.6 11.64 1.32.42.18.48.66.3 1.02zm1.44-3.3c-.3.42-.84.6-1.26.3-3.24-1.98-8.16-2.58-11.94-1.44-.48.12-1.02-.12-1.14-.6-.12-.48.12-1.02.6-1.14 4.2-1.26 9.6-.6 13.26 1.68.42.18.54.84.24 1.26zm.12-3.36c-3.9-2.34-10.32-2.52-14.04-1.38-.6.18-1.2-.18-1.38-.78-.18-.6.18-1.2.78-1.38 4.2-1.26 11.16-1.08 15.54 1.62.54.3.66 1.02.36 1.56-.24.42-.96.54-1.5.18z",
  instagram:
    "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z",
};

export function SocialIcon({ name, className = "h-[18px] w-[18px]" }: IconProps & { name: SocialKey }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d={SOCIAL_PATHS[name]} />
    </svg>
  );
}
