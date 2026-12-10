'use client';

import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/site';

// Flowing background paths: two mirrored fans of thin curves sweep across the
// area, a bright dash gliding along each one at its own pace.
// - desktop: drawn on one <canvas>, and only while the page is NOT scrolling.
//   Redrawing a full-screen layer every frame while the pinned Projects scene
//   scrolls stalled entering and leaving it, so the lines freeze mid-flow during
//   a scroll and carry on from the same spot once it stops.
// - phones: a third of the lines as still SVG, the layer drifting on a GPU
//   transform (no per-frame drawing at all).
// Animation only runs while the area is on screen.

const COUNT = 36;
const VW = 696, VH = 316;          // the curves' design space
const DASH = 0.45;                 // visible part of each line (fraction of its length)
const COLOR = '196, 181, 253';     // #c4b5fd

// the two cubic segments of curve i, in design space
const bez = (i: number, side: number) => {
    const s = i * 5 * side;
    return [
        [-(380 - s), -(189 + i * 6)], [-(380 - s), -(189 + i * 6)], [-(312 - s), 216 - i * 6], [152 - s, 343 - i * 6],
        [616 - s, 470 - i * 6], [684 - s, 875 - i * 6], [684 - s, 875 - i * 6],
    ];
};
const curve = (i: number, side: number) => {
    const p = bez(i, side).map(([x, y]) => `${x} ${y}`);
    return `M${p[0]}C${p[1]} ${p[2]} ${p[3]}C${p[4]} ${p[5]} ${p[6]}`;
};
// per-line look and pace (fixed pseudo-random, same on server and client)
const lineStyle = (i: number, side: number) => ({
    width: 0.5 + i * 0.03,
    alpha: (0.1 + i * 0.03) * 0.55 * 0.8,
    dur: 20 + ((i * 37 + (side > 0 ? 0 : 11)) % 10),
    delay: (i * 53 + (side > 0 ? 7 : 0)) % 20,
});

function Fan({ side, step }: { side: 1 | -1; step: number }) {
    return (
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" fill="none" aria-hidden="true">
            {Array.from({ length: COUNT }, (_, i) => i).filter(i => i % step === 0).map(i => (
                <path key={i} d={curve(i, side)} vectorEffect="non-scaling-stroke" strokeWidth={0.5 + i * 0.03}
                    style={{ '--o': (0.1 + i * 0.03).toFixed(2) } as React.CSSProperties} />
            ))}
        </svg>
    );
}

type Line = { xs: Float32Array; ys: Float32Array; cum: Float32Array; len: number; width: number; alpha: number; dur: number; delay: number };

