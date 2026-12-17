"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Track } from "@/lib/music";
import { cn } from "@/lib/utils";

const FADE_IN_MS = 2800;
const FADE_OUT_MS = 450;
const VOLUME = 85; // YouTube volume, 0–100

/* -------------------------------------------------- YouTube IFrame API */

type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (s: number, allowSeekAhead: boolean) => void;
  setVolume: (v: number) => void;
  getVolume: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
};
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string;
      host?: string;
      width?: string;
      height?: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytPromise: Promise<YTNamespace> | null = null;
function loadYouTube(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  ytPromise ??= new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT!);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => {
      ytPromise = null;
      reject(new Error("YouTube API failed to load"));
    };
    document.head.appendChild(s);
  });
  return ytPromise;
}

const PLAYING = 1;
const PAUSED = 2;
const ENDED = 0;
const BUFFERING = 3;

const fmt = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* ------------------------------------------------------------- the card */

type Status = "idle" | "ready" | "playing" | "paused" | "blocked" | "failed";

/**
 * Album art with a record behind it, and real transport controls.
 *
 * The YouTube player is created (paused, cued at `startAt`) when you reach
 * for the card (hover, focus, touch) or once it has sat on screen for a
 * moment, never while you're just scrolling past. Pressing Play then calls
 * playVideo() inside the click itself, which is what browsers need before they allow sound. If a
 * browser still refuses, the video becomes clickable with a hint: a click
 * on the video is always a genuine gesture. YouTube requires the player to
 * stay visible while it plays, so the sleeve shows the video then.
 */
