import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { GLYPH_METRICS, ParticleGlyph, PARTICLE_GLYPHS, type ParticleGlyphName } from "@/app/components/HeroParticleField";

/**
 * Interaction layer for the hero visual. Drop it in as the first child of
 * `.ara-hero-visual`; it wires itself to that parent element and adds:
 *
 * 1. Pointer parallax: the circle, the boy and the particle stream drift at
 *    different depths as the pointer moves (fine pointers only). Driven by the
 *    `--ara-hero-px` / `--ara-hero-py` custom properties on the visual, which the
 *    stylesheet maps onto the independent `translate` property so it never
 *    fights the intro animations that own `transform`.
 * 2. Tap / click burst: a handful of brand glyphs burst out from the tap point,
 *    the circle pulses and the boy gives a little bounce.
 * 3. A small "Tap to play" hint once the intro has finished, dismissed after
 *    the first tap.
 *
 * Everything is skipped for users who prefer reduced motion.
 */

const BURST_COUNT = 14;
const MAX_LIVE_PIECES = BURST_COUNT * 4;
const PARALLAX_EASE = 0.08;
// Show the hint once the intro sequence (circle pop at ~3.8s) has settled.
const HINT_DELAY_MS = 4200;

type BurstPiece = {
  id: number;
  glyph: ParticleGlyphName;
  x: number;
  y: number;
  width: number;
  height: number;
  dx: number;
  dy: number;
  spin: number;
  duration: number;
};

type PieceStyle = CSSProperties & Record<`--${string}`, string>;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export function HeroInteractionLayer() {
  const layerRef = useRef<HTMLDivElement>(null);
  const hitZoneRef = useRef<HTMLSpanElement>(null);
  const nextIdRef = useRef(0);
  const hasPlayedRef = useRef(false);
  const [pieces, setPieces] = useState<BurstPiece[]>([]);
  const [showHint, setShowHint] = useState(false);

  const removePiece = useCallback((id: number) => {
    setPieces((current) => current.filter((piece) => piece.id !== id));
  }, []);

  // Pointer parallax
  useEffect(() => {
    const visual = layerRef.current?.parentElement;
    if (!visual || prefersReducedMotion()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;

    const tick = () => {
      currentX += (targetX - currentX) * PARALLAX_EASE;
      currentY += (targetY - currentY) * PARALLAX_EASE;
      visual.style.setProperty("--ara-hero-px", currentX.toFixed(4));
      visual.style.setProperty("--ara-hero-py", currentY.toFixed(4));
      const settled = Math.abs(targetX - currentX) < 0.001 && Math.abs(targetY - currentY) < 0.001;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const setTarget = (x: number, y: number) => {
      targetX = x;
      targetY = y;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = visual.getBoundingClientRect();
      // Ignore the pointer once the hero has scrolled well out of view.
      if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setTarget(
        Math.max(-1, Math.min(1, (event.clientX - cx) / (window.innerWidth / 2))),
        Math.max(-1, Math.min(1, (event.clientY - cy) / (window.innerHeight / 2))),
      );
    };
    const onLeave = () => setTarget(0, 0);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Tap / click burst
  useEffect(() => {
    const visual = layerRef.current?.parentElement;
    const hitZone = hitZoneRef.current;
    if (!visual || !hitZone || prefersReducedMotion()) return;

    // The visual's box (and the boy's transparent image margins) overlap the
    // headline below it, so the visual itself stops taking pointer events and
    // only this zone, which ends just above the copy, starts a burst.
    visual.classList.add("ara-hero-visual--interactive");
    const copy = visual.closest(".ara-hero-stack")?.querySelector<HTMLElement>(".ara-hero-copy-shell");
    const sizeHitZone = () => {
      if (!copy) return;
      const height = copy.getBoundingClientRect().top - visual.getBoundingClientRect().top - 8;
      hitZone.style.height = `${Math.max(0, height)}px`;
    };
    sizeHitZone();
    const resizeObserver = new ResizeObserver(sizeHitZone);
    resizeObserver.observe(visual);
    if (copy) resizeObserver.observe(copy);

    const burst = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const rect = visual.getBoundingClientRect();
      const originX = event.clientX - rect.left;
      const originY = event.clientY - rect.top;

      const fresh: BurstPiece[] = Array.from({ length: BURST_COUNT }, (_, i) => {
        const angle = (Math.PI * 2 * i) / BURST_COUNT + randomBetween(-0.3, 0.3);
        const distance = randomBetween(70, 170);
        const glyph = PARTICLE_GLYPHS[(i + nextIdRef.current) % PARTICLE_GLYPHS.length];
        // Keep each glyph's own proportions: the SVGs stretch to their box.
        const metrics = GLYPH_METRICS[glyph];
        const extent = randomBetween(24, 42) / Math.max(metrics.width, metrics.height);
        return {
          id: nextIdRef.current++,
          glyph,
          x: originX,
          y: originY,
          width: metrics.width * extent,
          height: metrics.height * extent,
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance - 30,
          spin: randomBetween(-360, 360),
          duration: randomBetween(900, 1300),
        };
      });
      setPieces((current) => [...current, ...fresh].slice(-MAX_LIVE_PIECES));

      visual.querySelector<HTMLElement>(".ara-hero-circle")?.animate(
        [{ scale: "1" }, { scale: "1.08" }, { scale: "1" }],
        { duration: 520, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
      );
      visual.querySelector<HTMLElement>(".ara-hero-child-figure > img")?.animate(
        [
          { transform: "translateY(0) scale(1, 1)" },
          { transform: "translateY(0) scale(1.03, 0.96)", offset: 0.25 },
          { transform: "translateY(-14px) scale(0.98, 1.03)", offset: 0.6 },
          { transform: "translateY(0) scale(1, 1)" },
        ],
        { duration: 560, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );

      if (!hasPlayedRef.current) {
        hasPlayedRef.current = true;
        setShowHint(false);
      }
    };

    hitZone.addEventListener("pointerdown", burst);
    const hintTimer = window.setTimeout(() => {
      if (!hasPlayedRef.current) setShowHint(true);
    }, HINT_DELAY_MS);

    return () => {
      hitZone.removeEventListener("pointerdown", burst);
      resizeObserver.disconnect();
      visual.classList.remove("ara-hero-visual--interactive");
      window.clearTimeout(hintTimer);
    };
  }, []);

  return (
    <div ref={layerRef} aria-hidden="true" className="ara-hero-interaction-layer">
      <span ref={hitZoneRef} className="ara-hero-hit-zone" />
      {pieces.map((piece) => {
        const style: PieceStyle = {
          height: `${piece.height}px`,
          left: `${piece.x - piece.width / 2}px`,
          top: `${piece.y - piece.height / 2}px`,
          width: `${piece.width}px`,
          "--burst-dx": `${piece.dx}px`,
          "--burst-dy": `${piece.dy}px`,
          "--burst-spin": `${piece.spin}deg`,
          "--burst-duration": `${piece.duration}ms`,
        };
        return (
          <span
            key={piece.id}
            className="ara-hero-burst-piece"
            style={style}
            onAnimationEnd={() => removePiece(piece.id)}
          >
            <ParticleGlyph glyph={piece.glyph} />
          </span>
        );
      })}
      <span className="ara-hero-tap-hint" data-visible={showHint ? "true" : "false"}>
        Tap to play
      </span>
    </div>
  );
}
