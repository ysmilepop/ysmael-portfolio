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
