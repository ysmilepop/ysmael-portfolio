'use client';

import { useEffect, useRef, useState } from 'react';
import { asset, clamp01, easeInOut, EMAIL, lerp, PHONE, prefersReducedMotion, SOCIALS } from '@/lib/site';
import { FacebookIcon, GitHubIcon, InstagramIcon, LinkedInIcon } from './Icons';

// Contact: the card opens like an iris from a circle around the avatar to
// the full card as it scrolls up the screen, and its lines rise in one after
// another. Scrolling back up closes it again.
export default function Contact() {
    const [copyLabel, setCopyLabel] = useState('Copy email');
    const cardRef = useRef<HTMLDivElement>(null);
    const avatarRef = useRef<HTMLImageElement>(null);

    useEffect(() => {
        const card = cardRef.current!;
        const avatar = avatarRef.current!;
        if (prefersReducedMotion()) return;
        const parts = [...card.querySelectorAll<HTMLElement>(':scope > :not(.contact-avatar)')];
        let ticking = false;

        const update = () => {
            ticking = false;
            const vh = window.innerHeight;
            const r = card.getBoundingClientRect();
            // 0 when the card's top enters the bottom of the screen; 1 once it's ~30% up
            const p = clamp01((vh * 0.98 - r.top) / (vh * 0.68));
            const open = easeInOut(clamp01(p / 0.7));

            // iris centred on the avatar, growing until it covers the farthest corner
            const cx = r.width / 2;
            const cy = avatar.offsetTop + avatar.offsetHeight / 2;
            const full = Math.hypot(Math.max(cx, r.width - cx), Math.max(cy, r.height - cy));
            const start = avatar.offsetWidth / 2 + 10;
            card.style.clipPath = open >= 1 ? 'none' : `circle(${lerp(start, full, open).toFixed(1)}px at ${cx}px ${cy}px)`;
            avatar.style.transform = `scale(${lerp(1.25, 1, open).toFixed(3)})`;

            // lines rise in, staggered
            parts.forEach((el, i) => {
                const t = easeInOut(clamp01((p - 0.3 - i * 0.07) / 0.3));
                el.style.opacity = t.toFixed(3);
                el.style.transform = t >= 1 ? '' : `translateY(${((1 - t) * 26).toFixed(1)}px)`;
            });
        };
        const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        update();
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            card.style.clipPath = '';
            avatar.style.transform = '';
            parts.forEach(el => { el.style.opacity = ''; el.style.transform = ''; });
        };
    }, []);

    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(EMAIL);
            setCopyLabel('Copied!');
        } catch {
            setCopyLabel(EMAIL);
        }
        setTimeout(() => setCopyLabel('Copy email'), 2000);
    };

    return (
        <section id="contact" className="section container" aria-labelledby="contact-title">
            <div className="contact-card spotlight" ref={cardRef}>
                <img src={asset('/assets/profile_circle.png')} alt="" className="contact-avatar" width={96} height={96}
                    ref={avatarRef} />
                <p className="kicker">04 / Contact</p>
                <h2 id="contact-title">Let&apos;s build something.</h2>
                <p className="section-sub">Have a project, a role or just a question? My inbox is open.</p>

                <div className="contact-actions">
                    <a className="btn btn-primary" href={`mailto:${EMAIL}`}>{EMAIL}</a>
                    <button className="btn btn-ghost" type="button" onClick={copyEmail}>{copyLabel}</button>
                    <a className="btn btn-ghost" href={PHONE.href}>{PHONE.label}</a>
                </div>

                <ul className="socials">
                    <li><a href={SOCIALS.linkedin} target="_blank" rel="noopener" aria-label="LinkedIn"><LinkedInIcon size={22} /></a></li>
                    <li><a href={SOCIALS.github} target="_blank" rel="noopener" aria-label="GitHub"><GitHubIcon size={22} /></a></li>
                    <li><a href={SOCIALS.facebook} target="_blank" rel="noopener" aria-label="Facebook"><FacebookIcon size={22} /></a></li>
                    <li><a href={SOCIALS.instagram} target="_blank" rel="noopener" aria-label="Instagram"><InstagramIcon size={22} /></a></li>
                </ul>
            </div>
        </section>
    );
}
