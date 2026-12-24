"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Dancing_Script } from "next/font/google";

const script = Dancing_Script({ weight: "700", subsets: ["latin"] });

// The stars hide by themselves after 26 December 2026 (Pakistan time)
const LAST_MOMENT = new Date("2026-12-27T00:00:00+05:00").getTime();
const FLY_SECONDS = 5.5; // how long the stars fly around before they land

const noUpdates = () => () => {};
const isFestive = () => Date.now() < LAST_MOMENT;
const onServer = () => false;

let alreadyFlown = false; // fly once per visit, not every time home is opened

const css = `
.fs-row {
  --star: 88px;
  --side: 28px;
  position: absolute;
  left: 0;
  right: 0;
  z-index: 40;
  height: var(--star);
  pointer-events: none;
  visibility: hidden;
}
/* nothing behind the stars: no box, no shadow */
.fs-row, .fs-row *, .fs-trail {
  background: transparent !important;
  box-shadow: none !important;
  filter: none !important;
}
.fs-item {
  position: absolute;
  top: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  height: var(--star);
  max-width: 48%;
}
.fs-left { left: var(--side); }
.fs-right { right: var(--side); flex-direction: row-reverse; text-align: right; }
.fs-star { flex: 0 0 var(--star); width: var(--star); height: var(--star); }
.fs-star svg { display: block; width: 100%; height: 100%; overflow: visible; }
.fs-label { opacity: 0; transform: scale(0.6); transition: opacity 0.4s ease, transform 0.5s cubic-bezier(0.3, 1.6, 0.5, 1); }
.fs-left .fs-label { transform-origin: left center; }
.fs-right .fs-label { transform-origin: right center; }
.fs-title { font-size: 27px; line-height: 1.05; margin: 0; }
.fs-date { font-size: 13px; line-height: 1.3; font-weight: 600; margin: 3px 0 0; }
.fs-left .fs-title, .fs-left .fs-date { color: #01411c; }
.fs-right .fs-title, .fs-right .fs-date { color: #8c1022; }

/* after landing */
.fs-landed .fs-label { opacity: 1; transform: none; }
.fs-landed .fs-star svg { animation: fs-float 2.8s ease-in-out infinite; }
.fs-landed .fs-right .fs-star svg { animation-delay: -1.4s; }
.fs-twinkle { transform-origin: center; transform-box: fill-box; animation: fs-twinkle 1.2s ease-in-out infinite alternate; }
.fs-blink { transform-origin: center; transform-box: fill-box; animation: fs-blink 3.4s infinite; }

.fs-trail { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 39; pointer-events: none; }

@keyframes fs-float { 0%, 100% { transform: translateY(0) rotate(-5deg); } 50% { transform: translateY(-6px) rotate(5deg); } }
@keyframes fs-twinkle { from { opacity: 0.3; transform: scale(0.6); } to { opacity: 1; transform: scale(1.15); } }
@keyframes fs-blink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }

@media (max-width: 900px) {
  .fs-row { --star: 68px; --side: 16px; }
  .fs-title { font-size: 22px; }
  .fs-date { font-size: 12px; }
}
@media (max-width: 480px) {
  .fs-row { --star: 54px; --side: 10px; }
  .fs-item { gap: 6px; }
  .fs-title { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .fs-row * { animation: none !important; transition: none !important; }
}
`;

const STAR_PATH =
  "M50 10 L61.8 35.8 L90 39.1 L69.1 58.2 L74.7 86 L50 72 L25.3 86 L30.9 58.2 L10 39.1 L38.2 35.8 Z";
const TINY_STAR = "l2.4 5 5.4 .8 -3.9 3.8 .9 5.4 -4.8 -2.6 -4.8 2.6 .9 -5.4 -3.9 -3.8 5.4 -.8 Z";

// Green star with the white crescent and star
function QuaidStar() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d={STAR_PATH} fill="#ffffff" stroke="#ffffff" strokeWidth="15" strokeLinejoin="round" />
      <path d={STAR_PATH} fill="#0b6b3a" stroke="#0b6b3a" strokeWidth="8" strokeLinejoin="round" />
      <path d="M47 38 A14 14 0 1 0 60 58 A11.6 11.6 0 1 1 47 38 Z" fill="#ffffff" />
      <path className="fs-twinkle" d={`M59 37 ${TINY_STAR}`} fill="#ffffff" />
      <path className="fs-twinkle" d={`M8 8 ${TINY_STAR}`} fill="#1fa067" style={{ animationDelay: "0.5s" }} />
      <path className="fs-twinkle" d={`M94 72 ${TINY_STAR}`} fill="#1fa067" />
    </svg>
  );
}

