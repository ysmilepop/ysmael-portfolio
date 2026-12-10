'use client';

import { useEffect, useRef, useState } from 'react';

// Flowing background paths: two mirrored fans of thin curves sweep across
// the area, each one endlessly drawing itself in and out at its own pace.
// Pure SVG + CSS (pathLength="1" lets the dash animation work in 0–1 units);
// animation only runs while the area is on screen. Phones get a light
// version: a third of the lines, drawn still, with the layer drifting slowly
// (a GPU transform) instead of redrawing every line each frame.

const COUNT = 36;

const curve = (i: number, side: number) => {
    const s = i * 5 * side;
    return `M-${380 - s} -${189 + i * 6}C-${380 - s} -${189 + i * 6} -${312 - s} ${216 - i * 6} ${152 - s} ${343 - i * 6}`
        + `C${616 - s} ${470 - i * 6} ${684 - s} ${875 - i * 6} ${684 - s} ${875 - i * 6}`;
};

function Fan({ side, step }: { side: 1 | -1; step: number }) {
    return (
        <svg viewBox="0 0 696 316" preserveAspectRatio="none" fill="none" aria-hidden="true">
            {Array.from({ length: COUNT }, (_, i) => i).filter(i => i % step === 0).map(i => (
                <path
                    key={i}
                    d={curve(i, side)}
                    pathLength={1}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={0.5 + i * 0.03}
                    style={{
                        '--o': (0.1 + i * 0.03).toFixed(2),
                        // fixed pseudo-random pace per line (same on server and client)
                        animationDuration: `${20 + ((i * 37 + (side > 0 ? 0 : 11)) % 10)}s`,
                        animationDelay: `-${(i * 53 + (side > 0 ? 7 : 0)) % 20}s`,
                    } as React.CSSProperties}
                />
            ))}
        </svg>
    );
}

export default function BackgroundPaths() {
    const ref = useRef<HTMLDivElement>(null);
    const [lite, setLite] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia('(max-width: 767px), (pointer: coarse)');
        const set = () => setLite(mq.matches);
        set();
        mq.addEventListener('change', set);
        return () => mq.removeEventListener('change', set);
    }, []);

    useEffect(() => {
        const el = ref.current!;
        const io = new IntersectionObserver(([e]) => el.classList.toggle('bgp-run', e.isIntersecting));
        io.observe(el);
        return () => io.disconnect();
    }, []);

    return (
        <div className={lite ? 'bgp bgp-lite' : 'bgp'} ref={ref} aria-hidden="true">
            <Fan side={1} step={lite ? 3 : 1} />
            <Fan side={-1} step={lite ? 3 : 1} />
        </div>
    );
}
