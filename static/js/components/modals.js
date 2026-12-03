import { api } from "../api.js";
import { closeModal, esc, openModal, showToast } from "./ui.js";

export function openProgramModal(program, onJumpSchedule) {
  const highlights = (program.highlights || [])
    .map((h) => `<li><span class="check-icon">✓</span><span>${esc(h)}</span></li>`)
    .join("");

  openModal(
    `
    <div style="display:grid;gap:20px;">
      <div style="border-radius:var(--radius-md);overflow:hidden;max-height:280px;">
        <img src="${esc(program.image_url)}" alt="${esc(program.title)}" style="width:100%;height:260px;object-fit:cover;" />
      </div>
      <div>
        <span class="eyebrow orange">${esc(program.category)}</span>
        <h2 class="section-title" style="font-size:2rem;margin-bottom:8px;">${esc(program.title)}</h2>
        <p style="color:var(--text-secondary);margin-bottom:16px;">${esc(program.description)}</p>
        <div class="plan-specs" style="grid-template-columns:repeat(3,minmax(0,1fr));display:grid;">
          <div><small style="color:var(--text-muted);display:block;">Duration</small><strong>${esc(program.duration)}</strong></div>
          <div><small style="color:var(--text-muted);display:block;">Level</small><strong>${esc(program.difficulty)}</strong></div>
          <div><small style="color:var(--text-muted);display:block;">Avg Burn</small><strong style="color:var(--accent-lime);">${esc(program.calories_burn)}</strong></div>
        </div>
        <h4 style="margin:14px 0 10px;font-size:0.95rem;">What's Included</h4>
        <ul class="plan-features" style="margin-bottom:16px;">${highlights}</ul>
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding-top:14px;border-top:1px solid var(--border-subtle);">
          <span style="font-size:0.86rem;color:var(--text-secondary);">Schedule: <strong>${esc(program.schedule_note)}</strong></span>
          <button id="modal-prog-book-btn" class="btn btn-primary">Book a Class →</button>
        </div>
      </div>
    </div>
  `,
    true
  );

  document.getElementById("modal-prog-book-btn")?.addEventListener("click", () => {
    closeModal();
    onJumpSchedule?.();
  });
}

