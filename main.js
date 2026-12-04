// Mobile menu
const toggle = document.getElementById('menu-toggle');
const menu = document.getElementById('menu');

function setMenu(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('click', e => {
    if (!menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

// Header border on scroll
const header = document.querySelector('.site-header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Reveal on scroll (once)
const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el, i) => {
    el.style.transitionDelay = `${(i % 3) * 80}ms`;
    revealObserver.observe(el);
});

// Highlight current section in nav
const navLinks = [...document.querySelectorAll('.nav-links a')];
const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
        }
    });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach(s => sectionObserver.observe(s));

// Copy email
const copyBtn = document.getElementById('copy-email');
copyBtn.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(copyBtn.dataset.email);
        copyBtn.textContent = 'Copied!';
    } catch {
        copyBtn.textContent = copyBtn.dataset.email;
    }
    setTimeout(() => { copyBtn.textContent = 'Copy email'; }, 2000);
});

document.getElementById('year').textContent = new Date().getFullYear();

/* =========================================================
   EFFECTS
   ========================================================= */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Text generate: reveal the hero heading word by word
(function textGenerate() {
    const h1 = document.querySelector('[data-generate]');
    if (!h1 || reduceMotion) return;
    let i = 0;
    const wrap = node => {
        [...node.childNodes].forEach(child => {
            if (child.nodeType === Node.TEXT_NODE) {
                const frag = document.createDocumentFragment();
                child.textContent.split(/(\s+)/).forEach(part => {
                    if (!part) return;
                    if (/^\s+$/.test(part)) { frag.append(part); return; }
                    const w = document.createElement('span');
                    w.className = 'tg-word';
                    w.textContent = part;
                    w.style.animationDelay = `${120 + i++ * 90}ms`;
                    frag.append(w);
                });
                child.replaceWith(frag);
            } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
                wrap(child);
            }
        });
    };
    wrap(h1);

    // keep one continuous gradient across the gradient words
    const grad = h1.querySelector('.grad');
    const syncGradient = () => {
        if (!grad) return;
        const g = grad.getBoundingClientRect();
        grad.querySelectorAll('.tg-word').forEach(w => {
            const r = w.getBoundingClientRect();
            w.style.setProperty('--gw', `${g.width}px`);
            w.style.setProperty('--gx', `${g.left - r.left}px`);
        });
    };
    syncGradient();
    window.addEventListener('resize', syncGradient);
    document.fonts && document.fonts.ready.then(syncGradient);
})();

if (finePointer && !reduceMotion) {
    // Hero spotlight follows the cursor
    const heroBg = document.querySelector('.hero-bg');
    if (heroBg) {
        window.addEventListener('pointermove', e => {
            const r = heroBg.getBoundingClientRect();
            if (e.clientY > r.bottom) return;
            heroBg.style.setProperty('--mx', `${e.clientX - r.left}px`);
            heroBg.style.setProperty('--my', `${e.clientY - r.top}px`);
        }, { passive: true });
    }

    // 3D tilt cards: tilt toward the cursor and lift inner layers
    const MAX_TILT = 12;
    document.querySelectorAll('[data-tilt]').forEach(card => {
        let frame = 0;
        card.addEventListener('pointerenter', () => {
            card.classList.add('is-tilting');
            card.style.transition = 'transform .12s ease-out, border-color .25s, box-shadow .25s';
        });
        card.addEventListener('pointermove', e => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width;
                const y = (e.clientY - r.top) / r.height;
                card.style.transform =
                    `perspective(1000px) rotateX(${(0.5 - y) * MAX_TILT}deg) rotateY(${(x - 0.5) * MAX_TILT}deg)`;
                card.style.setProperty('--gx', `${x * 100}%`);
                card.style.setProperty('--gy', `${y * 100}%`);
            });
        });
        card.addEventListener('pointerleave', () => {
            cancelAnimationFrame(frame);
            card.classList.remove('is-tilting');
            card.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1), border-color .25s, box-shadow .25s';
            card.style.transform = '';
        });
    });

    // Spotlight border on skill groups and contact card
    document.querySelectorAll('.spotlight').forEach(el => {
        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            el.style.setProperty('--sx', `${e.clientX - r.left}px`);
            el.style.setProperty('--sy', `${e.clientY - r.top}px`);
        });
        el.addEventListener('pointerleave', () => {
            el.style.removeProperty('--sx');
            el.style.removeProperty('--sy');
        });
    });
}

// Comet card: smooth (spring-like) tilt + glare on the hero photo
(function cometCard() {
    const card = document.querySelector('[data-comet]');
    if (!card || !finePointer || reduceMotion) return;
    const MAX = 12;
    const target = { rx: 0, ry: 0, gx: 50, gy: 50, go: 0 };
    const cur = { ...target };
    let running = false;

    const tick = () => {
        let moving = false;
        for (const k in cur) {
            const d = target[k] - cur[k];
            if (Math.abs(d) > 0.01) moving = true;
            cur[k] += d * 0.12;
        }
        card.style.setProperty('--rx', `${cur.rx}deg`);
        card.style.setProperty('--ry', `${cur.ry}deg`);
        card.style.setProperty('--cgx', `${cur.gx}%`);
        card.style.setProperty('--cgy', `${cur.gy}%`);
        card.style.setProperty('--go', cur.go.toFixed(3));
        running = moving;
        if (moving) requestAnimationFrame(tick);
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(tick); } };

    card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        target.rx = (0.5 - y) * MAX * 2;
        target.ry = (x - 0.5) * MAX * 2;
        target.gx = x * 100;
        target.gy = y * 100;
        target.go = 0.55;
        kick();
    });
    card.addEventListener('pointerleave', () => {
        Object.assign(target, { rx: 0, ry: 0, gx: 50, gy: 50, go: 0 });
        kick();
    });
})();

