'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import { setLenis, scrollToHash } from '@/lib/smooth';
import { prefersReducedMotion } from '@/lib/site';

// Smooth (inertial) scrolling for the whole page with Lenis. Lenis drives the
// native window scroll, so sticky scenes and scroll-linked animations follow it.
// Skipped when the visitor prefers reduced motion.
export default function SmoothScroll() {
    useEffect(() => {
        const lenis = prefersReducedMotion()
            ? null
            : new Lenis({ lerp: 0.085, wheelMultiplier: 1, touchMultiplier: 1.4, autoRaf: true });
        setLenis(lenis);

        // in-page links glide to their section
        const onClick = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
            const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
            if (!a) return;
            const hash = a.getAttribute('href') || '';
            if (scrollToHash(hash)) {
                e.preventDefault();
                history.replaceState(null, '', hash === '#top' ? location.pathname : hash);
            }
        };
        document.addEventListener('click', onClick);

        return () => {
            document.removeEventListener('click', onClick);
            lenis?.destroy();
            setLenis(null);
        };
    }, []);

    return null;
}
