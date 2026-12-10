'use client';

import { useEffect, useRef, useState } from 'react';

// Flowing background paths, phones only: a third of the curves, drawn still,
// with the layer drifting slowly on a GPU transform (no per-frame drawing).
// Desktop has no background here: its Projects scene has the liquid cursor.

const COUNT = 36;
const VW = 696, VH = 316;

const curve = (i: number, side: number) => {
    const s = i * 5 * side;
    return `M-${380 - s} -${189 + i * 6}C-${380 - s} -${189 + i * 6} -${312 - s} ${216 - i * 6} ${152 - s} ${343 - i * 6}`
        + `C${616 - s} ${470 - i * 6} ${684 - s} ${875 - i * 6} ${684 - s} ${875 - i * 6}`;
};

function Fan({ side }: { side: 1 | -1 }) {
    return (
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none" fill="none" aria-hidden="true">
            {Array.from({ length: COUNT }, (_, i) => i).filter(i => i % 3 === 0).map(i => (
                <path key={i} d={curve(i, side)} vectorEffect="non-scaling-stroke" strokeWidth={0.5 + i * 0.03}
                    style={{ '--o': (0.1 + i * 0.03).toFixed(2) } as React.CSSProperties} />
            ))}
        </svg>
    );
}

export default function BackgroundPaths() {
    const ref = useRef<HTMLDivElement>(null);
    const [phone, setPhone] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia('(max-width: 767px), (pointer: coarse)');
        const set = () => setPhone(mq.matches);
        set();
        mq.addEventListener('change', set);
        return () => mq.removeEventListener('change', set);
    }, []);

    useEffect(() => {
        if (!phone) return;
        const el = ref.current!;
        const io = new IntersectionObserver(([e]) => el.classList.toggle('bgp-run', e.isIntersecting));
        io.observe(el);
        return () => io.disconnect();
    }, [phone]);

    if (!phone) return null;
    return (
        <div className="bgp bgp-lite" ref={ref} aria-hidden="true">
            <Fan side={1} />
            <Fan side={-1} />
        </div>
    );
}
