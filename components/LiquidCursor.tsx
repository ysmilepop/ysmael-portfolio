'use client';

import { useEffect, useRef, useState } from 'react';
import { hasFinePointer, prefersReducedMotion } from '@/lib/site';

// Liquid cursor for the Projects scene (replaces the mouse pointer there):
// a white dot that grows over text, at the head of a small WebGL fluid simulation
// (the classic "stable fluids" steps: advect, curl/vorticity, divergence,
// pressure solve, gradient subtract; the approach behind React Bits' Splash
// Cursor) stirred by the mouse, leaving a trail of white ink. The canvas
// blends with "difference", so white text under the ink turns black. The dot is
// drawn in the same layer as the ink (two inverting layers would cancel out).
// Cheap by design: low-res simulation, and it stops entirely a moment after
// the mouse stops, so reading or scrolling costs nothing.

const SIM_RES = 112;
const DYE_RES = 640;
const ITERATIONS = 14;
const DENSITY_FADE = 2.4;     // how fast the ink fades
const VELOCITY_FADE = 3.2;    // how fast the motion settles
const PRESSURE_KEEP = 0.8;
const CURL = 4;              // swirl
const SPLAT_RADIUS = 0.0011;
const SPLAT_FORCE = 2600;
const INK = 0.006;              // ink per px of mouse travel (capped per frame)
const IDLE_MS = 3200;
const DOT = 7;                // px radius, roaming
const LINK = 24;              // over links / buttons
const TEXT = 40;              // over letters
const LINK_SEL = 'a, button, [role="button"]';

const VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
uniform vec2 texelSize;
out vec2 vUv; out vec2 vL; out vec2 vR; out vec2 vT; out vec2 vB;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0); vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y); vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB;
out vec4 outColor;
`;
const FRAG = {
    clear: `uniform sampler2D uTexture; uniform float value;
void main() { outColor = value * texture(uTexture, vUv); }`,
    splat: `uniform sampler2D uTarget; uniform float aspectRatio; uniform vec3 color; uniform vec2 point; uniform float radius;
void main() {
  vec2 p = vUv - point; p.x *= aspectRatio;
  vec3 s = exp(-dot(p, p) / radius) * color;
  outColor = vec4(texture(uTarget, vUv).xyz + s, 1.0);
}`,
    advect: `uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 simTexel; uniform float dt; uniform float dissipation;
void main() {
  vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * simTexel;
  outColor = texture(uSource, coord) / (1.0 + dissipation * dt);
}`,
    divergence: `uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).x; float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y; float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
  outColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`,
    curl: `uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).y; float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x; float B = texture(uVelocity, vB).x;
  outColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`,
    vorticity: `uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
void main() {
  float L = texture(uCurl, vL).x; float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x; float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C; force.y *= -1.0;
  vec2 v = texture(uVelocity, vUv).xy + force * dt;
  outColor = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
}`,
    pressure: `uniform sampler2D uPressure; uniform sampler2D uDivergence;
void main() {
  float L = texture(uPressure, vL).x; float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x; float B = texture(uPressure, vB).x;
  float d = texture(uDivergence, vUv).x;
  outColor = vec4((L + R + B + T - d) * 0.25, 0.0, 0.0, 1.0);
}`,
    gradient: `uniform sampler2D uPressure; uniform sampler2D uVelocity;
void main() {
  float L = texture(uPressure, vL).x; float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x; float B = texture(uPressure, vB).x;
  vec2 v = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
  outColor = vec4(v, 0.0, 1.0);
}`,
    // white ink with a soft but defined liquid edge (premultiplied alpha)
    display: `uniform sampler2D uTexture; uniform vec2 uPoint; uniform vec2 uRes; uniform float uDot;
