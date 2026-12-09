'use client';

import { useEffect, useRef } from 'react';
import { asset, clamp01, easeInOut, lerp, prefersReducedMotion } from '@/lib/site';
import { registerAnchor } from '@/lib/smooth';
import TargetCursor from './TargetCursor';

const COPY =
    'I build the systems behind the screen: insurance portals, policy APIs and reporting tools by day, and on my own time, apps like a code security scanner and an offline expense tracker. I like taking messy real-world workflows and making them feel simple.';
const WORDS = COPY.split(' ');

// About: the photo is revealed through a mask that opens from a small pill
// into the full card while the image zooms out with a parallax drift.
// Scroll speed bends it: faster scrolling skews and stretches the photo and
// rounds the mask, then it springs back. Desktop pins the scene; phones
// reveal it as the photo scrolls into view.
export default function About() {
    const sectionRef = useRef<HTMLElement>(null);
    const photoRef = useRef<HTMLElement>(null);
    const maskRef = useRef<HTMLDivElement>(null);
    const imgRef = useRef<HTMLImageElement>(null);
    const aboutRef = useRef<HTMLDivElement>(null);
    const copyRef = useRef<HTMLParagraphElement>(null);

    useEffect(() => {
        const intro = sectionRef.current!;
        const photo = photoRef.current!;
        const mask = maskRef.current!;
        const img = imgRef.current!;
        const about = aboutRef.current!;
        const copy = copyRef.current!;
        const words = [...copy.querySelectorAll<HTMLSpanElement>('.w')];
        const reduce = prefersReducedMotion();

        const lightWords = (q: number) => {
            const n = words.length;
            words.forEach((w, i) => { w.style.opacity = (0.18 + 0.82 * clamp01(q * n - i)).toFixed(3); });
        };

        let pinned = false, vw = 0, vh = 0;

        const layout = () => {
            vw = window.innerWidth;
            vh = window.innerHeight;
            pinned = vw >= 900 && vh >= 560 && !reduce;
            intro.classList.toggle('pinned', pinned);
            photo.removeAttribute('style');
            about.removeAttribute('style');
            if (pinned) {
                // text and card share the header's side margins, so the scene
                // spans the same width as the nav instead of hugging the left
                const logo = document.querySelector('.nav-logo');
                const pad = Math.max(32, logo ? logo.getBoundingClientRect().left : 32);
                const aw = Math.min(560, vw * 0.4);
                const aboutRight = pad + aw;
                const cw = Math.max(260, Math.min(vw * 0.3, (vh * 0.72) / 1.25));
                const ch = cw * 1.25;
                const midY = vh * 0.5 + 16;
                // card's right edge lines up with the nav's right edge
                const cx = Math.max(document.documentElement.clientWidth - pad - cw / 2, aboutRight + cw / 2 + 80);
                Object.assign(photo.style, {
                    left: cx - cw / 2 + 'px', top: midY - ch / 2 + 'px', width: cw + 'px', height: ch + 'px',
                });
                // About copy centred on the card, nudged a little above it
                about.style.left = pad + 'px';
                about.style.width = aw + 'px';
                about.style.top = Math.max(90, midY - about.offsetHeight / 2 - 24) + 'px';
            }
            render();
        };

        // scroll speed, smoothed (px/s; + when scrolling down)
        let lastY = window.scrollY, lastT = performance.now(), vel = 0;

        const render = () => {
            if (reduce) {
                mask.style.clipPath = 'none';
                intro.style.setProperty('--sp', '1');
                lightWords(1);
                return;
            }
            const speed = Math.max(-1, Math.min(1, vel / 2600));
            const s = Math.abs(speed);

            let reveal: number, drift: number, bracket: number, spot: number;
            if (pinned) {
                const r = intro.getBoundingClientRect();
                // runs from when the section starts sliding over the hero to its end
                const p = clamp01((vh - r.top) / r.height);
                reveal = easeInOut(clamp01((p - 0.05) / 0.36));
                drift = p;
                bracket = clamp01((p - 0.36) / 0.12);
                const ab = clamp01((p - 0.28) / 0.1);
                about.style.opacity = String(ab);
                about.style.transform = `translateY(${(1 - ab) * 30}px)`;
                lightWords(clamp01((p - 0.4) / 0.42));
                // spotlight sweeps in just ahead of the About copy
                spot = easeInOut(clamp01((p - 0.2) / 0.22));
            } else {
                const pr = photo.getBoundingClientRect();
                reveal = easeInOut(clamp01((vh * 0.95 - pr.top) / (vh * 0.6)));
                drift = clamp01((vh - pr.top) / (vh + pr.height));
                bracket = clamp01((reveal - 0.8) / 0.2);
                const cr = copy.getBoundingClientRect();
                lightWords(clamp01((vh * 0.85 - cr.top) / (vh * 0.55)));
                spot = easeInOut(clamp01((vh * 0.9 - pr.top) / (vh * 0.5)));
            }
            intro.style.setProperty('--sp', spot.toFixed(3));

            // 1) mask opens from a pill to the full card; corners round up with speed
            const ty = lerp(41, 0, reveal), tx = lerp(30, 0, reveal);
            const radius = lerp(500, 18, reveal) + s * 90;
            mask.style.clipPath = `inset(${ty}% ${tx}% ${ty}% ${tx}% round ${radius.toFixed(1)}px)`;

            // 2) photo zooms out and drifts; speed adds lean and stretch
            const scale = lerp(1.35, 1.06, reveal) + s * 0.06;
            img.style.transform =
                `translate3d(0, ${lerp(5, -5, drift).toFixed(2)}%, 0) scale(${scale.toFixed(4)}, ${(scale + s * 0.05).toFixed(4)}) skewY(${(-speed * 3.5).toFixed(2)}deg)`;

            // 3) corner brackets close in after the reveal and kick out with speed
            photo.style.setProperty('--f', bracket.toFixed(3));
            photo.style.setProperty('--o', (14 + 46 * (1 - bracket) + s * 16).toFixed(1) + 'px');
        };

        // run every frame while the section is on screen (speed needs a steady clock)
        let raf = 0, visible = false;
        const frame = (now: number) => {
            const dt = Math.min((now - lastT) / 1000, 0.05);
            lastT = now;
            const y = window.scrollY;
            const v = dt > 0 ? (y - lastY) / dt : 0;
            lastY = y;
            vel += (v - vel) * 0.12;
            if (Math.abs(vel) < 1) vel = 0;
            render();
            if (visible) raf = requestAnimationFrame(frame);
        };
        const io = new IntersectionObserver(([entry]) => {
            const was = visible;
            visible = entry.isIntersecting;
            if (visible && !was) {
                lastY = window.scrollY;
                lastT = performance.now();
                raf = requestAnimationFrame(frame);
            }
        });
        io.observe(intro);

        let resizeT = 0;
        const onResize = () => { clearTimeout(resizeT); resizeT = window.setTimeout(layout, 120); };
        window.addEventListener('resize', onResize);

        // "About" links land where the About text is showing
        const unregister = registerAnchor('#about', () =>
            pinned
                ? intro.offsetTop + intro.offsetHeight * 0.75 - vh
                : intro.getBoundingClientRect().top + window.scrollY - 72,
        );

        layout();
        // the copy's height (used to centre it) changes once web fonts load
        let alive = true;
        document.fonts?.ready.then(() => { if (alive) layout(); });
        return () => {
            alive = false;
            unregister();
            io.disconnect();
            cancelAnimationFrame(raf);
            clearTimeout(resizeT);
            window.removeEventListener('resize', onResize);
            intro.classList.remove('pinned');
        };
    }, []);

    return (
        <section className="intro" id="about" aria-label="About" ref={sectionRef}>
            <div className="intro-pin">
                <div className="ab-grid" aria-hidden="true"></div>
                <div className="ab-spot" aria-hidden="true"></div>
                <div className="ab-spot ab-spot-2" aria-hidden="true"></div>
                <figure className="intro-photo" ref={photoRef}>
                    <div className="ip-mask cursor-target" data-cursor-label="Ysmael" ref={maskRef}>
                        <img ref={imgRef} src={asset('/assets/about-cafe.webp')}
                            alt="Ysmael smiling at a café table by a big window" width={1000} height={1250} loading="lazy" />
                    </div>
                    <span className="br br-tl" aria-hidden="true"></span>
                    <span className="br br-tr" aria-hidden="true"></span>
                    <span className="br br-bl" aria-hidden="true"></span>
                    <span className="br br-br" aria-hidden="true"></span>
                </figure>

                <div className="about" ref={aboutRef}>
                    <p className="about-kicker cursor-target" data-cursor-label="Section 01"><span className="sq" aria-hidden="true"></span><b>01</b> About</p>
                    <p className="about-copy cursor-target" data-cursor-label="About me" ref={copyRef}>
                        {WORDS.map((w, i) => (
                            <span key={i}><span className="w">{w}</span>{i < WORDS.length - 1 ? ' ' : ''}</span>
                        ))}
                    </p>
                </div>
            </div>
            <TargetCursor area={sectionRef} />
        </section>
    );
}
