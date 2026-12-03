"use client";

import { useEffect, useRef } from "react";

interface EmbedResizerProps {
  embedId?: string;
  children: React.ReactNode;
}

export function EmbedResizer({ embedId, children }: EmbedResizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!embedId || typeof window === "undefined" || window.parent === window) {
      return;
    }

    const postHeight = () => {
      const el = containerRef.current;
      if (!el) return;
      const height = Math.ceil(el.getBoundingClientRect().height);
      window.parent.postMessage(
        {
          type: "r8-resize",
          embedId,
          height,
        },
        "*"
      );
    };

    postHeight();
    const observer = new ResizeObserver(postHeight);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    window.addEventListener("load", postHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener("load", postHeight);
    };
  }, [embedId]);

  return <div ref={containerRef}>{children}</div>;
}
