import { useCallback, useEffect, useRef, useState } from 'react';

interface VirtualJoystickProps {
  isCssRotated: boolean;
  isDriving?: boolean;
  onChange: (x: number, y: number, sprint: boolean) => void;
}

const MAX_RADIUS = 48;
const DEADZONE = 0.1;

/**
 * Authentic PUBG Mobile Floating Analog Joystick:
 * - Covers the lower-left thumb zone (keeps Top-Left MiniMap 100% clear).
 * - Anchors the joystick center AT YOUR EXACT TOUCH POINT on pointerdown -> ZERO sudden jump!
 * - Smooth 360-degree analog speed ramp with 10% deadzone + forward Sprint Lock indicator.
 * - Handles both native landscape and CSS-rotated portrait mobile screens cleanly.
 */
export function VirtualJoystick({
  isCssRotated,
  isDriving = false,
  onChange,
}: VirtualJoystickProps) {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const originClientRef = useRef({ x: 0, y: 0 });
  const isRotatedRef = useRef(isCssRotated);
  const onChangeRef = useRef(onChange);

  const [active, setActive] = useState(false);
  const [padPos, setPadPos] = useState<{ x: number; y: number } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);

  useEffect(() => {
    isRotatedRef.current = isCssRotated;
  }, [isCssRotated]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const resetStick = useCallback(() => {
    pointerIdRef.current = null;
    setActive(false);
    setPadPos(null);
    setKnob({ x: 0, y: 0 });
    setSprinting(false);
    onChangeRef.current(0, 0, false);
  }, []);

  useEffect(() => {
    return () => {
      onChangeRef.current(0, 0, false);
    };
  }, []);

  const updateFromClient = (clientX: number, clientY: number) => {
    const rawDx = clientX - originClientRef.current.x;
    const rawDy = clientY - originClientRef.current.y;

    // When container is CSS-rotated 90deg clockwise on a portrait phone,
    // screen +Y maps to local +X, and screen -X maps to local +Y.
    const localDx = isRotatedRef.current ? rawDy : rawDx;
    const localDy = isRotatedRef.current ? -rawDx : rawDy;

    const dist = Math.hypot(localDx, localDy);
    const clampedDist = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(localDy, localDx);

    const cx = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const cy = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

    setKnob({ x: cx, y: cy });

    // Apply clean deadzone + smooth PUBG analog magnitude curve
    const rawMag = clampedDist / MAX_RADIUS;
    if (rawMag <= DEADZONE) {
      setSprinting(false);
      onChangeRef.current(0, 0, false);
      return;
    }

    const scaledMag = (rawMag - DEADZONE) / (1 - DEADZONE);
    const smoothMag = Math.pow(scaledMag, 1.15);
    const normX = Math.cos(angle) * smoothMag;
    const normY = Math.sin(angle) * smoothMag;

    // PUBG-style forward sprint zone when thumb pushes straight up past 84%
    const isSprint = !isDriving && normY < -0.84 && Math.abs(normX) < 0.52;

    setSprinting(isSprint);
    onChangeRef.current(normX, normY, isSprint);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);

    // Anchor origin EXACTLY where the thumb landed (0,0 initial delta -> ZERO jerk!)
    originClientRef.current = { x: e.clientX, y: e.clientY };

    const rect = e.currentTarget.getBoundingClientRect();
    let localX: number;
    let localY: number;
    if (isRotatedRef.current) {
      localX = e.clientY - rect.top;
      localY = rect.right - e.clientX;
    } else {
      localX = e.clientX - rect.left;
      localY = e.clientY - rect.top;
    }

    setPadPos({ x: localX, y: localY });
    setKnob({ x: 0, y: 0 });
    setSprinting(false);
    setActive(true);
    onChangeRef.current(0, 0, false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetStick();
  };

  return (
    <div
      ref={zoneRef}
      role="slider"
      aria-label="Movement joystick"
      aria-valuetext={sprinting ? 'Sprinting' : active ? 'Moving' : 'Idle'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      className="fixed bottom-0 left-0 z-20 h-[56%] w-[36%] min-h-[155px] min-w-[165px] max-w-[320px] select-none cursor-grab active:cursor-grabbing"
      style={{ touchAction: 'none' }}
    >
      {/* Floating / Resting Analog Base */}
      <div
        className="pointer-events-none absolute flex flex-col items-center"
        style={
          active && padPos
            ? {
                left: `${padPos.x}px`,
                top: `${padPos.y}px`,
                transform: 'translate(-50%, -50%)',
              }
            : {
                left: '74px',
                bottom: '74px',
                transform: 'translate(-50%, 50%)',
              }
        }
      >
        {/* PUBG-Style Floating Sprint / Steer Lock Pill above ring */}
        <div
          className={`absolute -top-7 rounded-md border px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase transition-opacity ${
            isDriving
              ? active
                ? 'border-sky-400/70 bg-sky-500/25 text-sky-200 opacity-100'
                : 'border-sky-400/35 bg-[#0E131D]/70 text-sky-300/70 opacity-75'
              : sprinting
                ? 'border-amber-300 bg-amber-400 text-[#0B0F17] opacity-100 shadow-md'
                : active
                  ? 'border-white/20 bg-[#0E131D]/75 text-white/65 opacity-80'
                  : 'opacity-0'
          }`}
        >
          {isDriving ? 'STEER' : sprinting ? 'SPRINT LOCK' : 'SPRINT'}
        </div>

        {/* Outer Tactile Ring */}
        <div
          className={`relative flex h-[112px] w-[112px] items-center justify-center rounded-full border-2 transition-colors ${
            active
              ? isDriving
                ? 'border-sky-400/75 bg-[#0E131D]/52'
                : 'border-amber-400/75 bg-[#0E131D]/52'
              : 'border-white/22 bg-[#0E131D]/30'
          }`}
        >
          {/* Subtle Cardinal Notches */}
          <span className="absolute top-2 h-1.5 w-1.5 rounded-full bg-white/40" />
          <span className="absolute bottom-2 h-1.5 w-1.5 rounded-full bg-white/25" />
          <span className="absolute left-2 h-1.5 w-1.5 rounded-full bg-white/25" />
          <span className="absolute right-2 h-1.5 w-1.5 rounded-full bg-white/25" />

          {/* Inner Deadzone Guide Circle */}
          <div className="h-11 w-11 rounded-full border border-white/14" />

          {/* Smooth Analog Thumb Stick */}
          <div
            className={`absolute h-[46px] w-[46px] rounded-full border-2 shadow-lg ${
              sprinting
                ? 'border-amber-100 bg-amber-400'
                : active
                  ? isDriving
                    ? 'border-sky-200 bg-sky-400/90'
                    : 'border-amber-200 bg-amber-500/90'
                  : 'border-white/50 bg-white/25'
            }`}
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
