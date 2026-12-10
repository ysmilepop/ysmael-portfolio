'use client';

import { useEffect, useRef } from 'react';
import type { Project } from '@/lib/projects';
import { asset, hasFinePointer, prefersReducedMotion } from '@/lib/site';

const MAX_TILT = 12;

// 3D tilt: the card leans toward the cursor and its inner layers lift
function useTilt(ref: React.RefObject<HTMLElement | null>) {
    useEffect(() => {
        const card = ref.current;
        if (!card || !hasFinePointer() || prefersReducedMotion()) return;
        let frame = 0;
        const enter = () => {
            card.classList.add('is-tilting');
            card.style.transition = 'transform .12s ease-out, border-color .25s, box-shadow .25s';
        };
        const move = (e: PointerEvent) => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width;
                const y = (e.clientY - r.top) / r.height;
                card.style.transform = `perspective(1000px) rotateX(${(0.5 - y) * MAX_TILT}deg) rotateY(${(x - 0.5) * MAX_TILT}deg)`;
                card.style.setProperty('--gx', `${x * 100}%`);
                card.style.setProperty('--gy', `${y * 100}%`);
            });
        };
        const leave = () => {
            cancelAnimationFrame(frame);
            card.classList.remove('is-tilting');
            card.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1), border-color .25s, box-shadow .25s';
            card.style.transform = '';
        };
        card.addEventListener('pointerenter', enter);
        card.addEventListener('pointermove', move);
        card.addEventListener('pointerleave', leave);
        return () => {
            cancelAnimationFrame(frame);
            card.removeEventListener('pointerenter', enter);
            card.removeEventListener('pointermove', move);
            card.removeEventListener('pointerleave', leave);
        };
    }, [ref]);
}

function CoverIcon({ icon }: { icon: 'shield' | 'car' }) {
    return (
        <svg viewBox="0 0 64 64" width="72" height="72" fill="none" stroke="currentColor" strokeWidth="3"
            strokeLinecap="round" strokeLinejoin="round">
            {icon === 'shield' ? (
                <>
                    <path d="M32 6 10 14v16c0 14 9.5 24 22 28 12.5-4 22-14 22-28V14L32 6Z" />
                    <path d="m22 32 7 7 13-14" />
                </>
            ) : (
                <>
                    <path d="M8 40v-8l6-12h28l10 12h4v8h-6" />
                    <path d="M22 40h20" />
                    <circle cx="16" cy="42" r="5" />
                    <circle cx="48" cy="42" r="5" />
                    <path d="M16 32h34" />
                </>
            )}
        </svg>
    );
}

export function CardMeta({ project }: { project: Project }) {
    return (
        <>
            {project.isNew && <span className="badge badge-new">New</span>}
            <span>{project.role}</span>
        </>
    );
}

export default function ProjectCard({ project, revealed = false }: { project: Project; revealed?: boolean }) {
    const ref = useRef<HTMLElement>(null);
    useTilt(ref);

    const { cover } = project;
    const content = (
        <>
            <div className={`card-cover ${cover.className}`} aria-hidden={cover.icon ? true : undefined}>
                {cover.icon ? <CoverIcon icon={cover.icon} /> : <img src={asset(cover.image!)} alt={cover.alt} loading="lazy" decoding="async" />}
            </div>
            <div className="card-body">
                <div className="card-meta"><CardMeta project={project} /></div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <ul className="chips">{project.chips.map(c => <li key={c}>{c}</li>)}</ul>
                <span className={`card-link${project.href ? '' : ' muted'}`}>{project.linkText}</span>
            </div>
        </>
    );

    const className = `card reveal${revealed ? ' in' : ''}${project.href ? ' card-linked' : ''}`;
    return project.href ? (
        <a ref={ref as React.RefObject<HTMLAnchorElement>} data-tilt className={className} href={project.href}
            target="_blank" rel="noopener">
            {content}
        </a>
    ) : (
        <article ref={ref} data-tilt className={className}>{content}</article>
    );
}
