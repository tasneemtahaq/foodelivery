"use client";

import { useEffect, useRef, useState } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  color: string;
};

export default function NewYearAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [showText, setShowText] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("new-year-2027")) return;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) return;

    const timer = window.setTimeout(() => {
      sessionStorage.setItem("new-year-2027", "true");
      setVisible(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let animationId = 0;
    let exploded = false;
    let previousTime = 0;

    const particles: Particle[] = [];
    const city = document.createElement("canvas");
    const cityCtx = city.getContext("2d");

    if (!cityCtx) return;

    const colors = [
      "#ff6500",
      "#ff8c00",
      "#ffb347",
      "#ffd080",
      "#fff0c2",
    ];

    function drawCity() {
      if (!cityCtx) return;

      cityCtx.clearRect(0, 0, W, H);

      const ground = H * 0.965;

      cityCtx.fillStyle = "#080604";
      cityCtx.fillRect(0, ground, W, H - ground);

      let x = 0;

      while (x < W) {
        const width = 8 + Math.random() * 22;
        const height = H * (0.012 + Math.random() * 0.045);
        const y = ground - height;

        cityCtx.fillStyle =
          Math.random() > 0.5 ? "#100c08" : "#15100a";

        cityCtx.fillRect(x, y, width, height);

        for (let wx = x + 3; wx < x + width - 2; wx += 5) {
          for (let wy = y + 4; wy < ground - 3; wy += 6) {
            if (Math.random() > 0.35) {
              cityCtx.fillStyle =
                Math.random() > 0.5 ? "#ff9900" : "#80501b";

              cityCtx.fillRect(wx, wy, 2, 2);
            }
          }
        }

        x += width + 2;
      }

      // Illuminated flyovers and roads
      for (let i = 0; i < 3; i++) {
        cityCtx.beginPath();
        cityCtx.moveTo(-20, H * (0.975 + i * 0.008));

        cityCtx.bezierCurveTo(
          W * 0.25,
          H * (0.925 + i * 0.01),
          W * 0.7,
          H * (0.99 - i * 0.01),
          W + 20,
          H * 0.95
        );

        cityCtx.strokeStyle = "#4a2608";
        cityCtx.lineWidth = 4;
        cityCtx.stroke();

        cityCtx.strokeStyle = "#ff8c22";
        cityCtx.lineWidth = 0.8;
        cityCtx.stroke();
      }
    }

    function resize() {
      if (!canvas || !ctx) return;

      W = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      city.width = W;
      city.height = H;

      particles.length = 0;
      drawCity();
    }

    function addParticle(
      x: number,
      y: number,
      vx: number,
      vy: number,
      life: number,
      size: number
    ) {
      particles.push({
        x,
        y,
        vx,
        vy,
        life,
        size,
        decay: 0.003 + Math.random() * 0.005,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    function explosion(x: number, y: number) {
      const count = W < 480 ? 650 : W < 768 ? 1000 : 2000;

      const scale = Math.max(W, H) / 110;

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.2 + Math.random() * 1.3) * scale;

        addParticle(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          0.7 + Math.random() * 0.3,
          0.6 + Math.random() * 1.8
        );
      }
    }

    function rocketPosition(side: number, progress: number) {
      const startX = side === -1 ? W * 0.04 : W * 0.96;
      const startY = H * 0.93;

      return {
        x:
          startX +
          (W * 0.5 - startX) * progress +
          side * Math.sin(progress * Math.PI) * W * 0.09,
        y: startY + (H * 0.35 - startY) * progress,
      };
    }

    function drawRocket(side: number, progress: number) {
      if (!ctx) return;

      const position = rocketPosition(side, progress);

      ctx.beginPath();

      for (let i = 0; i <= 40; i++) {
        const p = Math.max(0, progress - i * 0.006);
        const point = rocketPosition(side, p);

        if (i === 0) {
          ctx.moveTo(point.x, point.y);
        } else {
          ctx.lineTo(point.x, point.y);
        }
      }

      ctx.strokeStyle = "#ff7b00";
      ctx.lineWidth = W < 600 ? 1.5 : 2.5;
      ctx.shadowBlur = 18;
      ctx.shadowColor = "#ff7000";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(position.x, position.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = "#fff1c2";
      ctx.fill();
      ctx.shadowBlur = 0;

      for (let i = 0; i < 5; i++) {
        addParticle(
          position.x,
          position.y,
          (Math.random() - 0.5) * 3,
          Math.random() * 2,
          0.5,
          1
        );
      }
    }

    resize();

    window.addEventListener("resize", resize);

    const startTime = performance.now();

    function animate(now: number) {
      if (!ctx) return;

      const elapsed = (now - startTime) / 1000;

      const delta = previousTime
        ? Math.min((now - previousTime) / 16.67, 2)
        : 1;

      previousTime = now;

      ctx.globalAlpha = 1;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, W, H);

      // Small distant stars
      for (let i = 0; i < 65; i++) {
        const sx = ((i * 137.53) % 1000) / 1000 * W;
        const sy = ((i * 73.91) % 1000) / 1000 * H * 0.85;

        ctx.fillStyle = "rgba(255,210,160,0.16)";
        ctx.fillRect(sx, sy, 1, 1);
      }

      // Two rockets travelling towards the centre
      if (elapsed >= 0.8 && elapsed < 3.1) {
        const progress = Math.min((elapsed - 0.8) / 2.3, 1);

        drawRocket(-1, progress);
        drawRocket(1, progress);
      }

      // Collision and fireworks
      if (elapsed >= 3.1 && !exploded) {
        exploded = true;
        explosion(W * 0.5, H * 0.35);
      }

      if (elapsed >= 3.1 && elapsed < 3.65) {
        const opacity = Math.max(0, 1 - (elapsed - 3.1) / 0.55);

        const glow = ctx.createRadialGradient(
          W * 0.5,
          H * 0.35,
          0,
          W * 0.5,
          H * 0.35,
          Math.min(W, H) * 0.45
        );

        glow.addColorStop(0, `rgba(255,180,60,${opacity * 0.7})`);
        glow.addColorStop(1, "rgba(255,100,0,0)");

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);
      }

      // Floating orange sparks
      ctx.globalCompositeOperation = "lighter";

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        const oldX = p.x;
        const oldY = p.y;

        p.x += p.vx * delta;
        p.y += p.vy * delta;

        p.vx *= Math.pow(0.987, delta);
        p.vy *= Math.pow(0.987, delta);
        p.vy += 0.025 * delta;

        p.life -= p.decay * delta;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = Math.max(0, p.life);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;

        ctx.beginPath();
        ctx.moveTo(oldX, oldY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      ctx.drawImage(city, 0, 0, W, H);

      animationId = requestAnimationFrame(animate);
    }

    animationId = requestAnimationFrame(animate);

    const textTimer = window.setTimeout(() => {
      setShowText(true);
    }, 4400);

    const fadeTimer = window.setTimeout(() => {
      setFadeOut(true);
    }, 8500);

    const endTimer = window.setTimeout(() => {
      setVisible(false);
    }, 10000);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      window.clearTimeout(textTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(endTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className={`ny-intro ${fadeOut ? "ny-fade" : ""}`}>
      <canvas ref={canvasRef} className="ny-canvas" />

      <div className={`ny-message ${showText ? "ny-show" : ""}`}>
        <div className="ny-wish">Happy New Year</div>

        <div className="ny-year">2027</div>

        <div className="ny-line" />

        <div className="ny-brand">WITH LOVE, MAMA SOUPS</div>
      </div>

      <button
        className="ny-skip"
        onClick={() => setVisible(false)}
      >
        Skip Intro →
      </button>

      <style jsx>{`
        .ny-intro {
          position: fixed;
          inset: 0;
          width: 100%;
          height: 100vh;
          height: 100dvh;
          background: #000;
          z-index: 2147483647;
          overflow: hidden;
          opacity: 1;
          transition: opacity 1.5s ease;
          touch-action: none;
        }

        .ny-fade {
          opacity: 0;
          pointer-events: none;
        }

        .ny-canvas {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
        }

        .ny-message {
          position: absolute;
          top: 43%;
          left: 50%;
          width: 94%;
          text-align: center;
          transform: translate(-50%, -40%);
          opacity: 0;
          transition:
            opacity 1.5s ease,
            transform 1.5s ease;
          pointer-events: none;
        }

        .ny-show {
          opacity: 1;
          transform: translate(-50%, -50%);
        }

        .ny-wish {
          font-family: Georgia, serif;
          font-style: italic;
          font-size: clamp(28px, 5vw, 76px);
          font-weight: 400;
          color: #ffe1b5;
          text-shadow: 0 0 30px #ff7500;
          line-height: 1.2;
        }

        .ny-year {
          font-family: Georgia, serif;
          font-size: clamp(85px, 16vw, 230px);
          font-weight: 700;
          line-height: 1.05;
          letter-spacing: -0.04em;
          background: linear-gradient(
            180deg,
            #fff5d8,
            #ffc16c 45%,
            #ff7900
          );
          background-clip: text;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 0 20px #ff780055);
        }

        .ny-line {
          width: 140px;
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent,
            #ffae55,
            transparent
          );
          margin: 22px auto;
        }

        .ny-brand {
          color: #ffcf9c;
          font-size: clamp(9px, 1.2vw, 14px);
          letter-spacing: 0.3em;
        }

        .ny-skip {
          position: absolute;
          top: max(24px, env(safe-area-inset-top));
          right: 24px;
          padding: 10px 18px;
          border: 1px solid #ffffff30;
          border-radius: 30px;
          background: #ffffff0a;
          color: #ffffffaa;
          font-size: 12px;
          cursor: pointer;
        }

        @media (max-width: 640px) {
          .ny-message {
            top: 43%;
            width: 94%;
          }

          .ny-wish {
            font-size: clamp(25px, 8vw, 48px);
          }

          .ny-year {
            font-size: clamp(80px, 25vw, 150px);
          }

          .ny-line {
            width: 90px;
            margin: 16px auto;
          }

          .ny-brand {
            font-size: 9px;
            letter-spacing: 0.2em;
          }

          .ny-skip {
            top: max(16px, env(safe-area-inset-top));
            right: 16px;
            padding: 8px 14px;
            font-size: 11px;
          }
        }

        @media (orientation: landscape) and (max-height: 500px) {
          .ny-message {
            top: 44%;
          }

          .ny-year {
            font-size: 24vh;
          }

          .ny-wish {
            font-size: 8vh;
          }

          .ny-line {
            margin: 8px auto;
          }
        }
      `}</style>
    </div>
  );
}
