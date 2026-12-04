'use client';

import { useEffect, useRef } from 'react';
import { asset, clamp01, easeInOut, lerp, prefersReducedMotion } from '@/lib/site';
import { registerAnchor } from '@/lib/smooth';

const COPY =
    'I build the systems behind the screen: insurance portals, policy APIs and reporting tools by day, and on my own time, apps like a code security scanner and an offline expense tracker. I like taking messy real-world workflows and making them feel simple.';
const WORDS = COPY.split(' ');

type Rect = { x: number; y: number; w: number; h: number };

// About scene (desktop): pinned; the colour portrait settles into a framed
// card, corner brackets close in, and the About words light up with scroll.
// Phones and reduced motion get a stacked layout.
export default function About() {
    const sectionRef = useRef<HTMLElement>(null);
    const photoRef = useRef<HTMLElement>(null);
    const aboutRef = useRef<HTMLDivElement>(null);
    const copyRef = useRef<HTMLParagraphElement>(null);

    useEffect(() => {
        const intro = sectionRef.current!;
        const photo = photoRef.current!;
        const about = aboutRef.current!;
        const copy = copyRef.current!;
        const words = [...copy.querySelectorAll<HTMLSpanElement>('.w')];
        const reduce = prefersReducedMotion();

        const lightWords = (q: number) => {
            const n = words.length;
            words.forEach((w, i) => { w.style.opacity = (0.18 + 0.82 * clamp01(q * n - i)).toFixed(3); });
        };

        let pinned = false, vw = 0, vh = 0, ticking = false;
        let start: Rect = { x: 0, y: 0, w: 0, h: 0 }, end: Rect = start;

        const update = () => {
            ticking = false;
            if (!pinned) {
                // stacked layout: light the words as the paragraph scrolls up
                const r = copy.getBoundingClientRect();
                lightWords(reduce ? 1 : clamp01((vh * 0.85 - r.top) / (vh * 0.55)));
                return;
            }
            const r = intro.getBoundingClientRect();
            // starts while the section is still sliding up over the hero
            const p = clamp01((vh - r.top) / r.height);

            // 1) portrait settles from large to a framed card
            const a = easeInOut(clamp01((p - 0.08) / 0.34));
            photo.style.left = lerp(start.x, end.x, a) + 'px';
            photo.style.top = lerp(start.y, end.y, a) + 'px';
            photo.style.width = lerp(start.w, end.w, a) + 'px';
            photo.style.height = lerp(start.h, end.h, a) + 'px';
            photo.style.setProperty('--fade', (1 - a) * 32 + '%');

            // 2) corner brackets close in around the card
            const f = clamp01((p - 0.32) / 0.12);
            photo.style.setProperty('--f', String(f));
            photo.style.setProperty('--o', 14 + 46 * (1 - f) + 'px');

            // 3) About fades in, then its words light up with scroll
            const ab = clamp01((p - 0.3) / 0.1);
            about.style.opacity = String(ab);
            about.style.transform = `translateY(${(1 - ab) * 30}px)`;
            lightWords(clamp01((p - 0.4) / 0.42));
        };

        const layout = () => {
            vw = window.innerWidth;
            vh = window.innerHeight;
            pinned = vw >= 900 && vh >= 560 && !reduce;
            intro.classList.toggle('pinned', pinned);
            photo.removeAttribute('style');
            about.removeAttribute('style');
            if (pinned) {
                const aboutRight = 32 + Math.min(560, vw * 0.4);
                const cw = Math.max(220, Math.min(vw * 0.24, vh * 0.42));
                const ch = cw * 1.18;
                const cx = Math.max(vw * 0.56, aboutRight + cw / 2 + 70);
                end = { x: cx - cw / 2, y: vh * 0.5 - ch / 2 + 16, w: cw, h: ch };
                const sw = cw * 1.5, sh = ch * 1.5;
                start = { x: cx - sw / 2, y: vh * 0.5 - sh / 2 + 90, w: sw, h: sh };
            }
            update();
        };

        const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
        let resizeT = 0;
        const onResize = () => { clearTimeout(resizeT); resizeT = window.setTimeout(layout, 120); };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);

        // "About" links land where the About text is showing
        const unregister = registerAnchor('#about', () =>
            pinned
                ? intro.offsetTop + intro.offsetHeight * 0.75 - vh
                : intro.getBoundingClientRect().top + window.scrollY - 72,
        );

        layout();
        return () => {
            unregister();
            clearTimeout(resizeT);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
            intro.classList.remove('pinned');
        };
    }, []);

    return (
        <section className="intro" id="about" aria-label="About" ref={sectionRef}>
            <div className="intro-pin">
                <figure className="intro-photo" ref={photoRef}>
                    <img src={asset('/assets/profile-color.webp')} alt="Portrait of Ysmael Tanyag" width={1110} height={976}
                        loading="lazy" />
                    <span className="br br-tl" aria-hidden="true"></span>
                    <span className="br br-tr" aria-hidden="true"></span>
                    <span className="br br-bl" aria-hidden="true"></span>
                    <span className="br br-br" aria-hidden="true"></span>
                </figure>

                <div className="about" ref={aboutRef}>
                    <p className="about-kicker"><span className="sq" aria-hidden="true"></span><b>01</b> About</p>
                    <p className="about-copy" ref={copyRef}>
                        {WORDS.map((w, i) => (
                            <span key={i}><span className="w">{w}</span>{i < WORDS.length - 1 ? ' ' : ''}</span>
                        ))}
                    </p>
                </div>
            </div>
        </section>
    );
}