function CanvasPaths({ host }: { host: React.RefObject<HTMLDivElement | null> }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current!;
        const box = host.current!;
        const ctx = canvas.getContext('2d')!;
        const still = prefersReducedMotion();
        const SAMPLES = 90;
        let lines: Line[] = [];
        let w = 0, h = 0, dpr = 1;

        // sample every curve into screen-space points with running lengths,
        // so the dash can be cut out by distance along the line
        const build = () => {
            w = box.clientWidth; h = box.clientHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
            const sx = w / VW, sy = h / VH;
            lines = [];
            for (const side of [1, -1]) {
                for (let i = 0; i < COUNT; i++) {
                    const p = bez(i, side);
                    const n = SAMPLES * 2 + 1;
                    const xs = new Float32Array(n), ys = new Float32Array(n), cum = new Float32Array(n);
                    let k = 0, len = 0;
                    for (let seg = 0; seg < 2; seg++) {
                        const a = p[seg * 3], b = p[seg * 3 + 1], c = p[seg * 3 + 2], d = p[seg * 3 + 3];
                        for (let j = seg ? 1 : 0; j <= SAMPLES; j++) {
                            const t = j / SAMPLES, u = 1 - t;
                            const x = (u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0]) * sx;
                            const y = (u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]) * sy;
                            if (k) len += Math.hypot(x - xs[k - 1], y - ys[k - 1]);
                            xs[k] = x; ys[k] = y; cum[k] = len; k++;
                        }
                    }
                    lines.push({ xs, ys, cum, len, ...lineStyle(i, side) });
                }
            }
        };

        const draw = (now: number) => {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            const time = now;
            for (const l of lines) {
                // dash glides from just before the start to just past the end
                let a = 0, b = 1;
                if (!still) {
                    const t = (((time + l.delay) / l.dur) % 1 + 1) % 1;
                    a = -DASH + (1 + DASH) * t;
                    b = a + DASH;
                    if (b <= 0 || a >= 1) continue;
                }
                const d0 = Math.max(0, a) * l.len, d1 = Math.min(1, b) * l.len;
                ctx.strokeStyle = `rgba(${COLOR}, ${still ? l.alpha * 0.6 : l.alpha})`;
                ctx.lineWidth = l.width;
                ctx.beginPath();
                let started = false;
                for (let k = 0; k < l.cum.length; k++) {
                    const c = l.cum[k];
                    if (c < d0) continue;
                    if (!started) {
                        // start exactly at d0, on the segment before this point
                        const kp = Math.max(0, k - 1), span = c - l.cum[kp] || 1, f = (d0 - l.cum[kp]) / span;
                        ctx.moveTo(l.xs[kp] + (l.xs[k] - l.xs[kp]) * f, l.ys[kp] + (l.ys[k] - l.ys[kp]) * f);
                        started = true;
                    }
                    if (c > d1) {
                        const kp = k - 1, span = c - l.cum[kp] || 1, f = (d1 - l.cum[kp]) / span;
                        ctx.lineTo(l.xs[kp] + (l.xs[k] - l.xs[kp]) * f, l.ys[kp] + (l.ys[k] - l.ys[kp]) * f);
                        break;
                    }
                    ctx.lineTo(l.xs[k], l.ys[k]);
                }
                ctx.stroke();
            }
            // soft fade at the top and bottom edges
            ctx.globalCompositeOperation = 'destination-in';
            const g = ctx.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.18, '#000');
            g.addColorStop(0.82, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
        };

        // animation clock that only advances while the page is still
        let raf = 0, running = false, clock = 7, last = performance.now(), lastScroll = -1e9;
        const onScroll = () => { lastScroll = performance.now(); };
        window.addEventListener("scroll", onScroll, { passive: true });
        const loop = (now: number) => {
            const dt = Math.min((now - last) / 1000, 0.05);
            last = now;
            if (now - lastScroll > 180) { clock += dt; draw(clock); }
            if (running) raf = requestAnimationFrame(loop);
        };
        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting && !running) {
                running = !still;
                last = performance.now();
                if (running) raf = requestAnimationFrame(loop); else draw(clock);
            } else if (!e.isIntersecting && running) {
                running = false;
                cancelAnimationFrame(raf);
            }
        });
        const ro = new ResizeObserver(() => { build(); draw(clock); });
        build();
        io.observe(box);
        ro.observe(box);
        return () => { running = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); window.removeEventListener("scroll", onScroll); };
    }, [host]);

    return <canvas ref={ref} className="bgp-canvas" aria-hidden="true" />;
}

export default function BackgroundPaths() {
    const ref = useRef<HTMLDivElement>(null);
    const [lite, setLite] = useState<boolean | null>(null);

    useEffect(() => {
        const mq = window.matchMedia('(max-width: 767px), (pointer: coarse)');
        const set = () => setLite(mq.matches);
        set();
        mq.addEventListener('change', set);
        return () => mq.removeEventListener('change', set);
    }, []);

    // phones: still SVG lines on a drifting layer
    useEffect(() => {
        if (!lite) return;
        const el = ref.current!;
        const io = new IntersectionObserver(([e]) => el.classList.toggle('bgp-run', e.isIntersecting));
        io.observe(el);
        return () => io.disconnect();
    }, [lite]);

    return (
        <div className={lite ? 'bgp bgp-lite' : 'bgp'} ref={ref} aria-hidden="true">
            {lite === true && <><Fan side={1} step={3} /><Fan side={-1} step={3} /></>}
            {lite === false && <CanvasPaths host={ref} />}
        </div>
    );
}
