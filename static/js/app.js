import { api } from "./api.js";
import { initCalculators } from "./components/calculators.js";
import {
  openAuthModal,
  openBlogModal,
  openMemberPortalModal,
  openMembershipFlowModal,
  openProgramModal,
  openTrainerModal,
} from "./components/modals.js";
import {
  animateCounters,
  bindModalShell,
  esc,
  initRevealObserver,
  openModal,
  closeModal,
  showToast,
} from "./components/ui.js";

const state = {
  overview: null,
  classes: [],
  activeProgramFilter: "All",
  activeScheduleDay: "Monday",
  user: api.getStoredUser(),
};

document.addEventListener("DOMContentLoaded", async () => {
  bindModalShell();
  bindNavbar();
  bindMobileDrawer();
  initCalculators();
  bindContactForm();
  bindNewsletterForm();

  updateNavAuthState();
  await loadSiteData();
  initRevealObserver();
});

function bindNavbar() {
  const nav = document.getElementById("navbar");
  window.addEventListener("scroll", () => {
    nav?.classList.toggle("scrolled", window.scrollY > 36);
  });
}

function bindMobileDrawer() {
  const toggle = document.getElementById("mobile-toggle");
  const drawer = document.getElementById("mobile-drawer");
  if (!toggle || !drawer) return;

  const setOpen = (open) => {
    drawer.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.style.overflow = open ? "hidden" : "";
  };

  toggle.addEventListener("click", () => setOpen(!drawer.classList.contains("open")));
  drawer.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("click", () => setOpen(false));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("open")) setOpen(false);
  });
}

function updateNavAuthState() {
  const authBtn = document.getElementById("nav-auth-btn");
  const mobileAuthBtn = document.getElementById("mobile-auth-btn");
  const handler = () => {
    if (state.user) {
      openMemberPortalModal(
        state.user,
        (updated) => {
          state.user = updated;
          updateNavAuthState();
        },
        () => {
          state.user = null;
          updateNavAuthState();
          refreshSchedule();
        },
        refreshSchedule
      );
    } else {
      openAuthModal("login", async (loggedIn) => {
        state.user = loggedIn;
        updateNavAuthState();
        await refreshSchedule();
      });
    }
  };

  if (authBtn) {
    authBtn.textContent = state.user ? `Hi, ${state.user.full_name.split(" ")[0]}` : "Member Sign In";
    authBtn.onclick = handler;
  }
  if (mobileAuthBtn) {
    mobileAuthBtn.textContent = state.user ? `Member Hub (${state.user.full_name.split(" ")[0]})` : "Member Sign In / Join";
    mobileAuthBtn.onclick = handler;
  }
}

async function loadSiteData() {
  try {
    const [overview, classes] = await Promise.all([
      api.get("/api/overview"),
      api.get("/api/classes"),
    ]);
    state.overview = overview;
    state.classes = classes;

    const modeBadge = document.getElementById("mode-badge-text");
    if (modeBadge) {
      modeBadge.textContent = overview.mode === "production" ? "Live PostgreSQL" : "Interactive Demo";
    }

    renderHeroStats(overview.stats);
    renderPrograms(overview.programs);
    renderTrainers(overview.trainers);
    renderPlans(overview.plans);
    renderScheduleSection();
    renderTransformations(overview.transformations);
    renderBlogs(overview.blogs);
    renderTestimonials(overview.testimonials);
    renderFaqs(overview.faqs);
  } catch (err) {
    showToast(`Failed to load gym data: ${err.message}`, "error");
  }
}

