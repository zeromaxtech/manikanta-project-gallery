import { createElement, useEffect } from "react";

export function ModelViewer({ src, title }: { src: string; title: string }) {
  useEffect(() => {
    void import("@google/model-viewer");
  }, []);

  return (
    <div className="overflow-hidden rounded-sm border border-border bg-card">
      {createElement("model-viewer", {
        src,
        alt: title,
        "camera-controls": true,
        "auto-rotate": true,
        "shadow-intensity": "0.6",
        exposure: "1",
        style: { width: "100%", height: "420px", backgroundColor: "var(--card)" },
      })}
    </div>
  );
}
