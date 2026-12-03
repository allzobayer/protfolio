"use strict";

const root = document.documentElement;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- FOOTER YEAR ---------- */
const yearElement = document.getElementById("y");
if (yearElement) yearElement.textContent = new Date().getFullYear();

/* ---------- THEME TOGGLE ---------- */
const themeToggle = document.getElementById("theme-toggle");
const themeColor = document.getElementById("theme-color");

function syncThemeUI() {
  const isLight = root.getAttribute("data-theme") === "light";
  themeToggle?.setAttribute("aria-pressed", String(isLight));
  themeToggle?.setAttribute(
    "aria-label",
    isLight ? "Switch to dark theme" : "Switch to light theme"
  );
  themeColor?.setAttribute("content", isLight ? "#f4f7fa" : "#0b1220");
}

syncThemeUI();

themeToggle?.addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  try { localStorage.setItem("theme", next); } catch (e) {}
  syncThemeUI();
});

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
const bgGrid = document.querySelector(".bg-grid");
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
  /* 8. Parallax grid: shift by a fraction of scroll, wrapped to the 56px pattern */
  if (bgGrid && !prefersReducedMotion.matches) {
    bgGrid.style.transform = `translateY(${-(y * 0.15 % 56)}px)`;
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
    const size = 1.5 + Math.random() * 2;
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
