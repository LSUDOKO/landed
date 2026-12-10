"use client";
import { MotionConfig, motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useId, useRef, type ReactNode } from "react";

const EASE = [0.2, 0.7, 0.2, 1] as const;
// Visitors who ask for less motion get the finished page at once: no waits, no fades.
const NOW = { duration: 0 } as const;

export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Content that settles into place the first time it scrolls into view. */
export function Reveal({ children, delay = 0, y = 26, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  const still = useReducedMotion();
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-70px" }} transition={still ? NOW : { duration: 0.75, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/** Same, but on mount: for the hero, where the order is the point. */
export function Enter({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const still = useReducedMotion();
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={still ? NOW : { duration: 0.8, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

type Art = { src: string; w: number; h: number; width: number; strokes: string[] };
/** A brush picture revealed along its own strokes, in the order they were painted. */
export function BrushDraw({ art, className, label, delay = 0, each = 1.5, gap = 0.2, inView = false }: { art: Art; className?: string; label?: string; delay?: number; each?: number; gap?: number; inView?: boolean }) {
  const id = "m" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const still = useReducedMotion();
  const shown = { pathLength: 1, opacity: 1 };
  return (
    <svg className={className} viewBox={`0 0 ${art.w} ${art.h}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={art.w} height={art.h}>
          {art.strokes.map((d, i) => (
            <motion.path
              key={i} d={d} fill="none" stroke="#fff" strokeWidth={art.width} strokeLinecap="round" strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0 }}
              {...(inView ? { whileInView: shown, viewport: { once: true, margin: "-60px" } } : { animate: shown })}
              transition={still ? NOW : { pathLength: { duration: each, delay: delay + i * gap, ease: "easeInOut" }, opacity: { duration: 0.01, delay: delay + i * gap } }}
            />
          ))}
        </mask>
      </defs>
      <image href={art.src} width={art.w} height={art.h} mask={`url(#${id})`} />
    </svg>
  );
}

/** The hero's moving parts: the plate sinks slower than the page, the words lift and fade. */
export function HeroParallax({ plate, children }: { plate: ReactNode; children: ReactNode }) {
  const { scrollY } = useScroll();
  const plateY = useTransform(scrollY, [0, 900], [0, 200]);
  const innerY = useTransform(scrollY, [0, 700], [0, -70]);
  const innerO = useTransform(scrollY, [0, 520], [1, 0]);
  return (
    <>
      <motion.div className="hero-plate" style={{ y: plateY }} aria-hidden="true">{plate}</motion.div>
      <motion.div className="wrap hero-inner" style={{ y: innerY, opacity: innerO }}>{children}</motion.div>
    </>
  );
}

/** Drifts its child against the scroll while it crosses the viewport. */
export function Drift({ children, by = 60, className }: { children: ReactNode; by?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [by, -by]);
  return <motion.div ref={ref} className={className} style={{ y }}>{children}</motion.div>;
}

/** Three brush lines that are pulled down the side of the steps as you read them. */
export function ScrollLines({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.55"] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  return (
    <div className="how" ref={ref}>
      <div className="how-line" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} style={{ scaleY: p, left: `${22 + i * 22}%`, opacity: 1 - i * 0.22 }} />
        ))}
      </div>
      {children}
    </div>
  );
}

/** A card drawing wiped in from the left, the direction the brush travelled. */
export function Wipe({ src, alt = "", w, h, delay = 0 }: { src: string; alt?: string; w: number; h: number; delay?: number }) {
  // The wrapper is what gets watched: an image clipped to nothing never counts as "in view".
  return (
    <motion.div initial="hidden" whileInView="shown" viewport={{ once: true, margin: "-60px" }}>
      <motion.img src={src} alt={alt} width={w} height={h} variants={{ hidden: { clipPath: "inset(0 100% 0 0)" }, shown: { clipPath: "inset(0 0% 0 0)" } }} transition={{ duration: 1, delay, ease: "easeInOut" }} />
    </motion.div>
  );
}
