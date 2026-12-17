"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { useState, useSyncExternalStore, ViewTransition } from "react";
import { type CoverData, ProjectCover } from "@/components/project/project-cover";

type DeckProject = CoverData & { slug: string };

const QUERY = "(min-width: 64rem)";
const subscribe = (cb: () => void) => {
  const mq = matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** Resting layout of a five-card hand: left %, top %, rotation. */
const CARD_WIDTH = 29;
const SLOTS = [
  { left: 0, top: 11, rotate: -5.5 },
  { left: 17.75, top: 3, rotate: -2.5 },
  { left: 35.5, top: 0, rotate: 0.5 },
  { left: 53.25, top: 3, rotate: 3 },
  { left: 71, top: 11, rotate: 6 },
];

const spring = { type: "spring", stiffness: 300, damping: 30, mass: 0.8 } as const;

/**
 * Desktop: five cards laid down like a hand, in a band wider than the
 * reading column so each card keeps a readable label. Pointing at one lifts and
 * straightens it while the rest step back and blur, so only one thing
 * asks for attention. Mobile: a plain swipeable row.
 */
export function ProjectDeck({ projects }: { projects: DeckProject[] }) {
  const fanned = useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);
  const [active, setActive] = useState<number | null>(null);
  const cards = projects.slice(0, SLOTS.length);

  return (
    <ul
      className="no-scrollbar -mx-(--pad-x) mt-6 flex snap-x snap-mandatory scroll-px-(--pad-x) gap-3 overflow-x-auto px-(--pad-x) pb-4 [--row:min(64rem,calc(100vw-4rem))] lg:relative lg:mr-0 lg:ml-[calc(50%-var(--row)/2)] lg:block lg:aspect-[100/23.5] lg:w-(--row) lg:overflow-visible lg:px-0 lg:pb-0"
      onPointerLeave={() => setActive(null)}
    >
      {cards.map((p, i) => (
        <DeckCard
          key={p.slug}
          project={p}
          index={i}
          fanned={fanned}
          state={active === null ? "rest" : active === i ? "active" : "dim"}
          onActivate={() => fanned && setActive(i)}
          onDeactivate={() => setActive(null)}
        />
      ))}
    </ul>
  );
}

function DeckCard({
  project,
  index,
  fanned,
  state,
  onActivate,
  onDeactivate,
}: {
  project: DeckProject;
  index: number;
  fanned: boolean;
  state: "rest" | "active" | "dim";
  onActivate: () => void;
  onDeactivate: () => void;
}) {
  const reduce = useReducedMotion();
  const slot = SLOTS[index];

  // Pointer position over the card, 0…1, drives tilt and sheen.
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 220, damping: 22 });
  const sy = useSpring(py, { stiffness: 220, damping: 22 });
  const rotateY = useTransform(sx, [0, 1], [-7, 7]);
  const rotateX = useTransform(sy, [0, 1], [6, -6]);
  const mx = useTransform(sx, (v) => `${v * 100}%`);
  const my = useTransform(sy, (v) => `${v * 100}%`);
  const sheen = useMotionTemplate`radial-gradient(420px circle at ${mx} ${my}, rgb(255 255 255 / 0.55), transparent 45%)`;

  const target = !fanned
    ? { y: 0, x: 0, rotate: 0, scale: 1, opacity: 1, filter: "blur(0px)" }
    : state === "active"
      ? { y: -14, x: 0, rotate: 0, scale: 1.035, opacity: 1, filter: "blur(0px)" }
      : state === "dim"
        ? { y: 6, x: 0, rotate: slot.rotate * 0.6, scale: 0.96, opacity: 0.28, filter: "blur(2px)" }
        : { y: 0, x: 0, rotate: slot.rotate, scale: 1, opacity: 1, filter: "blur(0px)" };

  function onMove(e: React.PointerEvent<HTMLElement>) {
    if (!fanned || reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  }

  function reset() {
    px.set(0.5);
    py.set(0.5);
  }

  return (
    <motion.li
      className="w-[80%] shrink-0 snap-start [perspective:1200px] sm:w-[46%] lg:absolute lg:left-(--left) lg:top-(--top) lg:w-(--w)"
      style={{ "--left": `${slot.left}%`, "--top": `${slot.top}%`, "--w": `${CARD_WIDTH}%`, zIndex: state === "active" ? 20 : index + 1 } as React.CSSProperties}
      initial={false}
      animate={target}
      transition={reduce ? { duration: 0 } : spring}
      onPointerEnter={onActivate}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      <motion.div style={fanned && !reduce ? { rotateX, rotateY, transformStyle: "preserve-3d" } : undefined}>
        <Link
          href={`/projects/${project.slug}`}
          className="group relative block rounded-[14px] outline-offset-4"
          onFocus={onActivate}
          onBlur={onDeactivate}
        >
          <ViewTransition name={`project-card-${project.slug}`}>
            <div>
              <ProjectCover project={project} sizes="(min-width: 1024px) 300px, (min-width: 640px) 46vw, 80vw" eager />
            </div>
          </ViewTransition>
          {/* Sheen that follows the pointer */}
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[14px] opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover:opacity-100"
            style={{ background: sheen }}
          />
          <span className="sr-only">: {project.tagline}. Read the case study.</span>
        </Link>
      </motion.div>
    </motion.li>
  );
}
