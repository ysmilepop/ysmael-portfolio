// One Lenis smooth-scroll instance shared by the whole page.
import type Lenis from 'lenis';
import { prefersReducedMotion } from './site';

let lenis: Lenis | null = null;

export const setLenis = (instance: Lenis | null) => { lenis = instance; };
export const getLenis = () => lenis;

const HEADER_OFFSET = 72;

// Sections can override where their anchor lands (e.g. the pinned About scene)
const anchorTargets = new Map<string, () => number>();
export const registerAnchor = (hash: string, getTop: () => number) => {
    anchorTargets.set(hash, getTop);
    return () => { anchorTargets.delete(hash); };
};

/** Smoothly scroll the page to a y position. */
export function scrollToY(top: number) {
    if (lenis) lenis.scrollTo(top, { duration: 1.4 });
    else window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

/** Scroll to an in-page anchor like "#projects". Returns false if there is no target. */
export function scrollToHash(hash: string) {
    if (hash === '#top' || hash === '#') { scrollToY(0); return true; }
    const custom = anchorTargets.get(hash);
    if (custom) { scrollToY(custom()); return true; }
    const el = document.querySelector<HTMLElement>(hash);
    if (!el) return false;
    scrollToY(el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET);
    return true;
}
