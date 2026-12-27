import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { useState, type PointerEvent, type WheelEvent } from "react";

import { useLanguage } from "./language-provider";
import type { ProjectMedia } from "@/lib/types";

export function FloorPlanViewer({ plan, onClose }: { plan: ProjectMedia; onClose: () => void }) {
  const { t } = useLanguage();
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [lastPointer, setLastPointer] = useState<{ x: number; y: number } | null>(null);
  const clampScale = (value: number) => Math.min(4, Math.max(1, value));
  const updateScale = (value: number) => {
    const next = clampScale(value);
    setScale(next);
    if (next === 1) setOffset({ x: 0, y: 0 });
  };
  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    updateScale(scale + (event.deltaY < 0 ? 0.2 : -0.2));
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (scale === 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    setLastPointer({ x: event.clientX, y: event.clientY });
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging || !lastPointer) return;
    setOffset((current) => ({ x: current.x + event.clientX - lastPointer.x, y: current.y + event.clientY - lastPointer.y }));
    setLastPointer({ x: event.clientX, y: event.clientY });
  };
  const stopDragging = () => {
    setDragging(false);
    setLastPointer(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label={plan.label || t("project.floorPlans")}>
      <div className="absolute right-4 top-4 flex items-center gap-2 sm:right-8 sm:top-8">
        <button type="button" className="grid size-11 place-items-center rounded-full border border-border text-foreground hover:border-gold hover:text-gold" onClick={() => updateScale(scale - 0.25)} aria-label={t("common.zoomOut")}><Minus className="size-4" /></button>
        <button type="button" className="grid size-11 place-items-center rounded-full border border-border text-foreground hover:border-gold hover:text-gold" onClick={() => updateScale(scale + 0.25)} aria-label={t("common.zoomIn")}><Plus className="size-4" /></button>
        <button type="button" className="grid size-11 place-items-center rounded-full border border-border text-foreground hover:border-gold hover:text-gold" onClick={() => { setScale(1); setOffset({ x: 0, y: 0 }); }} aria-label={t("common.reset")}><RotateCcw className="size-4" /></button>
        <button type="button" className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground" onClick={onClose} aria-label={t("common.close")}><X className="size-4" /></button>
      </div>
      <div className="plan-stage flex max-h-[90vh] max-w-full items-center justify-center overflow-hidden" onWheel={onWheel} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={stopDragging} onPointerCancel={stopDragging}>
        <img
          src={plan.url}
          alt={plan.label || t("project.floorPlans")}
          draggable={false}
          className={`max-h-[82vh] max-w-[92vw] select-none object-contain ${dragging ? "cursor-grabbing" : scale > 1 ? "cursor-grab" : "cursor-zoom-in"}`}
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`, transition: dragging ? "none" : "transform 180ms ease" }}
          onClick={() => { if (scale === 1) updateScale(1.75); }}
        />
      </div>
      <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-center text-xs text-muted-foreground">{Math.round(scale * 100)}% · {plan.label || t("project.floorPlans")}</p>
    </div>
  );
}