// Smiling white and red star with a Christmas hat
function ChristmasStar() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d={STAR_PATH} fill="#d6293a" stroke="#d6293a" strokeWidth="16" strokeLinejoin="round" />
      <path d={STAR_PATH} fill="#ffffff" stroke="#ffffff" strokeWidth="7" strokeLinejoin="round" />
      <g className="fs-blink" fill="#a01526">
        <circle cx="41" cy="50" r="3.8" />
        <circle cx="59" cy="50" r="3.8" />
      </g>
      <path d="M43 58 Q50 66 57 58" fill="none" stroke="#a01526" strokeWidth="3" strokeLinecap="round" />
      <circle cx="33" cy="57" r="4" fill="#ff7d8a" opacity="0.75" />
      <circle cx="67" cy="57" r="4" fill="#ff7d8a" opacity="0.75" />
      <path d="M33 29 C36 8 52 -4 74 4 C68 8 66 16 67 29 Z" fill="#d6293a" />
      <rect x="29" y="25" width="42" height="10" rx="5" fill="#ffffff" stroke="#d6293a" strokeWidth="1.5" />
      <circle cx="76" cy="6" r="6.5" fill="#ffffff" stroke="#d6293a" strokeWidth="1.5" />
      <path className="fs-twinkle" d={`M6 10 ${TINY_STAR}`} fill="#d6293a" />
      <path className="fs-twinkle" d={`M94 70 ${TINY_STAR}`} fill="#d6293a" style={{ animationDelay: "0.5s" }} />
    </svg>
  );
}

// Flight path of the left star, as parts of the screen (0 to 1).
// The right star flies the same path mirrored, so they cross in the middle.
const PATH = [
  [-0.15, 0.95], [0.2, 0.72], [0.62, 0.82], [0.88, 0.5],
  [0.66, 0.24], [0.36, 0.42], [0.42, 0.66], [0.16, 0.5],
];

