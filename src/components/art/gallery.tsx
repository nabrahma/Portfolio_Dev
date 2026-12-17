"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from "@/components/ui/icons";
import type { Render } from "@/content/art";

/**
 * Masonry of renders. Clicking one opens a lightbox (a native <dialog>,
 * so focus and Escape are handled by the browser); arrow keys move.
 * Opening /art#slug jumps straight to that render.
 */
export function Gallery({ renders }: { renders: Render[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const reduce = useReducedMotion();

  const open = useCallback((i: number) => {
    setIndex(i);
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, []);
  const close = useCallback(() => dialogRef.current?.close(), []);
  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + renders.length) % renders.length)), [renders.length]);

  useEffect(() => {
    const slug = decodeURIComponent(window.location.hash.slice(1));
    const i = renders.findIndex((r) => r.slug === slug);
    if (i >= 0) {
      document.getElementById(`art-${slug}`)?.scrollIntoView({ block: "center" });
      const t = setTimeout(() => open(i), 400);
      return () => clearTimeout(t);
    }
  }, [renders, open]);

  const current = index === null ? null : renders[index];

  return (
    <>
      <ul data-label="Renders" className="mt-10 columns-2 gap-3 sm:columns-3 sm:gap-4 [&>li]:mb-3 sm:[&>li]:mb-4">
        {renders.map((r, i) => (
          <li key={r.slug} id={`art-${r.slug}`} className="break-inside-avoid scroll-mt-24">
            <button
              type="button"
              onClick={() => open(i)}
              className="group block w-full cursor-zoom-in rounded-2xl border border-border bg-card p-1 text-left outline-offset-4 transition-colors hover:border-foreground/20"
            >
              <span data-sketch="render" className="relative block overflow-hidden rounded-xl bg-neutral-900">
                <Image
                  src={r.src}
                  alt={r.title}
                  width={r.width}
                  height={r.height}
                  sizes="(min-width: 896px) 270px, (min-width: 640px) 31vw, 46vw"
                  placeholder="blur"
                  blurDataURL={r.blur}
                  loading={i < 6 ? "eager" : "lazy"}
                  className="h-auto w-full transition-[scale] duration-700 ease-(--ease-out-soft) group-hover:scale-[1.03]"
                />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={current ? `Render: ${current.title}` : "Render"}
        onClose={() => setIndex(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm"
        data-lenis-prevent
      >
        <div className="pointer-events-none flex h-full flex-col items-center justify-center gap-4 p-4 sm:p-10">
          <AnimatePresence mode="wait" initial={false}>
            {current ? (
              <motion.figure
                key={current.slug}
                initial={reduce ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                className="pointer-events-auto flex max-h-full flex-col items-center"
              >
                <Image
                  src={current.src}
                  alt={current.title}
                  width={current.width}
                  height={current.height}
                  sizes="100vw"
                  placeholder="blur"
                  blurDataURL={current.blur}
                  className="h-auto max-h-[calc(100dvh-8rem)] w-auto rounded-lg object-contain shadow-2xl"
                />
                <figcaption className="mt-3 font-pixel text-xs text-white/50">
                  <span className="sr-only">{current.title}, </span>
                  {index! + 1}/{renders.length}
                </figcaption>
              </motion.figure>
            ) : null}
          </AnimatePresence>
        </div>
        <div className="fixed inset-x-0 top-4 flex justify-end px-4">
          <button type="button" onClick={close} aria-label="Close" className="ui-fast grid size-10 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
            <CloseIcon size={18} />
          </button>
        </div>
        <button type="button" onClick={() => step(-1)} aria-label="Previous render" className="ui-fast fixed top-1/2 left-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-6">
          <ArrowLeftIcon size={18} />
        </button>
        <button type="button" onClick={() => step(1)} aria-label="Next render" className="ui-fast fixed top-1/2 right-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-6">
          <ArrowRightIcon size={18} />
        </button>
      </dialog>
    </>
  );
}
