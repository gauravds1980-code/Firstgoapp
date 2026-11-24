import React, { useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { useIsFocused, useRoute } from '@react-navigation/native';
import type { WindowRect } from './zippyStore';

/**
 * v1.3.0: where floating Zippy must NOT rest. Screens wrap their key controls and values (status pills,
 * Upload / Claim actions, chart bars, totals, OTP boxes, trailing chevrons…) in <ZippyAvoid>. While the
 * screen is focused each wrapper registers a window-space measurer; ZippyBubble measures them after a
 * route / layout / scroll change and picks a rest spot that does not intersect any of them
 * (pickZippyRest). Tiny route-keyed store, no provider.
 *
 * Also here: per-route "hide floating Zippy" (e.g. Face KYC capture), restored when the flag clears.
 */

/** Clearance (dp) kept between Zippy's body and an avoid-rect: the safe gutter around controls. */
export const ZIPPY_AVOID_GAP = 8;

type Entry = { route: string; weight: number; measure: (cb: (r: WindowRect | null) => void) => void };
const entries = new Map<string, Entry>();
const hidden = new Map<string, number>();
let version = 0;
const subs = new Set<() => void>();
const subscribe = (l: () => void) => { subs.add(l); return () => { subs.delete(l); }; };
const getVersion = () => version;
const emit = () => { version += 1; subs.forEach((l) => l()); };

/** Layout or scroll position changed on the focused screen: ZippyBubble re-checks its rest spot. */
export function bumpZippyAvoid() { emit(); }

/**
 * Call from a ScrollView's onScroll: one bump once scrolling pauses (trailing debounce), so Zippy
 * re-checks its spot without re-rendering on every scroll frame. Works on web too (no momentum events).
 */
let scrollTimer: ReturnType<typeof setTimeout> | null = null;
export function scrollZippyAvoid() {
  if (scrollTimer) clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => { scrollTimer = null; emit(); }, 140);
}

/** Re-renders whenever an avoid-rect is (un)registered, laid out, scrolled, or a hide flag changes. */
export function useZippyAvoidVersion(): number {
  return useSyncExternalStore(subscribe, getVersion, getVersion);
}

export type AvoidRect = WindowRect & { weight: number };

/** Measure every avoid-rect registered for `route` (window coordinates). Zero-size rects are dropped. */
export function measureZippyAvoid(route: string | undefined, cb: (rects: AvoidRect[]) => void) {
  const list = [...entries.values()].filter((e) => e.route === route);
  if (!list.length) { cb([]); return; }
  const out: AvoidRect[] = [];
  let left = list.length;
  const done = () => { left -= 1; if (left === 0) cb(out); };
  list.forEach((e) => {
    try {
      e.measure((r) => { if (r && r.width > 0 && r.height > 0) out.push({ ...r, weight: e.weight }); done(); });
    } catch { done(); }
  });
}

/**
 * Wrap a control or a key value so floating Zippy never rests on it. Lays out exactly like a View
 * (pass the child's outer layout style via `style`). `weight` 'soft' marks body copy Zippy should
 * prefer to leave clear, but may cover if nothing else fits.
 */
export function ZippyAvoid({ children, style, weight = 'hard', disabled = false }: {
  children?: React.ReactNode; style?: StyleProp<ViewStyle>; weight?: 'hard' | 'soft'; disabled?: boolean;
}) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const id = useId();
  const route = useRoute().name;
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused || disabled) return;
    entries.set(id, {
      route, weight: weight === 'hard' ? 10 : 1,
      measure: (cb) => {
        const node = ref.current;
        if (!node) { cb(null); return; }
        node.measureInWindow((x, y, width, height) => cb({ x, y, width, height }));
      },
    });
    emit();
    return () => { entries.delete(id); emit(); };
  }, [focused, disabled, id, route, weight]);
  return <View ref={ref} collapsable={false} style={style} onLayout={() => emit()}>{children}</View>;
}

