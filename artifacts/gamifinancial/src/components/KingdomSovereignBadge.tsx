/**
 * Task #37 — Persistent "★ Kingdom Sovereign" chip.
 * Task #41 — Show the wall-clock date alongside the turn count so the
 * milestone reads as a moment in the player's life, not just an abstract
 * turn number. `earnedAt` (ms epoch) has been persisted since v9; we now
 * render a relative phrase ("3 days ago") in the chip/banner, and the
 * compact chip toggles a small popover with the absolute date + turn on
 * tap/click for players who want the detail.
 *
 * Migration caveat: v8→v9 backfilled `earnedAt: Date.now()` at migration
 * time for veterans who had already completed their kingdom before the
 * field existed. We have no flag to detect those records, so their
 * "earned X ago" will be measured from whenever they first opened the app
 * after the upgrade — that's a slightly-late but still-meaningful
 * "you've been a sovereign since around then" cue, and strictly better
 * than hiding the date.
 *
 * Variants:
 *  • `compact` (default) — small inline pill with the relative phrase;
 *    tapping toggles a popover showing the absolute date + turn.
 *  • `banner` — slightly larger card-style banner for the
 *    BuildKingdomScreen header; renders both the relative and absolute
 *    date inline (no popover needed — there's room to breathe).
 */
import { useEffect, useRef, useState } from "react";
import { useGame } from "../context/GameContext";

export interface KingdomSovereignBadgeProps {
  variant?: "compact" | "banner";
  className?: string;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

function formatRelative(earnedAtMs: number, nowMs: number): string {
  const diff = nowMs - earnedAtMs;
  if (diff < 0) return "just now";
  if (diff < MINUTE_MS) return "just now";
  if (diff < HOUR_MS) {
    const m = Math.floor(diff / MINUTE_MS);
    return `${m} minute${m === 1 ? "" : "s"} ago`;
  }
  if (diff < DAY_MS) {
    const h = Math.floor(diff / HOUR_MS);
    return `${h} hour${h === 1 ? "" : "s"} ago`;
  }
  if (diff < WEEK_MS) {
    const d = Math.floor(diff / DAY_MS);
    return `${d} day${d === 1 ? "" : "s"} ago`;
  }
  if (diff < 30 * DAY_MS) {
    const w = Math.floor(diff / WEEK_MS);
    return `${w} week${w === 1 ? "" : "s"} ago`;
  }
  if (diff < 365 * DAY_MS) {
    const mo = Math.floor(diff / (30 * DAY_MS));
    return `${mo} month${mo === 1 ? "" : "s"} ago`;
  }
  const y = Math.floor(diff / (365 * DAY_MS));
  return `${y} year${y === 1 ? "" : "s"} ago`;
}

function formatAbsolute(earnedAtMs: number): string {
  try {
    return new Date(earnedAtMs).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return new Date(earnedAtMs).toDateString();
  }
}

export function KingdomSovereignBadge({
  variant = "compact",
  className,
}: KingdomSovereignBadgeProps) {
  const { state } = useGame();
  const earned = state.player.kingdomCompletedAt;

  // Re-render every minute so the relative phrase stays fresh while the
  // dashboard sits mounted. Cheap; only ticks when the badge is mounted
  // AND a record exists.
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!earned) return;
    const id = window.setInterval(() => setNowMs(Date.now()), MINUTE_MS);
    return () => window.clearInterval(id);
  }, [earned]);

  const [popoverOpen, setPopoverOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!popoverOpen) return;
    function onDocPointer(e: PointerEvent) {
      const node = wrapperRef.current;
      if (node && e.target instanceof Node && !node.contains(e.target)) {
        setPopoverOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setPopoverOpen(false);
    }
    document.addEventListener("pointerdown", onDocPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDocPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [popoverOpen]);

  if (!earned) return null;

  const relative = formatRelative(earned.earnedAt, nowMs);
  const absolute = formatAbsolute(earned.earnedAt);
  const fullLabel = `Kingdom Sovereign — earned on turn ${earned.turn}, ${absolute} (${relative})`;

  if (variant === "banner") {
    return (
      <div
        role="status"
        aria-label={fullLabel}
        className={`flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500/20 via-yellow-400/15 to-amber-500/20 border border-amber-300/40 px-3 py-2 ${className ?? ""}`}
      >
        <span aria-hidden className="text-base leading-none">
          ★
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-amber-50 text-[12px] font-black tracking-wide uppercase">
            Kingdom Sovereign
          </div>
          <div className="text-amber-200/80 text-[10px] font-bold">
            Earned on turn {earned.turn} · {absolute}
            <span className="text-amber-200/60 font-semibold">
              {" "}
              · {relative}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <span ref={wrapperRef} className={`relative inline-block ${className ?? ""}`}>
      <button
        type="button"
        aria-label={fullLabel}
        aria-expanded={popoverOpen}
        aria-haspopup="dialog"
        title={fullLabel}
        onClick={() => setPopoverOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-100 text-[11px] font-black tracking-wide hover:bg-amber-400/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70"
      >
        <span aria-hidden>★</span>
        <span>Sovereign</span>
        <span aria-hidden className="text-amber-200/60">
          ·
        </span>
        <span className="tabular-nums font-bold">turn {earned.turn}</span>
        <span aria-hidden className="text-amber-200/60">
          ·
        </span>
        <span className="font-bold">{relative}</span>
      </button>
      {popoverOpen ? (
        <div
          role="dialog"
          aria-label="Kingdom Sovereign details"
          className="absolute z-50 left-1/2 -translate-x-1/2 mt-2 w-56 rounded-lg border border-amber-300/40 bg-slate-900/95 backdrop-blur px-3 py-2 shadow-xl text-left"
        >
          <div className="text-amber-100 text-[11px] font-black uppercase tracking-wide">
            ★ Kingdom Sovereign
          </div>
          <div className="mt-1 text-amber-50 text-[12px] font-bold">
            Earned on turn{" "}
            <span className="tabular-nums">{earned.turn}</span>
          </div>
          <div className="text-amber-200/80 text-[11px] font-semibold">
            {absolute}
          </div>
          <div className="text-amber-200/60 text-[10px] font-semibold mt-0.5">
            {relative}
          </div>
        </div>
      ) : null}
    </span>
  );
}
