"use client";

import { useEffect, useRef } from "react";

export function EmbedResizer({
  embedId,
  children,
}: {
  embedId?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!embedId || typeof window === "undefined" || window.parent === window) return;
    const postHeight = () => {
      const el = ref.current;
      if (!el) return;
      window.parent.postMessage(
        { type: "r8-resize", embedId, height: Math.ceil(el.getBoundingClientRect().height) },
        "*"
      );
    };
    postHeight();
    const observer = new ResizeObserver(postHeight);
    if (ref.current) observer.observe(ref.current);
    window.addEventListener("load", postHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener("load", postHeight);
    };
  }, [embedId]);

  return <div ref={ref}>{children}</div>;
}
