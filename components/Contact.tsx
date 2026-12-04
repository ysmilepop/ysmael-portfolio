'use client';

import { useState } from 'react';
import { asset, EMAIL, PHONE, SOCIALS } from '@/lib/site';
import { FacebookIcon, GitHubIcon, InstagramIcon, LinkedInIcon } from './Icons';

export default function Contact() {
    const [copyLabel, setCopyLabel] = useState('Copy email');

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
            <div className="contact-card reveal spotlight">
                <img src={asset('/assets/profile_circle.png')} alt="" className="contact-avatar" width={96} height={96} />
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
