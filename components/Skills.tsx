'use client';

import { useEffect, useRef } from 'react';
import { asset, prefersReducedMotion } from '@/lib/site';

type Skill = { name: string; img?: string; ico?: string };
const GROUPS: { title: string; skills: Skill[] }[] = [
    {
        title: 'Languages',
        skills: [
            { name: 'PHP', img: 'PHP-logo.png' }, { name: 'JavaScript', img: 'js-logo.png' }, { name: 'TypeScript', ico: 'TS' },
            { name: 'Dart', img: 'dart-logo.png' }, { name: 'Python', img: 'python-logo.png' }, { name: 'Java', img: 'java-logo.png' },
            { name: 'HTML', img: 'html-logo.png' }, { name: 'CSS', img: 'css-logo.png' },
        ],
    },
    {
        title: 'Frameworks',
        skills: [{ name: 'Laravel', ico: 'L' }, { name: 'Next.js', ico: 'N' }, { name: 'Flutter', ico: 'F' }, { name: 'Tailwind CSS', ico: '~' }],
    },
    {
        title: 'Data & Backend',
        skills: [
            { name: 'MySQL', img: 'mysql-logo.png' }, { name: 'SQL Server', ico: 'SQL' }, { name: 'Supabase', ico: 'S' },
            { name: 'Firebase', img: 'firebase-logo.png' }, { name: 'REST APIs', ico: '⇄' },
        ],
    },
    {
        title: 'Tools',
        skills: [
            { name: 'Docker', ico: '🐳' }, { name: 'Git & GitHub', ico: '⎇' }, { name: 'IIS', ico: 'IIS' },
            { name: 'Figma', img: 'figma-logo.png' }, { name: 'VS Code', img: 'vscode-logo.png' },
        ],
    },
];

// Skills with the lamp heading: the lamp opens as the section scrolls up the
// screen and closes again on the way back, easing toward the scroll position
export default function Skills() {
    const lampRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = lampRef.current!;
        if (prefersReducedMotion()) return;
        let cur = 0, target = 0, running = false, raf = 0;

        const progress = () => {
            const r = el.getBoundingClientRect();
            const vh = window.innerHeight;
            // 0 when the lamp top reaches the bottom of the screen, 1 at 30% from the top
            const c = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.7)));
            return c * c * (3 - 2 * c); // smoothstep
        };
        const tick = () => {
            cur += (target - cur) * 0.14;
            if (Math.abs(target - cur) < 0.001) cur = target;
            el.style.setProperty('--p', cur.toFixed(4));
            running = cur !== target;
            if (running) raf = requestAnimationFrame(tick);
        };
        const update = () => {
            target = progress();
            if (!running) { running = true; raf = requestAnimationFrame(tick); }
        };
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        update();
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, []);

    return (
        <section id="skills" className="section container" aria-labelledby="skills-title">
            <div className="lamp" ref={lampRef}>
                <div className="lamp-light" aria-hidden="true">
                    <span className="lamp-beam lamp-beam-left"></span>
                    <span className="lamp-beam lamp-beam-right"></span>
                    <span className="lamp-glow"></span>
                    <span className="lamp-core"></span>
                    <span className="lamp-line"></span>
                </div>
                <div className="lamp-text">
                    <p className="kicker">03 / Toolbox</p>
                    <h2 id="skills-title">Skills</h2>
                    <p className="section-sub">The languages, frameworks and tools I build with.</p>
                </div>
            </div>

            <div className="skill-groups">
                {GROUPS.map(g => (
                    <div key={g.title} className="skill-group reveal spotlight">
                        <h3>{g.title}</h3>
                        <ul className="skill-list">
                            {g.skills.map(s => (
                                <li key={s.name}>
                                    {s.img ? <img src={asset(`/assets/${s.img}`)} alt="" /> : <span className="ico" aria-hidden="true">{s.ico}</span>}
                                    {s.name}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </section>
    );
}
