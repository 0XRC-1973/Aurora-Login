import { useEffect, useRef } from "react";

export default function AuroraCanvas({ status, burstEvent }) {
  const canvasRef = useRef(null);
  const statusRef = useRef(status);
  const particlesRef = useRef([]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Trigger particle burst from card's exact bounding box (error = red sparks, dissolve = aurora stardust)
  useEffect(() => {
    if (!burstEvent) return;
    const { rect, type } = burstEvent;
    const count = type === "dissolve" ? 95 : 42;

    for (let i = 0; i < count; i++) {
      const px = rect.left + Math.random() * rect.width;
      const py = rect.top + Math.random() * rect.height;
      particlesRef.current.push({
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * (type === "error" ? 5.5 : 2.6),
        vy: type === "error" ? (Math.random() - 0.5) * 4.5 : -1.5 - Math.random() * 4.2,
        r: Math.random() * 2.6 + 0.9,
        life: 1,
        decay: type === "error" ? 0.025 + Math.random() * 0.02 : 0.011 + Math.random() * 0.014,
        color:
          type === "error"
            ? `255, ${50 + Math.floor(Math.random() * 60)}, ${70 + Math.floor(Math.random() * 40)}`
            : Math.random() > 0.4
            ? `120, 255, 220`
            : `190, 140, 255`,
      });
    }
  }, [burstEvent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // Stars
    const stars = Array.from({ length: 190 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.58,
      r: Math.random() * 1.3 + 0.3,
      alpha: Math.random() * 0.8 + 0.2,
      phase: Math.random() * Math.PI * 2,
    }));

    // Vertical Aurora Curtain Columns
    const columnCount = 72;
    const columns = Array.from({ length: columnCount }, (_, i) => ({
      xNorm: i / (columnCount - 1),
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.7,
      widthFactor: 0.8 + Math.random() * 1.4,
      heightFactor: 0.45 + Math.random() * 0.45,
      hueShift: Math.random(),
    }));

    // Shooting stars
    let shootingStars = [];
    const spawnShootingStar = () => {
      shootingStars.push({
        x: Math.random() * width * 0.4 + width * 0.05,
        y: Math.random() * height * 0.2 + height * 0.04,
        vx: 11 + Math.random() * 6,
        vy: 3.2 + Math.random() * 2.5,
        len: 130 + Math.random() * 90,
        life: 1,
      });
    };

    const buildRidge = (points, horizonY, scaleY, flip = false) => {
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      for (let i = 0; i < points.length; i++) {
        const [px, py] = points[i];
        const x = px * width;
        const y = flip ? horizonY + py * height * scaleY : horizonY - py * height * scaleY;
        if (i === 0) {
          ctx.lineTo(x, y);
        } else {
          const [prevX, prevY] = points[i - 1];
          const cx = ((prevX + px) / 2) * width;
          const cy = flip
            ? horizonY + ((prevY + py) / 2) * height * scaleY
            : horizonY - ((prevY + py) / 2) * height * scaleY;
          ctx.quadraticCurveTo(
            prevX * width,
            flip ? horizonY + prevY * height * scaleY : horizonY - prevY * height * scaleY,
            cx,
            cy
          );
        }
      }
      ctx.lineTo(width, horizonY);
      ctx.closePath();
    };

    const farMountains = [
      [0, 0.08], [0.09, 0.16], [0.19, 0.09], [0.31, 0.21],
      [0.44, 0.12], [0.58, 0.23], [0.72, 0.14], [0.85, 0.19], [1, 0.1],
    ];
    const midMountains = [
      [0, 0.05], [0.13, 0.14], [0.26, 0.07], [0.39, 0.16],
      [0.53, 0.08], [0.68, 0.17], [0.81, 0.09], [0.93, 0.14], [1, 0.06],
    ];
    const nearMountains = [
      [0, 0.03], [0.11, 0.09], [0.23, 0.04], [0.37, 0.11],
      [0.5, 0.05], [0.64, 0.1], [0.78, 0.05], [0.9, 0.09], [1, 0.04],
    ];

    const mood = { error: 0, success: 0 };
    let prevStatus = "idle";
    let t = 0;
    const lerp = (a, b, f) => a + (b - a) * f;

    const drawAuroraCurtains = (horizonY, isReflection = false) => {
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      const colStep = width / columnCount;
      const intensity = 0.55 + mood.success * 0.6 + mood.error * 0.28;

      for (let i = 0; i < columnCount; i++) {
        const c = columns[i];
        const wave = Math.sin(t * c.speed + c.phase + c.xNorm * 6);
        const wave2 = Math.cos(t * 0.6 - c.xNorm * 9 + c.phase);
        const curtainBottom =
          horizonY - height * (0.04 + 0.08 * Math.sin(c.xNorm * Math.PI * 2 + t * 0.5));
        const curtainHeight =
          height *
          (0.38 + c.heightFactor * 0.3 + mood.success * 0.25) *
          (0.75 + 0.25 * wave);

        const x = c.xNorm * width + wave2 * 18;
        const w = colStep * 2.4 * c.widthFactor;

        let r1 = 20, g1 = 235, b1 = 185;
        let r2 = 120, g2 = 75, b2 = 245;

        if (c.hueShift > 0.65) {
          r1 = 56; g1 = 189; b1 = 248;
          r2 = 217; g2 = 70; b2 = 239;
        }

        if (mood.success > 0.01) {
          const sr1 = c.hueShift < 0.33 ? 250 : c.hueShift < 0.66 ? 45 : 244;
          const sg1 = c.hueShift < 0.33 ? 245 : c.hueShift < 0.66 ? 255 : 114;
          const sb1 = c.hueShift < 0.33 ? 130 : c.hueShift < 0.66 ? 205 : 210;
          r1 = lerp(r1, sr1, mood.success);
          g1 = lerp(g1, sg1, mood.success);
          b1 = lerp(b1, sb1, mood.success);
        }

        if (mood.error > 0.01) {
          r1 = lerp(r1, 255, mood.error);
          g1 = lerp(g1, 40, mood.error);
          b1 = lerp(b1, 65, mood.error);
          r2 = lerp(r2, 180, mood.error);
          g2 = lerp(g2, 18, mood.error);
          b2 = lerp(b2, 35, mood.error);
        }

        const alpha = (0.14 + 0.12 * (wave * 0.5 + 0.5)) * intensity * (isReflection ? 0.55 : 1);

        if (!isReflection) {
          const grad = ctx.createLinearGradient(x, curtainBottom, x, curtainBottom - curtainHeight);
          grad.addColorStop(0, "rgba(0,0,0,0)");
          grad.addColorStop(0.18, `rgba(${r1 | 0}, ${g1 | 0}, ${b1 | 0}, ${alpha})`);
          grad.addColorStop(0.55, `rgba(${r2 | 0}, ${g2 | 0}, ${b2 | 0}, ${alpha * 0.65})`);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.fillRect(x - w / 2, curtainBottom - curtainHeight, w, curtainHeight);
        } else {
          const refHeight = (height - horizonY) * 0.9;
          const grad = ctx.createLinearGradient(x, horizonY, x, horizonY + refHeight);
          grad.addColorStop(0, `rgba(${r1 | 0}, ${g1 | 0}, ${b1 | 0}, ${alpha})`);
          grad.addColorStop(0.45, `rgba(${r2 | 0}, ${g2 | 0}, ${b2 | 0}, ${alpha * 0.5})`);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.fillRect(x - w / 2, horizonY, w, refHeight);
        }
      }
      ctx.restore();
    };

    const render = () => {
      t += 0.016;
      const mode = statusRef.current;

      if (mode === "success" && prevStatus !== "success") {
        spawnShootingStar();
      }
      prevStatus = mode;

      mood.error = lerp(mood.error, mode === "error" ? 1 : 0, 0.07);
      mood.success = lerp(mood.success, mode === "success" || mode === "dissolving" ? 1 : 0, 0.04);

      if (mode === "success" && Math.random() < 0.025) {
        spawnShootingStar();
      }

      const horizonY = height * 0.66;

      // 1. Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, "#02050d");
      skyGrad.addColorStop(0.6, "#061021");
      skyGrad.addColorStop(1, "#0c1d34");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, horizonY);

      // 2. Stars
      stars.forEach((s) => {
        const a = s.alpha * (0.55 + 0.45 * Math.sin(t * 2 + s.phase));
        ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // 3. Aurora
      drawAuroraCurtains(horizonY, false);

      // 4. Shooting Stars
      shootingStars = shootingStars.filter((s) => s.life > 0);
      shootingStars.forEach((s) => {
        ctx.save();
        const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.len, s.y - s.len * 0.3);
        grad.addColorStop(0, `rgba(255, 255, 255, ${s.life})`);
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.len, s.y - s.len * 0.3);
        ctx.stroke();
        ctx.restore();
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.018;
      });

      // 5. Snow-Capped Mountains
      const snowR = lerp(lerp(130, 240, mood.success), 255, mood.error) | 0;
      const snowG = lerp(lerp(225, 255, mood.success), 105, mood.error) | 0;
      const snowB = lerp(lerp(235, 250, mood.success), 115, mood.error) | 0;

      buildRidge(farMountains, horizonY, 0.85, false);
      const farGrad = ctx.createLinearGradient(0, horizonY - height * 0.22, 0, horizonY);
      farGrad.addColorStop(0, `rgba(${snowR}, ${snowG}, ${snowB}, 0.85)`);
      farGrad.addColorStop(0.35, `rgba(${(snowR * 0.35) | 0}, ${(snowG * 0.45) | 0}, ${(snowB * 0.55) | 0}, 0.9)`);
      farGrad.addColorStop(1, "#07111f");
      ctx.fillStyle = farGrad;
      ctx.fill();

      buildRidge(midMountains, horizonY, 0.85, false);
      const midGrad = ctx.createLinearGradient(0, horizonY - height * 0.16, 0, horizonY);
      midGrad.addColorStop(0, `rgba(${snowR}, ${snowG}, ${snowB}, 0.65)`);
      midGrad.addColorStop(0.45, "#0d1b2e");
      midGrad.addColorStop(1, "#050b14");
      ctx.fillStyle = midGrad;
      ctx.fill();

      buildRidge(nearMountains, horizonY, 0.85, false);
      ctx.fillStyle = "#040811";
      ctx.fill();

      // 6. Water Reflection
      const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      waterGrad.addColorStop(0, "#071323");
      waterGrad.addColorStop(1, "#02050c");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, horizonY, width, height - horizonY);

      drawAuroraCurtains(horizonY, true);

      buildRidge(farMountains, horizonY, 0.45, true);
      ctx.fillStyle = "rgba(4, 10, 20, 0.55)";
      ctx.fill();

      buildRidge(midMountains, horizonY, 0.38, true);
      ctx.fillStyle = "rgba(3, 8, 16, 0.72)";
      ctx.fill();

      for (let i = 0; i < 28; i++) {
        const ry = horizonY + 4 + Math.pow(i / 28, 1.5) * (height - horizonY);
        const shift = Math.sin(t * 2.2 + i * 0.9) * 24;
        ctx.fillStyle = `rgba(${snowR}, ${snowG}, ${snowB}, ${0.04 + (1 - i / 28) * 0.08})`;
        ctx.fillRect(width * 0.08 + shift, ry, width * 0.84, 1.2);
      }

      // 7. Card Particle Bursts (drawn on top)
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
      particlesRef.current.forEach((p) => {
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = `rgba(${p.color}, ${p.life})`;
        ctx.fillStyle = `rgba(${p.color}, ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
      });

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="aurora-canvas" />;
}