export function MusicCard({ track }: { track: Track }) {
  const root = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const raf = useRef(0);
  const watchdog = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [status, setStatus] = useState<Status>("idle");
  const [time, setTime] = useState({ t: track.startAt, d: 0 });

  const ramp = useCallback((to: number, ms: number, done?: () => void) => {
    const p = player.current;
    if (!p) return;
    cancelAnimationFrame(raf.current);
    const from = p.getVolume();
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const eased = to > from ? 1 - Math.pow(1 - k, 3) : k * k;
      p.setVolume(Math.round(from + (to - from) * eased));
      if (k < 1) raf.current = requestAnimationFrame(step);
      else done?.();
    };
    raf.current = requestAnimationFrame(step);
  }, []);

  // Create the player on intent, or after the card has been on screen a moment.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let cancelled = false;
    let started = false;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const intents = ["pointerenter", "focusin", "touchstart"] as const;
    const create = async () => {
      if (started || player.current) return;
      started = true;
      clearTimeout(settle);
      io.disconnect();
      intents.forEach((t) => el.removeEventListener(t, create));
      try {
        const YT = await loadYouTube();
        if (cancelled || !mount.current) return;
        const host = document.createElement("div");
        mount.current.appendChild(host);
        player.current = new YT.Player(host, {
          videoId: track.youtubeId,
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          playerVars: {
            start: track.startAt,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            playsinline: 1,
            rel: 0,
          },
          events: {
            onReady: (e) => {
              e.target.setVolume(0);
              setStatus("ready");
            },
            onStateChange: (e) => {
              if (e.data === PLAYING) {
                clearTimeout(watchdog.current);
                setStatus("playing");
                ramp(VOLUME, FADE_IN_MS);
              } else if (e.data === PAUSED) {
                setStatus((s) => (s === "playing" ? "paused" : s));
              } else if (e.data === ENDED) {
                setStatus("paused");
                player.current?.seekTo(track.startAt, true);
                player.current?.pauseVideo();
              }
            },
            onError: () => setStatus("failed"),
          },
        });
      } catch {
        setStatus("failed");
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      clearTimeout(settle);
      if (entry.isIntersecting) settle = setTimeout(create, 1500);
    });
    io.observe(el);
    intents.forEach((t) => el.addEventListener(t, create, { passive: true }));
    return () => {
      cancelled = true;
      clearTimeout(settle);
      io.disconnect();
      intents.forEach((t) => el.removeEventListener(t, create));
      cancelAnimationFrame(raf.current);
      clearTimeout(watchdog.current);
      player.current?.destroy();
      player.current = null;
    };
  }, [track.youtubeId, track.startAt, ramp]);

  // Clock for the seek bar.
  useEffect(() => {
    if (status !== "playing") return;
    const id = setInterval(() => {
      const p = player.current;
      if (p) setTime({ t: p.getCurrentTime(), d: p.getDuration() });
    }, 250);
    return () => clearInterval(id);
  }, [status]);

  /** Must run synchronously inside the click, so the browser lets it play. */
  function play(from?: number) {
    const p = player.current;
    if (!p) return;
    if (from !== undefined) {
      p.seekTo(from, true);
      setTime((x) => ({ ...x, t: from }));
    }
    p.setVolume(0);
    p.playVideo();
    clearTimeout(watchdog.current);
    watchdog.current = setTimeout(() => {
      const s = p.getPlayerState();
      if (s !== PLAYING && s !== BUFFERING) setStatus("blocked");
    }, 3000);
  }

  function pause() {
    clearTimeout(watchdog.current);
    setStatus("paused");
    ramp(0, FADE_OUT_MS, () => player.current?.pauseVideo());
  }

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const p = player.current;
    if (!p || !time.d) return;
    const r = e.currentTarget.getBoundingClientRect();
    const to = ((e.clientX - r.left) / r.width) * time.d;
    p.seekTo(to, true);
    setTime((x) => ({ ...x, t: to }));
    if (status !== "playing") play();
  }

  const ready = status !== "idle" && status !== "failed";
  const playing = status === "playing";
  // YouTube must be visible while it plays; when paused the cover comes back.
  const showVideo = status === "playing" || status === "blocked";
  const pct = time.d ? Math.min(100, (time.t / time.d) * 100) : 0;

  return (
    <div
      ref={root}
      className="group @container relative h-full min-h-[232px] overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute inset-0 flex items-stretch gap-4 p-4 @md:gap-5">
        <div className="relative z-0 aspect-square shrink-0 self-stretch">
          {/* the record */}
          <div
            aria-hidden="true"
            className={cn(
              "absolute inset-[5%] -z-10 rounded-full bg-[repeating-radial-gradient(circle,#111_0_2px,#1c1c1c_2px_4px)] shadow-lg transition-transform duration-700 ease-(--ease-out-soft)",
              playing ? "translate-x-[30%]" : "group-hover:translate-x-[16%]",
            )}
          >
            <div
              className={cn(
                "absolute inset-0 rounded-full",
                playing && "motion-safe:animate-[spin_3.2s_linear_infinite]",
              )}
            >
              <span className="absolute inset-[33%] rounded-full bg-accent" />
              <span className="absolute inset-[47%] rounded-full bg-[#111]" />
            </div>
          </div>

          {/* the sleeve: artwork, and the video behind it */}
          <div data-sketch="album art · video" className="relative h-full overflow-hidden rounded-xl bg-black shadow-md shadow-black/20">
            <div
              ref={mount}
              className={cn(
                "absolute inset-0 [&_iframe]:size-full [&_iframe]:border-0",
                status === "blocked"
                  ? "pointer-events-auto"
                  : "pointer-events-none",
              )}
            />
            {track.art ? (
              // eslint-disable-next-line @next/next/no-img-element -- remote artwork from Apple's CDN, already sized
              <img
                src={track.art}
                alt={`${track.title} cover art`}
                className={cn(
                  "pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-700",
                  showVideo && "opacity-0",
                )}
                loading="lazy"
                decoding="async"
              />
            ) : null}
            {status === "blocked" ? (
              <span className="pointer-events-none absolute inset-x-2 bottom-2 rounded-md bg-black/70 px-2 py-1 text-center text-[11px] text-white backdrop-blur">
                Your browser wants a tap on the video
              </span>
            ) : null}
          </div>
        </div>

        <div
          className={cn(
            // Padding (not a transform) makes room for the record, so the text
            // reflows inside the card instead of sliding past its edge.
            "flex min-w-0 flex-1 flex-col justify-end transition-[padding] duration-700 ease-(--ease-out-soft)",
            playing
              ? "pl-[clamp(0.75rem,14%,3.5rem)]"
              : "@md:group-hover:pl-[clamp(0.75rem,6%,1.5rem)]",
          )}
        >
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Bars active={playing} />
            {playing ? "Now playing" : "On repeat"}
          </span>
          <span className="mt-1 truncate text-base font-semibold tracking-tight text-foreground">
            {track.title}
          </span>
          <span className="truncate text-sm text-muted-foreground">
            {track.artist}
          </span>

          {/* seek bar */}
          <div className="mt-3 w-full max-w-56">
            <div
              role="slider"
              aria-label="Seek"
              aria-valuemin={0}
              aria-valuemax={Math.round(time.d)}
              aria-valuenow={Math.round(time.t)}
              aria-valuetext={`${fmt(time.t)} of ${fmt(time.d)}`}
              tabIndex={-1}
              onClick={seek}
              className={cn(
                "group/seek relative h-3 cursor-pointer",
                !time.d && "pointer-events-none opacity-40",
              )}
            >
              <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-muted" />
              <span
                className="absolute top-1/2 left-0 h-[3px] -translate-y-1/2 rounded-full bg-foreground"
                style={{ width: `${pct}%` }}
              />
              <span
                className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground opacity-0 transition-opacity group-hover/seek:opacity-100"
                style={{ left: `${pct}%` }}
              />
            </div>
            <div className="mt-0.5 flex justify-between font-pixel text-[10px] text-muted-foreground tabular-nums">
              <span>{fmt(time.t)}</span>
              <span>{time.d ? fmt(time.d) : "--:--"}</span>
            </div>
          </div>

          {/* transport */}
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => (playing ? pause() : play())}
              disabled={!ready}
              aria-label={playing ? "Pause" : "Play"}
              className="ui-fast grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-foreground text-background hover:opacity-85 active:scale-95 disabled:cursor-wait disabled:opacity-50"
            >
              {playing ? (
                <svg
                  viewBox="0 0 24 24"
                  className="size-3.5"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  className="ml-0.5 size-3.5"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" />
                </svg>
              )}
            </button>
            <button
              type="button"
              onClick={() => play(track.startAt)}
              disabled={!ready}
              aria-label={`Jump to ${fmt(track.startAt)}`}
              className="ui-fast flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border px-2.5 text-xs @sm:px-3 font-medium text-foreground hover:bg-muted active:scale-95 disabled:cursor-wait disabled:opacity-50"
              title={`Jump to ${fmt(track.startAt)}`}
            >
              <svg
                viewBox="0 0 24 24"
                className="size-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
              </svg>
              <span className="hidden font-pixel tabular-nums @sm:inline">
                {fmt(track.startAt)}
              </span>
            </button>
            {status === "failed" ? (
              <span className="text-xs text-muted-foreground">
                Player unavailable
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Four tiny equaliser bars that dance while playing. */
function Bars({ active }: { active: boolean }) {
  return (
    <span aria-hidden="true" className="flex h-3 items-end gap-[2px]">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn(
            "w-[2px] origin-bottom rounded-full bg-accent",
            active
              ? "h-full motion-safe:animate-[eq_900ms_ease-in-out_infinite]"
              : "h-1",
          )}
          style={active ? { animationDelay: `${i * 140}ms` } : undefined}
        />
      ))}
    </span>
  );
}
