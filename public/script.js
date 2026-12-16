(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Countdown
  const targetTime = new Date('2027-01-20T09:00:00-06:00').getTime();
  const cdEl = document.getElementById('countdown');
  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minsEl = document.getElementById('cd-mins');
  const secsEl = document.getElementById('cd-secs');

  const pad2 = (n) => String(Math.max(0, n)).padStart(2, '0');

  function updateCountdown() {
    if (!cdEl) return;
    const diff = targetTime - Date.now();
    if (diff <= 0) {
      cdEl.innerHTML =
        '<div class="countdown-live"><strong>Roll Out!</strong><span>The summit is live</span></div>';
      return false;
    }
    const totalSec = Math.floor(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    if (daysEl) daysEl.textContent = pad2(days);
    if (hoursEl) hoursEl.textContent = pad2(hours);
    if (minsEl) minsEl.textContent = pad2(mins);
    if (secsEl) secsEl.textContent = pad2(secs);
    return true;
  }

  if (updateCountdown()) {
    const timer = setInterval(() => {
      if (!updateCountdown()) clearInterval(timer);
    }, 1000);
  }

  // 2. Scroll Reveal
  const revealTargets = document.querySelectorAll(
    '.card, .day, blockquote, .objectives li, .history div'
  );

  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('show'));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('show');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealTargets.forEach((el) => observer.observe(el));
  }

  // 3. Sparks Canvas & 4. Robot-to-Title Morph Easter Egg
  const canvas = document.getElementById('sparks');
  const hero = document.getElementById('top');
  const heroContent = document.getElementById('hero-content');
  const emblem = document.getElementById('hero-emblem');
  const navBrand = document.getElementById('nav-brand');

  if (!canvas || !hero) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    const rect = hero.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const SPARK_COUNT = 60;
  const SPARK_COLORS = [
    [229, 37, 58],
    [25, 212, 255]
  ];

  function createSpark(randomY = false) {
    const color = SPARK_COLORS[Math.random() < 0.5 ? 0 : 1];
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + Math.random() * 40,
      r: 1.2 + Math.random() * 2.2,
      vy: 0.4 + Math.random() * 1.1,
      amp: 0.25 + Math.random() * 0.65,
      freq: 0.008 + Math.random() * 0.018,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.55,
      color
    };
  }

  const sparks = Array.from({ length: SPARK_COUNT }, () => createSpark(true));

  // Morph state
  const INTRO = 1400;
  const HOLD = 900;
  const MORPH = 3000;
  const SETTLE = 650;
  let morphState = null;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function sampleTextPoints(count) {
    const off = document.createElement('canvas');
    off.width = Math.max(320, Math.floor(width));
    off.height = Math.max(240, Math.floor(height));
    const octx = off.getContext('2d');

    const titleSize = Math.min(Math.max(width * 0.095, 42), 124);
    const yearSize = titleSize * 0.44;
    const cx = off.width / 2;
    const cy = off.height / 2;

    octx.textAlign = 'center';
    octx.textBaseline = 'middle';

    // "ARCH SUMMIT" white-to-grey gradient
    const grad = octx.createLinearGradient(0, cy - titleSize * 0.6, 0, cy + titleSize * 0.2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#8fa6d8');
    octx.fillStyle = grad;
    octx.font = `900 ${titleSize}px "Segoe UI", system-ui, sans-serif`;
    octx.fillText('ARCH SUMMIT', cx, cy - yearSize * 0.65);

    // "2027" red
    octx.fillStyle = '#e5253a';
    octx.font = `300 ${yearSize}px "Segoe UI", system-ui, sans-serif`;
    octx.fillText('2027', cx, cy + titleSize * 0.52);

    const img = octx.getImageData(0, 0, off.width, off.height).data;
    const step = width < 640 ? 4 : 5;
    const pts = [];

    for (let y = 0; y < off.height; y += step) {
      for (let x = 0; x < off.width; x += step) {
        const idx = (y * off.width + x) * 4;
        if (img[idx + 3] > 140) {
          pts.push({
            x,
            y,
            r: img[idx],
            g: img[idx + 1],
            b: img[idx + 2]
          });
        }
      }
    }

    if (!pts.length) return [];
    const selected = [];
    for (let i = 0; i < count; i++) {
      const p = pts[Math.floor((i / count) * pts.length)];
      selected.push(p);
    }
    return selected;
  }

  function getRobotBox() {
    const dim = Math.min(width * 0.72, height * 0.72, 520);
    return {
      x: (width - dim) / 2,
      y: (height - dim) / 2,
      size: dim
    };
  }

  function getRobotPoints() {
    const box = getRobotBox();
    if (window.ROBOT && Array.isArray(window.ROBOT.d) && window.ROBOT.d.length >= 5) {
      const { w, h, d } = window.ROBOT;
      const scale = box.size / Math.max(w, h);
      const ox = (width - w * scale) / 2;
      const oy = (height - h * scale) / 2;
      const pts = [];
      for (let i = 0; i < d.length; i += 5) {
        pts.push({
          x: ox + d[i] * scale,
          y: oy + d[i + 1] * scale,
          r: d[i + 2],
          g: d[i + 3],
          b: d[i + 4]
        });
      }
      return Promise.resolve(pts);
    }

    // Fallback to megatron.png
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const size = 96;
        const off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        const octx = off.getContext('2d');
        octx.drawImage(img, 0, 0, size, size);
        const data = octx.getImageData(0, 0, size, size).data;
        const scale = box.size / size;
        const ox = (width - size * scale) / 2;
        const oy = (height - size * scale) / 2;
        const pts = [];
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            if (data[idx + 3] > 128 && (x + y) % 2 === 0) {
              pts.push({
                x: ox + x * scale,
                y: oy + y * scale,
                r: data[idx],
                g: data[idx + 1],
                b: data[idx + 2]
              });
            }
          }
        }
        resolve(pts);
      };
      img.onerror = () => resolve([]);
      img.src = 'images/web/megatron.png';
    });
  }

  async function startMorph() {
    if (reducedMotion || morphState) return;
    const robotPts = await getRobotPoints();
    if (!robotPts.length) return;

    const textPts = sampleTextPoints(robotPts.length);
    if (!textPts.length) return;

    const emblemRect = emblem ? emblem.getBoundingClientRect() : null;
    const heroRect = hero.getBoundingClientRect();
    const originX = emblemRect
      ? emblemRect.left - heroRect.left + emblemRect.width / 2
      : width / 2;
    const originY = emblemRect
      ? emblemRect.top - heroRect.top + emblemRect.height / 2
      : height * 0.28;

    const particles = robotPts.map((rp, i) => {
      const tp = textPts[i % textPts.length];
      return {
        sx: originX + (Math.random() - 0.5) * 28,
        sy: originY + (Math.random() - 0.5) * 28,
        rx: rp.x,
        ry: rp.y,
        rr: rp.r,
        rg: rp.g,
        rb: rp.b,
        tx: tp.x,
        ty: tp.y,
        tr: tp.r,
        tg: tp.g,
        tb: tp.b
      };
    });

    if (heroContent) heroContent.classList.add('morphing');
    morphState = {
      start: performance.now(),
      particles
    };
  }

  if (emblem) {
    emblem.addEventListener('click', startMorph);
    emblem.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startMorph();
      }
    });
  }

  if (navBrand) {
    navBrand.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      if (!reducedMotion) {
        setTimeout(startMorph, 500);
      }
    });
  }

  // Initial-load Megatron pixel reveal & dissolve
  const INTRO_IN = 950;
  const INTRO_HOLD = 950;
  const INTRO_OUT = 1050;
  let introState = null;

  function loadMegatronImage() {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = 'images/web/megatron.png';
    });
  }

  async function startIntroMegatron() {
    if (reducedMotion || morphState) return;
    const [robotPts, megImg] = await Promise.all([getRobotPoints(), loadMegatronImage()]);
    if (!robotPts.length) return;

    const particles = robotPts.map((rp) => {
      const angle = Math.random() * Math.PI * 2;
      const dist = 140 + Math.random() * Math.max(width, height) * 0.48;
      return {
        sx: rp.x + Math.cos(angle) * dist,
        sy: rp.y + Math.sin(angle) * dist,
        rx: rp.x,
        ry: rp.y,
        ex: rp.x + (Math.random() - 0.5) * 260,
        ey: rp.y - 100 - Math.random() * 220,
        r: rp.r,
        g: rp.g,
        b: rp.b
      };
    });

    if (heroContent) heroContent.classList.add('intro-dim');
    introState = {
      start: performance.now(),
      particles,
      img: megImg
    };
  }

  function renderFrame(now) {
    ctx.clearRect(0, 0, width, height);

    // Draw background sparks
    if (!reducedMotion) {
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        s.y -= s.vy;
        s.x += Math.sin(s.y * s.freq + s.phase) * s.amp;
        if (s.y < -20) {
          sparks[i] = createSpark(false);
        }
        const [r, g, b] = s.color;
        ctx.save();
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${s.alpha})`;
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.9)`;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Draw initial-load Megatron pixel reveal
    if (introState) {
      const elapsed = now - introState.start;
      const total = INTRO_IN + INTRO_HOLD + INTRO_OUT;

      if (elapsed >= total || morphState) {
        introState = null;
        if (heroContent) heroContent.classList.remove('intro-dim');
      } else {
        let pixelAlpha = 0.95;
        let imgAlpha = 0;

        if (elapsed < INTRO_IN) {
          const t = easeInOutCubic(elapsed / INTRO_IN);
          pixelAlpha = 0.95 * t;
          if (t > 0.78) {
            imgAlpha = ((t - 0.78) / 0.22) * 0.45;
          }
        } else if (elapsed < INTRO_IN + INTRO_HOLD) {
          const ht = (elapsed - INTRO_IN) / INTRO_HOLD;
          // Crossfade smoothly to crisp megatron.png in the middle of the hold, then back to pixels
          const bell = Math.sin(ht * Math.PI);
          imgAlpha = 0.45 + 0.55 * bell;
          pixelAlpha = 0.95 * (1 - 0.65 * bell);
        } else {
          const ot = (elapsed - INTRO_IN - INTRO_HOLD) / INTRO_OUT;
          pixelAlpha = 0.95 * (1 - easeInOutCubic(ot));
          imgAlpha = Math.max(0, 0.45 * (1 - ot / 0.25));
          if (ot > 0.35 && heroContent) {
            heroContent.classList.remove('intro-dim');
          }
        }

        const ps = introState.particles;
        for (let i = 0; i < ps.length; i++) {
          const p = ps[i];
          let x, y;
          if (elapsed < INTRO_IN) {
            const t = easeInOutCubic(elapsed / INTRO_IN);
            x = p.sx + (p.rx - p.sx) * t;
            y = p.sy + (p.ry - p.sy) * t;
          } else if (elapsed < INTRO_IN + INTRO_HOLD) {
            x = p.rx;
            y = p.ry;
          } else {
            const t = easeInOutCubic((elapsed - INTRO_IN - INTRO_HOLD) / INTRO_OUT);
            x = p.rx + (p.ex - p.rx) * t;
            y = p.ry + (p.ey - p.ry) * t;
          }
          ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${pixelAlpha})`;
          ctx.fillRect(x, y, 2.8, 2.8);
        }

        if (introState.img && imgAlpha > 0.01) {
          const box = getRobotBox();
          const aspect = introState.img.naturalWidth / (introState.img.naturalHeight || 1);
          const drawH = box.size;
          const drawW = drawH * aspect;
          const dx = (width - drawW) / 2;
          const dy = (height - drawH) / 2;
          ctx.save();
          ctx.globalAlpha = imgAlpha;
          ctx.drawImage(introState.img, dx, dy, drawW, drawH);
          ctx.restore();
        }
      }
    }

    // Draw morph easter egg
    if (morphState) {
      const elapsed = now - morphState.start;
      const total = INTRO + HOLD + MORPH + SETTLE;

      if (elapsed >= total) {
        morphState = null;
        if (heroContent) heroContent.classList.remove('morphing');
      } else {
        let fade = 1;
        if (elapsed > INTRO + HOLD + MORPH) {
          fade = 1 - (elapsed - (INTRO + HOLD + MORPH)) / SETTLE;
        }

        const ps = morphState.particles;
        for (let i = 0; i < ps.length; i++) {
          const p = ps[i];
          let x, y, r, g, b;

          if (elapsed < INTRO) {
            const t = easeInOutCubic(elapsed / INTRO);
            x = p.sx + (p.rx - p.sx) * t;
            y = p.sy + (p.ry - p.sy) * t;
            r = p.rr;
            g = p.rg;
            b = p.rb;
          } else if (elapsed < INTRO + HOLD) {
            x = p.rx;
            y = p.ry;
            r = p.rr;
            g = p.rg;
            b = p.rb;
          } else {
            const mElapsed = Math.min(MORPH, elapsed - INTRO - HOLD);
            const t = easeInOutCubic(mElapsed / MORPH);
            x = p.rx + (p.tx - p.rx) * t;
            y = p.ry + (p.ty - p.ry) * t;
            r = Math.round(p.rr + (p.tr - p.rr) * t);
            g = Math.round(p.rg + (p.tg - p.rg) * t);
            b = Math.round(p.rb + (p.tb - p.rb) * t);
          }

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${fade})`;
          ctx.fillRect(x, y, 2.5, 2.5);
        }
      }
    }

    if (!reducedMotion) {
      requestAnimationFrame(renderFrame);
    }
  }

  if (!reducedMotion) {
    startIntroMegatron();
    requestAnimationFrame(renderFrame);
  }
})();
