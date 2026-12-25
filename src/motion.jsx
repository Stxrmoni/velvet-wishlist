// Small, purposeful motion. Everything here does nothing (or jumps straight to the end)
// when the phone is set to "Reduce Motion".
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const calm = () =>
  typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Theme wipe: the new look spreads out from where you tapped.
export function wipeFrom(event, apply) {
  if (!document.startViewTransition || calm()) {
    apply();
    return;
  }
  const box = event.currentTarget.getBoundingClientRect();
  // A keyboard "click" has no position, so start from the middle of the button.
  const x = event.clientX || box.left + box.width / 2;
  const y = event.clientY || box.top + box.height / 2;
  const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const vt = document.startViewTransition(() => flushSync(apply));
  vt.ready
    .then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
        { duration: 600, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
      )
    )
    .catch(() => {}); // a second tap cuts the first wipe short
}

// ---- Rolling numbers: plain text until a digit changes, then that digit rolls to its new value.
const isDigit = (c) => c >= '0' && c <= '9';

function RollDigit({ char }) {
  const [shown, setShown] = useState(char);
  const [strip, setStrip] = useState(null);
  const stripRef = useRef(null);
  if (shown !== char) {
    setShown(char);
    if (isDigit(shown) && isDigit(char) && !calm()) {
      const from = Number(shown);
      const to = Number(char);
      const step = to > from ? 1 : -1;
      const digits = [];
      for (let d = from; d !== to + step; d += step) digits.push(d);
      setStrip(digits);
    } else {
      setStrip(null);
    }
  }
  useLayoutEffect(() => {
    if (!strip || !stripRef.current) return undefined;
    const anim = stripRef.current.animate(
      [{ transform: 'translateY(0)' }, { transform: `translateY(-${(strip.length - 1) * 100}%)` }],
      { duration: 380 + strip.length * 40, easing: EASE, fill: 'forwards' }
    );
    anim.onfinish = () => setStrip(null);
    return () => anim.cancel();
  }, [strip]);

  return (
    <span className="relative inline-block" style={strip ? { clipPath: 'inset(-1px 0)' } : undefined}>
      <span style={strip ? { visibility: 'hidden' } : undefined}>{char}</span>
      {strip && (
        <span ref={stripRef} aria-hidden="true" className="absolute inset-0">
          {strip.map((d) => (
            <span key={d} className="block h-full">
              {d}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

export function RollingNumber({ value }) {
  const chars = String(value).split('');
  // Keyed from the right, so 9 -> 10 keeps the ones column in place.
  return (
    <span className="tabular-nums whitespace-nowrap">
      {chars.map((c, i) => (
        <RollDigit key={chars.length - i} char={c} />
      ))}
    </span>
  );
}

// ---- Text decode: letters scramble, then settle one by one.
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ#*+?';
export function DecodeText({ text }) {
  const [out, setOut] = useState(() => (calm() ? text : ''));
  useEffect(() => {
    if (calm()) {
      setOut(text);
      return undefined;
    }
    const letters = Array.from(text);
    const start = performance.now();
    const total = 500 + letters.length * 70;
    const tick = () => {
      const done = Math.floor(Math.max(0, (performance.now() - start - 350) / (total - 350)) * letters.length);
      setOut(
        letters
          .map((c, i) => (i < done || c === ' ' ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join('')
      );
      if (done >= letters.length) clearInterval(timer);
    };
    const timer = setInterval(tick, 45);
    tick();
    return () => clearInterval(timer);
  }, [text]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{out}</span>
    </>
  );
}

// ---- Check that draws itself: the circle closes, then the tick.
export function DrawnCheck({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`vw-drawn ${className}`}>
      <circle cx="12" cy="12" r="10" pathLength="1" transform="rotate(-90 12 12)" />
      <path d="M7.5 12.5l3 3 6-6.5" pathLength="1" />
    </svg>
  );
}

// ---- Faces of the people sharing a gift; they spread apart when you tap or hover.
export function FaceStack({ people }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
      aria-label={`Shared by ${people.map((p) => p.name).join(', ')}`}
      className="hit flex shrink-0 cursor-pointer"
    >
      {people.map((p, i) => {
        let hue = 0;
        for (const c of p.id) hue = (hue * 31 + c.charCodeAt(0)) % 360;
        return (
          <span
            key={p.id}
            style={{
              backgroundColor: `hsl(${hue} 45% 38%)`,
              borderColor: 'var(--vw-card)',
              marginLeft: i === 0 ? 0 : open ? 4 : -9,
              transitionDelay: `${i * 25}ms`,
            }}
            className="vw-face w-6 h-6 rounded-full border-2 text-white text-[10px] font-bold flex items-center justify-center"
          >
            {(Array.from(p.name.trim())[0] || '?').toUpperCase()}
          </span>
        );
      })}
    </button>
  );
}

// ---- Toasts: short confirmations of things you just did. They pile up; tap to spread them out.
let pushToast = null;
let toastId = 0;
export const toast = (text) => pushToast?.(text);

const TOAST_H = 46;
export function Toaster() {
  const [list, setList] = useState([]); // newest first
  const [open, setOpen] = useState(false);
  useEffect(() => {
    pushToast = (text) => setList((prev) => [{ id: ++toastId, text }, ...prev].slice(0, 4));
    return () => {
      pushToast = null;
    };
  }, []);
  // The oldest goes first. An opened pile stays a little longer so it can be read.
  useEffect(() => {
    if (list.length === 0) {
      setOpen(false);
      return undefined;
    }
    const t = setTimeout(
      () => setList((prev) => (open ? [] : prev.slice(0, -1))),
      open ? 5000 : list.length > 1 ? 1600 : 2600
    );
    return () => clearTimeout(t);
  }, [list, open]);

  return (
    <div
      role="status"
      aria-live="polite"
      style={{ top: 'calc(max(0.75rem, env(safe-area-inset-top)) + 3.25rem)' }}
      className="fixed inset-x-0 z-[70] flex justify-center pointer-events-none"
    >
      <div className="relative w-[min(88vw,340px)]">
        {list.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => (list.length > 1 && !open ? setOpen(true) : setList([]))}
            style={{
              height: TOAST_H,
              zIndex: 10 - i,
              transform: open ? `translateY(${i * (TOAST_H + 8)}px)` : `translateY(${i * 8}px) scale(${1 - i * 0.05})`,
              opacity: open || i < 3 ? 1 : 0,
              backgroundColor: 'var(--vw-card)',
              borderColor: 'var(--vw-border)',
              color: 'var(--vw-text)',
              borderRadius: 'var(--vw-r-inner)',
            }}
            className="vw-toast absolute inset-x-0 top-0 px-3.5 border shadow-lg flex items-center gap-2.5 text-sm font-medium text-left pointer-events-auto cursor-pointer"
          >
            <span style={{ color: 'var(--vw-good)' }} className="shrink-0">
              <DrawnCheck />
            </span>
            <span className="truncate">{t.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---- Swipe a row left: it slides and its actions stretch in behind it.
// actions: [{ label, run, color }]. With fullSwipe, a long swipe does the first one straight away.
export function SwipeRow({ actions, fullSwipe, disabled, children }) {
  const rowRef = useRef(null);
  const bodyRef = useRef(null);
  const tray = useRef(null);
  const drag = useRef(null);
  const swallowClick = useRef(false);
  const [open, setOpen] = useState(false);
  const rest = actions.length * 84;

  const place = (x, settle) => {
    const t = settle && !calm() ? `320ms ${EASE}` : '';
    bodyRef.current.style.transition = t && `transform ${t}`;
    tray.current.style.transition = t && `width ${t}`;
    bodyRef.current.style.transform = x ? `translateX(${-x}px)` : '';
    tray.current.style.width = `${x}px`;
  };
  const settle = (next) => {
    setOpen(next);
    place(next ? rest : 0, true);
  };

  const down = (e) => {
    swallowClick.current = false;
    if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, base: open ? rest : 0, on: false, at: open ? rest : 0 };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = d.x - e.clientX;
    if (!d.on) {
      if (Math.abs(e.clientY - d.y) > 10) {
        drag.current = null;
        return;
      }
      if (Math.abs(dx) < 8) return;
      d.on = true;
      swallowClick.current = true;
      rowRef.current.setPointerCapture(e.pointerId);
    }
    const width = rowRef.current.offsetWidth;
    let at = Math.max(0, d.base + dx);
    // Past the buttons it gets heavier, unless a long swipe means something.
    if (!fullSwipe && at > rest) at = rest + (at - rest) * 0.25;
    d.at = Math.min(at, width);
    place(d.at, false);
  };
  const up = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    if (e.type !== 'pointercancel' && fullSwipe && d.at > rowRef.current.offsetWidth * 0.6) {
      settle(false);
      actions[0].run();
      return;
    }
    settle(d.at > (d.base ? rest * 0.75 : rest * 0.45));
  };

  return (
    <div
      ref={rowRef}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClickCapture={(e) => {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
      onDragStart={(e) => e.preventDefault()}
      style={{ touchAction: 'pan-y' }}
      className="relative overflow-hidden select-none"
    >
      <div ref={tray} style={{ width: 0 }} aria-hidden={!open} className="absolute inset-y-0 right-0 flex overflow-hidden">
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            tabIndex={open ? 0 : -1}
            disabled={disabled}
            onClick={() => {
              settle(false);
              a.run();
            }}
            style={a.style}
            className="flex-1 min-w-0 overflow-hidden whitespace-nowrap text-xs font-semibold cursor-pointer"
          >
            {a.label}
          </button>
        ))}
      </div>
      <div ref={bodyRef}>{children}</div>
    </div>
  );
}

// ---- Delete: rows fold away and the list closes the gap. Returns a function that brings them back.
export async function foldAway(elements) {
  const els = elements.filter(Boolean);
  if (calm() || els.length === 0) return () => {};
  const anims = els.map((el) => {
    const cs = getComputedStyle(el);
    return el.animate(
      [
        { height: `${el.offsetHeight}px`, minHeight: 0, marginTop: cs.marginTop, marginBottom: cs.marginBottom, opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'scale(0.97)', offset: 0.45 },
        { height: '0px', minHeight: 0, marginTop: '0px', marginBottom: '0px', borderTopWidth: 0, borderBottomWidth: 0, opacity: 0, transform: 'scale(0.97)' },
      ],
      { duration: 320, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }
    );
  });
  // The timeout covers a hidden tab, where animations never finish.
  await Promise.race([Promise.allSettled(anims.map((a) => a.finished)), new Promise((r) => setTimeout(r, 600))]);
  return () => anims.forEach((a) => a.cancel());
}

// ---- Carousel depth: on a phone, the lists either side sit back, a little smaller and softer.
export function applyDepth(container, on) {
  if (!container) return;
  const active = on && window.innerWidth < 640 && !calm();
  const width = container.clientWidth;
  const center = container.scrollLeft + width / 2;
  for (const el of container.children) {
    const away = Math.abs(el.offsetLeft + el.offsetWidth / 2 - center) / width;
    const t = active ? Math.min(1, Math.max(0, (away - 0.08) / 0.75)) : 0;
    el.style.transform = t ? `scale(${(1 - t * 0.08).toFixed(4)})` : '';
    // Half-pixel steps, so the phone isn't re-blurring on every frame.
    const blur = Math.round(t * 4) / 2;
    el.style.filter = blur ? `blur(${blur}px)` : '';
  }
}

// ---- Drag to reorder: the card lifts, its shadow grows and the others part around it.
// Put the returned handlers on a grip. `ids` is the order on screen; onDrop gets the new order.
export function useDragOrder({ ids, elementFor, onDrop }) {
  const live = useRef(null);
  const latest = useRef(null);
  latest.current = { ids, elementFor, onDrop };

  const layout = () => {
    const s = live.current;
    if (!s) return;
    const dy = s.pointerY - s.startY + (s.scroller ? s.scroller.scrollTop - s.startScroll : 0);
    s.rows[s.from].el.style.transform = `translateY(${dy}px) scale(1.03)`;
    // A neighbour gives way once the edge you're pushing with passes its middle.
    const top = s.rows[s.from].top + dy;
    const bottom = top + s.rows[s.from].h;
    let to = s.from;
    s.rows.forEach((r, i) => {
      const rowMid = r.top + r.h / 2;
      if (i > s.from && bottom > rowMid) to = i;
      if (i < s.from && top < rowMid && to >= s.from) to = i;
    });
    if (to !== s.to) {
      s.to = to;
      const shift = s.rows[s.from].h + s.gap;
      s.rows.forEach((r, i) => {
        if (i === s.from) return;
        const by = i > s.from && i <= to ? -shift : i < s.from && i >= to ? shift : 0;
        r.el.style.transform = by ? `translateY(${by}px)` : '';
      });
    }
  };

  const autoScroll = () => {
    const s = live.current;
    if (!s) return;
    if (s.scroller) {
      const box = s.scroller.getBoundingClientRect();
      const edge = 70;
      let v = 0;
      if (s.pointerY < box.top + edge) v = -(box.top + edge - s.pointerY) / 6;
      if (s.pointerY > box.bottom - edge) v = (s.pointerY - box.bottom + edge) / 6;
      if (v) {
        s.scroller.scrollTop += Math.max(-14, Math.min(14, v));
        layout();
      }
    }
    s.raf = requestAnimationFrame(autoScroll);
  };

  const clear = (s) => {
    cancelAnimationFrame(s.raf);
    s.rows.forEach((r) => {
      for (const p of ['transform', 'transition', 'zIndex', 'position', 'boxShadow', 'opacity']) r.el.style[p] = '';
    });
  };
  useEffect(
    () => () => {
      if (live.current) clear(live.current);
      live.current = null;
    },
    []
  );

  const finish = (commit) => {
    const s = live.current;
    if (!s || s.ending) return;
    s.ending = true;
    cancelAnimationFrame(s.raf);
    const to = commit ? s.to : s.from;
    if (!commit) s.rows.forEach((r, i) => i !== s.from && (r.el.style.transform = ''));
    // Settle into the gap, then hand the new order over.
    const a = s.rows[s.from];
    const b = s.rows[to];
    const slot = to > s.from ? b.top + b.h - a.h - a.top : b.top - a.top;
    a.el.style.transition = calm() ? 'none' : `transform 200ms ${EASE}, box-shadow 200ms`;
    a.el.style.transform = `translateY(${slot}px)`;
    a.el.style.boxShadow = '';
    setTimeout(
      () => {
        live.current = null;
        const next = s.ids.slice();
        next.splice(to, 0, next.splice(s.from, 1)[0]);
        s.rows.forEach((r) => (r.el.style.transition = 'none'));
        if (to !== s.from) flushSync(() => latest.current.onDrop(next, s.ids[s.from]));
        s.rows.forEach((r) => (r.el.style.transform = ''));
        requestAnimationFrame(() => !live.current && clear(s));
      },
      calm() ? 0 : 200
    );
  };

  return (id) => ({
    onPointerDown: (e) => {
      if (live.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const order = latest.current.ids;
      const from = order.indexOf(id);
      const els = order.map((x) => latest.current.elementFor(x));
      if (from < 0 || els.some((el) => !el)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const rows = els.map((el) => ({ el, top: el.offsetTop, h: el.offsetHeight }));
      const scroller = els[from].closest('[data-scroller]');
      const gap = rows.length > 1 ? rows[1].top - rows[0].top - rows[0].h : 0;
      live.current = { ids: order, rows, from, to: from, gap, scroller, startY: e.clientY, pointerY: e.clientY, startScroll: scroller?.scrollTop || 0 };
      rows.forEach((r, i) => {
        r.el.style.transition = i === from || calm() ? 'box-shadow 200ms' : `transform 260ms ${EASE}`;
      });
      const el = rows[from].el;
      el.style.position = 'relative';
      el.style.zIndex = 5;
      el.style.opacity = 1;
      el.style.boxShadow = '0 18px 36px -8px rgba(0,0,0,0.35)';
      layout();
      live.current.raf = requestAnimationFrame(autoScroll);
    },
    onPointerMove: (e) => {
      if (!live.current || live.current.ending) return;
      live.current.pointerY = e.clientY;
      layout();
    },
    onPointerUp: () => finish(true),
    onPointerCancel: () => finish(false),
    onKeyDown: (e) => {
      const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      if (!by) return;
      e.preventDefault();
      const next = latest.current.ids.slice();
      const from = next.indexOf(id);
      if (from + by < 0 || from + by >= next.length) return;
      next.splice(from + by, 0, next.splice(from, 1)[0]);
      latest.current.onDrop(next, id);
    },
  });
}
