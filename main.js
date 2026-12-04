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

if (finePointer && !reduceMotion) {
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

/* =========================================================
   HERO + ABOUT
   ========================================================= */
const clamp01 = v => Math.min(1, Math.max(0, v));
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

// Hero: grey backdrop, silhouette and a full-width name. On scroll the hero
// drifts up slower than the page, the photo slower still, a shade darkens it
// and the About section slides up over it.
(function heroScene() {
    const hero = document.getElementById('hero');
    if (!hero) return;
    const media = hero.querySelector('.hero-media');
    const shade = hero.querySelector('.hero-shade');
    const name = hero.querySelector('.hero-name');
    const clock = hero.querySelector('[data-clock]');

    // size the name so it spans the full width
    function fitName() {
        name.style.fontSize = '100px';
        const w = name.scrollWidth;
        const target = hero.clientWidth - (window.innerWidth < 768 ? 28 : 20);
        name.style.fontSize = Math.floor(100 * target / w) + 'px';
    }

    // live local time in the Philippines
    if (clock) {
        const fmt = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        const tick = () => { clock.textContent = fmt.format(new Date()); };
        tick();
        setInterval(tick, 1000);
    }

    // header is see-through while it sits on the hero
    const updateHeader = () => header.classList.toggle('on-hero', window.scrollY < hero.offsetHeight - 80);

    let ticking = false;
    function update() {
        ticking = false;
        updateHeader();
        if (reduceMotion) return;
        const h = hero.offsetHeight;
        const y = Math.min(window.scrollY, h * 1.2);
        hero.style.transform = `translate3d(0, ${y * 0.15}px, 0)`;
        media.style.transform = `translate3d(0, ${-7 + 7 * clamp01(y / h)}%, 0)`;
        shade.style.opacity = (clamp01(y / (h * 1.25)) * 0.75).toFixed(3);
    }

    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    let t;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { fitName(); update(); }, 120); });

    const ready = document.fonts ? document.fonts.ready : Promise.resolve();
    ready.then(() => {
        fitName();
        update();
        requestAnimationFrame(() => hero.classList.add('loaded'));
    });
    update();
})();

// About scene (desktop): pinned; the colour portrait settles into a framed
// card, corner brackets close in, and the About words light up with scroll
(function aboutScene() {
    const intro = document.querySelector('.intro');
    if (!intro) return;
    const photo = document.getElementById('intro-photo');
    const about = document.getElementById('about-text');
    const copy = about.querySelector('[data-words]');

    // split About copy into words (still readable as normal text)
    copy.innerHTML = copy.textContent.trim().split(/\s+/).map(w => '<span class="w">' + w + '</span>').join(' ');
    const words = [...copy.querySelectorAll('.w')];
    const lightWords = q => {
        const n = words.length;
        words.forEach((w, i) => { w.style.opacity = (0.18 + 0.82 * clamp01(q * n - i)).toFixed(3); });
    };

    let pinned = false, vw = 0, vh = 0, start = null, end = null, ticking = false;

    function layout() {
        vw = window.innerWidth;
        vh = window.innerHeight;
        pinned = vw >= 900 && vh >= 560 && !reduceMotion;
        intro.classList.toggle('pinned', pinned);
        [photo, about].forEach(el => el.removeAttribute('style'));

        if (pinned) {
            const aboutRight = 32 + Math.min(560, vw * 0.4);
            const cw = Math.max(220, Math.min(vw * 0.24, vh * 0.42));
            const ch = cw * 1.18;
            const cx = Math.max(vw * 0.56, aboutRight + cw / 2 + 70);
            end = { x: cx - cw / 2, y: vh * 0.5 - ch / 2 + 16, w: cw, h: ch };
            const sw = cw * 1.5, sh = ch * 1.5;
            start = { x: cx - sw / 2, y: vh * 0.5 - sh / 2 + 90, w: sw, h: sh };
        }
        update();
    }

    function update() {
        ticking = false;
        if (!pinned) {
            // stacked layout: light the About words as the paragraph scrolls up
            const r = copy.getBoundingClientRect();
            lightWords(reduceMotion ? 1 : clamp01((vh * 0.85 - r.top) / (vh * 0.55)));
            return;
        }
        const r = intro.getBoundingClientRect();
        // starts while the section is still sliding up over the hero
        const p = clamp01((vh - r.top) / (r.height));

        // 1) portrait settles from large to a framed card
        const a = easeInOut(clamp01((p - 0.08) / 0.34));
        photo.style.left = lerp(start.x, end.x, a) + 'px';
        photo.style.top = lerp(start.y, end.y, a) + 'px';
        photo.style.width = lerp(start.w, end.w, a) + 'px';
        photo.style.height = lerp(start.h, end.h, a) + 'px';
        photo.style.setProperty('--fade', (1 - a) * 32 + '%');

        // 2) corner brackets close in around the card
        const f = clamp01((p - 0.32) / 0.12);
        photo.style.setProperty('--f', f);
        photo.style.setProperty('--o', 14 + 46 * (1 - f) + 'px');

        // 3) About fades in, then its words light up with scroll
        const ab = clamp01((p - 0.3) / 0.1);
        about.style.opacity = ab;
        about.style.transform = 'translateY(' + (1 - ab) * 30 + 'px)';
        lightWords(clamp01((p - 0.4) / 0.42));
    }

    const onAboutScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onAboutScroll, { passive: true });
    let resizeT;
    window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(layout, 120); });

    // "About" links jump to the point where the About text is showing
    document.querySelectorAll('a[href="#about"], a[href="#about-text"]').forEach(link => {
        link.addEventListener('click', e => {
            if (!pinned) return;
            e.preventDefault();
            const top = intro.offsetTop + intro.offsetHeight * 0.75 - vh;
            window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
        });
    });

    layout();
})();

