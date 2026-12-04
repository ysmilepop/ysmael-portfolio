'use client';

import { useEffect, useRef, useState } from 'react';
import { asset, EMAIL, SOCIALS } from '@/lib/site';
import { getLenis } from '@/lib/smooth';
import { FacebookIcon, GitHubIcon, InstagramIcon, LinkedInIcon } from './Icons';

const LINKS = [
    { href: '#about', label: 'About' },
    { href: '#projects', label: 'Projects' },
    { href: '#skills', label: 'Skills' },
];
const MENU = [...LINKS, { href: '#contact', label: 'Contact' }];
const pad = (n: number) => String(n).padStart(2, '0');

// Sticky header: see-through over the hero, border once scrolled,
// highlights the section in view. On phones the menu is a full-screen
// panel that opens as a circle from the menu button, with the links
// sliding up one after another.
export default function Header() {
    const headerRef = useRef<HTMLElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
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

    // while the menu is open: freeze page scroll, close on Escape or when
    // the screen grows past phone size
    useEffect(() => {
        if (!open) return;
        getLenis()?.stop();
        document.documentElement.classList.add('menu-lock');
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggleRef.current?.focus(); } };
        const mq = window.matchMedia('(min-width: 641px)');
        const onMq = () => { if (mq.matches) setOpen(false); };
        document.addEventListener('keydown', onKey);
        mq.addEventListener('change', onMq);
        return () => {
            getLenis()?.start();
            document.documentElement.classList.remove('menu-lock');
            document.removeEventListener('keydown', onKey);
            mq.removeEventListener('change', onMq);
        };
    }, [open]);

    // a menu link: let the page scroll again before the anchor handler runs
    const pick = () => {
        getLenis()?.start();
        document.documentElement.classList.remove('menu-lock');
        setOpen(false);
    };

    return (
        <>
            <header className={`site-header on-hero${open ? ' menu-open' : ''}`} id="top" ref={headerRef}>
                <nav className="nav container" aria-label="Main">
                    <a href="#top" className="nav-logo" aria-label="Back to top" onClick={open ? pick : undefined}>
                        <img src={asset('/assets/profile_circle.png')} alt="" width={32} height={32} />
                        <span>Ysmael</span>
                    </a>
                    <button
                        ref={toggleRef}
                        className="menu-toggle"
                        aria-expanded={open}
                        aria-controls="mnav"
                        aria-label={open ? 'Close menu' : 'Open menu'}
                        onClick={() => setOpen(o => !o)}
                    >
                        <span></span><span></span>
                    </button>
                    <ul className="nav-links">
                        {LINKS.map(l => (
                            <li key={l.href}>
                                <a href={l.href} className={active === l.href ? 'active' : undefined}>{l.label}</a>
                            </li>
                        ))}
                        <li>
                            <a href="#contact" className={`nav-cta${active === '#contact' ? ' active' : ''}`}>Contact</a>
                        </li>
                    </ul>
                </nav>
            </header>

            <div className={`mnav${open ? ' open' : ''}`} id="mnav" aria-label="Menu" role="dialog" aria-modal="true"
                inert={!open}>
                <div className="mnav-glow" aria-hidden="true"></div>
                <p className="mnav-kicker"><span>Menu</span><span>{pad(MENU.length)} pages</span></p>
                <ul className="mnav-links">
                    {MENU.map((l, i) => (
                        <li key={l.href} style={{ '--i': i } as React.CSSProperties}>
                            <a href={l.href} onClick={pick} className={active === l.href ? 'active' : undefined}
                                aria-current={active === l.href ? 'location' : undefined}>
                                <span className="mnav-in">
                                    <small>{pad(i + 1)}</small>
                                    <b>{l.label}</b>
                                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>

                <div className="mnav-foot" style={{ '--i': MENU.length } as React.CSSProperties}>
                    <a className="mnav-mail" href={`mailto:${EMAIL}`}>{EMAIL}</a>
                    <ul className="mnav-socials">
                        <li><a href={SOCIALS.github} target="_blank" rel="noopener" aria-label="GitHub"><GitHubIcon size={20} /></a></li>
                        <li><a href={SOCIALS.linkedin} target="_blank" rel="noopener" aria-label="LinkedIn"><LinkedInIcon size={20} /></a></li>
                        <li><a href={SOCIALS.facebook} target="_blank" rel="noopener" aria-label="Facebook"><FacebookIcon size={20} /></a></li>
                        <li><a href={SOCIALS.instagram} target="_blank" rel="noopener" aria-label="Instagram"><InstagramIcon size={20} /></a></li>
                    </ul>
                </div>
            </div>
        </>
    );
}
