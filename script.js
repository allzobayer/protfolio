"use strict";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- FOOTER YEAR ---------- */
const yearElement = document.getElementById("y");
if (yearElement) yearElement.textContent = new Date().getFullYear();

/* ---------- MOBILE MENU ---------- */
const navToggle = document.getElementById("nav-toggle");
const primaryNav = document.getElementById("primary-nav");

function setMenu(open) {
  primaryNav?.classList.toggle("open", open);
  navToggle?.setAttribute("aria-expanded", String(open));
  navToggle?.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}

navToggle?.addEventListener("click", () => {
  setMenu(navToggle.getAttribute("aria-expanded") !== "true");
});

primaryNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && primaryNav?.classList.contains("open")) {
    setMenu(false);
    navToggle?.focus();
  }
});

document.addEventListener("click", (event) => {
  if (!primaryNav?.classList.contains("open")) return;
  if (!event.target.closest(".nav")) setMenu(false);
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 900) setMenu(false);
});

/* ---------- SCROLL: HEADER, PROGRESS, BACK TO TOP ---------- */
const header = document.getElementById("site-header");
const progress = document.getElementById("scroll-progress");
const toTop = document.getElementById("to-top");
const scrollDown = document.querySelector(".scroll-down");
let scrollTicking = false;

function updateScrollUI() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  header?.classList.toggle("scrolled", y > 8);
  toTop?.classList.toggle("show", y > 400);
  scrollDown?.classList.toggle("hide", y > 80);
  if (progress) {
    progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
  }
  scrollTicking = false;
}

window.addEventListener(
  "scroll",
  () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  },
  { passive: true }
);
updateScrollUI();

toTop?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion.matches ? "auto" : "smooth" });
});

/* ---------- COPY EMAIL ---------- */
const copyEmailButton = document.getElementById("copy-email");
const copyStatus = document.getElementById("copy-status");
let copyResetTimer;

copyEmailButton?.addEventListener("click", async () => {
  const email = copyEmailButton.dataset.email || "zobayer255@gmail.com";
  let copied = false;

  try {
    await navigator.clipboard.writeText(email);
    copied = true;
  } catch (e) {
    const textarea = document.createElement("textarea");
    textarea.value = email;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try { copied = document.execCommand("copy"); } catch (err) {}
    textarea.remove();
  }

  copyEmailButton.textContent = copied ? "copied ✓" : email;
  if (copyStatus) {
    copyStatus.textContent = copied
      ? "Email copied to clipboard."
      : `Copy this email: ${email}`;
  }

  window.clearTimeout(copyResetTimer);
  copyResetTimer = window.setTimeout(() => {
    copyEmailButton.textContent = "Copy Email";
    if (copyStatus) copyStatus.textContent = "";
  }, 2600);
});

/* ---------- CONTACT FORM (opens the visitor's email app) ---------- */
const contactForm = document.getElementById("contact-form");

contactForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(contactForm);
  const name = String(data.get("name") || "").trim();
  const email = String(data.get("email") || "").trim();
  const message = String(data.get("message") || "").trim();
  const subject = encodeURIComponent(`Portfolio message from ${name}`);
  const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
  window.location.href = `mailto:zobayer255@gmail.com?subject=${subject}&body=${body}`;
});

/* ---------- TYPING ANIMATION ---------- */
const phrases = [
  "Python Developer.",
  "Backend Learner.",
  "Automation Enthusiast.",
  "Future Problem Solver."
];
const typedEl = document.getElementById("typed-text");

