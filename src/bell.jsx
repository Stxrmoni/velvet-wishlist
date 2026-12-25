// The bell in the top bar. When something new arrives it swings, its badge pops, the count
// rolls, and a short note slides in underneath. Opening it clears the badge.
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import { calm, RollingNumber } from './motion.jsx';

const NOTE_MS = 4200;
const SETTLE_MS = 600;

const loadRead = (key) => {
  try {
    return new Set(JSON.parse(localStorage.getItem(key) || '[]'));
  } catch {
    return new Set();
  }
};

// rows: [{ text, marks: [id], quiet }]. Each mark counts as one until it has been read;
// a quiet row (caused by something you did yourself) is counted without a note.
export function BellButton({ rows, ready, storeKey, open, onToggle }) {
  const [count, setCount] = useState(0);
  const [note, setNote] = useState(null);
  const [round, setRound] = useState(0); // a new badge starts at its number instead of rolling to it
  const bellRef = useRef(null);
  const ringRef = useRef(null);
  const badgeRef = useRef(null);
  const known = useRef({ key: '', marks: new Set() });
  const read = useRef({ key: '', marks: new Set() });
  const prevCount = useRef(0);
  const lastShown = useRef(1);
  if (count > 0) lastShown.current = count;

  const signature = rows.flatMap((r) => r.marks).join('|');
  useEffect(() => {
    if (!ready) {
      setCount(0);
      setNote(null);
      return undefined;
    }
    if (read.current.key !== storeKey) read.current = { key: storeKey, marks: loadRead(storeKey) };
    const marks = rows.flatMap((r) => r.marks);
    if (open) {
      read.current.marks = new Set(marks);
      known.current = { key: storeKey, marks: new Set(marks) };
      try {
        localStorage.setItem(storeKey, JSON.stringify(marks));
      } catch {
        // storage full: the badge comes back next time
      }
      setCount(0);
      setNote(null);
      return undefined;
    }
    // Wait a moment, so several changes ring once and your own new gift never rings.
    const t = setTimeout(() => {
      const first = known.current.key !== storeKey;
      const before = known.current.marks;
      const isNew = (m) => !read.current.marks.has(m) && (first || !before.has(m));
      const arrived = rows.filter((r) => r.marks.some(isNew));
      known.current = { key: storeKey, marks: new Set(marks) };
      const next = marks.filter((m) => !read.current.marks.has(m)).length;
      if (next > 0 && prevCount.current === 0) setRound((n) => n + 1);
      setCount(next);
      if (next === 0) setNote(null);
      if (arrived.length === 0) return;
      if (!calm()) {
        bellRef.current?.animate(
          [0, 24, -18, 12, -7, 3, 0].map((d) => ({ transform: `rotate(${d}deg)`, easing: 'ease-in-out' })),
          { duration: 950 }
        );
        ringRef.current?.animate(
          [{ opacity: 0.7, transform: 'scale(0.5)' }, { opacity: 0, transform: 'scale(1.15)' }],
          { duration: 700, easing: 'ease-out' }
        );
      }
      const loud = arrived.filter((r) => !r.quiet);
      // What was already waiting when you opened the app only rings; the note is for live news.
      if (!first && loud.length) setNote({ id: Date.now(), text: loud.length === 1 ? loud[0].text : `${loud.length} new updates` });
    }, SETTLE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, ready, storeKey, open]);

  useLayoutEffect(() => {
    const was = prevCount.current;
    prevCount.current = count;
    if (count <= was || calm()) return;
    badgeRef.current?.animate(
      [{ transform: `scale(${was === 0 ? 0 : 1})` }, { transform: 'scale(1.2)', offset: 0.55 }, { transform: 'scale(1)' }],
      { duration: 420, easing: 'ease-out' }
    );
  }, [count]);

  useEffect(() => {
    if (!note) return undefined;
    const t = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(t);
  }, [note]);

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={count ? `Activity, ${count} new` : 'Activity'}
        data-tour="bell"
        className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer relative"
      >
        <span ref={ringRef} aria-hidden="true" className="absolute inset-0 rounded-full border-2 border-rose-400 opacity-0 pointer-events-none" />
        <span ref={bellRef} className="block" style={{ transformOrigin: '50% 8%' }}>
          <Bell className="w-5 h-5" />
        </span>
        <span
          ref={badgeRef}
          aria-hidden="true"
          style={{ transform: `scale(${count ? 1 : 0})` }}
          className="vw-badge absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center"
        >
          <RollingNumber key={round} value={lastShown.current} />
        </span>
      </button>
      <div role="status" className="absolute top-full left-1/2 -translate-x-1/2 mt-1 z-40 w-max max-w-[280px] pointer-events-none">
        {note && (
          <button
            key={note.id}
            type="button"
            onClick={onToggle}
            style={{
              backgroundColor: 'var(--vw-card)',
              color: 'var(--vw-text)',
              borderColor: 'var(--vw-border)',
              borderRadius: 'var(--vw-r-inner)',
              animationDuration: `${NOTE_MS}ms`,
            }}
            className="vw-note max-w-full min-h-11 px-3.5 border shadow-lg flex items-center gap-2.5 text-sm font-medium text-left pointer-events-auto cursor-pointer"
          >
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span className="truncate">{note.text}</span>
          </button>
        )}
      </div>
    </>
  );
}
