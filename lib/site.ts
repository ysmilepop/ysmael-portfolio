// Shared helpers and site data

/** Prefix a public file path with the GitHub Pages base path. */
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${path}`;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hasFinePointer = () =>
    typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export const EMAIL = 'ysmll.tanyag@gmail.com';
export const PHONE = { href: 'tel:+639632583343', label: '0963 258 3343' };

export const SOCIALS = {
    github: 'https://github.com/ysmilepop',
    linkedin: 'https://www.linkedin.com/in/ysmael-tanyag-529b69348/',
    facebook: 'https://www.facebook.com/ysmael.tanyag',
    instagram: 'https://www.instagram.com/_smiletanyag/',
};

/** Calls `cb` after a real resize. On touch phones the browser also reports a
 *  resize each time the address bar hides or shows (same width, height changes
 *  by a toolbar's worth). Rebuilding scroll scenes for that makes the page jump
 *  mid-scroll, so those are ignored there. Returns a cleanup function. */
export function onRealResize(cb: () => void): () => void {
    let w = window.innerWidth, h = window.innerHeight, t = 0;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const handler = () => {
        clearTimeout(t);
        t = window.setTimeout(() => {
            const nw = window.innerWidth, nh = window.innerHeight;
            if (touch && nw === w && Math.abs(nh - h) < 160) return;
            w = nw; h = nh;
            cb();
        }, 120);
    };
    window.addEventListener('resize', handler);
    return () => { clearTimeout(t); window.removeEventListener('resize', handler); };
}