if (typedEl) {
  if (prefersReducedMotion.matches) {
    typedEl.textContent = phrases[0];
  } else {
    let phraseIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timer;

    const type = () => {
      if (document.hidden) {
        timer = window.setTimeout(type, 500);
        return;
      }

      const current = phrases[phraseIndex];

      if (!deleting) {
        charIndex += 1;
        typedEl.textContent = current.slice(0, charIndex);
        if (charIndex === current.length) {
          deleting = true;
          timer = window.setTimeout(type, 1400);
          return;
        }
      } else {
        charIndex -= 1;
        typedEl.textContent = current.slice(0, charIndex);
        if (charIndex === 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
        }
      }

      timer = window.setTimeout(type, deleting ? 40 : 80);
    };

    typedEl.textContent = "";
    timer = window.setTimeout(type, 350);
    window.addEventListener("pagehide", () => window.clearTimeout(timer), { once: true });
  }
}

/* ---------- SCROLL REVEAL (7. staggered fade+slide) ---------- */
document.querySelectorAll(".card, .stack-group, .roadmap li, .facts li").forEach((el, i) => {
  el.classList.add("reveal", "reveal-item");
  el.style.setProperty("--reveal-delay", `${(i % 3) * 90}ms`);
});
const revealElements = document.querySelectorAll(".reveal");

if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
  revealElements.forEach((el) => el.classList.add("visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
  );
  revealElements.forEach((el) => revealObserver.observe(el));
}

/* ---------- ACTIVE NAV LINK ---------- */
const navLinks = [...document.querySelectorAll("#primary-nav a")];
const navById = new Map(navLinks.map((link) => [link.getAttribute("href")?.slice(1), link]));
const observedSections = [...document.querySelectorAll("main section[id]")]
  .filter((section) => navById.has(section.id));

if ("IntersectionObserver" in window && observedSections.length) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const isActive = link === navById.get(entry.target.id);
          link.classList.toggle("active", isActive);
          if (isActive) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-35% 0px -55% 0px" }
  );
  observedSections.forEach((section) => navObserver.observe(section));
}

/* ---------- 3D / ANIMATION EFFECTS ---------- */
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const pointerEffectsOK = () =>
  !prefersReducedMotion.matches && finePointer.matches && window.innerWidth > 900;

/* 3. Particle stars (capped, decorative) */
const particlesBox = document.getElementById("particles");
if (particlesBox && !prefersReducedMotion.matches) {
  const count = window.innerWidth <= 560 ? 18 : 42;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i += 1) {
    const p = document.createElement("span");
    const size = 0.8 + Math.random() * 1;
    p.className = "particle";
    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    p.style.left = `${Math.random() * 100}%`;
    p.style.top = `${Math.random() * 100}%`;
    p.style.setProperty("--tw-dur", `${3 + Math.random() * 4}s`);
    p.style.setProperty("--tw-delay", `${Math.random() * 5}s`);
    frag.appendChild(p);
  }
  particlesBox.appendChild(frag);
}

/* 1 + 5. Pointer tilt (terminal max 8deg, cards max 5deg), rAF-throttled */
function addTilt(el, maxDeg) {
  let raf = null;
  el.addEventListener("pointermove", (event) => {
    if (!pointerEffectsOK() || raf) return;
    raf = window.requestAnimationFrame(() => {
      raf = null;
      const rect = el.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      el.style.setProperty("--ry", `${(px - 0.5) * 2 * maxDeg}deg`);
      el.style.setProperty("--rx", `${(0.5 - py) * 2 * maxDeg}deg`);
      el.style.setProperty("--mx", `${px * 100}%`);
      el.style.setProperty("--my", `${py * 100}%`);
      el.classList.add("tilting");
    });
  });
  el.addEventListener("pointerleave", () => {
    if (raf) window.cancelAnimationFrame(raf);
    raf = null;
    el.classList.remove("tilting");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  });
}
const terminal = document.querySelector(".terminal");
if (terminal) addTilt(terminal, 8);
document.querySelectorAll(".card").forEach((card) => addTilt(card, 5));

