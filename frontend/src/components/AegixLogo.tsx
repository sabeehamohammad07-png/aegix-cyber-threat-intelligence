import React from "react";

interface AegixLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

export function AegixLogo({ size = "md", showTagline = false, className = "" }: AegixLogoProps) {
  const dim = size === "sm" ? 28 : size === "lg" ? 42 : 34;
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M32 6L54 15V31C54 44.2 44.6 54.6 32 58C19.4 54.6 10 44.2 10 31V15L32 6Z"
          fill="#111C2E"
          stroke="#3478F6"
          strokeWidth="3"
        />
        <path
          d="M32 14L46 20V30.8C46 40 39.8 47.4 32 50.4C24.2 47.4 18 40 18 30.8V20L32 14Z"
          stroke="#25C9E8"
          strokeWidth="1.6"
          strokeOpacity="0.65"
        />
        <circle cx="32" cy="27" r="4.2" fill="#25C9E8" />
        <circle cx="23.5" cy="36.5" r="3" fill="#3478F6" />
        <circle cx="40.5" cy="36.5" r="3" fill="#3478F6" />
        <path
          d="M32 27L23.5 36.5M32 27L40.5 36.5M23.5 36.5H40.5"
          stroke="#25C9E8"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-bold tracking-wider text-[#F5F7FC]`}>
          AEG<span className="text-[#25C9E8]">IX</span>
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#9AA9BF]">
            Threat Intelligence
          </span>
        )}
      </div>
    </div>
  );
}
