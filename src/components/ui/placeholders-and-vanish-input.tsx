// Source: Aceternity UI, https://ui.aceternity.com/registry/placeholders-and-vanish-input.json
// License and copyright notice: THIRD_PARTY_NOTICES.md at the repository root.
"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface RawPixel {
  x: number;
  y: number;
  color: [number, number, number, number];
}

interface AnimatedPixel {
  x: number;
  y: number;
  r: number;
  color: string;
}

/**
 * Supports both controlled (`value` + `onValueChange`) and uncontrolled
 * (`initialValue` + `onChange`) input modes.
 */
export interface PlaceholdersAndVanishInputProps {
  placeholders: string[];
  onChange?: ((e: React.ChangeEvent<HTMLInputElement>) => void) | undefined;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
  value?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  initialValue?: string | undefined;
  id?: string | undefined;
  "aria-label"?: string | undefined;
  /** Bin It Right: accessible name of the submit button, so it can be translated. */
  submitLabel?: string | undefined;
}

function prefersReducedMotionQuery(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function PlaceholdersAndVanishInput({
  placeholders,
  onChange,
  onSubmit,
  value: controlledValue,
  onValueChange,
  initialValue = "",
  id,
  "aria-label": ariaLabel,
  submitLabel = "Search",
}: PlaceholdersAndVanishInputProps) {
  const [currentPlaceholder, setCurrentPlaceholder] = useState(0);
  const framerReducedMotion = useReducedMotion();
  const shouldReduceMotion =
    Boolean(framerReducedMotion) || prefersReducedMotionQuery();

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (shouldReduceMotion || placeholders.length <= 1) {
      return;
    }

    const startAnimation = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      intervalRef.current = setInterval(() => {
        setCurrentPlaceholder((prev) => (prev + 1) % placeholders.length);
      }, 3000);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible" && intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      } else if (document.visibilityState === "visible") {
        startAnimation();
      }
    };

    startAnimation();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [placeholders, shouldReduceMotion]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const newDataRef = useRef<AnimatedPixel[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [internalValue, setInternalValue] = useState(initialValue);
  const [animating, setAnimating] = useState(false);
  // Bin It Right: each vanish animation gets a number; typing starts a new number, which cancels the
  // running animation, so a quick next search is never dropped while the old text dissolves.
  const runRef = useRef(0);

  const isControlled = controlledValue !== undefined;
  const value = isControlled ? controlledValue : internalValue;

  const updateValue = useCallback(
    (nextValue: string) => {
      if (!isControlled) {
        setInternalValue(nextValue);
      }
      onValueChange?.(nextValue);
    },
    [isControlled, onValueChange]
  );

  const draw = useCallback(() => {
    if (!inputRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null;
    try {
      ctx = canvas.getContext("2d", { willReadFrequently: true });
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    canvas.width = 800;
    canvas.height = 800;
    ctx.clearRect(0, 0, 800, 800);
    const computedStyles = getComputedStyle(inputRef.current);

    const fontSize = parseFloat(computedStyles.getPropertyValue("font-size"));
    ctx.font = `${fontSize * 2}px ${computedStyles.fontFamily}`;
    ctx.fillStyle = "#FFF";
    ctx.fillText(value, 16, 40);

    const imageData = ctx.getImageData(0, 0, 800, 800);
    const pixelData = imageData.data;
    const newData: RawPixel[] = [];

    for (let t = 0; t < 800; t++) {
      const i = 4 * t * 800;
      for (let n = 0; n < 800; n++) {
        const e = i + 4 * n;
        const r = pixelData[e] ?? 0;
        const g = pixelData[e + 1] ?? 0;
        const b = pixelData[e + 2] ?? 0;
        const a = pixelData[e + 3] ?? 0;
        if (r !== 0 && g !== 0 && b !== 0) {
          newData.push({
            x: n,
            y: t,
            color: [r, g, b, a],
          });
        }
      }
    }

    newDataRef.current = newData.map(({ x, y, color }) => ({
      x,
      y,
      r: 1,
      color: `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${color[3]})`,
    }));
  }, [value]);

  // Bin It Right: the text is rasterised only in vanishAndSubmit. Redrawing on every keystroke scanned an
  // 800 by 800 canvas per change, and the redraw after the app clears the field erased the particles.

  const animate = (start: number) => {
    const run = ++runRef.current;
    const animateFrame = (pos = 0) => {
      requestAnimationFrame(() => {
        if (run !== runRef.current) return;
        const newArr: AnimatedPixel[] = [];
        for (let i = 0; i < newDataRef.current.length; i++) {
          const current = newDataRef.current[i];
          if (!current) continue;
          if (current.x < pos) {
            newArr.push(current);
          } else {
            if (current.r <= 0) {
              current.r = 0;
              continue;
            }
            current.x += Math.random() > 0.5 ? 1 : -1;
            current.y += Math.random() > 0.5 ? 1 : -1;
            current.r -= 0.05 * Math.random();
            newArr.push(current);
          }
        }
        newDataRef.current = newArr;
        const ctx = canvasRef.current?.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.clearRect(pos, 0, 800, 800);
          newDataRef.current.forEach((t) => {
            const { x: n, y: i, r: s, color } = t;
            if (n > pos) {
              ctx.beginPath();
              ctx.rect(n, i, s, s);
              ctx.fillStyle = color;
              ctx.strokeStyle = color;
              ctx.stroke();
            }
          });
        }
        if (newDataRef.current.length > 0) {
          animateFrame(pos - 8);
        } else {
          updateValue("");
          setAnimating(false);
        }
      });
    };
    animateFrame(start);
  };

  const vanishAndSubmit = () => {
    if (shouldReduceMotion || prefersReducedMotionQuery()) {
      setAnimating(false);
      return;
    }

    setAnimating(true);
    draw();

    const currentVal = inputRef.current?.value ?? "";
    if (currentVal && inputRef.current) {
      const maxX = newDataRef.current.reduce(
        (prev, current) => (current.x > prev ? current.x : prev),
        0
      );
      if (newDataRef.current.length > 0) {
        animate(maxX);
      } else {
        setAnimating(false);
      }
    } else {
      setAnimating(false);
    }
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    vanishAndSubmit();
    onSubmit(e);
  };

  return (
    <form
      className={cn(
        "search-field w-full relative bg-[var(--paper)] h-15 rounded-full overflow-hidden border border-[var(--line-strong)] focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-[var(--focus)]"
      )}
      onSubmit={handleSubmit}
    >
      <canvas
        className={cn(
          "absolute pointer-events-none text-base transform scale-50 top-[20%] left-2 origin-top-left filter invert dark:invert-0 pr-20",
          !animating ? "opacity-0" : "opacity-100"
        )}
        ref={canvasRef}
      />
      <input
        id={id}
        aria-label={ariaLabel}
        onChange={(e) => {
          if (animating) {
            runRef.current++;
            newDataRef.current = [];
            canvasRef.current?.getContext("2d", { willReadFrequently: true })?.clearRect(0, 0, 800, 800);
            setAnimating(false);
          }
          updateValue(e.target.value);
          onChange?.(e);
        }}
        ref={inputRef}
        value={value}
        type="text"
        className={cn(
          "w-full relative text-[1.125rem] z-50 border-none bg-transparent text-[var(--ink)] h-full focus:outline-none focus:ring-0 pl-5 pr-32",
          animating && "text-transparent dark:text-transparent"
        )}
      />

      <button
        aria-label={submitLabel}
        disabled={!value}
        type="submit"
        className="search-field__submit absolute right-1.5 top-1.5 bottom-1.5 z-50 min-h-[48px] min-w-[48px] px-6 rounded-full flex items-center justify-center"
      >
        {submitLabel}
      </button>

      <div aria-hidden="true" className="absolute inset-0 flex items-center rounded-full pointer-events-none">
        {shouldReduceMotion ? (
          !value && (
            <p className="text-[1.125rem] font-normal text-[var(--ink-2)] pl-5 text-left w-[calc(100%-8rem)] truncate">
              {placeholders[currentPlaceholder] ?? ""}
            </p>
          )
        ) : (
          <AnimatePresence mode="wait">
            {!value && (
              <motion.p
                initial={{
                  y: 5,
                  opacity: 0,
                }}
                key={`current-placeholder-${currentPlaceholder}`}
                animate={{
                  y: 0,
                  opacity: 1,
                }}
                exit={{
                  y: -15,
                  opacity: 0,
                }}
                transition={{
                  duration: 0.3,
                  ease: "linear",
                }}
                className="text-[1.125rem] font-normal text-[var(--ink-2)] pl-5 text-left w-[calc(100%-8rem)] truncate"
              >
                {placeholders[currentPlaceholder] ?? ""}
              </motion.p>
            )}
          </AnimatePresence>
        )}
      </div>
    </form>
  );
}