/** Hide floating Zippy on the calling route while `on` (e.g. during a camera capture). Restored on clear / unmount. */
export function useZippyHidden(on: boolean) {
  const route = useRoute().name;
  useEffect(() => {
    if (!on) return;
    hidden.set(route, (hidden.get(route) ?? 0) + 1);
    emit();
    return () => {
      const n = (hidden.get(route) ?? 1) - 1;
      if (n <= 0) hidden.delete(route); else hidden.set(route, n);
      emit();
    };
  }, [on, route]);
}
export function isZippyHidden(route?: string) { return !!route && (hidden.get(route) ?? 0) > 0; }

// ---- Rest-spot picker (pure) --------------------------------------------------------------------

export type Box = { left: number; top: number; right: number; bottom: number };
export type RestInput = {
  /** Avoid-rects in the overlay's coordinates. */
  rects: AvoidRect[];
  minX: number; maxX: number; minY: number; maxY: number;
  /** Orb (top-left x, y) → everything Zippy draws (ride overhang, bob, shadow). */
  body: (x: number, y: number) => Box;
  /** Preferred side first. */
  side: 'left' | 'right';
  /** 'default': fresh screen, try the lowest spot on `side`, then upwards, then the other side.
   *  'nudge':   stay put unless the current spot covers something, else move to the nearest clear spot. */
  mode: 'default' | 'nudge';
  from?: { x: number; y: number };
  step?: number;
  gap?: number;
};
export type Rest = { x: number; y: number; side: 'left' | 'right'; score: number };

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** Weighted area of avoid-rects (inflated by the gutter) that Zippy's body would cover at (x, y). */
export function zippyCoverScore(input: Pick<RestInput, 'rects' | 'body' | 'gap'>, x: number, y: number) {
  const g = input.gap ?? ZIPPY_AVOID_GAP;
  const b = input.body(x, y);
  let s = 0;
  for (const r of input.rects) s += r.weight * overlap(b, { left: r.x - g, top: r.y - g, right: r.x + r.width + g, bottom: r.y + r.height + g });
  return s;
}

/**
 * Pick a resting spot for floating Zippy that covers no avoid-rect. Candidates sit on the two side
 * edges (Zippy always snaps to an edge) every `step` dp between minY and maxY. Returns null when
 * Zippy should stay where it is ('nudge' and the current spot is already clear or nothing is better).
 */
export function pickZippyRest(input: RestInput): Rest | null {
  const { minX, maxX, minY, maxY, side, mode, from } = input;
  const step = input.step ?? 8;
  const ys: number[] = [];
  for (let y = maxY; y > minY; y -= step) ys.push(y);
  ys.push(minY);
  const sides: ('left' | 'right')[] = side === 'right' ? ['right', 'left'] : ['left', 'right'];
  const xOf = (s: 'left' | 'right') => (s === 'right' ? maxX : minX);
  let cands = sides.flatMap((s) => ys.map((y) => ({ x: xOf(s), y, side: s })));
  if (mode === 'nudge') {
    if (!from) return null;
    const cur = zippyCoverScore(input, from.x, from.y);
    if (cur === 0) return null;
    // Nearest first; switching sides costs a little extra so Zippy prefers sliding along its own edge.
    const cost = (c: { x: number; y: number; side: string }) => Math.abs(c.y - from.y) + (c.side === side ? 0 : 120);
    cands = [...cands].sort((a, b) => cost(a) - cost(b));
    let best: Rest | null = null;
    for (const c of cands) {
      const score = zippyCoverScore(input, c.x, c.y);
      if (score === 0) return { ...c, score };
      if (!best || score < best.score) best = { ...c, score };
    }
    return best && best.score < cur ? best : null;
  }
  let best: Rest | null = null;
  for (const c of cands) {
    const score = zippyCoverScore(input, c.x, c.y);
    if (score === 0) return { ...c, score };
    if (!best || score < best.score) best = { ...c, score };
  }
  return best;
}
