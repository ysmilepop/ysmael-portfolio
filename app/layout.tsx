import type { Metadata, Viewport } from 'next';
import { Anton, Inter, Space_Grotesk } from 'next/font/google';
import 'lenis/dist/lenis.css';
import './globals.css';
import { asset } from '@/lib/site';

const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-inter' });
const grotesk = Space_Grotesk({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-grotesk' });
const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton' });

export const metadata: Metadata = {
    title: 'Ysmael Tanyag · Full-Stack Developer',
    description:
        'Portfolio of Ysmael L. Tanyag, a full-stack developer building web apps, mobile apps and developer tools with Laravel, Next.js, Flutter and more.',
    icons: { icon: asset('/assets/profile_circle.png') },
    openGraph: {
        title: 'Ysmael Tanyag · Full-Stack Developer',
        description: 'Web apps, mobile apps and developer tools. See my latest projects.',
        images: ['https://ysmilepop.github.io/Ysmael-Tanyag-Portfolio/assets/Profile_crop.jpg'],
        type: 'website',
    },
};

export const viewport: Viewport = {
    themeColor: '#0f0d15',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${inter.variable} ${grotesk.variable} ${anton.variable}`} suppressHydrationWarning>
            <head>
                {/* lets CSS hide hero parts until their load-in animation runs */}
                <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.classList.add("js")' }} />
            </head>
            <body>{children}</body>
        </html>
    );
}
