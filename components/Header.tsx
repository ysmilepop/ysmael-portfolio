'use client';

import { useEffect, useRef, useState } from 'react';
import { asset } from '@/lib/site';

const LINKS = [
    { href: '#about', label: 'About' },
    { href: '#projects', label: 'Projects' },
    { href: '#skills', label: 'Skills' },
];

// Sticky header: see-through over the hero, border once scrolled,
// highlights the section in view, mobile menu
export default function Header() {
    const headerRef = useRef<HTMLElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLUListElement>(null);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState('');

    useEffect(() => {
        const header = headerRef.current!;
        const hero = document.getElementById('hero');
        const onScroll = () => {
            header.classList.toggle('scrolled', window.scrollY > 8);
            header.classList.toggle('on-hero', !!hero && window.scrollY < hero.offsetHeight - 80);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => { if (entry.isIntersecting) setActive(`#${entry.target.id}`); });
        }, { rootMargin: '-45% 0px -50% 0px' });
        document.querySelectorAll('main section[id]').forEach(s => observer.observe(s));

        return () => {
            window.removeEventListener('scroll', onScroll);
            observer.disconnect();
        };
    }, []);

    // close the menu on outside click or Escape
    useEffect(() => {
        if (!open) return;
        const onDoc = (e: MouseEvent) => {
            const t = e.target as Node;
            if (!menuRef.current?.contains(t) && !toggleRef.current?.contains(t)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('click', onDoc);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('click', onDoc);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <header className="site-header on-hero" id="top" ref={headerRef}>
            <nav className="nav container" aria-label="Main">
                <a href="#top" className="nav-logo" aria-label="Back to top">
                    <img src={asset('/assets/profile_circle.png')} alt="" width={32} height={32} />
                    <span>Ysmael</span>
                </a>
                <button
                    ref={toggleRef}
                    className="menu-toggle"
                    aria-expanded={open}
                    aria-controls="menu"
                    aria-label={open ? 'Close menu' : 'Open menu'}
                    onClick={() => setOpen(o => !o)}
                >
                    <span></span><span></span><span></span>
                </button>
                <ul className={`nav-links${open ? ' open' : ''}`} id="menu" ref={menuRef}>
                    {LINKS.map(l => (
                        <li key={l.href}>
                            <a href={l.href} className={active === l.href ? 'active' : undefined} onClick={() => setOpen(false)}>
                                {l.label}
                            </a>
                        </li>
                    ))}
                    <li>
                        <a href="#contact" className={`nav-cta${active === '#contact' ? ' active' : ''}`} onClick={() => setOpen(false)}>
                            Contact
                        </a>
                    </li>
                </ul>
            </nav>
        </header>
    );
}