async function refreshSchedule() {
  try {
    state.classes = await api.get("/api/classes");
    renderScheduleSection();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderHeroStats(stats) {
  const container = document.getElementById("hero-stats");
  if (!container || !stats) return;
  const items = [
    { value: stats.members, suffix: "+", label: "Active Members" },
    { value: stats.trainers, suffix: "+", label: "Certified Trainers" },
    { value: stats.experience_years, suffix: " Yrs", label: "Club Experience" },
    { value: stats.weekly_classes, suffix: "+", label: "Weekly Classes" },
  ];
  container.innerHTML = items
    .map(
      (item) => `
      <div class="stat-card">
        <div class="stat-value counter-val" data-target="${item.value}" data-suffix="${esc(item.suffix)}">0</div>
        <div class="stat-label">${esc(item.label)}</div>
      </div>`
    )
    .join("");
  animateCounters(container.querySelectorAll(".counter-val"));
}

function renderPrograms(programs) {
  const filterWrap = document.getElementById("program-filters");
  const grid = document.getElementById("programs-grid");
  if (!grid || !programs) return;

  const categories = ["All", "Strength & Muscle", "Conditioning & Fat Loss", "Coaching & Mind"];
  const mapGroup = (p) => {
    if (["weight-training", "strength-training", "muscle-building"].includes(p.slug)) return "Strength & Muscle";
    if (["cardio-training", "crossfit", "weight-loss"].includes(p.slug)) return "Conditioning & Fat Loss";
    return "Coaching & Mind";
  };

  if (filterWrap) {
    filterWrap.innerHTML = categories
      .map(
        (cat) =>
          `<button class="pill-btn ${state.activeProgramFilter === cat ? "active" : ""}" data-pcat="${esc(cat)}">${esc(cat)}</button>`
      )
      .join("");
    filterWrap.querySelectorAll("[data-pcat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeProgramFilter = btn.dataset.pcat;
        renderPrograms(programs);
      });
    });
  }

  const visible =
    state.activeProgramFilter === "All"
      ? programs
      : programs.filter((p) => mapGroup(p) === state.activeProgramFilter);

  grid.innerHTML = visible
    .map(
      (p) => `
      <article class="card">
        <div class="card-media">
          <img src="${esc(p.image_url)}" alt="${esc(p.title)}" loading="lazy" />
          <span class="card-badge">${esc(p.difficulty)}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(p.title)}</h3>
          <p class="card-text">${esc(p.tagline)}</p>
          <div class="card-meta">
            <span>⏱ ${esc(p.duration)}</span>
            <button class="btn btn-outline btn-sm prog-details-btn" data-slug="${esc(p.slug)}">Details →</button>
          </div>
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".prog-details-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prog = programs.find((p) => p.slug === btn.dataset.slug);
      if (prog) {
        openProgramModal(prog, () => {
          document.getElementById("schedule")?.scrollIntoView({ behavior: "smooth" });
        });
      }
    });
  });
}

function renderTrainers(trainers) {
  const grid = document.getElementById("trainers-grid");
  if (!grid || !trainers) return;

  grid.innerHTML = trainers
    .map(
      (t) => `
      <article class="card">
        <div class="card-media trainer-media">
          <img src="${esc(t.image_url)}" alt="${esc(t.name)}" loading="lazy" />
          <span class="card-badge">${esc(t.experience_years)} Yrs Exp</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(t.name)}</h3>
          <p style="font-size:0.84rem;color:var(--accent-orange);font-weight:700;margin-bottom:8px;">${esc(t.role)}</p>
          <p class="card-text">${esc(t.specialization)}</p>
          <div class="cert-list">
            ${(t.certifications || []).map((c) => `<span class="cert-chip">${esc(c)}</span>`).join("")}
          </div>
          <div class="card-meta">
            <span>★ ${esc(t.rating)} · ${esc(t.clients_transformed)}+ clients</span>
            <button class="btn btn-primary btn-sm trainer-profile-btn" data-id="${t.id}">View Profile</button>
          </div>
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".trainer-profile-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const trainer = trainers.find((t) => t.id === Number(btn.dataset.id));
      if (trainer) openTrainerModal(trainer, state.classes, handleBookClass);
    });
  });
}

