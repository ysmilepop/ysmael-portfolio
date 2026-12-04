'use client';

import { useEffect, useRef, useState } from 'react';
import { EMAIL, hasFinePointer, prefersReducedMotion, SOCIALS } from '@/lib/site';
import { FacebookIcon, GitHubIcon, InstagramIcon, LinkedInIcon } from './Icons';

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ITEMS: ({ href: string; label: string; icon: React.ReactNode; external?: boolean } | 'sep')[] = [
    { href: '#top', label: 'Home', icon: <svg viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="m3 11 9-7 9 7" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></svg> },
    { href: '#about', label: 'About', icon: <svg viewBox="0 0 24 24" {...line} aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg> },
    { href: '#projects', label: 'Projects', icon: <svg viewBox="0 0 24 24" {...line} aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M3 13h18" /></svg> },
    { href: '#skills', label: 'Skills', icon: <svg viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="m8 7-5 5 5 5" /><path d="m16 7 5 5-5 5" /><path d="m14 4-4 16" /></svg> },
    { href: '#contact', label: 'Contact', icon: <svg viewBox="0 0 24 24" {...line} aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /></svg> },
    'sep',
    { href: SOCIALS.github, label: 'GitHub', icon: <GitHubIcon />, external: true },
    { href: SOCIALS.linkedin, label: 'LinkedIn', icon: <LinkedInIcon />, external: true },
    { href: SOCIALS.facebook, label: 'Facebook', icon: <FacebookIcon />, external: true },
    { href: SOCIALS.instagram, label: 'Instagram', icon: <InstagramIcon />, external: true },
    { href: `mailto:${EMAIL}`, label: 'Email me', icon: <svg viewBox="0 0 24 24" {...line} aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg> },
];

// Floating dock: appears after the hero, icons magnify near the cursor
// (desktop), collapses into an expandable button on small screens
export default function Dock() {
    const dockRef = useRef<HTMLElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const [open, setOpen] = useState(false);
    const [shown, setShown] = useState(false);

    // show once the visitor scrolls past half the first screen
    useEffect(() => {
        const update = () => setShown(window.scrollY > window.innerHeight * 0.5);
        window.addEventListener('scroll', update, { passive: true });
        update();
        return () => window.removeEventListener('scroll', update);
    }, []);

    // close on outside click / Escape
    useEffect(() => {
        if (!open) return;
        const onDoc = (e: MouseEvent) => { if (!dockRef.current?.contains(e.target as Node)) setOpen(false); };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('click', onDoc);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('click', onDoc);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    // stagger the items when opening / closing
    useEffect(() => {
        const kids = [...(listRef.current?.children ?? [])] as HTMLElement[];
        kids.forEach((li, i) => { li.style.transitionDelay = `${(open ? i : kids.length - 1 - i) * 35}ms`; });
    }, [open]);

    // desktop magnification
    useEffect(() => {
        const list = listRef.current!;
        if (!hasFinePointer() || prefersReducedMotion()) return;
        const items = [...list.querySelectorAll<HTMLElement>('.dock-item')];
        const BASE = 40, MAX = 76, RANGE = 150;
        const size = items.map(() => BASE);
        const target = items.map(() => BASE);
        let mouseX: number | null = null, running = false, raf = 0;

        const tick = () => {
            let moving = false;
            items.forEach((el, i) => {
                const d = target[i] - size[i];
                if (Math.abs(d) > 0.1) moving = true;
                size[i] += d * 0.2;
                el.style.setProperty('--s', `${size[i].toFixed(2)}px`);
            });
            running = moving;
            if (moving) raf = requestAnimationFrame(tick);
        };
        const update = () => {
            items.forEach((el, i) => {
                if (mouseX === null) { target[i] = BASE; return; }
                const r = el.getBoundingClientRect();
                const t = Math.max(0, 1 - Math.abs(mouseX - (r.left + r.width / 2)) / RANGE);
                target[i] = BASE + (MAX - BASE) * (0.5 - Math.cos(t * Math.PI) / 2);
            });
            if (!running) { running = true; raf = requestAnimationFrame(tick); }
        };
        const move = (e: PointerEvent) => { mouseX = e.clientX; update(); };
        const leave = () => { mouseX = null; update(); };
        list.addEventListener('pointermove', move);
        list.addEventListener('pointerleave', leave);
        return () => {
            cancelAnimationFrame(raf);
            list.removeEventListener('pointermove', move);
            list.removeEventListener('pointerleave', leave);
        };
    }, []);

    return (
        <nav className={`dock${shown ? ' show' : ''}${open ? ' open' : ''}`} aria-label="Quick links" ref={dockRef}>
            <button className="dock-toggle" type="button" aria-expanded={open} aria-controls="dock-list"
                aria-label={open ? 'Close quick links' : 'Open quick links'} onClick={() => setOpen(o => !o)}>
                <svg viewBox="0 0 24 24" width="22" height="22" {...line} aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
            </button>
            <ul className="dock-list" id="dock-list" ref={listRef}>
                {ITEMS.map((it, i) =>
                    it === 'sep' ? (
                        <li key={i} className="dock-sep" aria-hidden="true"></li>
                    ) : (
                        <li key={it.label}>
                            <a className="dock-item" href={it.href} data-label={it.label} aria-label={it.label}
                                onClick={() => setOpen(false)}
                                {...(it.external ? { target: '_blank', rel: 'noopener' } : {})}>
                                {it.icon}
                            </a>
                        </li>
                    ),
                )}
            </ul>
        </nav>
    );
}
