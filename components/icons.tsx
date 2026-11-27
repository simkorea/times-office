import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Base({
  children,
  className = "h-5 w-5",
  ...rest
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {children}
    </svg>
  );
}

export const DashboardIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 19V11M10 19V5M16 19v-6M22 19H2" />
  </Base>
);

export const CommandIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M21 12a8 8 0 0 1-8 8H8l-4 3v-6.5A8 8 0 0 1 13 4a8 8 0 0 1 8 8Z" />
    <path d="M9 11h.01M13 11h.01M17 11h.01" />
  </Base>
);

export const OfficeIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 21V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15" />
    <path d="M15 10h3a2 2 0 0 1 2 2v9M2 21h20" />
    <path d="M8 8h3M8 12h3M8 16h3" />
  </Base>
);

export const BellIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M18 15V10a6 6 0 1 0-12 0v5l-1.6 2.4A.8.8 0 0 0 5 19h14a.8.8 0 0 0 .6-1.6L18 15Z" />
    <path d="M10 21a2.2 2.2 0 0 0 4 0" />
  </Base>
);

export const SendIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4.5 12 20 5l-6.2 15-2.6-6.3L4.5 12Z" />
    <path d="m11.2 13.7 3.4-3.4" />
  </Base>
);

export const ChevronRight = (p: IconProps) => (
  <Base {...p}>
    <path d="m9 5 7 7-7 7" />
  </Base>
);

export const PhoneIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M6.6 3h2.2l1.5 4-2 1.4a12 12 0 0 0 5.3 5.3l1.4-2 4 1.5v2.2A2.6 2.6 0 0 1 16.4 18C9.9 17.6 6.4 14.1 6 7.6A2.6 2.6 0 0 1 6.6 3Z" />
  </Base>
);

export const CheckIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="m5 12.5 4.2 4.2L19 7" />
  </Base>
);

export const ClockIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Base>
);

export const AlertIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 4.5 21 19H3l9-14.5Z" />
    <path d="M12 10v4M12 17h.01" />
  </Base>
);

export const SparkIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z" />
  </Base>
);

export const WalletIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="3.5" y="6.5" width="17" height="12" rx="3" />
    <path d="M3.5 10h17M16.5 14.5h1.5" />
  </Base>
);

export const UsersIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="9" cy="8.5" r="3.2" />
    <path d="M3.5 19c.6-3 2.9-4.6 5.5-4.6s4.9 1.6 5.5 4.6" />
    <path d="M16 5.6a3.2 3.2 0 0 1 0 6M17.4 14.6c2 .5 3.3 2 3.7 4.4" />
  </Base>
);

export const MegaphoneIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 10.5v3a1.5 1.5 0 0 0 1.5 1.5H8l7 4V5.5l-7 4H5.5A1.5 1.5 0 0 0 4 11Z" />
    <path d="M18.5 9a4 4 0 0 1 0 6" />
  </Base>
);

export const FilmIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="3.5" y="5" width="17" height="14" rx="3" />
    <path d="M3.5 9.5h17M3.5 14.5h17M8 5v14M16 5v14" />
  </Base>
);

export const PlayIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M9 7.2v9.6L17 12 9 7.2Z" />
  </Base>
);

export const InstagramIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="4" y="4" width="16" height="16" rx="5" />
    <circle cx="12" cy="12" r="3.6" />
    <path d="M16.7 7.3h.01" />
  </Base>
);

export const BlogIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 5.5h9a5 5 0 0 1 0 10H5v-10Z" />
    <path d="M5 15.5h7a5 5 0 0 1 0 10" />
  </Base>
);

export const MapPinIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10Z" />
    <circle cx="12" cy="11" r="2.2" />
  </Base>
);

export const BoltIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M13.5 3 6 13.2h5L10.5 21 18 10.8h-5L13.5 3Z" />
  </Base>
);

export const RefreshIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M20 12a8 8 0 1 1-2.6-5.9M20 4.5V9h-4.5" />
  </Base>
);

export const MoreIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M6 12h.01M12 12h.01M18 12h.01" strokeWidth={2.4} />
  </Base>
);

export const ArrowUpRight = (p: IconProps) => (
  <Base {...p}>
    <path d="M7 17 17 7M9 7h8v8" />
  </Base>
);

export const ShieldIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3.5 19 6v5.5c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-2.5Z" />
    <path d="m9.2 12 2 2 3.6-3.8" />
  </Base>
);

export const EyeIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M3 12s3.4-6 9-6 9 6 9 6-3.4 6-9 6-9-6-9-6Z" />
    <circle cx="12" cy="12" r="2.7" />
  </Base>
);

export const EyeOffIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 5l16 14" />
    <path d="M9.9 6.3A9.6 9.6 0 0 1 12 6c5.6 0 9 6 9 6a15.6 15.6 0 0 1-3.2 3.7" />
    <path d="M6.4 8.2A15 15 0 0 0 3 12s3.4 6 9 6a9 9 0 0 0 3.5-.7" />
    <path d="M10.4 10.5a2.7 2.7 0 0 0 3.5 3.6" />
  </Base>
);

export const SearchIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </Base>
);

export const ChevronDownIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="m6 9.5 6 6 6-6" />
  </Base>
);

export const LockIcon = (p: IconProps) => (
  <Base {...p}>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.6" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </Base>
);

export const CompassIcon = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m14.8 9.2-1.6 4-4 1.6 1.6-4 4-1.6Z" />
  </Base>
);

export const ArrowRightIcon = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Base>
);