function renderPlans(plans) {
  const grid = document.getElementById("plans-grid");
  if (!grid || !plans) return;

  grid.innerHTML = plans
    .map(
      (plan) => `
      <article class="plan-card ${plan.is_popular ? "popular" : ""}">
        <span class="plan-badge">${esc(plan.badge || plan.billing_cycle)}</span>
        <h3 style="font-family:var(--font-display);font-size:1.6rem;">${esc(plan.name)} – ${esc(plan.billing_cycle)}</h3>
        <div class="plan-price-row">
          <span class="plan-price">$${esc(plan.price)}</span>
          ${plan.original_price ? `<span class="plan-original">$${esc(plan.original_price)}</span>` : ""}
          <span class="plan-cycle">/ ${esc(plan.duration_months)} ${plan.duration_months === 1 ? "month" : "months"}</span>
        </div>
        <div class="plan-specs">
          <div><strong style="color:var(--accent-lime);">Access:</strong> ${esc(plan.workout_access)}</div>
          <div><strong style="color:var(--accent-orange);">PT Included:</strong> ${esc(plan.pt_availability)}</div>
        </div>
        <ul class="plan-features">
          ${(plan.features || []).map((f) => `<li><span class="check-icon">✓</span><span>${esc(f)}</span></li>`).join("")}
        </ul>
        <button class="btn ${plan.is_popular ? "btn-primary" : "btn-outline"} btn-lg join-plan-btn" data-plan-id="${plan.id}" style="width:100%;">
          Join ${esc(plan.name)} Now
        </button>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".join-plan-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const plan = plans.find((p) => p.id === Number(btn.dataset.planId));
      if (plan) {
        openMembershipFlowModal(plan, state.user, (updatedUser) => {
          state.user = updatedUser;
          updateNavAuthState();
        });
      }
    });
  });
}

function renderScheduleSection() {
  const daysWrap = document.getElementById("schedule-days");
  const grid = document.getElementById("schedule-grid");
  if (!daysWrap || !grid) return;

  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "All"];
  daysWrap.innerHTML = days
    .map(
      (d) =>
        `<button class="pill-btn ${state.activeScheduleDay === d ? "active" : ""}" data-sday="${esc(d)}">${esc(d)}</button>`
    )
    .join("");

  daysWrap.querySelectorAll("[data-sday]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeScheduleDay = btn.dataset.sday;
      renderScheduleSection();
    });
  });

  const filtered =
    state.activeScheduleDay === "All"
      ? state.classes
      : state.classes.filter((c) => c.day_of_week === state.activeScheduleDay);

  if (!filtered.length) {
    grid.innerHTML = `<p style="color:var(--text-secondary);">No classes scheduled for this day.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((c) => {
      const pct = Math.min(100, Math.round((c.booked_count / Math.max(1, c.capacity)) * 100));
      const seatClass = c.is_full ? "soldout" : c.seats_available <= 4 ? "low" : "ok";
      const seatText = c.is_full ? "0 Seats · Sold Out" : `${c.seats_available} / ${c.capacity} Seats Left`;

      let actionHtml = "";
      if (c.already_booked) {
        actionHtml = `<button class="btn btn-lime btn-sm" disabled>✓ Seat Confirmed</button>`;
      } else if (c.is_full) {
        actionHtml = `<button class="btn btn-outline btn-sm" disabled title="No seats available">Sold Out</button>`;
      } else {
        actionHtml = `<button class="btn btn-primary btn-sm book-class-btn" data-class-id="${c.id}">Book Class</button>`;
      }

      return `
        <article class="class-card ${c.is_full ? "full" : ""}">
          <div class="class-top">
            <span class="class-day-tag">${esc(c.day_of_week)} · ${esc(c.start_time)} – ${esc(c.end_time)}</span>
            <span class="seat-pill ${seatClass}">${esc(seatText)}</span>
          </div>
          <div>
            <h3 style="font-family:var(--font-display);font-size:1.2rem;margin-bottom:4px;">${esc(c.title)}</h3>
            <span style="font-size:0.82rem;color:var(--text-secondary);">${esc(c.room)} · ${esc(c.intensity)}</span>
          </div>
          <div class="class-trainer-row">
            <img src="${esc(c.trainer_image)}" alt="${esc(c.trainer_name)}" />
            <div>
              <div style="font-size:0.88rem;font-weight:700;">${esc(c.trainer_name)}</div>
              <div style="font-size:0.75rem;color:var(--text-muted);">${esc(c.duration_mins)} mins coached session</div>
            </div>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${c.is_full ? "full" : ""}" style="width:${pct}%;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <span style="font-size:0.8rem;color:var(--text-muted);">${esc(c.booked_count)} enrolled</span>
            ${actionHtml}
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".book-class-btn").forEach((btn) => {
    btn.addEventListener("click", () => handleBookClass(Number(btn.dataset.classId)));
  });
}

async function handleBookClass(classId) {
  const gymClass = state.classes.find((c) => c.id === classId);
  if (!gymClass) return;

  if (gymClass.is_full || gymClass.seats_available <= 0) {
    showToast("This class has no seats available.", "error");
    return;
  }

  if (!state.user) {
    openAuthModal("login", async (loggedIn) => {
      state.user = loggedIn;
      updateNavAuthState();
      await refreshSchedule();
      await handleBookClass(classId);
    });
    return;
  }

  openModal(`
    <div>
      <span class="eyebrow orange">Confirm Class Booking</span>
      <h2 style="font-family:var(--font-display);font-size:1.75rem;margin-bottom:8px;">${esc(gymClass.title)}</h2>
      <p style="color:var(--text-secondary);margin-bottom:16px;">
        ${esc(gymClass.day_of_week)} · ${esc(gymClass.start_time)} – ${esc(gymClass.end_time)} · Led by <strong>${esc(gymClass.trainer_name)}</strong>
      </p>
      <div class="plan-specs" style="margin-top:0;">
        <div><strong>Location:</strong> ${esc(gymClass.room)}</div>
        <div><strong>Remaining Seats:</strong> ${esc(gymClass.seats_available)} of ${esc(gymClass.capacity)}</div>
        <div><strong>Athlete:</strong> ${esc(state.user.full_name)}</div>
      </div>
      <div class="form-group">
        <label for="booking-notes">Coach Note (Optional — injuries, goals, scaling)</label>
        <input id="booking-notes" class="form-control" placeholder="e.g. Working on snatch mobility" maxlength="200" />
      </div>
      <div id="booking-modal-err"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;">
        <button type="button" id="cancel-book-modal" class="btn btn-outline">Cancel</button>
        <button type="button" id="confirm-book-modal" class="btn btn-primary">Confirm Seat</button>
      </div>
    </div>
  `);

  document.getElementById("cancel-book-modal")?.addEventListener("click", closeModal);
  document.getElementById("confirm-book-modal")?.addEventListener("click", async () => {
    const confirmBtn = document.getElementById("confirm-book-modal");
    confirmBtn.disabled = true;
    confirmBtn.textContent = "Reserving seat...";
    try {
      const notes = document.getElementById("booking-notes").value.trim();
      const res = await api.post(`/api/classes/${classId}/book`, { notes });
      await refreshSchedule();
      openModal(`
        <div style="text-align:center;padding:12px 0;">
          <div style="width:64px;height:64px;border-radius:50%;background:var(--accent-lime-soft);color:var(--accent-lime);display:grid;place-items:center;font-size:1.8rem;margin:0 auto 16px;">✓</div>
          <span class="eyebrow">Booking Confirmed</span>
          <h2 style="font-family:var(--font-display);font-size:1.85rem;margin-bottom:8px;">You're In!</h2>
          <p style="color:var(--text-secondary);margin-bottom:18px;">${esc(res.message)}</p>
          <div class="plan-specs" style="text-align:left;">
            <div><strong>Booking Reference:</strong> <span style="color:var(--accent-lime);">${esc(res.booking.booking_reference)}</span></div>
            <div><strong>Class:</strong> ${esc(res.booking.class_title)}</div>
            <div><strong>Schedule:</strong> ${esc(res.booking.day_of_week)} · ${esc(res.booking.start_time)}</div>
            <div><strong>Studio:</strong> ${esc(res.booking.room)}</div>
          </div>
          <button id="done-booking-btn" class="btn btn-primary" style="margin-top:16px;">Done</button>
        </div>
      `);
      document.getElementById("done-booking-btn")?.addEventListener("click", closeModal);
    } catch (err) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = "Confirm Seat";
      const errBox = document.getElementById("booking-modal-err");
      if (errBox) errBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
      await refreshSchedule();
    }
  });
}

function renderTransformations(items) {
  const grid = document.getElementById("transformations-grid");
  if (!grid || !items) return;

  grid.innerHTML = items
    .map(
      (tr) => `
      <article class="card">
        <div class="card-media">
          <img src="${esc(tr.image_url)}" alt="${esc(tr.member_name)} transformation" loading="lazy" />
          <span class="card-badge">${esc(tr.duration_weeks)} Weeks</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(tr.member_name)}, ${esc(tr.age)}</h3>
          <p style="color:var(--accent-lime);font-weight:800;font-size:0.9rem;margin-bottom:12px;">${esc(tr.weight_change)}</p>
          <div class="transform-badges">
            <div class="transform-stat"><small style="color:var(--text-muted);display:block;">BEFORE</small><strong>${esc(tr.before_stats)}</strong></div>
            <div class="transform-stat"><small style="color:var(--accent-lime);display:block;">AFTER</small><strong>${esc(tr.after_stats)}</strong></div>
          </div>
          <p class="card-text" style="font-style:italic;">"${esc(tr.quote)}"</p>
          <div class="card-meta"><span>Program: <strong>${esc(tr.program_used)}</strong></span></div>
        </div>
      </article>`
    )
    .join("");
}

function renderBlogs(posts) {
  const grid = document.getElementById("blog-grid");
  if (!grid || !posts) return;

  grid.innerHTML = posts
    .map(
      (b) => `
      <article class="card">
        <div class="card-media">
          <img src="${esc(b.image_url)}" alt="${esc(b.title)}" loading="lazy" />
          <span class="card-badge">${esc(b.category)}</span>
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(b.title)}</h3>
          <p class="card-text">${esc(b.excerpt)}</p>
          <div class="card-meta">
            <span>${esc(b.read_time)} · ${esc(b.author.split(",")[0])}</span>
            <button class="btn btn-outline btn-sm read-blog-btn" data-slug="${esc(b.slug)}">Read Guide</button>
          </div>
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".read-blog-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const post = posts.find((p) => p.slug === btn.dataset.slug);
      if (post) openBlogModal(post);
    });
  });
}

