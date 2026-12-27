function glowDot(size, color, glow) {
  const dot = document.createElement('canvas');
  dot.width = dot.height = size;
  const ctx = dot.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, color);
  grad.addColorStop(0.18, color);
  grad.addColorStop(0.28, `rgba(${glow}, 0.4)`);
  grad.addColorStop(1, `rgba(${glow}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return dot;
}

document.querySelectorAll('.bg-canvas').forEach((canvas) => {
  const ctx = canvas.getContext('2d');
  const host = canvas.parentElement;
  const mouse = { x: -9999, y: -9999 };
  const blueDot = glowDot(64, 'rgb(90, 230, 255)', '56, 225, 255');
  const whiteDot = glowDot(64, 'rgb(255, 255, 255)', '139, 92, 255');
  const linkDist = 170;
  const frameTime = 1000 / 30;
  let points = [];
  let pulses = [];
  let w = 0,
    h = 0,
    last = 0,
    frame = 0;

  function resize() {
    const rect = host.getBoundingClientRect();
    if (!rect.width || (rect.width === w && Math.abs(rect.height - h) < 120)) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = rect.width;
    h = rect.height;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const count = Math.min(75, Math.floor((w * h) / 13000));
    points = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.8,
      r: Math.random() * 1.8 + 0.9,
    }));
    pulses = [];
  }

  function drawDot(dot, x, y, r) {
    const size = r * 11;
    ctx.drawImage(dot, x - size / 2, y - size / 2, size, size);
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < frameTime - 4) return;
    last = now;
    ctx.clearRect(0, 0, w, h);
    const links = [];

    for (const p of points) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      p.glow = Math.max(0, 1 - Math.hypot(p.x - mouse.x, p.y - mouse.y) / 200);
    }

    ctx.strokeStyle = 'rgb(90, 180, 255)';
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      for (let j = i + 1; j < points.length; j++) {
        const q = points[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d >= linkDist) continue;
        links.push([p, q]);
        ctx.globalAlpha = (1 - d / linkDist) * (0.4 + p.glow * 0.5);
        ctx.lineWidth = 1 + p.glow;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    for (const p of points) drawDot(blueDot, p.x, p.y, p.r + p.glow * 2);

    if (links.length && pulses.length < 16 && Math.random() < 0.5) {
      const [a, b] = links[Math.floor(Math.random() * links.length)];
      pulses.push({ a, b, t: 0, speed: 0.024 + Math.random() * 0.032 });
    }
    pulses = pulses.filter((u) => (u.t += u.speed) < 1);
    for (const { a, b, t } of pulses) {
      drawDot(whiteDot, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 2.4);
    }
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });
  resize();

  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(draw);
  }).observe(host);
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      if (el.classList.contains('reveal')) el.classList.add('is-visible');
      if (el.dataset.count) countUp(el);
      observer.unobserve(el);
    });
  },
  { rootMargin: '0px 0px -40px 0px' },
);

document.querySelectorAll('.reveal, [data-count]').forEach((el, i) => {
  if (el.classList.contains('reveal')) el.style.transitionDelay = `${(i % 4) * 0.08}s`;
  observer.observe(el);
});

function countUp(el) {
  const target = Number(el.dataset.count);
  const duration = 1000;
  let start = null;
  el.textContent = '0';
  const tick = (now) => {
    if (start === null) start = now;
    const t = Math.min(Math.max((now - start) / duration, 0), 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - t, 4)));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const bar = document.querySelector('.progress');
if (bar) {
  window.addEventListener(
    'scroll',
    () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    },
    { passive: true },
  );
}

document.querySelectorAll('.spotlight').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--x', `${e.clientX - r.left}px`);
    card.style.setProperty('--y', `${e.clientY - r.top}px`);
  });
});

document.querySelectorAll('[data-htl]').forEach((box) => {
  const scroller = box.querySelector('.htl-scroll');
  const step = () => Math.min(scroller.clientWidth * 0.7, 700);
  box
    .querySelector('[data-htl-prev]')
    .addEventListener('click', () => scroller.scrollBy({ left: -step(), behavior: 'smooth' }));
  box
    .querySelector('[data-htl-next]')
    .addEventListener('click', () => scroller.scrollBy({ left: step(), behavior: 'smooth' }));

  let down = false,
    moved = false,
    startX = 0,
    startLeft = 0;
  scroller.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true;
    moved = false;
    startX = e.clientX;
    startLeft = scroller.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 5) {
      moved = true;
      scroller.classList.add('dragging');
    }
    scroller.scrollLeft = startLeft - dx;
  });
  window.addEventListener('pointerup', () => {
    down = false;
    scroller.classList.remove('dragging');
  });
  scroller.addEventListener(
    'click',
    (e) => {
      if (moved) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    },
    true,
  );
});

document.querySelectorAll('[data-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const dialog = document.getElementById(btn.dataset.dialog);
    if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
  });
});
document.querySelectorAll('dialog.tl-dialog').forEach((dialog) => {
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
});

document.querySelectorAll('form[data-feedback-form]').forEach((form) => {
  const notice = form.querySelector('.form-notice');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = form.checkValidity();
    notice.hidden = false;
    notice.classList.toggle('is-error', !ok);
    if (!ok) {
      notice.textContent = 'Bạn hãy điền đủ họ tên và một email hợp lệ nhé.';
      const bad = form.querySelector(':invalid');
      if (bad) bad.focus({ preventScroll: true });
      return;
    }
    notice.textContent = 'Cảm ơn bạn đã góp ý!';
    form.reset();
  });
});
