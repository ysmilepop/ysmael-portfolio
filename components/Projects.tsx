'use client';

import { useEffect, useRef, useState } from 'react';
import { projects } from '@/lib/projects';
import { prefersReducedMotion } from '@/lib/site';
import { registerAnchor, scrollToY } from '@/lib/smooth';
import BackgroundPaths from './BackgroundPaths';
import ProjectCard, { CardMeta } from './ProjectCard';

const N = projects.length;
const pad = (n: number) => String(n).padStart(2, '0');

// Projects: a card grid by default. When there is room (and motion is allowed)
// it becomes a pinned scroll scene: a rotating number wheel (left on desktop,
// an arc across the top on phones), the active project's details and its card.
export default function Projects() {
    const sectionRef = useRef<HTMLElement>(null);
    const sceneRef = useRef<HTMLDivElement>(null);
    const ringRef = useRef<HTMLDivElement>(null);
    const centerRef = useRef<HTMLDivElement>(null);
    const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
    const geo = useRef({ on: false, mobile: false, vh: 0, R: 0, stepPx: 0, stepDeg: 17 });

    const [on, setOn] = useState(false);
    const [mobile, setMobile] = useState(false);
    const [active, setActive] = useState(0);
    const [shown, setShown] = useState(0);
    const [swapping, setSwapping] = useState(false);

    // scroll-driven wheel + active project
    useEffect(() => {
        const scene = sceneRef.current!;
        const ring = ringRef.current!;
        const center = centerRef.current!;
        const g = geo.current;
        const reduce = prefersReducedMotion();
        let ticking = false;

        const update = () => {
            ticking = false;
            if (!g.on) return;
            const r = scene.getBoundingClientRect();
            const p = Math.min(1, Math.max(0, -r.top / (scene.offsetHeight - g.vh)));
            const f = p * (N - 1);
            itemRefs.current.forEach((it, i) => {
                if (!it) return;
                const d = i - f;
                it.style.transform = g.mobile
                    ? `rotate(${90 + d * g.stepDeg}deg) translateX(${g.R}px) rotate(-90deg) translateX(-50%)`
                    : `rotate(${d * g.stepDeg}deg) translateX(${g.R}px) translateY(-50%)`;
                it.style.opacity = Math.max(0, 1 - Math.abs(d) * 0.28).toFixed(3);
            });
            setActive(Math.round(f));
        };

        const layout = () => {
            const vh = document.documentElement.clientHeight;
            const vw = document.documentElement.clientWidth;
            g.vh = vh;
            g.on = vh >= 480 && !reduce;
            setOn(g.on);
            if (!g.on) { scene.style.height = ''; return; }
            g.mobile = vw < 900;
            setMobile(g.mobile);
            g.stepPx = vh * (g.mobile ? 0.6 : 0.75);
            scene.style.height = vh + (N - 1) * g.stepPx + 'px';
            let cx: number, cy: number;
            if (g.mobile) {
                // arc across the top: circle centre far above, lowest point just under the header
                g.R = vw * 1.15;
                g.stepDeg = 15;
                cx = vw / 2;
                cy = 112 - g.R;
            } else {
                // arc on the left: circle centre far to the left, right edge in view
                g.R = vh * 0.85;
                g.stepDeg = 17;
                cx = Math.min(300, vw * 0.2) - g.R;
                cy = vh / 2;
            }
            ring.style.width = ring.style.height = g.R * 2 + 'px';
            ring.style.left = cx - g.R + 'px';
            ring.style.top = cy - g.R + 'px';
            center.style.left = cx + 'px';
            center.style.top = cy + 'px';
            update();
        };

        const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
        let resizeT = 0;
        const onResize = () => { clearTimeout(resizeT); resizeT = window.setTimeout(layout, 120); };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize);

        // "Projects" links land on the first project of the pinned scene
        const unregister = registerAnchor('#projects', () => {
            const base = g.on ? scene : sectionRef.current!;
            return base.getBoundingClientRect().top + window.scrollY + (g.on ? 2 : -72);
        });

        layout();
        return () => {
            unregister();
            clearTimeout(resizeT);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
        };
    }, []);

    // details fade out, swap, fade back in when the active project changes
    useEffect(() => {
        if (active === shown) return;
        setSwapping(true);
        const t = window.setTimeout(() => { setShown(active); setSwapping(false); }, 260);
        return () => clearTimeout(t);
    }, [active, shown]);

    const scrollToIndex = (i: number) => {
        const scene = sceneRef.current!;
        scrollToY(scene.getBoundingClientRect().top + window.scrollY + i * geo.current.stepPx + 2);
    };

    const p = projects[shown];

    return (
        <section id="projects" className={`section container${on ? ' pscene-on' : ''}`} aria-labelledby="projects-title"
            ref={sectionRef}>
            <div className="section-head">
                <p className="kicker">02 / Work</p>
                <h2 id="projects-title">Projects</h2>
                <p className="section-sub">Latest first. Click a card to open the live site.</p>
            </div>

            <div className="project-grid">
                {projects.map(pr => <ProjectCard key={pr.title} project={pr} />)}
            </div>

            <div className={`pscene${mobile ? ' mobile' : ''}`} ref={sceneRef}>
                <div className="pscene-pin">
                    <BackgroundPaths />
                    <div className="pscene-head" aria-hidden="true">
                        <p className="kicker">02 / Work</p>
                        <p>Projects, latest first.</p>
                    </div>
                    <div className="pscene-wheel">
                        <div className="wheel-ring" ref={ringRef}></div>
                        <div className="wheel-center" ref={centerRef}>
                            {projects.map((pr, i) => (
                                <div key={pr.title} className={`wheel-item${i === active ? ' active' : ''}`}
                                    ref={el => { itemRefs.current[i] = el; }}>
                                    <span className="wheel-node"></span>
                                    <button className="wheel-num" type="button" aria-label={`Show project ${i + 1}: ${pr.title}`}
                                        onClick={() => scrollToIndex(i)}>
                                        {pad(i + 1)}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={`pscene-info${swapping ? ' swapping' : ''}`} aria-live="polite">
                        <p className="pscene-step">Project {pad(shown + 1)}</p>
                        <h3 className="pscene-title">{p.title}</h3>
                        <p className="pscene-meta"><CardMeta project={p} /></p>
                        <p className="pscene-desc">{p.description}</p>
                        <ul className="chips">{p.chips.map(c => <li key={c}>{c}</li>)}</ul>
                        {p.href ? (
                            <a className="pscene-link" href={p.href} target="_blank" rel="noopener">{p.linkText}</a>
                        ) : (
                            <a className="pscene-link muted">{p.linkText}</a>
                        )}
                    </div>

                    <div className="pscene-stage">
                        <span className="pscene-count"><b>{pad(active + 1)}</b> / {pad(N)}</span>
                        {on && projects.map((pr, i) => (
                            <div key={pr.title} className={`pslot${i === active ? ' is-active' : ''}${i < active ? ' is-prev' : ''}`}
                                inert={i !== active}>
                                <ProjectCard project={pr} revealed />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