// Floating dock: appears after the hero, icons magnify near the cursor (desktop),
// collapses into an expandable button on small screens
(function floatingDock() {
    const dock = document.getElementById('dock');
    if (!dock) return;
    const list = document.getElementById('dock-list');
    const toggleBtn = document.getElementById('dock-toggle');
    const items = [...dock.querySelectorAll('.dock-item')];

    // show once the visitor scrolls past most of the hero
    const updateVisible = () => dock.classList.toggle('show', window.scrollY > window.innerHeight * 0.5);
    window.addEventListener('scroll', updateVisible, { passive: true });
    updateVisible();

    // mobile expand / collapse
    const setOpen = open => {
        dock.classList.toggle('open', open);
        toggleBtn.setAttribute('aria-expanded', String(open));
        toggleBtn.setAttribute('aria-label', open ? 'Close quick links' : 'Open quick links');
        [...list.children].forEach((li, i, all) => {
            li.style.transitionDelay = `${(open ? i : all.length - 1 - i) * 35}ms`;
        });
    };
    toggleBtn.addEventListener('click', () => setOpen(!dock.classList.contains('open')));
    items.forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('click', e => { if (!dock.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });

    // desktop magnification
    if (!finePointer || reduceMotion) return;
    const BASE = 40, MAX = 76, RANGE = 150;
    const size = items.map(() => BASE);
    const target = items.map(() => BASE);
    let mouseX = null, running = false;

    const tick = () => {
        let moving = false;
        items.forEach((el, i) => {
            const d = target[i] - size[i];
            if (Math.abs(d) > 0.1) moving = true;
            size[i] += d * 0.2;
            el.style.setProperty('--s', `${size[i].toFixed(2)}px`);
        });
        running = moving;
        if (moving) requestAnimationFrame(tick);
    };
    const update = () => {
        items.forEach((el, i) => {
            if (mouseX === null) { target[i] = BASE; return; }
            const r = el.getBoundingClientRect();
            const dist = Math.abs(mouseX - (r.left + r.width / 2));
            const t = Math.max(0, 1 - dist / RANGE);
            target[i] = BASE + (MAX - BASE) * (0.5 - Math.cos(t * Math.PI) / 2);
        });
        if (!running) { running = true; requestAnimationFrame(tick); }
    };
    list.addEventListener('pointermove', e => { mouseX = e.clientX; update(); });
    list.addEventListener('pointerleave', () => { mouseX = null; update(); });
})();

// Scroll-velocity marquee: drifts slowly, speeds up with scroll speed,
// and reverses direction when scrolling up
(function velocityMarquee() {
    const track = document.querySelector('.marquee-track');
    if (!track || reduceMotion) return;

    // two identical halves so the loop is seamless on wide screens
    [...track.children].forEach(el => track.append(el.cloneNode(true)));
    track.classList.add('js-driven');

    const BASE = 60;          // px per second at rest
    const BOOST = 0.9;        // how much scroll speed adds
    const MAX_SKEW = 8;       // degrees of lean at full speed
    let x = 0, dir = 1, velocity = 0, smooth = 0;
    let lastY = window.scrollY, lastT = performance.now();
    // loop distance = where the cloned half starts (includes the flex gap)
    const firstClone = track.children[track.children.length / 2];
    const measure = () => firstClone.offsetLeft - track.children[0].offsetLeft;
    let half = measure();

    window.addEventListener('resize', () => { half = measure(); });
    document.fonts && document.fonts.ready.then(() => { half = measure(); });

    const frame = now => {
        const dt = Math.min((now - lastT) / 1000, 0.05);
        lastT = now;

        const y = window.scrollY;
        velocity = dt > 0 ? (y - lastY) / dt : 0;   // px/s, + when scrolling down
        lastY = y;
        smooth += (velocity - smooth) * 0.12;

        if (Math.abs(smooth) > 20) dir = smooth > 0 ? 1 : -1;
        const speed = BASE + Math.abs(smooth) * BOOST;

        x -= dir * speed * dt;
        if (x <= -half) x += half;
        if (x > 0) x -= half;

        const skew = Math.max(-MAX_SKEW, Math.min(MAX_SKEW, -smooth / 250));
        track.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`;
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
})();

// Lamp effect: scroll-linked. The lamp opens as Skills scrolls up the screen
// and closes again when scrolling back, easing smoothly toward the scroll position.
(function lamp() {
    const el = document.getElementById("skills-lamp");
    if (!el || reduceMotion) return;
    let cur = 0, target = 0, running = false;

    const progress = () => {
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        // 0 when the lamp top reaches the bottom of the screen, 1 at 30% from the top
        const t = (vh - r.top) / (vh * 0.7);
        const c = Math.min(1, Math.max(0, t));
        return c * c * (3 - 2 * c); // smoothstep
    };
    const tick = () => {
        cur += (target - cur) * 0.14;
        if (Math.abs(target - cur) < 0.001) cur = target;
        el.style.setProperty("--p", cur.toFixed(4));
        running = cur !== target;
        if (running) requestAnimationFrame(tick);
    };
    const update = () => {
        target = progress();
        if (!running) { running = true; requestAnimationFrame(tick); }
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
})();