/* 9. Magnetic hero buttons */
document.querySelectorAll(".hero .cta .btn").forEach((btn) => {
  let raf = null;
  btn.addEventListener("pointermove", (event) => {
    if (!pointerEffectsOK() || raf) return;
    raf = window.requestAnimationFrame(() => {
      raf = null;
      const rect = btn.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      btn.style.transform = `translate(${dx * 0.18}px, ${dy * 0.28 - 2}px)`;
    });
  });
  btn.addEventListener("pointerleave", () => {
    if (raf) window.cancelAnimationFrame(raf);
    raf = null;
    btn.style.transform = "";
  });
});

/* 10. Cursor glow (desktop only, rAF-throttled) */
const cursorGlow = document.getElementById("cursor-glow");
if (cursorGlow) {
  let raf = null;
  let lastX = 0;
  let lastY = 0;
  window.addEventListener(
    "pointermove",
    (event) => {
      if (!pointerEffectsOK()) {
        cursorGlow.classList.remove("active");
        return;
      }
      lastX = event.clientX;
      lastY = event.clientY;
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = null;
        cursorGlow.style.transform = `translate3d(${lastX - 170}px, ${lastY - 170}px, 0)`;
        cursorGlow.classList.add("active");
      });
    },
    { passive: true }
  );
  document.documentElement.addEventListener("pointerleave", () => {
    cursorGlow.classList.remove("active");
  });
}

/* ---------- BACKGROUND: STIPPLE-GRAIN SPHERE (light only, no dark mode) ----------
   Replaces the old grid lines. Thousands of tiny dots form a huge,
   soft-edged sphere whose density clouds slowly morph (jir-jir grain). */
