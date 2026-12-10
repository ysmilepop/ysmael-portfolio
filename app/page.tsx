import Header from '@/components/Header';
import Hero from '@/components/Hero';
import About from '@/components/About';
import Marquee from '@/components/Marquee';
import Projects from '@/components/Projects';
import Skills from '@/components/Skills';
import Contact from '@/components/Contact';
import Dock from '@/components/Dock';
import SmoothScroll from '@/components/SmoothScroll';
import PageEffects from '@/components/PageEffects';
import BlobCursor from '@/components/BlobCursor';

export default function Home() {
    return (
        <>
            <a className="skip-link" href="#projects">Skip to projects</a>
            <Header />
            <main>
                <Hero />
                <About />
                <Marquee />
                <Projects />
                <Skills />
                <Contact />
            </main>
            <footer className="footer container">
                <p>© {new Date().getFullYear()} Ysmael L. Tanyag</p>
                <a href="#top">Back to top ↑</a>
            </footer>
            <Dock />
            <SmoothScroll />
            <PageEffects />
            <BlobCursor />
        </>
    );
}
