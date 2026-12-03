"use client";

import { Star } from "lucide-react";

interface StarRatingProps {
  rating: number;
  size?: number;
  interactive?: boolean;
  onChange?: (next: number) => void;
  color?: string;
}

export function StarRating({
  rating,
  size = 15,
  interactive = false,
  onChange,
  color = "#D97706",
}: StarRatingProps) {
  const clamped = Math.max(1, Math.min(5, Math.round(rating)));

  if (!interactive) {
    return (
      <div
        className="inline-flex items-center gap-0.5"
        aria-label={`${clamped} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={size}
            strokeWidth={1.75}
            fill={n <= clamped ? color : "transparent"}
            color={n <= clamped ? color : "#D6D3CD"}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Star rating">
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
            className="rounded-md p-1 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5482E]"
          >
            <Star
              size={size}
              strokeWidth={1.75}
              fill={active ? color : "transparent"}
              color={active ? color : "#C7C2B8"}
            />
          </button>
        );
      })}
    </div>
  );
}