(function initGrainBackground() {
  const canvas = document.getElementById("bg-grain");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let points = [];
  let zPoints = [];
  const pointer = { x: -9999, y: -9999 };

  /* Deterministic pseudo-random so the grain structure is stable. */
  let seed = 123456789;
  function rand() {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  }

  function buildPoints() {
    seed = 123456789;
    points = [];
    const target = width <= 560 ? 3400 : 7200;
    let guard = target * 30;
    while (points.length < target && guard-- > 0) {
      /* Sample inside a unit disc. */
      const angle = rand() * Math.PI * 2;
      const radius = Math.sqrt(rand());
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      /* Density: feathered rim band + lower-center cloud + sparse core. */
      const rim = Math.exp(-Math.pow((radius - 0.88) / 0.16, 2));
      const lowerCloud = Math.exp(-Math.pow((y - 0.35) / 0.38, 2)) * (1 - radius * 0.55);
      const upperRight = Math.exp(-Math.pow((x - 0.45) / 0.5, 2) - Math.pow((y + 0.45) / 0.45, 2));
      const density = 0.08 + rim * 0.75 + lowerCloud * 0.55 + upperRight * 0.45;
      if (rand() > density) continue;
      points.push({
        x, y, radius, angle,
        phase: rand() * Math.PI * 2,
        size: rand() < 0.22 ? 1.1 : 0.8,
        teal: rand() < 0.16,
        baseAlpha: 0.16 + Math.min(density, 1.2) * 0.18,
      });
    }
  }

  /* 3D letter Z (Zobayer) made of grain dots, extruded in depth. */
  function buildZPoints() {
    zPoints = [];
    const step = width <= 560 ? 0.07 : 0.05;
    for (let x = -1; x <= 1; x += step) {
      for (let y = -1; y <= 1; y += step) {
        const inZ = y > 0.68 || y < -0.68 || Math.abs(y - 0.8 * x) < 0.2;
        if (!inZ) continue;
        for (const depth of [-0.22, -0.11, 0, 0.11, 0.22]) {
          zPoints.push({
            x: x + (rand() - 0.5) * 0.03,
            y: y + (rand() - 0.5) * 0.03,
            depth,
            teal: rand() < 0.45,
            phase: rand() * Math.PI * 2,
          });
        }
      }
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildPoints();
    buildZPoints();
    draw(performance.now(), true);
  }

  function draw(now, force) {
    if (!width || !height) return;
    const t = now * 0.001;
    ctx.clearRect(0, 0, width, height);
    /* Huge sphere, center left of middle, overfilling the viewport. */
    const cx = width * 0.38 + Math.sin(t * 0.07) * width * 0.015;
    const cy = height * 0.52 + Math.cos(t * 0.055) * height * 0.02;
    const R = Math.max(width, height) * 0.5;
    for (const p of points) {
      /* Slow morph: density waves travel across the sphere. */
      const wave = 0.5 + 0.5 * Math.sin(t * 0.8 + p.angle * 2.2 + p.radius * 5.5 + p.phase * 0.35);
      const shimmer = 0.75 + 0.25 * Math.sin(t * 2.4 + p.phase * 7.0);
      let alpha = p.baseAlpha * (0.55 + wave * 0.75) * shimmer;
      const drift = 10 * Math.sin(t * 0.45 + p.phase);
      const rot = t * 0.06;
      const rx = p.x * Math.cos(rot) - p.y * Math.sin(rot);
      const ry = p.x * Math.sin(rot) + p.y * Math.cos(rot);
      const px = cx + rx * R + Math.cos(p.angle + Math.PI / 2) * drift;
      const py = cy + ry * R + Math.sin(p.angle + Math.PI / 2) * drift;
      /* Gentle pointer glow: nearby grain brightens slightly. */
      const dx = px - pointer.x;
      const dy = py - pointer.y;
      const dist2 = dx * dx + dy * dy;
      if (dist2 < 19600) alpha += (1 - Math.sqrt(dist2) / 140) * 0.35;
      if (alpha <= 0.015) continue;
      ctx.fillStyle = p.teal
        ? `rgba(15, 118, 110, ${Math.min(alpha, 0.4)})`
        : `rgba(45, 55, 72, ${Math.min(alpha, 0.26)})`;
      ctx.fillRect(px, py, p.size, p.size);
    }

    /* Rotating 3D Z behind all content, like Earth spinning in place. */
    const zCx = width <= 560 ? width * 0.5 : width * 0.78;
    const zCy = height * 0.46 + Math.sin(t * 0.5) * 10;
    const zScale = Math.min(width, height) * (width <= 560 ? 0.3 : 0.4);
    const theta = t * 0.45;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const tilt = 0.18;
    for (const p of zPoints) {
      const xr = p.x * cosT + p.depth * sinT;
      const zr = -p.x * sinT + p.depth * cosT;
      const yr = p.y * Math.cos(tilt) - zr * Math.sin(tilt);
      const persp = 1 + zr * 0.35;
      const px = zCx + xr * zScale * persp;
      const py = zCy - yr * zScale * persp;
      const alpha = (0.07 + (zr + 0.6) * 0.13) * (0.8 + 0.2 * Math.sin(t * 2 + p.phase));
      const size = 0.7 + (zr + 0.6) * 0.7;
      ctx.fillStyle = p.teal
        ? `rgba(13, 148, 136, ${Math.min(alpha, 0.28)})`
        : `rgba(30, 41, 59, ${Math.min(alpha, 0.26)})`;
      ctx.fillRect(px, py, size, size);
    }
    if (force) return;
  }

  let rafId = null;
  let lastFrame = 0;
  function loop(now) {
    rafId = window.requestAnimationFrame(loop);
    if (now - lastFrame < 33) return; /* ~30fps is plenty for grain */
    lastFrame = now;
    draw(now, false);
  }
  function start() {
    if (rafId === null) { /* grain always animates, even if OS reduced-motion is on */
      rafId = window.requestAnimationFrame(loop);
    }
  }
  function stop() {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    rafId = null;
  }

  window.addEventListener("pointermove", (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }, { passive: true });
  window.addEventListener("pointerleave", () => { pointer.x = -9999; pointer.y = -9999; });
  let resizeTimer;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 150);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(); else start();
  });

  resize();
  start();
})();
