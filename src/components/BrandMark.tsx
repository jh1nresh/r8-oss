export function BrandMark({
  size = 28,
  dark = false,
}: {
  size?: number;
  dark?: boolean;
}) {
  return (
    <span
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-[6px] ${
        dark ? "bg-[#EDEDED] text-[#141415]" : "bg-[#171717] text-[#FAFAFA]"
      }`}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 18 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="2.5" y="3" width="2.5" height="12" rx="1" fill="currentColor" />
        <rect x="7" y="3" width="8.5" height="5" rx="2.5" stroke="currentColor" strokeWidth="2" />
        <rect x="7" y="10" width="8.5" height="5" rx="2.5" stroke="currentColor" strokeWidth="2" />
      </svg>
    </span>
  );
}
