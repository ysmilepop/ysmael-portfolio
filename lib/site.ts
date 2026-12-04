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
