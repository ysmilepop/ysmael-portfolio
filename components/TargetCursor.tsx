'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { hasFinePointer, prefersReducedMotion } from '@/lib/site';

// Target cursor: a spinning reticle (four corner brackets and a dot) that
// replaces the mouse pointer inside one area. Over a `.cursor-target` the
// brackets stop spinning and snap around it, matching its corner radius and
// showing its data-cursor-label; they lean a little toward the pointer and
// squeeze while the button is held. Mouse/trackpad only.

const SIZE = 36;       // reticle size while roaming
const PAD = 6;         // gap between a target and the brackets
const SPIN = 2;        // seconds per turn while roaming

type Rect = { l: number; t: number; r: number; b: number; rad: number };

// visible box of a target; for a clip-path inset mask, the part that shows
function targetRect(el: HTMLElement): Rect {
    const r = el.getBoundingClientRect();
    const box: Rect = { l: r.left, t: r.top, r: r.right, b: r.bottom, rad: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 };
    const m = el.style.clipPath.match(/inset\(([\d.]+)%\s+([\d.]+)%(?:\s+[\d.]+%\s+[\d.]+%)?\s+round\s+([\d.]+)px\)/);
    if (m) {
        const ty = (parseFloat(m[1]) / 100) * r.height, tx = (parseFloat(m[2]) / 100) * r.width;
        box.l += tx; box.r -= tx; box.t += ty; box.b -= ty;
        box.rad = Math.min(parseFloat(m[3]), (box.r - box.l) / 2, (box.b - box.t) / 2);
    }
    return box;
}

