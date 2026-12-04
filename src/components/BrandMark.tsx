export function BrandMark({
  size = 28,
  dark = false,
}: {
  size?: number;
  dark?: boolean;
}) {
  const bg = dark ? "#141415" : "#FAFAFA";
  const ink = dark ? "#EDEDED" : "#171717";
  const quoteAccent = "#1D4ED8";

  return (
    <span
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center select-none"
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Minimalist editorial gallery quotation frame */}
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="6.5"
          fill={bg}
          stroke={ink}
          strokeWidth="2"
        />
        {/* Signature 2px ultramarine quotation stroke / 'r' vertical stem */}
        <rect x="6.5" y="8" width="2.75" height="16" rx="1.25" fill={quoteAccent} />
        {/* Interlocking 'r' shoulder arch */}
        <path
          d="M9.5 11.75C10.35 9.9 11.8 9 13.75 9"
          stroke={ink}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Architectural interlocking '8' upper and lower loops */}
        <rect
          x="16"
          y="8.75"
          width="8.5"
          height="6.75"
          rx="3.375"
          stroke={ink}
          strokeWidth="2.3"
        />
        <rect
          x="15.25"
          y="15.5"
          width="10"
          height="7.75"
          rx="3.875"
          stroke={ink}
          strokeWidth="2.3"
        />
      </svg>
    </span>
  );
}
