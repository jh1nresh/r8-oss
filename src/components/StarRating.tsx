"use client";

import { Star } from "lucide-react";

interface StarRatingProps {
  rating: number;
  size?: number;
  interactive?: boolean;
  onChange?: (next: number) => void;
  color?: string;
  dark?: boolean;
}

export function StarRating({
  rating,
  size = 16,
  interactive = false,
  onChange,
  color = "#B45309",
  dark = false,
}: StarRatingProps) {
  const clamped = Math.max(1, Math.min(5, Math.round(rating)));
  const emptyStroke = dark ? "#3F3F46" : "#D4D4D8";

  if (!interactive) {
    return (
      <div
        className="inline-flex items-center gap-1"
        aria-label={`${clamped} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={size}
            strokeWidth={1.5}
            fill={n <= clamped ? color : "transparent"}
            color={n <= clamped ? color : emptyStroke}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-1"
      role="radiogroup"
      aria-label="Star rating"
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= clamped;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={n === clamped}
            aria-label={`Rate ${n} star${n > 1 ? "s" : ""}`}
            onClick={() => onChange?.(n)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] transition-colors duration-150 hover:bg-[#F4F4F5] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <Star
              size={size}
              strokeWidth={1.5}
              fill={active ? color : "transparent"}
              color={active ? color : "#A1A1AA"}
            />
          </button>
        );
      })}
    </div>
  );
}
