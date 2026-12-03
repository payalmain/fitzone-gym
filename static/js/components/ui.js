export function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function showToast(message, type = "success") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const el = document.createElement("div");
  el.className = `toast ${type === "error" ? "error" : ""}`;
  el.innerHTML = `<strong style="display:block;margin-bottom:2px;color:${
    type === "error" ? "#fca5a5" : "#a3e635"
  };">${type === "error" ? "Attention" : "FITZONE"}</strong><span>${esc(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    setTimeout(() => el.remove(), 220);
  }, 4200);
}

export function openModal(html, wide = false) {
  const backdrop = document.getElementById("app-modal");
  const panel = document.getElementById("app-modal-panel");
  const body = document.getElementById("app-modal-body");
  if (!backdrop || !panel || !body) return;
  panel.classList.toggle("wide", Boolean(wide));
  body.innerHTML = html;
  backdrop.classList.add("open");
  document.body.style.overflow = "hidden";
}

export function closeModal() {
  const backdrop = document.getElementById("app-modal");
  if (!backdrop) return;
  backdrop.classList.remove("open");
  document.body.style.overflow = "";
}

export function bindModalShell() {
  const backdrop = document.getElementById("app-modal");
  const closeBtn = document.getElementById("app-modal-close");
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (backdrop) {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}

export function initRevealObserver() {
  const elements = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    elements.forEach((el) => el.classList.add("visible"));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  elements.forEach((el) => observer.observe(el));
}

export function animateCounters(targets) {
  targets.forEach((el) => {
    const end = Number(el.dataset.target || 0);
    const suffix = el.dataset.suffix || "";
    const duration = 900;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.round(end * eased);
      el.innerHTML = `${val.toLocaleString()}<span>${esc(suffix)}</span>`;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