export function openTrainerModal(trainer, allClasses, onBookClass) {
  const certs = (trainer.certifications || [])
    .map((c) => `<span class="cert-chip">${esc(c)}</span>`)
    .join("");
  const trainerClasses = (allClasses || []).filter((c) => c.trainer_id === trainer.id);
  const classRows = trainerClasses.length
    ? trainerClasses
        .map(
          (c) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:var(--bg-obsidian);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);">
            <div>
              <strong style="display:block;font-size:0.9rem;">${esc(c.title)}</strong>
              <span style="font-size:0.78rem;color:var(--text-secondary);">${esc(c.day_of_week)} · ${esc(c.start_time)} · ${esc(c.seats_available)} seats left</span>
            </div>
            <button class="btn btn-sm ${c.is_full ? "btn-outline" : "btn-primary"} trainer-book-btn" data-class-id="${c.id}" ${
            c.is_full ? "disabled" : ""
          }>${c.is_full ? "Sold Out" : c.already_booked ? "Booked" : "Book"}</button>
          </div>`
        )
        .join("")
    : `<p style="color:var(--text-muted);font-size:0.86rem;">Available for 1-on-1 Personal Training sessions (${esc(trainer.availability)}).</p>`;

  openModal(
    `
    <div style="display:grid;gap:20px;">
      <div style="display:flex;flex-wrap:wrap;gap:20px;align-items:center;">
        <img src="${esc(trainer.image_url)}" alt="${esc(trainer.name)}" style="width:132px;height:132px;border-radius:var(--radius-lg);object-fit:cover;border:2px solid var(--accent-orange);" />
        <div style="flex:1;min-width:220px;">
          <span class="eyebrow orange">${esc(trainer.role)}</span>
          <h2 style="font-family:var(--font-display);font-size:1.85rem;line-height:1.1;margin-bottom:6px;">${esc(trainer.name)}</h2>
          <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:10px;">${esc(trainer.specialization)}</p>
          <div class="cert-list" style="margin-bottom:0;">${certs}</div>
        </div>
      </div>

      <div class="plan-specs" style="grid-template-columns:repeat(3,minmax(0,1fr));display:grid;margin:0;">
        <div><small style="color:var(--text-muted);display:block;">Experience</small><strong>${esc(trainer.experience_years)} Years</strong></div>
        <div><small style="color:var(--text-muted);display:block;">Client Rating</small><strong style="color:#fbbf24;">★ ${esc(trainer.rating)} / 5.0</strong></div>
        <div><small style="color:var(--text-muted);display:block;">Transformations</small><strong style="color:var(--accent-lime);">${esc(trainer.clients_transformed)}+ Clients</strong></div>
      </div>

      <p style="color:var(--text-secondary);font-size:0.94rem;">${esc(trainer.bio)}</p>

      <div>
        <h4 style="margin-bottom:10px;font-size:0.95rem;">Weekly Classes Led by ${esc(trainer.name.split(" ")[0])}</h4>
        <div style="display:grid;gap:8px;">${classRows}</div>
      </div>
    </div>
  `,
    true
  );

  document.querySelectorAll(".trainer-book-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const classId = Number(btn.dataset.classId);
      await onBookClass?.(classId);
    });
  });
}

export function openBlogModal(post) {
  openModal(
    `
    <div style="display:grid;gap:18px;">
      <img src="${esc(post.image_url)}" alt="${esc(post.title)}" style="width:100%;height:240px;object-fit:cover;border-radius:var(--radius-md);" />
      <div>
        <span class="eyebrow">${esc(post.category)} · ${esc(post.read_time)}</span>
        <h2 style="font-family:var(--font-display);font-size:1.75rem;line-height:1.18;margin-bottom:8px;">${esc(post.title)}</h2>
        <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:16px;">By ${esc(post.author)} · ${esc(post.published_at)}</p>
        <p style="color:#d7deeb;font-size:0.98rem;line-height:1.75;">${esc(post.content)}</p>
      </div>
    </div>
  `,
    true
  );
}

export function openAuthModal(initialTab = "login", onAuthSuccess) {
  let tab = initialTab;

  const render = (errorMsg = "") => {
    openModal(`
      <div>
        <span class="eyebrow orange">FITZONE Member Access</span>
        <h2 style="font-family:var(--font-display);font-size:1.7rem;margin-bottom:16px;">
          ${tab === "login" ? "Welcome Back Athlete" : "Create Your Member Account"}
        </h2>

        <div class="tab-strip">
          <button type="button" class="tab-btn ${tab === "login" ? "active" : ""}" id="auth-tab-login">Sign In</button>
          <button type="button" class="tab-btn ${tab === "register" ? "active" : ""}" id="auth-tab-register">Join / Register</button>
        </div>

        ${errorMsg ? `<div class="alert alert-error">${esc(errorMsg)}</div>` : ""}

        ${
          tab === "login"
            ? `
            <form id="auth-login-form">
              <div class="form-group">
                <label for="login-email">Email Address</label>
                <input id="login-email" type="email" class="form-control" placeholder="member@fitzone.club" required />
              </div>
              <div class="form-group">
                <label for="login-password">Password</label>
                <input id="login-password" type="password" class="form-control" placeholder="••••••••" required />
              </div>
              <button type="submit" id="login-submit-btn" class="btn btn-primary" style="width:100%;margin-top:6px;">Sign In</button>
            </form>
            <div style="margin-top:16px;padding:14px;border-radius:var(--radius-md);background:rgba(255,255,255,0.04);border:1px solid var(--border-subtle);">
              <div style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:8px;font-weight:700;">QUICK DEMO CREDENTIALS</div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" id="fill-demo-member" class="btn btn-outline btn-sm">Demo Member (Jordan)</button>
                <button type="button" id="fill-demo-admin" class="btn btn-outline btn-sm">Demo Admin</button>
              </div>
            </div>
            `
            : `
            <form id="auth-register-form">
              <div class="form-grid">
                <div class="form-group">
                  <label for="reg-name">Full Name</label>
                  <input id="reg-name" type="text" class="form-control" placeholder="Taylor Morgan" required minlength="2" />
                </div>
                <div class="form-group">
                  <label for="reg-phone">Phone Number</label>
                  <input id="reg-phone" type="tel" class="form-control" placeholder="+1 (555) 234-5678" />
                </div>
              </div>
              <div class="form-group">
                <label for="reg-email">Email Address</label>
                <input id="reg-email" type="email" class="form-control" placeholder="you@example.com" required />
              </div>
              <div class="form-grid">
                <div class="form-group">
                  <label for="reg-password">Password (min 6 chars)</label>
                  <input id="reg-password" type="password" class="form-control" placeholder="Create password" required minlength="6" />
                </div>
                <div class="form-group">
                  <label for="reg-goal">Primary Fitness Goal</label>
                  <select id="reg-goal" class="form-control">
                    <option>Strength & Conditioning</option>
                    <option>Fat Loss & HIIT</option>
                    <option>Muscle Building</option>
                    <option>CrossFit & Endurance</option>
                    <option>Yoga & Mobility</option>
                  </select>
                </div>
              </div>
              <button type="submit" id="reg-submit-btn" class="btn btn-lime" style="width:100%;margin-top:6px;">Create Account</button>
            </form>
            `
        }
      </div>
    `);

    document.getElementById("auth-tab-login")?.addEventListener("click", () => {
      tab = "login";
      render();
    });
    document.getElementById("auth-tab-register")?.addEventListener("click", () => {
      tab = "register";
      render();
    });

    document.getElementById("fill-demo-member")?.addEventListener("click", () => {
      document.getElementById("login-email").value = "member@fitzone.club";
      document.getElementById("login-password").value = "Member@123";
    });
    document.getElementById("fill-demo-admin")?.addEventListener("click", () => {
      document.getElementById("login-email").value = "admin@fitzone.club";
      document.getElementById("login-password").value = "Admin@123";
    });

    document.getElementById("auth-login-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("login-submit-btn");
      btn.disabled = true;
      btn.textContent = "Signing in...";
      try {
        const res = await api.post("/api/auth/login", {
          email: document.getElementById("login-email").value.trim(),
          password: document.getElementById("login-password").value,
        });
        api.setSession(res.access_token, res.user);
        closeModal();
        showToast(`Welcome back, ${res.user.full_name}!`);
        onAuthSuccess?.(res.user);
      } catch (err) {
        render(err.message);
      }
    });

    document.getElementById("auth-register-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("reg-submit-btn");
      btn.disabled = true;
      btn.textContent = "Creating account...";
      try {
        const res = await api.post("/api/auth/register", {
          full_name: document.getElementById("reg-name").value.trim(),
          phone: document.getElementById("reg-phone").value.trim(),
          email: document.getElementById("reg-email").value.trim(),
          password: document.getElementById("reg-password").value,
          goal: document.getElementById("reg-goal").value,
        });
        api.setSession(res.access_token, res.user);
        closeModal();
        showToast("Account created! Choose a plan or book your first class.");
        onAuthSuccess?.(res.user);
      } catch (err) {
        render(err.message);
      }
    });
  };

  render();
}

export function openMembershipFlowModal(plan, currentUser, onUserUpdated) {
  let user = currentUser;

  const render = (errorMsg = "", successData = null) => {
    if (successData) {
      openModal(`
        <div style="text-align:center;padding:12px 0;">
          <div style="width:64px;height:64px;border-radius:50%;background:var(--accent-lime-soft);color:var(--accent-lime);display:grid;place-items:center;font-size:1.8rem;margin:0 auto 16px;">✓</div>
          <span class="eyebrow">Membership Activated</span>
          <h2 style="font-family:var(--font-display);font-size:1.9rem;margin-bottom:8px;">Welcome to FITZONE ${esc(plan.name)}!</h2>
          <p style="color:var(--text-secondary);margin-bottom:20px;">${esc(successData.message)}</p>
          <div class="plan-specs" style="text-align:left;">
            <div><strong>Member:</strong> ${esc(successData.user.full_name)}</div>
            <div><strong>Plan:</strong> ${esc(plan.name)} (${esc(plan.billing_cycle)}) — $${esc(plan.price)}</div>
            <div><strong>Status:</strong> <span class="status-badge status-active">${esc(successData.user.membership_status)}</span></div>
            <div><strong>Access:</strong> ${esc(plan.workout_access)}</div>
          </div>
          <button id="membership-done-btn" class="btn btn-primary" style="margin-top:18px;">Start Booking Classes</button>
        </div>
      `);
      document.getElementById("membership-done-btn")?.addEventListener("click", () => {
        closeModal();
        document.getElementById("schedule")?.scrollIntoView({ behavior: "smooth" });
      });
      return;
    }

    openModal(`
      <div>
        <span class="eyebrow orange">Membership Selection</span>
        <h2 style="font-family:var(--font-display);font-size:1.8rem;margin-bottom:6px;">
          ${esc(plan.name)} Plan · <span style="color:var(--accent-orange);">$${esc(plan.price)}</span> / ${esc(plan.billing_cycle)}
        </h2>
        <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:18px;">${esc(plan.workout_access)} · ${esc(plan.pt_availability)}</p>

        ${errorMsg ? `<div class="alert alert-error">${esc(errorMsg)}</div>` : ""}

        ${
          user
            ? `
            <div class="plan-specs" style="margin-top:0;">
              <div><strong>Member Account:</strong> ${esc(user.full_name)} (${esc(user.email)})</div>
              <div><strong>Current Status:</strong> ${
                user.membership_plan
                  ? `${esc(user.membership_plan.name)} (${esc(user.membership_status)})`
                  : "No active plan yet"
              }</div>
            </div>
            <form id="confirm-membership-form">
              <div class="form-group">
                <label for="payment-method">Billing Method (Demo Checkout)</label>
                <select id="payment-method" class="form-control">
                  <option value="card">Credit / Debit Card (Instant Activation)</option>
                  <option value="upi">Digital Wallet / UPI</option>
                  <option value="club">Pay at FITZONE Front Desk</option>
                </select>
              </div>
              <button type="submit" id="activate-plan-btn" class="btn btn-lime btn-lg" style="width:100%;">Confirm & Activate ${esc(plan.name)} Plan</button>
            </form>
            `
            : `
            <div class="alert" style="background:rgba(255,90,31,0.1);border-color:rgba(255,90,31,0.3);color:#fed7aa;">
              Create an account or sign in to activate your <strong>${esc(plan.name)}</strong> membership.
            </div>
            <form id="quick-join-form">
              <div class="form-grid">
                <div class="form-group">
                  <label for="qj-name">Full Name</label>
                  <input id="qj-name" type="text" class="form-control" placeholder="Alex Rivera" required minlength="2" />
                </div>
                <div class="form-group">
                  <label for="qj-phone">Phone</label>
                  <input id="qj-phone" type="tel" class="form-control" placeholder="+1 (555) 202-4040" />
                </div>
              </div>
              <div class="form-grid">
                <div class="form-group">
                  <label for="qj-email">Email</label>
                  <input id="qj-email" type="email" class="form-control" placeholder="alex@example.com" required />
                </div>
                <div class="form-group">
                  <label for="qj-password">Password</label>
                  <input id="qj-password" type="password" class="form-control" placeholder="Min 6 chars" required minlength="6" />
                </div>
              </div>
              <button type="submit" id="qj-submit-btn" class="btn btn-primary" style="width:100%;">Register & Activate $${esc(plan.price)} Plan</button>
            </form>
            <div style="text-align:center;margin-top:14px;">
              <button type="button" id="qj-signin-switch" class="btn btn-ghost btn-sm">Already a member? Sign In instead</button>
            </div>
            `
        }
      </div>
    `);

    document.getElementById("confirm-membership-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("activate-plan-btn");
      btn.disabled = true;
      btn.textContent = "Activating membership...";
      try {
        const res = await api.post("/api/user/membership", {
          plan_id: plan.id,
          payment_method: document.getElementById("payment-method").value,
        });
        api.updateStoredUser(res.user);
        onUserUpdated?.(res.user);
        render("", res);
      } catch (err) {
        render(err.message);
      }
    });

    document.getElementById("quick-join-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("qj-submit-btn");
      btn.disabled = true;
      btn.textContent = "Creating account & activating...";
      try {
        const reg = await api.post("/api/auth/register", {
          full_name: document.getElementById("qj-name").value.trim(),
          phone: document.getElementById("qj-phone").value.trim(),
          email: document.getElementById("qj-email").value.trim(),
          password: document.getElementById("qj-password").value,
        });
        api.setSession(reg.access_token, reg.user);
        const activated = await api.post("/api/user/membership", {
          plan_id: plan.id,
          payment_method: "card",
        });
        api.updateStoredUser(activated.user);
        user = activated.user;
        onUserUpdated?.(activated.user);
        render("", activated);
      } catch (err) {
        render(err.message);
      }
    });

    document.getElementById("qj-signin-switch")?.addEventListener("click", () => {
      openAuthModal("login", (loggedInUser) => {
        user = loggedInUser;
        onUserUpdated?.(loggedInUser);
        openMembershipFlowModal(plan, loggedInUser, onUserUpdated);
      });
    });
  };

  render();
}

export async function openMemberPortalModal(initialUser, onUserUpdated, onLogout, onScheduleRefresh) {
  let activeTab = "profile";
  let user = initialUser;
  let bookings = [];

  try {
    const [freshUser, userBookings] = await Promise.all([
      api.get("/api/user/profile"),
      api.get("/api/user/bookings"),
    ]);
    user = freshUser;
    bookings = userBookings;
    api.updateStoredUser(freshUser);
    onUserUpdated?.(freshUser);
  } catch (err) {
    showToast(err.message, "error");
    return;
  }

  const render = (msg = "", isErr = false) => {
    const bookingRows = bookings.length
      ? bookings
          .map(
            (b) => `
          <tr>
            <td><strong>${esc(b.booking_reference)}</strong></td>
            <td>${esc(b.class_title)}<br><small style="color:var(--text-muted);">${esc(b.trainer_name)}</small></td>
            <td>${esc(b.day_of_week)} · ${esc(b.start_time)}<br><small style="color:var(--text-muted);">${esc(b.room)}</small></td>
            <td><span class="status-badge status-${esc(b.status)}">${esc(b.status)}</span></td>
            <td>
              ${
                b.status === "confirmed"
                  ? `<button class="btn btn-danger btn-sm cancel-booking-btn" data-id="${b.id}">Cancel</button>`
                  : `<span style="color:var(--text-muted);font-size:0.8rem;">—</span>`
              }
            </td>
          </tr>`
          )
          .join("")
      : `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">No class bookings yet. Head to the Weekly Schedule to book your first session!</td></tr>`;

    openModal(
      `
      <div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;">
          <div>
            <span class="eyebrow">Member Hub</span>
            <h2 style="font-family:var(--font-display);font-size:1.75rem;">${esc(user.full_name)}</h2>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            ${
              user.role === "admin"
                ? `<a href="/admin" class="btn btn-lime btn-sm">Admin Dashboard</a>`
                : ""
            }
            <button id="portal-logout-btn" class="btn btn-outline btn-sm">Sign Out</button>
          </div>
        </div>

        <div class="tab-strip">
          <button type="button" class="tab-btn ${activeTab === "profile" ? "active" : ""}" data-ptab="profile">Profile</button>
          <button type="button" class="tab-btn ${activeTab === "membership" ? "active" : ""}" data-ptab="membership">Membership</button>
          <button type="button" class="tab-btn ${activeTab === "bookings" ? "active" : ""}" data-ptab="bookings">Booking History (${bookings.length})</button>
        </div>

        ${msg ? `<div class="alert ${isErr ? "alert-error" : "alert-success"}">${esc(msg)}</div>` : ""}

        ${
          activeTab === "profile"
            ? `
            <form id="portal-profile-form">
              <div class="form-grid">
                <div class="form-group">
                  <label>Full Name</label>
                  <input id="prof-name" class="form-control" value="${esc(user.full_name)}" required minlength="2" />
                </div>
                <div class="form-group">
                  <label>Phone</label>
                  <input id="prof-phone" class="form-control" value="${esc(user.phone || "")}" />
                </div>
              </div>
              <div class="form-group">
                <label>Fitness Goal</label>
                <input id="prof-goal" class="form-control" value="${esc(user.goal || "")}" />
              </div>
              <div class="form-grid" style="grid-template-columns:repeat(3,1fr);">
                <div class="form-group">
                  <label>Age</label>
                  <input id="prof-age" type="number" class="form-control" value="${esc(user.age ?? "")}" min="14" max="100" />
                </div>
                <div class="form-group">
                  <label>Height (cm)</label>
                  <input id="prof-height" type="number" class="form-control" value="${esc(user.height_cm ?? "")}" min="100" max="250" />
                </div>
                <div class="form-group">
                  <label>Weight (kg)</label>
                  <input id="prof-weight" type="number" class="form-control" value="${esc(user.weight_kg ?? "")}" min="30" max="300" />
                </div>
              </div>
              <button type="submit" id="save-profile-btn" class="btn btn-primary">Save Profile Changes</button>
            </form>
            `
            : activeTab === "membership"
            ? `
            <div class="plan-specs" style="padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <div>
                  <small style="color:var(--text-muted);display:block;">Active Plan</small>
                  <strong style="font-size:1.35rem;font-family:var(--font-display);">${
                    user.membership_plan ? `${esc(user.membership_plan.name)} (${esc(user.membership_plan.billing_cycle)})` : "No Active Plan"
                  }</strong>
                </div>
                <span class="status-badge status-${esc(user.membership_status)}">${esc(user.membership_status)}</span>
              </div>
              ${
                user.membership_plan
                  ? `
                <div><strong>Price:</strong> $${esc(user.membership_plan.price)} / ${esc(user.membership_plan.billing_cycle)}</div>
                <div><strong>Access:</strong> ${esc(user.membership_plan.workout_access)}</div>
                <div><strong>Personal Training:</strong> ${esc(user.membership_plan.pt_availability)}</div>
                <div><strong>Valid Until:</strong> ${
                  user.membership_end ? esc(new Date(user.membership_end).toLocaleDateString()) : "—"
                }</div>
                `
                  : `<p style="color:var(--text-secondary);">Select Basic, Premium, or Elite below to unlock full FITZONE benefits.</p>`
              }
            </div>
            <button id="portal-upgrade-plan-btn" class="btn btn-lime" style="margin-top:12px;">Choose / Upgrade Membership Plan →</button>
            `
            : `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Class & Trainer</th>
                    <th>Schedule</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>${bookingRows}</tbody>
              </table>
            </div>
            `
        }
      </div>
    `,
      true
    );

    document.querySelectorAll("[data-ptab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.ptab;
        render();
      });
    });

    document.getElementById("portal-logout-btn")?.addEventListener("click", () => {
      api.clearSession();
      closeModal();
      showToast("Signed out successfully.");
      onLogout?.();
    });

    document.getElementById("portal-upgrade-plan-btn")?.addEventListener("click", () => {
      closeModal();
      document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("portal-profile-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("save-profile-btn");
      btn.disabled = true;
      btn.textContent = "Saving...";
      try {
        const ageVal = document.getElementById("prof-age").value;
        const hVal = document.getElementById("prof-height").value;
        const wVal = document.getElementById("prof-weight").value;
        const res = await api.put("/api/user/profile", {
          full_name: document.getElementById("prof-name").value.trim(),
          phone: document.getElementById("prof-phone").value.trim(),
          goal: document.getElementById("prof-goal").value.trim(),
          age: ageVal ? Number(ageVal) : null,
          height_cm: hVal ? Number(hVal) : null,
          weight_kg: wVal ? Number(wVal) : null,
        });
        user = res.user;
        api.updateStoredUser(user);
        onUserUpdated?.(user);
        render("Profile updated successfully!");
      } catch (err) {
        render(err.message, true);
      }
    });

    document.querySelectorAll(".cancel-booking-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.id);
        btn.disabled = true;
        btn.textContent = "...";
        try {
          await api.del(`/api/bookings/${id}`);
          bookings = await api.get("/api/user/bookings");
          await onScheduleRefresh?.();
          render("Booking cancelled and seat released.");
        } catch (err) {
          render(err.message, true);
        }
      });
    });
  };

  render();
}