void main() {
  vec3 d = texture(uTexture, vUv).rgb;
  float a = smoothstep(0.1, 0.32, max(d.r, max(d.g, d.b)));
  float dist = length((vUv - uPoint) * uRes);
  a = max(a, 1.0 - smoothstep(uDot - 1.0, uDot + 1.0, dist));
  outColor = vec4(vec3(a), a);
}`,
};

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type FBO = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number; tx: number; ty: number };
type Double = { read: FBO; write: FBO; swap: () => void };

export default function LiquidCursor() {
    const [on, setOn] = useState(false);
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => { setOn(hasFinePointer() && !prefersReducedMotion()); }, []);

    useEffect(() => {
        if (!on) return;
        const canvas = ref.current!;
        const host = canvas.parentElement!;
        const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
        if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;

        // --- programs ---
        const shader = (type: number, src: string) => {
            const s = gl.createShader(type)!;
            gl.shaderSource(s, src);
            gl.compileShader(s);
            return s;
        };
        const vert = shader(gl.VERTEX_SHADER, VERT);
        const progs: Record<keyof typeof FRAG, Prog> = {} as never;
        for (const [name, src] of Object.entries(FRAG) as [keyof typeof FRAG, string][]) {
            const p = gl.createProgram()!;
            gl.attachShader(p, vert);
            gl.attachShader(p, shader(gl.FRAGMENT_SHADER, HEAD + src));
            gl.bindAttribLocation(p, 0, 'aPosition');
            gl.linkProgram(p);
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
            const u: Prog['u'] = {};
            const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
            for (let i = 0; i < n; i++) {
                const info = gl.getActiveUniform(p, i)!;
                u[info.name] = gl.getUniformLocation(p, info.name);
            }
            progs[name] = { p, u };
        }

        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        // --- render targets ---
        const textures: WebGLTexture[] = [];
        const fbos: WebGLFramebuffer[] = [];
        const makeFBO = (w: number, h: number, internal: number, format: number): FBO => {
            const tex = gl.createTexture()!;
            textures.push(tex);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.HALF_FLOAT, null);
            const fbo = gl.createFramebuffer()!;
            fbos.push(fbo);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
            gl.viewport(0, 0, w, h);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            return { tex, fbo, w, h, tx: 1 / w, ty: 1 / h };
        };
        const makeDouble = (w: number, h: number, internal: number, format: number): Double => {
            const d = { read: makeFBO(w, h, internal, format), write: makeFBO(w, h, internal, format), swap: () => { const t = d.read; d.read = d.write; d.write = t; } };
            return d;
        };
        const res = (r: number) => {
            const aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
            const big = Math.round(r * Math.max(aspect, 1 / aspect)), small = Math.round(r);
            return aspect >= 1 ? [big, small] : [small, big];
        };

        let dye: Double, vel: Double, pressure: Double, divergence: FBO, curl: FBO;
        const freeTargets = () => {
            textures.splice(0).forEach(t => gl.deleteTexture(t));
            fbos.splice(0).forEach(f => gl.deleteFramebuffer(f));
        };
        const size = () => {
            canvas.width = Math.max(1, host.clientWidth);
            canvas.height = Math.max(1, host.clientHeight);
            freeTargets();
            const [sw, sh] = res(SIM_RES), [dw, dh] = res(DYE_RES);
            dye = makeDouble(dw, dh, gl.RGBA16F, gl.RGBA);
            vel = makeDouble(sw, sh, gl.RG16F, gl.RG);
            pressure = makeDouble(sw, sh, gl.R16F, gl.RED);
            divergence = makeFBO(sw, sh, gl.R16F, gl.RED);
            curl = makeFBO(sw, sh, gl.R16F, gl.RED);
        };

        const use = (pr: Prog, texel: [number, number]) => {
            gl.useProgram(pr.p);
            gl.uniform2f(pr.u.texelSize, texel[0], texel[1]);
            return pr.u;
        };
        const blit = (target: FBO | null) => {
            if (target) { gl.viewport(0, 0, target.w, target.h); gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo); }
            else { gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        const bind = (unit: number, tex: WebGLTexture) => {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            return unit;
        };

        const splat = (x: number, y: number, dx: number, dy: number, ink: number) => {
            const aspect = canvas.width / canvas.height;
            const r = SPLAT_RADIUS * (aspect > 1 ? aspect : 1);
            let u = use(progs.splat, [vel.read.tx, vel.read.ty]);
            gl.uniform1i(u.uTarget, bind(0, vel.read.tex));
            gl.uniform1f(u.aspectRatio, aspect);
            gl.uniform2f(u.point, x, y);
            gl.uniform3f(u.color, dx, dy, 0);
            gl.uniform1f(u.radius, r);
            blit(vel.write); vel.swap();
            u = use(progs.splat, [dye.read.tx, dye.read.ty]);
            gl.uniform1i(u.uTarget, bind(0, dye.read.tex));
            gl.uniform1f(u.aspectRatio, aspect);
            gl.uniform2f(u.point, x, y);
            gl.uniform3f(u.color, ink, ink, ink);
            gl.uniform1f(u.radius, r);
            blit(dye.write); dye.swap();
        };

        const step = (dt: number) => {
            const t: [number, number] = [vel.read.tx, vel.read.ty];
            let u = use(progs.curl, t);
            gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
            blit(curl);

            u = use(progs.vorticity, t);
            gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
            gl.uniform1i(u.uCurl, bind(1, curl.tex));
            gl.uniform1f(u.curl, CURL);
            gl.uniform1f(u.dt, dt);
            blit(vel.write); vel.swap();

            u = use(progs.divergence, t);
            gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
            blit(divergence);

            u = use(progs.clear, t);
            gl.uniform1i(u.uTexture, bind(0, pressure.read.tex));
            gl.uniform1f(u.value, PRESSURE_KEEP);
            blit(pressure.write); pressure.swap();

            u = use(progs.pressure, t);
            gl.uniform1i(u.uDivergence, bind(0, divergence.tex));
            for (let i = 0; i < ITERATIONS; i++) {
                gl.uniform1i(u.uPressure, bind(1, pressure.read.tex));
                blit(pressure.write); pressure.swap();
            }

            u = use(progs.gradient, t);
            gl.uniform1i(u.uPressure, bind(0, pressure.read.tex));
            gl.uniform1i(u.uVelocity, bind(1, vel.read.tex));
            blit(vel.write); vel.swap();

            u = use(progs.advect, t);
            gl.uniform2f(u.simTexel, vel.read.tx, vel.read.ty);
            gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
            gl.uniform1i(u.uSource, bind(0, vel.read.tex));
            gl.uniform1f(u.dt, dt);
            gl.uniform1f(u.dissipation, VELOCITY_FADE);
            blit(vel.write); vel.swap();

            u = use(progs.advect, [dye.read.tx, dye.read.ty]);
            gl.uniform2f(u.simTexel, vel.read.tx, vel.read.ty);
            gl.uniform1i(u.uVelocity, bind(0, vel.read.tex));
            gl.uniform1i(u.uSource, bind(1, dye.read.tex));
            gl.uniform1f(u.dissipation, DENSITY_FADE);
            blit(dye.write); dye.swap();
        };

        const show = () => {
            const u = use(progs.display, [1 / canvas.width, 1 / canvas.height]);
            gl.uniform1i(u.uTexture, bind(0, dye.read.tex));
            gl.uniform2f(u.uPoint, dx0, dy0);
            gl.uniform2f(u.uRes, canvas.width, canvas.height);
            gl.uniform1f(u.uDot, inside ? dotR : 0);
            blit(null);
        };

        // --- what's under the pointer: letters (not just an element's box), links ---
        const range = document.createRange();
        type CaretDoc = Document & {
            caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null;
            caretRangeFromPoint?: (x: number, y: number) => Range | null;
        };
        const overText = (x: number, y: number) => {
            const d = document as CaretDoc;
            const node = d.caretPositionFromPoint ? d.caretPositionFromPoint(x, y)?.offsetNode : d.caretRangeFromPoint?.(x, y)?.startContainer;
            if (!node || node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) return false;
            range.selectNodeContents(node);
            for (const r of range.getClientRects()) {
                if (x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 2 && y <= r.bottom + 2) return true;
            }
            return false;
        };
        const lookUnder = () => {
            const t = document.elementFromPoint(cx, cy);
            goal = !t || !host.contains(t) ? DOT : t.closest(LINK_SEL) ? LINK : overText(cx, cy) ? TEXT : DOT;
        };

        // --- input: splat along the mouse's path while it moves over the scene ---
        let px = 0, py = 0, mx = 0, my = 0, moved = false, has = false, lastInput = -1e9;
        let cx = 0, cy = 0;                     // pointer, client px
        let dx0 = -1, dy0 = -1;                 // drawn dot centre, uv
        let dotR = 0, goal = DOT, inside = false, pressed = false;
        const onMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            cx = e.clientX; cy = e.clientY;
            const r = canvas.getBoundingClientRect();
            const x = (cx - r.left) / r.width, y = 1 - (cy - r.top) / r.height;
            const nowIn = visible && x >= 0 && x <= 1 && y >= 0 && y <= 1;
            if (!nowIn) {
                if (inside) { inside = false; has = false; wake(); }
                return;
            }
            if (!inside || !has) { px = mx = dx0 = x; py = my = dy0 = y; has = true; inside = true; dotR = 0; }
            mx = x; my = y; moved = true;
            lastInput = performance.now();
            lookUnder();
            wake();
        };
        const onDown = () => { pressed = true; wake(); };
        const onUp = () => { pressed = false; wake(); };
        // the page can move under a still mouse: re-check once scrolling settles
        // (nothing is drawn during the scroll itself)
        let scrollT = 0;
        const onScroll = () => {
            clearTimeout(scrollT);
            scrollT = window.setTimeout(() => {
                if (!visible) return;
                const r = canvas.getBoundingClientRect();
                const wasIn = inside;
                inside = cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
                if (inside) {
                    dx0 = mx = px = (cx - r.left) / r.width; dy0 = my = py = 1 - (cy - r.top) / r.height;
                    has = true;
                    lookUnder();
                }
                if (inside || wasIn) wake();
            }, 160);
        };

        let raf = 0, running = false, visible = false, last = performance.now(), dirty = false;
        const frame = (now: number) => {
            const dt = Math.min((now - last) / 1000, 1 / 30);
            last = now;
            if (moved) {
                moved = false;
                const dx = (mx - px) * SPLAT_FORCE, dy = (my - py) * SPLAT_FORCE;
                // fill in fast moves so the trail stays continuous
                const travel = Math.hypot((mx - px) * canvas.width, (my - py) * canvas.height);
                const steps = Math.min(8, Math.max(1, Math.ceil(travel / 18)));
                const ink = Math.min(0.2, travel * INK) / steps;
                for (let i = 1; i <= steps; i++) splat(px + (mx - px) * (i / steps), py + (my - py) * (i / steps), dx / steps, dy / steps, ink);
                px = mx; py = my;
            }
            // dot glides after the pointer and eases between sizes
            const f = 1 - Math.exp(-dt * 22);
            dx0 += (mx - dx0) * f; dy0 += (my - dy0) * f;
            const target = inside ? (pressed ? goal * 0.8 : goal) : 0;
            dotR += (target - dotR) * (1 - Math.exp(-dt * 12));

            const inkLive = now - lastInput < IDLE_MS;
            if (inkLive) step(dt);
            show();
            dirty = true;
            const settled = Math.abs(target - dotR) < 0.2 && Math.abs(mx - dx0) * canvas.width < 0.3 && Math.abs(my - dy0) * canvas.height < 0.3;
            if (!inkLive && settled) { running = false; return; }   // last frame stays on screen
            if (running) raf = requestAnimationFrame(frame);
        };
        const wake = () => {
            if (running || !visible) return;
            running = true;
            last = performance.now();
            raf = requestAnimationFrame(frame);
        };

        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            if (!visible) {
                if (running) { running = false; cancelAnimationFrame(raf); }
                has = false; inside = false; dotR = 0;
                if (dirty) { show(); dirty = false; }
            }
        });
        const ro = new ResizeObserver(() => { size(); if (dirty) show(); });
        size();
        io.observe(host);
        ro.observe(host);
        host.classList.add('lc-zone');
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onDown);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => {
            running = false;
            cancelAnimationFrame(raf);
            io.disconnect();
            ro.disconnect();
            clearTimeout(scrollT);
            host.classList.remove('lc-zone');
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('scroll', onScroll);
            freeTargets();
            Object.values(progs).forEach(pr => gl.deleteProgram(pr.p));
            gl.deleteShader(vert);
            gl.deleteBuffer(buf);
            gl.deleteVertexArray(vao);
        };
    }, [on]);

    if (!on) return null;
    return <canvas ref={ref} className="liquid-cursor" aria-hidden="true" />;
}