function renderTestimonials(items) {
  const grid = document.getElementById("testimonials-grid");
  if (!grid || !items) return;

  grid.innerHTML = items
    .map(
      (t) => `
      <article class="testimonial-card">
        <div>
          <div class="stars">${"★".repeat(t.rating)}</div>
          <p style="margin-top:12px;color:#dbe2ef;font-size:0.96rem;">"${esc(t.quote)}"</p>
        </div>
        <div class="testimonial-footer">
          <div>
            <strong style="display:block;font-size:0.95rem;">${esc(t.name)}</strong>
            <small style="color:var(--text-muted);">${esc(t.role)}</small>
          </div>
          <span class="status-badge status-active">${esc(t.metric)}</span>
        </div>
      </article>`
    )
    .join("");
}

function renderFaqs(faqs) {
  const list = document.getElementById("faq-list");
  if (!list || !faqs) return;

  list.innerHTML = faqs
    .map(
      (f, idx) => `
      <div class="faq-item ${idx === 0 ? "open" : ""}">
        <button class="faq-trigger" type="button">
          <span>${esc(f.q)}</span>
          <span style="color:var(--accent-orange);font-size:1.3rem;">${idx === 0 ? "−" : "+"}</span>
        </button>
        <div class="faq-answer">${esc(f.a)}</div>
      </div>`
    )
    .join("");

  list.querySelectorAll(".faq-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const wasOpen = item.classList.contains("open");
      list.querySelectorAll(".faq-item").forEach((el) => {
        el.classList.remove("open");
        el.querySelector(".faq-trigger span:last-child").textContent = "+";
      });
      if (!wasOpen) {
        item.classList.add("open");
        btn.querySelector("span:last-child").textContent = "−";
      }
    });
  });
}

