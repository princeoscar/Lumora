import type { SVGProps } from "react";

type LumoraLogoProps = {
  variant?: "symbol" | "wordmark";
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClasses = {
  sm: "h-8 w-8",
  md: "h-11 w-11",
  lg: "h-16 w-16",
};

export function LumoraLogo({
  variant = "wordmark",
  size = "md",
  className = "",
}: LumoraLogoProps) {
  const symbolProps: SVGProps<SVGSVGElement> = {
    viewBox: "0 0 64 64",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": true,
  };

  return (
    <span
      className={`inline-flex items-center gap-3 ${className}`}
      role={variant === "symbol" ? "img" : undefined}
      aria-label={variant === "symbol" ? "Lumora" : undefined}
    >
      <svg
        {...symbolProps}
        className={`${sizeClasses[size]} shrink-0 text-[var(--lumora-premium)]`}
      >
        <circle
          cx="32"
          cy="32"
          r="26"
          stroke="currentColor"
          strokeWidth="1.8"
          opacity="0.65"
        />

        <path
          d="M32 8.5C44.98 8.5 55.5 19.02 55.5 32"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        <path
          d="M23 19V44H42"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M39.5 15.5L41 19.5L45 21L41 22.5L39.5 26.5L38 22.5L34 21L38 19.5L39.5 15.5Z"
          fill="currentColor"
        />

        <circle cx="45" cy="43" r="2" fill="currentColor" />
      </svg>

      {variant === "wordmark" && (
        <span className="text-base font-semibold tracking-[0.22em] text-current">
          LUMORA
        </span>
      )}
    </span>
  );
}
