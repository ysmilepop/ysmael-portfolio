'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/site';

const ITEMS = ['YSMAEL L. TANYAG', '✦', 'FULL-STACK DEVELOPER', '✦', 'YSMAEL L. TANYAG', '✦', 'FULL-STACK DEVELOPER', '✦'];

// Scroll-velocity marquee: drifts slowly, speeds up and leans with scroll
// speed, and reverses direction when scrolling up
export default function Marquee() {
    const trackRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const track = trackRef.current!;
        if (prefersReducedMotion()) return;
        track.classList.add('js-driven');

        const BASE = 60;     // px per second at rest
        const BOOST = 0.9;   // how much scroll speed adds
        const MAX_SKEW = 8;  // degrees of lean at full speed
        let x = 0, dir = 1, smooth = 0;
        let lastY = window.scrollY, lastT = performance.now();

        // loop distance = where the second (duplicate) half starts
        const kids = track.children as HTMLCollectionOf<HTMLElement>;
        const measure = () => kids[kids.length / 2].offsetLeft - kids[0].offsetLeft;
        let half = measure();
        const onResize = () => { half = measure(); };
        window.addEventListener('resize', onResize);
        document.fonts.ready.then(onResize);

        let raf = 0;
        const frame = (now: number) => {
            const dt = Math.min((now - lastT) / 1000, 0.05);
            lastT = now;
            const y = window.scrollY;
            const velocity = dt > 0 ? (y - lastY) / dt : 0; // px/s, + when scrolling down
            lastY = y;
            smooth += (velocity - smooth) * 0.12;

            if (Math.abs(smooth) > 20) dir = smooth > 0 ? 1 : -1;
            const speed = BASE + Math.abs(smooth) * BOOST;
            x -= dir * speed * dt;
            if (x <= -half) x += half;
            if (x > 0) x -= half;

            const skew = Math.max(-MAX_SKEW, Math.min(MAX_SKEW, -smooth / 250));
            track.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`;
            raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', onResize);
            track.classList.remove('js-driven');
            track.style.transform = '';
        };
    }, []);

    return (
        <div className="marquee" aria-hidden="true">
            <div className="marquee-track" ref={trackRef}>
                {[...ITEMS, ...ITEMS].map((t, i) => <span key={i}>{t}</span>)}
            </div>
        </div>
    );
}