// Projects scroll scene (desktop): pinned, with a rotating number wheel,
// the active project's details and its 3D tilt card. Phones keep the grid.
(function projectScene() {
    const section = document.getElementById('projects');
    const grid = section && section.querySelector('.project-grid');
    if (!grid) return;
    const cards = [...grid.querySelectorAll('.card')];
    const N = cards.length;
    if (N < 2) return;
    const pad = n => String(n).padStart(2, '0');

    // read each project's details from its card
    const data = cards.map(card => {
        const metaEl = card.querySelector('.card-meta');
        const linkEl = card.querySelector('.card-link');
        return {
            title: card.querySelector('h3').textContent.trim(),
            metaHTML: metaEl ? metaEl.innerHTML : '',
            desc: card.querySelector('.card-body > p').textContent.trim().replace(/\s+/g, ' '),
            chips: [...card.querySelectorAll('.chips li')].map(li => li.textContent.trim()),
            href: card.tagName === 'A' ? card.getAttribute('href') : null,
            linkText: linkEl ? linkEl.textContent.trim() : ''
        };
    });

    // build the scene
    const scene = document.createElement('div');
    scene.className = 'pscene';
    scene.innerHTML = `
        <div class="pscene-pin">
            <div class="pscene-head" aria-hidden="true">
                <p class="kicker">02 / Work</p>
                <p>Projects, latest first.</p>
            </div>
            <div class="pscene-wheel">
                <div class="wheel-ring"></div>
                <div class="wheel-center"></div>
            </div>
            <div class="pscene-info" aria-live="polite">
                <p class="pscene-step"></p>
                <h3 class="pscene-title"></h3>
                <p class="pscene-meta"></p>
                <p class="pscene-desc"></p>
                <ul class="chips"></ul>
                <a class="pscene-link"></a>
            </div>
            <div class="pscene-stage">
                <span class="pscene-count"></span>
            </div>
        </div>`;
    grid.after(scene);

    const ring = scene.querySelector('.wheel-ring');
    const center = scene.querySelector('.wheel-center');
    const info = scene.querySelector('.pscene-info');
    const stage = scene.querySelector('.pscene-stage');
    const count = scene.querySelector('.pscene-count');

    const items = data.map((d, i) => {
        const item = document.createElement('div');
        item.className = 'wheel-item';
        item.innerHTML = `<span class="wheel-node"></span><button class="wheel-num" type="button" aria-label="Show project ${i + 1}: ${d.title}">${pad(i + 1)}</button>`;
        item.querySelector('button').addEventListener('click', () => scrollToIndex(i));
        center.appendChild(item);
        return item;
    });

    const slots = cards.map(card => {
        const slot = document.createElement('div');
        slot.className = 'pslot';
        return slot;
    });

    let on = false, mobile = false, vh = 0, R = 0, stepPx = 0, active = -1, ticking = false;
    let STEP_DEG = 17;

    function enable() {
        if (on) return;
        on = true;
        section.classList.add('pscene-on');
        cards.forEach((card, i) => {
            card.classList.add('in');
            slots[i].appendChild(card);
            stage.appendChild(slots[i]);
        });
        active = -1;
    }

    function disable() {
        if (!on) return;
        on = false;
        section.classList.remove('pscene-on');
        cards.forEach(card => {
            card.style.transform = '';
            grid.appendChild(card);
        });
        slots.forEach(s => s.remove());
        scene.style.height = '';
        scene.classList.toggle('mobile', false);
    }

    function layout() {
        vh = document.documentElement.clientHeight;
        const vw = document.documentElement.clientWidth;
        const want = vh >= 480 && !reduceMotion;
        want ? enable() : disable();
        if (!on) return;
        mobile = vw < 900;
        scene.classList.toggle('mobile', mobile);
        stepPx = vh * (mobile ? 0.6 : 0.75);
        scene.style.height = vh + (N - 1) * stepPx + 'px';
        let cx, cy;
        if (mobile) {
            // arc across the top: circle centre far above, lowest point just under the header
            R = vw * 1.15;
            STEP_DEG = 15;
            const arcY = 112;
            cx = vw / 2;
            cy = arcY - R;
        } else {
            // arc on the left: circle centre far to the left, right edge in view
            R = vh * 0.85;
            STEP_DEG = 17;
            const edgeX = Math.min(300, vw * 0.2);
            cx = edgeX - R;
            cy = vh / 2;
        }
        ring.style.width = ring.style.height = R * 2 + 'px';
        ring.style.left = cx - R + 'px';
        ring.style.top = cy - R + 'px';
        center.style.left = cx + 'px';
        center.style.top = cy + 'px';
        update();
    }

    function setActive(i) {
        if (i === active) return;
        const first = active === -1;
        active = i;
        slots.forEach((s, k) => {
            s.classList.toggle('is-active', k === i);
            s.classList.toggle('is-prev', k < i);
            s.inert = k !== i;
        });
        items.forEach((it, k) => it.classList.toggle('active', k === i));
        count.innerHTML = `<b>${pad(i + 1)}</b> / ${pad(N)}`;

        const fill = () => {
            const d = data[i];
            info.querySelector('.pscene-step').textContent = `Project ${pad(i + 1)}`;
            info.querySelector('.pscene-title').textContent = d.title;
            info.querySelector('.pscene-meta').innerHTML = d.metaHTML;
            info.querySelector('.pscene-desc').textContent = d.desc;
            info.querySelector('.chips').innerHTML = d.chips.map(c => `<li>${c}</li>`).join('');
            const link = info.querySelector('.pscene-link');
            link.textContent = d.linkText;
            link.classList.toggle('muted', !d.href);
            if (d.href) {
                link.href = d.href;
                link.target = '_blank';
                link.rel = 'noopener';
                link.removeAttribute('tabindex');
            } else {
                link.removeAttribute('href');
                link.removeAttribute('target');
            }
            info.classList.remove('swapping');
        };
        if (first) { fill(); return; }
        info.classList.add('swapping');
        clearTimeout(setActive.t);
        setActive.t = setTimeout(fill, 260);
    }

    function update() {
        ticking = false;
        if (!on) return;
        const r = scene.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / (scene.offsetHeight - vh)));
        const f = p * (N - 1);
        items.forEach((it, i) => {
            const d = i - f;
            it.style.transform = mobile
                ? `rotate(${90 + d * STEP_DEG}deg) translateX(${R}px) rotate(-90deg) translateX(-50%)`
                : `rotate(${d * STEP_DEG}deg) translateX(${R}px) translateY(-50%)`;
            it.style.opacity = Math.max(0, 1 - Math.abs(d) * 0.28).toFixed(3);
        });
        setActive(Math.round(f));
    }

    function scrollToIndex(i) {
        const top = scene.getBoundingClientRect().top + window.scrollY + i * stepPx + 2;
        window.scrollTo({ top, behavior: 'smooth' });
    }

    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    let t;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(layout, 120); });
    layout();
})();
