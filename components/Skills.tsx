'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { asset, prefersReducedMotion } from '@/lib/site';

type Skill = { name: string; img?: string; ico?: string };
type Group = { title: string; blurb: string; skills: Skill[] };
const GROUPS: Group[] = [
    {
        title: 'Languages',
        blurb: 'What I write every day, from the backend to the browser.',
        skills: [
            { name: 'PHP', img: 'PHP-logo.png' }, { name: 'JavaScript', img: 'js-logo.png' }, { name: 'TypeScript', ico: 'TS' },
            { name: 'Dart', img: 'dart-logo.png' }, { name: 'Python', img: 'python-logo.png' }, { name: 'Java', img: 'java-logo.png' },
            { name: 'HTML', img: 'html-logo.png' }, { name: 'CSS', img: 'css-logo.png' },
        ],
    },
    {
        title: 'Frameworks',
        blurb: 'What I reach for to ship web and mobile apps fast.',
        skills: [{ name: 'Laravel', ico: 'L' }, { name: 'Next.js', ico: 'N' }, { name: 'Flutter', ico: 'F' }, { name: 'Tailwind CSS', ico: '~' }],
    },
    {
        title: 'Data & Backend',
        blurb: 'Where the data lives and how apps talk to it.',
        skills: [
            { name: 'MySQL', img: 'mysql-logo.png' }, { name: 'SQL Server', ico: 'SQL' }, { name: 'Supabase', ico: 'S' },
            { name: 'Firebase', img: 'firebase-logo.png' }, { name: 'REST APIs', ico: '⇄' },
        ],
    },
    {
        title: 'Tools',
        blurb: 'How I build, run, design and ship.',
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
                {GROUPS.map((g, i) => <SkillCard key={g.title} group={g} index={i} />)}
            </div>
        </section>
    );
}

const pad = (n: number) => String(n).padStart(2, '0');
const depth = (z: number) => ({ '--z': `${z}px` }) as CSSProperties;

const Logo = ({ s }: { s: Skill }) =>
    s.img ? <img src={asset(`/assets/${s.img}`)} alt="" /> : <span className="ico" aria-hidden="true">{s.ico}</span>;

// 3D card: tilts toward the pointer and, while hovered, its layers lift off
// the card to different depths (each layer sets its own --z).
function SkillCard({ group, index }: { group: Group; index: number }) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const bodyRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const wrap = wrapRef.current!;
        const body = bodyRef.current!;
        if (prefersReducedMotion()) return;
        let raf = 0;
        const enter = () => wrap.classList.add('is-on');
        const move = (e: PointerEvent) => {
            const r = wrap.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width;
            const y = (e.clientY - r.top) / r.height;
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                body.style.setProperty('--ry', ((x - 0.5) * 22).toFixed(2) + 'deg');
                body.style.setProperty('--rx', ((0.5 - y) * 22).toFixed(2) + 'deg');
                body.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
                body.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
            });
        };
        const leave = () => {
            cancelAnimationFrame(raf);
            wrap.classList.remove('is-on');
            body.style.setProperty('--rx', '0deg');
            body.style.setProperty('--ry', '0deg');
        };
        wrap.addEventListener('pointerenter', enter);
        wrap.addEventListener('pointermove', move);
        wrap.addEventListener('pointerleave', leave);
        wrap.addEventListener('pointercancel', leave);
        return () => {
            cancelAnimationFrame(raf);
            wrap.removeEventListener('pointerenter', enter);
            wrap.removeEventListener('pointermove', move);
            wrap.removeEventListener('pointerleave', leave);
            wrap.removeEventListener('pointercancel', leave);
        };
    }, []);

    const fan = group.skills.slice(0, 4);
    return (
        <div className="card3d reveal" ref={wrapRef}>
            <div className="card3d-body" ref={bodyRef}>
                <span className="card3d-glare" aria-hidden="true"></span>
                <p className="c3-kicker" style={depth(40)}><b>{pad(index + 1)}</b> / {pad(GROUPS.length)}</p>
                <h3 className="c3-title" style={depth(60)}>{group.title}</h3>
                <p className="c3-blurb" style={depth(45)}>{group.blurb}</p>

                <div className="c3-stage" style={depth(30)} aria-hidden="true">
                    {fan.map((s, i) => (
                        <span key={s.name} className="c3-tile"
                            style={{ '--i': i, '--n': fan.length, '--z': `${60 + i * 25}px` } as CSSProperties}>
                            <Logo s={s} />
                        </span>
                    ))}
                </div>

                <ul className="skill-list" style={depth(50)}>
                    {group.skills.map(s => <li key={s.name}><Logo s={s} />{s.name}</li>)}
                </ul>
                <p className="c3-foot" style={depth(20)}>
                    {group.skills.length} skills<span aria-hidden="true">↗</span>
                </p>
            </div>
        </div>
    );
}
