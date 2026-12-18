import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  inverted?: boolean;
}

export function BrandLogo({ href = "/", inverted = false }: BrandLogoProps) {
  const fullName = process.env.NEXT_PUBLIC_APP_NAME || "Avícola Campo Verde";
  const hasPrefix = fullName.toLowerCase().startsWith("avícola ");
  const topLabel = hasPrefix ? "Avícola" : "Plataforma";
  const mainLabel = hasPrefix ? fullName.slice(8).trim() : fullName;

  return (
    <Link href={href} className="inline-flex shrink-0 items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="h-9 w-9 shrink-0 rounded-xl shadow-xs"
      >
        <rect
          width="64"
          height="64"
          rx="16"
          fill={inverted ? "#FBF7EF" : "#2F6B3A"}
        />
        <path
          d="M13 30L32 13l19 17"
          fill="none"
          stroke={inverted ? "#2F6B3A" : "#DCF0DF"}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polygon points="40.5,27.5 47.5,30 40.5,32.5" fill="#D18D1A" />
        <path
          d="M34 22.5c4.5 0 7.5 3 7.5 7 0 2.8 1.5 5.5 1.5 9.5 0 6.8-5.2 11.5-12.5 11.5-6.8 0-11-4.3-11-10.2 0-2.5-1.8-4.5-3-5.5 3 0 5.5 1 8 2 1.8-4 4-14.3 9.5-14.3Z"
          fill={inverted ? "#2F6B3A" : "#FBF7EF"}
        />
        <circle
          cx="37.2"
          cy="27.8"
          r="1.6"
          fill={inverted ? "#FBF7EF" : "#2F6B3A"}
        />
        <path
          d="M26 40c3 3 7.5 3 10.5-.2"
          fill="none"
          stroke={inverted ? "#FBF7EF" : "#2F6B3A"}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`text-[10px] font-bold uppercase tracking-[0.16em] ${
            inverted ? "text-[#DCF0DF]" : "text-[#5B665E]"
          }`}
        >
          {topLabel}
        </span>
        <span
          className={`mt-0.5 font-heading text-base font-bold tracking-tight ${
            inverted ? "text-white" : "text-[#2F6B3A]"
          }`}
        >
          {mainLabel}
        </span>
      </span>
    </Link>
  );
}
