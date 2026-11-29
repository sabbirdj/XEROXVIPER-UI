import React from "react";

export function ViperLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="10"
        fill="rgba(255,255,255,0.05)"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1.2"
      />
      <path
        d="M9.5 11.5L18 25.5L26.5 11.5H21.8L18 18L14.2 11.5H9.5Z"
        fill="#F8FAFC"
      />
      <path
        d="M15.4 11.5L18 15.8L20.6 11.5H15.4Z"
        fill="var(--accent-primary)"
      />
    </svg>
  );
}
