'use client';

import { useEffect, useRef } from 'react';
import { asset, clamp01, prefersReducedMotion, SOCIALS } from '@/lib/site';
import TechText from './TechText';

// Hero: grey backdrop, silhouette with a glowing laptop screen and a full-width
// name. On scroll the hero drifts up slower than the page, the photo slower
// still, a shade darkens it and the About section slides up over it.
export default function Hero() {
    const heroRef = useRef<HTMLElement>(null);
    const mediaRef = useRef<HTMLDivElement>(null);
    const shadeRef = useRef<HTMLDivElement>(null);
    const nameRef = useRef<HTMLHeadingElement>(null);
    const clockRef = useRef<HTMLTimeElement>(null);

    useEffect(() => {
        const hero = heroRef.current!;
        const media = mediaRef.current!;
        const shade = shadeRef.current!;
        const name = nameRef.current!;
        const reduce = prefersReducedMotion();

        // size the name so it spans the full width. The tech-text selection
        // frame (and its label/specks) can stick out past the letters, so hide
        // it while measuring or the name shrinks after a resize.
        let fitW = 0;
        const fitName = (force = true) => {
            const vw = hero.clientWidth;
            // phones fire resize when the address bar shows/hides: only refit on a width change
            if (!force && vw === fitW) return;
            fitW = vw;
            const frame = name.querySelector<HTMLElement>('.tt-frame');
            if (frame) frame.style.display = 'none';
            name.style.fontSize = '100px';
            const w = name.scrollWidth;
            const target = vw - (window.innerWidth < 768 ? 28 : 20);
            name.style.fontSize = Math.floor((100 * target) / w) + 'px';
            if (frame) frame.style.display = '';
        };

        // live local time in the Philippines
        const fmt = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
        });
        const tick = () => { if (clockRef.current) clockRef.current.textContent = fmt.format(new Date()); };
        tick();
        const clock = window.setInterval(tick, 1000);

        let ticking = false;
        const update = () => {
            ticking = false;
            if (reduce) return;
            const h = hero.offsetHeight;
            const y = Math.min(window.scrollY, h * 1.2);
            hero.style.transform = `translate3d(0, ${y * 0.15}px, 0)`;
            media.style.transform = `translate3d(0, ${-7 + 7 * clamp01(y / h)}%, 0)`;
            shade.style.opacity = (clamp01(y / (h * 1.25)) * 0.75).toFixed(3);
        };
        const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
        let resizeT = 0;
        const onResize = () => {
            clearTimeout(resizeT);
            resizeT = window.setTimeout(() => { fitName(false); update(); }, 120);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);

        let alive = true;
        let readyT = 0;
        fitName();
        update();
        document.fonts.ready.then(() => {
            if (!alive) return;
            fitName();
            requestAnimationFrame(() => hero.classList.add('loaded'));
            // once the name has slid up, stop masking it so the tech-text
            // frame, label and specks can reach outside its line
            readyT = window.setTimeout(() => hero.classList.add('name-ready'), reduce ? 0 : 1500);
        });

        return () => {
            alive = false;
            clearTimeout(readyT);
            clearInterval(clock);
            clearTimeout(resizeT);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
        };
    }, []);

    return (
        <section className="hero" id="hero" aria-labelledby="hero-title" ref={heroRef}>
            <div className="hero-media" aria-hidden="true" ref={mediaRef}>
                <div className="hero-figure">
                    <img src={asset('/assets/silhouette.webp')} alt="" width={1388} height={1013} fetchPriority="high" />
                    {/* glowing screen on the laptop lid (unit square mapped onto the lid) */}
                    <svg className="hero-screen" viewBox="0 0 1388 1013" preserveAspectRatio="none">
                        <defs>
                            <linearGradient id="scr-bg" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0" stopColor="#2a2145" />
                                <stop offset="1" stopColor="#120f1d" />
                            </linearGradient>
                        </defs>
                        <g transform="matrix(1.87 -0.04 -1.05 3.94 1199 596)">
                            <rect className="scr-panel" x="7" y="5" width="86" height="88" fill="url(#scr-bg)" />
                            <g className="scr-code">
                                <rect x="14" y="12" width="34" height="3" fill="#a78bfa" />
                                <rect x="20" y="20" width="52" height="3" fill="#6b647e" />
                                <rect x="20" y="28" width="40" height="3" fill="#f472b6" />
                                <rect x="26" y="36" width="46" height="3" fill="#6b647e" />
                                <rect x="26" y="44" width="28" height="3" fill="#a78bfa" />
                                <rect x="20" y="52" width="36" height="3" fill="#6b647e" />
                                <rect x="14" y="60" width="22" height="3" fill="#a78bfa" />
                            </g>
                            <rect className="scr-cursor" x="14" y="68" width="5" height="4" fill="#ece9f3" />
                        </g>
                    </svg>
                </div>
            </div>
            <div className="hero-shade" aria-hidden="true" ref={shadeRef}></div>

            <div className="hero-top">
                <p className="hero-socials">
                    <a href={SOCIALS.github} target="_blank" rel="noopener">GitHub</a>,{' '}
                    <a href={SOCIALS.linkedin} target="_blank" rel="noopener">LinkedIn</a>
                </p>
                <p className="hero-clock">Philippines <time ref={clockRef}>--:--:--</time></p>
                <a className="hero-card" href="#contact">
                    <span className="hero-card-icon" aria-hidden="true">YT</span>
                    <span className="hero-card-text"><b>Get in touch</b><span>Web, mobile &amp; internal tools</span></span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                        strokeLinejoin="round" aria-hidden="true">
                        <path d="M7 17 17 7M8 7h9v9" />
                    </svg>
                </a>
            </div>

            <p className="hero-tagline"><span>Full-stack</span><span>developer for</span><span>web &amp; mobile</span></p>
            <p className="hero-sign"><span>./PH</span><span>Laravel · Next.js</span><span>Flutter · SQL</span></p>

            <h1 className="hero-name" id="hero-title" aria-label="Ysmael Tanyag, full-stack developer" ref={nameRef}>
                <TechText text="ysmael tanyag" />
            </h1>
        </section>
    );
}
