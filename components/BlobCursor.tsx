'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { hasFinePointer, prefersReducedMotion } from '@/lib/site';

// Site cursor: a small white dot that glides after the mouse. Over text it
// swells into a circle, over links and buttons a little less. It blends with
// "difference", so whatever it covers is inverted: white text turns black
// inside it, the dark background turns white. Mouse/trackpad only; the About
// section keeps its own target cursor, so the dot steps aside there.

const DOT = 12;        // px, roaming
const LINK = 52;       // px, over links / buttons
const TEXT = 84;       // px, over text
const BASE = 100;      // drawn size; scaled with a transform (GPU, no relayout)

const LINK_SEL = 'a, button, [role="button"], summary, label[for]';

export default function BlobCursor() {
    const [on, setOn] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => { setOn(hasFinePointer()); }, []);

    useEffect(() => {
        if (!on) return;
        const el = ref.current!;
        const root = document.documentElement;
        const calm = prefersReducedMotion();
        root.classList.add('bc-on');

        let mx = -200, my = -200, x = -200, y = -200, size = DOT;
        let seen = false, inside = true, hidden = true, dirty = false, pressed = false;
        let goal = DOT;

        // is the point on actual letters? (an element's box can be much wider
        // than its text, e.g. a centred heading, so check the text's own lines)
        const range = document.createRange();
        const overText = (px: number, py: number) => {
            type CaretDoc = Document & {
                caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null;
                caretRangeFromPoint?: (x: number, y: number) => Range | null;
            };
            const d = document as CaretDoc;
            const node = d.caretPositionFromPoint
                ? d.caretPositionFromPoint(px, py)?.offsetNode
                : d.caretRangeFromPoint?.(px, py)?.startContainer;
            if (!node || node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) return false;
            range.selectNodeContents(node);
            for (const r of range.getClientRects()) {
                if (px >= r.left - 4 && px <= r.right + 4 && py >= r.top - 2 && py <= r.bottom + 2) return true;
            }
            return false;
        };

        // what's under the pointer decides the size (and whether to hide)
        const look = () => {
            dirty = false;
            const t = document.elementFromPoint(mx, my) as Element | null;
            const inAbout = !!t?.closest('.tc-zone');
            const hide = !seen || !inside || inAbout || !t;
            if (hide !== hidden) { hidden = hide; el.classList.toggle('bc-show', !hide); }
            if (!t || hide) return;
            if (t.closest('input, textarea, select, [contenteditable="true"]')) { goal = 0; return; }
            goal = t.closest(LINK_SEL) ? LINK : overText(mx, my) ? TEXT : DOT;
        };

        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            mx = e.clientX; my = e.clientY; inside = true;
            if (!seen) { seen = true; x = mx; y = my; }
            dirty = true;
        };
        // the page can move under a still mouse (scrolling, smooth scroll)
        const onScroll = () => { dirty = true; };
        const onLeave = () => { inside = false; dirty = true; };
        const onDown = () => { pressed = true; };
        const onUp = () => { pressed = false; };

        let raf = 0, last = performance.now();
        const step = (now: number) => {
            const dt = Math.min((now - last) / 1000, 0.05);
            last = now;
            if (dirty) look();
            if (calm) { x = mx; y = my; size = goal; }
            else {
                x += (mx - x) * (1 - Math.exp(-dt * 20));
                y += (my - y) * (1 - Math.exp(-dt * 20));
                size += ((pressed ? goal * 0.8 : goal) - size) * (1 - Math.exp(-dt * 12));
            }
            const s = Math.max(size, 0) / BASE;
            el.style.transform = `translate3d(${(x - BASE / 2).toFixed(1)}px, ${(y - BASE / 2).toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
            raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);

        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('pointerdown', onDown);
        window.addEventListener('pointerup', onUp);
        root.addEventListener('mouseleave', onLeave);
        return () => {
            cancelAnimationFrame(raf);
            root.classList.remove('bc-on');
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointerup', onUp);
            root.removeEventListener('mouseleave', onLeave);
        };
    }, [on]);

    if (!on) return null;
    return createPortal(<div className="bcursor" ref={ref} aria-hidden="true" />, document.body);
}
