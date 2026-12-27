import React, { useRef, useState } from 'react';
import { Point } from '@/lib/perspectiveWarp';

interface PinCropperProps {
  imageUrl: string;
  pins: [Point, Point, Point, Point]; // TL, TR, BR, BL (0..1)
  onChange: (nextPins: [Point, Point, Point, Point]) => void;
}

const PIN_LABELS = ['TL', 'TR', 'BR', 'BL'];

export default function PinCropper({ imageUrl, pins, onChange }: PinCropperProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const updatePinFromClient = (clientX: number, clientY: number, idx: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const nx = Math.max(0.01, Math.min(0.99, (clientX - rect.left) / rect.width));
    const ny = Math.max(0.01, Math.min(0.99, (clientY - rect.top) / rect.height));

    const next: [Point, Point, Point, Point] = [
      { ...pins[0] },
      { ...pins[1] },
      { ...pins[2] },
      { ...pins[3] },
    ];
    next[idx] = { x: nx, y: ny };
    onChange(next);
  };

  const polygonPoints = pins.map((p) => `${p.x * 100},${p.y * 100}`).join(' ');

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none touch-none overflow-hidden bg-slate-950 rounded-xl p-2">
      <div
        ref={frameRef}
        className="relative max-w-full max-h-full aspect-auto flex items-center justify-center"
        onPointerMove={(e) => {
          if (draggingIdx === null) return;
          e.preventDefault();
          updatePinFromClient(e.clientX, e.clientY, draggingIdx);
        }}
        onPointerUp={() => setDraggingIdx(null)}
        onPointerCancel={() => setDraggingIdx(null)}
      >
        <img
          src={imageUrl}
          alt="Perspective Crop Target"
          className="max-w-full max-h-[60vh] w-auto h-auto object-contain pointer-events-none block"
          draggable={false}
        />

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <polygon
            points={polygonPoints}
            fill="rgba(56, 189, 248, 0.16)"
            stroke="#38bdf8"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {pins.map((pin, idx) => (
          <button
            key={PIN_LABELS[idx]}
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              setDraggingIdx(idx);
            }}
            style={{
              left: `${pin.x * 100}%`,
              top: `${pin.y * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`absolute w-8 h-8 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-[9px] font-black transition-transform ${
              draggingIdx === idx
                ? 'bg-amber-400 text-slate-950 scale-125 z-20'
                : 'bg-sky-500 text-white z-10'
            }`}
            aria-label={`Drag corner ${PIN_LABELS[idx]}`}
          >
            {PIN_LABELS[idx]}
          </button>
        ))}
      </div>
    </div>
  );
}
