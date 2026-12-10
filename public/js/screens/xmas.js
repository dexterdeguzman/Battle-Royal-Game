// Christmas background effects for the landing + lobby screens:
// twinkling string lights + falling snow (canvas).

const BULB_COLORS = ['#ff4d4d', '#3ccf6e', '#ffd84d', '#4dc3ff', '#ff8ad8'];

export function initXmas() {
  createBulbs();
  startSnow();
}

function createBulbs() {
  const wrap = document.getElementById('xmasBulbs');
  if (!wrap || wrap.childElementCount) return;

  // Follows the wire path in index.html: four quadratic arcs dipping to y≈35 (of 80) at mid-span
  const count = 28;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;              // 0..1 across the width
    const local = (t * 4) % 1;                // position within one arc
    const sag = 4 * local * (1 - local);      // 0 at ends, 1 in middle
    const yPct = (10 + sag * 25) / 80;        // match SVG viewBox height
    const bulb = document.createElement('span');
    bulb.className = 'xmas-bulb';
    bulb.style.left = `${t * 100}%`;
    bulb.style.top = `calc(${yPct * 60}px + 2px)`;
    bulb.style.setProperty('--bulb', BULB_COLORS[i % BULB_COLORS.length]);
    bulb.style.animationDelay = `${(i % 5) * 0.32}s`;
    wrap.appendChild(bulb);
  }
}

function startSnow() {
  const canvas = document.getElementById('xmasSnow');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let w = 0, h = 0, dpr = 1;
  let flakes = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const target = Math.round(Math.min(160, (w * h) / 9000)) * (reduceMotion ? 0.4 : 1);
    while (flakes.length < target) flakes.push(makeFlake(true));
    flakes.length = Math.floor(target);
    if (reduceMotion) draw();
  }

  function makeFlake(anywhere) {
    const r = Math.random() * 2.6 + 0.8;
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      r,
      vy: 0.35 + r * 0.32,
      drift: Math.random() * Math.PI * 2,
      driftSpeed: 0.008 + Math.random() * 0.012,
      alpha: 0.5 + Math.random() * 0.5,
    };
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${f.alpha})`;
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function step() {
    for (const f of flakes) {
      f.drift += f.driftSpeed;
      f.y += f.vy;
      f.x += Math.sin(f.drift) * 0.6 + 0.15;
      if (f.y > h + 10 || f.x > w + 10 || f.x < -10) Object.assign(f, makeFlake(false));
    }
    draw();
  }

  let rafId = null;
  function loop() {
    // Only animate while the Christmas background is showing (landing + lobby)
    if (document.body.classList.contains('xmas-on')) step();
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  resize();
  if (!reduceMotion && rafId === null) loop();
}