// Smooth curve through all the points
function curve(points: number[][], t: number) {
  const f = Math.min(Math.max(t, 0), 0.99999) * (points.length - 1);
  const i = Math.floor(f);
  const k = f - i;
  const at = (n: number) => points[Math.min(points.length - 1, Math.max(0, n))];
  return [0, 1].map((a) => {
    const [p0, p1, p2, p3] = [at(i - 1)[a], at(i)[a], at(i + 1)[a], at(i + 2)[a]];
    return (
      0.5 *
      (2 * p1 + (p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (3 * p1 - p0 - 3 * p2 + p3) * k * k * k)
    );
  });
}

type Sparkle = { x: number; y: number; vx: number; vy: number; age: number; size: number; color: string };

export default function FestiveStars() {
  const show = useSyncExternalStore(noUpdates, isFestive, onServer);
  const spaceRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const row = rowRef.current;
    const space = spaceRef.current;
    const trail = trailRef.current;
    const ctx = trail?.getContext("2d");
    if (!show || !row || !space || !trail || !ctx) return;

    const root = document.documentElement;
    const stars = Array.from(row.querySelectorAll<HTMLElement>(".fs-star"));
    let raf = 0;

    // Put the stars just below the navbar and keep the page content under them
    const place = () => {
      const nav = document.querySelector("nav, header");
      let navBottom = 90;
      if (nav) {
        let stuck = false;
        for (let el: Element | null = nav; el; el = el.parentElement) {
          const pos = getComputedStyle(el).position;
          if (pos === "fixed" || pos === "sticky") stuck = true;
        }
        const bottom = nav.getBoundingClientRect().bottom + (stuck ? 0 : window.scrollY);
        if (bottom > 30 && bottom < 260) navBottom = bottom;
      }
      const parentTop = (row.offsetParent ?? document.body).getBoundingClientRect().top + window.scrollY;
      const top = Math.max(navBottom, parentTop) + 12;
      row.style.top = `${top - parentTop}px`;
      const spaceTop = space.getBoundingClientRect().top + window.scrollY;
      space.style.height = `${Math.max(0, top + row.offsetHeight + 14 - spaceTop)}px`;
    };

    const land = () => {
      alreadyFlown = true;
      stars.forEach((s) => (s.style.transform = ""));
      row.style.visibility = "visible";
      row.classList.add("fs-landed");
    };

    const fly = () => {
      const sparkles: Sparkle[] = [];
      const colors = [["#0b6b3a", "#1fa067", "#ffffff"], ["#d6293a", "#ff6b78", "#ffffff"]];
      let t = 0;
      let last = 0;
      row.style.visibility = "visible";

      const frame = (now: number) => {
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
        last = now;
        t += dt;
        const W = window.innerWidth;
        const H = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (trail.width !== Math.round(W * dpr) || trail.height !== Math.round(H * dpr)) {
          trail.width = Math.round(W * dpr);
          trail.height = Math.round(H * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);

        const k = Math.min(t / FLY_SECONDS, 1);
        const e = k < 0.5 ? k * (0.6 + 0.8 * k) : 1 - (1 - k) * (0.6 + 0.8 * (1 - k)); // soft start and landing
        const box = row.getBoundingClientRect();
        const size = stars[0].offsetWidth;

        if (k < 1) {
          stars.forEach((star, i) => {
            const home = i === 0
              ? box.left + star.parentElement!.offsetLeft + size / 2
              : box.left + star.parentElement!.offsetLeft + star.parentElement!.offsetWidth - size / 2;
            const homeY = box.top + size / 2;
            const points = PATH.map(([x, y]) => [(i === 0 ? x : 1 - x) * W, y * H]);
            const [x, y] = curve([...points, [home, homeY]], e);
            const grow = 1 + 0.45 * Math.sin(Math.PI * k);
            const spin = (i === 0 ? 1 : -1) * 1080 * e;
            star.style.transform = `translate(${x - home}px, ${y - homeY}px) rotate(${spin}deg) scale(${grow})`;
            for (let n = 0; n < 2; n++) {
              sparkles.push({
                x: x + (Math.random() - 0.5) * size * 0.5,
                y: y + (Math.random() - 0.5) * size * 0.5,
                vx: (Math.random() - 0.5) * 50,
                vy: (Math.random() - 0.5) * 50 + 20,
                age: 0,
                size: 2.5 + Math.random() * 4.5,
                color: colors[i][Math.floor(Math.random() * 3)],
              });
            }
          });
        } else if (!row.classList.contains("fs-landed")) {
          land();
        }

        // glittering trail behind the stars
        for (let n = sparkles.length - 1; n >= 0; n--) {
          const p = sparkles[n];
          p.age += dt;
          if (p.age > 1) {
            sparkles.splice(n, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const r = p.size * (1 - p.age);
          ctx.globalAlpha = 1 - p.age;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          for (let a = 0; a < 8; a++) {
            const rr = a % 2 ? r * 0.35 : r * 1.4;
            ctx.lineTo(p.x + Math.cos((a * Math.PI) / 4) * rr, p.y + Math.sin((a * Math.PI) / 4) * rr);
          }
          ctx.fill();
        }
        if (k < 1 || sparkles.length) raf = requestAnimationFrame(frame);
        else trail.style.display = "none"; // flight is over, remove the trail layer
      };
      raf = requestAnimationFrame(frame);
    };

    place();
    const settle = setTimeout(place, 600); // measure again when the navbar has finished loading
    window.addEventListener("resize", place);

    // Wait for the New Year intro to finish, then start
    let started = false;
    const watcher = new MutationObserver(() => begin());
    const begin = () => {
      const introPlaying = document.querySelector(".ny-intro") && root.dataset.nyIntro !== "off";
      if (started || introPlaying) return;
      started = true;
      watcher.disconnect();
      place();
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (alreadyFlown || calm) land();
      else fly();
    };
    watcher.observe(root, { attributes: true, attributeFilter: ["data-ny-intro"] });
    begin();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(settle);
      watcher.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [show]);

  if (!show) return null;

  return (
    <>
      <style>{css}</style>
      <div ref={spaceRef} style={{ width: "100%" }} aria-hidden="true" />
      <canvas ref={trailRef} className="fs-trail" aria-hidden="true" />
      <div ref={rowRef} className="fs-row">
        <div className="fs-item fs-left">
          <div className="fs-star">
            <QuaidStar />
          </div>
          <div className="fs-label">
            <p className={`fs-title ${script.className}`}>Quaid-e-Azam Day</p>
            <p className="fs-date">25 December</p>
          </div>
        </div>
        <div className="fs-item fs-right">
          <div className="fs-star">
            <ChristmasStar />
          </div>
          <div className="fs-label">
            <p className={`fs-title ${script.className}`}>Merry Christmas</p>
            <p className="fs-date">25 December</p>
          </div>
        </div>
      </div>
    </>
  );
}