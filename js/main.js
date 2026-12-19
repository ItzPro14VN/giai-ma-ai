document.querySelectorAll('.bg-canvas').forEach((canvas) => {
  const ctx = canvas.getContext('2d');
  const host = canvas.parentElement;
  const mouse = { x: -9999, y: -9999 };
  let points = [];
  let pulses = [];
  let w = 0,
    h = 0,
    dpr = 1;

  function resize() {
    const rect = host.getBoundingClientRect();
    if (!rect.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = rect.width * dpr;
    h = canvas.height = rect.height * dpr;
    const count = Math.min(130, Math.floor((rect.width * rect.height) / 11000));
    points = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.4 * dpr,
      vy: (Math.random() - 0.5) * 0.4 * dpr,
      r: (Math.random() * 1.8 + 0.9) * dpr,
    }));
    pulses = [];
  }

  function draw() {
    if (w && host.getBoundingClientRect().bottom > 0) {
      ctx.clearRect(0, 0, w, h);
      const linkDist = 170 * dpr;
      const links = [];

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        const dm = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        const glow = dm < 200 * dpr ? 1 - dm / (200 * dpr) : 0;

        for (let j = i + 1; j < points.length; j++) {
          const q = points[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < linkDist) {
            links.push([i, j]);
            ctx.strokeStyle = `rgba(90, 180, 255, ${(1 - d / linkDist) * (0.4 + glow * 0.5)})`;
            ctx.lineWidth = dpr * (1 + glow);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = `rgba(90, 230, 255, ${0.8 + glow * 0.2})`;
        ctx.shadowColor = 'rgba(56, 225, 255, 0.9)';
        ctx.shadowBlur = (6 + glow * 14) * dpr;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + glow * 2 * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (links.length && pulses.length < 26 && Math.random() < 0.35) {
        const [a, b] = links[Math.floor(Math.random() * links.length)];
        pulses.push({ a, b, t: 0, speed: 0.012 + Math.random() * 0.016 });
      }
      pulses = pulses.filter((u) => (u.t += u.speed) < 1);
      for (const u of pulses) {
        const p = points[u.a];
        const q = points[u.b];
        const x = p.x + (q.x - p.x) * u.t;
        const y = p.y + (q.y - p.y) * u.t;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.shadowColor = 'rgba(139, 92, 255, 1)';
        ctx.shadowBlur = 16 * dpr;
        ctx.beginPath();
        ctx.arc(x, y, 2.4 * dpr, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('hashchange', () => setTimeout(resize, 50));
  window.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * dpr;
    mouse.y = (e.clientY - rect.top) * dpr;
  });
  resize();
  draw();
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
  { threshold: 0.15 },
);

document.querySelectorAll('.reveal, [data-count]').forEach((el, i) => {
  if (el.classList.contains('reveal')) el.style.transitionDelay = `${(i % 4) * 0.08}s`;
  observer.observe(el);
});

function countUp(el) {
  const target = Number(el.dataset.count);
  const duration = 1800;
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