export default function TargetCursor({ area }: { area: RefObject<HTMLElement | null> }) {
    const [on, setOn] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const spinRef = useRef<HTMLDivElement>(null);
    const dotRef = useRef<HTMLSpanElement>(null);
    const tagRef = useRef<HTMLDivElement>(null);
    const labelRef = useRef<HTMLSpanElement>(null);
    const cornerRefs = useRef<(HTMLSpanElement | null)[]>([]);

    useEffect(() => { setOn(hasFinePointer() && !prefersReducedMotion()); }, []);

    useEffect(() => {
        if (!on) return;
        const zone = area.current!;
        const root = rootRef.current!;
        const spin = spinRef.current!;
        const dot = dotRef.current!;
        const label = labelRef.current!;
        const tag = tagRef.current!;
        const corners = cornerRefs.current as HTMLSpanElement[];
        zone.classList.add('tc-zone');

        let mx = -100, my = -100;      // pointer
        let cx = -100, cy = -100;      // drawn reticle centre
        let inside = false, pressed = false, seen = false;
        let angle = 0, press = 1;
        // corner offsets from the centre (tl, tr, br, bl), currently drawn
        const cur = [[-SIZE / 2, -SIZE / 2], [SIZE / 2, -SIZE / 2], [SIZE / 2, SIZE / 2], [-SIZE / 2, SIZE / 2]];
        let radCur = 0;
        let lastLabel = '';

        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            mx = e.clientX; my = e.clientY;
            if (!seen) { cx = mx; cy = my; seen = true; }
        };
        const onDown = (e: PointerEvent) => { if (e.pointerType === 'mouse') pressed = true; };
        const onUp = () => { pressed = false; };

        let raf = 0, last = performance.now();
        const step = (now: number) => {
            const dt = Math.min((now - last) / 1000, 0.05);
            last = now;

            // is the pointer over the About area (and not the header/dock on top)?
            const hit = seen ? document.elementFromPoint(mx, my) as HTMLElement | null : null;
            const nowInside = !!hit && zone.contains(hit);
            if (nowInside !== inside) {
                inside = nowInside;
                root.classList.toggle('tc-show', inside);
                tag.classList.toggle('tc-show', inside);
            }
            const target = inside ? hit!.closest<HTMLElement>('.cursor-target') : null;

            // follow the pointer
            const f = 1 - Math.exp(-dt * 30);
            cx += (mx - cx) * f; cy += (my - cy) * f;
            press += ((pressed ? 0.82 : 1) - press) * (1 - Math.exp(-dt * 25));

            // corner goals: around the target, or the small roaming reticle
            let goal: number[][], radGoal = 0;
            const snap = 1 - Math.exp(-dt / 0.2 * 4);
            if (target) {
                const b = targetRect(target);
                // lean slightly toward the pointer
                const lx = (mx - (b.l + b.r) / 2) * 0.04, ly = (my - (b.t + b.b) / 2) * 0.04;
                const l = b.l - PAD + lx - cx, t = b.t - PAD + ly - cy, r = b.r + PAD + lx - cx, bt = b.b + PAD + ly - cy;
                radGoal = b.rad ? b.rad + PAD : 0;
                // unwind the spin to upright by the shortest way
                if (angle > 180) angle -= 360;
                angle += (0 - angle) * snap;
                if (Math.abs(angle) < 0.05) angle = 0;
                // corners are drawn inside the rotating layer: counter-rotate
                // the screen points so they land on the target at any angle
                const a = (-angle * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a);
                goal = [[l, t], [r, t], [r, bt], [l, bt]].map(([x, y]) => [x * cs - y * sn, x * sn + y * cs]);
            } else {
                const h = (SIZE / 2) * press;
                goal = [[-h, -h], [h, -h], [h, h], [-h, h]];
                angle = ((angle + (360 / SPIN) * dt) % 360 + 360) % 360;
            }
            cur.forEach((c, i) => {
                c[0] += (goal[i][0] - c[0]) * snap;
                c[1] += (goal[i][1] - c[1]) * snap;
            });
            radCur += (radGoal - radCur) * snap;

            root.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
            spin.style.transform = `rotate(${angle.toFixed(2)}deg)`;
            dot.style.transform = `translate(-50%, -50%) scale(${press.toFixed(3)})`;
            const rad = Math.max(0, radCur - 2).toFixed(1) + 'px';
            corners.forEach((el, i) => {
                const sx = i === 1 || i === 2 ? -1 : 0, sy = i >= 2 ? -1 : 0;
                // place each L so its outer corner sits on the goal point
                el.style.transform = `translate(${(cur[i][0] + sx * el.offsetWidth).toFixed(1)}px, ${(cur[i][1] + sy * el.offsetHeight).toFixed(1)}px)`;
                el.style.borderRadius = '';
                if (i === 0) el.style.borderTopLeftRadius = rad;
                if (i === 1) el.style.borderTopRightRadius = rad;
                if (i === 2) el.style.borderBottomRightRadius = rad;
                if (i === 3) el.style.borderBottomLeftRadius = rad;
            });

            const text = target?.dataset.cursorLabel ?? '';
            if (text !== lastLabel) { lastLabel = text; if (text) label.textContent = text; }
            root.classList.toggle('tc-locked', !!target);
            tag.classList.toggle('tc-locked', !!target);
            // label sits above the top-left bracket (outside the spinning layer)
            const a0 = (angle * Math.PI) / 180;
            const lx0 = cur[0][0] * Math.cos(a0) - cur[0][1] * Math.sin(a0);
            const ly0 = cur[0][0] * Math.sin(a0) + cur[0][1] * Math.cos(a0);
            // keep the tag on screen, below the header, when the target runs off the top
            const tx = Math.min(Math.max(cx + lx0, 10), window.innerWidth - tag.offsetWidth - 10);
            const ty = Math.max(cy + ly0 - 34, 76);
            tag.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;

            raf = requestAnimationFrame(step);
        };

        // only run while the About area is on screen
        let running = false;
        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(step); }
            else if (!e.isIntersecting && running) {
                running = false; cancelAnimationFrame(raf);
                inside = false; root.classList.remove('tc-show'); tag.classList.remove('tc-show');
            }
        });
        io.observe(zone);

        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onDown);
        window.addEventListener('pointerup', onUp);
        const onLeave = () => { seen = false; inside = false; root.classList.remove('tc-show'); tag.classList.remove('tc-show'); };
        document.documentElement.addEventListener('mouseleave', onLeave);

        return () => {
            cancelAnimationFrame(raf);
            io.disconnect();
            zone.classList.remove('tc-zone');
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointerup', onUp);
            document.documentElement.removeEventListener('mouseleave', onLeave);
        };
    }, [on, area]);

    if (!on) return null;
    return createPortal(<>
        <div className="tcursor" ref={rootRef} aria-hidden="true">
            <div className="tc-spin" ref={spinRef}>
                {[0, 1, 2, 3].map(i => (
                    <span key={i} className={`tc-c tc-c${i}`} ref={el => { cornerRefs.current[i] = el; }}></span>
                ))}
            </div>
            <span className="tc-dot" ref={dotRef}></span>
        </div>
        <div className="tc-tag" ref={tagRef} aria-hidden="true">
            <div className="tc-tag-in">
                <i className="tc-tag-dot"></i>
                <span className="tc-label" ref={labelRef}></span>
            </div>
        </div>
        </>,
        document.body,
    );
}
