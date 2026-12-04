'use client';

import { useEffect } from 'react';
import { hasFinePointer, prefersReducedMotion } from '@/lib/site';

// Page-wide effects on server-rendered markup:
// - fade/slide-in of .reveal elements as they enter the screen (once)
// - spotlight border that follows the cursor on .spotlight cards
export default function PageEffects() {
    useEffect(() => {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        document.querySelectorAll<HTMLElement>('.reveal:not(.in)').forEach((el, i) => {
            el.style.transitionDelay = `${(i % 3) * 80}ms`;
            observer.observe(el);
        });

        const cleanups: (() => void)[] = [() => observer.disconnect()];
        if (hasFinePointer() && !prefersReducedMotion()) {
            document.querySelectorAll<HTMLElement>('.spotlight').forEach(el => {
                const move = (e: PointerEvent) => {
                    const r = el.getBoundingClientRect();
                    el.style.setProperty('--sx', `${e.clientX - r.left}px`);
                    el.style.setProperty('--sy', `${e.clientY - r.top}px`);
                };
                const leave = () => {
                    el.style.removeProperty('--sx');
                    el.style.removeProperty('--sy');
                };
                el.addEventListener('pointermove', move);
                el.addEventListener('pointerleave', leave);
                cleanups.push(() => {
                    el.removeEventListener('pointermove', move);
                    el.removeEventListener('pointerleave', leave);
                });
            });
        }
        return () => cleanups.forEach(fn => fn());
    }, []);

    return null;
}
