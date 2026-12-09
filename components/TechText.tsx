'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/site';

// Tech text: a wordmark whose letters turn into dashed vector outlines.
// - the letter under the pointer swaps its fill for a dashed outline, framed
//   by a selection box (with a size label) that glides from letter to letter,
//   with tiny specks blinking around it
// - with no pointer nearby, the selection sweeps across the word on its own
// - click a letter to kick it up (a ripple runs through its neighbours);
//   with a mouse, drag a letter off the baseline and it springs back home.
//   A moving letter leaves its outline behind at its home position.

const SPECKS = 12;
const STIFF = 170;
const BOUNCE = 0.4;
const DAMP = 2 * Math.sqrt(STIFF) * (1 - 0.8 * BOUNCE);

type Box = { x: number; y: number; w: number; h: number };
type L = {
    ch: string; el: HTMLSpanElement; fill: HTMLSpanElement; out: SVGSVGElement; text: SVGTextElement;
    box: Box; k: number; x: number; y: number; vx: number; vy: number;
};

// small seeded random so each letter gets the same speck pattern every time
const rng = (seed: number) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
};

export default function TechText({ text }: { text: string }) {
    const rootRef = useRef<HTMLSpanElement>(null);
    const frameRef = useRef<HTMLSpanElement>(null);
    const labelRef = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const root = rootRef.current!;
        const frame = frameRef.current!;
        const label = labelRef.current!;
        if (prefersReducedMotion()) { frame.style.display = 'none'; return; }

        const letters: L[] = [...root.querySelectorAll<HTMLSpanElement>('.tt-l')].map(el => ({
            ch: el.dataset.ch!, el,
            fill: el.querySelector<HTMLSpanElement>('.tt-fill')!,
            out: el.querySelector<SVGSVGElement>('.tt-out')!,
            text: el.querySelector<SVGTextElement>('text')!,
            box: { x: 0, y: 0, w: 0, h: 0 }, k: 0, x: 0, y: 0, vx: 0, vy: 0,
        }));
        const specks = [...frame.querySelectorAll<HTMLElement>('.tt-speck')];
        const n = letters.length;
        if (!n) return;
        const ctx = document.createElement('canvas').getContext('2d')!;
        let fs = 100;

        // where each glyph really sits: baseline from a zero-size marker,
        // ink box from canvas text metrics in the same font
        const measure = () => {
            const cs = getComputedStyle(root);
            fs = parseFloat(cs.fontSize) || 100;
            ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            letters.forEach(l => {
                const base = (l.el.querySelector('.tt-base') as HTMLElement).offsetTop;
                l.text.setAttribute('y', String(base));
                const m = ctx.measureText(l.ch);
                const left = l.el.offsetLeft - m.actualBoundingBoxLeft;
                l.box = {
                    x: left, y: l.el.offsetTop + base - m.actualBoundingBoxAscent,
                    w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
                    h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
                };
            });
        };

        // --- which letter is selected ---
        let active = 0;
        let shown = -1;
        let px = -1e4, py = -1e4, lastPointer = -1e4;
        let sweep = 0, sweepPause = 0;

        const nearest = (x: number) => {
            let best = 0, bd = Infinity;
            letters.forEach((l, i) => {
                const d = Math.abs(l.box.x + l.box.w / 2 - x);
                if (d < bd) { bd = d; best = i; }
            });
            return best;
        };
        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            px = e.clientX; py = e.clientY;
        };

        // --- springs: click kick and drag ---
        let drag: { i: number; sx: number; sy: number; moved: boolean; id: number } | null = null;
        const kick = (i: number, power: number) => {
            const l = letters[i];
            if (l) l.vy -= power * 10 * fs;
        };
        const timers: number[] = [];
        const ripple = (i: number) => {
            kick(i, 1);
            for (let d = 1; d < n; d++) {
                const p = Math.pow(0.55, d);
                if (p < 0.04) break;
                [i - d, i + d].forEach(j => {
                    if (j >= 0 && j < n) timers.push(window.setTimeout(() => kick(j, p), d * 55));
                });
            }
        };
        const onDown = (e: PointerEvent) => {
            const el = (e.target as Element).closest<HTMLSpanElement>('.tt-l');
            if (!el || e.button !== 0) return;
            const i = letters.findIndex(l => l.el === el);
            drag = { i, sx: e.clientX, sy: e.clientY, moved: false, id: e.pointerId };
            active = i;
            lastPointer = performance.now();
        };
        const onDragMove = (e: PointerEvent) => {
            if (!drag || e.pointerId !== drag.id) return;
            const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
            if (!drag.moved && Math.hypot(dx, dy) > 5 && e.pointerType === 'mouse') {
                drag.moved = true;
                root.classList.add('tt-dragging');
            }
            if (drag.moved) {
                const l = letters[drag.i];
                l.x = dx; l.y = dy; l.vx = 0; l.vy = 0;
            }
        };
        const onUp = (e: PointerEvent) => {
            if (!drag || e.pointerId !== drag.id) return;
            if (!drag.moved) ripple(drag.i);
            root.classList.remove('tt-dragging');
            drag = null;
        };

        // --- frame placement (glides toward the active letter) ---
        const cur: Box = { x: 0, y: 0, w: 0, h: 0 };
        let placed = false;
        const placeSpecks = (i: number) => {
            const r = rng(i * 7919 + 13);
            specks.forEach(s => {
                const side = r();
                // scatter just outside the frame, never on the glyph itself
                const x = side < 0.5 ? (r() < 0.5 ? -0.32 - r() * 0.3 : 1.12 + r() * 0.3) : -0.25 + r() * 1.5;
                const y = side < 0.5 ? r() * 1.1 - 0.05 : (r() < 0.5 ? -0.2 - r() * 0.2 : 1.08 + r() * 0.2);
                s.style.left = (x * 100).toFixed(1) + '%';
                s.style.top = (y * 100).toFixed(1) + '%';
                s.style.animationDelay = (-r() * 1.6).toFixed(2) + 's';
                s.style.animationDuration = (0.9 + r() * 1.2).toFixed(2) + 's';
            });
        };

        let raf = 0, last = performance.now(), running = false;
        const frameStep = (now: number) => {
            const dt = Math.min((now - last) / 1000, 0.05);
            last = now;

            // pointer near the word wins; otherwise the idle sweep drives it
            const r = root.getBoundingClientRect();
            const near = px >= r.left - 20 && px <= r.right + 20 && py >= r.top - 40 && py <= r.bottom + 40;
            if (near) {
                lastPointer = now;
                if (!drag) active = nearest(px - r.left);
            } else if (!drag && now - lastPointer > 1400) {
                if (sweepPause > 0) sweepPause -= dt;
                else {
                    sweep += dt * 2.4;
                    if (sweep >= n) { sweep = 0; sweepPause = 1.2; }
                    active = Math.min(n - 1, Math.floor(sweep));
                }
            } else if (now - lastPointer <= 1400) {
                sweep = active;
            }

            letters.forEach((l, i) => {
                // fill ⇄ outline
                const target = i === active ? 1 : 0;
                l.k += (target - l.k) * Math.min(1, dt * 14);
                // spring home
                if (!(drag && drag.moved && drag.i === i)) {
                    l.vx += (-STIFF * l.x - DAMP * l.vx) * dt;
                    l.vy += (-STIFF * l.y - DAMP * l.vy) * dt;
                    l.x += l.vx * dt;
                    l.y += l.vy * dt;
                    if (Math.abs(l.x) + Math.abs(l.y) < 0.05 && Math.abs(l.vx) + Math.abs(l.vy) < 0.5) {
                        l.x = l.y = l.vx = l.vy = 0;
                    }
                }
                const away = Math.min(1, Math.hypot(l.x, l.y) / (fs * 0.08));
                const outline = Math.max(l.k, away);
                l.fill.style.opacity = (1 - 0.9 * l.k).toFixed(3);
                l.fill.style.transform = l.x || l.y ? `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px)` : '';
                l.out.style.opacity = outline.toFixed(3);
            });

            // frame follows the active letter (and the letter itself while it moves)
            const a = letters[active];
            const t: Box = { x: a.box.x + a.x, y: a.box.y + a.y, w: a.box.w, h: a.box.h };
            if (!placed) { Object.assign(cur, t); placed = true; }
            const e = Math.min(1, dt * 12);
            cur.x += (t.x - cur.x) * e; cur.y += (t.y - cur.y) * e;
            cur.w += (t.w - cur.w) * e; cur.h += (t.h - cur.h) * e;
            const pad = Math.max(3, fs * 0.025);
            frame.style.transform = `translate(${(cur.x - pad).toFixed(1)}px, ${(cur.y - pad).toFixed(1)}px)`;
            frame.style.width = (cur.w + pad * 2).toFixed(1) + 'px';
            frame.style.height = (cur.h + pad * 2).toFixed(1) + 'px';

            if (active !== shown) { shown = active; placeSpecks(active); }
            label.textContent = drag && drag.moved
                ? `${a.x >= 0 ? '+' : ''}${Math.round(a.x)}, ${a.y >= 0 ? '+' : ''}${Math.round(a.y)}`
                : `${a.ch.toUpperCase()}  ${Math.round(a.box.w)} × ${Math.round(a.box.h)}`;

            if (running) raf = requestAnimationFrame(frameStep);
        };

        // only animate while the hero is on screen
        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !running) {
                running = true;
                last = performance.now();
                raf = requestAnimationFrame(frameStep);
            } else if (!entry.isIntersecting) {
                running = false;
                cancelAnimationFrame(raf);
            }
        });
        io.observe(root);

        // the hero refits the name's font size on resize; re-measure after it
        const ro = new ResizeObserver(() => { measure(); placed = false; });
        ro.observe(root);
        let alive = true;
        document.fonts.ready.then(() => { if (alive) { measure(); placed = false; } });
        measure();

        root.addEventListener('pointerdown', onDown);
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointermove', onDragMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        root.classList.add('tt-on');

        return () => {
            alive = false;
            running = false;
            cancelAnimationFrame(raf);
            timers.forEach(clearTimeout);
            io.disconnect();
            ro.disconnect();
            root.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointermove', onDragMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
            root.classList.remove('tt-on', 'tt-dragging');
        };
    }, []);

    return (
        <span className="hn-line tt" aria-hidden="true" ref={rootRef}>
            {[...text].map((ch, i) =>
                ch === ' ' ? ' ' : (
                    <span key={i} className="tt-l" data-ch={ch}>
                        <i className="tt-base"></i>
                        <span className="tt-fill">{ch}</span>
                        <svg className="tt-out"><text x="0" y="0">{ch}</text></svg>
                    </span>
                ),
            )}
            <span className="tt-frame" ref={frameRef}>
                <i className="tt-h tt-h1"></i><i className="tt-h tt-h2"></i>
                <i className="tt-h tt-h3"></i><i className="tt-h tt-h4"></i>
                <span className="tt-label" ref={labelRef}></span>
                {Array.from({ length: SPECKS }, (_, i) => <i key={i} className="tt-speck"></i>)}
            </span>
        </span>
    );
}