function bindContactForm() {
  const form = document.getElementById("contact-form");
  const statusBox = document.getElementById("contact-status");
  if (!form || !statusBox) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("contact-submit-btn");
    const name = document.getElementById("contact-name").value.trim();
    const email = document.getElementById("contact-email").value.trim();
    const phone = document.getElementById("contact-phone").value.trim();
    const interest = document.getElementById("contact-interest").value;
    const message = document.getElementById("contact-message").value.trim();

    if (name.length < 2 || message.length < 10) {
      statusBox.innerHTML = `<div class="alert alert-error">Please enter your name and a message of at least 10 characters.</div>`;
      return;
    }

    btn.disabled = true;
    btn.textContent = "Sending Enquiry...";
    statusBox.innerHTML = "";
    try {
      const res = await api.post("/api/contact", { name, email, phone, interest, message });
      statusBox.innerHTML = `<div class="alert alert-success">${esc(res.message)} (Ref #${esc(res.enquiry_id)})</div>`;
      showToast("Enquiry submitted successfully!");
      form.reset();
    } catch (err) {
      statusBox.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Send Enquiry";
    }
  });
}

function bindNewsletterForm() {
  const form = document.getElementById("newsletter-form");
  const msgEl = document.getElementById("newsletter-msg");
  if (!form || !msgEl) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const emailInput = document.getElementById("newsletter-email");
    const btn = document.getElementById("newsletter-btn");
    btn.disabled = true;
    btn.textContent = "...";
    try {
      const res = await api.post("/api/newsletter", { email: emailInput.value.trim() });
      msgEl.innerHTML = `<span style="color:var(--accent-lime);font-size:0.84rem;">${esc(res.message)}</span>`;
      emailInput.value = "";
    } catch (err) {
      msgEl.innerHTML = `<span style="color:#fca5a5;font-size:0.84rem;">${esc(err.message)}</span>`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Subscribe";
    }
  });
}
