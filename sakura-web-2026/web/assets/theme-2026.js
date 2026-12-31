(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) return;
  addEventListener('pointermove', e => {
    const c = e.target.closest?.('.stat-card,.step-card,.info-card,.credit-card,.detail');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', e.clientX - r.left + 'px');
    c.style.setProperty('--my', e.clientY - r.top + 'px');
  });
  const card = document.querySelector('.connect-card');
  if (card && matchMedia('(hover: hover)').matches) {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
    });
    card.addEventListener('pointerleave', () => card.style.transform = '');
  }
  if (document.querySelector('.petal-rain')) return;
  const cv = document.createElement('canvas');
  cv.id = 'petals26'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const g = cv.getContext('2d');
  let w, h, wind = 0, target = 0;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
  };
  size(); addEventListener('resize', size);
  addEventListener('pointermove', e => target = (e.clientX / w - .5) * 1.6);
  const petals = Array.from({ length: innerWidth < 600 ? 18 : 36 }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    s: 4 + Math.random() * 7, v: .3 + Math.random() * .7, a: Math.random() * 6.3
  }));
  (function draw() {
    g.clearRect(0, 0, w, h); wind += (target - wind) * .02;
    for (const p of petals) {
      p.a += .012; p.y += p.v; p.x += wind * p.v + Math.sin(p.a) * .5;
      if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
      p.x = (p.x + w) % w;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, .35 + Math.abs(Math.cos(p.a * 1.7)) * .65);
      g.fillStyle = `rgba(255,160,202,${.18 + p.s / 30})`;
      g.beginPath(); g.moveTo(0, p.s);
      g.bezierCurveTo(-p.s, p.s * .3, -p.s * .7, -p.s, -p.s * .15, -p.s * .75);
      g.lineTo(0, -p.s * .5); g.lineTo(p.s * .15, -p.s * .75);
      g.bezierCurveTo(p.s * .7, -p.s, p.s, p.s * .3, 0, p.s);
      g.fill(); g.restore();
    }
    requestAnimationFrame(draw);
  })();
})();
