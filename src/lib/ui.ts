export const STUDIO_INK_SWATCHES = [
  { label: "Ultramarine", hex: "#1D4ED8" },
  { label: "Graphite", hex: "#171717" },
  { label: "Slate", hex: "#334155" },
] as const;

export const UI = {
  focus: "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2",
  focusTight: "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]",
  input:
    "w-full rounded-[8px] border border-[#171717]/[0.12] bg-[#FAFAFA] px-3 text-[16px] sm:text-[14px] text-[#171717] placeholder:text-[#737373] transition-colors duration-150 focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/20",
  btnPrimary:
    "inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#1D4ED8] font-medium text-white transition-[transform,background-color,opacity] duration-150 hover:bg-[#1E40AF] active:scale-[0.98] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2",
  btnSecondary:
    "inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-[#F4F4F5] font-medium text-[#171717] transition-[transform,background-color] duration-150 hover:bg-[#E4E4E7] active:scale-[0.98] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]",
  btnOutline:
    "inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#171717]/[0.12] bg-white font-medium text-[#525252] transition-[transform,background-color,color] duration-150 hover:bg-[#F4F4F5] hover:text-[#171717] active:scale-[0.98] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]",
} as const;

const COUNT_FMT = new Intl.NumberFormat("en-US");
export const formatCount = (n: number): string => COUNT_FMT.format(Number.isFinite(n) ? n : 0);
export const pluralize = (n: number, singular: string, plural = `${singular}s`): string =>
  `${formatCount(n)} ${n === 1 ? singular : plural}`;
export const normalizeAccent = (raw?: string): string =>
  !raw || raw.toUpperCase() === "#E5482E" ? "#1D4ED8" : raw;
