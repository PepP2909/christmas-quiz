// Festive effects shared by every page: falling snow, twinkling lights, celebration bursts.
(function () {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- snowfall ----------
  const canvas = document.createElement('canvas');
  canvas.className = 'snow-canvas';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  let W, H, flakes = [], bursts = [];
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const target = Math.round(Math.min(160, (W * H) / 9000));
    while (flakes.length < target) flakes.push(newFlake(true));
    flakes.length = target;
  }
  function newFlake(anywhere) {
    const r = Math.random() ** 2 * 3.2 + 0.8;
    return {
      x: Math.random() * W, y: anywhere ? Math.random() * H : -10,
      r, vy: 0.35 + r * 0.32, sway: Math.random() * Math.PI * 2, swaySpeed: 0.005 + Math.random() * 0.015,
      o: 0.45 + Math.random() * 0.5,
    };
  }
  addEventListener('resize', resize);
  resize();

  const SHAPES = ['★', '❄', '✦', '●'];
  const COLORS = ['#f4c542', '#ffffff', '#e23b4e', '#3fbf74', '#8fd3ff'];
  window.celebrate = function (amount = 90, originY = 0.35) {
    if (reduceMotion) return;
    for (let i = 0; i < amount; i++) {
      const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 7;
      bursts.push({
        x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * originY,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        size: 12 + Math.random() * 14, life: 1, ch: SHAPES[i % SHAPES.length], color: COLORS[i % COLORS.length],
      });
    }
  };

  function frame() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    for (const f of flakes) {
      if (!reduceMotion) {
        f.sway += f.swaySpeed; f.y += f.vy; f.x += Math.sin(f.sway) * 0.5;
        if (f.y > H + 10) Object.assign(f, newFlake(false));
      }
      ctx.globalAlpha = f.o;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const b of bursts) {
      b.vy += 0.18; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.rot += b.vr; b.life -= 0.008;
      ctx.save(); ctx.globalAlpha = Math.max(0, b.life); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
      ctx.fillStyle = b.color; ctx.font = `${b.size}px serif`; ctx.fillText(b.ch, 0, 0); ctx.restore();
    }
    bursts = bursts.filter((b) => b.life > 0 && b.y < H + 40);
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- string lights ----------
  document.querySelectorAll('[data-lights]').forEach((el) => {
    const n = Math.max(12, Math.round(innerWidth / 46));
    el.classList.add('lights');
    el.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--d:${(i * 0.37) % 2}s"></i>`).join('');
  });

  // ---------- snow drift along the bottom ----------
  const drift = document.createElement('div');
  drift.className = 'drift';
  document.body.appendChild(drift);
})();
